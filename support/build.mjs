#!/usr/bin/env node
// Renders openvolley.app/support in DE (/support), EN, FR and IT from the
// help of the app, section by section: each section of the app's "?" help
// gets its video, its questions and an "Ask about this" button for the
// contact form. Then the downloads, "Which app for what" and the form, which
// posts to the backend's /api/contact (support.js).
//
//   node support/build.mjs <outdir>     (build.sh passes dist)
//
// Reads support/help.json (written by escoresheet/frontend/scripts/
// export-help.mjs in the openvolley repository) and
// support/videos/manifest.json (the recorded videos), and copies the videos
// (and the guide PDFs, when GUIDES lists any) into <outdir>. See
// support/README.md for updating them.

import { readFileSync, writeFileSync, mkdirSync, copyFileSync, statSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROUTES as LEGAL_ROUTES, legalLinksHtml, slug } from '../legal/build.mjs';
import { hyphenate } from './hyphenate.mjs';
import { START } from './start.mjs';
import { INFO, INFO_ROUTES, INFO_ENTRY, visibleEntries, newestFirst, whenText, dateText } from './info.mjs';
import { RELIABILITY, RELIABILITY_ROUTES, RELIABILITY_ENTRY } from './reliability.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const OUT = process.argv[2];
if (!OUT) {
  console.error('usage: node support/build.mjs <outdir>');
  process.exit(2);
}

const SITE = 'https://openvolley.app';
const LANGS = ['de', 'en', 'fr', 'it'];
// One page per language. /support itself is the entry (the app's "?" help
// links to /support#<id>, people type it): a copy of the German page that
// lang.js sends on to the reader's language (owner 18.12.2026: every page
// picks the browser's language).
export const ROUTES = { de: '/de/support', en: '/en/support', fr: '/fr/support', it: '/it/support' };
const ENTRY = '/support';
// The "Get started" page: one per language, and /start as its entry (as /support)
export const START_ROUTES = { de: '/de/start', en: '/en/start', fr: '/fr/start', it: '/it/start' };
const START_ENTRY = '/start';
const VIDEO_URL = '/support/videos';
const GUIDE_URL = '/support/guides';
const IOS_URL = 'https://apps.apple.com/ch/app/openvolley/id6832564965';
const DICTATION_URL = 'https://app.openvolley.app/dictate/';
// The list of the files the app saves for offline use (offlineManifest)
const OFFLINE_URL = '/support/offline.json';
const CONTACT_API = 'https://backend.openvolley.app/api/contact';
const CONTACT_EMAIL = 'support@openvolley.app';
// The backend's limits (escoresheet/backend/lib/contact.js)
const MAX_FILES = 5;
const MAX_FILES_MB = 10;
const MAX_COMMENTS = 5000;
// Cloudflare Pages takes files up to 25 MiB; the videos are made to stay under 6 MB.
const MAX_ASSET_BYTES = 25 * 1024 * 1024;
const VIDEO_TARGET_BYTES = 6 * 1000 * 1000;
// "Your first match": the app's walkthrough as one long video (manifest id
// first-match, no help section), above the sections with its chapters. Its
// own size target: one file, under Cloudflare's 25 MiB.
const FIRST_MATCH = 'first-match';
const FIRST_MATCH_TARGET_BYTES = 24 * 1000 * 1000;

// The guide PDFs listed in the guides block and copied to /support/guides:
// the Quick guide of 26.12.7 (openvolley repository, escoresheet/docs/guides/
// quick-guide, invented names only), one per language; each page lists the
// one in its own language.
const GUIDES = [
  // "Day one for clubs" (for club managers, de and en; sources in support/guides/src)
  ...['en', 'de'].map((l) => ({
    key: 'clubs', src: `support/guides/openvolley-club-day-one-${l}.pdf`, file: `openvolley-club-day-one-${l}.pdf`, docLang: l,
  })),
  // "Day one for scorers" (one page, de and en; sources in support/guides/src)
  ...['en', 'de'].map((l) => ({
    key: 'scorers', src: `support/guides/openvolley-scorer-day-one-${l}.pdf`, file: `openvolley-scorer-day-one-${l}.pdf`, docLang: l,
  })),
  // "eScoresheet for referees" (de and en; sources in support/guides/src)
  ...['en', 'de'].map((l) => ({
    key: 'referees', src: `support/guides/openvolley-referee-day-one-${l}.pdf`, file: `openvolley-referee-day-one-${l}.pdf`, docLang: l,
  })),
  // "Tablets in the hall with the desktop app" (the local server; de and en;
  // sources in support/guides/src). "Which app for what" links it from the
  // hall server row (APPS guide).
  ...['en', 'de'].map((l) => ({
    key: 'localServer', src: `support/guides/openvolley-local-server-${l}.pdf`, file: `openvolley-local-server-${l}.pdf`, docLang: l,
  })),
  ...['en', 'de', 'fr', 'it'].map((l) => ({
    key: 'quick', src: `support/guides/openvolley-quick-guide-${l}.pdf`, file: `openvolley-quick-guide-${l}.pdf`, docLang: l,
  })),
  // SVRZ's blank paper form «Matchblatt E-Scoring», fillable (openvolley repository,
  // frontend/src/assets/svrz). German only, listed on every page; /paper-scoring-report-svrz opens it.
  { key: 'matchblatt', src: 'support/guides/openvolley-matchblatt-e-scoring-de.pdf', file: 'openvolley-matchblatt-e-scoring-de.pdf', docLang: 'de', everyPage: true },
];

// The help sections in groups, in page order: a title above each group on the
// page and in the contents. A section the app adds later and no group names
// yet goes to the last group (the build warns), so it is never lost.
const GROUPS = [
  { id: 'before', title: { de: 'Vor dem Spiel', en: 'Before the match', fr: 'Avant le match', it: 'Prima della partita' },
    sections: ['home', 'setup', 'rosters', 'roster-details', 'coin-toss'] },
  { id: 'match', title: { de: 'Während und nach dem Spiel', en: 'During and after the match', fr: 'Pendant et après le match', it: 'Durante e dopo la partita' },
    sections: ['scoring', 'subs-timeouts', 'sanctions', 'set-end', 'match-end', 'corrections'] },
  { id: 'tablets', title: { de: 'Tablets und Anzeigen', en: 'Tablets and screens', fr: 'Tablettes et écrans', it: 'Tablet e schermi' },
    sections: ['connections', 'referee', 'bench', 'livescore'] },
  { id: 'devices', title: { de: 'Geräte, offline und Updates', en: 'Devices, offline and updates', fr: 'Appareils, hors ligne et mises à jour', it: 'Dispositivi, offline e aggiornamenti' },
    sections: ['handover', 'sync-offline', 'hall-server', 'install-updates'] },
  { id: 'clubs', title: { de: 'Vereine und Teams', en: 'Clubs and teams', fr: 'Clubs et équipes', it: 'Società e squadre' },
    sections: ['club-manager', 'team-links', 'requests', 'team-manager', 'club-licences', 'club-api', 'manager-accounts'] },
  { id: 'more', title: { de: 'Weitere Werkzeuge', en: 'More tools', fr: 'Autres outils', it: 'Altri strumenti' },
    sections: ['global'] },
];
const GROUPED = new Set(GROUPS.flatMap((g) => g.sections));

/** The groups with their sections of this help (empty groups left out). */
function sectionGroups(help) {
  const byId = new Map(help.sections.map((s) => [s.id, s]));
  const groups = GROUPS.map((g) => ({ ...g, list: g.sections.map((id) => byId.get(id)).filter(Boolean) }));
  groups[groups.length - 1].list.push(...help.sections.filter((s) => !GROUPED.has(s.id)));
  return groups.filter((g) => g.list.length);
}

const DOWNLOADS = [
  { label: 'Windows', href: 'https://get.openvolley.app/#windows', icon: 'monitor' },
  { label: 'macOS', href: 'https://get.openvolley.app/#macos', icon: 'laptop' },
  { label: 'Linux', href: 'https://get.openvolley.app/#linux', icon: 'square-terminal' },
  { label: 'Android', href: 'https://get.openvolley.app/#android', icon: 'tablet-smartphone' },
];

// "Which app for what": the app, where it runs, its help section and (guide)
// the GUIDES key of a guide it links in the page's language, when there is one
const APPS = [
  { key: 'scorer', host: 'app.openvolley.app', icon: 'notebook-pen', section: 'home' },
  { key: 'referee', host: 'referee.openvolley.app', icon: 'whistle', section: 'referee' },
  { key: 'bench', host: 'bench.openvolley.app', icon: 'users', section: 'bench' },
  { key: 'livescore', host: 'livescore.openvolley.app', icon: 'radio', section: 'livescore' },
  { key: 'roster', host: 'roster.openvolley.app', icon: 'file-user', section: 'setup' },
  { key: 'hall', host: 'get.openvolley.app', icon: 'server', section: 'connections', guide: 'localServer' },
];

// The page's own words. The form's labels follow the app's Support & feedback
// dialog (supportFeedback.* in the app's locales; the severities and "A match
// is running right now" word for word). German says "du" like the app's help
// texts.
const UI = {
  de: {
    name: 'Deutsch',
    title: 'Hilfe und Support',
    description: 'Videos und Antworten zu jedem Bildschirm des OpenVolley eScoresheet, die Anleitungen und ein Formular für den Support.',
    eyebrow: 'Support',
    lead: 'Zu jedem Teil der App gibt es ein kurzes Video und die häufigen Fragen. Das «?» auf jedem Bildschirm der App zeigt dieselbe Hilfe.',
    skip: 'Zum Inhalt springen',
    language: 'Sprache',
    home: 'OpenVolley Startseite',
    legalNav: 'Rechtliches',
    free: 'freie Software unter der',
    source: 'Quellcode',
    search: 'Fragen durchsuchen',
    searchPlaceholder: 'Zum Beispiel: Libero, PIN, rückgängig',
    contents: 'Inhalt',
    contactSupport: 'Support kontaktieren',
    guidesButton: 'Anleitungen',
    video: 'Video: {section}',
    recorded: 'Aufgenommen mit OpenVolley {version}',
    subtitles: 'Untertitel',
    firstMatch: {
      lead: 'Ein Testspiel von der Startseite bis zum Spielende, Schritt für Schritt: alle Wege, einen Kader einzugeben, die Auslosung, Satz 1, der Beginn von Satz 2, Satz 5 und die Unterschriften. Derselbe Rundgang läuft in der App: «?» › «{title}».',
      chapters: 'Kapitel',
      jump: '{chapter} ({time})',
    },
    questions: 'Fragen und Antworten',
    inApp: 'In der App: das «?» auf',
    ask: 'Frage dazu stellen',
    guidesTitle: 'Anleitungen und Downloads',
    guidesLead: 'Die Apps zum Installieren und welche App auf welches Gerät gehört.',
    guides: {
      referees: { title: 'eScoresheet für Schiedsrichter:innen', desc: 'Was sich für Schiedsrichter:innen ändert: Kader, Schiedsrichter-Tablet, Rücknahmen, Unterschriften und wo ihr das Matchblatt für den Upload findet.' },
      scorers: { title: 'Tag 1 für Schreiber:innen', desc: 'Eine Seite für Schreiber:innen: zu Hause üben, das Spiel in der Halle erstellen, Kader, Auslosung, Unterschriften und Abschluss.' },
      clubs: { title: 'Tag 1 für Vereine', desc: 'Für Vereinsverantwortliche: Konto ja oder nein, einmal einrichten, Schreiber:innen einladen, Datenschutz.' },
      localServer: { title: 'Tablets in der Halle mit der Desktop-App', desc: 'Die Desktop-App als lokaler Server: Tablets im WLAN der Halle oder im WLAN des Laptops verbinden, was ohne Internet passiert und was hilft, wenn etwas nicht geht.' },
      quick: { title: 'Kurzanleitung', desc: 'Das eScoresheet Schritt für Schritt, vom ersten Öffnen bis zum Spielende (OpenVolley 26.12.7).' },
      matchblatt: { title: 'Matchblatt E-Scoring (SVRZ), leer', desc: 'Das Papierblatt der Region Zürich, das neben dem eScoresheet geführt wird. Leer ausdrucken oder vorher am Computer ausfüllen.' },
      rollout: { title: 'Roll-out-Info', desc: 'Was das eScoresheet bietet und die nächsten Schritte der Einführung.' },
      dictation: { title: 'Diktat zum Testspiel', desc: 'Video und Schritte zum Mitschreiben im Testspiel, mit Endresultat und Druckversion.' },
    },
    docLang: { en: 'Englisch', de: 'Deutsch', fr: 'Französisch', it: 'Italienisch' },
    downloadsTitle: 'Apps installieren',
    downloadsLead: 'Die Desktop-App für Windows, macOS und Linux und die Android-App. Alle Pakete und Signaturschlüssel stehen auf get.openvolley.app.',
    whichTitle: 'Welche App wofür',
    help: 'Hilfe',
    guideLink: 'Anleitung (PDF)',
    apps: {
      scorer: { title: 'eScoresheet (Schreiber)', desc: 'Am Schreibertisch: Spiel einrichten, Auslosung, jeder Ballwechsel, Unterschriften. Im Browser oder als Desktop- oder Android-App.' },
      referee: { title: 'Schiedsrichter-Tablet', desc: 'Für den 1. und 2. Schiedsrichter: Spielstand, Aufstellungen mit Rotation, Auszeiten, Wechsel und Sanktionen.' },
      bench: { title: 'Bank-Tablet', desc: 'Für die Teambank: das Spiel des eigenen Teams, live. Es zeigt nur an; erfasst wird beim Schreiber.' },
      livescore: { title: 'Livescore', desc: 'Für Zuschauer und grosse Bildschirme: Teams, Spielstand und Sätze. Ohne PIN.' },
      roster: { title: 'Kader hochladen', desc: 'Für Trainer: den Kader als PDF vor dem Spiel an den Schreiber senden.' },
      hall: { title: 'Desktop-App: Hallen-Server', desc: 'Auf dem Computer des Schreibers. Sie liefert die Schiedsrichter-, Bank- und Livescore-Seiten an die Tablets im Hallennetz, ganz ohne Internet.' },
    },
    contactEyebrow: 'Kontakt',
    contactTitle: 'Support kontaktieren',
    contactLead: 'Fragen, Probleme während eines Spiels, Ideen: Schreib uns. Die Antwort kommt per E-Mail. Oder direkt an {email}.',
    form: {
      type: 'Wobei können wir helfen?',
      selectType: 'Typ auswählen...',
      types: { support: 'Support', feedback: 'Feedback', request: 'Funktionsanfrage' },
      supportType: 'Welche Art von Support brauchst du?',
      supportTypes: { bug: 'Fehlerbericht', help: 'Hilfe / Frage' },
      severity: 'Wie schwerwiegend ist dieses Problem?',
      selectSeverity: 'Schweregrad auswählen...',
      severities: { 1: '1 - Tool funktioniert nicht mehr', 2: '2 - Sehr eingeschränkte Funktionalität', 3: '3 - Unannehmlichkeit', 4: '4 - Nice-to-have' },
      matchRunning: 'Es läuft gerade ein Spiel',
      matchRunningHint: 'Deine Nachricht wird dann als dringend markiert.',
      area: 'Welchen Bereich betrifft es?',
      selectArea: 'Bereich auswählen...',
      other: 'Etwas anderes',
      optional: 'optional',
      email: 'Deine E-Mail (für Rückfragen)',
      emailPlaceholder: 'name@beispiel.ch',
      message: 'Kommentare oder Beschreibung',
      messagePlaceholder: 'Beschreibe dein Problem, dein Feedback oder deine Anfrage möglichst genau...',
      messageHint: 'Bei einem Problem: was du gemacht hast, was passiert ist und auf welchem Gerät.',
      attachments: 'Anhänge',
      attach: 'Dateien anhängen',
      attachHint: 'Bis zu {max} Dateien, zusammen {mb} MB: Bilder, PDF, Text oder JSON. Bildschirmfotos und Backup-Dateien helfen.',
      honeypot: 'Website (leer lassen)',
      consent: 'Deine Nachricht und deine E-Mail-Adresse gehen an {email} und dienen nur dazu, dir zu antworten. Mehr dazu in der {privacy}.',
      privacy: 'Datenschutzerklärung',
      send: 'Senden',
      noscript: 'Das Formular braucht JavaScript. Schreib sonst direkt an {email}.',
    },
    js: {
      found: ['1 Frage gefunden', '{n} Fragen gefunden'],
      none: 'Keine Frage passt.',
      noneLink: 'Frag uns direkt',
      sending: 'Wird gesendet...',
      remove: '{name} entfernen',
      typeMissing: 'Wähle, wobei wir helfen können.',
      severityMissing: 'Wähle, wie schwerwiegend das Problem ist.',
      emailInvalid: 'Bitte gib eine gültige E-Mail-Adresse ein.',
      messageMissing: 'Bitte beschreibe deine Frage oder dein Problem.',
      tooManyFiles: 'Du kannst bis zu {max} Dateien anhängen.',
      filesTooLarge: 'Die Anhänge sind zu gross. Zusammen dürfen sie höchstens {mb} MB haben.',
      fileType: '{name} kann nicht angehängt werden. Häng Bilder, PDF-, Text- oder JSON-Dateien an.',
      busy: 'Gerade kommen zu viele Nachrichten. Bitte versuch es in ein paar Minuten wieder.',
      sendError: 'Die Nachricht konnte nicht gesendet werden. Versuch es noch einmal oder schreib direkt eine E-Mail.',
      sendByEmail: 'Stattdessen per E-Mail senden',
      sent: 'Nachricht gesendet!',
      thankYou: {
        support: 'Vielen Dank für deine Meldung. Ich schaue sie mir so bald wie möglich an und melde mich, falls ich Fragen habe.',
        feedback: 'Vielen Dank für dein Feedback! Deine Rückmeldung hilft, dieses Tool zu verbessern.',
        request: 'Vielen Dank für deine Funktionsanfrage! Ich prüfe sie für kommende Updates.',
      },
      replyTo: 'Antworten gehen an {email}.',
      another: 'Weitere Nachricht senden',
    },
  },
  en: {
    name: 'English',
    title: 'Help and support',
    description: 'Videos and answers for every screen of the OpenVolley eScoresheet, the guides, and a form to contact support.',
    eyebrow: 'Support',
    lead: 'Each part of the app has a short video and its questions. The “?” on each screen of the app shows the same help.',
    skip: 'Skip to content',
    language: 'Language',
    home: 'OpenVolley home',
    legalNav: 'Legal',
    free: 'free software under the',
    source: 'Source code',
    search: 'Search the questions',
    searchPlaceholder: 'For example: libero, PIN, undo',
    contents: 'Contents',
    contactSupport: 'Contact support',
    guidesButton: 'Guides',
    video: 'Video: {section}',
    recorded: 'Recorded with OpenVolley {version}',
    subtitles: 'Subtitles',
    firstMatch: {
      lead: 'A test match from Home to the match end, step by step: every way to get a roster in, the coin toss, set 1, the start of set 2, set 5 and the signatures. The same tour runs in the app: “?” › “{title}”.',
      chapters: 'Chapters',
      jump: '{chapter} ({time})',
    },
    questions: 'Questions and answers',
    inApp: 'In the app: the “?” on',
    ask: 'Ask about this',
    guidesTitle: 'Guides and downloads',
    guidesLead: 'The apps to install, and which app goes on which device.',
    guides: {
      referees: { title: 'eScoresheet for referees', desc: 'What changes for referees: rosters, the referee tablet, taking a rally back, signatures and where you find the scoresheet for the upload.' },
      scorers: { title: 'Day one for scorers', desc: 'One page for scorers: practise at home, create the match in the hall, rosters, coin toss, signatures and closing the match.' },
      clubs: { title: 'Day one for clubs', desc: 'For club managers: account or not, the one-time setup, inviting scorers, data protection.' },
      localServer: { title: 'Tablets in the hall with the desktop app', desc: 'The desktop app as the local server: connect the tablets on the hall Wi-Fi or the laptop’s own Wi-Fi, what happens without internet, and what helps when something does not work.' },
      quick: { title: 'Quick guide', desc: 'The eScoresheet step by step, from the first open to the match end (OpenVolley 26.12.7).' },
      matchblatt: { title: 'Paper scoring report (SVRZ), blank', desc: 'The Zurich region’s paper sheet «Matchblatt E-Scoring», kept next to the eScoresheet. Print it empty or fill it in on the computer first.' },
      rollout: { title: 'Roll-out info', desc: 'What the eScoresheet offers and the next steps of the roll-out.' },
      dictation: { title: 'Test match dictation', desc: 'Video and steps to score along in the test match, with the end result and a printable list.' },
    },
    docLang: { en: 'English', de: 'German', fr: 'French', it: 'Italian' },
    downloadsTitle: 'Install the apps',
    downloadsLead: 'The desktop app for Windows, macOS and Linux, and the Android app. All packages and signing keys are on get.openvolley.app.',
    whichTitle: 'Which app for what',
    help: 'Help',
    guideLink: 'Guide (PDF)',
    apps: {
      scorer: { title: 'eScoresheet (scorer)', desc: 'At the scorer’s table: match setup, coin toss, every rally, signatures. In the browser, or as the desktop or Android app.' },
      referee: { title: 'Referee tablet', desc: 'For the 1st and 2nd referee: the score, the line-ups with the rotation, time-outs, substitutions and sanctions.' },
      bench: { title: 'Bench tablet', desc: 'For the team bench: your team’s match, live. It only shows the match; the scorer records it.' },
      livescore: { title: 'Livescore', desc: 'For fans and big screens: the teams, the score and the sets. No PIN needed.' },
      roster: { title: 'Roster upload', desc: 'For coaches: send the roster PDF to the scorer before the match.' },
      hall: { title: 'Desktop app: hall server', desc: 'On the scorer’s computer. It serves the referee, bench and livescore pages to the tablets on the hall network, with no internet needed.' },
    },
    contactEyebrow: 'Contact',
    contactTitle: 'Contact support',
    contactLead: 'Questions, problems during a match, ideas: write to us. The answer comes by email. Or write directly to {email}.',
    form: {
      type: 'What can we help you with?',
      selectType: 'Select type...',
      types: { support: 'Support', feedback: 'Feedback', request: 'Feature request' },
      supportType: 'What type of support do you need?',
      supportTypes: { bug: 'Bug report', help: 'Help / question' },
      severity: 'How severe is this issue?',
      selectSeverity: 'Select severity...',
      severities: { 1: '1 - Tool breaks completely', 2: '2 - Very limited functionality', 3: '3 - Inconvenience', 4: '4 - Nice-to-have' },
      matchRunning: 'A match is running right now',
      matchRunningHint: 'Your message is then marked as urgent.',
      area: 'Which area is this about?',
      selectArea: 'Select area...',
      other: 'Something else',
      optional: 'optional',
      email: 'Your email (for follow-up)',
      emailPlaceholder: 'your@email.com',
      message: 'Comments or description',
      messagePlaceholder: 'Please describe your issue, feedback, or request in detail...',
      messageHint: 'For a problem: what you did, what happened, and on which device.',
      attachments: 'Attachments',
      attach: 'Attach files',
      attachHint: 'Up to {max} files, {mb} MB in total: images, PDF, text or JSON. Screenshots and backup files help.',
      honeypot: 'Website (leave empty)',
      consent: 'Your message and your email address go to {email} and are used only to answer you. More in the {privacy}.',
      privacy: 'privacy policy',
      send: 'Send',
      noscript: 'The form needs JavaScript. Otherwise, write directly to {email}.',
    },
    js: {
      found: ['1 question found', '{n} questions found'],
      none: 'No question matches.',
      noneLink: 'Ask us directly',
      sending: 'Sending...',
      remove: 'Remove {name}',
      typeMissing: 'Choose what we can help you with.',
      severityMissing: 'Choose how severe the problem is.',
      emailInvalid: 'Please enter a valid email address.',
      messageMissing: 'Please describe your question or problem.',
      tooManyFiles: 'You can attach up to {max} files.',
      filesTooLarge: 'The attachments are too large. Together they may have {mb} MB at most.',
      fileType: '{name} cannot be attached. Attach images, PDF, text or JSON files.',
      busy: 'Too many messages right now. Please try again in a few minutes.',
      sendError: 'Failed to send message. Please try again or email directly.',
      sendByEmail: 'Send by email instead',
      sent: 'Message sent!',
      thankYou: {
        support: 'Thank you for your report. I’ll have a look as soon as possible and will contact you if I have questions.',
        feedback: 'Thank you for your feedback! Your input helps make this tool better.',
        request: 'Thank you for your feature request! I’ll consider it for future updates.',
      },
      replyTo: 'Replies go to {email}.',
      another: 'Send another message',
    },
  },
  fr: {
    name: 'Français',
    title: 'Aide et support',
    description: 'Vidéos et réponses pour chaque écran de l’eScoresheet OpenVolley, les guides et un formulaire pour contacter le support.',
    eyebrow: 'Support',
    lead: 'Chaque partie de l’application a une courte vidéo et ses questions. Le « ? » de chaque écran de l’application affiche la même aide.',
    skip: 'Aller au contenu',
    language: 'Langue',
    home: 'Accueil OpenVolley',
    legalNav: 'Informations légales',
    free: 'logiciel libre sous la',
    source: 'Code source',
    search: 'Chercher dans les questions',
    searchPlaceholder: 'Par exemple : libéro, PIN, annuler',
    contents: 'Sommaire',
    contactSupport: 'Contacter le support',
    guidesButton: 'Guides',
    video: 'Vidéo : {section}',
    recorded: 'Enregistrée avec OpenVolley {version}',
    subtitles: 'Sous-titres',
    firstMatch: {
      lead: 'Un match test de l’accueil à la fin du match, étape par étape : toutes les façons d’entrer un effectif, le tirage au sort, le set 1, le début du set 2, le set 5 et les signatures. Le même tutoriel se fait dans l’app : « ? » › « {title} ».',
      chapters: 'Chapitres',
      jump: '{chapter} ({time})',
    },
    questions: 'Questions et réponses',
    inApp: 'Dans l’application : le « ? » sur',
    ask: 'Poser une question',
    guidesTitle: 'Guides et téléchargements',
    guidesLead: 'Les applications à installer et quelle application va sur quel appareil.',
    guides: {
      quick: { title: 'Guide rapide', desc: 'L’eScoresheet pas à pas, de la première ouverture à la fin du match (OpenVolley 26.12.7).' },
      matchblatt: { title: 'Feuille papier (SVRZ), vierge', desc: 'La feuille papier «Matchblatt E-Scoring» de la région de Zurich, tenue à côté de l’eScoresheet. À imprimer vierge ou à remplir d’abord à l’ordinateur.' },
      rollout: { title: 'Infos sur le déploiement', desc: 'Ce que propose l’eScoresheet et les prochaines étapes du déploiement.' },
      dictation: { title: 'Dictée du match test', desc: 'Vidéo et étapes pour scorer en même temps dans le match test, avec le résultat final et une version imprimable.' },
    },
    docLang: { en: 'anglais', de: 'allemand', fr: 'français', it: 'italien' },
    downloadsTitle: 'Installer les applications',
    downloadsLead: 'L’application de bureau pour Windows, macOS et Linux, et l’application Android. Tous les paquets et les clés de signature sont sur get.openvolley.app.',
    whichTitle: 'Quelle application pour quoi',
    help: 'Aide',
    apps: {
      scorer: { title: 'eScoresheet (marqueur)', desc: 'À la table de marque : préparer le match, tirage au sort, chaque échange, signatures. Dans le navigateur, ou avec l’application de bureau ou Android.' },
      referee: { title: 'Tablette arbitre', desc: 'Pour le 1er et le 2e arbitre : le score, les compositions avec la rotation, les temps morts, les remplacements et les sanctions.' },
      bench: { title: 'Tablette du banc', desc: 'Pour le banc de l’équipe : le match de ton équipe, en direct. Elle affiche seulement ; le marqueur enregistre.' },
      livescore: { title: 'Livescore', desc: 'Pour le public et les grands écrans : les équipes, le score et les sets. Sans PIN.' },
      roster: { title: 'Envoi de l’effectif', desc: 'Pour les entraîneurs : envoyer l’effectif en PDF au marqueur avant le match.' },
      hall: { title: 'Application de bureau : serveur de salle', desc: 'Sur l’ordinateur du marqueur. Elle fournit les pages arbitre, banc et livescore aux tablettes du réseau de la salle, sans internet.' },
    },
    contactEyebrow: 'Contact',
    contactTitle: 'Contacter le support',
    contactLead: 'Questions, problèmes pendant un match, idées : écris-nous. La réponse arrive par e-mail. Ou directement à {email}.',
    form: {
      type: 'Comment pouvons-nous t’aider ?',
      selectType: 'Type de demande...',
      types: { support: 'Support technique', feedback: 'Commentaire / avis', request: 'Suggestion de fonctionnalité' },
      supportType: 'Type de support ?',
      supportTypes: { bug: 'Signaler un problème', help: 'Aide / question' },
      severity: 'Gravité du problème ?',
      selectSeverity: 'Niveau de gravité...',
      severities: { 1: '1 - Critique (application inutilisable)', 2: '2 - Majeur (fonctions limitées)', 3: '3 - Mineur (gênant)', 4: '4 - Suggestion (confort)' },
      matchRunning: 'Un match est en cours en ce moment',
      matchRunningHint: 'Ton message est alors marqué comme urgent.',
      area: 'Quel domaine est concerné ?',
      selectArea: 'Choisir le domaine...',
      other: 'Autre chose',
      optional: 'optionnel',
      email: 'Ton e-mail (pour la réponse)',
      emailPlaceholder: 'exemple@mail.com',
      message: 'Description',
      messagePlaceholder: 'Détaille ta demande ici...',
      messageHint: 'Pour un problème : ce que tu as fait, ce qui s’est passé et sur quel appareil.',
      attachments: 'Pièces jointes',
      attach: 'Joindre des fichiers',
      attachHint: 'Jusqu’à {max} fichiers, {mb} Mo au total : images, PDF, texte ou JSON. Les captures d’écran et les fichiers de sauvegarde aident.',
      honeypot: 'Site web (laisser vide)',
      consent: 'Ton message et ton adresse e-mail vont à {email} et servent uniquement à te répondre. Plus d’informations dans la {privacy}.',
      privacy: 'déclaration de protection des données',
      send: 'Envoyer',
      noscript: 'Le formulaire a besoin de JavaScript. Sinon, écris directement à {email}.',
    },
    js: {
      found: ['1 question trouvée', '{n} questions trouvées'],
      none: 'Aucune question ne correspond.',
      noneLink: 'Demande-nous directement',
      sending: 'Envoi...',
      remove: 'Retirer {name}',
      typeMissing: 'Choisis le type de demande.',
      severityMissing: 'Choisis la gravité du problème.',
      emailInvalid: 'Saisis une adresse e-mail valide.',
      messageMissing: 'Décris ta question ou ton problème.',
      tooManyFiles: 'Tu peux joindre jusqu’à {max} fichiers.',
      filesTooLarge: 'Les pièces jointes sont trop lourdes. Ensemble, elles peuvent faire {mb} Mo au plus.',
      fileType: '{name} ne peut pas être joint. Joins des images, des PDF, des fichiers texte ou JSON.',
      busy: 'Trop de messages en ce moment. Réessaie dans quelques minutes.',
      sendError: 'Erreur lors de l’envoi. Réessaie ou écris directement par e-mail.',
      sendByEmail: 'Envoyer plutôt par e-mail',
      sent: 'Message envoyé !',
      thankYou: {
        support: 'Merci. Nous traiterons ton ticket dans les plus brefs délais.',
        feedback: 'Merci pour ton retour ! Cela nous aide à améliorer l’outil.',
        request: 'Suggestion reçue ! Nous l’étudierons pour les prochaines versions.',
      },
      replyTo: 'Les réponses arrivent à {email}.',
      another: 'Envoyer un autre message',
    },
  },
  it: {
    name: 'Italiano',
    title: 'Aiuto e supporto',
    description: 'Video e risposte per ogni schermata dell’eScoresheet OpenVolley, le guide e un modulo per contattare il supporto.',
    eyebrow: 'Supporto',
    lead: 'Ogni parte dell’app ha un breve video e le sue domande. Il «?» su ogni schermata dell’app mostra lo stesso aiuto.',
    skip: 'Vai al contenuto',
    language: 'Lingua',
    home: 'Pagina iniziale OpenVolley',
    legalNav: 'Note legali',
    free: 'software libero sotto la',
    source: 'Codice sorgente',
    search: 'Cerca nelle domande',
    searchPlaceholder: 'Per esempio: libero, PIN, annulla',
    contents: 'Indice',
    contactSupport: 'Contatta il supporto',
    guidesButton: 'Guide',
    video: 'Video: {section}',
    recorded: 'Registrato con OpenVolley {version}',
    subtitles: 'Sottotitoli',
    firstMatch: {
      lead: 'Una partita test dalla home alla fine della partita, passo dopo passo: tutti i modi di inserire una rosa, il sorteggio, il set 1, l’inizio del set 2, il set 5 e le firme. Lo stesso tour è nell’app: «?» › «{title}».',
      chapters: 'Capitoli',
      jump: '{chapter} ({time})',
    },
    questions: 'Domande e risposte',
    inApp: 'Nell’app: il «?» su',
    ask: 'Fai una domanda',
    guidesTitle: 'Guide e download',
    guidesLead: 'Le app da installare e quale app va su quale dispositivo.',
    guides: {
      quick: { title: 'Guida rapida', desc: 'L’eScoresheet passo per passo, dalla prima apertura alla fine della partita (OpenVolley 26.12.7).' },
      matchblatt: { title: 'Foglio cartaceo (SVRZ), vuoto', desc: 'Il foglio cartaceo «Matchblatt E-Scoring» della regione di Zurigo, da tenere accanto all’eScoresheet. Stampalo vuoto o compilalo prima al computer.' },
      rollout: { title: 'Info sull’introduzione', desc: 'Cosa offre l’eScoresheet e i prossimi passi dell’introduzione.' },
      dictation: { title: 'Dettato della partita test', desc: 'Video e passaggi per segnare insieme nella partita test, con il risultato finale e una versione stampabile.' },
    },
    docLang: { en: 'inglese', de: 'tedesco', fr: 'francese', it: 'italiano' },
    downloadsTitle: 'Installare le app',
    downloadsLead: 'L’app desktop per Windows, macOS e Linux, e l’app Android. Tutti i pacchetti e le chiavi di firma sono su get.openvolley.app.',
    whichTitle: 'Quale app per cosa',
    help: 'Aiuto',
    apps: {
      scorer: { title: 'eScoresheet (segnapunti)', desc: 'Al tavolo del segnapunti: preparare la partita, sorteggio, ogni scambio, firme. Nel browser, o come app desktop o Android.' },
      referee: { title: 'Tablet arbitro', desc: 'Per il 1° e il 2° arbitro: il punteggio, le formazioni con la rotazione, i timeout, le sostituzioni e le sanzioni.' },
      bench: { title: 'Tablet panchina', desc: 'Per la panchina: la partita della tua squadra, in diretta. Mostra soltanto; registra il segnapunti.' },
      livescore: { title: 'Livescore', desc: 'Per il pubblico e i grandi schermi: le squadre, il punteggio e i set. Senza PIN.' },
      roster: { title: 'Caricare il roster', desc: 'Per gli allenatori: inviare il roster in PDF al segnapunti prima della partita.' },
      hall: { title: 'App desktop: server della palestra', desc: 'Sul computer del segnapunti. Fornisce le pagine arbitro, panchina e livescore ai tablet sulla rete della palestra, senza internet.' },
    },
    contactEyebrow: 'Contatto',
    contactTitle: 'Contatta il supporto',
    contactLead: 'Domande, problemi durante una partita, idee: scrivici. La risposta arriva per email. Oppure scrivi direttamente a {email}.',
    form: {
      type: 'Come possiamo aiutarti?',
      selectType: 'Seleziona tipo...',
      types: { support: 'Supporto', feedback: 'Feedback', request: 'Richiesta funzionalità' },
      supportType: 'Di che tipo di supporto hai bisogno?',
      supportTypes: { bug: 'Segnalazione bug', help: 'Aiuto / domanda' },
      severity: 'Quanto è grave questo problema?',
      selectSeverity: 'Seleziona gravità...',
      severities: { 1: '1 - Lo strumento non funziona', 2: '2 - Funzionalità molto limitata', 3: '3 - Inconveniente', 4: '4 - Nice-to-have' },
      matchRunning: 'Una partita è in corso in questo momento',
      matchRunningHint: 'Il tuo messaggio viene allora segnato come urgente.',
      area: 'Quale area riguarda?',
      selectArea: 'Seleziona area...',
      other: 'Altro',
      optional: 'opzionale',
      email: 'La tua email (per risponderti)',
      emailPlaceholder: 'tua@email.com',
      message: 'Commenti o descrizione',
      messagePlaceholder: 'Descrivi il tuo problema, feedback o richiesta in dettaglio...',
      messageHint: 'Per un problema: cosa hai fatto, cosa è successo e su quale dispositivo.',
      attachments: 'Allegati',
      attach: 'Allega file',
      attachHint: 'Fino a {max} file, {mb} MB in totale: immagini, PDF, testo o JSON. Screenshot e file di backup aiutano.',
      honeypot: 'Sito web (lascia vuoto)',
      consent: 'Il tuo messaggio e il tuo indirizzo email vanno a {email} e servono solo per risponderti. Maggiori informazioni nell’{privacy}.',
      privacy: 'informativa sulla protezione dei dati',
      send: 'Invia',
      noscript: 'Il modulo ha bisogno di JavaScript. Altrimenti scrivi direttamente a {email}.',
    },
    js: {
      found: ['1 domanda trovata', '{n} domande trovate'],
      none: 'Nessuna domanda corrisponde.',
      noneLink: 'Chiedi direttamente a noi',
      sending: 'Invio in corso...',
      remove: 'Rimuovi {name}',
      typeMissing: 'Scegli come possiamo aiutarti.',
      severityMissing: 'Scegli quanto è grave il problema.',
      emailInvalid: 'Inserisci un indirizzo email valido.',
      messageMissing: 'Descrivi la tua domanda o il tuo problema.',
      tooManyFiles: 'Puoi allegare fino a {max} file.',
      filesTooLarge: 'Gli allegati sono troppo grandi. Insieme possono pesare al massimo {mb} MB.',
      fileType: '{name} non può essere allegato. Allega immagini, PDF, file di testo o JSON.',
      busy: 'Troppi messaggi in questo momento. Riprova tra qualche minuto.',
      sendError: 'Invio del messaggio fallito. Riprova o invia un’email direttamente.',
      sendByEmail: 'Invia invece via email',
      sent: 'Messaggio inviato!',
      thankYou: {
        support: 'Grazie per la segnalazione. La esaminerò il prima possibile e ti contatterò se avrò domande.',
        feedback: 'Grazie per il tuo feedback! Il tuo contributo aiuta a migliorare questo strumento.',
        request: 'Grazie per la tua richiesta di funzionalità! La considererò per i futuri aggiornamenti.',
      },
      replyTo: 'Le risposte arrivano a {email}.',
      another: 'Invia un altro messaggio',
    },
  },
};

// ---------- helpers ----------

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** French spacing, as on the legal pages: narrow no-break space before : ; ! ? and inside « ». */
function typo(text, lang) {
  return lang === 'fr' ? text.replace(/ ([:;!?»])/g, '\u202f$1').replace(/« /g, '«\u202f') : text;
}

/** Plain text to HTML in the page's language. */
const t = (text, lang) => esc(typo(text, lang));

/** Fills {name} slots; the values are HTML already. */
function fill(html, values) {
  return html.replace(/\{(\w+)\}/g, (all, key) => (key in values ? values[key] : all));
}

/**
 * Justified running text to HTML: soft hyphens in the page's language and a
 * break opportunity (<wbr>) after a slash between letters (support/
 * hyphenate.mjs), then escaped. Quoted labels, addresses and links stay whole.
 */
const WBR = '\uE000';
const prose = (text, lang) => t(hyphenate(text, lang, { wbr: WBR }), lang).replaceAll(WBR, '<wbr>');

/** An FAQ answer: hyphenated and escaped, the openvolley.app hosts and addresses linked. */
function richText(text, lang) {
  return prose(text, lang).replace(
    /\b([a-z0-9._-]+@)?((?:[a-z0-9-]+\.)*openvolley\.app)\b/gi,
    (all, user, host) => (user ? `<a href="mailto:${all}">${all}</a>` : `<a href="https://${host}">${host}</a>`),
  );
}

const ICONS = join(ROOT, 'node_modules', 'lucide-static', 'icons');

/** Inline Lucide icon, like the hand-copied ones in index.html. */
function icon(name, extra = '') {
  const file = join(ICONS, `${name}.svg`);
  if (!existsSync(file)) throw new Error(`lucide-static has no icon "${name}" - run 'npm install' first`);
  const inner = readFileSync(file, 'utf8')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/^[\s\S]*?<svg[^>]*>/, '')
    .replace(/<\/svg>\s*$/, '')
    .replace(/\s*\n\s*/g, '')
    .replace(/ \/>/g, '/>');
  const cls = `icon${extra ? ` ${extra}` : ''} lucide-${name}`;
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${inner}</svg>`;
}

/** Width and height of a baseline or progressive JPEG (the posters). */
function jpegSize(buf) {
  let i = 2;
  while (i + 9 < buf.length && buf[i] === 0xff) {
    const marker = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + len;
  }
  return null;
}

const duration = (sec) => {
  const s = Math.round(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

function megabytes(bytes, lang) {
  const mb = (bytes / (1024 * 1024)).toFixed(1);
  return `${lang === 'en' ? mb : mb.replace('.', ',')} ${lang === 'fr' ? 'Mo' : 'MB'}`;
}

/** The anchor of the support section ("## 13. …") of the privacy policy in a language. */
function privacySupportHref(lang) {
  const md = readFileSync(join(ROOT, 'legal', lang, 'privacy.md'), 'utf8');
  const m = md.match(/^## (13\. .+)$/m);
  return LEGAL_ROUTES[lang].privacy + (m ? `#${slug(m[1])}` : '');
}

// ---------- data ----------

function loadData() {
  const help = JSON.parse(readFileSync(join(HERE, 'help.json'), 'utf8'));
  const manifest = JSON.parse(readFileSync(join(HERE, 'videos', 'manifest.json'), 'utf8'));
  if (!Array.isArray(help.sections) || !help.sections.length) throw new Error('support/help.json: no sections');
  const videos = new Map(manifest.map((v) => [v.id, v]));
  for (const s of help.sections) {
    for (const lang of LANGS) {
      if (!s.title?.[lang]) throw new Error(`support/help.json: section ${s.id} has no ${lang} title`);
      for (const f of s.faq) {
        if (!f.question?.[lang] || !f.answer?.[lang]) throw new Error(`support/help.json: ${s.id}/${f.id} has no ${lang} text`);
      }
    }
    if (!GROUPED.has(s.id)) console.warn(`WARNING: section "${s.id}" is in no group (GROUPS in support/build.mjs); it is listed in the last one`);
    const v = videos.get(s.id);
    if (!v) {
      console.warn(`WARNING: no video for section "${s.id}" in support/videos/manifest.json`);
      continue;
    }
    const files = [v.file, v.poster, ...Object.values(v.tracks || {})];
    for (const f of files) {
      const p = join(HERE, 'videos', f);
      if (!existsSync(p)) throw new Error(`support/videos/${f} is missing`);
      const size = statSync(p).size;
      if (size > MAX_ASSET_BYTES) throw new Error(`support/videos/${f}: ${size} bytes, Cloudflare Pages takes at most 25 MiB`);
      if (f === v.file && size > VIDEO_TARGET_BYTES) console.warn(`WARNING: support/videos/${f} is over 6 MB`);
    }
    v.size = jpegSize(readFileSync(join(HERE, 'videos', v.poster))) || { width: 1280, height: 800 };
    v.files = files;
  }
  return { help, videos, firstMatch: loadFirstMatch(videos.get(FIRST_MATCH)) };
}

/** The cues of a WebVTT file: [{ start (s), text }]. */
function vttCues(text) {
  const time = (h, m, s) => Number(h || 0) * 3600 + Number(m) * 60 + Number(s);
  return [...text.replace(/\r/g, '').matchAll(/(?:(\d+):)?(\d\d):(\d\d(?:\.\d+)?) --> [^\n]+\n([^\n]+(?:\n[^\n]+)*)/g)]
    .map((m) => ({ start: time(m[1], m[2], m[3]), text: m[4].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() }));
}

/** "Your first match" (manifest id first-match): its files checked, its chapters per language. null without it. */
function loadFirstMatch(v) {
  if (!v) return null;
  for (const lang of LANGS) {
    if (!v.title?.[lang]) throw new Error(`support/videos/manifest.json: ${FIRST_MATCH} has no ${lang} title`);
    if (!v.chapters?.[lang]) throw new Error(`support/videos/manifest.json: ${FIRST_MATCH} has no ${lang} chapters`);
  }
  const files = [v.file, v.poster, ...Object.values(v.tracks || {}), ...Object.values(v.chapters)];
  for (const f of files) {
    const p = join(HERE, 'videos', f);
    if (!existsSync(p)) throw new Error(`support/videos/${f} is missing`);
    const size = statSync(p).size;
    if (size > MAX_ASSET_BYTES) throw new Error(`support/videos/${f}: ${size} bytes, Cloudflare Pages takes at most 25 MiB`);
    if (f === v.file && size > FIRST_MATCH_TARGET_BYTES) console.warn(`WARNING: support/videos/${f} is over 24 MB`);
  }
  const chapterList = {};
  for (const lang of LANGS) {
    chapterList[lang] = vttCues(readFileSync(join(HERE, 'videos', v.chapters[lang]), 'utf8'));
    if (!chapterList[lang].length) throw new Error(`support/videos/${v.chapters[lang]}: no chapters`);
  }
  return { ...v, files, chapterList, size: jpegSize(readFileSync(join(HERE, 'videos', v.poster))) || { width: 1280, height: 800 } };
}

// ---------- page ----------

function videoHtml(section, v, lang, ui, first) {
  const base = `${VIDEO_URL}/`;
  // The page's language first and on by default; every track is labelled in its own language.
  // A chapters track (first-match) for players that offer one.
  const tracks = [lang, ...LANGS.filter((l) => l !== lang)]
    .filter((l) => v.tracks?.[l])
    .map((l) => `<track kind="subtitles" srclang="${l}" label="${esc(UI[l].name)}" src="${base}${esc(v.tracks[l])}"${l === lang ? ' default' : ''}>`)
    .concat(v.chapters?.[lang] ? [`<track kind="chapters" srclang="${lang}" label="${esc(ui.firstMatch.chapters)}" src="${base}${esc(v.chapters[lang])}" default>`] : [])
    .join('\n            ');
  // Posters load when the section comes near (support.js); the first one at once
  const poster = first ? `poster="${base}${esc(v.poster)}"` : `data-poster="${base}${esc(v.poster)}"`;
  const version = v.appVersion ? `<span>${t(fill(ui.recorded, { version: v.appVersion }), lang)}</span>` : '';
  return `<figure class="help-video">
          <video controls preload="none" playsinline width="${v.size.width}" height="${v.size.height}" ${poster} aria-label="${esc(fill(ui.video, { section: section.title[lang] }))}">
            <source src="${base}${esc(v.file)}" type="video/mp4">
            ${tracks}
          </video>
          <figcaption><span class="chip">${icon('clapperboard')}${duration(v.durationSec)}</span>${version}</figcaption>
        </figure>`;
}

/**
 * "Your first match": the video and its chapters (each one starts the video
 * there, support.js; without JavaScript the list still names them and the
 * player's own chapters track has them).
 */
function firstMatchHtml(v, lang, ui) {
  const title = v.title[lang];
  const chapters = v.chapterList[lang]
    .map((c, i) => `<li><a class="chapter" href="#${FIRST_MATCH}" data-seek="${c.start.toFixed(1)}" aria-label="${esc(fill(typo(ui.firstMatch.jump, lang), { chapter: typo(c.text, lang), time: duration(c.start) }))}">`
      + `<span class="chapter-n">${i + 1}</span><span class="chapter-title">${t(c.text, lang)}</span><span class="chapter-time">${duration(c.start)}</span></a></li>`)
    .join('\n            ');
  return `<section class="card help-section first-match" id="${FIRST_MATCH}" aria-labelledby="${FIRST_MATCH}-title">
        <div class="help-head">
          <h2 id="${FIRST_MATCH}-title">${t(title, lang)}</h2>
        </div>
        <p class="first-match-lead">${prose(fill(ui.firstMatch.lead, { title }), lang)}</p>
        ${videoHtml({ title: v.title }, v, lang, ui, true)}
        <div class="help-qa">
        <h3 class="faq-title">${t(ui.firstMatch.chapters, lang)}</h3>
        <ol class="chapter-list">
            ${chapters}
        </ol>
        </div>
      </section>`;
}

function sectionHtml(section, v, lang, ui, first) {
  const title = section.title[lang];
  const item = (f) => `<details class="faq-item" id="q-${esc(section.id)}-${esc(f.id)}">
            <summary><span>${t(f.question[lang], lang)}</span>${icon('chevron-down', 'faq-chevron')}</summary>
            <p>${richText(f.answer[lang], lang)}</p>
          </details>`;
  // Without a video the questions get two columns on wide screens
  // (support.css): one half of the list in each, in order, so opening an
  // answer never moves questions from one column to the other
  const half = Math.ceil(section.faq.length / 2);
  const faq = v
    ? section.faq.map(item).join('\n          ')
    : [section.faq.slice(0, half), section.faq.slice(half)]
      .filter((col) => col.length)
      .map((col) => `<div class="faq-col">
          ${col.map(item).join('\n          ')}
          </div>`)
      .join('\n          ');
  const screens = [...new Set((section.screens || []).map((s) => s.name?.[lang]).filter(Boolean))];
  const inApp = screens.length
    ? `\n        <p class="help-screens">${icon('circle-help')}<span>${t(ui.inApp, lang)} ${screens.map((n) => `<strong>${t(n, lang)}</strong>`).join(', ')}</span></p>`
    : '';
  return `<section class="card help-section" id="${esc(section.id)}" aria-labelledby="${esc(section.id)}-title" data-help-section>
        <div class="help-head">
          <h2 id="${esc(section.id)}-title">${t(title, lang)}</h2>
          <a class="btn btn-ghost btn-sm" href="#contact" data-area="${esc(section.id)}">${icon('message-circle-question-mark')}${t(ui.ask, lang)}</a>
        </div>
        ${v ? videoHtml(section, v, lang, ui, first) : ''}
        <div class="help-qa">
        <h3 class="faq-title">${t(ui.questions, lang)}</h3>
        <div class="faq">
          ${faq}
        </div>${inApp}
        </div>
      </section>`;
}

function guidesHtml(lang, ui) {
  const guideRows = GUIDES.filter((g) => g.everyPage || g.docLang === lang).map((g) => {
    const size = statSync(join(ROOT, g.src)).size;
    const meta = `PDF · ${ui.docLang[g.docLang]} · ${megabytes(size, lang)}`;
    return `<li>
              <a class="row" href="${GUIDE_URL}/${g.file}" hreflang="${g.docLang}" type="application/pdf">
                <span class="row-icon">${icon('file-text')}</span>
                <span class="row-body">
                  <span class="row-title">${t(ui.guides[g.key].title, lang)} <span class="row-host">${t(meta, lang)}</span></span>
                  <span class="row-desc">${prose(ui.guides[g.key].desc, lang)}</span>
                </span>
                ${icon('download', 'row-go')}
              </a>
            </li>`;
  }).join('\n            ');
  // The test match dictation lives in the app (app.openvolley.app/dictate): video + step list in DE/EN
  const dictation = `<li>
              <a class="row" href="${DICTATION_URL}">
                <span class="row-icon">${icon('list-video')}</span>
                <span class="row-body">
                  <span class="row-title">${t(ui.guides.dictation.title, lang)} <span class="row-host">app.openvolley.app</span></span>
                  <span class="row-desc">${t(ui.guides.dictation.desc, lang)}</span>
                </span>
                ${icon('external-link', 'row-go')}
              </a>
            </li>`;
  const downloads = DOWNLOADS.map((d) => `<a class="btn btn-ghost btn-sm" href="${d.href}">${icon(d.icon)}${d.label}</a>`).join('\n            ');
  const apps = APPS.map((a) => {
    const app = ui.apps[a.key];
    const guide = a.guide && GUIDES.find((g) => g.key === a.guide && g.docLang === lang);
    const guideLink = guide && ui.guideLink
      ? `<a href="${GUIDE_URL}/${guide.file}" hreflang="${guide.docLang}" type="application/pdf">${t(ui.guideLink, lang)}</a>`
      : '';
    return `<li class="app-row">
              <span class="row-icon">${icon(a.icon)}</span>
              <span class="row-body">
                <span class="row-title">${t(app.title, lang)}</span>
                <span class="row-desc">${t(app.desc, lang)}</span>
                <span class="app-links"><a href="https://${a.host}">${a.host}</a><a href="#${a.section}">${t(ui.help, lang)}</a>${guideLink}</span>
              </span>
            </li>`;
  }).join('\n            ');
  return `<section class="section support-block" id="guides" aria-labelledby="guides-title">
        <div class="section-head">
          <p class="eyebrow">${t(ui.guidesButton, lang)}</p>
          <h2 id="guides-title">${t(ui.guidesTitle, lang)}</h2>
          <p class="section-lead">${t(ui.guidesLead, lang)}</p>
        </div>
        <div class="card guide-list">
          <ul class="rows">
            ${guideRows}
            ${dictation}
          </ul>
        </div>
        <div class="card downloads-card">
          <h3>${t(ui.downloadsTitle, lang)}</h3>
          <p>${prose(ui.downloadsLead, lang).replace('get.openvolley.app', '<a href="https://get.openvolley.app">get.openvolley.app</a>')}</p>
          <div class="actions">
            ${downloads}
          </div>
        </div>
        <div class="card">
          <h3 class="card-title">${t(ui.whichTitle, lang)}</h3>
          <ul class="app-rows">
            ${apps}
          </ul>
        </div>
      </section>`;
}

function contactHtml(sections, lang, ui) {
  const f = ui.form;
  const optional = `<span class="optional">(${t(f.optional, lang)})</span>`;
  const mail = `<a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>`;
  const types = Object.entries(f.types).map(([v, label]) => `<option value="${v}">${t(label, lang)}</option>`).join('');
  const areas = sections.map((s) => `<option value="${esc(s.id)}">${t(s.title[lang], lang)}</option>`).join('') + `<option value="other">${t(f.other, lang)}</option>`;
  const supportTypes = Object.entries(f.supportTypes)
    .map(([v, label]) => `<label class="choice"><input type="radio" name="supportType" value="${v}"><span>${t(label, lang)}</span></label>`)
    .join('\n                ');
  const severities = Object.entries(f.severities).map(([v, label]) => `<option value="${v}">${t(label, lang)}</option>`).join('');
  const accept = 'image/*,.pdf,.txt,.log,.csv,.json,.ndjson';
  const consent = fill(t(f.consent, lang), { email: mail, privacy: `<a href="${privacySupportHref(lang)}">${t(f.privacy, lang)}</a>` });
  // No action and Send disabled: support.js enables Send and posts to config.api. Without
  // JavaScript nothing can be posted (the backend's JSON never shows); the noscript line
  // gives the address. Severity: for a bug report only; matchRunning: for every type, as in the app.
  return `<section class="section support-block" id="contact" aria-labelledby="contact-title">
        <div class="section-head">
          <p class="eyebrow">${t(ui.contactEyebrow, lang)}</p>
          <h2 id="contact-title">${t(ui.contactTitle, lang)}</h2>
          <p class="section-lead">${fill(t(ui.contactLead, lang), { email: mail })}</p>
        </div>
        <div class="card contact-card">
          <form id="contact-form" class="contact-form" method="post" enctype="multipart/form-data" novalidate>
            <input type="hidden" name="source" value="website">
            <input type="hidden" name="language" value="${lang}">
            <div class="form-cols">
            <div class="form-col">
            <div class="field">
              <label for="cf-type">${t(f.type, lang)}</label>
              <select id="cf-type" name="contactType" required aria-describedby="cf-type-error">
                <option value="">${t(f.selectType, lang)}</option>${types}
              </select>
              <p class="field-error" id="cf-type-error" hidden></p>
            </div>
            <fieldset class="field" id="cf-support-type">
              <legend>${t(f.supportType, lang)} ${optional}</legend>
              <div class="choices">
                ${supportTypes}
              </div>
            </fieldset>
            <div class="field" id="cf-severity-field" hidden>
              <label for="cf-severity">${t(f.severity, lang)}</label>
              <select id="cf-severity" name="severity" required aria-describedby="cf-severity-error">
                <option value="">${t(f.selectSeverity, lang)}</option>${severities}
              </select>
              <p class="field-error" id="cf-severity-error" hidden></p>
            </div>
            <div class="field" id="cf-match-field" hidden>
              <div class="choices">
                <label class="choice"><input type="checkbox" id="cf-match" name="matchRunning" value="1" aria-describedby="cf-match-hint"><span>${t(f.matchRunning, lang)}</span></label>
              </div>
              <p class="field-hint" id="cf-match-hint">${t(f.matchRunningHint, lang)}</p>
            </div>
            <div class="field">
              <label for="cf-area">${t(f.area, lang)} ${optional}</label>
              <select id="cf-area" name="area">
                <option value="">${t(f.selectArea, lang)}</option>${areas}
              </select>
            </div>
            <div class="field">
              <label for="cf-email">${t(f.email, lang)}</label>
              <input id="cf-email" name="email" type="email" required autocomplete="email" inputmode="email" maxlength="254" placeholder="${esc(f.emailPlaceholder)}" aria-describedby="cf-email-error">
              <p class="field-error" id="cf-email-error" hidden></p>
            </div>
            </div>
            <div class="form-col">
            <div class="field">
              <label for="cf-message">${t(f.message, lang)}</label>
              <textarea id="cf-message" name="comments" required rows="6" maxlength="${MAX_COMMENTS}" placeholder="${esc(typo(f.messagePlaceholder, lang))}" aria-describedby="cf-message-hint cf-message-error"></textarea>
              <p class="field-hint" id="cf-message-hint">${t(f.messageHint, lang)}</p>
              <p class="field-error" id="cf-message-error" hidden></p>
            </div>
            <div class="field">
              <span class="label" id="cf-files-label">${t(f.attachments, lang)} ${optional}</span>
              <label class="btn btn-ghost btn-sm file-button">${icon('paperclip')}<span id="cf-files-button">${t(f.attach, lang)}</span><input id="cf-files" name="files" type="file" multiple accept="${accept}" aria-labelledby="cf-files-label cf-files-button" aria-describedby="cf-files-hint cf-files-error"></label>
              <ul class="file-list" id="cf-file-list" hidden></ul>
              <p class="field-hint" id="cf-files-hint">${t(fill(f.attachHint, { max: MAX_FILES, mb: MAX_FILES_MB }), lang)}</p>
              <p class="field-error" id="cf-files-error" hidden></p>
            </div>
            </div>
            </div>
            <div class="hp" aria-hidden="true">
              <label for="cf-website">${t(f.honeypot, lang)}</label>
              <input id="cf-website" name="website" type="text" tabindex="-1" autocomplete="off">
            </div>
            <p class="consent">${consent}</p>
            <div class="form-alert" id="cf-alert" role="alert" hidden></div>
            <div class="form-actions">
              <button class="btn btn-primary" type="submit" id="cf-send" disabled>${icon('send')}<span>${t(f.send, lang)}</span></button>
            </div>
            <noscript><p class="field-hint">${fill(t(f.noscript, lang), { email: mail })}</p></noscript>
          </form>
          <div class="form-done" id="cf-done" tabindex="-1" hidden>
            ${icon('circle-check', 'done-icon')}
            <h3 id="cf-done-title"></h3>
            <p id="cf-done-text"></p>
            <p id="cf-done-reply" class="field-hint"></p>
            <button class="btn btn-ghost btn-sm" type="button" id="cf-again"></button>
          </div>
        </div>
      </section>`;
}

function page(lang, data, { entry = false } = {}) {
  const ui = UI[lang];
  const { help, videos, firstMatch } = data;
  const url = SITE + ROUTES[lang];
  const alternates = LANGS.map((l) => `  <link rel="alternate" hreflang="${l}" href="${SITE}${ROUTES[l]}">`).join('\n');
  const switcher = LANGS.map((l) => {
    const cur = l === lang ? ' aria-current="page"' : '';
    return `<a href="${ROUTES[l]}" lang="${l}" hreflang="${l}" title="${UI[l].name}"${cur}>${l.toUpperCase()}</a>`;
  }).join('');
  const groups = sectionGroups(help);
  const toc = [
    ...(firstMatch ? [`<li><a href="#${FIRST_MATCH}">${t(firstMatch.title[lang], lang)}</a></li>`] : []),
    ...groups.map((g) => `<li class="toc-sep toc-group"><a class="toc-group-title" href="#group-${g.id}">${t(g.title[lang], lang)}</a>
            <ol>
              ${g.list.map((s) => `<li><a href="#${esc(s.id)}">${t(s.title[lang], lang)}</a></li>`).join('\n              ')}
            </ol>
          </li>`),
    `<li class="toc-sep"><a href="#guides">${t(ui.guidesTitle, lang)}</a></li>`,
    `<li><a href="#contact">${t(ui.contactTitle, lang)}</a></li>`,
  ].join('\n          ');
  const sections = groups.map((g, gi) => `<section class="help-group" id="group-${g.id}" aria-labelledby="group-${g.id}-title">
        <h2 class="group-title" id="group-${g.id}-title">${t(g.title[lang], lang)}</h2>
        ${g.list.map((s, i) => sectionHtml(s, videos.get(s.id), lang, ui, gi === 0 && i === 0)).join('\n\n        ')}
      </section>`).join('\n\n      ');
  // What support.js needs: its texts, the limits and where the form goes
  const config = {
    lang,
    api: CONTACT_API,
    email: CONTACT_EMAIL,
    maxFiles: MAX_FILES,
    maxFilesMb: MAX_FILES_MB,
    icons: { x: icon('x') },
    text: JSON.parse(JSON.stringify(ui.js), (k, v) => (typeof v === 'string' ? typo(v, lang) : v)),
  };

  return `<!DOCTYPE html>
<html lang="${lang}"${entry ? ' data-lang-entry="always"' : ''}>

<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(ui.title)} – OpenVolley</title>
  <meta name="description" content="${esc(typo(ui.description, lang))}">
  <meta name="theme-color" content="#e2001a">
  <meta name="color-scheme" content="light">
  <link rel="canonical" href="${url}">
${alternates}
  <link rel="alternate" hreflang="x-default" href="${SITE}${ENTRY}">
  <script src="/lang.js"></script>
  <link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">

  <meta property="og:type" content="website">
  <meta property="og:site_name" content="OpenVolley">
  <meta property="og:title" content="${esc(ui.title)} – OpenVolley">
  <meta property="og:description" content="${esc(typo(ui.description, lang))}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${SITE}/assets/brand/og-image.png">

  <link rel="preload" href="/assets/fonts/inter-latin-opsz-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/landing.css">
  <link rel="stylesheet" href="/legal.css">
  <link rel="stylesheet" href="/support.css">
  <script src="/support.js" defer></script>
</head>

<body class="support-page">
  <a class="skip-link" href="#main">${esc(ui.skip)}</a>

  ${headerHtml(lang, ui, switcher, 'support')}

  <main id="main" class="wrap support-main">
    <section class="card support-hero" aria-labelledby="support-title">
      <p class="eyebrow">${t(ui.eyebrow, lang)}</p>
      <h1 id="support-title">${t(ui.title, lang)}</h1>
      <p class="lead">${t(ui.lead, lang)}</p>
      <p class="start-callout">${icon('compass')}<span>${t(START[lang].prompt, lang)} <a href="${START_ROUTES[lang]}">${t(START[lang].promptLink, lang)}</a></span></p>
      <div class="search" role="search">
        <label class="sr-only" for="faq-search">${t(ui.search, lang)}</label>
        ${icon('search', 'search-icon')}
        <input id="faq-search" type="search" placeholder="${esc(typo(ui.searchPlaceholder, lang))}" autocomplete="off" spellcheck="false" enterkeyhint="search" aria-controls="help-sections">
      </div>
      <div class="actions">
        <a class="btn btn-primary" href="#contact">${icon('mail')}${t(ui.contactSupport, lang)}</a>
        <a class="btn btn-ghost" href="#guides">${icon('file-text')}${t(ui.guidesButton, lang)}</a>
      </div>
    </section>

    <div class="support-layout">
      <details class="card toc" open>
        <summary><span class="eyebrow">${esc(ui.contents)}</span>${icon('chevron-down', 'toc-chevron')}</summary>
        <ol>
          ${toc}
        </ol>
      </details>
      <script>if (!matchMedia('(min-width: 1024px)').matches) document.currentScript.previousElementSibling.open = false;</script>

      <div class="support-content">
      <p class="search-status" id="search-status" role="status"></p>

      ${firstMatch ? firstMatchHtml(firstMatch, lang, ui) : ''}

      <div class="help-sections" id="help-sections">
      ${sections}
      </div>

      ${guidesHtml(lang, ui)}

      ${contactHtml(help.sections, lang, ui)}
      </div>
    </div>
  </main>

  ${footerHtml(lang, ui)}

  <script type="application/json" id="support-config">${JSON.stringify(config).replace(/</g, '\\u003c')}</script>
</body>

</html>
`;
}

/** The top bar of the support and start pages: logo, the link to the other of the two, language switch. */
function headerHtml(lang, ui, switcher, current) {
  const links = [
    ['start', START_ROUTES, START[lang].nav],
    ['support', ROUTES, ui.help],
    ['info', INFO_ROUTES, INFO[lang].nav],
  ].filter(([page]) => page !== current).map(([, routes, label]) => `<a href="${routes[lang]}">${t(label, lang)}</a>`).join('');
  return `<header class="topbar">
    <div class="wrap">
      <a class="brand" href="/" aria-label="${esc(ui.home)}">
        <img src="/assets/brand/openvolley-lockup.svg" alt="OpenVolley" width="149" height="32" draggable="false">
      </a>
      <div class="topright">
        <nav class="topnav" aria-label="${esc(ui.contents)}">${links}</nav>
        <nav class="lang-switch" aria-label="${esc(ui.language)}">${switcher}</nav>
      </div>
    </div>
  </header>`;
}

function footerHtml(lang, ui) {
  return `<footer class="footer">
    <div class="wrap">
      <nav class="legal-links" aria-label="${esc(ui.legalNav)}">${legalLinksHtml(lang, null)}</nav>
      <p>OpenVolley · ${esc(ui.free)} <a href="https://github.com/Lucanepa/openvolley/blob/main/LICENSE">GPL-3.0</a> · <a href="https://github.com/Lucanepa/openvolley">${esc(ui.source)}</a></p>
      <p>Icons: <a href="https://lucide.dev">Lucide</a> (ISC) · Font: <a href="https://rsms.me/inter/">Inter</a> (SIL OFL 1.1)</p>
    </div>
  </footer>`;
}

/**
 * The "Get started" page: what OpenVolley is, then seven steps, each with one
 * action that links to what exists (the app, the tour in it, the first-match
 * video and the dictation, the day-one guides, the Quick guide, the help).
 */
function startPage(lang, data, { entry = false } = {}) {
  const ui = UI[lang];
  const st = START[lang];
  const url = SITE + START_ROUTES[lang];
  const alternates = LANGS.map((l) => `  <link rel="alternate" hreflang="${l}" href="${SITE}${START_ROUTES[l]}">`).join('\n');
  const switcher = LANGS.map((l) => {
    const cur = l === lang ? ' aria-current="page"' : '';
    return `<a href="${START_ROUTES[l]}" lang="${l}" hreflang="${l}" title="${UI[l].name}"${cur}>${l.toUpperCase()}</a>`;
  }).join('');
  const fm = data.firstMatch;
  const guideOf = (key) => GUIDES.find((g) => g.key === key && g.docLang === lang) || GUIDES.find((g) => g.key === key && g.docLang === 'en');
  const pdfRow = (key, title, desc) => {
    const g = guideOf(key);
    const meta = `${st.pdf} · ${ui.docLang[g.docLang]}`;
    return `<a class="row role" href="${GUIDE_URL}/${g.file}" hreflang="${g.docLang}" type="application/pdf">
                <span class="row-icon">${icon('file-text')}</span>
                <span class="row-body">
                  <span class="row-title">${t(title, lang)} <span class="row-host">${t(meta, lang)}</span></span>
                  <span class="row-desc">${prose(desc, lang)}</span>
                </span>
                ${icon('download', 'row-go')}
              </a>`;
  };
  const btn = (href, label, ic, kind = 'ghost', size = '') => `<a class="btn btn-${kind}${size ? ` btn-${size}` : ''}" href="${href}">${icon(ic)}${t(label, lang)}</a>`;
  const install = [...DOWNLOADS, { label: st.iphone, href: IOS_URL, icon: 'smartphone' }]
    .map((d) => btn(d.href, d.label, d.icon, 'ghost', 'sm')).join('\n            ');
  const steps = [
    { id: 'app', icon: 'rocket', body: `<div class="actions">
            ${btn('https://app.openvolley.app', st.openApp, 'arrow-right', 'primary')}
          </div>
          <p class="start-sub">${t(st.install, lang)}</p>
          <div class="actions">
            ${install}
          </div>` },
    { id: 'tour', icon: 'route', body: `<div class="actions">${btn('https://app.openvolley.app', st.openApp, 'arrow-up-right')}</div>` },
    { id: 'video', icon: 'clapperboard', time: fm && duration(fm.durationSec), body: `<div class="actions">${btn(`${ROUTES[lang]}#${FIRST_MATCH}`, st.watchVideo, 'play')}</div>` },
    { id: 'dictation', icon: 'list-video', text: ui.guides.dictation.desc, body: `<div class="actions">${btn(DICTATION_URL, st.openDictation, 'arrow-up-right')}</div>` },
    { id: 'role', icon: 'users', wide: true, body: `<div class="role-grid">
            ${['scorers', 'clubs', 'referees', 'localServer'].map((k) => pdfRow(k, st.roles[k].title, st.roles[k].desc)).join('\n            ')}
          </div>` },
    { id: 'ready', icon: 'wifi-off', body: `<div class="actions">
            ${btn(`${GUIDE_URL}/${guideOf('quick').file}`, `${st.quickGuide} (${st.pdf})`, 'download')}
            ${btn(`${ROUTES[lang]}#q-sync-offline-prepare`, st.howToPrepare, 'arrow-right')}
          </div>` },
    { id: 'help', icon: 'life-buoy', body: `<div class="actions">
            ${btn(ROUTES[lang], st.helpPage, 'circle-help')}
            ${btn(`${ROUTES[lang]}#contact`, st.contact, 'mail')}
          </div>` },
  ];
  const stepsHtml = steps.map((s, i) => {
    const text = (s.text || st.steps[s.id].text).replace('{time}', s.time || '');
    return `<li class="card start-step${s.wide ? ' start-wide' : ''}" id="step-${s.id}" aria-labelledby="step-${s.id}-title">
          <div class="start-head">
            <span class="step-n" aria-hidden="true">${i + 1}</span>
            <h2 id="step-${s.id}-title"><span class="sr-only">${t(fill(st.step, { n: i + 1 }), lang)}: </span>${t(st.steps[s.id].title, lang)}</h2>
            ${s.time ? `<span class="chip">${icon('clapperboard')}${s.time}</span>` : ''}
          </div>
          <p class="start-text">${prose(text, lang)}</p>
          ${s.body}
        </li>`;
  }).join('\n        ');

  return `<!DOCTYPE html>
<html lang="${lang}"${entry ? ' data-lang-entry="always"' : ''}>

<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(st.title)} – OpenVolley</title>
  <meta name="description" content="${esc(typo(st.description, lang))}">
  <meta name="theme-color" content="#e2001a">
  <meta name="color-scheme" content="light">
  <link rel="canonical" href="${url}">
${alternates}
  <link rel="alternate" hreflang="x-default" href="${SITE}${START_ENTRY}">
  <script src="/lang.js"></script>
  <link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">

  <meta property="og:type" content="website">
  <meta property="og:site_name" content="OpenVolley">
  <meta property="og:title" content="${esc(st.title)} – OpenVolley">
  <meta property="og:description" content="${esc(typo(st.description, lang))}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${SITE}/assets/brand/og-image.png">

  <link rel="preload" href="/assets/fonts/inter-latin-opsz-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/landing.css">
  <link rel="stylesheet" href="/legal.css">
  <link rel="stylesheet" href="/support.css">
</head>

<body class="support-page start-page">
  <a class="skip-link" href="#main">${esc(ui.skip)}</a>

  ${headerHtml(lang, ui, switcher, 'start')}

  <main id="main" class="wrap support-main">
    <section class="card support-hero" aria-labelledby="start-title">
      <p class="eyebrow">${t(st.eyebrow, lang)}</p>
      <h1 id="start-title">${t(st.h1, lang)}</h1>
      <p class="lead">${prose(st.lead, lang)}</p>
      <p class="start-callout">${icon('user-round-check')}<span>${prose(st.noAccount, lang)}</span></p>
      <div class="actions">
        ${btn('https://app.openvolley.app', st.openApp, 'arrow-right', 'primary')}
        ${fm ? btn(`${ROUTES[lang]}#${FIRST_MATCH}`, st.watch, 'play') : ''}
      </div>
    </section>

    <ol class="start-steps" aria-label="${esc(st.stepsLabel)}">
        ${stepsHtml}
    </ol>
  </main>

  ${footerHtml(lang, ui)}
</body>

</html>
`;
}

/** A published file of `dir` for the offline list: its name, size and SHA-256 (hex). */
/**
 * The notice board: the important links (cards), then the news, newest first.
 * Entries from info/info.json; an entry whose "until" has passed is left out,
 * and support.js hides the ones that pass while the page stays open.
 */
function infoPage(lang, info, { entry = false, now = Date.now() } = {}) {
  const ui = UI[lang];
  const w = INFO[lang];
  const url = SITE + INFO_ROUTES[lang];
  const alternates = LANGS.map((l) => `  <link rel="alternate" hreflang="${l}" href="${SITE}${INFO_ROUTES[l]}">`).join('\n');
  const switcher = LANGS.map((l) => {
    const cur = l === lang ? ' aria-current="page"' : '';
    return `<a href="${INFO_ROUTES[l]}" lang="${l}" hreflang="${l}" title="${UI[l].name}"${cur}>${l.toUpperCase()}</a>`;
  }).join('');
  const resolve = (href) => href.replace('{support}', ROUTES[lang]).replace('{start}', START_ROUTES[lang]).replace('{reliability}', RELIABILITY_ROUTES[lang]);
  const btn = (href, label, ic) => `<a class="btn btn-ghost btn-sm" href="${esc(resolve(href))}">${icon(ic)}${t(label, lang)}</a>`;
  const card = (e) => {
    const text = fill(e.text[lang], { when: e.at ? whenText(e.at, lang) : '' });
    const actions = [
      ...(e.downloads ? [...DOWNLOADS, { label: START[lang].iphone, href: IOS_URL, icon: 'smartphone' }] : []),
      ...(e.actions || []),
    ].map((a) => btn(a.href, a.label[lang] ?? a.label, a.icon));
    return `<li class="card info-card" id="link-${e.id}"${e.until ? ` data-until="${e.until}"` : ''}>
          ${e.kicker ? `<p class="info-kicker">${t(e.kicker[lang], lang)}</p>` : ''}
          <h3 class="info-title">${t(e.title[lang], lang)}</h3>
          <p class="info-text">${prose(text, lang)}</p>
          <div class="actions">${actions.join('')}</div>
        </li>`;
  };
  const post = (p) => {
    const text = p.text ? `<p class="news-text">${prose(fill(p.text[lang], { when: p.at ? whenText(p.at, lang) : '' }), lang)}</p>` : '';
    const points = p.items ? `<ul class="news-points">${p.items[lang].map((i) => `<li>${prose(i, lang)}</li>`).join('')}</ul>` : '';
    const note = p.note ? `<p class="news-note">${prose(p.note[lang], lang)}</p>` : '';
    return `<li class="card news-item" id="post-${p.id}"${p.until ? ` data-until="${p.until}"` : ''}>
          <div class="news-head">
            <time class="news-date" datetime="${p.date}">${t(dateText(p.date, lang), lang)}</time>
            <span class="chip">${t(w.kinds[p.kind], lang)}</span>
          </div>
          <h3 class="news-title">${t(p.title[lang], lang)}</h3>
          ${text}${points}${note}
        </li>`;
  };
  const links = visibleEntries(info.links, now).map(card).join('\n          ');
  const posts = visibleEntries(newestFirst(info.posts), now).map(post).join('\n          ');
  return `<!DOCTYPE html>
<html lang="${lang}"${entry ? ' data-lang-entry="always"' : ''}>

<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(w.title)} – OpenVolley</title>
  <meta name="description" content="${esc(typo(w.description, lang))}">
  <meta name="theme-color" content="#e2001a">
  <meta name="color-scheme" content="light">
  <link rel="canonical" href="${url}">
${alternates}
  <link rel="alternate" hreflang="x-default" href="${SITE}${INFO_ENTRY}">
  <script src="/lang.js"></script>
  <link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">

  <meta property="og:type" content="website">
  <meta property="og:site_name" content="OpenVolley">
  <meta property="og:title" content="${esc(w.title)} – OpenVolley">
  <meta property="og:description" content="${esc(typo(w.description, lang))}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${SITE}/assets/brand/og-image.png">

  <link rel="preload" href="/assets/fonts/inter-latin-opsz-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/landing.css">
  <link rel="stylesheet" href="/legal.css">
  <link rel="stylesheet" href="/support.css">
</head>

<body class="support-page info-page">
  <a class="skip-link" href="#main">${esc(ui.skip)}</a>

  ${headerHtml(lang, ui, switcher, 'info')}

  <main id="main" class="wrap support-main">
    <section class="card support-hero" aria-labelledby="info-title">
      <p class="eyebrow">${t(w.eyebrow, lang)}</p>
      <h1 id="info-title">${t(w.title, lang)}</h1>
      <p class="lead">${prose(w.lead, lang)}</p>
    </section>

    <section class="info-section" aria-labelledby="links-title">
      <h2 id="links-title">${t(w.linksTitle, lang)}</h2>
      <ul class="info-cards">
          ${links}
      </ul>
    </section>

    <section class="info-section" aria-labelledby="news-title">
      <h2 id="news-title">${t(w.newsTitle, lang)}</h2>
      <ol class="news-list" aria-labelledby="news-title">
          ${posts}
      </ol>
    </section>
  </main>

  ${footerHtml(lang, ui)}
  <script src="/support.js" defer></script>
</body>

</html>
`;
}

/**
 * "Can you rely on OpenVolley?": the words in support/reliability.mjs, one card
 * per point (offline, goal, status, load test, data, trouble, who is behind it).
 * {terms}, {privacy} and {imprint} in the links are the language's legal pages.
 */
function reliabilityPage(lang, { entry = false } = {}) {
  const ui = UI[lang];
  const w = RELIABILITY[lang];
  const url = SITE + RELIABILITY_ROUTES[lang];
  const alternates = LANGS.map((l) => `  <link rel="alternate" hreflang="${l}" href="${SITE}${RELIABILITY_ROUTES[l]}">`).join('\n');
  const switcher = LANGS.map((l) => {
    const cur = l === lang ? ' aria-current="page"' : '';
    return `<a href="${RELIABILITY_ROUTES[l]}" lang="${l}" hreflang="${l}" title="${UI[l].name}"${cur}>${l.toUpperCase()}</a>`;
  }).join('');
  const legal = LEGAL_ROUTES[lang];
  const resolve = (href) => href.replace('{terms}', legal.terms).replace('{privacy}', legal.privacy).replace('{imprint}', legal.impressum);
  const btn = (a) => `<a class="btn btn-ghost btn-sm" href="${esc(resolve(a.href))}">${icon(a.icon)}${t(a.label, lang)}</a>`;
  const card = (c) => {
    const lists = (c.lists || []).map((l) => `<p class="news-note">${prose(l.lead, lang)}</p>
          <ul class="news-points">${l.items.map((x) => `<li>${prose(x, lang)}</li>`).join('')}</ul>`).join('\n          ');
    return `<li class="card info-card" id="${c.id}">
          <h2 class="info-title" id="${c.id}-title">${t(c.title, lang)}</h2>
          <p class="info-text">${prose(c.text, lang)}</p>
          ${lists}
          ${c.more ? `<p class="info-text">${prose(c.more, lang)}</p>` : ''}
          ${c.note ? `<p class="news-note">${prose(c.note, lang)}</p>` : ''}
          ${c.actions ? `<div class="actions">${c.actions.map(btn).join('')}</div>` : ''}
        </li>`;
  };
  return `<!DOCTYPE html>
<html lang="${lang}"${entry ? ' data-lang-entry="always"' : ''}>

<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(typo(w.title, lang))} – OpenVolley</title>
  <meta name="description" content="${esc(typo(w.description, lang))}">
  <meta name="theme-color" content="#e2001a">
  <meta name="color-scheme" content="light">
  <link rel="canonical" href="${url}">
${alternates}
  <link rel="alternate" hreflang="x-default" href="${SITE}${RELIABILITY_ENTRY}">
  <script src="/lang.js"></script>
  <link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">

  <meta property="og:type" content="website">
  <meta property="og:site_name" content="OpenVolley">
  <meta property="og:title" content="${esc(typo(w.title, lang))} – OpenVolley">
  <meta property="og:description" content="${esc(typo(w.description, lang))}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${SITE}/assets/brand/og-image.png">

  <link rel="preload" href="/assets/fonts/inter-latin-opsz-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/landing.css">
  <link rel="stylesheet" href="/legal.css">
  <link rel="stylesheet" href="/support.css">
</head>

<body class="support-page info-page">
  <a class="skip-link" href="#main">${esc(ui.skip)}</a>

  ${headerHtml(lang, ui, switcher, 'reliability')}

  <main id="main" class="wrap support-main">
    <section class="card support-hero" aria-labelledby="reliability-title">
      <p class="eyebrow">${t(w.eyebrow, lang)}</p>
      <h1 id="reliability-title">${t(w.title, lang)}</h1>
      <p class="lead">${prose(w.lead, lang)}</p>
    </section>

    <section class="info-section" aria-label="${esc(typo(w.title, lang))}">
      <ol class="info-cards">
          ${w.cards.map(card).join('\n          ')}
      </ol>
    </section>
  </main>

  ${footerHtml(lang, ui)}
</body>

</html>
`;
}

function offlineFile(dir, file) {
  const buf = readFileSync(join(dir, file));
  return { file, bytes: buf.length, sha256: createHash('sha256').update(buf).digest('hex') };
}

/**
 * /support/offline.json: what the app's "Prepare for offline" saves on a
 * device (openvolley repository, escoresheet/frontend/src/lib/helpFiles.js):
 * every guide of GUIDES in each of its languages, and every published video
 * with its poster and subtitles, each with its size and SHA-256. The app
 * downloads only the files whose SHA-256 changed and checks each download
 * against it. File names only: the guides are under /support/guides/, the
 * videos under /support/videos/. No dates in it, so it changes only when a
 * file does. Read from other origins (the app and its Android, iOS and
 * desktop apps): see _headers.
 */
function offlineManifest(data) {
  const guides = [];
  for (const g of GUIDES) {
    let entry = guides.find((x) => x.key === g.key);
    if (!entry) {
      // its title in each page language that has one (the fr and it pages
      // list only the Quick guide: the app shows the others' English title)
      const title = Object.fromEntries(LANGS.map((l) => [l, UI[l].guides?.[g.key]?.title]).filter(([, v]) => v));
      if (!title.en) throw new Error(`support/build.mjs: guide "${g.key}" has no en title`);
      entry = { key: g.key, title, files: {} };
      guides.push(entry);
    }
    entry.files[g.docLang] = offlineFile(join(ROOT, dirname(g.src)), g.file);
  }
  const dir = join(HERE, 'videos');
  const videos = [];
  for (const v of data.videos.values()) {
    const published = v.id === FIRST_MATCH ? data.firstMatch : (v.files ? v : null);
    if (!published) continue;
    videos.push({
      id: v.id,
      title: v.title,
      durationSec: v.durationSec,
      width: published.size?.width || null,
      height: published.size?.height || null,
      video: offlineFile(dir, v.file),
      poster: offlineFile(dir, v.poster),
      tracks: Object.fromEntries(Object.entries(v.tracks || {}).map(([l, f]) => [l, offlineFile(dir, f)])),
    });
  }
  return { version: 1, guides, videos };
}

function build() {
  const data = loadData();

  for (const lang of LANGS) {
    const outFile = join(OUT, `${ROUTES[lang].slice(1)}.html`);
    mkdirSync(dirname(outFile), { recursive: true });
    writeFileSync(outFile, page(lang, data));
  }
  // the entry: German for a German reader, everyone else is sent on (canonical: the German page)
  writeFileSync(join(OUT, `${ENTRY.slice(1)}.html`), page('de', data, { entry: true }));

  // "Get started": /<lang>/start per language, /start the entry (German copy, as /support)
  for (const lang of LANGS) {
    const outFile = join(OUT, `${START_ROUTES[lang].slice(1)}.html`);
    mkdirSync(dirname(outFile), { recursive: true });
    writeFileSync(outFile, startPage(lang, data));
  }
  writeFileSync(join(OUT, `${START_ENTRY.slice(1)}.html`), startPage('de', data, { entry: true }));

  // The notice board: /<lang>/info per language, /info the entry (German copy, as /start)
  const info = JSON.parse(readFileSync(join(ROOT, 'info', 'info.json'), 'utf8'));
  for (const lang of LANGS) {
    const outFile = join(OUT, `${INFO_ROUTES[lang].slice(1)}.html`);
    mkdirSync(dirname(outFile), { recursive: true });
    writeFileSync(outFile, infoPage(lang, info));
  }
  writeFileSync(join(OUT, `${INFO_ENTRY.slice(1)}.html`), infoPage('de', info, { entry: true }));

  // "Can you rely on OpenVolley?": /<lang>/reliability per language, /reliability the entry (German copy, as /info)
  for (const lang of LANGS) {
    const outFile = join(OUT, `${RELIABILITY_ROUTES[lang].slice(1)}.html`);
    mkdirSync(dirname(outFile), { recursive: true });
    writeFileSync(outFile, reliabilityPage(lang));
  }
  writeFileSync(join(OUT, `${RELIABILITY_ENTRY.slice(1)}.html`), reliabilityPage('de', { entry: true }));

  // The videos at /support/videos/<id>.mp4 (the app streams them from there too)
  const videoDir = join(OUT, VIDEO_URL.slice(1));
  mkdirSync(videoDir, { recursive: true });
  let videoFiles = 0;
  for (const v of data.videos.values()) {
    for (const f of (v.id === FIRST_MATCH ? data.firstMatch?.files : v.files) || []) {
      copyFileSync(join(HERE, 'videos', f), join(videoDir, f));
      videoFiles++;
    }
  }

  if (GUIDES.length) {
    const guideDir = join(OUT, GUIDE_URL.slice(1));
    mkdirSync(guideDir, { recursive: true });
    for (const g of GUIDES) copyFileSync(join(ROOT, g.src), join(guideDir, g.file));
  }

  const offline = offlineManifest(data);
  writeFileSync(join(OUT, OFFLINE_URL.slice(1)), `${JSON.stringify(offline)}\n`);

  const questions = data.help.sections.reduce((n, s) => n + s.faq.length, 0);
  console.log(`Support pages: ${LANGS.length} written (${data.help.sections.length} sections, ${questions} questions, ${videoFiles} video files, ${GUIDES.length} guides).`);
  console.log(`Offline list ${OFFLINE_URL}: ${offline.guides.length} guides, ${offline.videos.length} videos.`);
}

build();
