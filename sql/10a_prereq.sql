-- FirstGear · FILE 10a · Fills the base tables the judge accounts need (courses, instructors, cars). Safe to re-run.
-- Run this, THEN run 10_judge_accounts.sql, THEN 11_instructors.sql.

insert into courses (id, name, price, lessons, vehicle, blurb) values
('carlic','Car + Licence',10500,20,'car','Lessons, learner licence help and test booking'),
('carlearn','Car Learner',7500,20,'car','Car lessons only'),
('two','Two-Wheeler',4500,10,'scooter','Scooter lessons, 30 minutes each'),
('refresh','Refresher',3000,6,'car','For people who already hold a licence')
on conflict (id) do nothing;

insert into vehicles (id, name, model, plate, kind, status, service_due, insurance_due, puc_due, alert) values
('car3','Car 3','Swift','MH12 CD 3302','car','ok','2027-02-10','2027-04-19','2027-05-19',null),
('car5','Car 5','i10','MH12 EF 5150','car','ok','2027-02-10','2027-04-19','2027-05-19',null),
('car7','Car 7','Swift','MH12 AB 4521','car','ok','2027-02-10','2027-04-19','2027-05-19',null)
on conflict (id) do nothing;

insert into instructors (id, name, phone, years, woman, shift_start, shift_end, car) values
('ramesh','Ramesh Jadhav','98220 11111',12,false,360,780,'car3'),
('sunita','Sunita Pawar','98220 22222',9,true,360,780,'car5'),
('anil','Anil Gaikwad','98220 33333',7,false,360,780,'car7'),
('meera','Meera Kulkarni','98220 44444',8,true,780,1200,'car5'),
('vikram','Vikram Salunkhe','98220 55555',10,false,780,1200,'car3')
on conflict (id) do nothing;

select (select count(*) from courses) as courses, (select count(*) from vehicles) as cars,
       (select count(*) from instructors) as instructors, (select count(*) from learners) as learners,
       (select count(*) from lessons) as lessons;
