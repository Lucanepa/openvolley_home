// The home page in German, French and Italian.
//
//   node home/build.mjs <outdir>     (build.sh passes dist)
//
// index.html is the English page and stays the source of the markup: it is
// served as / (the entry, data-lang-entry) and is the English page for
// crawlers and for readers without JavaScript. This script writes /de/,
// /fr/ and /it/ (dist/<lang>/index.html) from it by exchanging every
// visible English text for the one in home/strings.json. A text that is in
// index.html but not in the table (or the other way round) stops the build,
// so the four pages cannot drift apart. Product names, hosts and file names
// stay as they are (KEEP).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
export const LANGS = ['de', 'fr', 'it'];
export const SITE = 'https://openvolley.app';

// The support and legal pages of the same language (legal/build.mjs, support/build.mjs)
const LINKS = {
  de: { '/en/support': '/de/support', '/en/start': '/de/start', '/en/info': '/de/info', '/en/reliability': '/de/reliability', '/en/privacy': '/datenschutz', '/en/imprint': '/impressum', '/en/terms': '/nutzungsbedingungen', '/en/open-source': '/open-source' },
  fr: { '/en/support': '/fr/support', '/en/start': '/fr/start', '/en/info': '/fr/info', '/en/reliability': '/fr/reliability', '/en/privacy': '/fr/confidentialite', '/en/imprint': '/fr/mentions-legales', '/en/terms': '/fr/conditions', '/en/open-source': '/fr/open-source' },
  it: { '/en/support': '/it/support', '/en/start': '/it/start', '/en/info': '/it/info', '/en/reliability': '/it/reliability', '/en/privacy': '/it/privacy', '/en/imprint': '/it/note-legali', '/en/terms': '/it/condizioni', '/en/open-source': '/it/open-source' },
};

// Texts that are the same in every language (names, hosts, licences)
const KEEP = new Set([
  'OpenVolley', 'OpenVolley eScoresheet', 'OpenBeach eScoresheet', 'eScoresheet', 'ReadVolley', 'Livescore', 'Support',
  'Windows', 'macOS', 'Linux', 'Android', 'Debian, Ubuntu, Mint · APT', 'GPL-3.0', 'GitHub', 'Lucide', 'Inter', '(SIL OFL 1.1)',
  '·', '.', 'support@openvolley.app', 'DE', 'EN', 'FR', 'IT',
]);
const isHost = (s) => /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/[a-z]*)?$/.test(s);

const norm = (s) => s.replace(/\s+/g, ' ').trim();
// French: a no-break space before : ; ? ! » and after «
const frTypo = (s) => s.replace(/ ([:;?!»])/g, ' $1').replace(/« /g, '« ');

export function translate(html, lang, strings) {
  const used = new Set();
  const tr = (key) => {
    if (KEEP.has(key) || isHost(key)) return null;
    const e = strings[key];
    if (!e) throw new Error(`home: no ${lang} text for "${key}"`);
    used.add(key);
    const out = e[lang];
    if (!out) throw new Error(`home: "${key}" has no ${lang} text`);
    return lang === 'fr' ? frTypo(out) : out;
  };
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

  // text nodes (the svg icons have none)
  let out = html.replace(/>([^<>]*\S[^<>]*)</g, (all, text) => {
    const t = tr(norm(text));
    if (t === null) return all;
    return `>${text.match(/^\s*/)[0]}${t}${text.match(/\s*$/)[0]}<`;
  });
  // attributes: aria-label and alt must be in the table (or kept); content only when it is prose
  out = out.replace(/\s(aria-label|alt|content)="([^"]*)"/g, (all, name, val) => {
    const key = norm(val);
    if (!key) return all;
    if (name === 'content' && !strings[key]) return all;
    const t = tr(key);
    return t === null ? all : all.replace(`"${val}"`, `"${esc(t)}"`);
  });

  // the page's own address and language
  const url = `${SITE}/${lang}/`;
  out = out
    .replace('<html lang="en" translate="no" data-lang-entry="always">', `<html lang="${lang}" translate="no">`)
    .replace('<link rel="canonical" href="https://openvolley.app/">', `<link rel="canonical" href="${url}">`)
    .replace('<meta property="og:url" content="https://openvolley.app/">', `<meta property="og:url" content="${url}">`)
    .replace(' aria-current="page"', '')
    .replace(`hreflang="${lang}" title="`, `hreflang="${lang}" aria-current="page" title="`)
    .replace('<a class="brand" href="/"', `<a class="brand" href="/${lang}/"`);
  if (!out.includes(`<html lang="${lang}"`) || !out.includes(`href="${url}"`)) throw new Error('home: page head not rewritten');
  // the page is in a folder now: every relative address becomes absolute
  out = out.replace(/\s(href|src)="(?![a-z]+:|\/|#)([^"]+)"/g, (all, a, v) => ` ${a}="/${v}"`);
  // links to the support and legal pages of the same language
  for (const [from, to] of Object.entries(LINKS[lang])) out = out.split(`href="${from}"`).join(`href="${to}"`);

  for (const key of Object.keys(strings)) if (!used.has(key)) throw new Error(`home: unused text "${key}" in strings.json`);
  return out;
}

export function buildHome(outDir) {
  const html = readFileSync(join(HERE, '..', 'index.html'), 'utf8');
  const strings = JSON.parse(readFileSync(join(HERE, 'strings.json'), 'utf8'));
  for (const lang of LANGS) {
    const dir = join(outDir, lang);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), translate(html, lang, strings));
  }
  return LANGS.length;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const n = buildHome(process.argv[2] || 'dist');
  console.log(`Home pages: ${n} written (/de/, /fr/, /it/) from index.html and home/strings.json.`);
}
