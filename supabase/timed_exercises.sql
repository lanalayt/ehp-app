-- Lets a coach mark a Weights exercise as "timed" (e.g. a plank hold, a
-- farmer carry for time) instead of reps. The in-workout player only shows
-- a Time column/input when this is set — otherwise it shows Reps as before.
alter table public.workout_exercises add column if not exists is_timed boolean not null default false;
