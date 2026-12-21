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
  else
    update public.video_views set last_viewed_at = now() where id = v_existing.id;
  end if;
end;
$$;