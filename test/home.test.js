// The home page in four languages (home/build.mjs). Run: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const strings = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'home', 'strings.json'), 'utf8'));
const mod = import('../home/build.mjs');
const LANGS = ['de', 'fr', 'it'];

test('every language page is built; table and page match', async () => {
  const { translate } = await mod;
  for (const l of LANGS) assert.ok(translate(src, l, strings).includes(`<html lang="${l}"`));
});

test('a missing or stale text stops the build', async () => {
  const { translate } = await mod;
  assert.throws(() => translate(src.replace('Works offline in the hall', 'New text'), 'de', strings), /no de text/);
  assert.throws(() => translate(src, 'de', { ...strings, 'Not on the page': { de: 'x', fr: 'x', it: 'x' } }), /unused/);
});

test('each page: own canonical, hreflang set, one current switcher link, no entry mark', async () => {
  const { translate } = await mod;
  const all = { en: src, ...Object.fromEntries(LANGS.map((l) => [l, translate(src, l, strings)])) };
  const hrefs = { de: '/de/', en: '/', fr: '/fr/', it: '/it/' };
  for (const [l, html] of Object.entries(all)) {
    assert.match(html, new RegExp(`<link rel="canonical" href="https://openvolley.app${hrefs[l]}">`));
    for (const [a, h] of Object.entries(hrefs)) assert.ok(html.includes(`<link rel="alternate" hreflang="${a}" href="https://openvolley.app${h}">`));
    assert.ok(html.includes('hreflang="x-default" href="https://openvolley.app/"'));
    assert.equal((html.match(/aria-current="page"/g) || []).length, 1);
    assert.ok(html.includes(`lang="${l}" hreflang="${l}" aria-current="page"`));
    assert.equal(/data-lang-entry/.test(html), l === 'en'); // only / sends readers on
  }
});

test('links stay in the page language; assets are absolute; no ß, no VolleyManager', async () => {
  const { translate } = await mod;
  for (const l of LANGS) {
    const html = translate(src, l, strings);
    assert.ok(!html.includes('/en/'), `${l}: link to an English page`);
    assert.ok(html.includes(`href="/${l}/support"`));
    assert.ok(!/(href|src)="(?![a-z]+:|\/|#)/.test(html), `${l}: relative address`);
    assert.ok(!/volleymanager/i.test(html));
    if (l === 'de') assert.ok(!html.includes('ß'));
  }
});
