# Security evidence

| Threat | Control | Test that verifies it |
|--------|---------|-----------------------|
| A visitor changes or deletes requests | `requireAdmin` checks the session on the server | J3.1, S6 |
| Password guessing | Login blocked for 1 minute after 5 wrong passwords | S7 |
| Stolen database shows the password | Only a bcrypt hash is stored | S3 |
| Password or secret in the repository | Kept in `.env`, created per computer, ignored by git | `.gitignore`, `config.js` |
| SQL injection | `?` placeholders for every value | S1 |
| HTML/script injection (XSS) | `escapeHtml()` + Content-Security-Policy header | `html-injection-shown-as-text.png`, S5 |
| Stolen or misused session cookie | `HttpOnly`, `SameSite=Strict`, new session id after login | J3.2 |
| Personal data shown to everybody | The reporter's email is only sent to a logged-in admin | S2 |
| Errors show file paths and code | Short JSON errors, details only in the server terminal | S4, `../diagnosis/defect-before.txt` |
| Very large requests | JSON body limited to 10 KB | S4 |

The J and S tests are in `tests/api-test.js`. Results: `../quality/api-test-results.txt`.
Full requests and responses: `../http/requests-and-responses.txt`.
