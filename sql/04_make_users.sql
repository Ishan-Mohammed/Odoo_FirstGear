-- FirstGear · FILE 4 of 4 · Give each login its role
-- BEFORE running this: Supabase > Authentication > Users > "Add user" > create 4 users
-- (tick "Auto Confirm User"). Use real emails you control and strong passwords.
-- THEN change the 4 emails below to match, paste, and click RUN.

insert into profiles (id, role, name, ref_id)
select id, 'learner', 'Aarav Deshmukh', 'aarav' from auth.users where email = 'CHANGE_learner@example.com';

insert into profiles (id, role, name, ref_id)
select id, 'instructor', 'Ramesh Jadhav', 'ramesh' from auth.users where email = 'CHANGE_instructor@example.com';

insert into profiles (id, role, name, ref_id)
select id, 'office', 'Office team', null from auth.users where email = 'CHANGE_office@example.com';

insert into profiles (id, role, name, ref_id)
select id, 'owner', 'Owner', null from auth.users where email = 'CHANGE_owner@example.com';

-- link the learner login to Aarav's learner record
update learners set user_id = (select id from auth.users where email = 'CHANGE_learner@example.com') where id = 'aarav';

-- check: should show 4 rows
select role, name from profiles;
