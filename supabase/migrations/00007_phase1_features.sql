-- ============================================================
-- PHASE 1: chat deletion, message replies, music, advertisements,
-- smarter notifications. All changes are additive.
-- ============================================================

-- ---------- 2. DELETE CHAT ----------
alter table public.conversations
  add column if not exists user1_deleted_at timestamptz,
  add column if not exists user2_deleted_at timestamptz;

create or replace function public.delete_conversation(
  p_conversation uuid,
  p_for_everyone boolean default false
)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  conv public.conversations;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  select * into conv from public.conversations where id = p_conversation;
  if conv.id is null then
    raise exception 'Conversation not found';
  end if;
  if auth.uid() <> conv.user1_id and auth.uid() <> conv.user2_id then
    raise exception 'Not authorized';
  end if;

  if p_for_everyone then
    delete from public.typing_indicators where conversation_id = p_conversation;
    delete from public.messages where conversation_id = p_conversation;
    delete from public.conversations where id = p_conversation;
  else
    if conv.user1_id = auth.uid() then
      update public.conversations set user1_deleted_at = now() where id = p_conversation;
    else
      update public.conversations set user2_deleted_at = now() where id = p_conversation;
    end if;
  end if;
end;
$$;

-- ---------- 4. REPLY TO SPECIFIC MESSAGE ----------
alter table public.messages
  add column if not exists reply_to_id uuid references public.messages(id) on delete set null;

create index if not exists messages_reply_to_idx on public.messages (reply_to_id);

-- ---------- 5. MUSIC CATALOGUE ----------
create table if not exists public.music_tracks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  artist text not null,
  audio_url text not null,
  duration_seconds integer not null default 20,
  license text not null default 'CC0 - original recording',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.music_tracks enable row level security;

drop policy if exists music_tracks_select on public.music_tracks;
create policy music_tracks_select on public.music_tracks
  for select using (is_active = true or public.is_owner(auth.uid()));

drop policy if exists music_tracks_insert_owner on public.music_tracks;
create policy music_tracks_insert_owner on public.music_tracks
  for insert with check (public.is_owner(auth.uid()));

drop policy if exists music_tracks_update_owner on public.music_tracks;
create policy music_tracks_update_owner on public.music_tracks
  for update using (public.is_owner(auth.uid())) with check (public.is_owner(auth.uid()));

drop policy if exists music_tracks_delete_owner on public.music_tracks;
create policy music_tracks_delete_owner on public.music_tracks
  for delete using (public.is_owner(auth.uid()));

alter table public.posts
  add column if not exists music_track_id uuid references public.music_tracks(id) on delete set null,
  add column if not exists music_start_seconds integer not null default 0,
  add column if not exists music_duration_seconds integer not null default 15;

-- ---------- 6. ADVERTISEMENTS ----------
do $$ begin
  create type public.ad_status as enum ('draft','scheduled','active','paused','expired');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.ad_placement as enum ('home_feed','discovery');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.ad_media_kind as enum ('image','video');
exception when duplicate_object then null; end $$;

create table if not exists public.advertisements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  sponsor_name text not null,
  description text not null default '',
  media_url text,
  media_type public.ad_media_kind not null default 'image',
  link_url text,
  placement public.ad_placement not null default 'home_feed',
  start_date timestamptz not null default now(),
  end_date timestamptz not null default now() + interval '30 days',
  status public.ad_status not null default 'draft',
  impression_count integer not null default 0,
  click_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.advertisements enable row level security;

drop policy if exists ads_select on public.advertisements;
create policy ads_select on public.advertisements
  for select using (
    public.is_owner(auth.uid())
    or (status = 'active' and now() between start_date and end_date)
  );

drop policy if exists ads_insert_owner on public.advertisements;
create policy ads_insert_owner on public.advertisements
  for insert with check (public.is_owner(auth.uid()));

drop policy if exists ads_update_owner on public.advertisements;
create policy ads_update_owner on public.advertisements
  for update using (public.is_owner(auth.uid())) with check (public.is_owner(auth.uid()));

drop policy if exists ads_delete_owner on public.advertisements;
create policy ads_delete_owner on public.advertisements
  for delete using (public.is_owner(auth.uid()));

create table if not exists public.ad_events (
  id uuid primary key default gen_random_uuid(),
  ad_id uuid not null references public.advertisements(id) on delete cascade,
  user_id uuid,
  event_type text not null check (event_type in ('impression','click')),
  created_at timestamptz not null default now()
);

alter table public.ad_events enable row level security;

drop policy if exists ad_events_select_owner on public.ad_events;
create policy ad_events_select_owner on public.ad_events
  for select using (public.is_owner(auth.uid()));

create index if not exists ad_events_ad_idx on public.ad_events (ad_id, event_type, created_at desc);

create or replace function public.record_ad_impression(p_ad_id uuid)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if auth.uid() is null then return; end if;
  if not exists (
    select 1 from public.advertisements
    where id = p_ad_id and status = 'active' and now() between start_date and end_date
  ) then return; end if;

  -- one impression per viewer per ad per hour
  if exists (
    select 1 from public.ad_events
    where ad_id = p_ad_id and user_id = auth.uid()
      and event_type = 'impression' and created_at > now() - interval '1 hour'
  ) then return; end if;

  insert into public.ad_events (ad_id, user_id, event_type) values (p_ad_id, auth.uid(), 'impression');
  update public.advertisements set impression_count = impression_count + 1 where id = p_ad_id;
end;
$$;

create or replace function public.record_ad_click(p_ad_id uuid)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if auth.uid() is null then return; end if;
  if not exists (
    select 1 from public.advertisements
    where id = p_ad_id and status = 'active' and now() between start_date and end_date
  ) then return; end if;

  insert into public.ad_events (ad_id, user_id, event_type) values (p_ad_id, auth.uid(), 'click');
  update public.advertisements set click_count = click_count + 1 where id = p_ad_id;
end;
$$;

-- ---------- 3. SMART NOTIFICATIONS ----------
create index if not exists notifications_dedupe_idx
  on public.notifications (user_id, type, entity_id, is_read);

create or replace function public.notify_on_message()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  recipient uuid;
  uname text;
  pref boolean;
  existing uuid;
begin
  select case when user1_id = NEW.sender_id then user2_id else user1_id end into recipient
  from public.conversations where id = NEW.conversation_id;
  if recipient is null then return null; end if;

  -- a new message revives a conversation the recipient had removed
  update public.conversations
  set user1_deleted_at = case when user1_id = recipient then null else user1_deleted_at end,
      user2_deleted_at = case when user2_id = recipient then null else user2_deleted_at end,
      last_message_at = NEW.created_at
  where id = NEW.conversation_id;

  select notify_messages into pref from public.profiles where id = recipient;
  if coalesce(pref, true) = false then return null; end if;

  select username into uname from public.profiles where id = NEW.sender_id;

  -- collapse unread message notifications from the same conversation
  select id into existing from public.notifications
  where user_id = recipient and type = 'message'
    and entity_id = NEW.conversation_id and is_read = false
  limit 1;

  if existing is not null then
    update public.notifications
    set content = coalesce(uname, 'Someone') || ' sent you a message',
        actor_id = NEW.sender_id,
        created_at = now()
    where id = existing;
  else
    insert into public.notifications (user_id, actor_id, type, entity_id, content)
    values (recipient, NEW.sender_id, 'message', NEW.conversation_id,
            coalesce(uname, 'Someone') || ' sent you a message');
  end if;

  return null;
end;
$$;

create or replace function public.notify_on_comment()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  post_author uuid;
  parent_author uuid;
  uname text;
  pref boolean;
begin
  select username into uname from public.profiles where id = NEW.author_id;

  if NEW.parent_id is not null then
    select author_id into parent_author from public.comments where id = NEW.parent_id;
    if parent_author is not null and parent_author <> NEW.author_id then
      select notify_comments into pref from public.profiles where id = parent_author;
      if coalesce(pref, true) then
        insert into public.notifications (user_id, actor_id, type, entity_id, content)
        values (parent_author, NEW.author_id, 'reply', NEW.post_id,
                coalesce(uname, 'Someone') || ' replied to your comment');
      end if;
    end if;
  end if;

  select author_id into post_author from public.posts where id = NEW.post_id;
  if post_author is not null and post_author <> NEW.author_id
     and post_author is distinct from parent_author then
    select notify_comments into pref from public.profiles where id = post_author;
    if coalesce(pref, true) then
      insert into public.notifications (user_id, actor_id, type, entity_id, content)
      values (post_author, NEW.author_id, 'comment', NEW.post_id,
              coalesce(uname, 'Someone') || ' commented on your post');
    end if;
  end if;

  return null;
end;
$$;

create or replace function public.notify_on_like()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  post_author uuid;
  uname text;
  pref boolean;
begin
  select author_id into post_author from public.posts where id = NEW.post_id;
  if post_author is null or post_author = NEW.user_id then return null; end if;

  select notify_likes into pref from public.profiles where id = post_author;
  if coalesce(pref, true) = false then return null; end if;

  -- at most one unread like notification per actor per post
  if exists (
    select 1 from public.notifications
    where user_id = post_author and actor_id = NEW.user_id
      and type = 'like' and entity_id = NEW.post_id and is_read = false
  ) then
    return null;
  end if;

  select username into uname from public.profiles where id = NEW.user_id;
  insert into public.notifications (user_id, actor_id, type, entity_id, content)
  values (post_author, NEW.user_id, 'like', NEW.post_id,
          coalesce(uname, 'Someone') || ' liked your post');

  return null;
end;
$$;

drop trigger if exists post_likes_notify on public.post_likes;
create trigger post_likes_notify
after insert on public.post_likes
for each row execute function public.notify_on_like();

create or replace function public.notify_on_follow()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  uname text;
  pref boolean;
begin
  select notify_follows into pref from public.profiles where id = NEW.following_id;
  if coalesce(pref, true) = false then return null; end if;

  select username into uname from public.profiles where id = NEW.follower_id;

  if NEW.status = 'pending' then
    insert into public.notifications (user_id, actor_id, type, entity_id, content)
    values (NEW.following_id, NEW.follower_id, 'follow_request', NEW.follower_id,
            coalesce(uname, 'Someone') || ' requested to follow you');
  else
    insert into public.notifications (user_id, actor_id, type, entity_id, content)
    values (NEW.following_id, NEW.follower_id, 'follow', NEW.follower_id,
            coalesce(uname, 'Someone') || ' started following you');
  end if;

  return null;
end;
$$;

-- ---------- STORAGE ----------
insert into storage.buckets (id, name, public) values ('ads', 'ads', true)
  on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('music', 'music', true)
  on conflict (id) do nothing;

drop policy if exists "ads public read" on storage.objects;
create policy "ads public read" on storage.objects
  for select using (bucket_id = 'ads');

drop policy if exists "ads owner write" on storage.objects;
create policy "ads owner write" on storage.objects
  for insert with check (bucket_id = 'ads' and public.is_owner(auth.uid()));

drop policy if exists "ads owner update" on storage.objects;
create policy "ads owner update" on storage.objects
  for update using (bucket_id = 'ads' and public.is_owner(auth.uid()));

drop policy if exists "ads owner delete" on storage.objects;
create policy "ads owner delete" on storage.objects
  for delete using (bucket_id = 'ads' and public.is_owner(auth.uid()));

drop policy if exists "music public read" on storage.objects;
create policy "music public read" on storage.objects
  for select using (bucket_id = 'music');

drop policy if exists "music owner write" on storage.objects;
create policy "music owner write" on storage.objects
  for insert with check (bucket_id = 'music' and public.is_owner(auth.uid()));
