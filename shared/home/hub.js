/* ==========================================================================
   FESTO HUB · the tile home screen, used by Summer and Christmas. Each season's file (summer-hub.js, christmas-hub.js) gives the words
   and may replace a part: scene (what is behind the tiles), count (the calendar), card (the third Today card), extra (a section of its own).
     sea         a live beach from above (shore.js). Tapping the water makes ripples; the swim ring can be pushed
     calendar    the season countdown. Tap to tear the page: days, weeks, weekends
     tiles       every page in the season registry, each with its own drawing (summer-art.js)
     radio       the season's radio (shared/radio/radio.js), which keeps playing from page to page
     today       a fact, a tip and the day's highest UV where you are (Open-Meteo)
     wheel       the Activity Wheel's real ideas; Save adds one to the plan the full wheel uses
     shelves     featured films and books · near: the closest map places · plan: what you saved
   Words live in FestoHub[season], colours in tokens.css, layout in hub.css.
   ========================================================================== */
(function (global) {
  'use strict';
  var F = global.Festo, doc = document, h = F.dom.h, id = doc.documentElement.getAttribute('data-season'), R = F.seasons.get(id), H = global.FestoHub[id], Art = global.FestoSummerArt, L = global.FestoLuxe.seasons[id].landing;
  var reduced = F.motion.reduced(), DATA = { books: L.shelf.books, films: L.cinema.films }, mods = {}; R.modules.forEach(function (m) { mods[m.id] = m; });
  var S = global.FestoSummer, href = S.href, raw = S.raw, pic = S.pic, line = S.line, toast = S.toast, top = S.top('home');
  var T = H.words; function find(t) { return 'q=' + encodeURIComponent(t.replace(/\u2019/g, '\'')); }

  /* ---------- calendar ---------- */
  var g0 = F.until(R.countdown, F.now()), MODES = ['days', 'weeks', 'weekends'], mode = 0;
  var num = h('b', { class: 'cal-n' }), lab = h('span', { class: 'cal-l' }), clock = h('span', { class: 'cal-c' }), fill = h('i');
  var sheet = h('span', { class: 'cal-sheet' }, num, lab), cal = h('button', { class: 'cal', type: 'button', title: H.calTitle || 'Show days, weeks or weekends' }, h('span', { class: 'cal-top', 'aria-hidden': 'true' }, [0, 1, 2, 3, 4].map(function () { return h('i'); })), sheet, clock,
    h('span', { class: 'cal-bar', 'aria-hidden': 'true' }, fill), h('span', { class: 'cal-d' }, H.when ? H.when(g0) : (g0.on ? 'Ends ' : 'Starts ') + g0.date.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })));
  function weekends(days) { var d = F.now().getDay(), n = 0; for (var i = 0; i < days; i++) if ((d + i) % 7 === 6) n++; return n; }
  function tick() {
    var g = F.until(R.countdown, F.now()), s = g.seconds, d = Math.floor(s / 86400), v = [d, Math.floor(d / 7), weekends(d)][mode], P = F.util.pad2, u = v === 1 ? MODES[mode].slice(0, -1) : MODES[mode];
    var t = u + (g.on ? ' of summer left' : ' until summer'); var q = H.count && H.count(mode, g); if (q) { v = q[0]; t = q[1]; }
    if (num.textContent !== String(v)) num.textContent = v; if (lab.textContent !== t) lab.textContent = t;
    clock.textContent = P(Math.floor(s % 86400 / 3600)) + ' hr  ' + P(Math.floor(s % 3600 / 60)) + ' min  ' + P(s % 60) + ' sec'; fill.style.width = Math.max(4, 100 - d / (g.on ? 94 : 272) * 100).toFixed(1) + '%'; if (q) { clock.textContent = q[2]; fill.style.width = q[3] + '%'; }
  }
  cal.addEventListener('click', function () {
    if (!reduced) { var old = sheet.cloneNode(true); old.className += ' torn'; old.setAttribute('aria-hidden', 'true'); cal.appendChild(old); setTimeout(function () { old.remove(); }, 700); }
    mode = (mode + 1) % 3; tick();
  });
  tick(); setInterval(tick, 1000);

  /* ---------- tiles ---------- */
  var tiles = h('nav', { class: 'tiles', 'aria-label': 'Explore ' + R.name }, H.tiles.map(function (t) {
    return h('a', { class: 'tile c' + t[2] + ' is-' + t[0], href: href(t[0]) }, pic(t[0]), h('b', null, mods[t[0]].title), h('small', null, t[1])); }));
  var best = id === 'summer' ? +F.store.get('festo_summer_conestack_best', 0) || 0 : 0; if (best) tiles.querySelector('.is-game small').textContent = 'Your best is ' + best.toLocaleString('en-US');

  /* ---------- radio ---------- */
  var Radio = global.FestoRadio.init(id, { mini: false }) || global.FestoRadio, stations = Radio.stations(), pN = h('b'), pS = h('small'), pB = h('button', { class: 'play', type: 'button', onclick: function () { Radio.play(); } });
  var player = h('section', { class: 'radio', 'aria-label': T.radio }, pic('music'), h('div', { class: 'radio-t', 'aria-live': 'polite' }, pS, pN), pB, raw('button', { class: 'skip', type: 'button', 'aria-label': 'Next station', onclick: function () { Radio.next(); } }, line('next')));
  Radio.on(function (st) { var s = stations[st.station]; if (!s) return; pN.textContent = T.short && s.short || s.n; pS.textContent = st.suspended ? 'Tap anywhere to resume' : 'Station ' + (st.station + 1) + ' of ' + stations.length; pB.innerHTML = line(st.playing ? 'pause' : 'play'); pB.setAttribute('aria-label', (st.playing ? 'Pause ' : 'Play ') + s.n); doc.documentElement.classList.toggle('is-playing', st.playing && !st.suspended); });

  /* ---------- the scene ---------- */
  var app = doc.querySelector('#app'), main = h('main', { id: 'main' }), say = h('div', { class: 'say' }, h('h1', null, R.name), h('p', null, g0.on ? H.line.on : H.line.off)); app.textContent = ''; app.appendChild(top); app.appendChild(main);
  if (H.scene) H.scene({ h: h, S: S, main: main, say: say, cal: cal, player: player, tiles: tiles, calm: reduced }); else shore();
  function shore() {
  var sea = h('canvas', { class: 'sea', 'aria-hidden': 'true' }), ring = h('button', { class: 'float', type: 'button', tabindex: '-1', 'aria-hidden': 'true' }, pic('ring'));
  var beach = h('section', { class: 'beach', 'aria-label': R.name }, sea, ring, pic('leaf', 'leaf a'), pic('leaf', 'leaf b'), pic('starfish', 'crab'),
    h('div', { class: 'wrap board' }, say, h('div', { class: 'side' }, cal, player, h('div', { class: 'camp', 'aria-hidden': 'true' }, pic('towel', 'mat'), pic('flops', 'shoes'), pic('umbrella', 'shade'))), tiles));
  main.appendChild(beach);
  var water = global.FestoShore.mount(sea, function () { var b = tiles.getBoundingClientRect(), c = beach.getBoundingClientRect(); return Math.round(b.top - c.top + Math.min(b.height * .5, 330)); });
  var lastR = 0; function rip(e) { var b = beach.getBoundingClientRect(); water.ripple(e.clientX - b.left, e.clientY - b.top); }
  beach.addEventListener('pointerdown', rip); beach.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' && e.timeStamp - lastR > 420) { lastR = e.timeStamp; rip(e); } });
  var fx = 0, fy = 0; ring.addEventListener('click', function (e) { var b = ring.getBoundingClientRect(), a = Math.atan2(b.top + b.height / 2 - e.clientY, b.left + b.width / 2 - e.clientX); fx = Math.max(-70, Math.min(70, fx + Math.cos(a) * 46)); fy = Math.max(-30, Math.min(60, fy + Math.sin(a) * 34)); ring.style.translate = fx + 'px ' + fy + 'px'; ring.style.rotate = fx * 2 + 'deg'; });
  }

  /* ---------- fact, tip, UV ---------- */
  var facts = global.FESTO_FACTS[id], day = F.util.dayOfYear(F.now()), fi = day % facts.length, ti = day % H.tips.length, tipA = h('div', { class: 'day-art' }), tipB = h('div', { class: 'day-t', 'aria-live': 'polite' }), factT = h('p', { 'aria-live': 'polite' }, facts[fi]);
  function tip() { var t = H.tips[ti]; tipA.textContent = ''; tipA.appendChild(pic(t[0])); tipB.textContent = ''; tipB.appendChild(h('h3', null, t[1])); tipB.appendChild(h('p', null, t[2])); } tip();
  var BANDS = S.uv.bands, ang = S.uv.ang, gauge = S.uv.gauge();
  var uvT = h('h3', null, 'Checking the sun'), uvP = h('p', null, 'The highest UV for today where you are.'), uvM = h('p', { class: 'uv-m' });
  var card = H.card ? H.card({ h: h, S: S, href: href }) : null, today = h('section', { class: 'wrap days', 'aria-label': 'Today' },
    h('article', { class: 'day fact' }, h('h2', null, T.fact), h('div', { class: 'day-c' }, h('div', { class: 'day-art' }, pic(T.factPic)), h('div', { class: 'day-t' }, h('h3', null, 'Did you know?'), factT), h('button', { class: 'btn', type: 'button', onclick: function () { fi = (fi + 1) % facts.length; factT.textContent = facts[fi]; } }, 'Next fact'))),
    h('article', { class: 'day tip' }, h('h2', null, 'Tip of the day'), h('div', { class: 'day-c' }, tipA, tipB, h('button', { class: 'btn', type: 'button', onclick: function () { ti = (ti + 1) % H.tips.length; tip(); } }, 'Next tip'))),
    card ? card.el : h('article', { class: 'day sun' }, h('h2', null, 'Sun check'), h('div', { class: 'day-c' }, gauge, h('div', { class: 'day-t', 'aria-live': 'polite' }, uvT, uvP, uvM), h('a', { class: 'btn', href: href('weather') }, 'See the full forecast'))));
  function weather(loc) {
    if (card) return card.update(loc);
    if (/festoOffline/.test(location.search)) return;
    fetch('https://api.open-meteo.com/v1/forecast?latitude=' + loc.lat.toFixed(2) + '&longitude=' + loc.lon.toFixed(2) + '&current=temperature_2m&daily=uv_index_max,temperature_2m_max,sunset&temperature_unit=fahrenheit&forecast_days=1&timezone=auto').then(function (r) { return r.json(); }).then(function (w) {
      var uv = w.daily.uv_index_max[0], n = Math.round(uv), b = BANDS.filter(function (x) { return n < x[0]; })[0], m = F.store.get('festo_units', '') === 'metric', deg = function (f) { return Math.round(m ? (f - 32) / 1.8 : f) + '\u00b0'; }, ss = w.daily.sunset[0].slice(11).split(':');
      gauge.querySelector('.uv').textContent = n; gauge.querySelector('.needle').style.transform = 'rotate(' + (ang(Math.max(.4, uv)) + 90) + 'deg)'; uvT.textContent = b[1] + ' UV today'; uvP.textContent = b[3];
      uvM.textContent = (loc.label && loc.source !== 'device' ? loc.label + ': ' : '') + deg(w.current.temperature_2m) + ' now, high ' + deg(w.daily.temperature_2m_max[0]) + ', sunset ' + (+ss[0] % 12 || 12) + ':' + ss[1] + ' PM';
    }).catch(function () { uvT.textContent = 'No forecast right now'; uvP.textContent = 'Check your connection, then open the forecast.'; });
  }

  /* ---------- wheel + plan ---------- */
  var W = global[id.toUpperCase() + '_WHEEL'], big = S.wheel(W.segments, show), out = h('div', { class: 'pick', 'aria-live': 'polite' }, h('p', null, T.wheel));
  function show(s) {
    var pool = W.pools[s.pool] || [], x = pool[Math.floor(Math.random() * pool.length)] || { title: s.label, blurb: '' }, k = (x.cta || []).filter(function (y) { return y.module && mods[y.module]; })[0]; out.textContent = '';
    [h('small', null, s.label), h('b', null, x.title), h('p', null, x.blurb || ''), h('div', { class: 'acts' }, h('button', { class: 'btn', type: 'button', onclick: function (e) { planL.add(x, s); e.currentTarget.textContent = 'In your plan'; e.currentTarget.disabled = true; } }, 'Add to my plan'), k ? h('a', { class: 'btn alt', href: href(k.module, k.query) }, k.label) : null)].forEach(function (n) { out.appendChild(n); });
  }
  var planL = S.plan(5);
  var wheel = h('section', { class: 'band' }, h('div', { class: 'wrap spin' }, big.el, h('div', { class: 'spin-t' }, h('h2', null, T.ask), h('div', { class: 'note' }, out), h('div', { class: 'note' }, h('h3', null, T.plan), planL))));

  /* ---------- shelves, nearby ---------- */
  function shelf(title, n, unit, mod, items, kind) { return h('section', { class: 'wrap shelf' }, h('div', { class: 'head' }, h('h2', null, title), h('a', { class: 'btn alt', href: href(mod) }, 'See all ' + n.toLocaleString('en-US') + ' ' + unit)), h('div', { class: 'strip', tabindex: '0', role: 'group', 'aria-label': title }, items.map(function (it) { var img = h('img', { alt: '', width: 256, height: 384 }), a = h('a', { class: 'poster', href: href(mod, find(it.title)) }, h('span', { class: 'cover' }, img), h('b', null, it.title), h('small', null, kind === 'book' ? it.author : it.year)); global.FestoCovers.attach(img, it, kind); return a; }))); }
  var MAP = global[id.toUpperCase() + '_MAP'], nearT = h('h2'), nearL = h('ul', { class: 'near' }), near = h('section', { class: 'wrap' }, h('div', { class: 'head' }, nearT, h('a', { class: 'btn alt', href: href('map') }, 'Open the map')), nearL);
  function places(loc) {
    var from = function (p) { return F.geo.haversine(loc, { lat: p.lat, lon: p.lon }); }; if (loc !== R.location && Math.min.apply(null, MAP.places.map(from)) > 160) return places(R.location);   /* nothing within 100 miles: show the season's own city */
    nearT.textContent = T.near + ' ' + (loc.source === 'device' || loc.label === 'Your location' ? 'you' : loc.label || R.location.label); nearL.textContent = '';
    MAP.places.map(function (p) { return { p: p, km: from(p) }; }).sort(function (a, b) { return a.km - b.km; }).slice(0, 3).forEach(function (x) { var mi = F.util.km2mi(x.km); nearL.appendChild(h('li', null, h('a', { href: href('map', 'id=' + encodeURIComponent(x.p.id)) }, h('span', { class: 'mi' }, (mi < 10 ? mi.toFixed(1) : Math.round(mi).toLocaleString('en-US')) + ' mi'), h('b', null, x.p.name), h('small', null, x.p.desc)))); });
  }
  places(R.location); F.geo.get({ season: id }).then(function (l) { places(l); weather(l); }, function () { weather(R.location); });

  /* ---------- page ---------- */
  [today, H.extra && H.extra({ h: h, S: S, href: href, now: F.now() }), wheel, shelf(T.films, R.counts.films, 'films', 'movies', DATA.films, 'movie'), shelf(T.books, R.counts.books, 'books', 'books', DATA.books.map(function (b) { return { title: b.t.replace('\u2019', '\''), author: b.a, year: String(b.y) }; }), 'book'), near].filter(Boolean).forEach(function (n) { main.appendChild(n); });
  app.appendChild(S.foot('Posters via Wikipedia, book covers via Open Library, weather via Open-Meteo.')); app.appendChild(S.bar('home'));
})(window);
