-- Per-set targets for Weights exercises (reps/weight/% of max can differ set
-- to set, e.g. a ramping set scheme). When present, this is the source of
-- truth for the exercise player; target_sets/target_reps/target_weight/
-- target_percent stay populated (from the first set) for older code paths.
alter table public.workout_exercises add column if not exists set_targets jsonb;
