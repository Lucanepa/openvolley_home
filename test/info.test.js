// The notice board (info/info.json, support/info.mjs, support/build.mjs). Run: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const os = require('node:os');

const ROOT = path.join(__dirname, '..');
const info = JSON.parse(fs.readFileSync(path.join(ROOT, 'info', 'info.json'), 'utf8'));
const mod = import('../support/info.mjs');
const LANGS = ['de', 'en', 'fr', 'it'];

test('every link and post has all four languages', () => {
  const check = (e, where) => {
    for (const key of ['title', 'text', 'kicker', 'note']) {
      if (e[key] === undefined) continue;
      for (const l of LANGS) assert.ok(typeof e[key][l] === 'string' && e[key][l].trim(), `${where}: ${key}.${l}`);
    }
    for (const a of e.actions || []) for (const l of LANGS) assert.ok(a.label[l], `${where}: action label ${l}`);
    if (e.items) for (const l of LANGS) assert.ok(e.items[l]?.length, `${where}: items ${l}`);
  };
  for (const e of info.links) check(e, `link ${e.id}`);
  for (const p of info.posts) check(p, `post ${p.id}`);
});

test('every post has a date, a known kind and a time zone on dated entries', async () => {
  const { INFO } = await mod;
  for (const p of info.posts) {
    assert.match(p.date, /^\d{4}-\d{2}-\d{2}$/, p.id);
    assert.ok(INFO.en.kinds[p.kind], `${p.id}: kind`);
  }
  for (const e of [...info.links, ...info.posts]) {
    for (const k of ['at', 'until']) if (e[k]) assert.match(e[k], /(Z|[+-]\d{2}:\d{2})$/, `${e.id}: ${k} needs a zone`);
  }
});

test('the labels of the page exist in four languages', async () => {
  const { INFO } = await mod;
  for (const l of LANGS) for (const k of ['nav', 'title', 'description', 'eyebrow', 'lead', 'linksTitle', 'newsTitle']) assert.ok(INFO[l][k], `${l}.${k}`);
});

test('a past entry is left out, a future one stays', async () => {
  const { visibleEntries, newestFirst } = await mod;
  const list = [
    { id: 'past', until: '2026-12-01T10:00:00+01:00' },
    { id: 'future', until: '2099-01-01T00:00:00+01:00' },
    { id: 'none' },
  ];
  const now = Date.parse('2026-12-22T12:00:00+01:00');
  assert.deepEqual(visibleEntries(list, now).map((e) => e.id), ['future', 'none']);
  assert.deepEqual(newestFirst([{ date: '2026-12-20' }, { date: '2026-12-22' }]).map((p) => p.date), ['2026-12-22', '2026-12-20']);
});

test('the course is dated in Swiss time, written out per language', async () => {
  const { whenText } = await mod;
  assert.match(whenText('2027-01-21T18:00:00+01:00', 'en'), /Thursday,? 21 January 2027, 18:00/);
  assert.match(whenText('2027-01-21T18:00:00+01:00', 'de'), /Donnerstag, 21\. Januar 2027, 18:00/);
});

test('the notice board is built in four languages, with its entry', async () => {
  // what the page shows today: a dated entry drops out by itself, this test must not fail then
  const { visibleEntries } = await mod;
  const shown = visibleEntries(info.links, Date.now());
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'ov-info-'));
  execFileSync(process.execPath, [path.join(ROOT, 'support', 'build.mjs'), out], { stdio: 'pipe', timeout: 120000 });
  for (const l of LANGS) {
    const html = fs.readFileSync(path.join(out, l, 'info.html'), 'utf8');
    assert.ok(html.includes(`<html lang="${l}"`), l);
    assert.ok(html.includes(`href="https://openvolley.app/${l}/info"`), `${l}: canonical`);
    for (const e of shown) {
      if (e.until) assert.ok(html.includes(`data-until="${e.until}"`), `${l}: ${e.id} until for the browser`);
      for (const a of e.actions || []) if (/^https:/.test(a.href)) assert.ok(html.includes(a.href), `${l}: ${a.href}`);
    }
    assert.ok(!/volleymanager/i.test(html), `${l}: no VolleyManager`);
    if (l === 'de') assert.ok(!html.includes('ß'), 'de: no ß');
  }
  assert.ok(fs.existsSync(path.join(out, 'info.html')), '/info entry');
  // the header of the other pages links the notice board
  assert.ok(fs.readFileSync(path.join(out, 'de', 'support.html'), 'utf8').includes('href="/de/info"'));
  assert.match(fs.readFileSync(path.join(out, 'de', 'support.html'), 'utf8'), /class="legal-links"[^>]*><a href="\/de\/info">Aktuelles/);
  fs.rmSync(out, { recursive: true, force: true });
});
