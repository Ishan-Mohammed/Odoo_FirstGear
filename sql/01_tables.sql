-- FirstGear · FILE 1 of 4 · Create the tables
-- Paste this whole file into Supabase > SQL Editor > New query, then click RUN.

create extension if not exists btree_gist;

-- Who is who. One row per login (learner, instructor, office or owner).
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('learner','instructor','office','owner')),
  name text not null,
  ref_id text            -- the learner id or instructor id this login belongs to
);

create table courses (
  id text primary key, name text not null, price int not null, lessons int not null,
  vehicle text not null check (vehicle in ('car','scooter')), blurb text
);

create table instructors (
  id text primary key, name text not null, phone text, years int,
  woman boolean not null default false,
  shift_start int not null, shift_end int not null,   -- minutes from midnight, 360 = 6:00 AM
  car text
);

create table vehicles (
  id text primary key, name text not null, model text, plate text,
  kind text not null check (kind in ('car','scooter')),
  status text not null default 'ok' check (status in ('ok','off')),
  service_due date, insurance_due date, puc_due date, alert text
);

create table learners (
  id text primary key,
  user_id uuid references auth.users(id) on delete set null,
  name text not null, phone text, area text, parent text,
  course_id text references courses(id),
  vehicle text, instr_id text references instructors(id), car_id text references vehicles(id),
  fee int not null default 0, paid int not null default 0,
  ll_issue date, ll_applied boolean not null default false,
  docs jsonb not null default '[]',
  stage text not null default 'docs' check (stage in ('docs','applied','wait','booked','passed','failed')),
  test_date date, joined date not null default current_date,
  woman_only boolean not null default false
);

create table lessons (
  id text primary key,
  learner_id text references learners(id) on delete cascade,
  instr_id text not null references instructors(id),
  vehicle_id text not null references vehicles(id),
  day date not null,
  start_min int not null, dur int not null,
  end_min int generated always as (start_min + dur) stored,
  status text not null default 'upcoming' check (status in ('upcoming','done','late','refunded','cancelled')),
  note text, stars int,
  -- RULE 2: lessons only between 6 AM and 8 PM
  constraint lesson_hours check (start_min >= 360 and start_min + dur <= 1200),
  -- RULE 1: no car and no instructor can be in two lessons at the same time
  constraint no_double_car exclude using gist (vehicle_id with =, day with =, int4range(start_min, start_min + dur) with &&) where (status in ('upcoming','done','late')),
  constraint no_double_instr exclude using gist (instr_id with =, day with =, int4range(start_min, start_min + dur) with &&) where (status in ('upcoming','done','late'))
);

create table invoices (
  id text primary key, learner_id text not null references learners(id) on delete cascade,
  issued date not null, base int not null, gst int not null, amount int not null,
  status text not null check (status in ('paid','due')), kind text, descr text, method text, paid_on date
);

create table payments (
  id text primary key, paid_on date not null, learner_id text not null references learners(id) on delete cascade,
  amount int not null check (amount > 0), method text not null check (method in ('UPI','Cash','Card')),
  course_id text references courses(id), descr text, invoice_id text, govt_fee boolean not null default false
);

create table enquiries (
  id text primary key default gen_random_uuid()::text,
  name text not null, phone text, area text, vehicle text,
  source text not null default 'website' check (source in ('call','walk-in','whatsapp','website')),
  col text not null default 'new' check (col in ('new','contacted','trialbooked','trialdone','enrolled','lost')),
  course_id text, parent text, notes text, created_at timestamptz not null default now()
);

create table fines (
  id text primary key, vehicle_id text not null references vehicles(id),
  amount int not null, reason text, day date, driver text
);

create table vehicle_logs (
  id bigint generated always as identity primary key,
  vehicle_id text not null references vehicles(id) on delete cascade,
  kind text not null check (kind in ('fuel','service','breakdown')),
  day date not null, descr text, amount int
);

create table notifications (
  id bigint generated always as identity primary key,
  for_role text not null, for_ref text,       -- who should see it
  kind text, body text not null, read boolean not null default false,
  created_at timestamptz not null default now()
);

-- helper: what role is the person who is logged in?
create function my_role() returns text language sql stable security definer set search_path = public as
$$ select role from profiles where id = auth.uid() $$;
create function my_ref() returns text language sql stable security definer set search_path = public as
$$ select ref_id from profiles where id = auth.uid() $$;
