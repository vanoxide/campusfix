// reset-db.js - deletes the database file so the app starts again with sample data
// Run with:  npm run reset-db   (stop the server first)

const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'campusfix.db');
if (fs.existsSync(file)) {
  fs.unlinkSync(file);
  console.log('Database deleted. It will be recreated with sample data on the next "npm start".');
} else {
  console.log('No database file found - nothing to reset.');
}
