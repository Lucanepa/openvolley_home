# Support pages

`build.sh` runs `node support/build.mjs dist`, which writes the support page
in four languages and copies the videos (and the guide PDFs listed in
`GUIDES`: the Quick guide in en/de/fr/it). No dependencies beyond the site's own
(`lucide-static` for the icons).

| Language | Page |
|---|---|
| entry | /support |
| DE | /de/support |
| EN | /en/support |
| FR | /fr/support |
| IT | /it/support |

The sections are in groups (`GROUPS` in `build.mjs`: before the match, during
and after it, tablets and screens, devices, clubs and teams, more tools), with
the group's title above them (`#group-<id>`) and in the contents. A section the
app adds later goes to the last group until `GROUPS` names it (the build warns).

The page uses the whole window (`body.support-page`). From 1280px a section
shows its video beside its questions. The contents list marks the part being
read and scrolls with the page (`support.js`).

Each page has one section per help section of the app, with the anchor
`#<id>` (`home`, `setup`, `coin-toss`, `scoring`, `subs-timeouts`,
`sanctions`, `set-end`, `match-end`, `corrections`, `connections`, `referee`,
`bench`, `livescore`, `handover`, `sync-offline`, `install-updates`): the
video, the questions (`#q-<id>-<question>` opens one) and "Ask about this",
which opens the contact form with that area. Then the downloads, "Which app for
what" and the contact form.

Above the sections, "Your first match" (`#first-match`): the app's walkthrough
("?" › "Your first match", from Home to the match end on a test match) as one
long video, with its chapters. Each chapter in the list starts the video there
(`support.js`); the player also gets the chapters as a `kind="chapters"` track.

The app's "?" help links to `https://openvolley.app/support#<id>`. `/support`
is the entry: a copy of the German page (canonical `/de/support`) that sends
every visit, with or without `#<id>` (or `?lang=en|fr|it`), on to the reader's
language: the one they picked with the language switch, else the browser's.

## Get started page

`/start` (entry, a copy of the German page that sends the visit on to the
reader's language, as `/support`), `/de/start`, `/en/start`, `/fr/start`,
`/it/start`: seven steps for new people (open the app, the tour, "Your first
match", the dictation, the day-one guide for your role, Quick guide + "Prepare
for offline", help). `startPage()` in `build.mjs` renders it; the words are in
`start.mjs` (step texts only, the rest links to what exists; the French and
Italian role guides are the English PDFs, listed as such). The header link and
the callout in the support hero come from the same texts; the home page links
`/en/start` in its nav and hero.

## Files

| File | What | Served at |
|---|---|---|
| `help.json` | The questions and answers per section, in en/de/fr/it | (built into the pages) |
| `videos/<id>.mp4`, `<id>.jpg`, `<id>.<lang>.vtt` | One video per section, its poster and subtitles | /support/videos/ |
| `videos/manifest.json` | The videos: titles, length, size, app version | (read by the build) |
| `videos/first-match.mp4`, `.jpg`, `.<lang>.vtt`, `.chapters.<lang>.vtt` | "Your first match": the video, its poster, subtitles and chapters (manifest id `first-match`, no help section; `chapters` in its manifest entry) | /support/videos/ |
| `guides/openvolley-quick-guide-<lang>.pdf`, `GUIDES` in `build.mjs` | The Quick guide of 26.12.7 per language (built in the openvolley repository, `escoresheet/docs/guides/quick-guide`, invented names only); each page lists its own language's. The roll-out deck is the January plan and stays unlisted | /support/guides/ |
| `guides/openvolley-club-day-one-<lang>.pdf`, `guides/src/` | "Day one for clubs", for club managers, two pages in de and en (the fr and it pages list none). Sources are `guides/src/club-day-one-<lang>.html`; all guide pages share `guides/src/referee-day-one.css`. After a change run `bash support/guides/src/render.sh` (needs `npm ci` for the font and the hyphenation patterns, and google-chrome). The running text is justified; render.sh prints a copy with soft hyphens in the page's language (`guides/src/hyphenate.mjs`, rules in `hyphenate.mjs`), because headless Chrome on Linux does not hyphenate by itself | /support/guides/ |
| `guides/openvolley-referee-day-one-<lang>.pdf` | "eScoresheet for referees", de and en; sources `guides/src/referee-day-one-<lang>.html` + `.css`, printed by the same `render.sh` | /support/guides/ |
| `guides/openvolley-scorer-day-one-<lang>.pdf` | "Day one for scorers", one page in de and en; sources `guides/src/scorer-day-one-<lang>.html`. The scorers' day is only here; the club guide links to it | /support/guides/ |
| `guides/openvolley-local-server-<lang>.pdf` | "Tablets in the hall with the desktop app": the desktop app as the local server for the tablets (hall Wi-Fi, the laptop's own Wi-Fi, what happens without internet, troubleshooting), two pages in de and en; sources `guides/src/local-server-<lang>.html`, printed by the same `render.sh`. Listed with the guides and linked from the hall server row of "Which app for what" (`guide` in `APPS`) | /support/guides/ |
| `hyphenate.mjs` | Soft hyphens and a break after a slash between letters for the justified running text, in the page's language: the answers and descriptions at build time, the guides when printed. Quoted labels, links, addresses, numbers and names stay whole; the CSS says `hyphens: manual` | (built into the pages) |
| `../support.css`, `../support.js` | Style, search and contact form | /support.css, /support.js |
| (written by `build.mjs`) `offline.json` | What the app's "Prepare for offline" saves: the guides per language and the videos with posters and subtitles, each with its size and SHA-256 (see below) | /support/offline.json |
| `../_headers` | `Access-Control-Allow-Origin: *` on the guides, the videos and `offline.json` (the app reads them from its own origins), `no-cache` on `offline.json` | (Cloudflare Pages) |

## Offline in the app

The app's "Prepare for offline" (openvolley repository,
`escoresheet/frontend/src/lib/helpFiles.js`) saves the guides in the device's
language and, when switched on, the videos, so they open in the app's help
without internet. It reads which files there are from `/support/offline.json`,
which `build.mjs` (`offlineManifest`) writes on every build: each guide of
`GUIDES` per language with its English (and, where the page lists it, its
own) title, and each published video with its poster and subtitles, each
file with its size and SHA-256. The app downloads only files whose SHA-256
changed and checks every download against it. New or changed guides and
videos therefore reach the app with the next website deploy, no app release
needed; a renamed `GUIDES` key is a new guide for the app.

The app reads these files from its own origins (app.openvolley.app, and the
Android, iOS and desktop apps), so they must answer with
`Access-Control-Allow-Origin` (`_headers`: `*`, as Cloudflare Pages sends on
every file anyway; they are public and read without cookies).

The app streams the videos from `/support/videos/` too, so keep those names.
Cloudflare Pages takes files up to 25 MiB; the videos are made to stay under
6 MB each (the build stops above 25 MiB and warns above 6 MB). "Your first
match" is one long video: it warns above 24 MB.

## Updating

The texts come from the app (`escoresheet/frontend/src/components/help/` and
the `contextHelp.*` keys of its locales, openvolley repository). After a
change there:

```bash
# in the openvolley checkout
node escoresheet/frontend/scripts/export-help.mjs --out ../openvolley_home/support/help.json
```

The videos are recorded from the real app after a release, with the recorder
in `support-videos/tools/` (kept with the recordings, not in this
repository; its `README.md` says how; "Your first match" is the scene
`first-match`, recorded with `--only first-match`). Copy the results in:

```bash
cp <recordings>/*.mp4 <recordings>/*.jpg <recordings>/*.vtt <recordings>/manifest.json support/videos/
npm run build && npm run check:links
```

A section of `help.json` without a video in the manifest is built without
one (with a warning).

## The contact form

It posts `multipart/form-data` to `https://backend.openvolley.app/api/contact`
(`escoresheet/backend/lib/contact.js`), the same contract as the app's
Support & feedback dialog: `contactType`, `area` (a section id or `other`),
`supportType`, `severity` (1-4, asked for a bug report only, with the app's
labels), `email`, `comments`, `matchRunning=1` when "A match is running right
now" is ticked (any type, as in the app; the backend makes the ticket P1),
`source=website`, `language`, `platform=web`, `url`, `userAgent`,
`timestamp`, the honeypot `website` and up to 5 `files` (10 MB together). The
backend mails support@openvolley.app with Reply-To the user, which FreeScout
(support.openvolley.app) reads. support.js sends it; the form has no
`action` and its Send button is disabled until the script runs, so without
JavaScript nothing is posted and the page says to write to
support@openvolley.app.

## Reliability page (/reliability)

The words of "Can you rely on OpenVolley?" are in `support/reliability.mjs` (four languages, one object per language). `support/build.mjs` (`reliabilityPage`) renders them. Keep the facts in step with the app help and the privacy policy. The link to the page is in `info/info.json` (card "reliability") and in the footer (`legal/build.mjs`). Tests: `test/reliability.test.js`.
