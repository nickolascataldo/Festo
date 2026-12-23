/* FESTO CHRISTMAS FRAME · photo version of the shared page frame (summer/frame.js) for the Christmas pages: a photo header, the phone tabs and a More sheet. Look: photo.css */
(function (global) {
  'use strict';
  var F = global.Festo, h = F.dom.h, S = global.FestoSummer, Ph = global.FestoPhoto, doc = document, top0 = S.top;
  var IC = { more: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="4"/>', countdown: '<rect x="4" y="5.500" width="16" height="15" rx="2.500"/><path d="M4 10h16M8.500 3v4M15.500 3v4"/>', movies: '<rect x="3.500" y="5" width="17" height="14" rx="2"/><path d="M8 5v14M16 5v14M3.500 9.500H8M3.500 14.500H8M16 9.500h4.500M16 14.500h4.500"/>', books: '<path d="M12 6.500C9.500 4.800 6.500 4.500 3.500 5v13.500c3-.5 6-.2 8.500 1.500 2.500-1.700 5.500-2 8.500-1.500V5c-3-.5-6-.2-8.500 1.500zM12 6.500V20"/>', workshop: '<path d="M4 9h16v4H4zM5.500 13v7.500h13V13M12 9v11.500M12 9C9 9 7 7.800 7 6s3.500-2.500 5 3c1.500-5.500 5-4.800 5-3s-2 3-5 3z"/>', weather: '<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500"/>' };
  S.ico = function (k) { return IC[k] ? '<svg class="ln" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linejoin="round" stroke-linecap="round">' + IC[k] + '</svg>' : S.line(k); };
  /* each page's header photo and what it is called here */
  var HERO = { movies: ['tv', 'Christmas Cinema'], books: ['book', 'Fireside Reads'], music: ['record', 'Hearth Music'], wheel: ['rink', 'What Should We Do?'], workshop: ['cr02', 'Santa\u2019s Workshop'], weather: ['path', 'Snow & Frost'] };
  S.names = { map: 'Christmas Map', store: 'Christmas Magic Shop', countdown: 'Holiday Countdown', movies: 'Christmas Cinema', books: 'Fireside Reads', music: 'Hearth Music', wheel: 'Spin Wheel', workshop: 'Santa\u2019s Workshop', weather: 'Snow & Frost' };

  S.top = function (now) {
    var e = top0(now), nav = e.querySelector('.links'); nav.textContent = '';
    [['home', 'Home'], ['map', 'Map'], ['store', 'Shop'], ['countdown', 'Countdown'], ['movies', 'Films'], ['books', 'Books'], ['music', 'Music']].forEach(function (m) { nav.appendChild(h('a', { href: m[0] === 'home' ? S.home : S.href(m[0]), 'aria-current': m[0] === now ? 'page' : null }, m[1])); });
    return e;
  };
  var more; function openMore() {
    if (!more) { more = S.sheet('More Christmas pages'); more.body.appendChild(h('h2', null, 'More Christmas')); more.body.appendChild(h('div', { class: 'xm-more' }, ['movies', 'books', 'music', 'wheel', 'workshop', 'weather'].map(function (m) { return h('a', { href: S.href(m) }, Ph.img(HERO[m][0], 220, 140), h('b', null, S.names[m])); }))); more.body.appendChild(h('a', { class: 'btn alt', href: F.url('hub', null, 'choose=1') }, 'Change season')); }
    more.open();
  }
  S.bar = function (now) {
    var main = ['home', 'map', 'store', 'countdown'];
    return h('nav', { class: 'bar', 'aria-label': 'Quick links' }, [['home', 'Home'], ['map', 'Map'], ['store', 'Shop'], ['countdown', 'Countdown']].map(function (t) { return S.raw('a', { href: t[0] === 'home' ? S.home : S.href(t[0]), 'aria-current': t[0] === now ? 'page' : null }, S.ico(t[0]) + '<span>' + t[1] + '</span>'); }), S.raw('button', { type: 'button', class: main.indexOf(now) < 0 ? 'is-now' : '', 'aria-haspopup': 'dialog', onclick: openMore }, S.ico('more') + '<span>More</span>'));
  };
  S.foot = function (credit) { return h('footer', { class: 'foot' }, h('div', { class: 'wrap' }, h('p', null, (credit ? credit + ' ' : '') + 'Photos from Unsplash.'), h('a', { href: F.url('hub', null, 'choose=1') }, 'All seasons'))); };
  S.page = function (o) {
    var app = doc.querySelector('#app'), H = HERO[o.module], main = h('main', { id: 'main', class: 'pg pg-' + o.module }), mast = h('div', { class: 'wrap mast-in' }, h('div', { class: 'mast-t' }, h('h1', null, o.title || (H ? H[1] : S.names[o.module])), o.line ? h('p', null, o.line) : null));
    doc.body.classList.add('is-' + o.module, 'xm'); app.textContent = '';
    [S.top(o.module), o.bare ? null : h('div', { class: 'mast', style: { '--ph': 'url("' + Ph(H[0], 2000, 760) + '")' } }, mast), main, S.foot(o.credit), S.bar(o.module)].filter(Boolean).forEach(function (n) { app.appendChild(n); });
    return { main: main, mast: mast };
  };
  /* small pictures: line icons on the map pins, photos everywhere else */
  var PIN = { trees: '<path d="M12 2.500L7 9h2.500L5 15h5.500v6h3v-6H19l-4.500-6H17z"/>', lights: '<path d="M12 3a6 6 0 0 0-3.500 10.900V16h7v-2.100A6 6 0 0 0 12 3zM9 19h6M10.500 21.500h3"/>', market: '<path d="M4 10V20h16V10M2.500 9L5 4h14l2.500 5a2.400 2.400 0 0 1-4.750 0 2.400 2.400 0 0 1-4.750 0 2.400 2.400 0 0 1-4.750 0A2.400 2.400 0 0 1 2.500 9zM10 20v-6h4v6"/>', santa: '<path d="M4 17C5 9 9 4 14 4c4 0 6 3 6.500 8M4 17h15M18 10.500L20.500 12M3 17h17v3.500H3z"/><circle cx="20.500" cy="13.500" r="1.800"/>', skating: '<path d="M7 3v12h11v-2c0-2-2-2.500-5-3V3zM8.500 15v4M15.500 15v4M4.500 19h14c1.500 0 2.500-1 2.500-2"/>', ski: '<path d="M2 20L9.500 7l4 7 2.500-4L22 20zM7 11.500l2.500 2 2-2.500"/>', sledding: '<path d="M3 13h15M5 13v5M16 13v5M2 18h16c2.500 0 4-1.500 4-4M6 13V9h9v4"/>' };
  var WH = { carols: 'record', cocoa: 'cocoa', cookies: 'ct04', gingerbread: 'cr02', lights: 'joy', movies: 'tv', santa: 'santa', skating: 'rink', sledding: 'sled', trees: 'farm' };
  S.mini = function (n) { return doc.body.classList.contains('is-map') ? '<svg class="mini ln" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linejoin="round" stroke-linecap="round">' + (PIN[n] || PIN.lights) + '</svg>' : '<img class="mini" src="' + Ph(WH[n] || 'bokeh', 260, 260) + '" alt="" width="130" height="130" loading="lazy">'; };
  global.FestoPhotoTag = function (n, w, hh) { return '<img src="' + Ph(n, w * 2, hh * 2) + '" alt="" width="' + w + '" height="' + hh + '" loading="lazy">'; };
  /* a photo snow globe: globe(photo) → { el, shake } */
  S.globe = function (name) { var box = h('span', { class: 'gl-scene' }, h('img', { class: 'on', src: Ph(name, 900, 900), alt: '' })), el = h('button', { class: 'gl-glass', type: 'button', 'aria-label': 'Shake the snow globe' }, box), s = S.snowIn(box, 110); el.addEventListener('click', function () { s.shake(1.2); if (!F.motion.reduced()) { el.classList.remove('shaken'); void el.offsetWidth; el.classList.add('shaken'); } }); return el; };
  var DISC = ['#8a1c20', '#1f5a3c', '#fbf3e2', '#c89a45', '#8a1c20', '#1f5a3c', '#fbf3e2', '#c89a45', '#8a1c20', '#1f5a3c']; S.colour = function (i) { return DISC[i % DISC.length]; };
  /* gentle snow over a box, drawn at screen resolution. snow(el, flakes) → { shake() } */
  S.snowIn = function (el, n) {
    var c = h('canvas', { class: 'xm-snow', 'aria-hidden': 'true' }), g = c.getContext('2d'), W, H, D = Math.min(2, global.devicePixelRatio || 1), f = [], push = 0, spin = 0, calm = F.motion.reduced(), seen = true; el.appendChild(c);
    function size() { W = el.clientWidth; H = el.clientHeight; c.width = W * D; c.height = H * D; g.setTransform(D, 0, 0, D, 0, 0); if (calm) paint(); }
    for (var i = 0; i < n; i++) f.push({ x: Math.random(), y: Math.random(), z: .35 + Math.random() * .65, p: Math.random() * 6.3, vx: 0, vy: 0 });
    function paint() { g.clearRect(0, 0, W, H); f.forEach(function (s) { var r = s.z * s.z * 3.4 + .5; g.globalAlpha = .35 + s.z * .6; g.beginPath(); g.arc(s.x * W, s.y * H, r, 0, 6.3); g.fillStyle = '#fff'; g.fill(); }); }
    var last = 0; function step(t) {
      if (seen && !doc.hidden) { var d = Math.min(.05, (t - last) / 1000); f.forEach(function (s) { s.vx *= .985; s.vy *= .985; s.x += (Math.sin(t / 1400 + s.p) * .012 + s.vx) * d; s.y += (.045 * s.z + .012 + s.vy) * d; if (s.y > 1.02) { s.y = -.02; s.x = Math.random(); } if (s.y < -.04) s.vy = Math.abs(s.vy) * .5; if (s.x > 1.02) s.x = -.02; if (s.x < -.02) s.x = 1.02; }); paint(); } last = t; requestAnimationFrame(step); }
    size(); if (global.ResizeObserver) new ResizeObserver(size).observe(el); if (global.IntersectionObserver) new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }).observe(el); if (!calm) requestAnimationFrame(step);
    return { shake: function (k) { f.forEach(function (s) { var a = Math.random() * 6.3, v = (.25 + Math.random() * .8) * (k || 1); s.vx += Math.cos(a) * v; s.vy += Math.sin(a) * v - .35 * (k || 1); }); if (calm) { f.forEach(function (s) { s.x = Math.random(); s.y = Math.random(); }); paint(); } } };
  };
})(window);
