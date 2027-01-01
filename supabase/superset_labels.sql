-- Supersets: "1A"/"1B" style labels a coach assigns to grouped Weights
-- exercises, shown to athletes so they know which lifts are paired. Plain
-- (non-superset) exercises just get "1", "2", etc.
alter table public.workout_exercises add column if not exists display_label text;
