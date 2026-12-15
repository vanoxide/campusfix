// record-evidence.js - runs all tests and saves their results in the evidence folder
// Run with:  npm run evidence

const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
for (const folder of ['ui', 'http', 'quality', 'security', 'diagnosis']) {
  fs.mkdirSync(path.join(root, 'evidence', folder), { recursive: true });
}

for (const name of ['api-test', 'ui-test']) {
  const result = spawnSync(process.execPath, ['--test', '--test-reporter=spec', `tests/${name}.js`], {
    cwd: root, encoding: 'utf8', env: { ...process.env, SAVE_EVIDENCE: '1' },
  });
  const header = `${name} - ${new Date().toISOString()} - Node ${process.version}\n\n`;
  fs.writeFileSync(path.join(root, 'evidence', 'quality', name + '-results.txt'), header + result.stdout);
  console.log(result.stdout);
  if (result.status !== 0) process.exitCode = 1;
}
