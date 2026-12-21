create or replace function public.notify_on_announcement_publish()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if new.status = 'published' and coalesce(old.status::text, '') <> 'published' then
    insert into public.notifications (user_id, actor_id, type, entity_id, content)
    select p.id, null, 'announcement', new.id, new.title
    from public.profiles p
    where p.account_status = 'active'
      and p.notify_announcements = true
      and (new.target_college_id is null or p.college_id = new.target_college_id)
      and not exists (
        select 1 from public.notifications n
        where n.user_id = p.id and n.type = 'announcement' and n.entity_id = new.id
      );
  end if;
  return null;
end;
$$;

drop trigger if exists announcements_publish_notify on public.announcements;
create trigger announcements_publish_notify
after update on public.announcements
for each row execute function public.notify_on_announcement_publish();