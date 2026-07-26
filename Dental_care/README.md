# Smile Arch Dental — Full-Stack Dental Clinic Platform

A complete dental clinic web app with a **patient portal** and a **doctor
(admin) portal**, bilingual UI (English / বাংলা, English default), and a
real REST API + database behind it.

## Tech stack

| Layer     | Choice                                                   |
|-----------|-----------------------------------------------------------|
| Backend   | Node.js, Express                                          |
| Database  | SQLite (via `better-sqlite3`) — zero setup, one file       |
| Auth      | JWT (`jsonwebtoken`) + bcrypt password hashing             |
| Frontend  | Vanilla HTML / CSS / JS (no build step), calls the REST API|
| i18n      | Custom JSON-dictionary switcher, English default, toggle on every page |

No external services, no Docker, no build tools required — just Node.

## Project structure

```
dental-care/
├── server.js                  # Express app entry point
├── src/
│   ├── db/
│   │   ├── database.js        # SQLite connection + schema
│   │   └── seed.js            # Demo doctor, patient, 12 services
│   ├── middleware/auth.js     # JWT verification + role guard
│   └── routes/                # auth, services, doctors, appointments,
│                               # patients, reviews — REST endpoints
├── public/                    # Static frontend (served by Express)
│   ├── index.html, services.html, doctors.html,
│   │   login.html, register.html, book.html, dashboard.html
│   ├── admin/index.html       # Doctor panel (single-page, tabbed)
│   ├── css/style.css          # Design system
│   ├── js/                    # i18n.js, api.js, layout.js, page scripts
│   └── locales/{en,bn}.json   # UI text dictionaries
└── data/dental.db             # Created automatically on first run
```

## Getting started

```bash
npm install
npm start
```

Then open **http://localhost:3000**

If you're upgrading from an older copy of this project, delete
`data/dental.db` first — this version adds new tables/columns.

The database seeds itself automatically on first run with:

- **Doctor (admin) login:** `doctor@dentalcare.test` / `doctor123`
- **Patient login:** `patient@dentalcare.test` / `patient123`

Copy `.env.example` to `.env` if you want to change the port or set a real
`JWT_SECRET` before deploying anywhere public.

## What's inside

### Patient side
- Browse all 12 services with plain-language explanations of what each one
  treats, price shown in its own clearly separated box
- **Choose from multiple doctors** and see each one's profile, photo,
  qualifications, and reviews
- Book an appointment: pick a doctor → pick a service → pick a free
  date/time slot → confirm (price is intentionally not shown during
  booking — the clinic/doctor manages pricing separately)
- Dashboard: upcoming/past appointments, cancel a pending/confirmed visit,
  view medical history (diagnoses/prescriptions the doctor has logged),
  profile

### Doctor (admin) side
- Appointments queue with status filters, confirm / mark completed /
  cancel / **delete** / **send a reminder** (email + SMS) for any visit,
  with a manual **Refresh** button and automatic refresh whenever you open
  the tab
- Patient list → open a patient to see their visit history and add a new
  diagnosis/prescription record
- Manage the service catalogue (add / edit / remove, bilingual fields,
  set your own price for each service)
- **Add other doctors** to the clinic (name, email, password, bio,
  specialty, experience) — the whole app supports any number of doctors,
  each only ever seeing their own appointments/patients
- **Upload a profile photo**, and manage a **"Our Work" photo gallery**
  (upload image + bilingual caption/detail) shown on the homepage
- Moderate reviews before they go live on the site
- Edit their own public profile (bio, specialty, experience, chamber hours)

### Bilingual UI
Every page has an **EN / বাং** switch in the top navigation. English is the
default on first visit; the choice is remembered after that.

### Appointment reminders (email + SMS)
When a doctor confirms an appointment, the app automatically sends a
reminder, and a doctor can resend one any time from the Appointments tab.
Out of the box (no configuration) it **simulates** the send and logs it to
the server console + a `notifications` table, so the whole flow works for
a demo without needing real credentials. To send real email, set these in
`.env`:

```
SMTP_HOST=smtp.yourprovider.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-username
SMTP_PASS=your-password
SMTP_FROM=no-reply@yourclinic.com
```

Real SMS needs a paid provider (e.g. Twilio) — the integration point is
clearly marked with a `TODO` in `src/services/notify.js`.

### Session note (important for testing)
The browser stores your login in `localStorage`, which is shared across
tabs of the same browser. If you log in as the doctor in one tab and then
log in as a patient in another tab of the *same* browser, the doctor tab's
session is replaced. The app now detects this automatically and forces a
clean re-login instead of showing stale/wrong data — but for testing both
roles at once, it's still easiest to use two different browsers (or one
normal + one incognito window).

## Notes on production-hardening

This is a strong working prototype, not a hardened production deployment.
Before going live with real patient data, you'd want to add at least:

- HTTPS + moving the JWT out of `localStorage` into an httpOnly cookie
- Server-side input validation library (e.g. `zod`) instead of manual checks
- Rate limiting on `/api/auth/*`
- File upload support for X-rays if that's needed
- A proper migration tool if the schema will keep evolving
- Automated tests around the booking/slot-clash logic

## Extending it

- Add more doctors: insert additional rows with `role = 'doctor'` in
  `users` + a matching `doctor_profiles` row — the doctor list and booking
  flow already support more than one.
- Add SMS/email reminders: hook into the appointment `status` transitions
  in `src/routes/appointments.routes.js`.
- Swap SQLite for Postgres later: only `src/db/database.js` needs to change
  since all queries go through `better-sqlite3`'s prepared statements.
