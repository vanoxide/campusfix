// test-server.js - starts a separate copy of the app for the tests.
// It uses its own port and a temporary database, so the real data is never touched.

const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const PORT = 3100 + (process.pid % 500);        // a different port for each test run
const BASE = `http://localhost:${PORT}`;
const ADMIN_PASSWORD = 'password-only-for-tests';
const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'campusfix-'));
const DB_FILE = path.join(folder, 'test.db');

let child = null;

// Starts the server and waits until it prints that it is running
function startServer() {
  return new Promise((resolve, reject) => {
    child = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], {
      env: { ...process.env, PORT, DB_FILE, ADMIN_PASSWORD, SESSION_SECRET: 'secret-only-for-tests' },
    });
    child.stdout.on('data', (text) => {
      if (text.toString().includes('is running')) resolve(child.pid);
    });
    child.stderr.on('data', (text) => reject(new Error(text.toString())));
  });
}

// Stops the server and waits until the process has really ended
function stopServer() {
  return new Promise((resolve) => {
    child.on('exit', resolve);
    child.kill();
  });
}

function deleteTestData() {
  fs.rmSync(folder, { recursive: true, force: true });
}

module.exports = { BASE, DB_FILE, ADMIN_PASSWORD, startServer, stopServer, deleteTestData };
