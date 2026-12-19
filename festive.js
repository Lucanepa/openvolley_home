/*
 * Holiday looks, picked from the visitor's date alone, so they turn themselves
 * on and off every year. Same dates and effects as kscw.ch (kscw-website
 * public/js/festive.js) and Wiedisync; the crest drawings are re-fitted to the
 * ball (header lockup + hero mark):
 *
 *   xmas       1.–25. Dec              hat + star on the ball, snow      greeting 25.12
 *   nye        31. Dec – 1. Jan        fireworks                         greeting 31.12 + 1.1
 *   easter     Good Fri – Easter Mon   eggs by the ball                  greeting Easter Sunday
 *   aug1       1. Aug                  flag on the ball, red-white band, crosses (CH/LI only)
 *   halloween  31. Oct                 pumpkin by the ball, bats, cobweb  greeting
 *
 * ?holiday=<theme>|off previews a look for the tab session. Effects never take a
 * tap (pointer-events: none) and stay off for reduced motion.
 */
(function () {
  'use strict';

  // Per-site settings: the only part that differs between the copies.
  var SITE = {
    name: 'OpenVolley',
    nameEn: 'OpenVolley',
    key: 'ov-home',
    lang: function () { return TEXT[document.documentElement.lang] ? document.documentElement.lang : 'en'; } // the page's own language (/, /de/, /fr/, /it/)
  };

  function easterSunday(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4,
      f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30,
      i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
      mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(y, mo - 1, da);
  }

  function holidayFor(date) {
    var m = date.getMonth() + 1, d = date.getDate();
    if (m === 12 && d <= 25) return { theme: 'xmas', greeting: d === 25 ? 'xmas' : null };
    if (m === 12 && d === 31) return { theme: 'nye', greeting: 'nye' };
    if (m === 1 && d === 1) return { theme: 'nye', greeting: 'newYear' };
    if (m === 8 && d === 1) return { theme: 'aug1', greeting: 'aug1' };
    if (m === 10 && d === 31) return { theme: 'halloween', greeting: 'halloween' };
    var day = new Date(date.getFullYear(), date.getMonth(), d).getTime();
    var off = Math.round((day - easterSunday(date.getFullYear()).getTime()) / 86400000);
    if (off >= -2 && off <= 1) return { theme: 'easter', greeting: off === 0 ? 'easter' : null };
    return { theme: null, greeting: null };
  }

  var THEMES = ['xmas', 'nye', 'easter', 'aug1', 'halloween'];
  var preview = null;
  try {
    var q = new URLSearchParams(location.search).get('holiday');
    if (q) sessionStorage.setItem(SITE.key + '-holiday-preview', q);
    preview = q || sessionStorage.getItem(SITE.key + '-holiday-preview');
  } catch (e) { /* storage blocked */ }
  var today = preview === 'off' ? { theme: null, greeting: null }
    : THEMES.indexOf(preview) >= 0 ? { theme: preview, greeting: preview } : holidayFor(new Date());
  if (!today.theme) return;
  var theme = today.theme;

  var TEXT = {
    de: {
      xmas: ['Frohe Weihnachten!', SITE.name + ' wünscht dir und deinen Liebsten schöne Festtage.'],
      nye: ['Guten Rutsch!', 'Danke für ein tolles Volleyballjahr.'],
      newYear: ['Ein gutes neues Jahr!', 'Wir freuen uns auf die Rückrunde.'],
      easter: ['Frohe Ostern!', 'Schöne Feiertage – bis bald in der Halle.'],
      aug1: ['Schönen 1. August!', SITE.name + ' wünscht dir einen schönen Nationalfeiertag.'],
      halloween: ['Happy Halloween!', 'Süsses oder Saures – aber zuerst ins Training.'],
      close: 'Schliessen'
    },
    fr: {
      xmas: ['Joyeux Noël !', SITE.name + ' te souhaite, à toi et à tes proches, de belles fêtes.'],
      nye: ['Bonne fin d’année !', 'Merci pour une super année de volley.'],
      newYear: ['Bonne année !', 'On se réjouit du second tour.'],
      easter: ['Joyeuses Pâques !', 'Belles fêtes – à bientôt dans la salle.'],
      aug1: ['Bonne fête nationale !', SITE.name + ' te souhaite un bon 1er août.'],
      halloween: ['Happy Halloween !', 'Des bonbons ou un sort – mais l’entraînement d’abord.'],
      close: 'Fermer'
    },
    it: {
      xmas: ['Buon Natale!', SITE.name + ' augura a te e ai tuoi cari buone feste.'],
      nye: ['Buon anno nuovo!', 'Grazie per un grande anno di pallavolo.'],
      newYear: ['Buon anno!', 'Non vediamo l’ora di giocare il girone di ritorno.'],
      easter: ['Buona Pasqua!', 'Buone feste – a presto in palestra.'],
      aug1: ['Buona festa nazionale!', SITE.name + ' ti augura un buon 1° agosto.'],
      halloween: ['Happy Halloween!', 'Dolcetto o scherzetto – ma prima l’allenamento.'],
      close: 'Chiudi'
    },
    en: {
      xmas: ['Merry Christmas!', SITE.nameEn + ' wishes you and your loved ones happy holidays.'],
      nye: ["Have a great New Year's Eve!", 'Thanks for a great year of volleyball.'],
      newYear: ['Happy New Year!', 'We look forward to the second half of the season.'],
      easter: ['Happy Easter!', 'Enjoy the holidays – see you soon in the gym.'],
      aug1: ['Happy Swiss National Day!', SITE.nameEn + ' wishes you a happy 1st of August.'],
      halloween: ['Happy Halloween!', 'Trick or treat – but training comes first.'],
      close: 'Close'
    }
  };
  var BAR_BG = {
    xmas: 'linear-gradient(120deg,#8e0b22,#c8102e)', nye: 'linear-gradient(120deg,#1b2350,#3D4A99)',
    newYear: 'linear-gradient(120deg,#3D4A99,#5865c2)', easter: 'linear-gradient(120deg,#2f7d5b,#57a57c)',
    aug1: 'linear-gradient(120deg,#b3001b,#e2001a)', halloween: 'linear-gradient(120deg,#2a1240,#c25e0a)'
  };
  var EMOJI = { xmas: '🎄', nye: '🥂', newYear: '🎉', easter: '🐣', aug1: '🇨🇭', halloween: '🎃' };

  // kscw.ch's crest drawings (kscw-website public/js/festive.js) re-fitted to the
  // ball: drawn in openvolley-mark.svg's box (512, ball centre 256/256, radius 240).
  // "P-" is swapped for a per-logo prefix so gradient/filter ids never collide.
  var ART = {
    xmas: "<g transform=\"translate(256 120) rotate(-10) scale(1.55) translate(-127 -62)\"><defs><filter id=\"P-cloth\" x=\"-10%\" y=\"-10%\" width=\"120%\" height=\"120%\"><feDropShadow dx=\"0\" dy=\"2\" stdDeviation=\"2\" flood-color=\"#000\" flood-opacity=\".25\"/></filter><linearGradient id=\"P-hat-red\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"0.3\"><stop offset=\"0\" stop-color=\"#ef3149\"/><stop offset=\".55\" stop-color=\"#cc1230\"/><stop offset=\"1\" stop-color=\"#8f0a1f\"/></linearGradient><linearGradient id=\"P-fur\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\".7\" stop-color=\"#f3f5f9\"/><stop offset=\"1\" stop-color=\"#d9dee8\"/></linearGradient><radialGradient id=\"P-pom\" cx=\".38\" cy=\".35\" r=\".7\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\".75\" stop-color=\"#eef1f6\"/><stop offset=\"1\" stop-color=\"#cfd5e1\"/></radialGradient><filter id=\"P-fluff\" x=\"-20%\" y=\"-40%\" width=\"140%\" height=\"180%\"><feTurbulence type=\"fractalNoise\" baseFrequency=\".16\" numOctaves=\"3\" seed=\"4\" result=\"n\"/><feDisplacementMap in=\"SourceGraphic\" in2=\"n\" scale=\"9\" xChannelSelector=\"R\" yChannelSelector=\"G\" result=\"d\"/><feDropShadow in=\"d\" dx=\"0\" dy=\"3\" stdDeviation=\"2.5\" flood-color=\"#1b2350\" flood-opacity=\".35\"/></filter><filter id=\"P-glow\" x=\"-50%\" y=\"-50%\" width=\"200%\" height=\"200%\"><feGaussianBlur stdDeviation=\"5\" result=\"b\"/><feMerge><feMergeNode in=\"b\"/><feMergeNode in=\"SourceGraphic\"/></feMerge></filter></defs><g transform=\"translate(-35 -83) scale(.66)\" filter=\"url(#P-glow)\"><path class=\"festive-twinkle\" d=\"M50 4 L62 37 L97 38 L69 59 L79 93 L50 73 L21 93 L31 59 L3 38 L38 37 Z\" fill=\"#FDDC29\" stroke=\"#fff6b8\" stroke-width=\"3\" stroke-linejoin=\"round\"/></g><g filter=\"url(#P-cloth)\"><path d=\"M50 34 C 58 -28, 108 -84, 164 -88 C 214 -91, 250 -60, 257 -10 C 244 -38, 222 -52, 198 -48 C 205 -18, 208 10, 206 34 Q 128 4 50 34 Z\" fill=\"url(#P-hat-red)\"/><path d=\"M198 -48 C 222 -52, 244 -38, 257 -10 C 238 -27, 220 -36, 201 -37 Z\" fill=\"#6e0616\" opacity=\".75\"/><path d=\"M62 24 C 70 -26, 108 -72, 158 -80\" fill=\"none\" stroke=\"#fff\" stroke-opacity=\".22\" stroke-width=\"7\" stroke-linecap=\"round\"/><path d=\"M170 -86 C 186 -70, 196 -56, 198 -48\" fill=\"none\" stroke=\"#7d0718\" stroke-opacity=\".5\" stroke-width=\"2.5\" stroke-linecap=\"round\"/></g><path filter=\"url(#P-fluff)\" fill=\"url(#P-fur)\" d=\"M18 50 Q 128 -18 236 48 Q 244 62 234 76 Q 128 46 20 78 Q 10 64 18 50 Z\"/><circle cx=\"257\" cy=\"-2\" r=\"18\" fill=\"url(#P-pom)\" filter=\"url(#P-fluff)\"/></g>",
    easter: "<g transform=\"translate(256 256) scale(1.6) translate(-127 -139)\"><defs><filter id=\"P-cloth\" x=\"-10%\" y=\"-10%\" width=\"120%\" height=\"120%\"><feDropShadow dx=\"0\" dy=\"2\" stdDeviation=\"2\" flood-color=\"#000\" flood-opacity=\".25\"/></filter><path id=\"P-egg-shape\" d=\"M0 -50 C 28 -50 40 -5 40 15 C 40 40 22 52 0 52 C -22 52 -40 40 -40 15 C -40 -5 -28 -50 0 -50 Z\"/><clipPath id=\"P-egg-clip\"><use href=\"#P-egg-shape\"/></clipPath><radialGradient id=\"P-egg-shade\" cx=\".35\" cy=\".3\" r=\".8\"><stop offset=\"0\" stop-color=\"#fff\" stop-opacity=\".55\"/><stop offset=\".5\" stop-color=\"#fff\" stop-opacity=\"0\"/><stop offset=\"1\" stop-color=\"#1b2350\" stop-opacity=\".35\"/></radialGradient><linearGradient id=\"P-grass\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#7cc455\"/><stop offset=\"1\" stop-color=\"#2f7d3a\"/></linearGradient></defs><g filter=\"url(#P-cloth)\"><g transform=\"translate(250 238) rotate(18) scale(.72)\"><use href=\"#P-egg-shape\" fill=\"#f7b9cf\"/><g clip-path=\"url(#P-egg-clip)\" fill=\"#FDDC29\"><circle cx=\"-18\" cy=\"-14\" r=\"6\"/><circle cx=\"10\" cy=\"-24\" r=\"5\"/><circle cx=\"20\" cy=\"4\" r=\"6\"/><circle cx=\"-8\" cy=\"12\" r=\"6\"/><circle cx=\"-26\" cy=\"30\" r=\"5\"/><circle cx=\"12\" cy=\"34\" r=\"6\"/></g><use href=\"#P-egg-shape\" fill=\"url(#P-egg-shade)\"/></g><g transform=\"translate(212 250) rotate(-12)\"><use href=\"#P-egg-shape\" fill=\"#3D4A99\"/><g clip-path=\"url(#P-egg-clip)\"><path d=\"M-45 -6 l10 -10 l10 10 l10 -10 l10 10 l10 -10 l10 10 l10 -10 l10 10 l10 -10 V 6 l-10 10 l-10 -10 l-10 10 l-10 -10 l-10 10 l-10 -10 l-10 10 l-10 -10 l-10 10 Z\" fill=\"#FDDC29\"/><rect x=\"-45\" y=\"24\" width=\"90\" height=\"7\" fill=\"#fff\"/><circle cx=\"-14\" cy=\"-30\" r=\"4\" fill=\"#fff\"/><circle cx=\"2\" cy=\"-36\" r=\"4\" fill=\"#fff\"/><circle cx=\"16\" cy=\"-28\" r=\"4\" fill=\"#fff\"/></g><use href=\"#P-egg-shape\" fill=\"url(#P-egg-shade)\"/><ellipse cx=\"-16\" cy=\"-22\" rx=\"7\" ry=\"13\" transform=\"rotate(20 -16 -22)\" fill=\"#fff\" opacity=\".35\"/></g></g><path fill=\"url(#P-grass)\" d=\"M168 300 C 172 284 170 276 166 266 C 176 276 180 284 182 292 C 184 278 182 268 178 258 C 190 270 194 282 194 294 C 198 282 200 272 198 262 C 208 274 210 286 208 296 C 214 284 218 276 222 270 C 222 282 220 292 218 300 C 226 288 232 280 240 276 C 236 286 234 294 234 300 C 242 290 250 284 258 282 C 252 290 250 296 250 302 C 258 294 266 290 276 290 C 270 296 268 300 268 304 Z\"/></g>",
    aug1: "<g transform=\"translate(256 256) scale(1.6) translate(-127 -139)\"><defs><filter id=\"P-cloth\" x=\"-10%\" y=\"-10%\" width=\"120%\" height=\"120%\"><feDropShadow dx=\"0\" dy=\"2\" stdDeviation=\"2\" flood-color=\"#000\" flood-opacity=\".25\"/></filter><clipPath id=\"P-flag-clip\"><path d=\"M206 -78 C 228 -88 252 -66 296 -76 L 296 -6 C 252 4 228 -18 206 -8 Z\"/></clipPath><linearGradient id=\"P-folds\" x1=\"206\" y1=\"0\" x2=\"296\" y2=\"0\" gradientUnits=\"userSpaceOnUse\"><stop offset=\"0\" stop-color=\"#000\" stop-opacity=\".18\"/><stop offset=\".18\" stop-color=\"#fff\" stop-opacity=\".18\"/><stop offset=\".4\" stop-color=\"#000\" stop-opacity=\".16\"/><stop offset=\".65\" stop-color=\"#fff\" stop-opacity=\".14\"/><stop offset=\".88\" stop-color=\"#000\" stop-opacity=\".18\"/><stop offset=\"1\" stop-color=\"#fff\" stop-opacity=\".05\"/></linearGradient><linearGradient id=\"P-pole\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"0\"><stop offset=\"0\" stop-color=\"#9aa1ad\"/><stop offset=\".45\" stop-color=\"#f1f3f6\"/><stop offset=\"1\" stop-color=\"#6b7280\"/></linearGradient><radialGradient id=\"P-finial\" cx=\".35\" cy=\".35\" r=\".7\"><stop offset=\"0\" stop-color=\"#fff6b8\"/><stop offset=\".6\" stop-color=\"#FDDC29\"/><stop offset=\"1\" stop-color=\"#b8960f\"/></radialGradient></defs><g filter=\"url(#P-cloth)\"><rect x=\"200\" y=\"-88\" width=\"7\" height=\"128\" rx=\"3\" fill=\"url(#P-pole)\"/><circle cx=\"203.5\" cy=\"-92\" r=\"7\" fill=\"url(#P-finial)\"/><g clip-path=\"url(#P-flag-clip)\"><rect x=\"200\" y=\"-100\" width=\"110\" height=\"110\" fill=\"#e2001a\"/><g transform=\"translate(251 -41) skewY(-4)\" fill=\"#fff\"><rect x=\"-8.5\" y=\"-28\" width=\"17\" height=\"56\"/><rect x=\"-28\" y=\"-8.5\" width=\"56\" height=\"17\"/></g><rect x=\"200\" y=\"-100\" width=\"110\" height=\"110\" fill=\"url(#P-folds)\"/></g></g><ellipse cx=\"203.5\" cy=\"40\" rx=\"7\" ry=\"2.5\" fill=\"#1b2350\" opacity=\".35\"/></g>",
    halloween: "<g transform=\"translate(256 256) scale(1.6) translate(-127 -139)\"><defs><filter id=\"P-cloth\" x=\"-10%\" y=\"-10%\" width=\"120%\" height=\"120%\"><feDropShadow dx=\"0\" dy=\"2\" stdDeviation=\"2\" flood-color=\"#000\" flood-opacity=\".25\"/></filter><radialGradient id=\"P-pk\" cx=\".4\" cy=\".35\" r=\".75\"><stop offset=\"0\" stop-color=\"#ffb347\"/><stop offset=\".6\" stop-color=\"#f07a12\"/><stop offset=\"1\" stop-color=\"#b44a05\"/></radialGradient><radialGradient id=\"P-pk-side\" cx=\".5\" cy=\".4\" r=\".7\"><stop offset=\"0\" stop-color=\"#f58a1f\"/><stop offset=\"1\" stop-color=\"#9c3d03\"/></radialGradient><radialGradient id=\"P-glow\" cx=\".5\" cy=\".5\" r=\".5\"><stop offset=\"0\" stop-color=\"#fff3a0\"/><stop offset=\".5\" stop-color=\"#ffc21a\"/><stop offset=\"1\" stop-color=\"#ff7a00\"/></radialGradient><filter id=\"P-candle\" x=\"-50%\" y=\"-50%\" width=\"200%\" height=\"200%\"><feGaussianBlur stdDeviation=\"2.5\" result=\"b\"/><feMerge><feMergeNode in=\"b\"/><feMergeNode in=\"SourceGraphic\"/></feMerge></filter></defs><g transform=\"translate(26 236)\"><ellipse cx=\"0\" cy=\"44\" rx=\"58\" ry=\"7\" fill=\"#000\" opacity=\".25\"/><g filter=\"url(#P-cloth)\"><ellipse cx=\"-34\" cy=\"4\" rx=\"26\" ry=\"40\" fill=\"url(#P-pk-side)\"/><ellipse cx=\"34\" cy=\"4\" rx=\"26\" ry=\"40\" fill=\"url(#P-pk-side)\"/><ellipse cx=\"-18\" cy=\"4\" rx=\"26\" ry=\"42\" fill=\"url(#P-pk)\"/><ellipse cx=\"18\" cy=\"4\" rx=\"26\" ry=\"42\" fill=\"url(#P-pk)\"/><ellipse cx=\"0\" cy=\"4\" rx=\"24\" ry=\"43\" fill=\"url(#P-pk)\"/><path d=\"M-18 -36 C -26 -10 -26 20 -18 44 M18 -36 C 26 -10 26 20 18 44\" fill=\"none\" stroke=\"#9c3d03\" stroke-opacity=\".35\" stroke-width=\"2\"/><path d=\"M-5 -36 C -6 -48 -2 -58 8 -62 L 12 -56 C 6 -52 4 -44 5 -36 Z\" fill=\"#5a7a2a\"/><path d=\"M6 -40 C 22 -52 30 -40 22 -34 C 16 -30 14 -40 22 -42\" fill=\"none\" stroke=\"#4d6b22\" stroke-width=\"2.5\" stroke-linecap=\"round\"/><path d=\"M-6 -40 C -26 -54 -40 -44 -36 -32 C -24 -36 -14 -36 -6 -40 Z\" fill=\"#4f8a2b\"/><path d=\"M-8 -40 C -18 -42 -28 -40 -34 -34\" fill=\"none\" stroke=\"#2e5a17\" stroke-width=\"1.5\"/></g><g filter=\"url(#P-candle)\" fill=\"url(#P-glow)\"><path d=\"M-24 -6 L -10 -20 L -4 -2 Z\"/><path d=\"M24 -6 L 10 -20 L 4 -2 Z\"/><path d=\"M-4 4 L 0 -4 L 4 4 Z\"/><path d=\"M-30 12 C -16 32 16 32 30 12 L 22 16 L 18 10 L 12 18 L 6 12 L 0 20 L -6 12 L -12 18 L -18 10 L -22 16 Z\"/></g></g></g>"
  };

  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var css = document.createElement('style');
  css.textContent =
    '.festive-logo{position:relative;flex:none}' +
    '.festive-logo>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}' +
    '@keyframes festive-twinkle{50%{transform:scale(.86) rotate(10deg);opacity:.8}}' +
    '.festive-twinkle{transform-box:fill-box;transform-origin:center;animation:festive-twinkle 2.4s ease-in-out infinite}' +
    '@media (prefers-reduced-motion:reduce){.festive-twinkle{animation:none}}' +
    '.festive-fx{position:fixed;pointer-events:none;z-index:999}' +
    '.festive-bar{display:flex;align-items:center;justify-content:center;gap:10px;color:#fff;font-size:.9rem;padding:8px 48px;position:relative;text-align:center}' +
    '.festive-bar b{font-weight:700}' +
    '.festive-bar button{position:absolute;right:4px;top:50%;transform:translateY(-50%);width:44px;height:44px;border:0;background:none;color:#fff;font-size:20px;cursor:pointer;opacity:.85}' +
    '.festive-bar button:hover{opacity:1}';
  document.head.appendChild(css);

  var n = 0;
  // Wraps one logo <img> and draws the decoration over exactly its box: the
  // image's viewBox, with the ball at cx/cy, radius r. A logo sized by its class
  // (hero-mark: size, margin, hidden on phones) hands the class to the wrapper.
  function decorate(img, box, cx, cy, r, sizedByClass) {
    if (!ART[theme] || !img || img.closest('.festive-logo')) return;
    var wrap = document.createElement('span');
    wrap.className = 'festive-logo';
    img.parentNode.insertBefore(wrap, img);
    wrap.appendChild(img);
    img.style.display = 'block';
    if (sizedByClass) {
      wrap.className += ' ' + img.className;
      img.className = '';
      img.style.cssText += ';width:100%;height:100%';
    }
    var p = 'fx' + (n++);
    wrap.insertAdjacentHTML('beforeend', '<svg aria-hidden="true" viewBox="' + box + '"><g transform="translate(' + cx + ' ' + cy +
      ') scale(' + (r / 240) + ') translate(-256 -256)">' + ART[theme].replace(/P-/g, p + '-') + '</g></svg>');
  }

  function greetingBar() {
    var g = today.greeting;
    if (!g) return;
    var key = SITE.key + '-greeting-' + g + '-' + new Date().getFullYear();
    try { if (localStorage.getItem(key) === '1') return; } catch (e) { /* show it */ }
    var t = TEXT[SITE.lang()];
    var bar = document.createElement('div');
    bar.className = 'festive-bar';
    bar.style.background = BAR_BG[g];
    bar.innerHTML = '<span aria-hidden="true"></span><span><b></b> <span></span></span><button type="button"></button>';
    bar.children[0].textContent = EMOJI[g];
    bar.querySelector('b').textContent = t[g][0];
    bar.children[1].lastChild.textContent = t[g][1];
    var btn = bar.querySelector('button');
    btn.textContent = '×';
    btn.setAttribute('aria-label', t.close);
    btn.addEventListener('click', function () {
      try { localStorage.setItem(key, '1'); } catch (e) { /* hide for this visit */ }
      bar.remove();
    });
    document.body.insertBefore(bar, document.body.firstChild);
  }

  function band() {
    if (theme === 'aug1') {
      var b = document.createElement('div');
      b.className = 'festive-fx';
      b.setAttribute('aria-hidden', 'true');
      b.style.cssText = 'left:0;right:0;top:0;height:6px;background:repeating-linear-gradient(90deg,#e2001a 0 24px,#fff 24px 48px)';
      document.body.appendChild(b);
    }
    if (theme === 'halloween') {
      var rays = [0, 15, 30, 45, 60, 75, 90], s = '';
      rays.forEach(function (a) { var r = a * Math.PI / 180; s += '<line x1="100" y1="0" x2="' + (100 - Math.cos(r) * 100).toFixed(1) + '" y2="' + (Math.sin(r) * 100).toFixed(1) + '"/>'; });
      [28, 50, 72, 94].forEach(function (d) {
        s += '<path d="' + rays.map(function (a, i) { var r = a * Math.PI / 180; return (i ? 'L' : 'M') + (100 - Math.cos(r) * d).toFixed(1) + ' ' + (Math.sin(r) * d).toFixed(1); }).join(' ') + '"/>';
      });
      var w = document.createElement('div');
      w.className = 'festive-fx';
      w.setAttribute('aria-hidden', 'true');
      w.style.cssText = 'right:0;top:0;width:96px;height:96px;opacity:.45';
      w.innerHTML = '<svg viewBox="0 0 100 100" width="96" height="96"><g fill="none" stroke="#a8a29e" stroke-width=".7">' + s + '</g></svg>';
      document.body.appendChild(w);
    }
  }

  // Both sites are light-only, so snow and bats use kscw.ch's light-theme colours.
  var MAKERS = {
    xmas: function (w) {
      var flakes = [];
      for (var i = 0; i < Math.round(Math.min(70, Math.max(30, w / 20))); i++)
        flakes.push({ x: Math.random() * w, y: Math.random() * innerHeight, r: 1 + Math.random() * 2.2, v: .25 + Math.random() * .55, p: Math.random() * 6 });
      return function (ctx, w, h, t) {
        ctx.fillStyle = 'rgba(110,130,190,.55)';
        flakes.forEach(function (f) {
          f.y += f.v;
          if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; }
          ctx.beginPath(); ctx.arc(f.x + Math.sin(t / 1800 + f.p) * 8, f.y, f.r, 0, Math.PI * 2); ctx.fill();
        });
      };
    },
    nye: function () {
      var sparks = [], next = 0, start = -1, cols = ['#FDDC29', '#e2001a', '#3D4A99', '#ff5a7a', '#2fb57a'];
      return function (ctx, w, h, t) {
        if (start < 0) start = t;
        if (t > next) {
          next = t + (t - start < 8000 ? 600 + Math.random() * 600 : 3500 + Math.random() * 3000);
          var cx = w * (.15 + Math.random() * .7), cy = h * (.12 + Math.random() * .3), c = cols[Math.floor(Math.random() * cols.length)];
          for (var i = 0; i < 60; i++) { var a = i / 60 * Math.PI * 2, v = 1.5 + Math.random() * 2.2; sparks.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a: 1, c: c }); }
        }
        sparks.forEach(function (s) {
          s.x += s.vx; s.y += s.vy; s.vy += .03; s.vx *= .985; s.a -= .011;
          if (s.a > 0) { ctx.globalAlpha = s.a; ctx.fillStyle = s.c; ctx.fillRect(s.x, s.y, 3, 3); }
        });
        ctx.globalAlpha = 1;
        sparks = sparks.filter(function (s) { return s.a > 0; });
      };
    },
    aug1: function (w) {
      var cr = [];
      for (var i = 0; i < Math.round(Math.min(24, Math.max(10, w / 50))); i++)
        cr.push({ x: Math.random() * w, y: Math.random() * innerHeight, v: .2 + Math.random() * .4, z: 7 + Math.random() * 7 });
      return function (ctx, w, h) {
        ctx.globalAlpha = .5;
        cr.forEach(function (c) {
          c.y -= c.v;
          if (c.y < -14) { c.y = h + 14; c.x = Math.random() * w; }
          var z = c.z;
          ctx.fillStyle = '#e2001a'; ctx.fillRect(c.x - z / 2, c.y - z / 2, z, z);
          ctx.fillStyle = '#fff'; ctx.fillRect(c.x - z * .1, c.y - z * .32, z * .2, z * .64); ctx.fillRect(c.x - z * .32, c.y - z * .1, z * .64, z * .2);
        });
        ctx.globalAlpha = 1;
      };
    },
    halloween: function (w) {
      var bats = [];
      for (var i = 0; i < 5; i++) bats.push({ x: Math.random() * w, y: 30 + Math.random() * innerHeight * .45, v: .6 + Math.random() * .8, p: i * 1.7 });
      return function (ctx, w, h, t) {
        ctx.fillStyle = '#2a1838';
        bats.forEach(function (b) {
          b.x += b.v; if (b.x > w + 20) b.x = -20;
          var f = Math.sin(t / 90 + b.p) * 5, y = b.y + Math.sin(t / 600 + b.p) * 6, x = b.x;
          ctx.beginPath(); ctx.moveTo(x, y);
          ctx.quadraticCurveTo(x - 6, y - 6 - f, x - 13, y - 1 + f * .4); ctx.quadraticCurveTo(x - 7, y + 1, x, y + 3);
          ctx.quadraticCurveTo(x + 7, y + 1, x + 13, y - 1 + f * .4); ctx.quadraticCurveTo(x + 6, y - 6 - f, x, y); ctx.fill();
        });
      };
    }
  };

  function effects() {
    var make = MAKERS[theme];
    if (!make || reduce) return;
    var c = document.createElement('canvas');
    c.className = 'festive-fx';
    c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'inset:0;width:100%;height:100%';
    document.body.appendChild(c);
    var ctx = c.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2), w = 0, h = 0;
    function size() { w = innerWidth; h = innerHeight; c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size();
    addEventListener('resize', size);
    var step = make(w, h);
    (function run(t) { ctx.clearRect(0, 0, w, h); step(ctx, w, h, t || 0); requestAnimationFrame(run); })();
  }

  function start() {
    decorate(document.querySelector('.brand img'), '0 0 687.7 148', 74.01, 74.73, 66);
    decorate(document.querySelector('img.hero-mark'), '0 0 512 512', 256, 256, 240, true);
    greetingBar();
    band();
    effects();
  }
  function ready() {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
  }
  // 1 August is Swiss: shown only to visitors in CH/LI (the backend's Cloudflare
  // country, as the app's Swiss/Global pick). Unknown or slow = not shown.
  // A ?holiday=aug1 preview skips the check.
  if (theme !== 'aug1' || preview === 'aug1') ready();
  else {
    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    if (ctrl) setTimeout(function () { ctrl.abort(); }, 3000);
    fetch('https://backend.openvolley.app/api/geo', { cache: 'no-store', credentials: 'omit', signal: ctrl && ctrl.signal })
      .then(function (r) { return r.json(); })
      .then(function (b) { var cc = b && b.data && b.data.country; if (cc === 'CH' || cc === 'LI') ready(); })
      .catch(function () { /* not shown */ });
  }
})();
