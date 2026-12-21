-- Only the sender may mutate their own message row. mark_conversation_seen is
-- SECURITY DEFINER, so read receipts keep working.
drop policy messages_update on public.messages;

create policy messages_update on public.messages
  for update to authenticated
  using (sender_id = auth.uid() and public.is_conversation_participant(conversation_id, auth.uid()))
  with check (sender_id = auth.uid() and public.is_conversation_participant(conversation_id, auth.uid()));
