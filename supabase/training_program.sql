-- Program choice (TRAIN, BUILT or 1V1 coaching) and shared program calendars.
-- Run once in the Supabase SQL editor, after profiles.sql and programs_schema.sql.
-- Safe to re-run.

-- 1. Which program each athlete is on. Accounts created before this have none (null).
alter table public.profiles add column if not exists training_program text;
alter table public.profiles drop constraint if exists profiles_training_program_check;
alter table public.profiles add constraint profiles_training_program_check
  check (training_program in ('train', 'built', 'one_on_one'));

-- Lets athletes switch programs in settings (own row only, see profiles.sql).
grant update (training_program) on public.profiles to authenticated;

-- Same as in profiles.sql, plus the program choice. Anything unrecognized is
-- saved as null, so a bad value can never block someone from signing up.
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
    case when chosen in ('train', 'built', 'one_on_one') then chosen end
  );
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
