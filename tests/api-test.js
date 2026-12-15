// api-test.js - tests the API and the stored data for J1, J2, J3 and security.
// Run with:  npm test     (it starts its own server, "npm start" is not needed)

const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const { BASE, DB_FILE, ADMIN_PASSWORD, startServer, stopServer, deleteTestData } = require('./test-server');

const validRequest = {
  title: 'Projector cable missing',
  building: 'B',
  room: 'B305',
  category: 'IT/AV',
  description: 'The HDMI cable for the projector is missing.',
  reporter_name: 'Test Student',
  email: 'test.student@msa.edu.eg',
};

let cookie = '';          // session cookie of the logged-in admin
let log = 'CampusFix - HTTP requests, responses and stored rows, recorded by tests/api-test.js\n';

// ---------- Helpers ----------
// Sends one request. "body" may be an object, or plain text to send broken JSON.
async function call(method, url, body, useCookie = false) {
  const options = { method, headers: {} };
  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = typeof body === 'string' ? body : JSON.stringify(body);
  }
  if (useCookie) options.headers.Cookie = cookie;

  const res = await fetch(BASE + url, options);
  const text = await res.text();

  let shown = options.body ? options.body.slice(0, 400) : '';
  if (url === '/api/login') shown = '(username and password hidden)';
  log += `\n> ${method} ${url}${useCookie ? '   [admin session]' : ''}\n`;
  if (shown) log += `  body: ${shown}\n`;
  log += `< ${res.status} ${res.statusText}   ${res.headers.get('content-type') || ''}\n`;
  if (text) log += `  ${text.slice(0, 700)}\n`;

  return { status: res.status, headers: res.headers, text, data: text ? JSON.parse(text) : null };
}

// Reads the database file directly, so we check what is really stored
function readDatabase(sql, ...params) {
  const db = new Database(DB_FILE, { readonly: true });
  const rows = db.prepare(sql).all(...params);
  db.close();
  return rows;
}
const storedRow = (id) => readDatabase('SELECT * FROM requests WHERE id = ?', id)[0];
const countRows = () => readDatabase('SELECT COUNT(*) AS n FROM requests')[0].n;

function logRow(label, id) {
  log += `  DATABASE ${label}: ${JSON.stringify(storedRow(id))}\n`;
}

// Same as test(), but also writes the test name in the log
function testAndLog(name, fn) {
  test(name, async () => {
    log += `\n\n===== ${name} =====\n`;
    await fn();
  });
}

before(async () => { await startServer(); });

after(async () => {
  await stopServer();
  deleteTestData();
  if (process.env.SAVE_EVIDENCE) {
    fs.writeFileSync(path.join(__dirname, '..', 'evidence', 'http', 'requests-and-responses.txt'), log);
  }
});

// ---------- J1: Browse ----------
testAndLog('J1.1 list returns 200 and all sample requests', async () => {
  const res = await call('GET', '/api/requests');
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.length, 5);
});

testAndLog('J1.2 filter by status and building returns exactly #4 and #1', async () => {
  const res = await call('GET', '/api/requests?status=open&building=B');
  assert.strictEqual(res.status, 200);
  assert.deepStrictEqual(res.data.map((r) => r.id), [4, 1]);
});

testAndLog('J1.3 search "projector" returns exactly #1', async () => {
  const res = await call('GET', '/api/requests?search=projector');
  assert.deepStrictEqual(res.data.map((r) => r.id), [1]);
});

testAndLog('J1.4 search without a match returns an empty list', async () => {
  const res = await call('GET', '/api/requests?search=elevator');
  assert.strictEqual(res.status, 200);
  assert.deepStrictEqual(res.data, []);
});

testAndLog('J1.5 one request: 200 if it exists, 404 if not', async () => {
  assert.strictEqual((await call('GET', '/api/requests/1')).data.title, 'Projector not turning on');
  assert.strictEqual((await call('GET', '/api/requests/99999')).status, 404);
});

// ---------- J2: Create ----------
testAndLog('J2.1 valid request returns 201 and the row is stored', async () => {
  const res = await call('POST', '/api/requests', validRequest);
  assert.strictEqual(res.status, 201);
  logRow('after create', res.data.id);
  const row = storedRow(res.data.id);
  assert.strictEqual(row.title, validRequest.title);
  assert.strictEqual(row.email, validRequest.email);
  assert.strictEqual(row.status, 'open');
});

testAndLog('J2.2 each invalid field returns 400 with its own error, and nothing is stored', async () => {
  const rowsBefore = countRows();
  const wrongValues = {
    title: '',
    building: 'Z',
    room: '   ',
    category: 'Food',
    description: 'short',
    reporter_name: '',
    email: 'someone@example.com',
  };
  for (const field in wrongValues) {
    const res = await call('POST', '/api/requests', { ...validRequest, [field]: wrongValues[field] });
    assert.strictEqual(res.status, 400, field);
    assert.deepStrictEqual(Object.keys(res.data.errors), [field]);
  }
  assert.strictEqual(countRows(), rowsBefore);
});

testAndLog('J2.3 title length limits: 4 no, 5 yes, 100 yes, 101 no', async () => {
  for (const [length, expected] of [[4, 400], [5, 201], [100, 201], [101, 400]]) {
    const res = await call('POST', '/api/requests', { ...validRequest, title: 'x'.repeat(length) });
    assert.strictEqual(res.status, expected, `title with ${length} characters`);
  }
});

testAndLog('J2.4 REGRESSION: a number as title returns 400, not a server error (500)', async () => {
  const res = await call('POST', '/api/requests', { ...validRequest, title: 12345 });
  assert.strictEqual(res.status, 400);
  assert.ok(res.data.errors.title);
});

testAndLog('J2.5 data is still there after the server process is stopped and started again', async () => {
  const created = (await call('POST', '/api/requests', { ...validRequest, title: 'Restart test' })).data;
  await stopServer();
  await assert.rejects(fetch(BASE + '/api/requests'));      // proves the server is really off
  log += '\n  Server stopped: the connection is refused\n';
  await startServer();
  log += '  Server started again as a new process\n';
  const res = await call('GET', '/api/requests/' + created.id);
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.title, 'Restart test');
});

// ---------- J3: Update and delete ----------
testAndLog('J3.1 without login, update and delete return 401 and change nothing', async () => {
  const rowBefore = storedRow(1);
  assert.strictEqual((await call('PATCH', '/api/requests/1', { status: 'resolved', admin_note: 'x' })).status, 401);
  assert.strictEqual((await call('DELETE', '/api/requests/1')).status, 401);
  assert.deepStrictEqual(storedRow(1), rowBefore);
});

testAndLog('J3.2 login: wrong password 401, correct password 200 with a safe cookie', async () => {
  assert.strictEqual((await call('POST', '/api/login', { username: 'admin', password: 'wrong' })).status, 401);
  const res = await call('POST', '/api/login', { username: 'admin', password: ADMIN_PASSWORD });
  assert.strictEqual(res.status, 200);
  const setCookie = res.headers.get('set-cookie');
  assert.match(setCookie, /HttpOnly/);
  assert.match(setCookie, /SameSite=Strict/);
  cookie = setCookie.split(';')[0];
});

testAndLog('J3.3 admin update returns 200 and the stored row changes', async () => {
  logRow('before update', 1);
  const res = await call('PATCH', '/api/requests/1', { status: 'in-progress', admin_note: 'Bulb ordered' }, true);
  assert.strictEqual(res.status, 200);
  logRow('after update', 1);
  const row = storedRow(1);
  assert.strictEqual(row.status, 'in-progress');
  assert.strictEqual(row.admin_note, 'Bulb ordered');
  assert.ok(row.updated_at > row.created_at);
});

testAndLog('J3.4 invalid update values return 400, unknown request 404', async () => {
  assert.strictEqual((await call('PATCH', '/api/requests/1', { status: 'done' }, true)).status, 400);
  const longNote = { status: 'in-progress', admin_note: 'x'.repeat(301) };
  assert.strictEqual((await call('PATCH', '/api/requests/1', longNote, true)).status, 400);
  assert.strictEqual((await call('PATCH', '/api/requests/99999', { status: 'open' }, true)).status, 404);
});

testAndLog('J3.5 BUSINESS RULE: resolving needs a note', async () => {
  const res = await call('PATCH', '/api/requests/4', { status: 'resolved', admin_note: '' }, true);
  assert.strictEqual(res.status, 400);
  assert.ok(res.data.errors.admin_note);
  assert.strictEqual(storedRow(4).status, 'open');
});

testAndLog('J3.6 BUSINESS RULE: the status only moves forward', async () => {
  // Every possible change: [from, to, expected status code]
  const changes = [
    ['open', 'open', 200], ['open', 'in-progress', 200], ['open', 'resolved', 200],
    ['in-progress', 'open', 409], ['in-progress', 'in-progress', 200], ['in-progress', 'resolved', 200],
    ['resolved', 'open', 409], ['resolved', 'in-progress', 409], ['resolved', 'resolved', 200],
  ];
  for (const [from, to, expected] of changes) {
    const { id } = (await call('POST', '/api/requests', validRequest)).data;
    if (from !== 'open') await call('PATCH', '/api/requests/' + id, { status: from, admin_note: 'setup' }, true);
    const res = await call('PATCH', '/api/requests/' + id, { status: to, admin_note: 'test' }, true);
    assert.strictEqual(res.status, expected, `${from} -> ${to}`);
    assert.strictEqual(storedRow(id).status, expected === 200 ? to : from);
  }
});

testAndLog('J3.7 admin delete returns 204 and the row is gone', async () => {
  assert.strictEqual((await call('DELETE', '/api/requests/5', undefined, true)).status, 204);
  assert.strictEqual(storedRow(5), undefined);
  assert.strictEqual((await call('DELETE', '/api/requests/5', undefined, true)).status, 404);
});

// ---------- Security ----------
testAndLog('S1 SQL injection text is treated as normal search text', async () => {
  const attack = encodeURIComponent("' OR 1=1 --");
  assert.deepStrictEqual((await call('GET', '/api/requests?search=' + attack)).data, []);
  assert.deepStrictEqual((await call('GET', '/api/requests?building=' + attack)).data, []);
});

testAndLog('S2 reporter email is hidden from the public and visible to the admin', async () => {
  const publicList = await call('GET', '/api/requests');
  assert.ok(publicList.data.every((r) => !('email' in r)));
  assert.ok(!('email' in (await call('GET', '/api/requests/1')).data));
  assert.ok('email' in (await call('GET', '/api/requests/1', undefined, true)).data);
});

testAndLog('S3 the password is stored only as a bcrypt hash', async () => {
  const admin = readDatabase('SELECT * FROM admins')[0];
  assert.match(admin.password_hash, /^\$2[aby]\$10\$/);
  assert.ok(!JSON.stringify(admin).includes(ADMIN_PASSWORD));
});

testAndLog('S4 errors are short JSON and do not show internal details', async () => {
  const broken = await call('POST', '/api/requests', '{"title":');
  assert.strictEqual(broken.status, 400);
  const big = await call('POST', '/api/requests', { ...validRequest, description: 'x'.repeat(20000) });
  assert.strictEqual(big.status, 413);
  const unknown = await call('GET', '/api/unknown');
  assert.strictEqual(unknown.status, 404);
  for (const res of [broken, big, unknown]) {
    assert.deepStrictEqual(Object.keys(res.data), ['error']);
    assert.doesNotMatch(res.text, /node_modules|\.js/);
  }
});

testAndLog('S5 security headers are sent', async () => {
  const { headers } = await call('GET', '/api/me');
  log += `  Content-Security-Policy: ${headers.get('content-security-policy')}\n`;
  log += `  X-Content-Type-Options: ${headers.get('x-content-type-options')}\n`;
  assert.match(headers.get('content-security-policy'), /default-src 'self'/);
  assert.strictEqual(headers.get('x-content-type-options'), 'nosniff');
  assert.strictEqual(headers.get('x-powered-by'), null);
});

testAndLog('S6 after logout the old cookie does not work any more', async () => {
  await call('POST', '/api/logout', undefined, true);
  const res = await call('PATCH', '/api/requests/1', { status: 'resolved', admin_note: 'x' }, true);
  assert.strictEqual(res.status, 401);
});

testAndLog('S7 login is blocked after 5 wrong passwords', async () => {
  for (let i = 0; i < 5; i++) {
    assert.strictEqual((await call('POST', '/api/login', { username: 'admin', password: 'guess' + i })).status, 401);
  }
  const res = await call('POST', '/api/login', { username: 'admin', password: ADMIN_PASSWORD });
  assert.strictEqual(res.status, 429);           // even the correct password must wait
});
