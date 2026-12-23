/* FESTO SPRING FRAME · the Spring version of the shared page frame (summer/frame.js): cut-paper letters, paper props, phone tabs with a More sheet and drifting petals.
   Look: spring.css. Pictures: art.js */
(function (global) {
  'use strict';
  var F = global.Festo, h = F.dom.h, S = global.FestoSummer, A = global.SpringArt, doc = document, top0 = S.top;
  var IC = { more: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="4"/>', garden: '<path d="M12 21v-9M12 13C12 8 8 6 4 6c0 5 3 7 8 7zM12 11c0-5 4-7 8-7 0 5-3 7-8 7z"/>', store: null };
  S.ico = function (k) { return IC[k] ? '<svg class="ln" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">' + IC[k] + '</svg>' : S.line(k); };
  S.names = { map: 'Garden Trails', store: 'Garden Shop', garden: 'My Garden', movies: 'Garden Cinema', books: 'Spring Reads', music: 'Meadow Music', wheel: 'Spring Spinner', weather: 'Rain or Shine', kitchen: 'Spring Kitchen', clean: 'Fresh Start', countdown: 'First Day of Spring' };
  S.props = { map: 'signpost', store: 'stall', garden: 'greenhouse', movies: 'screen', books: 'reads', music: 'birdhouse', wheel: 'pinwheel', weather: 'umbrella', kitchen: 'tart', clean: 'house', countdown: 'clock' };

  /* letters(text): each letter is its own scrap of coloured paper, read out as one word */
  S.letters = function (t) { var i = 0; return h('span', { class: 'cut' }, h('span', { class: 'sr' }, t), h('span', { 'aria-hidden': 'true' }, t.split(' ').map(function (w) { return h('span', { class: 'cw' }, w.split('').map(function (l) { return h('i', { class: 'l' + i++ % 5 }, l); })); }))); };

  S.top = function (now) {
    var e = top0(now), nav = e.querySelector('.links'); nav.textContent = '';
    [['home', 'Home'], ['garden', 'Garden'], ['map', 'Map'], ['store', 'Shop'], ['kitchen', 'Recipes'], ['movies', 'Films'], ['books', 'Books'], ['music', 'Music']].forEach(function (m) { nav.appendChild(h('a', { href: m[0] === 'home' ? S.home : S.href(m[0]), 'aria-current': m[0] === now ? 'page' : null }, m[1])); });
    return e;
  };
  var more; function openMore() {
    if (!more) { more = S.sheet('More Spring pages'); more.body.appendChild(h('h2', null, 'More Spring')); more.body.appendChild(h('div', { class: 'sp-more' }, ['kitchen', 'clean', 'movies', 'books', 'music', 'wheel', 'weather', 'countdown'].map(function (m) { return S.raw('a', { href: S.href(m) }, A(S.props[m]) + '<b>' + F.dom.esc(S.names[m]) + '</b>'); }))); more.body.appendChild(h('a', { class: 'btn alt', href: F.url('hub', null, 'choose=1') }, 'Change season')); }
    more.open();
  }
  S.bar = function (now) {
    var main = [['home', 'Home'], ['garden', 'Garden'], ['map', 'Map'], ['store', 'Shop']], here = main.some(function (m) { return m[0] === now; });
    return h('nav', { class: 'bar', 'aria-label': 'Quick links' }, main.map(function (t) { return S.raw('a', { href: t[0] === 'home' ? S.home : S.href(t[0]), 'aria-current': t[0] === now ? 'page' : null }, S.ico(t[0]) + '<span>' + t[1] + '</span>'); }), S.raw('button', { type: 'button', class: here ? '' : 'is-now', 'aria-haspopup': 'dialog', onclick: openMore }, S.ico('more') + '<span>More</span>'));
  };
  S.foot = function (credit) { return h('footer', { class: 'foot' }, S.fringe(), h('div', { class: 'wrap' }, h('p', null, credit || ''), h('a', { href: F.url('hub', null, 'choose=1') }, 'All seasons'))); };
  S.page = function (o) {
    var app = doc.querySelector('#app'), main = h('main', { id: 'main', class: 'pg pg-' + o.module }), mast = h('div', { class: 'wrap mast-in' }, h('div', { class: 'mast-t' }, h('h1', null, o.title || S.names[o.module]), o.line ? h('p', null, o.line) : null));
    doc.body.classList.add('is-' + o.module, 'sp'); app.textContent = '';
    [S.top(o.module), o.bare ? null : h('div', { class: 'mast' }, mast), main, S.foot(o.credit), S.bar(o.module)].filter(Boolean).forEach(function (n) { app.appendChild(n); });
    return { main: main, mast: mast };
  };

  /* small pictures by name: map pins, wheel wedges, plan rows */
  var MINI = { gardens: 'tulip', blooms: 'blossom', trails: 'boot', birds: 'binos', picnic: 'basket', garden: 'seedling', bloom: 'blossom', bake: 'cake', market: 'carrot', rain: 'boots', press: 'press', clear: 'broom' };
  S.mini = function (n) { return A(MINI[n] || (A.names.indexOf(n) >= 0 ? n : 'daisy'), 'mini'); };
  global.FestoSummerArt.mini = function (n) { return A.nest(MINI[n] || (A.names.indexOf(n) >= 0 ? n : 'daisy'), 46); };
  var DISC = ['#d92f63', '#1b7a50', '#7452d6', '#1c78ad', '#c4570c', '#16806f', '#b8407f', '#4b7a14', '#5a5fd0', '#a86a00']; S.colour = function (i) { return DISC[i % DISC.length]; };

  /* fringe(): the row of paper flowers along the top of the footer. petals(el, n): petals drifting down, on a canvas */
  S.fringe = function () { var N = ['tulip', 'daisy', 'daffodil', 'tulip', 'marigold', 'daisy'], x = '', i; for (i = 0; i < 26; i++) x += '<span style="--k:' + (.72 + i * 37 % 10 / 22).toFixed(2) + '">' + A(N[i * 5 % 6]) + '</span>'; return S.raw('div', { class: 'fringe', 'aria-hidden': 'true' }, x); };
  S.petals = function (el, n, cols) {
    var c = h('canvas', { class: 'petals', 'aria-hidden': 'true' }), g = c.getContext('2d'), W, H, D = Math.min(2, global.devicePixelRatio || 1), f = [], i, calm = F.motion.reduced(), seen = true, last = 0; cols = cols || ['#ffc2d4', '#ff9dbb', '#fff']; el.appendChild(c); if (calm) return;
    for (i = 0; i < n; i++) f.push({ x: Math.random(), y: Math.random() * 1.1 - .1, z: .5 + Math.random() * .7, p: Math.random() * 6.3, k: cols[i % cols.length] });
    function size() { W = el.clientWidth; H = el.clientHeight; c.width = W * D; c.height = H * D; }
    function paint(t) { g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); f.forEach(function (s) { var a = t / 900 + s.p, r = 9 * s.z; g.save(); g.translate(s.x * W, s.y * H); g.rotate(a); g.scale(1, .45 + .5 * Math.abs(Math.sin(a * 1.3))); [['rgba(11,42,32,.16)', 1.6], [s.k, 0]].forEach(function (q) { g.fillStyle = q[0]; g.beginPath(); g.moveTo(0, -r + q[1]); g.bezierCurveTo(r, -r * .6 + q[1], r * .7, r * .8 + q[1], 0, r + q[1]); g.bezierCurveTo(-r * .7, r * .8 + q[1], -r, -r * .6 + q[1], 0, -r + q[1]); g.fill(); }); g.restore(); }); }
    function step(t) { if (seen && !doc.hidden) { var d = Math.min(.05, (t - last) / 1000); f.forEach(function (s) { s.y += (.03 + .03 * s.z) * d; s.x += (.012 + Math.sin(t / 1500 + s.p) * .02) * d; if (s.y > 1.05) { s.y = -.05; s.x = Math.random(); } if (s.x > 1.03) s.x = -.02; }); paint(t); } last = t; requestAnimationFrame(step); }
    size(); if (global.ResizeObserver) new ResizeObserver(size).observe(el); if (global.IntersectionObserver) new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }).observe(el); requestAnimationFrame(step);
  };
  S.blip = function (f, d, w) { try { if (F.audio && F.audio.blip) F.audio.blip(f, d || 60, w || 'triangle', .04); } catch (e) { /* no sound */ } };
  S.clockHands = function (el) { function set() { var d = new Date(), s = d.getSeconds(), m = d.getMinutes() + s / 60, r = function (c, a) { var x = el.querySelector(c); if (x) x.style.transform = 'rotate(' + a + 'deg)'; }; r('.ck-h', (d.getHours() % 12 + m / 60) * 30); r('.ck-m', m * 6); r('.ck-s', s * 6); } set(); setInterval(set, 1000); };
  /* poster(kind, item): a film or book cover that opens it in the full list */
  S.poster = function (it, kind) { var img = h('img', { alt: '', width: 256, height: 384, loading: 'lazy' }), a = h('a', { href: S.href(kind === 'book' ? 'books' : 'movies', 'q=' + encodeURIComponent(it.title)) }, h('span', { class: 'cover' }, img), h('b', null, it.title), h('small', null, kind === 'book' ? it.author : it.year)); global.FestoCovers.attach(img, it, kind); return a; };
})(window);
