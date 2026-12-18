// openvolley.app: the language of the pages. One script for every page;
// build.sh copies it to /lang.js and the page builders load it in the head.
//
// The first visit is detected only on a language-neutral entry page, marked
// <html data-lang-entry>:
//   "always" (home): the saved choice, else the first of navigator.languages
//     whose base language is de, fr, it or en (else en), opens that page's
//     hreflang alternate in that language when the page has one.
//   "hash" (/support, where the app's "?" links land as /support#scoring): the
//     same, only with a #hash or ?lang=xx in the URL.
// Pages of one language (/de/..., /en/..., any explicit URL) are never
// redirected. Nothing is decided from the IP or the User-Agent: crawlers see
// every language through the hreflang alternates.
// ?lang=xx on an entry page wins and is remembered. The switcher (.lang-switch)
// remembers its choice too. The choice is kept in localStorage under "ov-lang"
// (openvolley.app is one origin, so every page shares it); the old support key
// "ov-support-lang" is still read. Storage off: no memory, detection still works.
(function (root) {
  'use strict';
  var LANGS = ['de', 'fr', 'it', 'en'];
  var KEY = 'ov-lang';
  var OLD_KEY = 'ov-support-lang';

  function valid(lang) {
    return LANGS.indexOf(lang) !== -1 ? lang : '';
  }

  // The first language of the list whose base language we have; en otherwise.
  function detect(languages) {
    for (var i = 0; languages && i < languages.length; i++) {
      var base = String(languages[i] || '').split(/[-_]/)[0].toLowerCase();
      if (LANGS.indexOf(base) !== -1) return base;
    }
    return 'en';
  }

  function stored(storage) {
    try {
      return valid(storage.getItem(KEY) || storage.getItem(OLD_KEY) || '');
    } catch (e) {
      return '';
    }
  }

  function remember(storage, lang) {
    try {
      storage.setItem(KEY, lang);
    } catch (e) {
      // storage off: the choice is not kept
    }
  }

  // The path of the page's own alternate in lang, or '' when it has none.
  function alternatePath(doc, lang, href) {
    var links = doc.querySelectorAll('link[rel="alternate"][hreflang]');
    for (var i = 0; i < links.length; i++) {
      if (links[i].getAttribute('hreflang') === lang) {
        return new URL(links[i].getAttribute('href'), href).pathname;
      }
    }
    return '';
  }

  // Where this visit goes, or '' to stay. ctx: { doc, loc, storage, languages }.
  function redirectTarget(ctx) {
    var html = ctx.doc.documentElement;
    var mode = html.getAttribute('data-lang-entry');
    if (!mode) return '';
    var m = /[?&]lang=([a-zA-Z]{2})(?=&|$)/.exec(ctx.loc.search);
    var want = m ? valid(m[1].toLowerCase()) : '';
    if (!want && (mode === 'always' || ctx.loc.hash)) {
      want = stored(ctx.storage) || detect(ctx.languages);
    }
    if (!want) return '';
    remember(ctx.storage, want);
    if (want === html.lang) return '';
    var path = alternatePath(ctx.doc, want, ctx.loc.href);
    return path ? path + ctx.loc.hash : '';
  }

  var api = { LANGS: LANGS, detect: detect, redirectTarget: redirectTarget, stored: stored, remember: remember };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.OVLang = api;
    var storage = null;
    try { storage = root.localStorage; } catch (e) { storage = null; }
    var fallback = { getItem: function () { return null; }, setItem: function () {} };
    var store = storage || fallback;
    var target = redirectTarget({
      doc: document,
      loc: root.location,
      storage: store,
      languages: root.navigator.languages || [root.navigator.language],
    });
    if (target) root.location.replace(target);
    // The switcher: remember the choice; keep the #hash of the page on the link.
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('.lang-switch a[lang]') : null;
      if (!a) return;
      remember(store, a.getAttribute('lang'));
      if (root.location.hash) a.href = a.getAttribute('href').split('#')[0] + root.location.hash;
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
