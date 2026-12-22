create table if not exists public.watch_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  media_key text not null,
  media_id bigint not null,
  media_type text not null check (media_type in ('movie', 'tv', 'anime')),
  title text not null,
  poster text,
  backdrop text,
  rating numeric(3, 1) default 0,
  year text default '',
  season integer,
  episode integer,
  audio text check (audio in ('sub', 'dub')),
  watched_at timestamptz not null default now(),
  unique (user_id, media_key)
);

create index if not exists watch_history_user_watched_idx
  on public.watch_history (user_id, watched_at desc);

alter table public.watch_history enable row level security;

create policy "Users can view their own watch history"
  on public.watch_history for select
  using (auth.uid() = user_id);

create policy "Users can insert their own watch history"
  on public.watch_history for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own watch history"
  on public.watch_history for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own watch history"
  on public.watch_history for delete
  using (auth.uid() = user_id);

-- Want to Watch (Watchlist) table
create table if not exists public.watchlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  media_key text not null,
  media_id bigint not null,
  media_type text not null check (media_type in ('movie', 'tv', 'anime')),
  title text not null,
  poster text,
  backdrop text,
  rating numeric(3, 1) default 0,
  year text default '',
  added_at timestamptz not null default now(),
  unique (user_id, media_key)
);

create index if not exists watchlist_user_added_idx
  on public.watchlist (user_id, added_at desc);

alter table public.watchlist enable row level security;

create policy "Users can view their own watchlist"
  on public.watchlist for select
  using (auth.uid() = user_id);

create policy "Users can insert into their own watchlist"
  on public.watchlist for insert
  with check (auth.uid() = user_id);

create policy "Users can delete from their own watchlist"
  on public.watchlist for delete
  using (auth.uid() = user_id);
