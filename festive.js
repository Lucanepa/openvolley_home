/*
 * Holiday looks, picked from the visitor's date alone, so they turn themselves
 * on and off every year. Same dates and effects as kscw.ch (kscw-website
 * public/js/festive.js) and Wiedisync; the drawings are WebP decorations
 * (assets/festive/, no ball) placed on the ball of the header lockup and hero mark:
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

  // The decoration only (hat, eggs, flag, pumpkin) as WebP in assets/festive/, placed in
  // openvolley-mark.svg's box (512, ball centre 256/256, radius 240) where the artwork
  // has it relative to its ball. The same placement as the app's art.js.
  var ART = {
    xmas: { file: 'xmas.webp', x: -30.2, y: -130.2, w: 603, h: 340.2 },
    easter: { file: 'easter.webp', x: 314.4, y: 352.6, w: 184, h: 174.2 },
    aug1: { file: 'aug1.webp', x: 361.6, y: -127.3, w: 161.6, h: 231.7 },
    halloween: { file: 'halloween.webp', x: -4.4, y: 309.7, w: 195.2, h: 186.9 }
  };

  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var css = document.createElement('style');
  css.textContent =
    '.festive-logo{position:relative;flex:none}' +
    '.festive-logo>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}' +
    '.festive-fx{position:fixed;pointer-events:none;z-index:999}' +
    '.festive-bar{display:flex;align-items:center;justify-content:center;gap:10px;color:#fff;font-size:.9rem;padding:8px 48px;position:relative;text-align:center}' +
    '.festive-bar b{font-weight:700}' +
    '.festive-bar button{position:absolute;right:4px;top:50%;transform:translateY(-50%);width:44px;height:44px;border:0;background:none;color:#fff;font-size:20px;cursor:pointer;opacity:.85}' +
    '.festive-bar button:hover{opacity:1}';
  document.head.appendChild(css);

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
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    var g = document.createElementNS(svg.namespaceURI, 'g');
    var im = document.createElementNS(svg.namespaceURI, 'image');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', box);
    g.setAttribute('transform', 'translate(' + cx + ' ' + cy + ') scale(' + (r / 240) + ') translate(-256 -256)');
    // resolved from the logo's own address, so the same works on /, /de/, /fr/ and /it/
    im.setAttribute('href', new URL('../festive/' + ART[theme].file, img.src).href);
    im.setAttribute('x', ART[theme].x); im.setAttribute('y', ART[theme].y);
    im.setAttribute('width', ART[theme].w); im.setAttribute('height', ART[theme].h);
    g.appendChild(im); svg.appendChild(g); wrap.appendChild(svg);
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
