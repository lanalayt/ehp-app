-- Splits each workout day into Warmup, Weights and Conditioning.
-- Run once in the Supabase SQL editor, after profiles.sql, programs_schema.sql
-- and training_program.sql. Safe to re-run.

-- 1. Warmup and Weights both still use workout_exercises (sets/reps/weight);
-- a new section tag tells them apart. Existing rows default to 'weights', so
-- nothing already assigned changes.
alter table public.workout_exercises add column if not exists section text;
update public.workout_exercises set section = 'weights' where section is null;
alter table public.workout_exercises alter column section set default 'weights';
alter table public.workout_exercises alter column section set not null;
alter table public.workout_exercises drop constraint if exists workout_exercises_section_check;
alter table public.workout_exercises add constraint workout_exercises_section_check
  check (section in ('warmup', 'weights'));

-- 2. Conditioning has its own shape: a format (AMRAP, For Time, EMOM...), an
-- optional time cap or rounds count, optional rest, and a list of movements
-- instead of sets/reps/weight. One block per workout for now.
create table if not exists public.conditioning_blocks (
  id uuid primary key default gen_random_uuid(),
  workout_id uuid not null references public.workouts(id) on delete cascade,
  format text not null,
  time_cap_minutes int,
  rounds int,
  rest_seconds int,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.conditioning_movements (
  id uuid primary key default gen_random_uuid(),
  conditioning_block_id uuid not null references public.conditioning_blocks(id) on delete cascade,
  name text not null,
  reps_or_distance text,
  order_index int not null default 0
);

-- What the athlete actually did: one free-text result per block
-- ("18:42", "14 rounds + 5 reps"), not per-set numbers like Weights.
create table if not exists public.conditioning_logs (
  id uuid primary key default gen_random_uuid(),
  conditioning_block_id uuid not null references public.conditioning_blocks(id) on delete cascade,
  athlete_id uuid not null references public.profiles(id) on delete cascade,
  result text not null,
  logged_at timestamptz not null default now(),
  unique (conditioning_block_id, athlete_id)
);

alter table public.conditioning_blocks enable row level security;
alter table public.conditioning_movements enable row level security;
alter table public.conditioning_logs enable row level security;

drop policy if exists "Coaches manage conditioning blocks" on public.conditioning_blocks;
create policy "Coaches manage conditioning blocks"
  on public.conditioning_blocks for all
  using (public.is_coach())
  with check (public.is_coach());

drop policy if exists "Athletes view conditioning blocks in their workouts" on public.conditioning_blocks;
create policy "Athletes view conditioning blocks in their workouts"
  on public.conditioning_blocks for select
  using (exists (
    select 1 from public.workouts w join public.programs p on p.id = w.program_id
    where w.id = workout_id
      and (p.athlete_id = auth.uid() or p.track = public.my_training_program())
  ));

drop policy if exists "Coaches manage conditioning movements" on public.conditioning_movements;
create policy "Coaches manage conditioning movements"
  on public.conditioning_movements for all
  using (public.is_coach())
  with check (public.is_coach());

drop policy if exists "Athletes view conditioning movements in their workouts" on public.conditioning_movements;
create policy "Athletes view conditioning movements in their workouts"
  on public.conditioning_movements for select
  using (exists (
    select 1 from public.conditioning_blocks b
    join public.workouts w on w.id = b.workout_id
    join public.programs p on p.id = w.program_id
    where b.id = conditioning_block_id
      and (p.athlete_id = auth.uid() or p.track = public.my_training_program())
  ));

drop policy if exists "Athletes manage their own conditioning logs" on public.conditioning_logs;
create policy "Athletes manage their own conditioning logs"
  on public.conditioning_logs for all
  using (athlete_id = auth.uid())
  with check (athlete_id = auth.uid());

drop policy if exists "Coaches view conditioning logs" on public.conditioning_logs;
create policy "Coaches view conditioning logs"
  on public.conditioning_logs for select
  using (public.is_coach());

grant select, insert, update, delete on public.conditioning_blocks to authenticated;
grant select, insert, update, delete on public.conditioning_movements to authenticated;
grant select, insert, update, delete on public.conditioning_logs to authenticated;
