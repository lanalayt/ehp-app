-- Lets an athlete copy a past/current workout (its warmup, weights, and
-- conditioning block) into a brand new workout dated today, so they can run
-- it again without a coach re-assigning it. SECURITY DEFINER because
-- athletes don't otherwise have insert rights on workouts/workout_exercises
-- (those are coach-only) — this function checks ownership itself instead.
create or replace function public.repeat_workout(source_workout_id uuid, target_date date)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  src record;
  new_workout_id uuid;
  cond record;
  new_block_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Not logged in';
  end if;

  select w.id, w.program_id, w.title, w.notes, p.athlete_id
    into src
  from public.workouts w
  join public.programs p on p.id = w.program_id
  where w.id = source_workout_id
  limit 1;

  if src.id is null then
    raise exception 'Workout not found';
  end if;

  if src.athlete_id <> auth.uid() then
    raise exception 'Not your workout';
  end if;

  insert into public.workouts (program_id, title, workout_date, notes)
  values (src.program_id, src.title, target_date, src.notes)
  returning id into new_workout_id;

  insert into public.workout_exercises (
    workout_id, section, name, target_sets, target_reps, target_weight,
    target_percent, rest_seconds, is_timed, exercise_id, order_index
  )
  select
    new_workout_id, section, name, target_sets, target_reps, target_weight,
    target_percent, rest_seconds, is_timed, exercise_id, order_index
  from public.workout_exercises
  where workout_id = source_workout_id;

  for cond in
    select * from public.conditioning_blocks where workout_id = source_workout_id
  loop
    insert into public.conditioning_blocks (workout_id, format, time_cap_minutes, rounds, rest_seconds, notes)
    values (new_workout_id, cond.format, cond.time_cap_minutes, cond.rounds, cond.rest_seconds, cond.notes)
    returning id into new_block_id;

    insert into public.conditioning_movements (conditioning_block_id, name, reps_or_distance, order_index)
    select new_block_id, name, reps_or_distance, order_index
    from public.conditioning_movements
    where conditioning_block_id = cond.id;
  end loop;

  return new_workout_id;
end;
$$;

revoke execute on function public.repeat_workout(uuid, date) from public, anon;
grant execute on function public.repeat_workout(uuid, date) to authenticated;
