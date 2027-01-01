-- Optional name for a conditioning block (e.g. "Helen", "Friday Burner"),
-- separate from the overall workout's title.
alter table public.conditioning_blocks add column if not exists name text;
