# CampusFix – Demo script (about 5 minutes)

**Before the demo:** run `npm run reset-db` and `npm start` in a terminal, and open DevTools → Network.
The admin password is in the `.env` file.

| # | Do this | Say / show |
|---|---------|------------|
| 1 | Open http://localhost:3000 | One list with all requests. No login needed. |
| 2 | **J1:** choose Building B and Open | Network: `GET /api/requests?...` → 200. Two cards are left. |
| 3 | Search for "elevator" | "No requests found." |
| 4 | Make the window narrow | Three columns become one. |
| 5 | **J2:** Report a Problem → submit with title "AC" and a Gmail address | Network: 400. The messages come from the server. Nothing was saved. |
| 6 | Correct the form and submit | Network: 201 and the request number. |
| 7 | Stop the server (`Ctrl + C`), refresh the page, then start it again | The page cannot load while the server is off. Afterwards the request is still there, and the terminal shows a new process number. |
| 8 | **J3:** open the new request | A visitor has no update panel and does not see the email. |
| 9 | Log in as admin, open it again, choose Resolved without a note | 400: resolving needs a note (business rule). |
| 10 | Write a note and save | Network: `PATCH` → 200. Badge, note and date change. |
| 11 | Look at the status list | Only Resolved is left: a request cannot go back. |
| 12 | Run `npm run db` | The stored row has the new status and note. |
| 13 | Run `npm test` | 24 tests pass. |
