// config.js
// Settings that must NOT be in the source code (password, session secret).
// They are kept in a file called .env, which git ignores.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ENV_FILE = path.join(__dirname, '.env');

// First run on this computer: create .env with random values
if (!fs.existsSync(ENV_FILE) && !process.env.ADMIN_PASSWORD) {
  const password = crypto.randomBytes(6).toString('hex');
  const secret = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(ENV_FILE, `ADMIN_PASSWORD=${password}\nSESSION_SECRET=${secret}\n`);
  console.log('Created .env  ->  admin login is  admin / ' + password);
}

// Copy the values from .env into process.env
if (fs.existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);

if (!process.env.ADMIN_PASSWORD || !process.env.SESSION_SECRET) {
  throw new Error('ADMIN_PASSWORD and SESSION_SECRET must be set in .env (see .env.example)');
}

module.exports = {
  PORT: Number(process.env.PORT) || 3000,
  DB_FILE: process.env.DB_FILE || path.join(__dirname, 'campusfix.db'),
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
  SESSION_SECRET: process.env.SESSION_SECRET,
};
