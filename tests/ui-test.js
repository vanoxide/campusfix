// ui-test.js - tests the pages in a real browser (Microsoft Edge):
// the three journeys, keyboard use, narrow/wide layout and accessibility.
// Run with:  npm run test:ui

const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');
const { BASE, ADMIN_PASSWORD, startServer, stopServer, deleteTestData } = require('./test-server');

const SAVE = process.env.SAVE_EVIDENCE;
const EVIDENCE = path.join(__dirname, '..', 'evidence');
let browser, page;
let accessibilityLog = 'Accessibility scan AFTER the fixes (axe-core, Microsoft Edge)\n';

async function screenshot(name) {
  if (SAVE) await page.screenshot({ path: path.join(EVIDENCE, 'ui', name + '.png'), fullPage: true });
}

async function open(url) {
  await page.goto(BASE + '/' + url);
  await page.waitForLoadState('networkidle');
}

const cardTitles = () => page.locator('.card h2').allTextContents();

before(async () => {
  await startServer();
  browser = await chromium.launch({ channel: 'msedge' });
  // bypassCSP: our security policy would also block the accessibility scanner
  const context = await browser.newContext({ bypassCSP: true, viewport: { width: 1280, height: 800 } });
  page = await context.newPage();
  page.setDefaultTimeout(10000);
});

after(async () => {
  await browser.close();
  await stopServer();
  deleteTestData();
  if (SAVE) fs.writeFileSync(path.join(EVIDENCE, 'quality', 'accessibility-after.txt'), accessibilityLog);
});

test('J1 list, filter, search and "No requests found"', async () => {
  await open('index.html');
  assert.strictEqual((await cardTitles()).length, 5);
  await screenshot('j1-01-list-wide');

  await page.selectOption('#building', 'B');
  await page.selectOption('#status', 'open');
  await page.getByText('2 request(s) found.').waitFor();
  assert.deepStrictEqual(await cardTitles(), ['#4 Lights flickering', '#1 Projector not turning on']);
  await screenshot('j1-02-filter-open-building-b');

  await open('index.html');
  await page.fill('#search', 'elevator');
  await page.getByText('No requests found.').waitFor();
  assert.strictEqual((await cardTitles()).length, 0);
  await screenshot('j1-03-no-results');
});

test('J1 a slow older answer does not replace a newer one', async () => {
  await open('index.html');
  // Make only the answer for "projector" slow
  await page.route('**/api/requests?search=projector*', async (route) => {
    await new Promise((done) => setTimeout(done, 800));
    await route.continue();
  });
  await page.fill('#search', 'projector');
  await page.fill('#search', 'chair');
  await page.waitForTimeout(1500);
  assert.deepStrictEqual(await cardTitles(), ['#3 Broken chair in lab']);
  await page.unroute('**/api/requests?search=projector*');
});

test('Layout: 3 columns wide, 2 medium, 1 narrow, no sideways scrolling', async () => {
  for (const [width, columns] of [[1280, 3], [768, 2], [375, 1], [320, 1]]) {
    await page.setViewportSize({ width, height: 800 });
    for (const url of ['new.html', 'request.html?id=1', 'login.html', 'index.html']) {
      await open(url);
      const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      assert.ok(pageWidth <= width, `${url} at ${width}px is ${pageWidth}px wide`);
    }
    const found = await page.evaluate(() =>
      getComputedStyle(document.getElementById('request-list')).gridTemplateColumns.split(' ').length);
    assert.strictEqual(found, columns, `${width}px`);
    if (width === 375) await screenshot('j1-04-list-narrow');
  }
  await page.setViewportSize({ width: 1280, height: 800 });
});

test('J2 wrong data shows errors next to the fields and focuses the first one', async () => {
  await open('new.html');
  await page.fill('#title', 'AC');
  await page.fill('#email', 'student@example.com');
  await page.click('button[type=submit]');
  await page.getByText('Title must be 5 to 100 characters.').waitFor();
  assert.strictEqual(await page.getAttribute('#title', 'aria-invalid'), 'true');
  assert.strictEqual(await page.evaluate(() => document.activeElement.id), 'title');
  await screenshot('j2-01-form-errors');
});

test('J2 the form can be completed with the keyboard only', async () => {
  await open('new.html');
  await page.focus('#title');
  const answers = [
    'AC not cooling',
    'Building A',                 // in a select, typing the name chooses the option
    'A205',
    'Electrical',
    'The AC is very loud and does not cool the room.',
    'Test Student',
    'test.student@msa.edu.eg',
  ];
  for (const answer of answers) {
    await page.keyboard.type(answer);
    await page.keyboard.press('Tab');
  }
  await page.keyboard.press('Enter');      // the focus is now on the Submit button
  await page.getByText('Request #6 was submitted successfully.').waitFor();
  await screenshot('j2-02-success');

  await open('index.html');
  assert.strictEqual((await cardTitles())[0], '#6 AC not cooling');
  await screenshot('j2-03-new-request-in-list');
});

test('Skip link is the first thing a keyboard user reaches', async () => {
  await open('index.html');
  await page.keyboard.press('Tab');
  assert.strictEqual(await page.evaluate(() => document.activeElement.textContent), 'Skip to content');
});

test('Security: HTML typed into a title is shown as text and does not run', async () => {
  const title = '<img src=x onerror="window.hacked=1">';
  const res = await page.request.post(BASE + '/api/requests', {
    data: {
      title, building: 'A', room: 'A1', category: 'Other', description: 'Trying to inject HTML.',
      reporter_name: 'Test Attacker', email: 'test.attacker@msa.edu.eg',
    },
  });
  assert.strictEqual(res.status(), 201);
  await open('index.html');
  assert.strictEqual((await cardTitles())[0], '#7 ' + title);
  assert.strictEqual(await page.evaluate(() => window.hacked), undefined);
  if (SAVE) await page.screenshot({ path: path.join(EVIDENCE, 'security', 'html-injection-shown-as-text.png') });
});

test('J3 a visitor has no update panel and does not see the email', async () => {
  await open('request.html?id=6');
  assert.strictEqual(await page.isVisible('#admin-panel'), false);
  assert.doesNotMatch(await page.textContent('#details'), /@/);
  await screenshot('j3-01-visitor-view');
});

test('J3 admin logs in, resolves a request with a note, and the list shows it', async () => {
  await open('login.html');
  await page.fill('#username', 'admin');
  await page.fill('#password', 'wrong');
  await page.keyboard.press('Enter');
  await page.getByText('Wrong username or password.').waitFor();
  await screenshot('j3-02-wrong-password');

  await page.fill('#password', ADMIN_PASSWORD);
  await page.press('#password', 'Enter');
  await page.getByText('Logout (admin)').waitFor();

  await open('request.html?id=6');
  assert.match(await page.textContent('#details'), /test\.student@msa\.edu\.eg/);

  await page.selectOption('#status', 'resolved');          // no note yet: the server refuses
  await page.click('text=Save Changes');
  await page.getByText('Write a short note').waitFor();
  await screenshot('j3-03-resolve-without-note');

  await page.fill('#admin_note', 'AC gas refilled and filter cleaned');
  await page.click('text=Save Changes');
  await page.getByText('Request updated.').waitFor();
  assert.strictEqual(await page.textContent('.badge'), 'Resolved');
  // Business rule in the interface: only "Resolved" is left to choose
  assert.deepStrictEqual(await page.locator('#status option').allTextContents(), ['Resolved']);
  await screenshot('j3-04-after-update');

  await open('index.html');
  assert.strictEqual(await page.textContent('a[href="request.html?id=6"] .badge'), 'Resolved');
  await screenshot('j3-05-list-after-update');
});

test('Accessibility: no violations on any page', async () => {
  let total = 0;
  for (const url of ['index.html', 'new.html', 'login.html', 'request.html?id=2', 'request.html?id=6']) {
    await open(url);
    await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
    const { violations, passes } = await page.evaluate(() => window.axe.run());
    accessibilityLog += `\n${url} - ${violations.length} violation type(s), ${passes.length} checks passed\n`;
    for (const v of violations) accessibilityLog += `  [${v.impact}] ${v.id}: ${v.help}\n`;
    total += violations.length;
  }
  assert.strictEqual(total, 0, accessibilityLog);
});

test('J3 admin deletes a request and it leaves the list', async () => {
  page.once('dialog', (dialog) => dialog.accept());        // answer "OK" to the question
  await open('request.html?id=7');
  await page.click('#delete-button');
  await page.waitForURL('**/index.html');
  await page.getByText('6 request(s) found.').waitFor();
  assert.ok(!(await cardTitles()).some((title) => title.startsWith('#7')));
});

test('Server off: the page shows a clear message instead of breaking', async () => {
  await open('index.html');
  await page.route('**/api/**', (route) => route.abort());
  await page.fill('#search', 'x');
  await page.getByText('Could not reach the server. Please try again.').waitFor();
  await page.unroute('**/api/**');
});
