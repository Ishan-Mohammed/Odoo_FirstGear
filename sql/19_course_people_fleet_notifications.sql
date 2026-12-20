-- FirstGear · FILE 19 · Course saved at signup, instructor + vehicle management, saved booking notifications.
-- Paste the WHOLE file in Supabase > SQL Editor > New query > RUN. Safe to re-run. No data is deleted.
-- Needs files 01 to 18 to have been run before (it builds on them).
--
-- What it does
--  1. SIGNUP: the course the learner picked is saved, the fee is taken from the courses table (never from the browser),
--     the learner is enrolled at once, and older sign-ups that lost their course are repaired.
--  2. INSTRUCTORS: office/owner can edit and deactivate any instructor; an instructor can edit ONLY their own profile.
--  3. VEHICLES: office can add, edit, deactivate cars and scooters; status (on road / off road) is saved.
--  4. NOTIFICATIONS: every booked lesson creates saved notifications (learner, instructor, office) stamped by the
--     database clock when the booking happened. The website shows them in IST.

create extension if not exists pgcrypto;

------------------------------------------------------------------------------------------------------------------
-- 1) SIGNUP COURSE
------------------------------------------------------------------------------------------------------------------
-- the website sends the course id (older sign-ups sent the label "Car Learner (Rs 7,500)"): both are understood
create or replace function course_from_signup(p_raw text) returns text language sql stable security definer set search_path = public as $$
  select c.id from courses c
   where c.id = lower(trim(coalesce(p_raw, '')))
      or lower(c.name) = lower(trim(split_part(coalesce(p_raw, ''), ' (', 1)))
   limit 1
$$;

create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare lid text := 'L' || substr(replace(new.id::text, '-', ''), 1, 8);
        nm text := coalesce(nullif(trim(new.raw_user_meta_data->>'name'), ''), split_part(new.email, '@', 1));
        ph text := nullif(new.raw_user_meta_data->>'phone', '');
        cid text := course_from_signup(new.raw_user_meta_data->>'course');
        c courses%rowtype; veh text;
begin
  -- accounts made by the school (instructors) are not learners
  if coalesce(new.raw_user_meta_data->>'created_by_staff', '') = 'yes' then return new; end if;
  if cid is not null then select * into c from courses where id = cid; end if;
  veh := case lower(coalesce(new.raw_user_meta_data->>'vehicle', '')) when 'scooter' then 'scooter' when 'car' then 'car' else c.vehicle end;
  -- the role is ALWAYS learner here. Staff accounts are made by the school, never by signup.
  insert into profiles (id, role, name, ref_id) values (new.id, 'learner', nm, lid);
  -- one learner row per login, so the enrolment can never be doubled. The fee comes from the courses table.
  insert into learners (id, user_id, name, phone, course_id, vehicle, stage, fee, paid, docs)
    values (lid, new.id, nm, ph, cid, veh, 'docs', coalesce(c.price, 0), 0, '[]');
  insert into enquiries (name, phone, vehicle, source, col, course_id, notes)
    values (nm, ph, veh, 'website', case when cid is null then 'new' else 'enrolled' end, cid,
            case when cid is null then 'Signed up on the website. Needs a course and an instructor.'
                 else 'Signed up on the website and chose ' || c.name || '. Enrolled automatically.' end);
  insert into notifications (for_role, kind, body) values ('office', 'signup',
    case when cid is null then nm || ' signed up on the website. Please assign a course and an instructor.'
         else nm || ' signed up and joined ' || c.name || ' (fee Rs ' || to_char(c.price, 'FM9,99,999') || ').' end);
  insert into notifications (for_role, for_ref, kind, body) values ('learner', lid, 'welcome',
    case when cid is null then 'Welcome to FirstGear! The school office will set up your course.'
         else 'Welcome to FirstGear! You joined ' || c.name || ' (' || c.lessons || ' lessons, fee Rs ' || to_char(c.price, 'FM9,99,999') || '). Pick an instructor and book your first lesson.' end);
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

-- repair: learners who signed up but never got their course (the form always sent it; the old trigger dropped it)
update learners l
   set course_id = c.id,
       vehicle   = coalesce(l.vehicle, case lower(coalesce(u.raw_user_meta_data->>'vehicle', '')) when 'scooter' then 'scooter' when 'car' then 'car' else c.vehicle end),
       fee       = case when l.fee = 0 then c.price else l.fee end
  from auth.users u, courses c
 where l.user_id = u.id and l.course_id is null
   and c.id = course_from_signup(u.raw_user_meta_data->>'course');

-- the website enquiry made at signup should not say "needs a course" any more
update enquiries e
   set col = 'enrolled', course_id = l.course_id,
       notes = 'Signed up on the website and chose ' || c.name || '. Enrolled automatically.'
  from learners l join courses c on c.id = l.course_id
 where e.source = 'website' and e.notes like 'Signed up on the website. Needs a course%'
   and e.name = l.name and coalesce(e.phone, '') = coalesce(l.phone, '');

------------------------------------------------------------------------------------------------------------------
-- 2) INSTRUCTORS: columns
------------------------------------------------------------------------------------------------------------------
alter table instructors add column if not exists active boolean not null default true;
-- the login email is private: it lives on the profile (own row, office and owner can read it), never on the public instructors table
alter table profiles add column if not exists email text;
update profiles p set email = lower(u.email) from auth.users u where u.id = p.id and p.email is null and p.role = 'instructor';

create or replace function fg_phone(p text) returns text language plpgsql immutable as $$
declare d text := regexp_replace(coalesce(p, ''), '\D', '', 'g');
begin
  if d = '' then return null; end if;
  if length(d) = 12 and left(d, 2) = '91' then d := right(d, 10); end if;
  if length(d) = 11 and left(d, 1) = '0' then d := right(d, 10); end if;
  if length(d) <> 10 or left(d, 1) not in ('6','7','8','9') then raise exception 'Enter a valid 10 digit mobile number.'; end if;
  return substr(d, 1, 5) || ' ' || substr(d, 6);
end $$;

-- shared checks and the write for name / phone / email / years (used by both the office and the instructor)
create or replace function _edit_instructor_core(p_id text, p_name text, p_phone text, p_email text, p_years int) returns void
language plpgsql security definer set search_path = public, auth as $$
declare uid uuid; em text := lower(trim(coalesce(p_email, ''))); nm text := trim(coalesce(p_name, ''));
begin
  select id into uid from profiles where role = 'instructor' and ref_id = p_id;
  if uid is null or not exists (select 1 from instructors where id = p_id) then raise exception 'Instructor not found.'; end if;
  if length(nm) < 2 then raise exception 'Enter the instructor''s name.'; end if;
  if em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Enter a valid email address.'; end if;
  if p_years is null or p_years < 0 or p_years > 60 then raise exception 'Years of experience must be between 0 and 60.'; end if;
  if exists (select 1 from auth.users where lower(email) = em and id <> uid) then raise exception 'An account with this email already exists.'; end if;
  update instructors set name = nm, phone = fg_phone(p_phone), years = p_years where id = p_id;
  update profiles set name = nm, email = em where id = uid;
  -- the sign-in email follows, so the new address works at the next login
  update auth.users set email = em, updated_at = now() where id = uid and lower(email) <> em;
  update auth.identities set identity_data = identity_data || jsonb_build_object('email', em), updated_at = now() where user_id = uid and provider = 'email';
end $$;
revoke all on function _edit_instructor_core(text,text,text,text,int) from public, anon, authenticated;

-- office or owner: edit any instructor
create or replace function update_instructor(p_id text, p_name text, p_phone text, p_email text, p_years int, p_woman boolean, p_shift text, p_car text) returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if coalesce(my_role(), '') not in ('office','owner') then raise exception 'Only the school office or the owner can edit instructors.'; end if;
  if p_shift not in ('morning','evening') then raise exception 'Pick a shift.'; end if;
  if not exists (select 1 from vehicles where id = p_car and active and kind = 'car') then raise exception 'Pick a car for this instructor.'; end if;
  perform _edit_instructor_core(p_id, p_name, p_phone, p_email, p_years);
  update instructors set woman = coalesce(p_woman, false), car = p_car,
         shift_start = case when p_shift = 'evening' then 780 else 360 end, shift_end = case when p_shift = 'evening' then 1200 else 780 end
   where id = p_id;
end $$;
revoke all on function update_instructor(text,text,text,text,int,boolean,text,text) from public, anon;
grant execute on function update_instructor(text,text,text,text,int,boolean,text,text) to authenticated;

-- an instructor: edit only their own profile (there is no id argument, so nobody else's can be touched)
create or replace function update_my_profile(p_name text, p_phone text, p_email text, p_years int) returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if coalesce(my_role(), '') <> 'instructor' or my_ref() is null then raise exception 'Only an instructor can edit their own profile here.'; end if;
  perform _edit_instructor_core(my_ref(), p_name, p_phone, p_email, p_years);
end $$;
revoke all on function update_my_profile(text,text,text,int) from public, anon;
grant execute on function update_my_profile(text,text,text,int) to authenticated;

-- office or owner: deactivate / reactivate (history is kept; a deactivated instructor cannot sign in or be booked)
create or replace function set_instructor_active(p_id text, p_active boolean) returns int
language plpgsql security definer set search_path = public, auth as $$
declare uid uuid; n int; nm text;
begin
  if coalesce(my_role(), '') not in ('office','owner') then raise exception 'Only the school office or the owner can change this.'; end if;
  select name into nm from instructors where id = p_id; if nm is null then raise exception 'Instructor not found.'; end if;
  select id into uid from profiles where role = 'instructor' and ref_id = p_id;
  if not p_active then
    select count(*) into n from lessons where instr_id = p_id and status = 'upcoming';
    if n > 0 then raise exception '% has % upcoming lesson%. Reassign or cancel them first.', nm, n, case when n = 1 then '' else 's' end; end if;
  end if;
  update instructors set active = p_active where id = p_id;
  if uid is not null then update auth.users set banned_until = case when p_active then null else now() + interval '100 years' end where id = uid; end if;
  insert into notifications (for_role, kind, body) values ('office', 'info', nm || case when p_active then ' was reactivated as an instructor.' else ' was deactivated. Their history is kept.' end);
  return (select count(*) from learners where instr_id = p_id);   -- learners still assigned to them (the office can reassign)
end $$;
revoke all on function set_instructor_active(text,boolean) from public, anon;
grant execute on function set_instructor_active(text,boolean) to authenticated;

-- add_instructor (file 14) now also keeps the login email on the profile and uses only active cars
create or replace function add_instructor(
  p_name text, p_email text, p_password text, p_phone text, p_years int, p_woman boolean, p_shift text, p_car text)
returns text language plpgsql security definer set search_path = public, extensions, auth as $$
declare uid uuid := gen_random_uuid(); iid text; n int := 1; em text := lower(trim(p_email)); s_start int; s_end int;
begin
  if coalesce(my_role(), '') not in ('office','owner') then raise exception 'Only the school office or the owner can add instructors.'; end if;
  if length(trim(coalesce(p_name,''))) < 2 then raise exception 'Enter the instructor''s name.'; end if;
  if em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Enter a valid email address.'; end if;
  if length(coalesce(p_password,'')) < 6 then raise exception 'The password must be at least 6 characters.'; end if;
  if exists (select 1 from auth.users where lower(email) = em) then raise exception 'An account with this email already exists.'; end if;
  if not exists (select 1 from vehicles where id = p_car and active) then raise exception 'Pick a car for this instructor.'; end if;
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
  values (iid,trim(p_name),fg_phone(p_phone),coalesce(p_years,0),coalesce(p_woman,false),s_start,s_end,p_car);
  insert into profiles (id,role,name,ref_id,email) values (uid,'instructor',trim(p_name),iid,em);
  insert into notifications (for_role, kind, body) values ('office','info', trim(p_name) || ' was added as an instructor.');
  return iid;
end $$;
revoke all on function add_instructor(text,text,text,text,int,boolean,text,text) from public, anon;
grant execute on function add_instructor(text,text,text,text,int,boolean,text,text) to authenticated;

------------------------------------------------------------------------------------------------------------------
-- 3) VEHICLES
------------------------------------------------------------------------------------------------------------------
-- first run only: the demo story has Car 7 off the road, so the database says so too (the demo screens already show it)
do $$
begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'vehicles' and column_name = 'problem') then
    alter table vehicles add column problem text;                                      -- why it is off the road
    update vehicles set status = 'off', problem = 'Off road' where id = 'car7' and status = 'ok';
  end if;
end $$;
alter table vehicles add column if not exists active boolean not null default true;   -- false = removed from use (history is kept)
alter table vehicles add column if not exists problem text;                            -- why it is off the road
-- no direct edits from the browser any more: every change goes through the checked functions below
drop policy if exists "vehicles update" on vehicles;

create or replace function fg_plate(p text) returns text language plpgsql immutable as $$
declare pl text := upper(regexp_replace(coalesce(p, ''), '[^A-Za-z0-9]', '', 'g'));
begin
  if pl !~ '^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{4}$' then raise exception 'Enter the registration number like MH12 AB 1234.'; end if;
  return regexp_replace(pl, '^([A-Z]{2}[0-9]{1,2})([A-Z]{1,3})([0-9]{4})$', '\1 \2 \3');
end $$;

-- learners cannot read the vehicles table, but they must see which cars and scooters can be booked
create or replace function fleet_public() returns table (id text, name text, model text, plate text, kind text, status text, active boolean, problem text)
language sql stable security definer set search_path = public as $$
  select v.id, v.name, v.model, v.plate, v.kind, v.status, v.active, v.problem from vehicles v order by v.kind, length(v.id), v.id
$$;
grant execute on function fleet_public() to authenticated;

create or replace function fg_plate_key(p text) returns text language sql immutable as $$ select upper(regexp_replace(coalesce(p, ''), '[^A-Za-z0-9]', '', 'g')) $$;

create or replace function add_vehicle(p_kind text, p_model text, p_plate text, p_service date, p_insurance date, p_puc date, p_name text default null) returns text
language plpgsql security definer set search_path = public as $$
declare vid text; n int; pl text; nm text; md text := trim(coalesce(p_model, ''));
begin
  if coalesce(my_role(), '') <> 'office' then raise exception 'Only the school office can add vehicles.'; end if;
  if p_kind not in ('car','scooter') then raise exception 'Choose Car or Scooter.'; end if;
  pl := fg_plate(p_plate);
  if exists (select 1 from vehicles where fg_plate_key(plate) = fg_plate_key(pl)) then raise exception 'A vehicle with this registration number already exists.'; end if;
  if p_kind = 'car' and length(md) < 2 then raise exception 'Enter the car model, for example Swift.'; end if;
  if md = '' then md := 'Scooter'; end if;
  if p_kind = 'car' then
    select coalesce(max(substring(id from '^car(\d+)$')::int), 0) + 1 into n from vehicles; vid := 'car' || n; nm := 'Car ' || n;
  else
    select coalesce(max(substring(id from '^s(\d+)$')::int), 0) + 1 into n from vehicles; vid := 's' || n; nm := 'Scooter S' || n;
  end if;
  if length(trim(coalesce(p_name, ''))) > 0 then nm := trim(p_name); end if;
  insert into vehicles (id, name, model, plate, kind, status, service_due, insurance_due, puc_due, active)
    values (vid, nm, md, pl, p_kind, 'ok', p_service, p_insurance, p_puc, true);
  insert into notifications (for_role, kind, body) values ('office', 'info', nm || ' (' || pl || ') was added to the fleet.');
  return vid;
end $$;
revoke all on function add_vehicle(text,text,text,date,date,date,text) from public, anon;
grant execute on function add_vehicle(text,text,text,date,date,date,text) to authenticated;

create or replace function update_vehicle(p_id text, p_name text, p_kind text, p_model text, p_plate text, p_service date, p_insurance date, p_puc date) returns void
language plpgsql security definer set search_path = public as $$
declare v vehicles%rowtype; pl text; nm text := trim(coalesce(p_name, '')); md text := trim(coalesce(p_model, ''));
begin
  if coalesce(my_role(), '') <> 'office' then raise exception 'Only the school office can edit vehicles.'; end if;
  select * into v from vehicles where id = p_id; if not found then raise exception 'Vehicle not found.'; end if;
  if p_kind not in ('car','scooter') then raise exception 'Choose Car or Scooter.'; end if;
  pl := fg_plate(p_plate);
  if exists (select 1 from vehicles where id <> p_id and fg_plate_key(plate) = fg_plate_key(pl)) then raise exception 'Another vehicle already has this registration number.'; end if;
  if length(nm) < 2 then raise exception 'Enter a name for the vehicle.'; end if;
  if p_kind = 'car' and length(md) < 2 then raise exception 'Enter the car model, for example Swift.'; end if;
  if md = '' then md := 'Scooter'; end if;
  if p_kind <> v.kind and (exists (select 1 from lessons where vehicle_id = p_id) or exists (select 1 from instructors where car = p_id)) then
    raise exception '% already has lessons or an instructor, so its type cannot change.', v.name;
  end if;
  update vehicles set name = nm, kind = p_kind, model = md, plate = pl, service_due = p_service, insurance_due = p_insurance, puc_due = p_puc where id = p_id;
end $$;
revoke all on function update_vehicle(text,text,text,text,text,date,date,date) from public, anon;
grant execute on function update_vehicle(text,text,text,text,text,date,date,date) to authenticated;

create or replace function set_vehicle_active(p_id text, p_active boolean) returns void
language plpgsql security definer set search_path = public as $$
declare v vehicles%rowtype; n int; who text;
begin
  if coalesce(my_role(), '') <> 'office' then raise exception 'Only the school office can change this.'; end if;
  select * into v from vehicles where id = p_id; if not found then raise exception 'Vehicle not found.'; end if;
  if not p_active then
    select name into who from instructors where car = p_id and active limit 1;
    if who is not null then raise exception '% is the usual vehicle of %. Give them another one first.', v.name, who; end if;
    select count(*) into n from lessons where vehicle_id = p_id and status = 'upcoming';
    if n > 0 then raise exception '% has % upcoming lesson%. Move or cancel them first.', v.name, n, case when n = 1 then '' else 's' end; end if;
  end if;
  update vehicles set active = p_active where id = p_id;
  insert into notifications (for_role, kind, body) values ('office', 'info', v.name || case when p_active then ' is back in use.' else ' was taken out of use. Its history is kept.' end);
end $$;
revoke all on function set_vehicle_active(text,boolean) from public, anon;
grant execute on function set_vehicle_active(text,boolean) to authenticated;

-- on the road / off the road (office for any vehicle; an instructor only for their own car)
create or replace function set_vehicle_status(p_id text, p_status text, p_problem text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_status not in ('ok','off') then raise exception 'Status must be ok or off.'; end if;
  if my_role() = 'instructor' then
    if not exists (select 1 from instructors where id = my_ref() and car = p_id) then raise exception 'You can only change your own vehicle.'; end if;
  elsif coalesce(my_role(), '') <> 'office' then raise exception 'Only the school office or the instructor of this vehicle can change this.';
  end if;
  update vehicles set status = p_status, problem = case when p_status = 'off' then coalesce(nullif(trim(p_problem), ''), 'Off road') else null end where id = p_id;
  if not found then raise exception 'Vehicle not found.'; end if;
end $$;
revoke all on function set_vehicle_status(text,text,text) from public, anon;
grant execute on function set_vehicle_status(text,text,text) to authenticated;

------------------------------------------------------------------------------------------------------------------
-- 4) BOOKINGS: availability check + saved notifications
------------------------------------------------------------------------------------------------------------------
-- nobody can book (or move a lesson onto) a deactivated instructor or a vehicle that is out of use / off the road
create or replace function lessons_guard() returns trigger language plpgsql security definer set search_path = public as $$
declare va boolean; vs text;
begin
  if new.status = 'upcoming' and (tg_op = 'INSERT' or new.instr_id is distinct from old.instr_id or new.vehicle_id is distinct from old.vehicle_id) then
    if not coalesce((select active from instructors where id = new.instr_id), true) then raise exception 'That instructor is no longer available. Please pick another.'; end if;
    select active, status into va, vs from vehicles where id = new.vehicle_id;
    if va is false then raise exception 'That vehicle is no longer in use. Please pick another.'; end if;
    if vs = 'off' then raise exception 'That vehicle is off the road. Please pick another.'; end if;
  end if;
  return new;
end $$;
drop trigger if exists lessons_guard_trg on lessons;
create trigger lessons_guard_trg before insert or update on lessons for each row execute function lessons_guard();

create or replace function fg_time(m int) returns text language sql immutable as $$
  select to_char(time '00:00' + (m || ' minutes')::interval, 'FMHH12:MI AM')
$$;

-- one booking = three saved notifications. created_at is the database clock at the moment of booking.
create or replace function lessons_notify() returns trigger language plpgsql security definer set search_path = public as $$
declare ln text; cn text; inn text; vn text; w text; first_one boolean;
begin
  if new.status <> 'upcoming' or new.learner_id is null then return new; end if;
  select l.name, c.name into ln, cn from learners l left join courses c on c.id = l.course_id where l.id = new.learner_id;
  select name into inn from instructors where id = new.instr_id;
  select v.name || case when v.kind = 'car' then ' (' || coalesce(v.model, 'Car') || ')' else ' (' || coalesce(v.plate, '') || ')' end into vn from vehicles v where v.id = new.vehicle_id;
  w := to_char(new.day, 'Dy DD Mon YYYY') || ', ' || fg_time(new.start_min) || ' to ' || fg_time(new.start_min + new.dur);
  first_one := (select count(*) from lessons x where x.learner_id = new.learner_id and x.status in ('upcoming','done','late')) <= 1;
  insert into notifications (for_role, for_ref, kind, body) values
    ('learner', new.learner_id, 'booking',
      case when first_one then 'Your first lesson is booked' else 'Lesson booked' end || ': ' || w || ' · ' || coalesce(vn, new.vehicle_id) || ' with ' || coalesce(inn, new.instr_id)
      || case when cn is not null then ' · ' || cn else '' end || ' · Status: Confirmed'),
    ('instructor', new.instr_id, 'booking', 'New lesson booked by ' || coalesce(ln, 'a learner') || ': ' || w || ' · ' || coalesce(vn, new.vehicle_id) || ' · Status: Confirmed'),
    ('office', null, 'booking', coalesce(ln, 'A learner') || ' booked ' || w || ' with ' || coalesce(inn, new.instr_id) || ' · ' || coalesce(vn, new.vehicle_id) || ' · Status: Confirmed');
  return new;
end $$;
drop trigger if exists lessons_notify_trg on lessons;
create trigger lessons_notify_trg after insert on lessons for each row execute function lessons_notify();

-- live updates for the new tables
do $$
declare t text;
begin
  foreach t in array array['vehicles','instructors','notifications'] loop
    begin execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null; when undefined_object then null;
    end;
  end loop;
end $$;

select 'ok' as file_19_ready,
       (select count(*) from learners where course_id is not null) as learners_with_a_course,
       (select count(*) from learners where course_id is null) as learners_without_a_course,
       (select count(*) from vehicles where active) as active_vehicles;
