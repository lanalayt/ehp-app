-- Self-started runs/conditioning sessions an athlete kicks off themselves,
-- separate from coach-assigned conditioning_blocks. Distance and the fastest
-- splits are only filled in when GPS tracking was used and granted; a
-- manually-logged run just has duration.
create table if not exists public.runs (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.profiles(id) on delete cascade,
  started_at timestamptz not null,
  duration_seconds int not null,
  distance_miles numeric,
  created_at timestamptz not null default now()
);

alter table public.runs add column if not exists fastest_mile_seconds int;
alter table public.runs add column if not exists fastest_5k_seconds int;
alter table public.runs add column if not exists fastest_10k_seconds int;

alter table public.runs enable row level security;

drop policy if exists "Athletes manage their own runs" on public.runs;
create policy "Athletes manage their own runs"
  on public.runs for all
  using (athlete_id = auth.uid())
  with check (athlete_id = auth.uid());

grant select, insert, update, delete on public.runs to authenticated;
