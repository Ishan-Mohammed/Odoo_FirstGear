-- FirstGear · FILE 11 · 5 instructors in the database + a login for each. Paste in SQL Editor > New query > RUN. Safe to re-run.
-- Password for every instructor login: Inst@26   (Ramesh keeps his earlier password Ramesh@26)

insert into instructors (id, name, phone, years, woman, shift_start, shift_end, car) values
('ramesh','Ramesh Jadhav','98220 11111',12,false,360,780,'car3'),
('sunita','Sunita Pawar','98220 22222',9,true,360,780,'car5'),
('anil','Anil Gaikwad','98220 33333',7,false,360,780,'car7'),
('meera','Meera Kulkarni','98220 44444',8,true,780,1200,'car5'),
('vikram','Vikram Salunkhe','98220 55555',10,false,780,1200,'car3')
on conflict (id) do update set name=excluded.name, phone=excluded.phone, years=excluded.years, woman=excluded.woman,
  shift_start=excluded.shift_start, shift_end=excluded.shift_end, car=excluded.car;

do $$
declare r record; uid uuid;
begin
  for r in select * from (values
    ('sunita','sunita.pawar@firstgear.demo','Sunita Pawar'),
    ('anil','anil.gaikwad@firstgear.demo','Anil Gaikwad'),
    ('meera','meera.kulkarni@firstgear.demo','Meera Kulkarni'),
    ('vikram','vikram.salunkhe@firstgear.demo','Vikram Salunkhe')
  ) as t(ref,email,name)
  loop
    select id into uid from auth.users where email = r.email;
    if uid is null then
      uid := gen_random_uuid();
      insert into auth.users (instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,email_change,email_change_token_new,recovery_token)
      values ('00000000-0000-0000-0000-000000000000',uid,'authenticated','authenticated',r.email,crypt('Inst@26',gen_salt('bf')),now(),
              '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name',r.name),now(),now(),'','','','');
      insert into auth.identities (id,user_id,identity_data,provider,provider_id,last_sign_in_at,created_at,updated_at)
      values (gen_random_uuid(),uid,jsonb_build_object('sub',uid::text,'email',r.email),'email',uid::text,now(),now(),now());
    end if;
    -- the signup trigger made a learner profile and row: turn them into an instructor
    delete from enquiries where name = r.name and source='website';
    delete from notifications where for_role='office' and kind='signup' and body like r.name||'%';
    delete from learners where user_id = uid;
    insert into profiles (id, role, name, ref_id) values (uid,'instructor',r.name,r.ref)
      on conflict (id) do update set role='instructor', name=excluded.name, ref_id=excluded.ref_id;
  end loop;
end $$;

select p.name, u.email, p.role, p.ref_id, i.car, i.years from profiles p join auth.users u on u.id=p.id
 left join instructors i on i.id=p.ref_id where p.role='instructor' order by p.ref_id;
