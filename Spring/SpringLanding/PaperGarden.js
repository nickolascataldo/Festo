/* Spring home: a pop-up garden cut from paper. Three hills hold a picture for every page. Tap the grass to plant a flower; they're still there next time. Below it, Today in the garden. */
(function () {
  'use strict';
  var F = Festo, h = F.dom.h, S = FestoSummer, A = SpringArt, R = S.R, app = document.querySelector('#app'), now = F.now(), day = F.util.dayOfYear(now), KEY = 'festo_spring_flowers';
  document.body.classList.add('sp', 'is-home'); app.textContent = '';

  /* ---------- the pop-up garden ---------- */
  var HILL = ['M0 58Q180 6 380 30T760 34T1120 20T1440 46V101H0z', 'M0 30Q160 60 340 40T720 16T1100 46T1440 22V101H0z', 'M0 44Q220 8 460 34T900 44T1240 16T1440 36V101H0z'], GREEN = ['#a9dc6f', '#6fc46a', '#3aa564'];
  var ROWS = [['clean', 'garden', 'movies', 'music'], ['map', 'countdown', 'books', 'kitchen'], ['store', 'wheel', 'weather', 'plant']];
  var kept = F.store.get(KEY, []) || [], KIND = ['tulip', 'daisy', 'daffodil', 'sunflower', 'marigold'], rows = [];
  function grow(f, fresh) { var e = S.raw('span', { class: 'fw' + (fresh ? ' is-new' : ''), style: { left: f.x + '%', top: f.y + '%', '--k': f.s || 1 } }, A(KIND[f.k % KIND.length])); rows[f.r].bed.appendChild(e); }
  function plant(r, x, y) { var f = { r: r, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, k: Math.floor(Math.random() * KIND.length), s: Math.round((.8 + Math.random() * .5) * 100) / 100 }; kept.push(f); if (kept.length > 80) { kept.shift(); draw(); } else grow(f, true); F.store.set(KEY, kept); count(); }
  function draw() { rows.forEach(function (r) { r.bed.textContent = ''; }); kept.forEach(function (f) { if (rows[f.r]) grow(f); }); }
  function count() { say.textContent = kept.length ? kept.length + (kept.length === 1 ? ' flower' : ' flowers') + ' in your garden' : 'Tap the grass to plant a flower'; clear.hidden = !kept.length; }
  var say = h('span', { role: 'status' }), clear = h('button', { class: 'txt', type: 'button', onclick: function () { var old = kept; kept = []; F.store.set(KEY, kept); draw(); count(); S.toast('Garden cleared', function () { kept = old; F.store.set(KEY, kept); draw(); count(); }); } }, 'Clear');
  function cell(m, i) {
    var st = { '--i': i }; if (m === 'plant') return S.raw('button', { class: 'ob ob-plant', type: 'button', style: st, onclick: function () { plant(Math.floor(Math.random() * 3), 4 + Math.random() * 92, 66 + Math.random() * 28); } }, '<span class="ob-a">' + A('can') + '</span><span class="tag">Plant a Flower</span>');
    return S.raw('a', { class: 'ob ob-' + m, href: S.href(m), style: st }, '<span class="ob-a">' + A(S.props[m]) + '</span><span class="tag">' + F.dom.esc(S.names[m]) + '</span>');
  }
  var left = h('p', { class: 'pu-left', role: 'timer' }), scene = h('section', { class: 'pu' },
    S.raw('div', { class: 'pu-sky', 'aria-hidden': 'true' }, '<span class="sky-sun">' + A('sun') + '</span><span class="cl k1">' + A('cloud') + '</span><span class="cl k2">' + A('cloud') + '</span><span class="cl k3">' + A('cloud') + '</span><span class="cl k4">' + A('cloud') + '</span><span class="kt">' + A('kite') + '</span><span class="tr1">' + A('tree') + '</span><span class="tr2">' + A('greentree') + '</span>'),
    h('header', { class: 'pu-h' }, h('h1', null, S.letters('Spring Haven')), left),
    h('nav', { class: 'pu-n', 'aria-label': 'Spring pages' }, ROWS.map(function (r, i) {
      var bed = h('div', { class: 'bed', 'aria-hidden': 'true' }), el = h('div', { class: 'hl h' + i, style: { '--g': GREEN[i] } }, S.raw('div', { class: 'hl-b', 'aria-hidden': 'true' }, '<svg viewBox="0 0 1440 100" preserveAspectRatio="none"><path d="' + HILL[i] + '" transform="translate(0 -7)" fill="#0b2a20" opacity=".10"/><path d="' + HILL[i] + '" transform="translate(0 -3)" fill="#0b2a20" opacity=".12"/><path d="' + HILL[i] + '" fill="' + GREEN[i] + '"/></svg><i></i>'), bed, h('div', { class: 'hl-r wrap' }, r.map(function (m, k) { return cell(m, i * 4 + k); }))); rows.push({ el: el, bed: bed });
      el.addEventListener('click', function (e) { if (e.target.closest('a, button')) return; var b = el.getBoundingClientRect(), y = (e.clientY - b.top) / b.height * 100; if (e.clientY < b.top + el.querySelector('.hl-b').offsetTop + 50) return; plant(i, (e.clientX - b.left) / b.width * 100, y); }); return el;
    })), h('div', { class: 'pu-c' }, say, clear));
  draw(); count(); S.petals(scene, innerWidth < 700 ? 12 : 26); S.clockHands(scene.querySelector('.pa-clock'));
  if (!F.motion.reduced() && matchMedia('(hover: hover)').matches) scene.addEventListener('pointermove', function (e) { scene.style.setProperty('--px', (e.clientX / innerWidth - .5).toFixed(3)); });
  function tick() { var g = F.until(R.countdown, F.now()), d = Math.ceil(g.seconds / 86400); left.textContent = g.on ? 'Spring is here. ' + d + (d === 1 ? ' day' : ' days') + ' left of it.' : d > 1 ? d + ' days until spring' : 'Spring starts tomorrow'; } tick(); setInterval(tick, 60000);

  /* ---------- today in the garden ---------- */
  var y = now.getFullYear(), st = F.store.get('festo_spring_garden', {}) || {}, fr = (st.frost || '04-15').split('-'), frost = new Date(y, fr[0] - 1, +fr[1]), G = SPRING_GROW; if ((now - frost) / 864e5 > 60) frost = new Date(y + 1, fr[0] - 1, +fr[1]);
  var can = G.map(function (p) { return { p: p, w: G.when(p, frost, now) }; }).sort(function (a, b) { return b.w.go - a.w.go || (a.w.at || 0) - (b.w.at || 0); }).slice(0, 3);
  var FACTS = window.FESTO_FACTS.spring, n = day % FACTS.length, ft = h('p', { 'aria-live': 'polite' }); function fact() { ft.textContent = FACTS[n].replace(/'(\w[^']*)'/g, '\u201c$1\u201d').replace(/'/g, '\u2019'); } fact();
  var film = SPRING_PICKS.films[day % SPRING_PICKS.films.length], poster = h('img', { alt: '', width: 160, height: 240, loading: 'lazy' }), rec = SPRING_RECIPES[day % SPRING_RECIPES.length], spots = h('ul', { class: 'td-sp' }), near = h('small', null, 'Gardens, blooms and birding');
  var song = h('b'), play = h('button', { class: 'play', type: 'button', onclick: function () { FestoRadio.play(); } }), radio = h('section', { class: 'td-r' }, S.raw('span', { class: 'td-ra', 'aria-hidden': 'true' }, A('birdhouse')), h('div', null, h('h2', null, 'Meadow radio'), song), play, S.raw('button', { class: 'skip', type: 'button', 'aria-label': 'Next station', onclick: function () { FestoRadio.next(); } }, S.line('next')));
  var today = h('section', { class: 'td' }, h('div', { class: 'wrap' }, h('h2', { class: 'td-t' }, 'Today in the garden'), h('div', { class: 'td-g' },
    h('section', { class: 'td-c td-grow' }, h('h2', null, can[0].w.go && can[1].w.go ? 'Plant these now' : 'What to grow next'), h('ul', null, can.map(function (x) { return h('li', null, S.raw('span', { 'aria-hidden': 'true' }, A(x.p.art)), h('div', null, h('b', null, x.p.name), h('small', null, x.w.text))); })), h('a', { class: 'btn', href: S.href('garden') }, 'Open my garden')),
    h('section', { class: 'td-c td-film' }, h('span', { class: 'cover' }, poster), h('div', null, h('h2', null, 'Tonight\u2019s film'), h('p', null, h('b', null, film.title), ' (' + film.year + ')'), h('a', { class: 'btn', href: S.href('movies', 'q=' + encodeURIComponent(film.title)) }, 'Where to watch'))),
    h('section', { class: 'td-c td-rec' }, SpringPhoto.img(rec.photo, 520, 300), h('div', null, h('h2', null, rec.name), h('p', null, rec.time + '. ' + rec.line), h('a', { class: 'btn', href: S.href('kitchen', 'r=' + rec.id) }, 'Get the recipe'))),
    h('section', { class: 'td-c td-near' }, h('h2', null, 'Get outside'), near, spots, h('a', { class: 'btn', href: S.href('map') }, 'Open the map')),
    h('section', { class: 'td-c td-fact' }, S.raw('span', { class: 'td-b', 'aria-hidden': 'true' }, A('butterfly')), h('div', null, h('h2', null, 'Did you know?'), ft, h('button', { class: 'btn alt', type: 'button', onclick: function () { n = (n + 1) % FACTS.length; fact(); } }, 'Another one'))),
    radio)));
  var books = h('section', { class: 'sp-strip wrap' }, h('div', { class: 'sp-sh' }, h('h2', null, 'Books for a park bench'), h('a', { href: S.href('books') }, 'See all 500')), h('div', { class: 'sp-posters', tabindex: '0', role: 'group', 'aria-label': 'Books for a park bench' }, SPRING_PICKS.books.map(function (b) { return S.poster(b, 'book'); })));
  [S.top('home'), h('main', { id: 'main' }, scene, today, books), S.foot('Posters via Wikipedia, book covers via Open Library. Photos from Unsplash.'), S.bar('home')].forEach(function (x) { app.appendChild(x); });
  FestoCovers.attach(poster, film, 'movie');
  F.geo.get({ season: 'spring' }).then(function (l) {
    SPRING_MAP.places.map(function (p) { return { p: p, mi: F.util.km2mi(F.geo.haversine(l, p)) }; }).sort(function (a, b) { return a.mi - b.mi; }).slice(0, 3).forEach(function (x) { spots.appendChild(S.raw('li', null, '<a href="' + S.href('map', 'id=' + x.p.id) + '">' + S.mini(x.p.cat) + '<span><b>' + F.dom.esc(x.p.name) + '</b><small>' + (x.mi < 1 ? 'Under a mile away' : Math.round(x.mi).toLocaleString('en-US') + ' miles away') + '</small></span></a>')); });
    near.textContent = 'Closest to ' + (l.source === 'device' ? 'you' : l.label);
  });
  FestoRadio.init('spring', { mini: false }); FestoRadio.on(function (s) { var x = FestoRadio.stations()[s.station]; if (!x) return; song.textContent = x.n; radio.classList.toggle('is-live', s.playing && !s.suspended); play.innerHTML = S.line(s.playing ? 'pause' : 'play'); play.setAttribute('aria-label', (s.playing ? 'Pause ' : 'Play ') + x.n); });
})();
