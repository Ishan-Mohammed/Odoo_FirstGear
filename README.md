# FirstGear Driving School

> **Nervous today. Licensed tomorrow.**
> A modern website for a Pune driving school, with a live 3D intro, four clear courses, and a full learner login and signup flow.

Built for the **Odoo 2026 24-hour hackathon**, problem statement: *Driving School Management System*.

---

## Team

| Name | 
|---|
| Ishan Mohammed |
| Vighnesh V Gopal |
| Suhara S |
| Zayan Mohammed Ashak |

---

## 1. The problem

A driving school runs on phone calls, notebooks and spreadsheets. Bookings clash, learners lose track of how many lessons are left, bills mix school fees with government fees, and nobody can see the whole picture.

**FirstGear** is the public face and the front door of a system that fixes this. This repository contains the complete **front end**: the landing experience, courses and pricing, contact, and the login and signup flow.

---

## 2. What is in this repository

| Area | What you get |
|---|---|
| **3D intro** | A real-time WebGL scene. A car and a scooter drift in, brake and park, with tyre marks and smoke. |
| **Handwritten title** | "FirstGear" writes itself like a pen stroke in the Satisfy script font, with a glowing pen tip. |
| **Hero** | Subtitle, key numbers (120+ new learners a month, 12 dual-control cars, 6 scooters, 10 instructors) and a gear indicator. |
| **Courses and pricing** | Four courses with exact prices. "Start this course" opens the signup with the course already chosen. |
| **Login** | Learner and Instructor tabs, show/hide password, remember me, and forgot password. |
| **Signup (learners)** | A full form: personal details, address, vehicle and course, learner's licence details, guardian details when under 18, and a secure password. |
| **Contact** | A validated message form for the school office. |
| **Motion** | Scroll slide-ins, a panel that slides over the hero, and a 3D flip between login and signup. |
| **Accessibility** | Focus trap in the dialog, labelled fields, visible focus rings, 44px tap targets, reduced-motion support. |
| **Responsive** | Desktop, tablet and phone layouts. The login becomes a bottom sheet on phones. |

### Courses

| Course | Price | What it includes |
|---|---|---|
| **Two-Wheeler** | ₹3,500 | 10 riding lessons of 30 minutes on a scooter, plus a road signs class |
| **Car Learner** | ₹7,500 | 20 driving lessons of 45 minutes in a dual-control car, pick-up from home, theory classes and 4 simulator sessions |
| **Car + Licence** | ₹10,500 | Everything in Car Learner, plus help with licence forms, an RTO test booking and the school car on test day |
| **Refresher** | ₹700 per lesson | A one-hour lesson for licence holders who want their confidence back |

---

## 3. Tech stack (current build)

| Layer | Technology | Why |
|---|---|---|
| Markup | HTML5 | Semantic, accessible structure |
| Styling | CSS3 (custom properties, grid, flexbox, animations) | Full control, no build step |
| Logic | Vanilla JavaScript (ES modules) | Small and fast for a content page |
| 3D | [three.js](https://threejs.org/) (WebGL), bundled in `vendor/` | Live 3D without video |
| Models | FBX (car) and OBJ (scooter) via three.js loaders | Loaded and restyled in code |
| Fonts | Satisfy, Barlow Condensed, Inter (Google Fonts) | Script brand, strong headings, readable text |

No framework and no build step. The site is static, so it can be hosted anywhere, including GitHub Pages.

---

## 4. How it works

### Project structure

```text
Odoo_FirstGear/
├── index.html      Page structure: header, hero, courses, contact, footer, login dialog
├── styles.css      The whole design: colours, layout, motion, forms
├── main.js         3D scene: vehicles, drift path, tyre marks, smoke, camera, render loop
├── hand.js         Handwritten title (SVG stroke animation)
├── auth.js         Header buttons, login/signup/contact forms, validation, scroll effects
├── assets/         3D car (FBX), scooter (OBJ) and textures
└── vendor/         three.js and its loaders (bundled, no CDN needed)
```

### The 3D drift (`main.js`)
1. Each vehicle's whole path (speed, braking, heading, slide angle) is pre-computed 120 times a second.
2. Every frame the current position is read from that path, then body roll and pitch are applied.
3. Tyre marks are painted onto a canvas that is used as a decal on the road. Smoke uses a pool of reusable sprites.
4. A small state machine moves the scene from `wait` to `intro` to `idle`. In idle the camera follows the mouse.
5. For smoothness, shaders are compiled off-screen before the intro, time steps are bounded, and the resolution lowers itself if the frame rate drops.

### The handwriting (`hand.js`)
The browser measures every letter of the Satisfy font. Each letter gets its own outline that is revealed like a pen stroke, in time with a glowing pen tip. Then the gradient fill fades in and the underline is drawn.

### Forms and validation (`auth.js`)
Each field has a small rule function. The rules follow the school's real requirements:

- Indian 10-digit mobile numbers and 6-digit PIN codes
- Minimum age: **16 for a scooter**, **18 for a car**
- Under 18: guardian name and mobile are required
- A learner's licence is valid for **6 months**; an older one is rejected as expired
- Course choices change with the vehicle
- Instructor accounts cannot be self-registered; the office creates them

---

## 5. Run it locally

The page uses JavaScript modules, so it must be served over HTTP (opening `index.html` by double-click will not work).

**Option A: VS Code**
1. Install the **Live Server** extension.
2. Right-click `index.html` and choose **Open with Live Server**.

**Option B: Python**
```bash
python -m http.server 8000
```
Then open `http://localhost:8000`.

An internet connection is needed for the Google Fonts. Everything else is bundled.

---

## 6. Project status

| Part | Status |
|---|---|
| Landing page, 3D intro, handwritten title | Done |
| Courses and pricing, contact section | Done |
| Login, forgot password and signup screens with validation | Done (interface) |
| Connecting login, signup and contact to a server | **Not built yet** |
| Booking calendar, billing, dashboards | **Planned** |

> The login, signup and contact forms currently validate and confirm on screen, but **do not send data anywhere**. The two places to connect an API are marked `TODO` in `auth.js`.

---

## 7. Planned system (next steps)

| Area | Plan |
|---|---|
| Front end | React, Vite, Tailwind, Framer Motion, Recharts |
| Back end | Node.js with Express |
| Database | PostgreSQL |
| Auth | JWT with role-based access: owner, staff, instructor, learner, parent |
| Hosting | Vercel (front end), Render (API), Neon (database) |

Key rules the back end will enforce:

- **No double-booking**, enforced by the database itself with a time-range exclusion constraint.
- **Late cancellation:** cancelling less than 3 hours before a lesson counts as a used lesson.
- **Remaining lessons are calculated, never stored**, so the number can never drift out of sync.
- **Extra lessons** beyond a course cost ₹450 each.
- **Driving test** at least 30 days after the learner's licence is issued.
- **Billing:** GST on the school fee only, with government fees shown as separate lines.

---

## 8. Credits

- 3D engine: [three.js](https://threejs.org/) (MIT licence)
- Fonts: Satisfy, Barlow Condensed and Inter via Google Fonts (Open Font Licence)
- The 3D car and scooter models are third-party assets used for this hackathon demo.

---

*FirstGear Driving School · Pune*
