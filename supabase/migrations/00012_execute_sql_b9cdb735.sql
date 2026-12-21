CREATE TEMPORARY TABLE _r (
  k text,
  v text
); DO $$
declare
  v_post uuid; v_author uuid; v_viewer uuid; v_other uuid;
  c1 int; c2 int; c3 int; denied boolean := false;
begin
  select id, author_id into v_post, v_author from public.posts where media_type='video' and is_removed=false limit 1;
  if v_post is null then
    insert into _r values ('status','no video post available');
    return;
  end if;

  select id into v_viewer from public.profiles where id <> v_author and account_status='active' limit 1;
  select id into v_other from public.profiles where id <> v_author and id <> v_viewer and account_status='active' limit 1;

  perform set_config('request.jwt.claims', json_build_object('sub', v_viewer)::text, true);
  select view_count into c1 from public.posts where id=v_post;
  perform public.record_video_view(v_post);
  perform public.record_video_view(v_post);
  select view_count into c2 from public.posts where id=v_post;

  perform set_config('request.jwt.claims', json_build_object('sub', v_author)::text, true);
  select count(*) into c3 from public.fetch_video_viewers(v_post, 30, 0);

  if v_other is not null then
    perform set_config('request.jwt.claims', json_build_object('sub', v_other)::text, true);
    begin
      perform public.fetch_video_viewers(v_post, 30, 0);
    exception when others then
      denied := true;
    end;
  end if;

  insert into _r values ('post', v_post::text);
  insert into _r values ('views_before', c1::text);
  insert into _r values ('views_after_two_calls', c2::text);
  insert into _r values ('viewers_visible_to_author', c3::text);
  insert into _r values ('non_author_denied', denied::text);

  delete from public.video_views where post_id=v_post and viewer_id=v_viewer;
  update public.posts set view_count = c1 where id=v_post;
end $$;