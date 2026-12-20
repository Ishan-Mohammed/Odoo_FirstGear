-- FirstGear · FILE 10 · 8 ready-made learner accounts for judges. Paste in SQL Editor > New query > RUN.
-- Safe to run again (skips emails that already exist). Same password for all: Judge@26
do $$
declare
  r record; uid uuid; lid text;
begin
  for r in select * from (values
    (1,'Aditya Kulkarni','9811100001','Kothrud','carlic',10500,5250,'ramesh','car3','booked'),
    (2,'Sneha Bhosale','9811100002','Baner','carlic',10500,10500,'sunita','car5','wait'),
    (3,'Rahul Deshpande','9811100003','Aundh','carlic',10500,2000,'meera','car3','applied'),
    (4,'Priya Nair','9811100004','Viman Nagar','carlic',10500,5250,'sunita','car5','docs'),
    (5,'Karan Malhotra','9811100005','Hadapsar','carlic',10500,0,'ramesh','car3','docs'),
    (6,'Isha Jain','9811100006','Hinjewadi',null,0,0,null,null,'docs'),
    (7,'Manoj Sawant','9811100007','Katraj',null,0,0,null,null,'docs'),
    (8,'Divya Reddy','9811100008','Kalyani Nagar',null,0,0,null,null,'docs')
  ) as t(n,name,phone,area,course,fee,paid,instr,car,stage)
  loop
    if exists (select 1 from auth.users where email = 'judge'||r.n||'@firstgear.demo') then continue; end if;
    uid := gen_random_uuid();
    insert into auth.users (instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,email_change,email_change_token_new,recovery_token)
    values ('00000000-0000-0000-0000-000000000000',uid,'authenticated','authenticated','judge'||r.n||'@firstgear.demo',crypt('Judge@26',gen_salt('bf')),now(),
            '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name',r.name,'phone',r.phone),now(),now(),'','','','');
    insert into auth.identities (id,user_id,identity_data,provider,provider_id,last_sign_in_at,created_at,updated_at)
    values (gen_random_uuid(),uid,jsonb_build_object('sub',uid::text,'email','judge'||r.n||'@firstgear.demo'),'email',uid::text,now(),now(),now());
    -- the signup trigger has made the profile + learner row; fill in the rest
    lid := 'L' || substr(replace(uid::text,'-',''),1,8);
    update learners set area=r.area, course_id=r.course, vehicle=case when r.course is null then null else 'car' end,
           instr_id=r.instr, car_id=r.car, fee=r.fee, paid=r.paid, stage=r.stage,
           docs=case when r.stage='docs' then '[]'::jsonb else '["ok","ok","ok"]'::jsonb end
     where id = lid;
    if r.paid > 0 then
      insert into payments (id,paid_on,learner_id,amount,method,course_id,descr,invoice_id)
      values ('pj'||r.n,'2026-12-19',lid,r.paid,'UPI',r.course,'First instalment','INV-J'||r.n);
    end if;
    -- accounts 1-5 are already enrolled: remove the "new signup" noise the trigger made for them
    if r.course is not null then
      delete from enquiries where name = r.name and source='website';
      delete from notifications where for_role='office' and kind='signup' and body like r.name||'%';
    end if;
  end loop;
end $$;

-- the payments trigger from file 9 also adds to "paid": put it back to the intended value
update learners l set paid = coalesce((select sum(amount) from payments p where p.learner_id=l.id),0)
 where l.user_id in (select id from auth.users where email like 'judge%@firstgear.demo');

select p.name, u.email, l.course_id, l.fee, l.paid from auth.users u join profiles p on p.id=u.id join learners l on l.user_id=u.id
 where u.email like 'judge%@firstgear.demo' order by u.email;
