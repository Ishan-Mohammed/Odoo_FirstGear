-- FirstGear · FILE 5 · Auto-create a learner when anyone signs up on the website
-- Paste into SQL Editor > New query and click RUN.

create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare lid text := 'L' || substr(replace(new.id::text, '-', ''), 1, 8);
        nm text := coalesce(nullif(trim(new.raw_user_meta_data->>'name'), ''), split_part(new.email, '@', 1));
begin
  -- the role is ALWAYS learner here. Staff accounts are made by the school, never by signup.
  insert into profiles (id, role, name, ref_id) values (new.id, 'learner', nm, lid);
  insert into learners (id, user_id, name, phone, stage, fee, paid, docs)
    values (lid, new.id, nm, nullif(new.raw_user_meta_data->>'phone', ''), 'docs', 0, 0, '[]');
  insert into enquiries (name, phone, source, col, notes)
    values (nm, nullif(new.raw_user_meta_data->>'phone', ''), 'website', 'new', 'Signed up on the website. Needs a course and an instructor.');
  insert into notifications (for_role, kind, body) values ('office', 'signup', nm || ' signed up on the website. Please assign a course and an instructor.');
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();
