-- Per-message deletion, forwarding, and forwarded-attachment access.

alter table public.messages
  add column deleted_for_everyone_at timestamptz,
  add column is_forwarded boolean not null default false;

create index messages_attachment_url_idx
  on public.messages (attachment_url)
  where attachment_url is not null;

create table public.message_deletions (
  message_id uuid not null references public.messages(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (message_id, user_id)
);

create index message_deletions_user_conversation_idx
  on public.message_deletions (user_id, conversation_id);

alter table public.message_deletions enable row level security;

create policy message_deletions_select on public.message_deletions
  for select to authenticated
  using (user_id = auth.uid());

create policy message_deletions_insert on public.message_deletions
  for insert to authenticated
  with check (user_id = auth.uid() and public.is_conversation_participant(conversation_id, auth.uid()));

create policy message_deletions_delete on public.message_deletions
  for delete to authenticated
  using (user_id = auth.uid());

create policy message_deletions_owner on public.message_deletions
  for all to authenticated
  using (public.is_owner(auth.uid()))
  with check (public.is_owner(auth.uid()));

create or replace function public.delete_messages(p_ids uuid[], p_for_everyone boolean default false)
returns integer
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_message public.messages;
  v_count integer := 0;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  if p_ids is null or array_length(p_ids, 1) is null then
    return 0;
  end if;

  for v_message in
    select * from public.messages where id = any(p_ids) order by created_at
  loop
    if not public.is_conversation_participant(v_message.conversation_id, auth.uid()) then
      raise exception 'Not authorized';
    end if;

    if p_for_everyone then
      if v_message.sender_id <> auth.uid() then
        raise exception 'You can only delete your own messages for everyone';
      end if;
      if v_message.created_at < now() - interval '60 minutes' then
        raise exception 'This message is too old to delete for everyone';
      end if;
      update public.messages
        set deleted_for_everyone_at = now(),
            content = '',
            attachment_url = null,
            attachment_type = null,
            attachment_name = null,
            attachment_size = null,
            attachment_mime = null,
            attachment_duration_ms = null,
            attachment_waveform = null,
            reply_to_id = null
        where id = v_message.id;
    else
      insert into public.message_deletions (message_id, user_id, conversation_id)
      values (v_message.id, auth.uid(), v_message.conversation_id)
      on conflict (message_id, user_id) do nothing;
    end if;

    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

create or replace function public.forward_messages(p_ids uuid[], p_conversations uuid[])
returns integer
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_source public.messages;
  v_target uuid;
  v_other uuid;
  v_count integer := 0;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  if p_ids is null or p_conversations is null then
    return 0;
  end if;

  foreach v_target in array p_conversations loop
    if not public.is_conversation_participant(v_target, auth.uid()) then
      raise exception 'You are not part of this conversation';
    end if;

    select case when c.user1_id = auth.uid() then c.user2_id else c.user1_id end
      into v_other
      from public.conversations c
      where c.id = v_target;

    if exists (
      select 1 from public.blocks b
      where (b.blocker_id = auth.uid() and b.blocked_id = v_other)
         or (b.blocker_id = v_other and b.blocked_id = auth.uid())
    ) then
      raise exception 'You cannot forward messages to this contact';
    end if;

    for v_source in
      select * from public.messages where id = any(p_ids) order by created_at
    loop
      if not public.is_conversation_participant(v_source.conversation_id, auth.uid()) then
        raise exception 'Not authorized';
      end if;
      if v_source.deleted_for_everyone_at is not null then
        continue;
      end if;

      insert into public.messages (
        conversation_id, sender_id, content, attachment_url, attachment_type,
        attachment_name, attachment_size, attachment_mime,
        attachment_duration_ms, attachment_waveform, is_forwarded
      ) values (
        v_target, auth.uid(), v_source.content, v_source.attachment_url, v_source.attachment_type,
        v_source.attachment_name, v_source.attachment_size, v_source.attachment_mime,
        v_source.attachment_duration_ms, v_source.attachment_waveform, true
      );

      v_count := v_count + 1;
    end loop;
  end loop;

  return v_count;
end;
$$;

create or replace function public.can_read_chat_attachment(p_name text)
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $$
  select exists (
    select 1
    from public.messages m
    join public.conversations c on c.id = m.conversation_id
    where m.attachment_url = p_name
      and (c.user1_id = auth.uid() or c.user2_id = auth.uid())
  );
$$;

revoke execute on function public.delete_messages(uuid[], boolean) from anon, public;
grant execute on function public.delete_messages(uuid[], boolean) to authenticated;

revoke execute on function public.forward_messages(uuid[], uuid[]) from anon, public;
grant execute on function public.forward_messages(uuid[], uuid[]) to authenticated;

revoke execute on function public.can_read_chat_attachment(text) from anon, public;
grant execute on function public.can_read_chat_attachment(text) to authenticated;

drop policy chat_attachments_participant_read on storage.objects;

create policy chat_attachments_participant_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'chat-attachments'
    and (
      public.can_read_chat_attachment(name)
      or (
        (storage.foldername(name))[1] ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
        and public.is_conversation_participant(((storage.foldername(name))[1])::uuid, auth.uid())
      )
    )
  );
