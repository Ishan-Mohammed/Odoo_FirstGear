# FirstGear Driving School Management System

> **Nervous today. Licensed tomorrow.**
> One system for a Pune driving school: learners book and pay online, instructors run their day from a phone, the front office sees everything, and the owner sees the money.

Built for the **Odoo 2026 24-hour hackathon**. Problem statement: *Driving School Management System*.

| | |
|---|---|
| **Live site** | https://odoofirstgear.vercel.app/ |
| **Repository** | https://github.com/Ishan-Mohammed/Odoo_FirstGear |
| **Backend** | Supabase (PostgreSQL, Auth, Row Level Security, Realtime, Storage). No custom server. |
| **Front end** | HTML, CSS and vanilla JavaScript (ES modules, no build step), three.js for the 3D intro |

---

## Contents

1. [Team](#1-team)
2. [The problem and our answer](#2-the-problem-and-our-answer)
3. [Quick start for judges](#3-quick-start-for-judges)
4. [What each person gets](#4-what-each-person-gets)
5. [Business rules the system enforces](#5-business-rules-the-system-enforces)
6. [Architecture](#6-architecture)
7. [Database](#7-database)
8. [Security](#8-security)
9. [Set it up yourself](#9-set-it-up-yourself)
10. [Testing](#10-testing)
11. [Project structure](#11-project-structure)
12. [Honest notes and known limits](#12-honest-notes-and-known-limits)
13. [Credits](#13-credits)

---

## 1. Team

| Name |
|---|
| Ishan Mohammed |
| Vighnesh V Gopal |
| Suhara S |
| Zayan Mohammed Ashak |

---

## 2. The problem and our answer

A driving school runs on phone calls, notebooks and spreadsheets. Bookings clash, learners lose count of their lessons, bills mix school fees with government fees, a car breaks down and nobody knows whose lessons to move, and the owner cannot see the whole picture.

**FirstGear** replaces that with four connected apps on one live database:

| App | Who | Opens at |
|---|---|---|
| **Learner** | Students | `learner.html` (after login) |
| **Instructor** | Driving instructors | `instructor.html` |
| **Front Office** | Reception and staff, full edit rights | `office.html` |
| **Owner** | School owner, view-only | `owner.html` |

Plus a public website (3D landing page, courses, contact, signup) and a **parent progress link** that works with no login.

Everything is shared. When a learner books a lesson, the instructor, the office timetable and the notification bells of all three update from the same database rows within seconds.

---

## 3. Quick start for judges

### Open the live site

https://odoofirstgear.vercel.app/ and press **Login** (top right).

### Demo accounts

These are demo-only accounts with made-up data. Passwords are case-sensitive.

| Role | Login tab | Email | Password | Can do |
|---|---|---|---|---|
| **Front Office** | Admin | `office@firstgear.demo` | `Office@26` | Everything: enrol, payments, timetable, vehicles, instructors |
| **Owner** | Admin | `owner@firstgear.demo` | `Owner@26` | View-only dashboards, can add an instructor |
| **Instructor** | Instructor | `ramesh.jadhav@firstgear.demo` | `Ramesh@26` | Own day, learners, vehicle, profile |
| Instructor | Instructor | `sunita.pawar@`, `anil.gaikwad@`, `meera.kulkarni@`, `vikram.salunkhe@` `firstgear.demo` | `Inst@26` | Same, for the other four instructors |
| **Learner (judges)** | Learner | `judge1@firstgear.demo` to `judge8@firstgear.demo` | `Judge@26` | Full learner app. `judge6` to `judge8` are **not enrolled on purpose**, so you can enrol them from the Office. |

You can also **create a brand new learner account** with the signup form. That is the best test of the live backend.

### A five minute path

1. **Sign up as a new learner.** On the landing page press *Start this course* on any course. The course you pick is saved to the database. On the dashboard you see that course, its fee, the total lessons and the lessons left. No office set-up needed.
2. **Book a lesson** (Book tab). Pick a day and a time. Open the bell: a saved notification shows the exact date, time, vehicle, course and status, stamped in IST.
3. **Log in as the instructor** (Instructor tab, Ramesh). The booking is already there. Open the bell: same notification, same time.
4. **Log in as the Front Office** (Admin tab). Open *Timetable* to see the lesson on the grid. Open *Instructors* to add, edit or deactivate an instructor. Open *Vehicles* to add or edit a car or scooter and mark a breakdown.
5. **Log in as the Owner** (Admin tab). Dashboards for money, cars, instructors and learners. Nothing can be edited here.

The gear icon (**Demo controls**) in each app lets you replay moments such as a late cancellation or a car breakdown for a live demo, and reset the demo data. It is a presentation aid, not part of the real workflow.

---

## 4. What each person gets

### Public website

| Feature | Detail |
|---|---|
| 3D intro | Real-time WebGL scene: a car and a scooter drift in, brake and park, with tyre marks and smoke. |
| Handwritten title | "FirstGear" writes itself like a pen stroke. |
| Courses and pricing | Four courses with exact prices. *Start this course* opens signup with the course already chosen. |
| Signup | Personal details, address, vehicle and course, learner's licence details, guardian details when under 18, secure password. Checks that the email is not already registered. |
| Login | Learner, Instructor and Admin tabs, show/hide password, remember me, forgot password. |
| Contact | A validated form. The message reaches the **Front Office as a notification** and an enquiry. |
| Blog | Nine real articles with search and filters. |
| Accessibility and responsive | Focus trap in dialogs, labelled fields, visible focus, 44 px tap targets, reduced-motion support. Desktop, tablet and phone layouts. |

| Course | Price | Lessons | Vehicle |
|---|---|---|---|
| Two-Wheeler | ₹4,500 | 10 lessons of 30 min | Scooter |
| Car Learner | ₹7,500 | 20 lessons of 45 min | Car |
| Car + Licence | ₹10,500 | 20 lessons of 45 min, plus licence forms and RTO test booking | Car |
| Refresher | ₹3,000 | 6 lessons, for people who already hold a licence | Car |

### Learner app

| Screen | What it does |
|---|---|
| **Home** | Next lesson, your course with fee and lessons left, licence journey, quick actions. |
| **Book** | Pick a day and a start time. Choose an instructor, a vehicle or *any free vehicle*, a woman instructor if you prefer, and home pick-up. Slots already taken are greyed out live. Cancel or move a lesson. |
| **Journey** | Five stops: Documents, Learner's licence, 30-day wait, Test, Result. |
| **Bills** | Balance, payment plan, invoices with GST split, receipt, and *Pay with UPI*. The office is told when you pay. |
| **Progress** | Lessons done, instructor remarks and star ratings. |
| **Practice** | A 20-question mock test drawn from a bank of 28 road-sign and rule questions. Pass mark is 12. |
| **Documents** | Upload or replace your Aadhaar, address proof and passport photo (JPG, PNG or PDF, up to 5 MB). Files go to private storage. |
| **Profile** | Details, notification bell, logout. |

A learner who has not been enrolled sees an honest "Not enrolled yet" message, never fake numbers.

### Instructor app

| Screen | What it does |
|---|---|
| **Today** | Check in to a car for the day, see today's lessons with time, learner and vehicle, then write each lesson's note with quick tags and record attendance (present or no-show). |
| **Schedule** | Day and week view, leave days. |
| **Learners** | Every learner who has booked with you, with a readiness ring and tags, and a call button. |
| **Vehicle** | Your car: papers and dates, report a problem (won't start, brakes, tyre, warning light, other). |
| **Profile** | Your real sign-in email, shift, assigned car, and **Edit my details** (name, phone, email, years of experience). You can change only your own. |
| Bell | New bookings and changes, saved in the database, shown in IST. |

### Front Office app (full edit rights)

| Screen | What it does |
|---|---|
| **Today** | The day at a glance: lessons, alerts, enquiries, dues. |
| **Enquiries** | A board: New, Contacted, Trial booked, Trial done, Enrolled, Lost. Website messages land here. |
| **Enrol** | Enrol a learner into a course, take the first payment, and an instructor is assigned. |
| **Learners** | Search and filter, open a learner, reassign instructor, verify documents, record payments, create a private **parent progress link**. |
| **Timetable** | All instructors and vehicles on one grid, 6 AM to 8 PM. Move or reassign a lesson, see conflicts. |
| **Payments** | Record cash, card or UPI, invoices, dues. |
| **Licence tracker** | Learner's licence dates, expiry alerts, and whether the RTO test can be booked yet. |
| **Vehicles** | **Add, edit, remove or restore** cars and scooters (registration number, model, dates), mark a breakdown or back on road, fuel, service and fines. |
| **Instructors** | **Add, edit, deactivate or reactivate** instructors. |
| Quick actions | New enquiry, Enrol learner, Record payment. |

### Owner app (view-only)

Dashboard, Money (income, methods, dues, ageing), Cars (running cost, breakdowns, fines), Instructors, Learners, Enquiries, and a shareable report. The Owner can also add an instructor.

### Parent progress link

The office creates a private link for each learner. The parent opens it with **no login** and sees a live, read-only progress report. The link holds a long random token and exposes nothing else.

---

## 5. Business rules the system enforces

| Rule | How |
|---|---|
| Lessons only between **6 AM and 8 PM**, in 30-minute steps | Booking rules in the app |
| Car lessons are **45 min**, scooter lessons **30 min** | Course and vehicle type |
| **No double booking** of an instructor or a vehicle | Database exclusion constraints `no_double_instr` and `no_double_car` (the database refuses, even if two people click at once) |
| A booking on a **removed, off-road or inactive** vehicle or instructor is refused | Database trigger `lessons_guard`, and the app hides them |
| **Late cancellation** (under 3 hours) counts as a used lesson and is not counted as taught | Lesson status `late` |
| Lessons left are **calculated**, never typed in | Total lessons minus used lessons |
| A learner who finishes the course pays **₹450 + ₹81 GST = ₹531** per extra lesson | Course-complete strip and confirm |
| **GST 18%** applies to the school fee only. The **₹200 RTO fee** is a separate line with no GST. | Invoice lines |
| **RTO test gate**: licence issued, not expired (6 months), at least **30 days** since issue, balance paid, documents verified | Licence tracker and Journey |
| Woman instructor option | Learner choice, honoured in booking |
| Instructor checks in to a car each day, so a **fine is traced to the driver** of that car that day | Check-in log |
| A **vehicle problem** takes the vehicle off the road and the remaining lessons move to a free vehicle | Breakdown flow |
| Instructor **leave days** block bookings | Schedule |
| Instructor accounts and staff accounts **cannot be created by public signup** | Signup trigger always creates role `learner` |

---

## 6. Architecture

```text
 Browser (HTML, CSS, vanilla JS ES modules, three.js)
   │   supabase-js, publishable key only
   ▼
 Supabase
   ├─ Auth (JWT)  ........ who is logged in, and their role
   ├─ PostgREST (REST) ... every table read or write is checked by Row Level Security
   ├─ RPC functions ...... checked actions: add instructor, add vehicle, book check, parent link
   ├─ Realtime ........... pushes lesson, vehicle, notification and instructor changes
   ├─ Storage ............ private bucket for learners' documents
   └─ PostgreSQL ......... tables, constraints, triggers
 Hosting: Vercel (static files, deploys on every push, no build step)
```

**How a booking travels.** The learner picks a slot. The app checks the rules, saves a lesson row, and the database confirms (or refuses, for example if someone took the slot a second earlier). A database trigger then writes three notifications (learner, instructor, office). The instructor and office apps receive the change through Realtime and a short polling loop, merge it into what is on screen, and redraw only what changed.

**Screens stay fast.** Each app keeps a small local copy of its data. The sync layer (`sync.js`) pulls from Supabase, merges, and pushes each user action back. If the database rejects an action, the local change is undone and the user sees a plain message.

**Time.** Every timestamp is created by the database clock and shown in **Asia/Kolkata (IST)**, so learner, instructor and office always agree. No time is hard-coded.

| Layer | Technology | Why |
|---|---|---|
| Markup and styling | HTML5, CSS3 (custom properties, grid, flexbox) | No build step, full control |
| Logic | Vanilla JavaScript ES modules | Small and fast |
| 3D | three.js (bundled in `vendor/`) | Live 3D without video |
| Backend | Supabase (PostgreSQL 15+, Auth, RLS, Realtime, Storage) | Real database, real logins, no server to run |
| Hosting | Vercel | Auto-deploy from GitHub |

---

## 7. Database

All SQL is in the [`sql/`](sql/) folder. Core tables:

| Table | Holds |
|---|---|
| `profiles` | One row per login: role (`learner`, `instructor`, `office`, `owner`), name, `ref_id`, private email |
| `courses` | The four courses: price, lessons, vehicle type. **The single source of fees.** |
| `learners` | One row per learner login: course, vehicle, instructor, fee, paid, licence dates, documents, stage, parent link token |
| `instructors` | Name, phone, years, shift, usual car, woman flag, `active` |
| `vehicles` | 12 cars and 6 scooters at start: name, model, registration, type, `ok` or `off`, service, insurance and pollution dates, `active`, `problem` |
| `lessons` | Learner, instructor, vehicle, day, start, duration, status, note, stars. Exclusion constraints stop double booking. |
| `payments` | Amount, method, course, invoice, government fee flag |
| `notifications` | `for_role`, `for_ref`, kind, body, read, `created_at` |
| `enquiries` | Website messages, calls and walk-ins with a board column |

**Functions (RPC) that do checked actions:** `add_instructor`, `update_instructor`, `update_my_profile`, `set_instructor_active`, `add_vehicle`, `update_vehicle`, `set_vehicle_active`, `set_vehicle_status`, `fleet_public`, `busy_slots`, `email_exists`, `set_doc`, `verify_doc`, `parent_link`.

**Triggers:** `handle_new_user` (creates the learner, saves the chosen course and fee), `lessons_guard` (refuses unavailable people and vehicles), `lessons_notify` (writes the three booking notifications), plus triggers that keep `paid` in step with payments and notify the office when the contact form is used.

**One enrolment per login.** The course lives in `learners.course_id`, one row per login, so duplicate enrolments cannot happen. The fee is always read from `courses`, never trusted from the browser.

**Remove means deactivate.** Instructors and vehicles are never hard-deleted. They are marked inactive, so old lessons, payments, fuel logs, fines and breakdowns keep their history and nothing breaks.

---

## 8. Security

- **Row Level Security is on for every table.** Two helpers, `my_role()` and `my_ref()`, read the caller's role and id from their login. A learner sees only their own row, lessons, payments and notifications. An instructor sees their own lessons and the learners who booked with them. Office and Owner see the school.
- **Only the publishable key is in the code.** It is safe to be public because the database rules protect the data. The **secret (service role) key and the database password are never in the website, the repository or any file here.**
- **No public staff signup.** The signup trigger always creates a learner. Office and Owner logins are created in the Supabase dashboard. Instructor logins are created by the Office or Owner through `add_instructor`.
- **Writes go through checked functions.** Vehicle and instructor changes use RPC functions that verify the caller's role (Office only for vehicles; Office or Owner for instructors; an instructor only for their own profile). Direct table updates for these were switched off.
- **Learners cannot read the vehicles table.** They get a safe list (`fleet_public`) with no papers or dates.
- **Documents are private.** A bucket that only accepts JPG, PNG and PDF up to 5 MB. A learner can open only their own folder. Office and Owner can read all. Links are signed and short-lived.
- **Deactivated instructors are locked out.** Their login is banned, and the app signs them out with a clear message.
- **Remember me never stores the password.** It uses Supabase Auth sessions only.
- **Parent links** carry a long random token and expose only a read-only progress view.
- **All user text is escaped** before it is drawn on screen.

---

## 9. Set it up yourself

### 1. Create the project

Create a free project at https://supabase.com. In **Project Settings → API** copy the Project URL and the **publishable** key into `supabase.js`. Never put the secret key anywhere in the code.

### 2. Run the SQL

In **SQL Editor**, run these files from the `sql/` folder **in this order**. Each one is safe to run again unless noted.

| Order | File | Purpose |
|---|---|---|
| 1 | `01_tables.sql` | Tables |
| 2 | `02_seed.sql` | Starting data (run once on a fresh project) |
| 3 | `03_security.sql` | Row Level Security |
| 4 | `04_make_users.sql` | Gives each login its role. **First** create the users in *Authentication → Users → Add user* (tick *Auto Confirm User*), then edit the emails in the file. Run once. |
| 5 | `05_signup_trigger.sql` | New signup creates a learner |
| 6 | `06_email_check.sql` | "No account with this email" message |
| 7 | `08_fix_security.sql` | Clean reset of all security rules |
| 8 | `09_sync_round2.sql` | Payments keep `paid` in step; learners can pay |
| 9 | `10a_prereq.sql`, `10b_vehicles.sql` | Courses, instructors and all 18 vehicles |
| 10 | `10_judge_accounts.sql` | Eight judge learner accounts |
| 11 | `11_instructors.sql` | Five instructors with logins |
| 12 | `12_realtime_busy.sql` | Live updates and taken-slot view |
| 13 | `13_demo_learners.sql` | Ten demo learners and payments |
| 14 | `14_add_instructor.sql` | Add instructor from the website |
| 15 | `15_contact_notify.sql` | Contact form notifies the office |
| 16 | `16_parent_link.sql`, `16b_demo_history.sql` | Parent progress link and demo history |
| 17 | `17_instructor_sees_booked_learners.sql` | Instructor sees learners who booked them |
| 18 | `18_documents.sql` | Private document storage |
| 19 | `19_course_people_fleet_notifications.sql` | Course saved at signup, instructor and vehicle management, saved booking notifications with IST time |

> There is no file 07. The numbering skips it.

Turn on **Realtime** for the `lessons`, `notifications`, `vehicles` and `instructors` tables if file 12 or 19 has not already done so.

### 3. Run it locally

The site uses JavaScript modules, so it must be served over HTTP (double-clicking `index.html` will not work).

```bash
python -m http.server 8000
```

Then open http://localhost:8000. Or use the VS Code **Live Server** extension. An internet connection is needed for Google Fonts and for Supabase. Everything else is bundled.

### 4. Deploy

Push to GitHub and import the repository in Vercel as a static site. There is no build command and no output folder to set. Every push to `main` deploys.

```bash
git add -A
git commit -m "Describe your change"
git pull origin main --rebase --autostash
git push origin main
```

---

## 10. Testing

Because the real Supabase project cannot be reached from the build environment, the work was checked in two layers.

**Database rules, on a real PostgreSQL 16.** The signup trigger, the repair of old signups, every permission check and every constraint were run against a database built from the project's SQL files, as different logged-in roles. Examples that were checked:

- A new signup saves its course and fee. A bad course is left empty and flagged. A duplicate email is refused.
- An instructor edits their own profile, but is refused when they try to edit another instructor, deactivate anyone, or change the fleet.
- The Office edits an instructor and the same row is updated (no duplicate). Deactivating an instructor with upcoming lessons is refused. Deactivating one without lessons works and bans the login.
- Vehicles: duplicate and badly formatted registration numbers are refused. A vehicle that is an instructor's usual car cannot be removed. A vehicle with history cannot change type. Booking an inactive or off-road vehicle is refused.
- A booking creates exactly three notifications with the right text and a `created_at` within seconds of the real time. A late-cancel marker creates none. Another learner cannot see them.
- The whole upgrade file runs twice with no error.

**Front end, in a real browser.** An automated browser drove the actual pages against a stand-in for the Supabase API. 53 checks passed, including: a new learner's course, fee and lessons on Home, Bills and Book; booking and the saved notification in learner, instructor and office bells with the correct IST time after a reload; existing learners keeping their courses; the Office adding, editing and deactivating instructors and vehicles; an instructor editing only their own profile; edited vehicle details appearing in the timetable and learner booking; a deactivated instructor being signed out; and the signup form sending the chosen course id. Sweeps of every screen of all four apps reported no page errors.

---

## 11. Project structure

```text
Odoo_FirstGear/
├── index.html            Public site: hero, courses, instructors, journey, blog, contact, login and signup dialog
├── styles.css            Public site design
├── main.js               3D scene: vehicles, drift path, tyre marks, smoke, camera
├── hand.js               Handwritten title
├── sections.js           Landing page sections and blog
├── instructors.js        Instructor cards on the landing page
├── auth.js               Login, signup, contact, validation, header
├── supabase.js           Supabase client (publishable key), remember-me, safe sign-out
├── sync.js               The sync layer: pulls and pushes every role's data, realtime, RPC wrappers
├── time.js               IST time stamps
├── learner.html          Learner app shell      → learner/
├── instructor.html       Instructor app shell   → instructor/
├── office.html           Front Office shell     → admin/office/
├── owner.html            Owner shell            → admin/owner/
├── parent.html           Parent progress link (no login)
├── learner/              api, rules, seed, store, ui, questions, screens/
├── instructor/           iapi, irules, data, screens/
├── admin/                aapi, arules, adata, ashared, office/, owner/
├── sql/                  All database files, run in order (see section 9)
├── assets/               3D car (FBX), scooter (OBJ), textures
└── vendor/               three.js and supabase-js, bundled so no CDN is needed
```

---

## 12. Honest notes and known limits

- **Two kinds of accounts.** Real accounts (any signup, the judge accounts, instructors, office, owner) read and write the live database. The built-in demo story, such as the first demo learner's history, is local sample data so the app is never empty. Real accounts never show fake numbers.
- **Owner totals.** The Owner's headline income and dues figures are fixed school figures for the demo. Payments recorded in the app are added on top.
- **Landing page counts.** The hero text still says "10 instructors" while the database starts with 5. The Journey screen has a static refresher price card. Both are cosmetic and do not affect any booking or bill.
- **Prices.** Course prices come from the `courses` table. The landing page and signup show the same figures (Two-Wheeler ₹4,500, Refresher ₹3,000 for 6 lessons).
- **Demo date.** The demo clock is fixed to 20 Dec 2026 so lessons, expiry dates and alerts stay in step during judging. The time of day follows the real IST clock.
- **Realtime.** Changes arrive through Supabase Realtime and a 2 to 5 second polling loop, so a screen may take a few seconds to catch up on a slow connection.
- **Email.** Supabase's free plan sends a limited number of confirmation emails per hour. The judge accounts are pre-confirmed so they can log in at once.
- **Payments.** *Pay with UPI* records the payment and informs the office. It is not connected to a real payment gateway.

---

## 13. Credits

- 3D engine: [three.js](https://threejs.org/) (MIT licence)
- Backend: [Supabase](https://supabase.com/)
- Fonts: Satisfy, Barlow Condensed and Inter via Google Fonts (Open Font Licence)
- The 3D car and scooter models are third-party assets used for this hackathon demo.

---

*FirstGear Driving School · Pune · Odoo 2026 Hackathon*
