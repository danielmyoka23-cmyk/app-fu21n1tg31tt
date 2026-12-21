-- Anonymous posting.
-- The row keeps the real author in author_id so moderation, reports and account
-- enforcement still work. display_author_id is the only author reference any
-- client reads: it is null for anonymous posts, so the embedded author profile
-- resolves to nothing and no identity reaches a public response.

alter table public.posts
  add column is_anonymous boolean not null default false;

alter table public.posts
  add column display_author_id uuid
  generated always as (
    case when is_anonymous then null::uuid else author_id end
  ) stored;

alter table public.posts
  add constraint posts_display_author_id_fkey
  foreign key (display_author_id) references public.profiles (id) on delete cascade;

create index posts_display_author_id_idx on public.posts (display_author_id);
