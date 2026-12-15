# CampusFix – Campus Maintenance Request Portal

CSE362c / CSE5531 – Fall 2026 web project.

## Scope

Faults in classrooms and labs are usually reported verbally or by email, so reports get lost and nobody knows
whether the problem was fixed. CampusFix is one website where students and staff report a problem and follow its
status, and where facilities staff (the admin) update it until it is resolved.

**Included:** list with search and filters, report form, details page, admin login, status updates with a note,
deleting a request, SQLite database, responsive pages.

**Not included:** user registration, email/SMS notifications, image uploads, technician scheduling,
reports/charts, online hosting (the app runs locally).

## The three user journeys

| Journey | Who | What happens |
|---------|-----|--------------|
| **J1 Browse** | anyone | Search and filter the requests, open one to see its details |
| **J2 Submit** | anyone | Fill in the form; the server checks it and saves a new request with status Open |
| **J3 Update** | admin only | Log in, change the status, write a note, or delete the request |

**Business rules**
1. A request only moves forward: Open → In Progress → Resolved (or Open → Resolved).
2. A request can only be resolved with a note explaining what was done.

---

## Setup and running

**Prerequisites:** [Node.js](https://nodejs.org) 20.12 or newer (tested on Node 24, Windows 11).

### Quick start (Windows)
Double-click **`start.cmd`**. It installs the packages the first time, starts the server and opens the browser.

### Manual start (any system)
```
npm install
npm start
```
Then open **http://localhost:3000**. Press `Ctrl + C` to stop the server.

### Admin login
Username: `admin`. The password is **not** in this repository. The first start creates a file called `.env` with a
random password and shows it in the terminal:
```
Created .env  ->  admin login is  admin / xxxxxxxxxxxx
```
To choose your own password, change `ADMIN_PASSWORD` in `.env` and restart the server.

### Database
The first start also creates `campusfix.db` with the tables and 5 made-up sample requests (see `db.js`).

| Command | What it does |
|---------|--------------|
| `npm run db` | Shows what is stored in the database |
| `npm run reset-db` | Deletes the database, so the next start creates the sample data again (stop the server first) |
| `npm test` | API, data, business-rule and security tests |
| `npm run test:ui` | Browser and accessibility tests (needs Microsoft Edge and a full `npm install`) |
| `npm run evidence` | Runs all tests and saves the results in `evidence/` |

The tests start their own server with a temporary database, so they never change your data.

---

## Technologies

| Part | Technology |
|------|------------|
| Front-end | HTML5, CSS3 (Flexbox, Grid, media queries), plain JavaScript (ES modules, `fetch`) |
| Server / API | Node.js + Express (REST JSON API) |
| Database | SQLite file using `better-sqlite3` |
| Login | `express-session` (cookie session) + `bcryptjs` (password hashing) |
| Tests | Node's test runner, `playwright-core` (browser), `axe-core` (accessibility) |

## Project structure

```
server.js             Express server: middleware, API routes, controlled errors
validation.js         Rules for new requests and updates + business rule
db.js                 Opens SQLite, creates the tables, sample data and admin
config.js             Port, password and secret (from .env)
public/               Everything the browser loads
  index.html          J1 - list, search and filter
  new.html            J2 - "Report a Problem" form
  request.html        Details + admin panel (J3)
  login.html          Admin login
  css/style.css       Styling (responsive)
  js/api.js           The only file that calls the server
  js/common.js        Shared helpers
  js/list.js  new.js  request.js  login.js     One file per page
scripts/              Show database, reset database, record evidence
tests/                api-test.js, ui-test.js
evidence/             Results: ui, http, quality, security, diagnosis
TESTING.md            What was tested and where the evidence is
DEMO_SCRIPT.md        Steps for the demo
```

## API

| Method | URL | Who | Answers |
|--------|-----|-----|---------|
| GET | `/api/requests?search=&building=&category=&status=` | anyone | 200 |
| GET | `/api/requests/:id` | anyone | 200, 404 |
| POST | `/api/requests` | anyone | 201, 400 |
| PATCH | `/api/requests/:id` | admin | 200, 400, 401, 404, 409 (status going backwards) |
| DELETE | `/api/requests/:id` | admin | 204, 401, 404 |
| POST | `/api/login` | anyone | 200, 401, 429 (too many wrong passwords) |
| POST | `/api/logout` | anyone | 200 |
| GET | `/api/me` | anyone | 200 |

### Server-side validation of a new request
- Title 5–100 characters, description 10–1000, room 1–20, name 1–100
- Building: A, B, C or D
- Category: Electrical, IT/AV, Furniture, Plumbing or Other
- Email must end with `@msa.edu.eg`

If a rule fails, the server answers **400** with one message per field and nothing is saved.
