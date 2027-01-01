-- Work interval, for formats like Tabata/EMOM that need a work duration
-- distinct from the existing rest/interval field.
alter table public.conditioning_blocks add column if not exists work_seconds int;
