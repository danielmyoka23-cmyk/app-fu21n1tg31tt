CREATE TEMPORARY TABLE _v (
  k text,
  v text
); DO $$
declare v_user uuid; v_id uuid; c_cat int; c_all int;
begin
  select id into v_user from public.profiles where account_status='active' limit 1;

  insert into public.music_tracks (title, artist, audio_url, duration_seconds, genre, license, is_active, is_user_upload, owner_id, file_size)
  values ('Device test','From your device','https://example.com/a.mp3', 30, 'From device','User-provided audio', true, true, v_user, 1024)
  returning id into v_id;

  select count(*) into c_cat from public.music_tracks where is_active and not is_user_upload;
  select count(*) into c_all from public.music_tracks where is_active;

  insert into _v values ('catalogue_rows', c_cat::text);
  insert into _v values ('all_active_rows', c_all::text);
  insert into _v values ('user_upload_hidden_from_catalogue', (c_all > c_cat)::text);

  delete from public.music_tracks where id = v_id;
end $$;