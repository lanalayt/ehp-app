-- Photo attachments for Community posts: a column to point at the file,
-- and a public storage bucket to hold it.
alter table public.community_posts add column if not exists image_url text;

-- Public so images render directly without signed URLs.
insert into storage.buckets (id, name, public)
values ('community-images', 'community-images', true)
on conflict (id) do nothing;

-- Images are stored at "<user_id>/<filename>", so a user can only write
-- their own folder. Anyone signed in can view any of them (they're already
-- public posts, not sensitive data).
create policy "Users upload to their own community-images folder"
  on storage.objects for insert
  with check (bucket_id = 'community-images' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Users delete their own community-images files"
  on storage.objects for delete
  using (bucket_id = 'community-images' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Anyone can view community-images"
  on storage.objects for select
  using (bucket_id = 'community-images');
