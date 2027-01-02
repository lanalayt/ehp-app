-- A workout should only ever have one conditioning block. Without this,
-- a double-submitted save could silently create a duplicate, which then
-- made the app's "one block per workout" queries quietly return nothing
-- (exactly what happened to "Leg Day" on 2027-01-01).
alter table public.conditioning_blocks
  add constraint conditioning_blocks_workout_id_key unique (workout_id);
