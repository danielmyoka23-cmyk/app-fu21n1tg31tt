create or replace function public.can_view_stories(viewer uuid, author uuid)
returns boolean
language sql
stable security definer
set search_path to 'public'
as $$
  select case
    when viewer is null then false
    when viewer = author then true
    when public.is_owner(viewer) then true
    when public.is_blocked_between(viewer, author) then false
    else public.is_following(viewer, author)
  end;
$$;

drop policy stories_select on public.stories;

create policy stories_select on public.stories
  for select to authenticated
  using (
    (is_removed = false and expires_at > now() and public.can_view_stories(auth.uid(), author_id))
    or auth.uid() = author_id
    or public.is_owner(auth.uid())
  );
