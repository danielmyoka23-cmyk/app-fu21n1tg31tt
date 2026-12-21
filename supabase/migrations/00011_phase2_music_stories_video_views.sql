-- 1. Music on stories (additive)
alter table public.stories
  add column if not exists music_track_id uuid references public.music_tracks(id) on delete set null,
  add column if not exists music_start_seconds integer not null default 0,
  add column if not exists music_duration_seconds integer not null default 15;

-- 2. Genre browsing for the shared music catalogue
alter table public.music_tracks
  add column if not exists genre text not null default 'Afrobeat';

update public.music_tracks set genre = 'Acoustic'          where title = 'Campus Morning';
update public.music_tracks set genre = 'Bongo Flava'       where title = 'Dar Nights';
update public.music_tracks set genre = 'Lo-fi'             where title = 'Study Session';
update public.music_tracks set genre = 'Afrobeat'          where title = 'Kilimanjaro Sunrise';
update public.music_tracks set genre = 'Amapiano'          where title = 'Tanzanite';
update public.music_tracks set genre = 'Bongo Flava'       where title = 'Bongo Chill';

-- 3. Total video views on posts
alter table public.posts
  add column if not exists view_count integer not null default 0;

-- 4. Unique viewers per video
create table if not exists public.video_views (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  viewer_id uuid not null references public.profiles(id) on delete cascade,
  first_viewed_at timestamptz not null default now(),
  last_viewed_at timestamptz not null default now(),
  view_count integer not null default 1,
  unique (post_id, viewer_id)
);

create index if not exists video_views_post_recent_idx
  on public.video_views (post_id, last_viewed_at desc);

alter table public.video_views enable row level security;

drop policy if exists video_views_select_author on public.video_views;
create policy video_views_select_author on public.video_views
  for select using (
    public.is_owner(auth.uid())
    or exists (select 1 from public.posts p where p.id = post_id and p.author_id = auth.uid())
  );

-- 5. Record a real view: deduped per viewer within 30 minutes, own views excluded
create or replace function public.record_video_view(p_post_id uuid)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_uid uuid := auth.uid();
  v_author uuid;
  v_existing public.video_views;
begin
  if v_uid is null then return; end if;

  select author_id into v_author
  from public.posts
  where id = p_post_id and media_type = 'video' and is_removed = false;

  if v_author is null then return; end if;
  if v_author = v_uid then return; end if;

  select * into v_existing
  from public.video_views
  where post_id = p_post_id and viewer_id = v_uid;

  if v_existing.id is null then
    insert into public.video_views (post_id, viewer_id) values (p_post_id, v_uid);
    update public.posts set view_count = view_count + 1 where id = p_post_id;
  elsif v_existing.last_viewed_at < now() - interval '30 minutes' then
    update public.video_views
      set last_viewed_at = now(), view_count = video_views.view_count + 1
      where id = v_existing.id;
    update public.posts set view_count = view_count + 1 where id = p_post_id;
  end if;
end;
$$;

-- 6. Viewers list: author or platform owner only, newest first, paginated
create or replace function public.fetch_video_viewers(
  p_post_id uuid,
  p_limit integer default 30,
  p_offset integer default 0
)
returns table (
  id uuid,
  username text,
  avatar_url text,
  is_verified boolean,
  viewed_at timestamptz
)
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_author uuid;
begin
  select author_id into v_author from public.posts where id = p_post_id;
  if v_author is null then
    raise exception 'Post not found';
  end if;
  if auth.uid() is distinct from v_author and not public.is_owner(auth.uid()) then
    raise exception 'Not authorized';
  end if;

  return query
  select p.id, p.username, p.avatar_url, p.is_verified, vv.last_viewed_at
  from public.video_views vv
  join public.profiles p on p.id = vv.viewer_id
  where vv.post_id = p_post_id
    and p.account_status = 'active'
  order by vv.last_viewed_at desc
  limit greatest(1, least(p_limit, 100))
  offset greatest(0, p_offset);
end;
$$;

grant execute on function public.record_video_view(uuid) to authenticated;
grant execute on function public.fetch_video_viewers(uuid, integer, integer) to authenticated;