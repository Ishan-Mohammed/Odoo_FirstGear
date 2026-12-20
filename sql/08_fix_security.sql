-- FirstGear · FIX · Reset all security rules cleanly, then show what is in the tables.
-- Safe to run more than once. Paste the whole file in SQL Editor > New query and click RUN.

-- 1. remove every old rule so none are half-made
do $$ declare r record; begin
  for r in select schemaname, tablename, policyname from pg_policies where schemaname = 'public' loop
    execute format('drop policy if exists %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

-- 2. locks on, permissions for the website
alter table profiles enable row level security;       alter table courses enable row level security;
alter table instructors enable row level security;    alter table vehicles enable row level security;
alter table learners enable row level security;       alter table lessons enable row level security;
alter table invoices enable row level security;       alter table payments enable row level security;
alter table enquiries enable row level security;      alter table fines enable row level security;
alter table vehicle_logs enable row level security;   alter table notifications enable row level security;
grant usage on schema public to anon, authenticated;
grant select on courses, instructors to anon, authenticated;
grant select on profiles, vehicles, learners, lessons, invoices, payments, enquiries, fines, vehicle_logs, notifications to authenticated;
grant insert, update on learners, lessons, invoices, payments, enquiries, fines, vehicle_logs, vehicles, notifications to authenticated;
grant insert on enquiries to anon;
grant update on instructors to authenticated;
grant execute on function my_role(), my_ref() to anon, authenticated;

-- 3. Rules
-- Everyone: see courses and instructors
create policy "courses open" on courses for select using (true);
create policy "instructors open" on instructors for select using (true);

-- Profiles: you see yourself; office and owner see everyone
create policy "own profile" on profiles for select using (id = auth.uid() or my_role() in ('office','owner'));

-- Vehicles: all staff see them. Office and instructors can update status (breakdowns).
create policy "vehicles read" on vehicles for select using (my_role() in ('instructor','office','owner'));
create policy "vehicles update" on vehicles for update using (my_role() in ('instructor','office'));
create policy "vehicle logs read" on vehicle_logs for select using (my_role() in ('instructor','office','owner'));
create policy "vehicle logs add" on vehicle_logs for insert with check (my_role() in ('instructor','office'));
create policy "fines read" on fines for select using (my_role() in ('instructor','office','owner'));
create policy "fines add" on fines for insert with check (my_role() in ('instructor','office'));

-- Learners
create policy "learner reads self" on learners for select using (user_id = auth.uid());
create policy "instructor reads own learners" on learners for select using (my_role() = 'instructor' and instr_id = my_ref());
create policy "staff read learners" on learners for select using (my_role() in ('office','owner'));
create policy "office edits learners" on learners for update using (my_role() = 'office');
create policy "office adds learners" on learners for insert with check (my_role() = 'office');

-- Lessons: learner books and cancels own; instructor updates theirs; office does all; owner only looks
create policy "learner reads own lessons" on lessons for select using (learner_id in (select id from learners where user_id = auth.uid()));
create policy "instructor reads own lessons" on lessons for select using (my_role() = 'instructor' and instr_id = my_ref());
create policy "staff read lessons" on lessons for select using (my_role() in ('office','owner'));
create policy "learner books own" on lessons for insert with check (learner_id in (select id from learners where user_id = auth.uid()));
create policy "learner changes own" on lessons for update using (learner_id in (select id from learners where user_id = auth.uid()));
create policy "instructor updates own" on lessons for update using (my_role() = 'instructor' and instr_id = my_ref());
create policy "office books" on lessons for insert with check (my_role() = 'office');
create policy "office changes" on lessons for update using (my_role() = 'office');

-- Money: learners see their own bills; office records payments; owner sees all; instructors see none
create policy "learner reads own invoices" on invoices for select using (learner_id in (select id from learners where user_id = auth.uid()));
create policy "staff read invoices" on invoices for select using (my_role() in ('office','owner'));
create policy "office writes invoices" on invoices for insert with check (my_role() = 'office');
create policy "office updates invoices" on invoices for update using (my_role() = 'office');
create policy "learner reads own payments" on payments for select using (learner_id in (select id from learners where user_id = auth.uid()));
create policy "staff read payments" on payments for select using (my_role() in ('office','owner'));
create policy "office records payments" on payments for insert with check (my_role() = 'office');

-- Enquiries: anyone can send the contact form; office works them; owner looks
create policy "website contact form" on enquiries for insert to anon, authenticated with check (source = 'website' and col = 'new');
create policy "office adds enquiries" on enquiries for insert to authenticated with check (my_role() = 'office');
create policy "staff read enquiries" on enquiries for select using (my_role() in ('office','owner'));
create policy "office moves enquiries" on enquiries for update using (my_role() = 'office');

-- Notifications: you see the ones meant for your role or for you
create policy "read my notifications" on notifications for select using (for_role = my_role() and (for_ref is null or for_ref = my_ref()));
create policy "staff send notifications" on notifications for insert with check (my_role() in ('instructor','office'));
create policy "mark mine read" on notifications for update using (for_role = my_role() and (for_ref is null or for_ref = my_ref()));

-- 4. what is in the tables? (one row of numbers)
select
  (select count(*) from vehicles) as vehicles,
  (select count(*) from learners) as learners,
  (select count(*) from lessons) as lessons,
  (select count(*) from payments) as payments,
  (select count(*) from pg_policies where schemaname = 'public') as security_rules;
