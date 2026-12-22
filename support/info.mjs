// The words of the notice board (/info, /<lang>/info), rendered by infoPage()
// in support/build.mjs. The entries themselves (links, posts) are in
// info/info.json; see info/README.md for adding one.

export const INFO_ROUTES = { de: '/de/info', en: '/en/info', fr: '/fr/info', it: '/it/info' };
export const INFO_ENTRY = '/info';
export const TIME_ZONE = 'Europe/Zurich';

export const INFO = {
  en: {
    nav: 'News',
    title: 'News',
    description: 'News about OpenVolley: new versions, courses, and the important links in one place.',
    eyebrow: 'Info',
    lead: 'New versions, courses and the links you need, all in one place.',
    linksTitle: 'Important links',
    newsTitle: 'What’s new',
    kinds: { version: 'New version', announcement: 'Announcement', course: 'Course' },
  },
  de: {
    nav: 'Aktuelles',
    title: 'Aktuelles',
    description: 'Aktuelles zu OpenVolley: neue Versionen, Kurse und die wichtigsten Links an einem Ort.',
    eyebrow: 'Info',
    lead: 'Neue Versionen, Kurse und die Links, die du brauchst, alles an einem Ort.',
    linksTitle: 'Wichtige Links',
    newsTitle: 'Neuigkeiten',
    kinds: { version: 'Neue Version', announcement: 'Mitteilung', course: 'Kurs' },
  },
  fr: {
    nav: 'Actualités',
    title: 'Actualités',
    description: 'Actualités d’OpenVolley : nouvelles versions, cours et liens importants en un seul endroit.',
    eyebrow: 'Info',
    lead: 'Nouvelles versions, cours et liens utiles, tout au même endroit.',
    linksTitle: 'Liens importants',
    newsTitle: 'Dernières infos',
    kinds: { version: 'Nouvelle version', announcement: 'Annonce', course: 'Cours' },
  },
  it: {
    nav: 'Novità',
    title: 'Novità',
    description: 'Novità su OpenVolley: nuove versioni, corsi e i link importanti in un unico posto.',
    eyebrow: 'Info',
    lead: 'Nuove versioni, corsi e i link che ti servono, tutto in un unico posto.',
    linksTitle: 'Link importanti',
    newsTitle: 'Ultime notizie',
    kinds: { version: 'Nuova versione', announcement: 'Annuncio', course: 'Corso' },
  },
};

/** Entries whose "until" (ISO time with zone) has not passed. An entry without one stays. */
export function visibleEntries(list, now = Date.now()) {
  return list.filter((e) => !e.until || Date.parse(e.until) > now);
}

/** Newest first. */
export function newestFirst(posts) {
  return [...posts].sort((a, b) => b.date.localeCompare(a.date));
}

/** "Thursday 21 January 2027, 18:00" in the page's language, Swiss time. */
export function whenText(iso, lang) {
  const loc = { de: 'de-CH', en: 'en-GB', fr: 'fr-CH', it: 'it-CH' }[lang];
  const d = new Date(iso);
  const day = new Intl.DateTimeFormat(loc, { dateStyle: 'full', timeZone: TIME_ZONE }).format(d);
  const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: TIME_ZONE }).format(d);
  return `${day}, ${time}`;
}

/** "21. Dezember 2026", "21 December 2026" ... for a post's date (YYYY-MM-DD). */
export function dateText(ymd, lang) {
  const loc = { de: 'de-CH', en: 'en-GB', fr: 'fr-CH', it: 'it-CH' }[lang];
  const [y, m, d] = ymd.split('-').map(Number);
  return new Intl.DateTimeFormat(loc, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d)));
}
