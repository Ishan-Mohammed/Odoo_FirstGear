-- FirstGear · FILE 18 · Real document upload and replace (Supabase Storage) + saved status. Paste in SQL Editor > RUN. Safe to re-run.

-- 1) A private bucket for the learners' documents (JPG, PNG or PDF, up to 5 MB each)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documents', 'documents', false, 5242880, array['image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg', 'image/png', 'application/pdf'];

-- 2) Who may touch the files: a learner only their own folder (named after their learner id); the office and the owner can read all
drop policy if exists "fg learner uploads own docs" on storage.objects;
create policy "fg learner uploads own docs" on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and my_role() = 'learner' and (storage.foldername(name))[1] = my_ref());
drop policy if exists "fg learner deletes own docs" on storage.objects;
create policy "fg learner deletes own docs" on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and my_role() = 'learner' and (storage.foldername(name))[1] = my_ref());
drop policy if exists "fg read docs" on storage.objects;
create policy "fg read docs" on storage.objects for select to authenticated
  using (bucket_id = 'documents' and ((storage.foldername(name))[1] = my_ref() or my_role() in ('office', 'owner')));

-- 3) The learner saves "I uploaded this" (or "I replaced it"). It can never mark a document verified:
--    a new file always goes back to "uploaded" for the office to check. Returns the OLD file's path (or null) so the
--    app can delete it only after the new one is safely saved.
drop function if exists set_doc(text, text, text);
create or replace function set_doc(p_doc text, p_name text, p_path text) returns text
language plpgsql security definer set search_path = public as $$
declare me text := my_ref(); cur jsonb; who text; old text;
begin
  if my_role() <> 'learner' or me is null then raise exception 'Only a learner can upload documents'; end if;
  if p_doc not in ('aadhaar', 'address', 'photos') then raise exception 'Unknown document'; end if;
  if p_path not like me || '/%' then raise exception 'Wrong file location'; end if;
  select coalesce(docs, '[]'::jsonb), name into cur, who from learners where id = me for update;
  select e->>'path' into old from jsonb_array_elements(cur) e where e->>'id' = p_doc limit 1;
  cur := coalesce((select jsonb_agg(e) from jsonb_array_elements(cur) e where e->>'id' <> p_doc), '[]'::jsonb)
         || jsonb_build_array(jsonb_build_object('id', p_doc, 'status', 'uploaded', 'name', left(p_name, 80), 'path', p_path, 'at', now()));
  update learners set docs = cur where id = me;
  insert into notifications (for_role, kind, body) values ('office', 'docs', who || case when old is null then ' uploaded a document (' else ' replaced a document (' end || p_doc || '). Please check it.');
  return old;
end $$;
grant execute on function set_doc(text, text, text) to authenticated;

-- 4) The office verifies a document, or sends it back (status 'pending' asks the learner to upload again)
create or replace function verify_doc(p_learner text, p_doc text, p_status text) returns void
language plpgsql security definer set search_path = public as $$
declare cur jsonb;
begin
  if my_role() <> 'office' then raise exception 'Only the office can verify documents'; end if;
  if p_doc not in ('aadhaar', 'address', 'photos') or p_status not in ('verified', 'pending') then raise exception 'Bad request'; end if;
  select coalesce(docs, '[]'::jsonb) into cur from learners where id = p_learner for update;
  if not found then raise exception 'Learner not found'; end if;
  if p_status = 'pending' then
    cur := coalesce((select jsonb_agg(e) from jsonb_array_elements(cur) e where e->>'id' <> p_doc), '[]'::jsonb);
  elsif exists (select 1 from jsonb_array_elements(cur) e where e->>'id' = p_doc) then
    cur := (select jsonb_agg(case when e->>'id' = p_doc then e || '{"status":"verified"}'::jsonb else e end) from jsonb_array_elements(cur) e);
  else
    cur := cur || jsonb_build_array(jsonb_build_object('id', p_doc, 'status', 'verified', 'at', now()));
  end if;
  update learners set docs = cur where id = p_learner;
  insert into notifications (for_role, for_ref, kind, body) values ('learner', p_learner, 'docs',
    case when p_status = 'verified' then 'Your ' || p_doc || ' document was verified.' else 'Please upload your ' || p_doc || ' document again.' end);
end $$;
grant execute on function verify_doc(text, text, text) to authenticated;

select 'documents_ready' as status;
