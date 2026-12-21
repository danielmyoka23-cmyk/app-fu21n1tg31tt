alter table public.posts add column if not exists thumbnail_url text;
alter table public.posts add column if not exists music_volume numeric not null default 1;
alter table public.stories add column if not exists music_volume numeric not null default 1;

alter table public.music_tracks add column if not exists owner_id uuid references public.profiles(id) on delete cascade;
alter table public.music_tracks add column if not exists is_user_upload boolean not null default false;
alter table public.music_tracks add column if not exists file_size bigint;

alter table public.music_tracks enable row level security;

drop policy if exists "music_tracks user insert" on public.music_tracks;
create policy "music_tracks user insert" on public.music_tracks
  for insert to authenticated
  with check (owner_id = auth.uid() and is_user_upload = true);

drop policy if exists "music_tracks user delete" on public.music_tracks;
create policy "music_tracks user delete" on public.music_tracks
  for delete to authenticated
  using (owner_id = auth.uid());

drop policy if exists "music user upload" on storage.objects;
create policy "music user upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'music' and (storage.foldername(name))[1] = auth.uid()::text);

create index if not exists posts_thumbnail_missing_idx
  on public.posts (id) where media_type = 'video' and thumbnail_url is null;