// _headers: the policy lets the pages' one inline script run, by its hash. Run: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

const ROOT = path.join(__dirname, '..');
const csp = /Content-Security-Policy: (.+)/.exec(fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').replace(/! Content-Security-Policy/g, ''))[1];

test('every inline script of the pages is allowed by the policy, and nothing else inline', () => {
  assert.doesNotMatch(/script-src [^;]*/.exec(csp)[0], /unsafe/);
  let found = 0;
  for (const f of ['legal/build.mjs', 'support/build.mjs', 'home/build.mjs', 'index.html', '404.html']) {
    for (const [, code] of fs.readFileSync(path.join(ROOT, f), 'utf8').matchAll(/<script>([^<]*)<\/script>/g)) {
      found++;
      assert.ok(csp.includes(`'sha256-${createHash('sha256').update(code).digest('base64')}'`), `${f}: add the new hash to _headers`);
    }
  }
  assert.ok(found >= 2);
});
