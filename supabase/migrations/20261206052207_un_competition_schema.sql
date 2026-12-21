-- UN Competition: categories, competitions, entries, votes, reports.

create table public.competition_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint competition_categories_name_key unique (name),
  constraint competition_categories_slug_key unique (slug)
);

create table public.competitions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  rules text not null default '',
  cover_image_url text,
  category_id uuid references public.competition_categories(id) on delete set null,
  start_at timestamptz not null,
  end_at timestamptz not null,
  status text not null default 'draft',
  is_featured boolean not null default false,
  allow_multiple_entries boolean not null default false,
  participation_open boolean not null default true,
  winners_published boolean not null default false,
  winner_entry_ids uuid[] not null default '{}',
  created_by uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint competitions_status_check check (status in ('draft','active','closed','archived')),
  constraint competitions_dates_check check (end_at > start_at)
);

create table public.competition_entries (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  media_type text not null,
  media_url text not null,
  thumbnail_url text,
  caption text not null default '',
  description text not null default '',
  status text not null default 'pending',
  rejection_reason text,
  like_count integer not null default 0,
  is_removed boolean not null default false,
  created_at timestamptz not null default now(),
  constraint competition_entries_media_type_check check (media_type in ('image','video')),
  constraint competition_entries_status_check check (status in ('pending','approved','rejected'))
);

create table public.competition_entry_likes (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.competition_entries(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint competition_entry_likes_unique unique (entry_id, user_id)
);

create table public.competition_entry_reports (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.competition_entries(id) on delete cascade,
  reporter_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  reason text not null,
  details text not null default '',
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  constraint competition_entry_reports_status_check check (status in ('pending','under_review','resolved','rejected'))
);

create index competitions_status_idx on public.competitions (status, start_at desc);
create index competitions_category_idx on public.competitions (category_id);
create index competition_entries_competition_idx on public.competition_entries (competition_id, status, like_count desc);
create index competition_entries_user_idx on public.competition_entries (user_id);
create index competition_entry_likes_entry_idx on public.competition_entry_likes (entry_id);
create index competition_entry_likes_user_idx on public.competition_entry_likes (user_id);
create index competition_entry_reports_entry_idx on public.competition_entry_reports (entry_id);

create or replace function public.touch_competition_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger competitions_touch_updated_at
before update on public.competitions
for each row execute function public.touch_competition_updated_at();

-- Vote counts are derived from the likes table only, so no client can inflate them.
create or replace function public.sync_competition_entry_like_count()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if tg_op = 'INSERT' then
    update public.competition_entries
      set like_count = like_count + 1
      where id = new.entry_id;
    return new;
  end if;
  update public.competition_entries
    set like_count = greatest(0, like_count - 1)
    where id = old.entry_id;
  return old;
end;
$$;

create trigger competition_entry_likes_sync_count
after insert or delete on public.competition_entry_likes
for each row execute function public.sync_competition_entry_like_count();

create or replace function public.is_competition_owner()
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'owner'
  );
$$;

-- Single backend entry point for voting: enforces eligibility, one vote per
-- account, and a closed competition can never gain new votes.
create or replace function public.toggle_competition_entry_like(p_entry_id uuid)
returns table (liked boolean, like_count integer)
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_uid uuid := auth.uid();
  v_entry public.competition_entries;
  v_comp public.competitions;
  v_exists boolean;
  v_count integer;
begin
  if v_uid is null then
    raise exception 'You must be signed in to vote';
  end if;

  select * into v_entry from public.competition_entries where id = p_entry_id;
  if v_entry.id is null then
    raise exception 'Entry not found';
  end if;
  if v_entry.is_removed or v_entry.status <> 'approved' then
    raise exception 'This entry is not open for voting';
  end if;
  if v_entry.user_id = v_uid then
    raise exception 'You cannot vote for your own entry';
  end if;

  select * into v_comp from public.competitions where id = v_entry.competition_id;
  if v_comp.status <> 'active' or now() > v_comp.end_at then
    raise exception 'Voting is closed for this competition';
  end if;

  select exists (
    select 1 from public.competition_entry_likes
    where entry_id = p_entry_id and user_id = v_uid
  ) into v_exists;

  if v_exists then
    delete from public.competition_entry_likes
      where entry_id = p_entry_id and user_id = v_uid;
  else
    insert into public.competition_entry_likes (entry_id, user_id)
      values (p_entry_id, v_uid);
  end if;

  select e.like_count into v_count
  from public.competition_entries e where e.id = p_entry_id;

  return query select not v_exists, v_count;
end;
$$;

create or replace function public.competition_leaderboard(p_competition_id uuid)
returns table (
  entry_id uuid,
  user_id uuid,
  username text,
  avatar_url text,
  college_name text,
  college_short_name text,
  media_type text,
  media_url text,
  thumbnail_url text,
  caption text,
  like_count integer,
  rank_position bigint,
  is_winner boolean
)
language sql
stable
security definer
set search_path to 'public'
as $$
  select
    e.id,
    e.user_id,
    p.username,
    p.avatar_url,
    c.name,
    c.short_name,
    e.media_type,
    e.media_url,
    e.thumbnail_url,
    e.caption,
    e.like_count,
    rank() over (order by e.like_count desc, e.created_at asc),
    e.id = any(coalesce(comp.winner_entry_ids, '{}'))
  from public.competition_entries e
  join public.profiles p on p.id = e.user_id
  left join public.colleges c on c.id = p.college_id
  join public.competitions comp on comp.id = e.competition_id
  where e.competition_id = p_competition_id
    and e.status = 'approved'
    and e.is_removed = false
  order by e.like_count desc, e.created_at asc;
$$;

alter table public.competition_categories enable row level security;
alter table public.competitions enable row level security;
alter table public.competition_entries enable row level security;
alter table public.competition_entry_likes enable row level security;
alter table public.competition_entry_reports enable row level security;

create policy competition_categories_anon_read on public.competition_categories
  for select to anon using (true);
create policy competition_categories_auth_read on public.competition_categories
  for select to authenticated using (true);
create policy competition_categories_owner_insert on public.competition_categories
  for insert to authenticated with check (public.is_competition_owner());
create policy competition_categories_owner_update on public.competition_categories
  for update to authenticated using (public.is_competition_owner()) with check (public.is_competition_owner());
create policy competition_categories_owner_delete on public.competition_categories
  for delete to authenticated using (public.is_competition_owner());
create policy competition_categories_anon_insert on public.competition_categories
  for insert to anon with check (false);
create policy competition_categories_anon_update on public.competition_categories
  for update to anon using (false) with check (false);
create policy competition_categories_anon_delete on public.competition_categories
  for delete to anon using (false);

create policy competitions_anon_read on public.competitions
  for select to anon using (status <> 'draft');
create policy competitions_auth_read on public.competitions
  for select to authenticated using (status <> 'draft' or public.is_competition_owner());
create policy competitions_owner_insert on public.competitions
  for insert to authenticated with check (public.is_competition_owner());
create policy competitions_owner_update on public.competitions
  for update to authenticated using (public.is_competition_owner()) with check (public.is_competition_owner());
create policy competitions_owner_delete on public.competitions
  for delete to authenticated using (public.is_competition_owner());
create policy competitions_anon_insert on public.competitions
  for insert to anon with check (false);
create policy competitions_anon_update on public.competitions
  for update to anon using (false) with check (false);
create policy competitions_anon_delete on public.competitions
  for delete to anon using (false);

create policy competition_entries_anon_read on public.competition_entries
  for select to anon using (status = 'approved' and is_removed = false);
create policy competition_entries_auth_read on public.competition_entries
  for select to authenticated using (
    (status = 'approved' and is_removed = false)
    or user_id = auth.uid()
    or public.is_competition_owner()
  );
create policy competition_entries_auth_insert on public.competition_entries
  for insert to authenticated with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.competitions c
      where c.id = competition_id
        and c.status = 'active'
        and c.participation_open
        and now() between c.start_at and c.end_at
    )
  );
create policy competition_entries_auth_update on public.competition_entries
  for update to authenticated
  using (user_id = auth.uid() or public.is_competition_owner())
  with check (user_id = auth.uid() or public.is_competition_owner());
create policy competition_entries_auth_delete on public.competition_entries
  for delete to authenticated using (user_id = auth.uid() or public.is_competition_owner());
create policy competition_entries_anon_insert on public.competition_entries
  for insert to anon with check (false);
create policy competition_entries_anon_update on public.competition_entries
  for update to anon using (false) with check (false);
create policy competition_entries_anon_delete on public.competition_entries
  for delete to anon using (false);

create policy competition_entry_likes_anon_read on public.competition_entry_likes
  for select to anon using (true);
create policy competition_entry_likes_auth_read on public.competition_entry_likes
  for select to authenticated using (true);
create policy competition_entry_likes_auth_insert on public.competition_entry_likes
  for insert to authenticated with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.competition_entries e
      join public.competitions c on c.id = e.competition_id
      where e.id = entry_id
        and e.status = 'approved'
        and e.is_removed = false
        and e.user_id <> auth.uid()
        and c.status = 'active'
        and now() <= c.end_at
    )
  );
create policy competition_entry_likes_auth_delete on public.competition_entry_likes
  for delete to authenticated using (user_id = auth.uid());
create policy competition_entry_likes_anon_insert on public.competition_entry_likes
  for insert to anon with check (false);
create policy competition_entry_likes_anon_update on public.competition_entry_likes
  for update to anon using (false) with check (false);
create policy competition_entry_likes_anon_delete on public.competition_entry_likes
  for delete to anon using (false);

create policy competition_entry_reports_auth_read on public.competition_entry_reports
  for select to authenticated using (reporter_id = auth.uid() or public.is_competition_owner());
create policy competition_entry_reports_auth_insert on public.competition_entry_reports
  for insert to authenticated with check (reporter_id = auth.uid());
create policy competition_entry_reports_owner_update on public.competition_entry_reports
  for update to authenticated using (public.is_competition_owner()) with check (public.is_competition_owner());
create policy competition_entry_reports_owner_delete on public.competition_entry_reports
  for delete to authenticated using (public.is_competition_owner());
create policy competition_entry_reports_anon_read on public.competition_entry_reports
  for select to anon using (false);
create policy competition_entry_reports_anon_insert on public.competition_entry_reports
  for insert to anon with check (false);
create policy competition_entry_reports_anon_update on public.competition_entry_reports
  for update to anon using (false) with check (false);
create policy competition_entry_reports_anon_delete on public.competition_entry_reports
  for delete to anon using (false);

insert into public.competition_categories (name, slug, sort_order) values
  ('Singing', 'singing', 1),
  ('Dancing', 'dancing', 2),
  ('Comedy', 'comedy', 3),
  ('Acting', 'acting', 4),
  ('Fashion and Style', 'fashion-and-style', 5),
  ('Photography', 'photography', 6),
  ('Innovation', 'innovation', 7),
  ('Educational Talent', 'educational-talent', 8),
  ('Other creative talents', 'other-creative-talents', 9);
