DO $$
declare aid uuid; cnt int;
begin
  insert into public.announcements (title, content, status, published_at)
  values ('Trigger test', 'temp', 'draft', now()) returning id into aid;

  update public.announcements set status = 'published' where id = aid;

  select count(*) into cnt from public.notifications
  where type = 'announcement' and entity_id = aid;

  raise notice 'announcement notifications created: %', cnt;

  delete from public.notifications where type = 'announcement' and entity_id = aid;
  delete from public.announcements where id = aid;
end $$;