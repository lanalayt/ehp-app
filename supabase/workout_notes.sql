-- Optional coach comments shown on the workout's intro/overview screen.
alter table public.workouts add column if not exists notes text;
