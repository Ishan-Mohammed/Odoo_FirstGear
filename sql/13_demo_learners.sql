-- FirstGear · FILE 13 · The 10 demo learners (names shown on the site) + their payments in the database.
-- Also removes the other 10 demo names if an earlier version put them there. Real accounts (judges, signups) are NOT touched.
-- Safe to re-run. Paste in SQL Editor > New query > RUN.

-- cars they use (skipped if present)
insert into vehicles (id, name, model, plate, kind, status, service_due, insurance_due, puc_due, alert) values
('car1', 'Car 1', 'Wagon R', 'MH12 AA 1101', 'car', 'ok', '2027-02-10', '2027-04-19', '2027-05-19', null),
('car2', 'Car 2', 'Swift', 'MH12 BC 2202', 'car', 'ok', '2027-01-05', '2027-04-19', '2027-05-19', 'Car 2 service due 5 Jan'),
('car3', 'Car 3', 'Swift', 'MH12 CD 3302', 'car', 'ok', '2027-02-10', '2027-04-19', '2027-05-19', null),
('car4', 'Car 4', 'Wagon R', 'MH12 DE 4403', 'car', 'ok', '2027-02-10', '2027-04-19', '2027-05-19', null),
('car5', 'Car 5', 'i10', 'MH12 EF 5150', 'car', 'ok', '2027-02-10', '2027-04-19', '2027-05-19', null),
('car6', 'Car 6', 'Swift', 'MH12 FG 6604', 'car', 'ok', '2027-02-10', '2027-04-19', '2027-05-19', null),
('car7', 'Car 7', 'Swift', 'MH12 AB 4521', 'car', 'ok', '2027-02-10', '2027-04-19', '2027-05-19', null),
('car8', 'Car 8', 'i10', 'MH12 GH 8805', 'car', 'ok', '2027-02-10', '2027-04-19', '2027-05-19', null),
('car9', 'Car 9', 'Wagon R', 'MH12 HJ 9906', 'car', 'ok', '2027-02-10', '2027-04-19', '2026-12-30', 'Car 9 pollution certificate due 30 Dec'),
('car10', 'Car 10', 'Swift', 'MH12 JK 1010', 'car', 'ok', '2027-02-13', '2027-04-19', '2027-05-19', null),
('car11', 'Car 11', 'i10', 'MH12 KL 1111', 'car', 'ok', '2027-02-13', '2027-04-19', '2027-05-19', null),
('car12', 'Car 12', 'Swift', 'MH12 LM 1212', 'car', 'ok', '2027-02-13', '2027-04-19', '2027-05-19', null),
('s1', 'Scooter S1', 'Scooter', 'MH12 SA 0101', 'scooter', 'ok', '2027-02-18', '2027-05-29', '2027-06-08', null),
('s2', 'Scooter S2', 'Scooter', 'MH12 SB 0202', 'scooter', 'ok', '2027-02-18', '2027-05-29', '2027-06-08', null),
('s3', 'Scooter S3', 'Scooter', 'MH12 SC 0303', 'scooter', 'ok', '2027-02-18', '2027-05-29', '2027-06-08', null),
('s4', 'Scooter S4', 'Scooter', 'MH12 SD 0404', 'scooter', 'ok', '2027-02-18', '2026-12-27', '2027-06-08', 'Scooter S4 insurance expires 27 Dec'),
('s5', 'Scooter S5', 'Scooter', 'MH12 SE 0505', 'scooter', 'ok', '2027-02-18', '2027-05-29', '2027-06-08', null),
('s6', 'Scooter S6', 'Scooter', 'MH12 SF 0606', 'scooter', 'ok', '2027-02-18', '2027-05-29', '2027-06-08', null)
on conflict (id) do nothing;

-- clean out the 10 demo names we no longer use (only these exact ids)
do $$ begin
  if exists (select 1 from pg_trigger where tgname = 'payments_bump_paid') then
    execute 'alter table payments disable trigger payments_bump_paid';
  end if;
end $$;
delete from payments where learner_id in ('sneha', 'vikas', 'divya', 'tanvi', 'aditi', 'siddharth', 'isha', 'rahul', 'nikhil', 'meghna');
delete from lessons  where learner_id in ('sneha', 'vikas', 'divya', 'tanvi', 'aditi', 'siddharth', 'isha', 'rahul', 'nikhil', 'meghna');
delete from invoices where learner_id in ('sneha', 'vikas', 'divya', 'tanvi', 'aditi', 'siddharth', 'isha', 'rahul', 'nikhil', 'meghna');
delete from learners where id in ('sneha', 'vikas', 'divya', 'tanvi', 'aditi', 'siddharth', 'isha', 'rahul', 'nikhil', 'meghna');

insert into learners (id, name, phone, area, parent, course_id, vehicle, instr_id, car_id, fee, paid, ll_issue, ll_applied, docs, stage, test_date, joined, woman_only) values
('aarav', 'Aarav Deshmukh', '9833135739', 'Kothrud', 'Prakash Deshmukh', 'carlic', 'car', 'ramesh', 'car3', 10500, 5250, '2026-12-04', true, '["ok","ok","ok"]', 'wait', null, '2026-11-30', false),
('rohan', 'Rohan Shinde', '9836847652', 'Aundh', null, 'carlic', 'car', 'ramesh', 'car5', 10500, 7500, '2026-09-21', true, '["ok","ok","ok"]', 'booked', '2026-12-23', '2026-11-27', false),
('pooja', 'Pooja Joshi', '9840559565', 'Viman Nagar', null, 'carlic', 'car', 'ramesh', 'car3', 10500, 5250, '2026-11-10', true, '["ok","ok","ok"]', 'wait', null, '2026-11-24', true),
('kunal', 'Kunal Mehta', '9851695304', 'Hadapsar', null, 'carlic', 'car', 'ramesh', 'car3', 10500, 5250, '2026-06-29', true, '["ok","ok","ok"]', 'booked', '2026-12-25', '2026-11-15', false),
('priya', 'Priya Nair', '9855407217', 'Wakad', null, 'carlearn', 'car', 'sunita', 'car3', 7500, 3750, null, false, '["ok","up","pend"]', 'docs', null, '2026-11-12', false),
('neha', 'Neha Patil', '9859119130', 'Hinjewadi', null, 'carlic', 'car', 'sunita', 'car5', 10500, 5250, '2026-11-28', true, '["ok","ok","ok"]', 'wait', null, '2026-11-09', true),
('ananya', 'Ananya Gokhale', '9862831043', 'Kalyani Nagar', null, 'carlic', 'car', 'sunita', 'car3', 10500, 10500, '2026-10-01', true, '["ok","ok","ok"]', 'booked', '2026-12-21', '2026-11-06', false),
('ishaan', 'Ishaan Kapoor', '9866542956', 'Baner', null, 'carlic', 'car', 'meera', 'car3', 10500, 10500, '2026-10-11', true, '["ok","ok","ok"]', 'booked', '2026-12-24', '2026-11-03', false),
('sameer', 'Sameer Khan', '9881390608', 'Wakad', null, 'carlic', 'car', 'meera', 'car5', 10500, 10500, '2026-10-21', true, '["ok","ok","ok"]', 'booked', '2026-12-22', '2026-10-22', false),
('yash', 'Yash Thakur', '9825662087', 'Katraj', null, 'carlic', 'car', 'meera', 'car5', 10500, 10500, '2026-09-26', true, '["ok","ok","ok"]', 'booked', '2026-12-22', '2026-10-04', false)
on conflict (id) do nothing;

insert into payments (id, paid_on, learner_id, amount, method, course_id, descr, invoice_id, govt_fee) values
('p1', '2026-12-20', 'neha', 5250, 'UPI', 'carlic', 'Car + Licence, first half', 'INV-2051', true),
('p2', '2026-12-20', 'yash', 6000, 'Card', 'carlic', 'Car + Licence, balance', 'INV-2052', false),
('p5', '2026-12-19', 'ishaan', 5250, 'UPI', 'carlic', 'Car + Licence, balance', 'INV-2047', false),
('p7', '2026-12-18', 'ananya', 5250, 'Card', 'carlic', 'Car + Licence, balance', 'INV-2045', false),
('p9', '2026-12-03', 'aarav', 5250, 'UPI', 'carlic', 'Car + Licence, first half', 'INV-2041', false),
('p11', '2026-12-14', 'sameer', 5250, 'Card', 'carlic', 'Car + Licence, balance', 'INV-2039', false)
on conflict (id) do nothing;
do $$ begin
  if exists (select 1 from pg_trigger where tgname = 'payments_bump_paid') then
    execute 'alter table payments enable trigger payments_bump_paid';
  end if;
end $$;

select (select count(*) from learners) as learners, (select count(*) from learners where user_id is null) as demo_learners, (select count(*) from payments) as payments;
