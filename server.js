// server.js
// The Express server: serves the web pages (public folder) and the REST JSON API.

const path = require('path');
const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const { PORT, SESSION_SECRET } = require('./config');
const db = require('./db');
const { cleanText, validateNewRequest, validateUpdate, canChangeStatus } = require('./validation');

const app = express();

// ---------- Middleware (runs before the routes) ----------
app.disable('x-powered-by');             // do not tell visitors which framework we use

app.use((req, res, next) => {            // security headers on every response
  res.set('Content-Security-Policy', "default-src 'self'; frame-ancestors 'none'");
  res.set('X-Content-Type-Options', 'nosniff');
  next();
});

app.use(express.static(path.join(__dirname, 'public')));   // HTML, CSS and JS files
app.use(express.json({ limit: '10kb' }));                  // read JSON bodies into req.body

app.use(session({                        // remembers who is logged in (cookie)
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,                      // JavaScript cannot read the cookie
    sameSite: 'strict',                  // other websites cannot use the cookie
    maxAge: 2 * 60 * 60 * 1000,          // logged out after 2 hours
  },
}));

// Only lets the request continue if an admin is logged in
function requireAdmin(req, res, next) {
  if (!req.session.admin) {
    return res.status(401).json({ error: 'You must be logged in as facilities staff.' });
  }
  next();
}

// ---------- Helpers ----------
function findRequest(id) {
  return db.prepare('SELECT * FROM requests WHERE id = ?').get(id);
}

// The reporter's email is private: only a logged-in admin receives it.
function hideEmail(row, req) {
  if (req.session.admin) return row;
  const { email, ...publicFields } = row;
  return publicFields;
}

// ---------- J1: Browse / search / filter ----------
// GET /api/requests?search=projector&building=B&category=IT/AV&status=open
app.get('/api/requests', (req, res) => {
  let sql = 'SELECT * FROM requests WHERE 1=1';
  const params = [];

  const search = cleanText(req.query.search);
  if (search) {
    sql += ' AND (title LIKE ? OR description LIKE ? OR room LIKE ?)';
    const word = '%' + search + '%';
    params.push(word, word, word);
  }
  for (const column of ['building', 'category', 'status']) {
    const value = cleanText(req.query[column]);
    if (value) {
      sql += ` AND ${column} = ?`;       // column comes from our own list, never from the user
      params.push(value);
    }
  }

  sql += ' ORDER BY id DESC';
  const rows = db.prepare(sql).all(...params);   // "?" placeholders protect against SQL injection
  res.json(rows.map((row) => hideEmail(row, req)));
});

// GET /api/requests/5  -> one request
app.get('/api/requests/:id', (req, res) => {
  const row = findRequest(req.params.id);
  if (!row) return res.status(404).json({ error: 'Request not found.' });
  res.json(hideEmail(row, req));
});

// ---------- J2: Create a request ----------
app.post('/api/requests', (req, res) => {
  const { data, errors } = validateNewRequest(req.body);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ errors });          // nothing is saved
  }

  const now = new Date().toISOString();
  const result = db.prepare(`
    INSERT INTO requests
      (title, building, room, category, description, reporter_name, email, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?, ?)
  `).run(data.title, data.building, data.room, data.category, data.description,
         data.reporter_name, data.email, now, now);

  res.status(201).json(hideEmail(findRequest(result.lastInsertRowid), req));
});

// ---------- J3: Admin updates status + note ----------
app.patch('/api/requests/:id', requireAdmin, (req, res) => {
  const row = findRequest(req.params.id);
  if (!row) return res.status(404).json({ error: 'Request not found.' });

  const { data, errors } = validateUpdate(req.body);
  if (Object.keys(errors).length > 0) return res.status(400).json({ errors });

  // Business rule: the status cannot go backwards
  if (!canChangeStatus(row.status, data.status)) {
    return res.status(409).json({ error: `A request cannot go back from ${row.status} to ${data.status}.` });
  }

  db.prepare('UPDATE requests SET status = ?, admin_note = ?, updated_at = ? WHERE id = ?')
    .run(data.status, data.admin_note || null, new Date().toISOString(), row.id);
  res.json(findRequest(row.id));
});

// Admin deletes a request (for example a duplicate or a fake report)
app.delete('/api/requests/:id', requireAdmin, (req, res) => {
  const result = db.prepare('DELETE FROM requests WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Request not found.' });
  res.status(204).end();                              // 204 = done, nothing to send back
});

// ---------- Admin login / logout ----------
// After 5 wrong passwords, login is blocked for 1 minute (stops password guessing)
const MAX_FAILED_LOGINS = 5;
const BLOCK_TIME = 60 * 1000;
let failedLogins = 0;
let blockedUntil = 0;

app.post('/api/login', (req, res) => {
  if (Date.now() < blockedUntil) {
    return res.status(429).json({ error: 'Too many wrong attempts. Try again in one minute.' });
  }

  const username = cleanText(req.body.username);
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const admin = db.prepare('SELECT * FROM admins WHERE username = ?').get(username);

  // compare the typed password with the stored hash
  if (!admin || !bcrypt.compareSync(password, admin.password_hash)) {
    failedLogins++;
    if (failedLogins >= MAX_FAILED_LOGINS) {
      blockedUntil = Date.now() + BLOCK_TIME;
      failedLogins = 0;
    }
    return res.status(401).json({ error: 'Wrong username or password.' });
  }

  failedLogins = 0;
  req.session.regenerate((err) => {                   // new session id after login
    if (err) return res.status(500).json({ error: 'Could not log in.' });
    req.session.admin = admin.username;
    res.json({ username: admin.username });
  });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy(() => res.json({ message: 'Logged out' }));
});

// Tells the front-end if an admin is logged in
app.get('/api/me', (req, res) => {
  res.json({ admin: req.session.admin || null });
});

// ---------- Controlled errors (always JSON, never the internal details) ----------
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'This API address does not exist.' });
});

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'The request body is not valid JSON.' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'The request body is too large.' });
  }
  console.error(err);                                 // details only in the server terminal
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

// ---------- Start ----------
const server = app.listen(PORT, () => {
  console.log(`CampusFix is running at http://localhost:${PORT}  (process ${process.pid})`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Another copy of CampusFix may still be running - close it first.`);
  } else {
    console.error(err);
  }
  process.exit(1);
});
