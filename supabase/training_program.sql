-- Stores which program (TRAIN or BUILT) an athlete picked at sign up.
-- Run once in the Supabase SQL editor, after profiles.sql. Safe to re-run.
-- Accounts created before this have no choice recorded (null).
alter table public.profiles
  add column if not exists training_program text
  check (training_program in ('train', 'built'));

-- Same as in profiles.sql, plus the program choice. Anything unrecognized is
-- saved as null, so a bad value can never block someone from signing up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  chosen text := new.raw_user_meta_data ->> 'training_program';
begin
  insert into public.profiles (id, full_name, role, training_program)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    'athlete',
    case when chosen in ('train', 'built') then chosen end
  );
  return new;
end;
$$;
