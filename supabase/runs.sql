-- Self-started runs/conditioning sessions an athlete kicks off themselves,
-- separate from coach-assigned conditioning_blocks. Distance is optional —
-- only filled in when the browser's GPS tracking was used and granted.
create table if not exists public.runs (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.profiles(id) on delete cascade,
  started_at timestamptz not null,
  duration_seconds int not null,
  distance_miles numeric,
  created_at timestamptz not null default now()
);

alter table public.runs enable row level security;

drop policy if exists "Athletes manage their own runs" on public.runs;
create policy "Athletes manage their own runs"
  on public.runs for all
  using (athlete_id = auth.uid())
  with check (athlete_id = auth.uid());

grant select, insert, update, delete on public.runs to authenticated;
