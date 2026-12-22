# Notice board (/info)

`info.json` holds the "Important links" cards and the news. Every text has
de, en, fr and it (`npm test` fails when one is missing).

- **Add a post:** add an object to `posts`, newest first is not required (the page sorts by `date`).
  `date` is `YYYY-MM-DD`, `kind` is `version`, `announcement` or `course`, `title` and `text`
  (or `items`, a list of lines) in four languages. `note` is an optional bold line.
- **Add a dated entry (course):** give it `at` and `until` as ISO times with the zone,
  e.g. `2027-01-21T18:00:00+01:00`. `at` is shown as "Thursday 21 January 2027, 18:00 (Swiss time)"
  where the text has `{when}`. `until` decides when it leaves the page: the build skips it once
  it has passed, and support.js hides it in an open page. For a course, `until` is its start.
- **Links:** `actions` are buttons with `label` (per language) and `href`. `{support}` and `{start}`
  stand for the language's support and Get started pages.
- Build with `npm run build`; the page is written by `support/build.mjs` (`infoPage`), the words are in `support/info.mjs`.
