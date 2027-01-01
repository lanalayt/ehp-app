-- Backs the in-workout conditioning timer and its opt-in daily leaderboard.
alter table public.conditioning_logs add column if not exists elapsed_seconds int;
alter table public.conditioning_logs add column if not exists shared_to_leaderboard boolean not null default false;

-- Lets athletes see OTHER athletes' results for a conditioning block they
-- can also see, but only the ones marked shared — private by default.
drop policy if exists "Athletes view shared leaderboard entries" on public.conditioning_logs;
create policy "Athletes view shared leaderboard entries"
  on public.conditioning_logs for select
  using (
    shared_to_leaderboard = true
    and exists (
      select 1
      from public.conditioning_blocks cb
      join public.workouts w on w.id = cb.workout_id
      join public.programs p on p.id = w.program_id
      where cb.id = conditioning_logs.conditioning_block_id
        and (p.athlete_id = auth.uid() or p.track = public.my_training_program())
    )
  );

-- Display names need to be visible teammate-to-teammate for the leaderboard
-- (and for Community, which already assumed this and silently fell back to
-- "Athlete" without it). Nothing sensitive lives in profiles besides this.
drop policy if exists "Users can view own profile" on public.profiles;
drop policy if exists "Authenticated users can view profile names" on public.profiles;
create policy "Authenticated users can view profile names"
  on public.profiles for select
  using (true);
