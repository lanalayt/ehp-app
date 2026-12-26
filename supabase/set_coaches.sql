-- Decides who can use the coach dashboard: exactly the emails listed here.
-- Everyone else is set to athlete.
--
-- 1. Run profiles.sql, programs_schema.sql and training_program.sql first.
-- 2. Each person signs up on the site like anyone else (any program will do).
-- 3. Replace the two emails below, then run this in the Supabase SQL editor.
--    Don't commit real email addresses to the repository.
-- If an email has no account, this stops with an error and changes nothing.
do $$
declare
  coach_emails text[] := array[
    'TREVOR_EMAIL_HERE',
    'YOUR_EMAIL_HERE'
  ];
  missing text;
begin
  select string_agg(e, ', ') into missing
    from unnest(coach_emails) e
    where not exists (select 1 from auth.users u where lower(u.email) = lower(trim(e)));
  if missing is not null then
    raise exception 'No account found for: %. Sign up first, or check the spelling.', missing;
  end if;

  update public.profiles p
    set role = case
      when lower(u.email) in (select lower(trim(e)) from unnest(coach_emails) e) then 'coach'
      else 'athlete'
    end
    from auth.users u
    where u.id = p.id;
end;
$$;

-- Shows who has access now.
select p.full_name, u.email, p.role
  from public.profiles p join auth.users u on u.id = p.id
  where p.role = 'coach';
