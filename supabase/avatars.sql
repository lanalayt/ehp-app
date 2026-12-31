-- Profile photo support: a column to point at the file, and a public
-- storage bucket to hold it.
alter table public.profiles add column if not exists avatar_url text;

grant update (avatar_url) on public.profiles to authenticated;

-- Public so avatars render directly without signed URLs.
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

-- Avatars are stored at "<user_id>/<filename>", so a user can only write
-- their own folder. Anyone signed in can read any avatar (they're public
-- profile photos, not sensitive data).
create policy "Users upload to their own avatar folder"
  on storage.objects for insert
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Users replace their own avatar files"
  on storage.objects for update
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Users delete their own avatar files"
  on storage.objects for delete
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Anyone can view avatars"
  on storage.objects for select
  using (bucket_id = 'avatars');
