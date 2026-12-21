CREATE TEMPORARY TABLE _s (
  k text,
  v text
); DO $$
declare
  v_author uuid; v_track uuid; v_story uuid; v_title text; v_start int; v_dur int;
begin
  select id into v_author from public.profiles where account_status='active' order by created_at limit 1;
  select id, title into v_track, v_title from public.music_tracks where is_active order by title limit 1;

  insert into public.stories (author_id, media_url, media_type, caption, music_track_id, music_start_seconds, music_duration_seconds)
  values (v_author, 'https://example.com/s.jpg', 'image', 'music story test', v_track, 5, 20)
  returning id into v_story;

  select music_start_seconds, music_duration_seconds into v_start, v_dur
  from public.stories where id = v_story;

  insert into _s values ('story_music_track', v_title);
  insert into _s values ('story_clip', v_start || 's-' || (v_start + v_dur) || 's');

  delete from public.stories where id = v_story;
end $$;