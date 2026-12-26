-- Program choice (TRAIN, BUILT or 1V1 coaching), shared program calendars,
-- 1V1 referral codes and spreadsheet uploads.
-- Run once in the Supabase SQL editor, after profiles.sql and programs_schema.sql.
-- Safe to re-run.

-- 1. Which program each athlete is on. Accounts created before this have none (null).
alter table public.profiles add column if not exists training_program text;
alter table public.profiles drop constraint if exists profiles_training_program_check;
alter table public.profiles add constraint profiles_training_program_check
  check (training_program in ('train', 'built', 'one_on_one'));

-- Supabase may grant update on every column of a new table by default, which would
-- let anyone make themselves a coach. Only the name stays directly editable; the
-- program changes through set_training_program() below, which checks 1V1 codes.
revoke update on public.profiles from anon, authenticated;
grant update (full_name) on public.profiles to authenticated;

-- Single-use referral codes that unlock 1V1 coaching.
create table if not exists public.coaching_codes (
  code text primary key,
  coach_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  used_by uuid references public.profiles(id) on delete set null,
  used_at timestamptz
);

alter table public.coaching_codes enable row level security;

drop policy if exists "Coaches manage their own codes" on public.coaching_codes;
create policy "Coaches manage their own codes"
  on public.coaching_codes for all
  using (coach_id = auth.uid() and public.is_coach())
  with check (coach_id = auth.uid() and public.is_coach());

grant select, insert, delete on public.coaching_codes to authenticated;

-- Lets the sign up page check a code before creating the account.
create or replace function public.check_coaching_code(input_code text)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.coaching_codes
    where code = upper(trim(input_code)) and used_at is null
  );
$$;

grant execute on function public.check_coaching_code(text) to anon, authenticated;

-- Switches the signed-in athlete's program. Returns 'ok' or 'invalid_code'.
-- An athlete who has already used a code can come back to 1V1 without a new one.
create or replace function public.set_training_program(program text, input_code text default null)
returns text
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Not logged in';
  end if;

  if program = 'one_on_one'
    and not exists (select 1 from public.coaching_codes where used_by = auth.uid())
  then
    update public.coaching_codes
      set used_by = auth.uid(), used_at = now()
      where code = upper(trim(input_code)) and used_at is null;
    if not found then
      return 'invalid_code';
    end if;
  end if;

  update public.profiles set training_program = program where id = auth.uid();
  return 'ok';
end;
$$;

revoke execute on function public.set_training_program(text, text) from public, anon;
grant execute on function public.set_training_program(text, text) to authenticated;

-- Same as in profiles.sql, plus the program choice. An unrecognized program or a
-- bad 1V1 code is saved as null, so it can never block someone from signing up;
-- the app then asks them to choose a program in settings.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  chosen text := new.raw_user_meta_data ->> 'training_program';
begin
  insert into public.profiles (id, full_name, role, training_program)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    'athlete',
    case when chosen in ('train', 'built') then chosen end
  );

  if chosen = 'one_on_one' then
    update public.coaching_codes
      set used_by = new.id, used_at = now()
      where code = upper(trim(new.raw_user_meta_data ->> 'coaching_code')) and used_at is null;
    if found then
      update public.profiles set training_program = 'one_on_one' where id = new.id;
    end if;
  end if;

  return new;
end;
$$;

-- 2. A program row now belongs either to one athlete (athlete_id) or to
-- everyone on a group program (track).
alter table public.programs alter column athlete_id drop not null;
alter table public.programs add column if not exists track text;
alter table public.programs drop constraint if exists programs_target_check;
alter table public.programs add constraint programs_target_check
  check ((athlete_id is null) <> (track is null) and track in ('train', 'built'));
create unique index if not exists programs_one_per_coach_and_track
  on public.programs (coach_id, track);

create or replace function public.my_training_program()
returns text
language sql
security definer
set search_path = public
stable
as $$
  select training_program from public.profiles where id = auth.uid();
$$;

-- Only real coaches may create programs. Without this, any signed-in user could
-- publish workouts to everyone on TRAIN or BUILT.
drop policy if exists "Coaches manage their own programs" on public.programs;
create policy "Coaches manage their own programs"
  on public.programs for all
  using (coach_id = auth.uid() and public.is_coach())
  with check (coach_id = auth.uid() and public.is_coach());

-- 3. Athletes see every workout on the group program they are on, past and future.
drop policy if exists "Athletes view their group program" on public.programs;
create policy "Athletes view their group program"
  on public.programs for select
  using (track = public.my_training_program());

drop policy if exists "Athletes view their group workouts" on public.workouts;
create policy "Athletes view their group workouts"
  on public.workouts for select
  using (exists (
    select 1 from public.programs p
    where p.id = program_id and p.track = public.my_training_program()
  ));

drop policy if exists "Athletes view exercises in their group workouts" on public.workout_exercises;
create policy "Athletes view exercises in their group workouts"
  on public.workout_exercises for select
  using (exists (
    select 1 from public.workouts w join public.programs p on p.id = w.program_id
    where w.id = workout_id and p.track = public.my_training_program()
  ));

-- 4. Coaches can play lift videos uploaded for a group workout.
drop policy if exists "Coaches view videos for their group workouts" on storage.objects;
create policy "Coaches view videos for their group workouts"
  on storage.objects for select
  using (
    bucket_id = 'lift-videos'
    and exists (
      select 1 from public.lift_videos v
      join public.workout_exercises we on we.id = v.workout_exercise_id
      join public.workouts w on w.id = we.workout_id
      join public.programs p on p.id = w.program_id
      where v.storage_path = storage.objects.name
        and v.athlete_id::text = (storage.foldername(storage.objects.name))[1]
        and p.coach_id = auth.uid()
        and p.track is not null
    )
  );

-- 5. Saves an uploaded spreadsheet in one go: either everything is saved or nothing.
-- items: [{"date", "title", "exercises": [{"name", "sets", "reps", "weight"}]}]
-- A date that already has a workout is replaced, unless an athlete has already
-- logged sets or uploaded a video for it. Those dates are kept and returned.
-- Runs with the coach's own permissions, so the policies above still apply.
create or replace function public.import_workouts(
  target_track text,
  target_athlete uuid,
  target_name text,
  items jsonb
)
returns jsonb
language plpgsql
set search_path = public
as $$
declare
  target_program uuid;
  new_workout uuid;
  item jsonb;
  kept date[];
  saved int := 0;
begin
  if not public.is_coach() then
    raise exception 'Only coaches can upload workouts';
  end if;

  select id into target_program from public.programs
    where coach_id = auth.uid()
      and (track = target_track or athlete_id = target_athlete)
    order by created_at limit 1;

  if target_program is null then
    insert into public.programs (coach_id, track, athlete_id, name)
      values (auth.uid(), target_track, target_athlete, target_name)
      returning id into target_program;
  end if;

  select coalesce(array_agg(distinct w.workout_date), '{}') into kept
    from public.workouts w
    join public.programs p on p.id = w.program_id
    join public.workout_exercises we on we.workout_id = w.id
    where p.coach_id = auth.uid()
      and (p.track = target_track or p.athlete_id = target_athlete)
      and w.workout_date in (select (i ->> 'date')::date from jsonb_array_elements(items) i)
      and (
        exists (select 1 from public.set_logs l where l.workout_exercise_id = we.id)
        or exists (select 1 from public.lift_videos v where v.workout_exercise_id = we.id)
      );

  delete from public.workouts w
    using public.programs p
    where p.id = w.program_id
      and p.coach_id = auth.uid()
      and (p.track = target_track or p.athlete_id = target_athlete)
      and w.workout_date in (select (i ->> 'date')::date from jsonb_array_elements(items) i)
      and w.workout_date <> all (kept);

  -- One workout at a time: the policy on exercises has to see its workout first.
  for item in
    select i from jsonb_array_elements(items) i
    where (i ->> 'date')::date <> all (kept)
  loop
    insert into public.workouts (program_id, title, workout_date)
      values (target_program, item ->> 'title', (item ->> 'date')::date)
      returning id into new_workout;

    insert into public.workout_exercises
      (workout_id, name, target_sets, target_reps, target_weight, order_index)
      select new_workout, e.x ->> 'name', (e.x ->> 'sets')::int,
        coalesce(e.x ->> 'reps', ''), coalesce(e.x ->> 'weight', ''), e.n - 1
      from jsonb_array_elements(item -> 'exercises') with ordinality e(x, n);

    saved := saved + 1;
  end loop;

  return jsonb_build_object('saved', saved, 'kept', to_jsonb(kept));
end;
$$;

revoke execute on function public.import_workouts(text, uuid, text, jsonb) from public, anon;
grant execute on function public.import_workouts(text, uuid, text, jsonb) to authenticated;
