CREATE TEMPORARY TABLE _t (
  k text,
  v text
); DO $$
declare v_author uuid; v_post uuid; v_thumb text; v_ver int; v_vol numeric;
begin
  select id into v_author from public.profiles where account_status='active' order by created_at limit 1;
  insert into public.posts (author_id, content, media_url, media_type, thumbnail_url, thumbnail_version, music_volume)
  values (v_author, 'thumb test', 'https://example.com/v.mp4', 'video', 'https://example.com/t.jpg', 2, 0.6)
  returning id into v_post;

  select thumbnail_url, thumbnail_version, music_volume into v_thumb, v_ver, v_vol from public.posts where id = v_post;
  insert into _t values ('thumbnail_url', v_thumb);
  insert into _t values ('thumbnail_version', v_ver::text);
  insert into _t values ('music_volume', v_vol::text);

  update public.posts set thumbnail_url='https://example.com/t2.jpg', thumbnail_version=2 where id=v_post;
  select thumbnail_url into v_thumb from public.posts where id=v_post;
  insert into _t values ('after_update', v_thumb);

  delete from public.posts where id = v_post;
end $$;