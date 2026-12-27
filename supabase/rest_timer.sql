-- Optional rest period (seconds) between sets of a Weights exercise, so the
-- in-workout player can run a real countdown timer. Null means no timer shown.
alter table public.workout_exercises add column if not exists rest_seconds int;
