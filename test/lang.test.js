// Unit tests of lang.js (the shared language choice). Run: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const { detect, redirectTarget, stored } = require('../lang.js');

function fakeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
  };
}

// An entry page: <html lang> + data-lang-entry, and its hreflang alternates.
function fakeDoc({ lang = 'en', mode = 'always', alternates = {} } = {}) {
  const links = Object.entries(alternates).map(([hreflang, href]) => ({
    getAttribute: (n) => (n === 'hreflang' ? hreflang : href),
  }));
  return {
    documentElement: { lang, getAttribute: (n) => (n === 'data-lang-entry' ? mode : null) },
    querySelectorAll: () => links,
  };
}

const ALT = {
  de: 'https://openvolley.app/de/support',
  en: 'https://openvolley.app/en/support',
  fr: 'https://openvolley.app/fr/support',
  it: 'https://openvolley.app/it/support',
};

test('detect: first matching base language in navigator.languages order', () => {
  assert.equal(detect(['de-CH', 'en']), 'de');
  assert.equal(detect(['fr']), 'fr');
  assert.equal(detect(['it-IT', 'de']), 'it');
  assert.equal(detect(['pt-BR', 'de-DE']), 'de');
  assert.equal(detect(['pt-BR']), 'en');
  assert.equal(detect([]), 'en');
  assert.equal(detect(undefined), 'en');
  assert.equal(detect(['fr-CH', 'de-CH']), 'fr');
});

test('first visit: a German browser goes to the German alternate of an entry page', () => {
  const storage = fakeStorage();
  const doc = fakeDoc({ lang: 'en', mode: 'always', alternates: ALT });
  const loc = new URL('https://openvolley.app/');
  const target = redirectTarget({ doc, loc, storage, languages: ['de-CH', 'en'] });
  assert.equal(target, '/de/support');
  assert.equal(stored(storage), 'de', 'the first visit choice is remembered');
});

test('no redirect when the page is already the detected language', () => {
  const doc = fakeDoc({ lang: 'de', mode: 'always', alternates: ALT });
  const target = redirectTarget({ doc, loc: new URL('https://openvolley.app/'), storage: fakeStorage(), languages: ['de'] });
  assert.equal(target, '');
});

test('no redirect without an alternate in that language (no loop, no 404)', () => {
  const doc = fakeDoc({ lang: 'en', mode: 'always', alternates: {} });
  const target = redirectTarget({ doc, loc: new URL('https://openvolley.app/'), storage: fakeStorage(), languages: ['fr'] });
  assert.equal(target, '');
});

test('saved choice wins over the browser language', () => {
  const storage = fakeStorage({ 'ov-lang': 'it' });
  const doc = fakeDoc({ lang: 'en', mode: 'always', alternates: ALT });
  const target = redirectTarget({ doc, loc: new URL('https://openvolley.app/'), storage, languages: ['de-CH'] });
  assert.equal(target, '/it/support');
});

test('the old support key is still read', () => {
  const storage = fakeStorage({ 'ov-support-lang': 'fr' });
  const doc = fakeDoc({ lang: 'en', mode: 'always', alternates: ALT });
  const target = redirectTarget({ doc, loc: new URL('https://openvolley.app/'), storage, languages: ['de'] });
  assert.equal(target, '/fr/support');
});

test('?lang=xx wins over the saved choice and is remembered', () => {
  const storage = fakeStorage({ 'ov-lang': 'de' });
  const doc = fakeDoc({ lang: 'en', mode: 'always', alternates: ALT });
  const target = redirectTarget({ doc, loc: new URL('https://openvolley.app/?lang=fr'), storage, languages: ['de'] });
  assert.equal(target, '/fr/support');
  assert.equal(stored(storage), 'fr');
});

test('?lang with an unknown code is ignored', () => {
  const storage = fakeStorage();
  const doc = fakeDoc({ lang: 'en', mode: 'always', alternates: ALT });
  const target = redirectTarget({ doc, loc: new URL('https://openvolley.app/?lang=xx'), storage, languages: ['en'] });
  assert.equal(target, '');
  assert.equal(stored(storage), 'en');
});

test('/support (the entry, a copy of the German page): a plain visit is sent on too, a #hash is kept, a German reader stays', () => {
  const doc = fakeDoc({ lang: 'de', mode: 'always', alternates: ALT });
  assert.equal(redirectTarget({ doc, loc: new URL('https://openvolley.app/support'), storage: fakeStorage(), languages: ['fr'] }), '/fr/support');
  assert.equal(
    redirectTarget({ doc, loc: new URL('https://openvolley.app/support#scoring'), storage: fakeStorage(), languages: ['it-CH', 'de'] }),
    '/it/support#scoring',
  );
  assert.equal(redirectTarget({ doc, loc: new URL('https://openvolley.app/support#scoring'), storage: fakeStorage(), languages: ['de-CH'] }), '');
});

test('pages without data-lang-entry never redirect (explicit URLs are kept)', () => {
  const doc = fakeDoc({ lang: 'en', mode: null, alternates: ALT });
  assert.equal(redirectTarget({ doc, loc: new URL('https://openvolley.app/en/support?lang=de'), storage: fakeStorage(), languages: ['de'] }), '');
});

test('storage that throws behaves as no storage', () => {
  const broken = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); } };
  const doc = fakeDoc({ lang: 'en', mode: 'always', alternates: ALT });
  const target = redirectTarget({ doc, loc: new URL('https://openvolley.app/'), storage: { getItem: broken.getItem, setItem: broken.setItem }, languages: ['it'] });
  assert.equal(target, '/it/support');
});
