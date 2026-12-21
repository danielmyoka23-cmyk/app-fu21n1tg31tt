-- Chat attachments: message metadata + private, participant-scoped storage.

alter table public.messages
  add column attachment_url text,
  add column attachment_type text,
  add column attachment_name text,
  add column attachment_size bigint,
  add column attachment_mime text;

alter table public.messages
  add constraint messages_attachment_type_check
  check (attachment_type is null or attachment_type in ('image', 'video', 'document'));

alter table public.messages
  add constraint messages_attachment_pair_check
  check (
    (attachment_type is null and attachment_url is null)
    or (attachment_type is not null and attachment_url is not null)
  );

create or replace function public.is_conversation_participant(p_conversation uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.conversations c
    where c.id = p_conversation
      and (c.user1_id = auth.uid() or c.user2_id = auth.uid())
  );
$$;

revoke all on function public.is_conversation_participant(uuid) from public;
grant execute on function public.is_conversation_participant(uuid) to authenticated;

create policy chat_attachments_participant_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'chat-attachments'
    and public.is_conversation_participant(((storage.foldername(name))[1])::uuid)
  );

create policy chat_attachments_sender_write on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'chat-attachments'
    and (storage.foldername(name))[2] = (auth.uid())::text
    and public.is_conversation_participant(((storage.foldername(name))[1])::uuid)
  );

create policy chat_attachments_sender_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'chat-attachments'
    and (storage.foldername(name))[2] = (auth.uid())::text
    and public.is_conversation_participant(((storage.foldername(name))[1])::uuid)
  );
