/* Holiday Countdown: an advent calendar, a live clock to Christmas, one fact a day, and things to make. ?day=5 opens a door. */
(function () {
  'use strict';
  var F = Festo, h = F.dom.h, S = FestoSummer, Ph = FestoPhoto, A = window.FESTO_ADVENT, FACTS = window.FESTO_FACTS.christmas, now = F.now(), day = now.getMonth() === 11 ? now.getDate() : 0, KEY = 'festo_christmas_advent';
  var P = S.page({ module: 'countdown', bare: true }), st = F.store.get(KEY, null); if (!st || st.year !== now.getFullYear()) st = { year: now.getFullYear(), open: [] };

  /* ---------- advent calendar ---------- */
  var one = S.sheet('Today\u2019s plan'), btn = [], left = h('p', { class: 'cd-left', role: 'status' });
  function label(i) { btn[i].setAttribute('aria-label', 'December ' + (i + 1) + (st.open.indexOf(i + 1) >= 0 ? ', open: ' + A[i][1] : i + 1 > day ? ', still closed' : i + 1 === day ? ', today' : ', ready to open')); }
  function tally() { var ready = Math.min(24, day), c = st.open.filter(function (d) { return d <= ready; }).length; left.textContent = !day ? 'The first door opens December 1.' : c >= ready ? (ready < 24 ? 'All caught up. Come back tomorrow.' : 'Every door is open.') : (ready - c) + (ready - c === 1 ? ' door is' : ' doors are') + ' ready to open.'; }
  function open(i) {
    if (i + 1 > day) { S.toast(day ? (i === day ? 'This door opens tomorrow.' : 'This door opens December ' + (i + 1) + '.') : 'The first door opens December 1.'); btn[i].classList.remove('no'); void btn[i].offsetWidth; btn[i].classList.add('no'); return; }
    if (st.open.indexOf(i + 1) < 0) { st.open.push(i + 1); F.store.set(KEY, st); } btn[i].classList.add('is-open'); label(i); tally();
    var d = A[i]; one.body.textContent = ''; [h('div', { class: 'ms-hero' }, Ph.img(d[0], 760, 400, { loading: 'eager' })), h('div', { class: 'ms-ob' }, h('p', { class: 'ms-cost' }, 'December ' + (i + 1)), h('h2', null, d[1]), h('p', null, d[2]), h('a', { class: 'btn big', href: S.href(d[3], d[4] || null) }, d[5]))].forEach(function (n) { one.body.appendChild(n); }); one.open();
  }
  var grid = h('div', { class: 'cd-grid' }, A.map(function (d, i) { var b = h('button', { type: 'button', class: 'cd-d' + (i + 1 === day ? ' today' : '') + (i + 1 > day ? ' shut' : '') + (st.open.indexOf(i + 1) >= 0 ? ' is-open' : ''), onclick: function () { open(i); } }, h('span', { class: 'cd-in' }, Ph.img(d[0], 90, 90)), h('span', { class: 'cd-front' }, h('small', null, 'Dec'), h('b', null, String(i + 1)))); btn.push(b); return b; }));
  grid.appendChild(h('a', { class: 'cd-d cd-25', href: S.href('music'), 'aria-label': 'December 25, Christmas Day' }, h('span', { class: 'cd-front' }, h('small', null, 'Dec'), h('b', null, '25'))));
  btn.forEach(function (b, i) { label(i); }); tally();

  /* ---------- the clock ---------- */
  var cells = ['Days', 'Hours', 'Minutes', 'Seconds'].map(function (n) { var b = h('b', null, '00'); return [b, h('div', null, b, h('span', null, n))]; }), head = h('h2', null, 'Time until Christmas');
  function tick() { var g = F.until(S.R.countdown, F.now()), s = g.seconds; if (g.on) { head.textContent = 'Merry Christmas!'; s = 0; } [Math.floor(s / 86400), Math.floor(s % 86400 / 3600), Math.floor(s % 3600 / 60), s % 60].forEach(function (v, i) { var t = F.util.pad2(v); if (cells[i][0].textContent !== t) cells[i][0].textContent = t; }); }
  tick(); setInterval(tick, 1000);

  /* ---------- a fact a day ---------- */
  var RX = [[/dickens|a christmas carol|novel|poem|book/i, 'book'], [/card/i, 'cr14'], [/candy cane/i, 'ct02'], [/ginger/i, 'cr02'], [/jingle|carol|song|sing|silent night|music/i, 'record'], [/stocking/i, 'cd04'], [/light|electric|bulb/i, 'joy'], [/santa|nicholas|claus|elves|reindeer|rudolph/i, 'santa2'], [/tree|fir|spruce/i, 'farm'], [/wreath|mistletoe|holly|poinsettia/i, 'cd02'], [/cookie|pudding|cake|panettone|dinner|eat/i, 'ct04'], [/gift|present|wrap/i, 'gifts'], [/snow|white christmas|ice/i, 'path'], [/film|movie|tv/i, 'tv'], [/market/i, 'market']];
  function pic(t) { for (var i = 0; i < RX.length; i++) if (RX[i][0].test(t)) return RX[i][1]; return 'village'; }
  var n = F.util.dayOfYear(now) % FACTS.length, ft = h('p', { class: 'cd-ft', 'aria-live': 'polite' }), fi = h('img', { alt: '', width: 640, height: 300 }), fn = h('h2');
  function fact() { fn.textContent = 'Daily Holiday Fact #' + (n + 1); ft.textContent = FACTS[n].replace(/'/g, '\u2019'); fi.src = Ph(pic(FACTS[n]), 1100, 520); }
  fact(); var fbox = h('section', { class: 'cd-fact', id: 'fact' }, h('header', null, fn), h('div', null, h('h3', null, 'Did you know?'), ft, fi, h('button', { class: 'btn green', type: 'button', onclick: function () { n = (n + 1) % FACTS.length; fact(); } }, 'Explore more facts')));

  /* ---------- activities and kits ---------- */
  var ACT = [['cd04', 'Decorate your stocking', 'stocking'], ['cr07', 'Decorate an ornament', 'ornament'], ['cr02', 'Build a gingerbread house', 'house'], ['decor', 'Trim the tree', 'tree']]; ACT[3][0] = 'bokeh';
  var KIT = [['cr01', 'Ornament craft kit'], ['cr02', 'Gingerbread house kit'], ['cr04', 'Felt stocking kit'], ['cr03', 'Wreath-making kit']];
  P.main.appendChild(h('div', { class: 'cd-wrap' },
    h('header', { class: 'cd-top' }, h('h1', null, 'Holiday Countdown')),
    h('section', { class: 'cd-adv', 'aria-label': 'Advent calendar' }, h('img', { class: 'cd-bg', src: Ph('cabin', 1600, 1400), alt: '' }), h('div', { class: 'cd-ah' }, h('h2', null, 'Advent Countdown'), left), grid, h('div', { class: 'cd-clock', role: 'timer', 'aria-label': 'Time until Christmas' }, head, h('div', null, cells.map(function (c) { return c[1]; })))),
    fbox,
    h('section', { class: 'cd-act' }, h('h2', null, 'Festive Activities'), h('div', null, ACT.map(function (a) { return h('a', { href: S.href('workshop', 'board=' + a[2]) }, Ph.img(a[0], 420, 320), h('b', null, a[1])); }))),
    h('section', { class: 'cd-kits' }, h('h2', null, 'Featured DIY Kits'), h('div', null, KIT.map(function (k) { return h('a', { href: S.href('store') + '#crafts' }, Ph.img(k[0], 300, 240), h('b', null, k[1]), h('span', null, 'Shop now')); })))));
  S.snowIn(P.main.querySelector('.cd-adv'), 60);
  var ask = +new URLSearchParams(location.search).get('day'); if (ask > 0 && ask < 25) open(ask - 1);
})();
