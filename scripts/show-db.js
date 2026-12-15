// show-db.js - prints what is stored in the database (for testing evidence)
// Run with:  npm run db

const db = require('../db');

console.log('\n=== requests table ===');
console.table(db.prepare(
  'SELECT id, title, building, room, category, status, admin_note, created_at, updated_at FROM requests'
).all());

console.log('\n=== admins table (only the hash is stored, never the password) ===');
console.table(db.prepare(
  `SELECT id, username, substr(password_hash, 1, 7) || '...' AS password_hash FROM admins`
).all());
