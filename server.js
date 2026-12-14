// server.js
// The Express server: serves the web pages (public folder) and the REST JSON API.

const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const db = require('./db');

const app = express();
const PORT = 3000;

// Allowed values (the server only accepts these)
const BUILDINGS = ['A', 'B', 'C', 'D'];
const CATEGORIES = ['Electrical', 'IT/AV', 'Furniture', 'Plumbing', 'Other'];
const STATUSES = ['open', 'in-progress', 'resolved'];

// ---------- Middleware ----------
app.use(express.json());                 // read JSON request bodies into req.body
app.use(express.static('public'));       // serve HTML, CSS and JS files
app.use(session({                        // remembers who is logged in (cookie)
  secret: 'campusfix-secret-key',
  resave: false,
  saveUninitialized: false,
}));

// Only lets the request continue if an admin is logged in
function requireAdmin(req, res, next) {
  if (!req.session.admin) {
    return res.status(401).json({ error: 'You must be logged in as facilities staff.' });
  }
  next();
}

// Checks the "Report a Problem" form. Returns an object of errors (empty = valid).
function validateRequest(body) {
  const errors = {};
  const title = (body.title || '').trim();
  const room = (body.room || '').trim();
  const description = (body.description || '').trim();
  const name = (body.reporter_name || '').trim();
  const email = (body.email || '').trim().toLowerCase();

  if (title.length < 5 || title.length > 100) errors.title = 'Title must be 5 to 100 characters.';
  if (!BUILDINGS.includes(body.building)) errors.building = 'Please choose a valid building.';
  if (room === '') errors.room = 'Room number is required.';
  if (!CATEGORIES.includes(body.category)) errors.category = 'Please choose a valid category.';
  if (description.length < 10) errors.description = 'Description must be at least 10 characters.';
  if (name === '') errors.reporter_name = 'Your name is required.';
  if (!email.endsWith('@msa.edu.eg') || email.length <= '@msa.edu.eg'.length) {
    errors.email = 'Email must be a university email ending with @msa.edu.eg.';
  }
  return errors;
}

// ---------- J1: Browse / search / filter ----------
// GET /api/requests?search=projector&building=B&category=IT/AV&status=open
app.get('/api/requests', (req, res) => {
  let sql = 'SELECT * FROM requests WHERE 1=1';
  const params = [];

  if (req.query.search) {
    sql += ' AND (title LIKE ? OR description LIKE ? OR room LIKE ?)';
    const word = '%' + req.query.search + '%';
    params.push(word, word, word);
  }
  if (req.query.building) { sql += ' AND building = ?'; params.push(req.query.building); }
  if (req.query.category) { sql += ' AND category = ?'; params.push(req.query.category); }
  if (req.query.status)   { sql += ' AND status = ?';   params.push(req.query.status); }

  sql += ' ORDER BY id DESC';
  const rows = db.prepare(sql).all(...params);   // "?" placeholders protect against SQL injection
  res.json(rows);
});

// GET /api/requests/5  -> one request
app.get('/api/requests/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM requests WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Request not found.' });
  res.json(row);
});

// ---------- J2: Create a request ----------
app.post('/api/requests', (req, res) => {
  const errors = validateRequest(req.body);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ errors });          // nothing is saved
  }

  const now = new Date().toISOString();
  const b = req.body;
  const result = db.prepare(`
    INSERT INTO requests
      (title, building, room, category, description, reporter_name, email, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?, ?)
  `).run(b.title.trim(), b.building, b.room.trim(), b.category, b.description.trim(),
         b.reporter_name.trim(), b.email.trim().toLowerCase(), now, now);

  const created = db.prepare('SELECT * FROM requests WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(created);
});

// ---------- J3: Admin updates status + note ----------
app.patch('/api/requests/:id', requireAdmin, (req, res) => {
  const row = db.prepare('SELECT * FROM requests WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Request not found.' });

  const status = req.body.status;
  const note = (req.body.admin_note || '').trim();

  if (!STATUSES.includes(status)) {
    return res.status(400).json({ errors: { status: 'Status must be open, in-progress or resolved.' } });
  }
  if (note.length > 300) {
    return res.status(400).json({ errors: { admin_note: 'Note must be at most 300 characters.' } });
  }

  const now = new Date().toISOString();
  db.prepare('UPDATE requests SET status = ?, admin_note = ?, updated_at = ? WHERE id = ?')
    .run(status, note || null, now, req.params.id);

  const updated = db.prepare('SELECT * FROM requests WHERE id = ?').get(req.params.id);
  res.json(updated);
});

// ---------- Admin login / logout ----------
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const admin = db.prepare('SELECT * FROM admins WHERE username = ?').get(username || '');

  // compare the typed password with the stored hash
  if (!admin || !bcrypt.compareSync(password || '', admin.password_hash)) {
    return res.status(401).json({ error: 'Wrong username or password.' });
  }
  req.session.admin = admin.username;
  res.json({ username: admin.username });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy(() => res.json({ message: 'Logged out' }));
});

// Tells the front-end if an admin is logged in
app.get('/api/me', (req, res) => {
  res.json({ admin: req.session.admin || null });
});

app.listen(PORT, () => {
  console.log(`CampusFix is running at http://localhost:${PORT}`);
});
