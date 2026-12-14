// db.js
// Opens the SQLite database file, creates the tables if they do not exist,
// and adds one admin account + a few sample requests the first time.

const path = require('path');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');

// The database is a single file next to this script.
// Because it is a file, the data is still there after the server restarts.
const db = new Database(path.join(__dirname, 'campusfix.db'));

// 1) Create the tables
db.exec(`
  CREATE TABLE IF NOT EXISTS requests (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    title         TEXT NOT NULL,
    building      TEXT NOT NULL,
    room          TEXT NOT NULL,
    category      TEXT NOT NULL,
    description   TEXT NOT NULL,
    reporter_name TEXT NOT NULL,
    email         TEXT NOT NULL,
    status        TEXT NOT NULL DEFAULT 'open',
    admin_note    TEXT,
    created_at    TEXT NOT NULL,
    updated_at    TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admins (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    username      TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL
  );
`);

// 2) Create the default admin account (only if there is no admin yet)
const adminCount = db.prepare('SELECT COUNT(*) AS n FROM admins').get().n;
if (adminCount === 0) {
  // We never store the plain password, only its bcrypt hash.
  const hash = bcrypt.hashSync('admin123', 10);
  db.prepare('INSERT INTO admins (username, password_hash) VALUES (?, ?)').run('admin', hash);
  console.log('Created default admin -> username: admin  password: admin123');
}

// 3) Add sample requests (only if the table is empty)
const requestCount = db.prepare('SELECT COUNT(*) AS n FROM requests').get().n;
if (requestCount === 0) {
  const insert = db.prepare(`
    INSERT INTO requests
      (title, building, room, category, description, reporter_name, email, status, admin_note, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const now = new Date().toISOString();
  insert.run('Projector not turning on', 'B', 'B204', 'IT/AV', 'The projector in B204 does not power on at all.', 'Youssef Adel', 'youssef.adel@msa.edu.eg', 'open', null, now, now);
  insert.run('Air conditioner leaking water', 'A', 'A110', 'Plumbing', 'Water is dripping from the AC unit onto the desks.', 'Karim Nabil', 'karim.nabil@msa.edu.eg', 'in-progress', 'Technician checking the drain pipe.', now, now);
  insert.run('Broken chair in lab', 'C', 'C301', 'Furniture', 'One of the chairs in lab C301 has a broken leg.', 'Sara Ali', 'sara.ali@msa.edu.eg', 'resolved', 'Chair replaced.', now, now);
  insert.run('Lights flickering', 'B', 'B101', 'Electrical', 'Ceiling lights in B101 keep flickering during lectures.', 'Omar Hassan', 'omar.hassan@msa.edu.eg', 'open', null, now, now);
  insert.run('Lab PC has no internet', 'D', 'D015', 'IT/AV', 'PC number 12 in lab D015 cannot connect to the network.', 'Nour Ahmed', 'nour.ahmed@msa.edu.eg', 'open', null, now, now);
  console.log('Added sample requests');
}

module.exports = db;
