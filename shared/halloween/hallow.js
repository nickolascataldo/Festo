/* FESTO HALLOWEEN FRAME · the Halloween version of the shared page frame (summer/frame.js): carved lettering, prop pictures, phone tabs with a More sheet,
   fog, embers and bats. Look: halloween.css. Props: art.js */
(function (global) {
  'use strict';
  var F = global.Festo, h = F.dom.h, S = global.FestoSummer, A = global.HalloweenArt, doc = document, top0 = S.top;
  var IC = { more: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="4"/>', countdown: '<path d="M6 3h12M6 21h12M7 3c0 5 10 7 10 18M17 3c0 5-10 7-10 18"/>' };
  S.ico = function (k) { return IC[k] ? '<svg class="ln" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">' + IC[k] + '</svg>' : S.line(k); };
  S.names = { map: 'Spectral Map', store: 'Coven Shop', countdown: 'Halloween Countdown', movies: 'Movie Crypt', books: 'Spooky Reads', music: 'Sound Vault', wheel: 'Wheel of Fate', pumpkin: 'Pumpkin Carving', weather: 'Moon & Mist' };
  var PIC = { map: 'scroll', store: 'sack', countdown: 'clock', movies: 'jars', books: 'book', music: 'phono', wheel: 'wheel', pumpkin: 'pumpkin', weather: 'ball' };

  S.top = function (now) {
    var e = top0(now), nav = e.querySelector('.links'); nav.textContent = '';
    [['home', 'Home'], ['map', 'Map'], ['store', 'Shop'], ['countdown', 'Countdown'], ['movies', 'Films'], ['books', 'Books'], ['music', 'Music']].forEach(function (m) { nav.appendChild(h('a', { href: m[0] === 'home' ? S.home : S.href(m[0]), 'aria-current': m[0] === now ? 'page' : null }, m[1])); });
    return e;
  };
  var more; function openMore() {
    if (!more) { more = S.sheet('More Halloween pages'); more.body.appendChild(h('h2', null, 'More Halloween')); more.body.appendChild(h('div', { class: 'hw-more' }, ['movies', 'books', 'music', 'pumpkin', 'wheel', 'weather'].map(function (m) { return S.raw('a', { href: S.href(m) }, A(PIC[m]) + '<b>' + F.dom.esc(S.names[m]) + '</b>'); }))); more.body.appendChild(h('a', { class: 'btn alt', href: F.url('hub', null, 'choose=1') }, 'Change season')); }
    more.open();
  }
  S.bar = function (now) {
    var main = [['home', 'Home'], ['map', 'Map'], ['store', 'Shop'], ['countdown', 'Countdown']], here = main.some(function (m) { return m[0] === now; });
    return h('nav', { class: 'bar', 'aria-label': 'Quick links' }, main.map(function (t) { return S.raw('a', { href: t[0] === 'home' ? S.home : S.href(t[0]), 'aria-current': t[0] === now ? 'page' : null }, S.ico(t[0]) + '<span>' + t[1] + '</span>'); }), S.raw('button', { type: 'button', class: here ? '' : 'is-now', 'aria-haspopup': 'dialog', onclick: openMore }, S.ico('more') + '<span>More</span>'));
  };
  S.foot = function (credit, extra) { return h('footer', { class: 'foot' }, h('div', { class: 'wrap' }, h('p', null, credit || ''), extra || null, h('a', { href: F.url('hub', null, 'choose=1') }, 'All seasons'))); };
  S.page = function (o) {
    var app = doc.querySelector('#app'), main = h('main', { id: 'main', class: 'pg pg-' + o.module }), mast = h('div', { class: 'wrap mast-in' }, h('div', { class: 'mast-t' }, h('h1', null, o.title || S.names[o.module]), o.line ? h('p', null, o.line) : null));
    if (o.mast) mast.insertAdjacentHTML('beforeend', o.mast);
    doc.body.classList.add('is-' + o.module, 'hw'); app.textContent = '';
    [S.top(o.module), o.bare ? null : h('div', { class: 'mast' }, mast), main, S.foot(o.credit), S.bar(o.module)].filter(Boolean).forEach(function (n) { app.appendChild(n); });
    return { main: main, mast: mast };
  };
  /* small props by name: map pins, wheel wedges, plan rows */
  var MINI = { paranormal: 'ghost', haunted: 'house', spirit: 'hat', historic: 'candle', graveyard: 'grave', 'diy-party': 'candybowl', 'ghost-hunt': 'ghost', 'diy-treats': 'corn', costume: 'hat', scream: 'pumpkin2', folklore: 'raven', 'w-spirit': 'sack', 'w-haunted': 'house' };
  S.mini = function (n) { return A(MINI[n] || (A.names.indexOf(n) >= 0 ? n : 'pumpkin'), 'mini'); };
  global.FestoSummerArt.mini = function (n) { return A.nest(MINI[n] || 'pumpkin', 42); };
  var DISC = ['#b8480c', '#4b2590', '#8b1730', '#0c6a66', '#a8660c', '#2f6a2c', '#6b2391', '#2b3a86']; S.colour = function (i) { return DISC[i % DISC.length]; };

  /* fog(el) adds three slow banks of mist; embers(el, n, colours) adds drifting sparks; bats(el, n) sends bats across now and then */
  S.fog = function (el) { var f = h('div', { class: 'fog', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')); el.appendChild(f); return f; };
  S.embers = function (el, n, cols) {
    var c = h('canvas', { class: 'embers', 'aria-hidden': 'true' }), g = c.getContext('2d'), W, H, D = Math.min(2, global.devicePixelRatio || 1), f = [], i, calm = F.motion.reduced(), seen = true, last = 0, dots = {}; el.appendChild(c); cols = cols || ['255,170,60', '255,120,30', '190,110,255'];
    cols.forEach(function (k) { var d = doc.createElement('canvas'), x = d.getContext('2d'), q; d.width = d.height = 48; q = x.createRadialGradient(24, 24, 0, 24, 24, 24); q.addColorStop(0, 'rgba(255,250,225,1)'); q.addColorStop(.18, 'rgba(' + k + ',.95)'); q.addColorStop(1, 'rgba(' + k + ',0)'); x.fillStyle = q; x.fillRect(0, 0, 48, 48); dots[k] = d; });
    for (i = 0; i < n; i++) f.push({ x: Math.random(), y: Math.random(), z: .25 + Math.random() * .75, p: Math.random() * 6.3, k: cols[i % cols.length] });
    function size() { W = el.clientWidth; H = el.clientHeight; c.width = W * D; c.height = H * D; g.setTransform(D, 0, 0, D, 0, 0); if (calm) paint(900); }
    function paint(t) { g.clearRect(0, 0, W, H); f.forEach(function (s) { var r = 3 + s.z * s.z * 13; g.globalAlpha = (.35 + .4 * Math.sin(t / 600 + s.p * 3)) * s.z + .08; g.drawImage(dots[s.k], s.x * W - r, s.y * H - r, r * 2, r * 2); }); }
    function step(t) { if (seen && !doc.hidden) { var d = Math.min(.05, (t - last) / 1000); f.forEach(function (s) { s.y -= (.012 + .03 * s.z) * d; s.x += Math.sin(t / 1700 + s.p) * .012 * d; if (s.y < -.04) { s.y = 1.04; s.x = Math.random(); } }); paint(t); } last = t; requestAnimationFrame(step); }
    size(); if (global.ResizeObserver) new ResizeObserver(size).observe(el); if (global.IntersectionObserver) new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }).observe(el); if (!calm) requestAnimationFrame(step);
  };
  S.bats = function (el, n) { for (var i = 0; i < n; i++) el.appendChild(S.raw('span', { class: 'flybat b' + i, 'aria-hidden': 'true' }, A('bat'))); };
  /* a creak, a pop or a bell: quiet, and only after a tap */
  S.blip = function (f, d, w) { try { if (F.audio && F.audio.blip) F.audio.blip(f, d || 60, w || 'triangle', .04); } catch (e) { /* no sound */ } };
  /* tilts the pumpkin clock's hands to the real time */
  S.clockHands = function (el) { function set() { var d = new Date(), s = d.getSeconds(), m = d.getMinutes() + s / 60, r = function (c, a) { var x = el.querySelector(c); if (x) x.style.transform = 'rotate(' + a + 'deg)'; }; r('.ck-h', (d.getHours() % 12 + m / 60) * 30); r('.ck-m', m * 6); r('.ck-s', s * 6); } set(); setInterval(set, 1000); };
})(window);
