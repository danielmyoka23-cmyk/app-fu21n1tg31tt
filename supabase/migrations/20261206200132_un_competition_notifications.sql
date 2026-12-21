-- Competition notifications and live leaderboard realtime.

create or replace function public.notify_on_competition_publish()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if new.status = 'active' and old.status is distinct from 'active' then
    insert into public.notifications (user_id, actor_id, type, entity_id, content)
    select p.id, new.created_by, 'competition_new', new.id,
      'New competition: ' || new.title
    from public.profiles p
    where p.account_status = 'active'
      and p.id <> new.created_by;
  end if;
  return new;
end;
$$;

create trigger competitions_notify_publish
after update on public.competitions
for each row execute function public.notify_on_competition_publish();

create or replace function public.notify_on_competition_entry_status()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if new.status is distinct from old.status and new.status in ('approved', 'rejected') then
    insert into public.notifications (user_id, actor_id, type, entity_id, content)
    values (
      new.user_id,
      null,
      case when new.status = 'approved' then 'competition_entry_approved' else 'competition_entry_rejected' end,
      new.id,
      case when new.status = 'approved'
        then 'Your competition entry was approved and is now live'
        else 'Your competition entry was not approved'
      end
    );
  end if;
  return new;
end;
$$;

create trigger competition_entries_notify_status
after update on public.competition_entries
for each row execute function public.notify_on_competition_entry_status();

create or replace function public.notify_on_competition_winners()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if new.winners_published and not old.winners_published then
    insert into public.notifications (user_id, actor_id, type, entity_id, content)
    select e.user_id, null, 'competition_winner', new.id,
      'You are a winner in ' || new.title
    from public.competition_entries e
    where e.id = any(new.winner_entry_ids);
  end if;
  return new;
end;
$$;

create trigger competitions_notify_winners
after update on public.competitions
for each row execute function public.notify_on_competition_winners();

create or replace function public.send_competition_closing_reminders()
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  insert into public.notifications (user_id, actor_id, type, entity_id, content)
  select distinct e.user_id, null, 'competition_closing', c.id,
    'Voting closes soon for ' || c.title
  from public.competition_entries e
  join public.competitions c on c.id = e.competition_id
  where c.status = 'active'
    and c.end_at between now() and now() + interval '24 hours'
    and not exists (
      select 1 from public.notifications n
      where n.user_id = e.user_id
        and n.type = 'competition_closing'
        and n.entity_id = c.id
    );
end;
$$;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule(
      'competition-closing-reminders',
      '0 8 * * *',
      'select public.send_competition_closing_reminders();'
    );
  else
    raise notice 'pg_cron is not installed; competition closing reminders must be scheduled manually.';
  end if;
end;
$$;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'competition_entries'
  ) then
    alter publication supabase_realtime add table public.competition_entries;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'competition_entry_likes'
  ) then
    alter publication supabase_realtime add table public.competition_entry_likes;
  end if;
end;
$$;
