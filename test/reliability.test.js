// "Can you rely on OpenVolley?" (support/reliability.mjs, support/build.mjs, info/info.json). Run: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const os = require('node:os');

const ROOT = path.join(__dirname, '..');
const mod = import('../support/reliability.mjs');
const LANGS = ['de', 'en', 'fr', 'it'];
const CARDS = ['offline', 'goal', 'status', 'load', 'data', 'trouble', 'who'];

test('every label and card has all four languages', async () => {
  const { RELIABILITY } = await mod;
  for (const l of LANGS) {
    for (const k of ['nav', 'title', 'description', 'eyebrow', 'lead']) assert.ok(RELIABILITY[l][k]?.trim(), `${l}.${k}`);
    assert.deepEqual(RELIABILITY[l].cards.map((c) => c.id), CARDS, `${l}: card order`);
    for (const c of RELIABILITY[l].cards) {
      assert.ok(c.title?.trim() && c.text?.trim(), `${l}.${c.id}: title and text`);
      for (const list of c.lists || []) {
        assert.ok(list.lead.trim(), `${l}.${c.id}: list lead`);
        assert.ok(list.items.length > 0 && list.items.every((i) => i.trim()), `${l}.${c.id}: list items`);
      }
      for (const a of c.actions || []) assert.ok(a.label?.trim() && a.href && a.icon, `${l}.${c.id}: action`);
    }
  }
  // the same facts in four languages: the same number of cards, lists and items
  const shape = (l) => JSON.stringify(RELIABILITY[l].cards.map((c) => [(c.lists || []).map((x) => x.items.length), !!c.more, !!c.note, (c.actions || []).length]));
  for (const l of LANGS) assert.equal(shape(l), shape('en'), `${l}: same structure as en`);
});

test('the page title is the question in each language', async () => {
  const { RELIABILITY } = await mod;
  assert.equal(RELIABILITY.en.title, 'Can you rely on OpenVolley?');
  assert.equal(RELIABILITY.de.title, 'Kann man sich auf OpenVolley verlassen?');
});

test('the routes: /reliability, and one per language', async () => {
  const { RELIABILITY_ROUTES, RELIABILITY_ENTRY } = await mod;
  assert.equal(RELIABILITY_ENTRY, '/reliability');
  assert.deepEqual(RELIABILITY_ROUTES, { de: '/de/reliability', en: '/en/reliability', fr: '/fr/reliability', it: '/it/reliability' });
});

test('the page and its links are built in four languages', async () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'ov-rel-'));
  execFileSync(process.execPath, [path.join(ROOT, 'support', 'build.mjs'), out], { stdio: 'pipe', timeout: 120000 });
  const page = (p) => fs.readFileSync(path.join(out, p), 'utf8');
  for (const l of LANGS) {
    const html = page(path.join(l, 'reliability.html'));
    assert.ok(html.includes(`<html lang="${l}"`), l);
    assert.ok(html.includes(`href="https://openvolley.app/${l}/reliability"`), `${l}: canonical`);
    for (const other of LANGS) assert.ok(html.includes(`href="/${other}/reliability"`), `${l}: switcher ${other}`);
    assert.ok(html.includes('https://status.openvolley.app'), `${l}: status`);
    assert.ok(html.includes('https://github.com/Lucanepa/openvolley'), `${l}: source`);
    assert.ok(!/\{(terms|privacy|imprint|reliability|support|start)\}/.test(html), `${l}: no unfilled link placeholder`);
    assert.ok(!/undefined|NaN/.test(html), `${l}: no undefined`);
    assert.ok(!/volleymanager|svrz|amazon|aws\b/i.test(html), `${l}: no club, VolleyManager or AWS`);
    if (l === 'de') assert.ok(!html.includes('ß'), 'de: no ß');
    // footer: News, then Reliability, before the legal pages
    assert.match(html, new RegExp(`class="legal-links"[^>]*><a href="/${l}/info">[^<]+</a> · <a href="/${l}/reliability">`), `${l}: footer`);
    // the notice board links the page
    assert.ok(page(path.join(l, 'info.html')).includes(`href="/${l}/reliability"`), `${l}: info card`);
  }
  assert.ok(fs.existsSync(path.join(out, 'reliability.html')), '/reliability entry');
  assert.ok(page('reliability.html').includes('<html lang="de" data-lang-entry="always"'), 'entry is the German copy');
  fs.rmSync(out, { recursive: true, force: true });
});
