-- The gold-cross "like" button, extended to comments (community_likes
-- already covers post likes).
create table if not exists public.community_comment_likes (
  comment_id uuid not null references public.community_comments(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

alter table public.community_comment_likes enable row level security;

drop policy if exists "Anyone signed in can read comment likes" on public.community_comment_likes;
create policy "Anyone signed in can read comment likes"
  on public.community_comment_likes for select
  using (true);

drop policy if exists "Athletes manage their own comment likes" on public.community_comment_likes;
create policy "Athletes manage their own comment likes"
  on public.community_comment_likes for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

grant select, insert, delete on public.community_comment_likes to authenticated;
