-- FirstGear · FILE 14 · "Add instructor" from the website (Office or Owner only). Paste in SQL Editor > New query > RUN. Safe to re-run.
-- The website never holds a secret key: this database function does the work and checks the caller is Office or Owner.

-- 1) the signup trigger must leave staff-created accounts alone
create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare lid text := 'L' || substr(replace(new.id::text, '-', ''), 1, 8);
        nm text := coalesce(nullif(trim(new.raw_user_meta_data->>'name'), ''), split_part(new.email, '@', 1));
begin
  if coalesce(new.raw_user_meta_data->>'created_by_staff', '') = 'yes' then return new; end if;
  insert into profiles (id, role, name, ref_id) values (new.id, 'learner', nm, lid);
  insert into learners (id, user_id, name, phone, stage, fee, paid, docs)
    values (lid, new.id, nm, nullif(new.raw_user_meta_data->>'phone', ''), 'docs', 0, 0, '[]');
  insert into enquiries (name, phone, source, col, notes)
    values (nm, nullif(new.raw_user_meta_data->>'phone', ''), 'website', 'new', 'Signed up on the website. Needs a course and an instructor.');
  insert into notifications (for_role, kind, body) values ('office', 'signup', nm || ' signed up on the website. Please assign a course and an instructor.');
  return new;
end $$;

-- 2) the function the Add Instructor form calls
create or replace function add_instructor(
  p_name text, p_email text, p_password text, p_phone text, p_years int, p_woman boolean, p_shift text, p_car text)
returns text language plpgsql security definer set search_path = public, extensions, auth as $$
declare uid uuid := gen_random_uuid(); iid text; n int := 1; em text := lower(trim(p_email)); s_start int; s_end int;
begin
  if my_role() not in ('office','owner') then raise exception 'Only the school office or the owner can add instructors.'; end if;
  if length(trim(coalesce(p_name,''))) < 2 then raise exception 'Enter the instructor''s name.'; end if;
  if em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Enter a valid email address.'; end if;
  if length(coalesce(p_password,'')) < 6 then raise exception 'The password must be at least 6 characters.'; end if;
  if exists (select 1 from auth.users where lower(email) = em) then raise exception 'An account with this email already exists.'; end if;
  if not exists (select 1 from vehicles where id = p_car) then raise exception 'Pick a car for this instructor.'; end if;
  if p_shift = 'evening' then s_start := 780; s_end := 1200; else s_start := 360; s_end := 780; end if;

  iid := regexp_replace(lower(split_part(trim(p_name), ' ', 1)), '[^a-z]', '', 'g');
  if iid = '' then iid := 'instr'; end if;
  while exists (select 1 from instructors where id = iid || case when n = 1 then '' else n::text end) loop n := n + 1; end loop;
  iid := iid || case when n = 1 then '' else n::text end;

  insert into auth.users (instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,email_change,email_change_token_new,recovery_token)
  values ('00000000-0000-0000-0000-000000000000',uid,'authenticated','authenticated',em,crypt(p_password,gen_salt('bf')),now(),
          '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name',trim(p_name),'created_by_staff','yes'),now(),now(),'','','','');
  insert into auth.identities (id,user_id,identity_data,provider,provider_id,last_sign_in_at,created_at,updated_at)
  values (gen_random_uuid(),uid,jsonb_build_object('sub',uid::text,'email',em),'email',uid::text,now(),now(),now());
  insert into instructors (id,name,phone,years,woman,shift_start,shift_end,car)
  values (iid,trim(p_name),nullif(trim(coalesce(p_phone,'')),''),coalesce(p_years,0),coalesce(p_woman,false),s_start,s_end,p_car);
  insert into profiles (id,role,name,ref_id) values (uid,'instructor',trim(p_name),iid);
  insert into notifications (for_role, kind, body) values ('office','info', trim(p_name) || ' was added as an instructor.');
  return iid;
end $$;

revoke all on function add_instructor(text,text,text,text,int,boolean,text,text) from public, anon;
grant execute on function add_instructor(text,text,text,text,int,boolean,text,text) to authenticated;

select 'ok' as add_instructor_ready;
