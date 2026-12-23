/* Halloween home: the Witch's Apothecary. Every prop on the shelves opens a page. The pointer carries a light, and each candle can be snuffed or lit. Below it, Halloween Central. */
(function () {
  'use strict';
  var F = Festo, h = F.dom.h, S = FestoSummer, A = HalloweenArt, R = S.R, app = document.querySelector('#app'), now = F.now(), calm = F.motion.reduced(), day = F.util.dayOfYear(now);
  document.body.classList.add('hw', 'is-home'); app.textContent = '';

  /* ---------- the cabinet ---------- */
  function prop(id, art, label, ratio, mod, q, extra) { return S.raw('a', { class: 'ob ob-' + id, href: S.href(mod, q), style: { '--ra': ratio } }, A(art) + '<span class="lb">' + label + '</span>' + (extra || '')); }
  function candle(art, cls) { var b = S.raw('button', { class: 'cndl ' + cls, type: 'button', 'aria-pressed': 'true', 'aria-label': 'Candle', onclick: function () { var out = b.classList.toggle('out'); b.setAttribute('aria-pressed', String(!out)); S.blip(out ? 170 : 520, 90, 'sine'); dim(); } }, A(art)); return b; }
  function deco(art, cls) { return S.raw('span', { class: 'dc ' + cls, 'aria-hidden': 'true' }, A(art)); }
  function cell(id) { return h('div', { class: 'cell c-' + id }, [].slice.call(arguments, 1)); }
  var book = S.raw('div', { class: 'ob ob-book', style: { '--ra': 1.28 } }, A('book')); book.appendChild(h('a', { class: 'pgl', href: S.href('books') }, h('span', { class: 'lb' }, 'Spooky Reads'))); book.appendChild(h('a', { class: 'pgr', href: S.href('store') + '#crafts' }, h('span', { class: 'lb' }, 'Halloween Crafts')));
  var left = h('p', { class: 'ap-left', role: 'timer' }), sign = h('header', { class: 'ap-sign' }, candle('hatcandle', 'sg1'), h('div', null, h('h1', null, 'Happy Halloween'), left), candle('hatcandle', 'sg2'));
  var clock = prop('clock', 'clock', 'Halloween Countdown', 1.083, 'countdown'), room = h('section', { class: 'ap' }, h('div', { class: 'ap-cab' }, sign,
    h('nav', { class: 'ap-shelves', 'aria-label': 'Halloween pages' },
      cell('book', book, deco('spider', 'sp1')), cell('map', prop('map', 'scroll', 'Spectral Map', .885, 'map'), candle('stick', 'k1')), cell('ball', prop('ball', 'ball', 'Moon & Mist', .958, 'weather'), deco('potions', 'pt1')),
      cell('food', prop('food', 'cauldron', 'Treats', 1.13, 'store', null)), cell('film', candle('candle', 'k2'), prop('film', 'jars', 'Movie Crypt', 2.87, 'movies')), cell('shop', prop('shop', 'sack', 'Coven Shop', 1.087, 'store'), candle('candleS', 'k3')),
      cell('clock', clock), cell('carve', prop('carve', 'pumpkins', 'Pumpkin Carving', 2.26, 'pumpkin')), cell('music', prop('music', 'phono', 'Halloween Music', 1.125, 'music')), cell('wheel', prop('wheel', 'wheel', 'Wheel of Fate', .958, 'wheel')))),
    deco('web', 'wb1'), deco('web', 'wb2'), deco('raven', 'rv'), h('div', { class: 'ap-dark', 'aria-hidden': 'true' }), h('div', { class: 'eyes', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('i')));
  room.querySelector('.ob-food').href = S.href('store') + '#treats'; S.clockHands(clock); S.embers(room, innerWidth < 700 ? 22 : 46, ['255,170,60', '200,120,255', '120,255,210']);
  function dim() { var l = room.querySelectorAll('.cndl'), out = room.querySelectorAll('.cndl.out').length; room.style.setProperty('--dim', (.26 + out / l.length * .62).toFixed(2)); if (out === l.length && !room.classList.contains('all-out')) S.toast('Something is watching.'); room.classList.toggle('all-out', out === l.length); }
  room.addEventListener('pointermove', function (e) { var b = room.getBoundingClientRect(); room.style.setProperty('--x', (e.clientX - b.left) + 'px'); room.style.setProperty('--y', (e.clientY - b.top) + 'px'); });
  function tick() { var g = F.until(R.countdown, F.now()), s = g.seconds, d = Math.floor(s / 86400); left.textContent = g.on ? 'It\u2019s tonight' : d > 1 ? d + ' days until Halloween' : d === 1 ? 'One more night' : F.util.pad2(Math.floor(s / 3600)) + ':' + F.util.pad2(Math.floor(s % 3600 / 60)) + ':' + F.util.pad2(s % 60) + ' until Halloween'; } tick(); setInterval(tick, 1000);

  /* ---------- Halloween Central ---------- */
  var FACTS = window.FESTO_FACTS.halloween, n = day % FACTS.length, ft = h('p', { 'aria-live': 'polite' }); function fact() { ft.textContent = FACTS[n].replace(/'/g, '\u2019'); } fact();
  var FILMS = FestoHomeData.halloween.films, film = FILMS[day % FILMS.length], poster = h('img', { alt: '', width: 160, height: 240, loading: 'lazy' });
  var SHOP = [['costumes', 'hat', 'Costumes & Masks'], ['decor', 'pumpkin1', 'Decorations'], ['crafts', 'scissors', 'Arts & Crafts'], ['treats', 'candybowl', 'Treats & Snacks']];
  var spots = h('ol', { class: 'hc-spots' }), near = h('small', null, 'Real haunts, cemeteries and scream parks');
  var wave = h('span', { class: 'hc-wave', 'aria-hidden': 'true' }), i; for (i = 0; i < 28; i++) wave.appendChild(h('i', { style: { '--k': (.25 + Math.abs(Math.sin(i * 1.7) * Math.cos(i * .6)) * .75).toFixed(2), '--d': (i % 7 * .11).toFixed(2) + 's' } }));
  var song = h('b'), play = h('button', { class: 'play', type: 'button', onclick: function () { FestoRadio.play(); } }), radio = h('section', { class: 'hc-p hc-radio' }, S.raw('span', { class: 'hc-ra' }, A('phono')), h('div', null, h('h2', null, 'Halloween Radio'), song, wave), play, S.raw('button', { class: 'skip', type: 'button', 'aria-label': 'Next station', onclick: function () { FestoRadio.next(); } }, S.line('next')));
  var central = h('section', { class: 'hc' }, S.raw('div', { class: 'hc-sky', 'aria-hidden': 'true' }, '<span class="moon"></span>' + A('house', 'hc-house') + A('tree', 'tl') + A('tree', 'tr')), h('div', { class: 'wrap' }, h('h2', { class: 'hc-t' }, 'Halloween ', h('span', null, 'Central')),
    h('div', { class: 'hc-g' },
      h('section', { class: 'hc-p hc-map' }, h('div', { class: 'hc-mt' }, h('h2', null, 'Locate spooky spots'), near), S.raw('span', { class: 'hc-roads', 'aria-hidden': 'true' }, roads()), spots, h('a', { class: 'btn lime', href: S.href('map') }, 'Open the map')),
      h('section', { class: 'hc-p hc-store' }, h('h2', { class: 'hc-tab' }, 'Store'), h('ul', null, SHOP.map(function (s) { return h('li', null, S.raw('a', { href: S.href('store') + '#' + s[0] }, A(s[1]) + '<b>' + F.dom.esc(s[2]) + '</b><span aria-hidden="true">\u203a</span>')); }))),
      h('section', { class: 'hc-p hc-film' }, h('span', { class: 'cover' }, poster), h('div', null, h('h2', null, 'Movie night'), h('p', { class: 'hc-num' }, '601 films'), h('p', null, 'Tonight\u2019s pick is ', h('b', null, film.title), ' (' + film.year + ').'), h('a', { class: 'btn', href: S.href('movies', 'q=' + encodeURIComponent(film.title)) }, 'See where to watch'))),
      h('section', { class: 'hc-p hc-carve' }, h('h2', null, 'Pumpkin carving'), S.raw('span', { class: 'hc-pk' }, A('pumpkin')), h('p', null, 'Carve one here first. No scooping.'), h('a', { class: 'btn violet', href: S.href('pumpkin') }, 'Start carving')),
      h('section', { class: 'hc-p hc-fact' }, S.raw('span', { class: 'hc-sk' }, A('skull')), h('div', null, h('h2', null, 'Daily fright fact'), ft, h('button', { class: 'btn alt', type: 'button', onclick: function () { n = (n + 1) % FACTS.length; fact(); } }, 'Another one'))),
      radio)));
  /* the little street map: decoration behind the list of real places */
  function roads() { var L = ['M-10 60Q160 90 260 40T560 80T900 30', 'M40 270Q180 190 320 230T640 170T920 220', 'M120-10Q150 120 90 280', 'M330-10Q300 110 400 280', 'M560-10Q600 130 540 280', 'M760-10Q720 140 800 280', 'M-10 160Q220 130 420 150T910 120']; return '<svg viewBox="0 0 900 260" preserveAspectRatio="xMidYMid slice"><g fill="none" stroke="#3a4a6a" stroke-width="7" stroke-linecap="round">' + L.map(function (d) { return '<path d="' + d + '"/>'; }).join('') + '</g><g fill="none" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 12"><path class="rt" stroke="#7dffa0" d="M96 214Q180 190 320 230T560 186"/><path class="rt" stroke="#ff9a3c" d="M352 146Q560 160 760 128"/></g></svg>'; }
  S.fog(central); S.bats(central, 3); S.embers(central, innerWidth < 700 ? 16 : 34);

  var L = FestoHomeData.halloween;
  function strip(title, mod, all, list, kind) { return h('section', { class: 'hw-strip wrap' }, h('div', { class: 'hw-sh' }, h('h2', null, title), h('a', { href: S.href(mod) }, all)), h('div', { class: 'hw-posters', tabindex: '0', role: 'group', 'aria-label': title }, list.map(function (it) { var img = h('img', { alt: '', width: 256, height: 384, loading: 'lazy' }), a = h('a', { href: S.href(mod, 'q=' + encodeURIComponent(it.title)) }, h('span', { class: 'cover' }, img), h('b', null, it.title), h('small', null, kind === 'book' ? it.author : it.year)); FestoCovers.attach(img, it, kind); return a; }))); }
  [S.top('home'), h('main', { id: 'main' }, room, central, h('div', { class: 'hw-shelf' }, strip('Books for a dark night', 'books', 'See all 500', L.books.map(function (b) { return { title: b.t, author: b.a, year: String(b.y) }; }), 'book'))), S.foot('Posters via Wikipedia, book covers via Open Library.', h('a', { href: document.body.getAttribute('data-edition') }, 'Halloween, the first version')), S.bar('home')].forEach(function (x) { app.appendChild(x); });
  FestoCovers.attach(poster, film, 'movie');

  /* ---------- the nearest real places ---------- */
  F.geo.get({ season: 'halloween' }).then(function (l) {
    var seen = {}; HALLOWEEN_MAP.places.map(function (p) { return { p: p, mi: F.util.km2mi(F.geo.haversine(l, p)) }; }).sort(function (a, b) { return a.mi - b.mi; }).filter(function (x) { seen[x.p.cat] = (seen[x.p.cat] || 0) + 1; return seen[x.p.cat] < 3; }).slice(0, 4).forEach(function (x, i) { spots.appendChild(S.raw('li', { class: i % 2 ? 'or' : '' }, '<a href="' + S.href('map', 'id=' + x.p.id) + '"><span class="hpin">' + S.mini(x.p.cat) + '</span><b>' + F.dom.esc(x.p.name.replace(/\s*\(.*\)/, '')) + '</b><small>' + (x.mi < 1 ? 'Under a mile' : Math.round(x.mi).toLocaleString('en-US') + ' miles') + '</small></a>')); });
    near.textContent = 'Closest to ' + (l.source === 'device' ? 'you' : l.label);
  });
  FestoRadio.init('halloween', { mini: false }); FestoRadio.on(function (s) { var x = FestoRadio.stations()[s.station]; if (!x) return; song.textContent = x.n; radio.classList.toggle('is-live', s.playing && !s.suspended); play.innerHTML = S.line(s.playing ? 'pause' : 'play'); play.setAttribute('aria-label', (s.playing ? 'Pause ' : 'Play ') + x.n); });
})();
