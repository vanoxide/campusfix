# CampusFix – Testing

| Command | What it tests | Last result |
|---------|---------------|-------------|
| `npm test` | API, stored data, business rules, security | 24 passed, 0 failed |
| `npm run test:ui` | Pages in Microsoft Edge, keyboard, layout, accessibility | 12 passed, 0 failed |

Full output: `evidence/quality/api-test-results.txt` and `ui-test-results.txt`.
A correct status code alone does not prove the result, so the API tests also **read the database file directly**
to check what was really stored.

## Evidence folders

| Folder | Contents |
|--------|----------|
| `evidence/ui/` | Screenshots of J1, J2 and J3 |
| `evidence/http/` | Every request and response, and the database rows before/after |
| `evidence/quality/` | Test results, accessibility before/after, check that the tests can fail |
| `evidence/security/` | Threats, controls and the tests that verify them |
| `evidence/diagnosis/` | The two diagnosis cases below |

## J1 – Browse

| Test | Expected |
|------|----------|
| J1.1 List | 200, all 5 sample requests |
| J1.2 `?status=open&building=B` | exactly #4 and #1 |
| J1.3 `?search=projector` | exactly #1 |
| J1.4 Search without a match | empty list, page shows "No requests found." |
| J1.5 One request | 200, or 404 if it does not exist |
| UI: slow older answer | does not replace the newer answer |

## J2 – Submit

| Test | Expected |
|------|----------|
| J2.1 Valid request | 201, the row is stored with status `open` |
| J2.2 Each of the 7 fields wrong | 400 with an error for that field, number of rows unchanged |
| J2.3 Title with 4 / 5 / 100 / 101 characters | 400 / 201 / 201 / 400 |
| J2.4 Number instead of text | 400 (regression test for the defect below) |
| J2.5 Stop and start the server | connection refused while stopped, request still there afterwards |
| UI: wrong data | message next to each field, focus on the first wrong one |

## J3 – Update

| Test | Expected |
|------|----------|
| J3.1 Update/delete without login | 401, row unchanged |
| J3.2 Login | wrong password 401, correct 200 |
| J3.3 Update | 200, stored status, note and date changed |
| J3.4 Invalid values | 400; unknown request 404 |
| J3.5 **Business rule:** resolve without a note | 400, still open |
| J3.6 **Business rule:** all 9 status changes | forward 200, backward 409 and row unchanged |
| J3.7 Delete | 204, the row is gone |

## Accessibility and compatibility

- **Automatic scan (axe-core):** before: missing labels on 3 filters, low contrast on badges, wrong heading order.
  After: 0 violations on every page. See `accessibility-before.txt` and `accessibility-after.txt`.
- **Keyboard:** the report form can be completed without a mouse; visible focus; "Skip to content" link.
- **Widths:** 1280, 768, 375 and 320 px without sideways scrolling.
- **Browser:** tested in Microsoft Edge. **Not tested** in Firefox or Safari, or with a real screen reader.

## Security

See `evidence/security/README.md` for the threats, controls and tests S1–S7.

## Diagnosis cases

### 1. Defect found and fixed
- **Symptom:** sending a number as the title gave `500 Internal Server Error` and showed file paths.
- **Evidence:** `evidence/diagnosis/defect-before.txt` – `TypeError: (body.title || "").trim is not a function`.
- **Cause:** the code assumed every value is text. A number has no `trim()`.
- **Fix:** `cleanText()` in `validation.js` accepts only text, and an error handler in `server.js` hides internal details.
- **After:** `evidence/diagnosis/defect-after.txt` – 400 with a clear message. Test J2.4 stops it from coming back.

### 2. Evidence that was not enough
- **Symptom:** after "restarting" the server, the saved request still opened with 200, but the start command had failed.
- **Why this was not enough:** the 200 looked like proof that the data survives a restart. It could also mean that the
  old server never stopped. `EADDRINUSE` says that port 3000 is taken, not who is using it.
- **Further evidence needed:** the process number that owns the port, before and after.
- **Result:** it was the same process, so no restart had happened and the test proved nothing. After really stopping it
  (connection refused) and starting a new process, the data was still there.
- **Improvement:** the server prints its process number and a clear "port in use" message, and test J2.5 checks that the
  server is off before starting it again. See `evidence/diagnosis/restart-evidence.txt`.

## Open points

| Point | Next action |
|-------|-------------|
| Sessions are kept in memory, so a restart logs the admin out | Store sessions in SQLite |
| The login block counts all visitors together, so someone could lock the admin out for a minute | Count per address |
| A request resolved by mistake cannot be reopened | Add a "reopen" action with a reason |
| Firefox, Safari and screen readers not tested | Test them manually |
