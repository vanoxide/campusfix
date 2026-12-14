// api-test.js - automatic tests for the three user journeys (J1, J2, J3)
// 1) Start the server in one terminal:   npm start
// 2) Run the tests in another terminal:  npm test

const BASE = 'http://localhost:3000';
let passed = 0;
let failed = 0;

function check(name, condition, details) {
  if (condition) {
    passed++;
    console.log('PASS  ' + name);
  } else {
    failed++;
    console.log('FAIL  ' + name + '  ->  ' + JSON.stringify(details));
  }
}

const validRequest = {
  title: 'Projector cable missing',
  building: 'B',
  room: 'B305',
  category: 'IT/AV',
  description: 'The HDMI cable for the projector is missing.',
  reporter_name: 'Test Student',
  email: 'test.student@msa.edu.eg',
};

async function run() {
  console.log('\n--- J1: Browse / search / filter ---');

  let res = await fetch(BASE + '/api/requests');
  let body = await res.json();
  check('GET /api/requests returns 200 and a list', res.status === 200 && Array.isArray(body), res.status);

  res = await fetch(BASE + '/api/requests?status=open&building=B');
  body = await res.json();
  check('GET /api/requests?status=open&building=B returns only open requests in building B',
    res.status === 200 && body.every((r) => r.status === 'open' && r.building === 'B'), body);

  res = await fetch(BASE + '/api/requests?search=projector');
  body = await res.json();
  check('Search "projector" only returns matching requests',
    body.length > 0 && body.every((r) => (r.title + r.description + r.room).toLowerCase().includes('projector')), body);

  res = await fetch(BASE + '/api/requests?search=zzzznothing');
  body = await res.json();
  check('Search with no matches returns an empty list', body.length === 0, body);

  res = await fetch(BASE + '/api/requests/1');
  check('GET /api/requests/1 returns 200', res.status === 200, res.status);

  res = await fetch(BASE + '/api/requests/99999');
  check('GET /api/requests/99999 returns 404', res.status === 404, res.status);

  console.log('\n--- J2: Create a request ---');

  res = await fetch(BASE + '/api/requests', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(validRequest),
  });
  const created = await res.json();
  check('POST valid request returns 201 Created', res.status === 201, created);
  check('New request is saved with status "open"', created.status === 'open', created);

  res = await fetch(BASE + '/api/requests', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...validRequest, email: 'someone@gmail.com' }),
  });
  body = await res.json();
  check('POST with non-university email returns 400 with an email error', res.status === 400 && body.errors.email, body);

  res = await fetch(BASE + '/api/requests', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...validRequest, title: '' }),
  });
  body = await res.json();
  check('POST with missing title returns 400 with a title error', res.status === 400 && body.errors.title, body);

  res = await fetch(BASE + '/api/requests', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...validRequest, category: 'Food' }),
  });
  body = await res.json();
  check('POST with invalid category returns 400 with a category error', res.status === 400 && body.errors.category, body);

  res = await fetch(BASE + '/api/requests', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...validRequest, description: 'short' }),
  });
  body = await res.json();
  check('POST with short description returns 400', res.status === 400 && body.errors.description, body);

  res = await fetch(BASE + '/api/requests/' + created.id);
  check('Created request can be read back with GET /api/requests/:id', res.status === 200, res.status);

  console.log('\n--- J3: Admin updates a request ---');

  res = await fetch(BASE + '/api/requests/' + created.id, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'resolved', admin_note: 'hacked' }),
  });
  check('PATCH without logging in returns 401', res.status === 401, res.status);

  res = await fetch(BASE + '/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'wrongpassword' }),
  });
  check('Login with wrong password returns 401', res.status === 401, res.status);

  res = await fetch(BASE + '/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'admin123' }),
  });
  check('Login with correct password returns 200', res.status === 200, res.status);
  const cookie = res.headers.get('set-cookie').split(';')[0];   // keep the session cookie

  res = await fetch(BASE + '/api/requests/' + created.id, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify({ status: 'in-progress', admin_note: 'Cable ordered' }),
  });
  body = await res.json();
  check('PATCH as admin returns 200 and new status "in-progress"',
    res.status === 200 && body.status === 'in-progress' && body.admin_note === 'Cable ordered', body);

  res = await fetch(BASE + '/api/requests/' + created.id, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify({ status: 'done' }),
  });
  check('PATCH with invalid status returns 400', res.status === 400, res.status);

  res = await fetch(BASE + '/api/requests/' + created.id);
  body = await res.json();
  check('GET after update shows the stored new status and note',
    body.status === 'in-progress' && body.admin_note === 'Cable ordered', body);

  console.log(`\nResult: ${passed} passed, ${failed} failed`);
  console.log(`(Request #${created.id} was created by this test - restart the server and open it to prove it was saved.)`);
}

run().catch((err) => {
  console.error('Could not run the tests. Is the server running (npm start)?');
  console.error(err.message);
});
