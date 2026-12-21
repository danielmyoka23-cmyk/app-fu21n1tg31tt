create policy competitions_public_read on storage.objects
  for select to public using (bucket_id = 'competitions');
create policy competitions_auth_write on storage.objects
  for insert to authenticated with check (bucket_id = 'competitions');
create policy competitions_auth_update on storage.objects
  for update to authenticated using (bucket_id = 'competitions') with check (bucket_id = 'competitions');
create policy competitions_auth_delete on storage.objects
  for delete to authenticated using (bucket_id = 'competitions');
