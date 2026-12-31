-- Daily Gospel: one coach-written devotional per day. Read-only for
-- athletes — no comments/reactions on these, just the Training tab's
-- "Daily Gospel" circle showing today's entry (and past ones below it).
create table if not exists public.devotionals (
  id uuid primary key default gen_random_uuid(),
  devotional_date date not null unique,
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);

alter table public.devotionals enable row level security;

drop policy if exists "Anyone signed in can read devotionals" on public.devotionals;
create policy "Anyone signed in can read devotionals"
  on public.devotionals for select
  using (true);

drop policy if exists "Coaches manage devotionals" on public.devotionals;
create policy "Coaches manage devotionals"
  on public.devotionals for all
  using (public.is_coach())
  with check (public.is_coach());

grant select, insert, update, delete on public.devotionals to authenticated;

-- Community message boards. "board" is a fixed set rather than its own
-- table since there are only four and they don't change.
create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  board text not null check (board in ('everyone', 'coach_only', 'built', 'train')),
  body text not null,
  created_at timestamptz not null default now()
);

alter table public.community_posts enable row level security;

-- Every board is readable by everyone signed in, including coach_only —
-- the restriction there is on who can start a new post, not who can see it.
drop policy if exists "Anyone signed in can read posts" on public.community_posts;
create policy "Anyone signed in can read posts"
  on public.community_posts for select
  using (true);

drop policy if exists "Athletes post to open boards" on public.community_posts;
create policy "Athletes post to open boards"
  on public.community_posts for insert
  with check (
    author_id = auth.uid()
    and (board <> 'coach_only' or public.is_coach())
  );

drop policy if exists "Authors edit their own posts" on public.community_posts;
create policy "Authors edit their own posts"
  on public.community_posts for update
  using (author_id = auth.uid())
  with check (author_id = auth.uid());

drop policy if exists "Authors or coaches delete posts" on public.community_posts;
create policy "Authors or coaches delete posts"
  on public.community_posts for delete
  using (author_id = auth.uid() or public.is_coach());

grant select, insert, update, delete on public.community_posts to authenticated;

create table if not exists public.community_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

alter table public.community_comments enable row level security;

drop policy if exists "Anyone signed in can read comments" on public.community_comments;
create policy "Anyone signed in can read comments"
  on public.community_comments for select
  using (true);

-- Anyone can reply, even on a Coach Only post — the posting restriction is
-- only on who can start the thread.
drop policy if exists "Anyone signed in can comment" on public.community_comments;
create policy "Anyone signed in can comment"
  on public.community_comments for insert
  with check (author_id = auth.uid());

drop policy if exists "Authors or coaches delete comments" on public.community_comments;
create policy "Authors or coaches delete comments"
  on public.community_comments for delete
  using (author_id = auth.uid() or public.is_coach());

grant select, insert, delete on public.community_comments to authenticated;

-- The "like" button — styled as a gold cross in the UI, not a heart.
create table if not exists public.community_likes (
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

alter table public.community_likes enable row level security;

drop policy if exists "Anyone signed in can read likes" on public.community_likes;
create policy "Anyone signed in can read likes"
  on public.community_likes for select
  using (true);

drop policy if exists "Athletes manage their own likes" on public.community_likes;
create policy "Athletes manage their own likes"
  on public.community_likes for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

grant select, insert, delete on public.community_likes to authenticated;
