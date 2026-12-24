-- Lets a coach see every profile (needed to pick an athlete when assigning a workout).
-- Athletes already have their own "view own profile" policy from profiles.sql.
create or replace function public.is_coach()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'coach'
  );
$$;

create policy "Coaches can view all profiles"
  on public.profiles for select
  using (public.is_coach());

-- A program is one block of training a coach builds for one athlete.
create table public.programs (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.profiles(id) on delete cascade,
  athlete_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

alter table public.programs enable row level security;

create policy "Coaches manage their own programs"
  on public.programs for all
  using (coach_id = auth.uid())
  with check (coach_id = auth.uid());

create policy "Athletes view their assigned programs"
  on public.programs for select
  using (athlete_id = auth.uid());

-- A workout is one training day within a program.
create table public.workouts (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  title text not null,
  workout_date date not null,
  created_at timestamptz not null default now()
);

alter table public.workouts enable row level security;

create policy "Coaches manage workouts in their programs"
  on public.workouts for all
  using (exists (select 1 from public.programs p where p.id = program_id and p.coach_id = auth.uid()))
  with check (exists (select 1 from public.programs p where p.id = program_id and p.coach_id = auth.uid()));

create policy "Athletes view their own workouts"
  on public.workouts for select
  using (exists (select 1 from public.programs p where p.id = program_id and p.athlete_id = auth.uid()));

-- One exercise prescribed within a workout (e.g. "Back Squat, 3 sets x 5, 185 lb").
create table public.workout_exercises (
  id uuid primary key default gen_random_uuid(),
  workout_id uuid not null references public.workouts(id) on delete cascade,
  name text not null,
  target_sets int not null default 3,
  target_reps text not null default '',
  target_weight text default '',
  order_index int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.workout_exercises enable row level security;

create policy "Coaches manage exercises in their programs"
  on public.workout_exercises for all
  using (exists (
    select 1 from public.workouts w join public.programs p on p.id = w.program_id
    where w.id = workout_id and p.coach_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.workouts w join public.programs p on p.id = w.program_id
    where w.id = workout_id and p.coach_id = auth.uid()
  ));

create policy "Athletes view exercises in their workouts"
  on public.workout_exercises for select
  using (exists (
    select 1 from public.workouts w join public.programs p on p.id = w.program_id
    where w.id = workout_id and p.athlete_id = auth.uid()
  ));

-- What the athlete actually did for one set of one exercise.
create table public.set_logs (
  id uuid primary key default gen_random_uuid(),
  workout_exercise_id uuid not null references public.workout_exercises(id) on delete cascade,
  athlete_id uuid not null references public.profiles(id) on delete cascade,
  set_number int not null,
  reps_completed int,
  weight_used numeric,
  logged_at timestamptz not null default now(),
  unique (workout_exercise_id, athlete_id, set_number)
);

alter table public.set_logs enable row level security;

create policy "Athletes manage their own set logs"
  on public.set_logs for all
  using (athlete_id = auth.uid())
  with check (athlete_id = auth.uid());

create policy "Coaches view their athletes' set logs"
  on public.set_logs for select
  using (exists (
    select 1 from public.workout_exercises we
    join public.workouts w on w.id = we.workout_id
    join public.programs p on p.id = w.program_id
    where we.id = workout_exercise_id and p.coach_id = auth.uid()
  ));

-- A lift video an athlete uploads for one exercise, plus the coach's written feedback on it.
create table public.lift_videos (
  id uuid primary key default gen_random_uuid(),
  workout_exercise_id uuid not null references public.workout_exercises(id) on delete cascade,
  athlete_id uuid not null references public.profiles(id) on delete cascade,
  storage_path text not null,
  coach_feedback text,
  created_at timestamptz not null default now()
);

alter table public.lift_videos enable row level security;

create policy "Athletes add their own videos"
  on public.lift_videos for insert
  with check (athlete_id = auth.uid());

create policy "Athletes view their own videos"
  on public.lift_videos for select
  using (athlete_id = auth.uid());

create policy "Athletes delete their own videos"
  on public.lift_videos for delete
  using (athlete_id = auth.uid());

create policy "Coaches view their athletes' videos"
  on public.lift_videos for select
  using (exists (
    select 1 from public.workout_exercises we
    join public.workouts w on w.id = we.workout_id
    join public.programs p on p.id = w.program_id
    where we.id = workout_exercise_id and p.coach_id = auth.uid()
  ));

-- Coaches can only ever write the feedback column, never anyone's video or athlete_id.
create policy "Coaches can leave feedback on their athletes' videos"
  on public.lift_videos for update
  using (exists (
    select 1 from public.workout_exercises we
    join public.workouts w on w.id = we.workout_id
    join public.programs p on p.id = w.program_id
    where we.id = workout_exercise_id and p.coach_id = auth.uid()
  ));

revoke update on public.lift_videos from authenticated;
grant update (coach_feedback) on public.lift_videos to authenticated;

-- Storage bucket that holds the actual video files. Not public — only reachable
-- through signed URLs that the policies below gate.
insert into storage.buckets (id, name, public)
values ('lift-videos', 'lift-videos', false)
on conflict (id) do nothing;

-- Videos are stored at "<athlete_id>/<filename>", so an athlete can only reach their own folder.
create policy "Athletes upload to their own video folder"
  on storage.objects for insert
  with check (bucket_id = 'lift-videos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Athletes view their own video files"
  on storage.objects for select
  using (bucket_id = 'lift-videos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Coaches view videos of their own athletes"
  on storage.objects for select
  using (
    bucket_id = 'lift-videos'
    and exists (
      select 1 from public.programs p
      where p.coach_id = auth.uid()
      and p.athlete_id::text = (storage.foldername(name))[1]
    )
  );
