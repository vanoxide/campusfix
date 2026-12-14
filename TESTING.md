# CampusFix – Testing Evidence

Two kinds of testing were done:
1. **Automatic API tests** – `tests/api-test.js` (run with `npm test` while the server is running).
   The output of the last run is saved in `tests/test-results.txt` → **19 passed, 0 failed**.
2. **Manual tests in the browser** – screenshots, raw HTTP responses and database snapshots in the `evidence/` folder.

---

## J1 – Browse / search / filter

| # | Test | Expected | Result |
|---|------|----------|--------|
| 1.1 | `GET /api/requests` | 200 + list of requests | PASS |
| 1.2 | `GET /api/requests?status=open&building=B` | 200, only open requests in building B | PASS |
| 1.3 | `GET /api/requests?search=projector` | only requests containing "projector" | PASS |
| 1.4 | Search for a word that does not exist | empty list, page shows "No requests found." | PASS |
| 1.5 | `GET /api/requests/1` | 200 + the request | PASS |
| 1.6 | `GET /api/requests/99999` | 404 | PASS |
| 1.7 | Open the list on desktop and mobile width | 3 columns on desktop, 1 column on mobile | PASS (screenshots) |

## J2 – Create a request

| # | Test | Expected | Result |
|---|------|----------|--------|
| 2.1 | POST valid request | 201 Created, status "open" | PASS |
| 2.2 | POST with email `someone@gmail.com` | 400, `errors.email` | PASS |
| 2.3 | POST with empty title | 400, `errors.title` | PASS |
| 2.4 | POST with category "Food" | 400, `errors.category` | PASS |
| 2.5 | POST with description "short" | 400, `errors.description` | PASS |
| 2.6 | Submit empty form in the browser | error message under every field | PASS (screenshot) |
| 2.7 | Restart the server, open the new request | request is still there (saved in SQLite) | PASS |

## J3 – Admin updates a request

| # | Test | Expected | Result |
|---|------|----------|--------|
| 3.1 | PATCH without logging in | 401 Unauthorized | PASS |
| 3.2 | Login with wrong password | 401 | PASS |
| 3.3 | Login with `admin` / `admin123` | 200 + session cookie | PASS |
| 3.4 | PATCH as admin: status `in-progress`, note "Cable ordered" | 200 + updated record | PASS |
| 3.5 | PATCH with status "done" | 400 | PASS |
| 3.6 | GET the request after the update | new status + note are stored | PASS |
| 3.7 | In the browser: log in, open request #6, set Resolved + "AC gas refilled and filter cleaned" | badge changes to Resolved, note and "Last updated" shown | PASS (screenshot) |

---

## Evidence files (`evidence/` folder)

### Raw HTTP requests and responses
`evidence/api-requests-and-responses.txt` shows every request with its full response (status line, headers, JSON):

| Request | Status |
|---------|--------|
| `GET /api/requests?status=open&building=B` | 200 OK |
| `GET /api/requests?search=projector` | 200 OK |
| `GET /api/requests/1` | 200 OK |
| `GET /api/requests/999` | 404 Not Found |
| `POST /api/requests` (valid) | 201 Created |
| `POST /api/requests` (empty title, bad category, short description, gmail) | 400 Bad Request |
| `PATCH /api/requests/1` without login | 401 Unauthorized |
| `POST /api/login` wrong password | 401 Unauthorized |
| `POST /api/login` correct password | 200 OK + session cookie |
| `PATCH /api/requests/1` as admin | 200 OK |
| `PATCH /api/requests/1` invalid status | 400 Bad Request |
| `GET /api/requests/1` after update | 200 OK, new status + note |

### Database before / after the J3 update
- `evidence/j3-db-before-update.txt`: request #6 is `open` with no note
- `evidence/j3-db-after-update.txt`: request #6 is `resolved` with note "AC gas refilled and filter cleaned" and a new `updated_at`
- Both files also show that the `admins` table stores only a bcrypt hash, never the password.

### Screenshots
| File | What it shows |
|------|---------------|
| `j1-01-list-desktop.jpg` | Request list on desktop (cards in a grid) |
| `j1-02-list-mobile.jpg` | Same list on a phone-width screen (one column) |
| `j1-03-filter-open-building-B.jpg` | Filter Building B + Open: only #4 and #1 |
| `j1-04-search-projector.jpg` | Search "projector" |
| `j1-05-no-results.jpg` | Search with no match: "No requests found." |
| `j1-06-details-mobile.jpg` | Details page on mobile, not logged in, so no update panel |
| `j2-01-form-errors.jpg` | Short title + gmail address: server errors shown next to the fields |
| `j2-02-success-message.jpg` | Fixed data: "Request #6 was submitted successfully." |
| `j2-03-new-request-in-list.jpg` | #6 appears at the top of the list as Open |
| `j2-04-after-server-restart.jpg` | Server stopped and started again: #6 is still there |
| `j3-01-login-wrong-password.jpg` | Wrong password rejected |
| `j3-02-admin-update-panel.jpg` | Logged in as admin: update panel, Resolved + note |
| `j3-03-after-update-details.jpg` | After saving: Resolved badge, staff note, "Request updated." |
| `j3-04-after-update-list.jpg` | List shows #6 as Resolved |
