alter table public.posts add column if not exists thumbnail_version integer not null default 0;

comment on column public.posts.thumbnail_version is
  'Algorithm version used to generate thumbnail_url; lower values are regenerated on next view.';

create index if not exists posts_thumbnail_stale_idx
  on public.posts (id)
  where media_type = 'video' and thumbnail_version < 2;