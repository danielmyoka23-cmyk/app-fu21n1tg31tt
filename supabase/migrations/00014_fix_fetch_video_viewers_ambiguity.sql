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
  select po.author_id into v_author from public.posts po where po.id = p_post_id;
  if v_author is null then
    raise exception 'Post not found';
  end if;
  if auth.uid() is distinct from v_author and not public.is_owner(auth.uid()) then
    raise exception 'Not authorized';
  end if;

  return query
  select pr.id, pr.username, pr.avatar_url, pr.is_verified, vv.last_viewed_at
  from public.video_views vv
  join public.profiles pr on pr.id = vv.viewer_id
  where vv.post_id = p_post_id
    and pr.account_status = 'active'
  order by vv.last_viewed_at desc
  limit greatest(1, least(p_limit, 100))
  offset greatest(0, p_offset);
end;
$$;

grant execute on function public.fetch_video_viewers(uuid, integer, integer) to authenticated;