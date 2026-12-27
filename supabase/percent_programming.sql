-- Lets a coach prescribe a lift as a percent of the athlete's estimated max
-- (e.g. "80%") instead of, or alongside, a plain weight description.
-- No separate "current max" is stored anywhere — see src/lib/one-rep-max.ts
-- for why: the estimate is always the best ever seen in logged history, so a
-- lighter deload week can never make it look like the athlete got weaker.
alter table public.workout_exercises add column if not exists target_percent numeric;
