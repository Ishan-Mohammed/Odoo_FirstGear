-- FirstGear · FILE 10b · All 18 vehicles (cars 1-12, scooters S1-S6). Safe to re-run.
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

select count(*) as vehicles from vehicles;
