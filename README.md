# CampusFix – Campus Maintenance Request Portal

CSE362c / CSE5531 – Fall 2026 web project.

CampusFix lets students and staff report broken things in university rooms (projectors, ACs, lights, lab PCs…),
browse all reports and their status, and lets facilities staff (admin) update a request until it is resolved.

---

## Technologies

| Part | Technology |
|------|------------|
| Front-end | HTML5, CSS3 (Flexbox, Grid, media queries), plain JavaScript (`fetch`) |
| Server / API | Node.js + Express (REST JSON API) |
| Database | SQLite file (`campusfix.db`) using `better-sqlite3` |
| Login | `express-session` (cookie session) + `bcryptjs` (password hashing) |

---

## Setup and running instructions

**Requirement:** [Node.js](https://nodejs.org) version 18 or newer (tested on Node 24).

### Quick start (Windows)
Double-click **`start.cmd`**. It installs the packages the first time, starts the server and opens
http://localhost:3000 in the browser. Close the window to stop the server.

### Manual start (any system)
1. Open a terminal in the project folder.
2. Install the packages (only needed once):
   ```
   npm install
   ```
3. Start the server:
   ```
   npm start
   ```
4. Open **http://localhost:3000** in a browser.

The first time the server starts it creates `campusfix.db` with 5 sample requests and one admin account:

| Username | Password |
|----------|----------|
| `admin`  | `admin123` |

To stop the server press `Ctrl + C` in the terminal.

### Other commands

| Command | What it does |
|---------|--------------|
| `npm test` | Runs the automatic API tests (the server must be running in another terminal) |
| `npm run db` | Prints the contents of the database tables |
| `npm run reset-db` | Deletes the database so it is recreated with sample data (stop the server first) |

---

## Project structure

```
server.js            Express server + all API routes + validation
db.js                Opens SQLite, creates tables, adds sample data and the admin
public/              Everything the browser loads
  index.html         J1 – list, search and filter requests
  new.html           J2 – "Report a Problem" form
  request.html       Request details + admin update panel (J3)
  login.html         Admin login
  css/style.css      All styling (responsive)
  js/common.js       Shared helpers (status labels, escapeHtml, nav login/logout)
  js/list.js         Loads and filters the list
  js/new.js          Sends the form, shows errors
  js/request.js      Shows one request, sends admin updates
  js/login.js        Sends the login form
scripts/             show-db.js and reset-db.js helpers
tests/api-test.js    Automatic tests for J1, J2, J3
tests/test-results.txt  Output of the last test run
TESTING.md           Test cases and evidence
```

---

## API

| Method | URL | Who | Description |
|--------|-----|-----|-------------|
| GET | `/api/requests?search=&building=&category=&status=` | anyone | List requests (all filters optional) |
| GET | `/api/requests/:id` | anyone | One request (404 if not found) |
| POST | `/api/requests` | anyone | Create a request (201, or 400 with `errors`) |
| PATCH | `/api/requests/:id` | admin only | Change `status` and `admin_note` (200, 400, 401, 404) |
| POST | `/api/login` | – | Admin login (200 or 401) |
| POST | `/api/logout` | – | Logout |
| GET | `/api/me` | – | Who is logged in |

### Server-side validation for new requests
- Title: 5–100 characters
- Building: one of A, B, C, D
- Room: required
- Category: one of Electrical, IT/AV, Furniture, Plumbing, Other
- Description: at least 10 characters
- Name: required
- Email: must end with `@msa.edu.eg`

If any rule fails the server answers **400 Bad Request** and **nothing is saved**.

### Access rule (J3)
Only a logged-in admin can call `PATCH /api/requests/:id`. Without a session the server answers **401 Unauthorized**.
Passwords are stored only as bcrypt hashes.
