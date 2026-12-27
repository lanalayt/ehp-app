-- A shared library of named lifts. Grows automatically as a coach types new
-- exercise names into the Weights section of "Assign a workout" — no separate
-- setup step needed. Powers the autocomplete there and the substitute list
-- athletes see on their own workouts.
create table if not exists public.exercises (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

alter table public.exercises enable row level security;

drop policy if exists "Anyone signed in can view exercises" on public.exercises;
create policy "Anyone signed in can view exercises"
  on public.exercises for select
  using (true);

drop policy if exists "Coaches manage the exercise library" on public.exercises;
create policy "Coaches manage the exercise library"
  on public.exercises for all
  using (public.is_coach())
  with check (public.is_coach());

grant select, insert, update, delete on public.exercises to authenticated;

-- Coach-curated "similar lift" suggestions, e.g. Back Squat -> Front Squat.
-- One row per direction, so a coach can add the reverse too if it fits.
create table if not exists public.exercise_substitutes (
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  substitute_id uuid not null references public.exercises(id) on delete cascade,
  primary key (exercise_id, substitute_id),
  check (exercise_id <> substitute_id)
);

alter table public.exercise_substitutes enable row level security;

drop policy if exists "Anyone signed in can view substitutes" on public.exercise_substitutes;
create policy "Anyone signed in can view substitutes"
  on public.exercise_substitutes for select
  using (true);

drop policy if exists "Coaches manage substitutes" on public.exercise_substitutes;
create policy "Coaches manage substitutes"
  on public.exercise_substitutes for all
  using (public.is_coach())
  with check (public.is_coach());

grant select, insert, update, delete on public.exercise_substitutes to authenticated;

-- Which canonical lift a Weights row is, and which substitute the athlete
-- picked instead (if any). Both optional: older rows and one-off free-text
-- entries just have null here and behave exactly as before.
alter table public.workout_exercises add column if not exists exercise_id uuid references public.exercises(id) on delete set null;
alter table public.workout_exercises add column if not exists substituted_exercise_id uuid references public.exercises(id) on delete set null;

-- Lets an athlete swap to one of their coach's approved substitutes for this
-- exercise, without giving them general write access to workout_exercises.
create or replace function public.substitute_exercise(target_workout_exercise_id uuid, new_exercise_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  original_exercise_id uuid;
  found_row boolean := false;
begin
  if auth.uid() is null then
    raise exception 'Not logged in';
  end if;

  select we.exercise_id, true into original_exercise_id, found_row
  from public.workout_exercises we
  join public.workouts w on w.id = we.workout_id
  join public.programs p on p.id = w.program_id
  where we.id = target_workout_exercise_id
    and (p.athlete_id = auth.uid() or p.track = public.my_training_program())
  limit 1;

  if not found_row then
    raise exception 'Workout not found or not assigned to you';
  end if;

  if original_exercise_id is null then
    raise exception 'This exercise has no substitutes set up';
  end if;

  if new_exercise_id is not null
    and new_exercise_id <> original_exercise_id
    and not exists (
      select 1 from public.exercise_substitutes
      where exercise_id = original_exercise_id and substitute_id = new_exercise_id
    )
  then
    raise exception 'That is not an approved substitute for this exercise';
  end if;

  update public.workout_exercises
    set substituted_exercise_id = case when new_exercise_id = original_exercise_id then null else new_exercise_id end
  where id = target_workout_exercise_id;
end;
$$;

revoke execute on function public.substitute_exercise(uuid, uuid) from public, anon;
grant execute on function public.substitute_exercise(uuid, uuid) to authenticated;
