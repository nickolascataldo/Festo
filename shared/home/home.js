/* ==========================================================================
   FESTO HOME · one home screen for all four seasons
     hero        works like a film's menu screen: the season's living picture (world.js), and a menu that moves the camera
                 to the thing you point at. Arrow keys, hover, swipe and tapping objects in the scene all work
     music       the season's radio (shared/radio/radio.js), which keeps playing from page to page
     today       the weather where you are, tonight's film, today's book, and the plan you saved from the wheel
     tiles       every page in the season registry, each with its own picture
     wheel       the Activity Wheel's real wedges and ideas; Save puts one in the same plan the full wheel uses
     fact        shared/seasons/<season>.facts.js, a new one each day
     shelves     featured films and books, with covers from shared/engines/covers.js
     nearby      the three featured map places closest to the visitor (or the season's default city)
     wallpapers  pictures from shared/img/world/ at 1080x1920 and 2560x1440
   Colours live in tokens.css under [data-season]. Motion stops for visitors who ask for less of it.
   ========================================================================== */
(function (global) {
  'use strict';
  var F = global.Festo, A = global.FestoArt, doc = document, h = F.dom.h;
  var id = doc.documentElement.getAttribute('data-season'), R = F.seasons.get(id);
  var reduced = F.motion.reduced();
  var $ = function (s) { return doc.querySelector(s); };
  var ORDER = ['spring', 'summer', 'halloween', 'christmas'];
  /* spots: where the camera goes for each menu item, as fractions of the full picture, then how close.
     cuts: items with no object in the picture cut to another one: [desktop file, phone file, focus point] */
  var TEXT = {
    spring: { line: { on: 'The cherry trees are out. Pick a garden and go.', off: 'Spring starts {date}. Plan your first garden trip now.' }, tick: 880, fact: 'Spring fact of the day', wheel: 'What should we do today?', near: 'Gardens and trails near',
      spots: { movies: [.84, .24], music: [.335, .2], weather: [.24, .36], store: [.71, .62], books: [.37, .68], wheel: [.55, .74] }, cuts: { map: [2, 3, '50% 55%'] }, walls: ['Glasshouse desk', 'Potting bench', 'Cherry avenue', 'Tulip bank'], desk: ['Glasshouse', 'Cherry avenue'],
      tiles: { map: 'Gardens, blooms and birding', movies: 'Bright films for light evenings', books: 'Garden stories and romances', wheel: 'Spin for a spring quest', store: 'Wear, make, decorate, taste', music: 'Birdsong and meadow folk', weather: 'Pollen, rain and sunshine' } },
    summer: { line: { on: 'Find a beach, then find a barbecue.', off: 'Summer starts {date}. Pick your beach now.' }, tick: 740, fact: 'Summer fact of the day', wheel: 'Pick today\u2019s adventure', near: 'Summer spots near',
      spots: { weather: [.685, .46], map: [.57, .6], game: [.455, .55], movies: [.34, .19], wheel: [.735, .75], store: [.88, .82], music: [.14, .6], books: [.505, .82, 1.7] }, cuts: {}, walls: ['Sundown drink', 'Longboard', 'Tiki lights', 'Lupin meadow'], desk: ['Beach bar', 'Lupin meadow'],
      tiles: { map: 'Beaches, pools and markets', movies: 'Films for long evenings', books: 'Page-turners for the sand', wheel: 'Spin for a summer day', game: 'Stack scoops, beat your best', store: 'Swim, wear, outdoors, eat', music: 'Playlists for the beach', weather: 'UV, heat and sunset' } },
    halloween: { line: { on: 'The cauldron\u2019s on. Pick your poison.', off: 'The cauldron\u2019s on. Pick your poison.' }, tick: 440, fact: 'Daily fright fact', wheel: 'Choose tonight\u2019s haunt', near: 'Haunts near',
      spots: { weather: [.402, .2], books: [.385, .6], wheel: [.635, .5], music: [.87, .42], pumpkin: [.15, .84] }, cuts: { map: [2, 3, '45% 50%'], movies: [3, 4, '40% 35%'], store: [3, 4, '60% 80%'] }, walls: ['The spellbook', 'Cauldron smoke', 'Lamplight', 'Crooked house'], desk: ['Witch\u2019s greenhouse', 'Lamplight', 'Crooked house'],
      tiles: { map: 'Haunts, graves and ghost tours', movies: 'Slashers, ghosts and family films', books: 'Gothic novels and ghost stories', wheel: 'Spin for tonight\u2019s plan', pumpkin: 'Carve, stencil and save', store: 'Costumes, decor and treats', music: 'Songs for the witching hour', weather: 'Moon phase and mist' } },
    christmas: { line: { on: 'Merry Christmas. The fire\u2019s lit and the tree\u2019s on.', off: 'The fire\u2019s lit and the cocoa\u2019s hot. Come in.' }, tick: 660, fact: 'Festive fact of the day', wheel: 'Plan a cozy night', near: 'Lights and rinks near',
      spots: { weather: [.5, .24], workshop: [.17, .34], books: [.4, .68], wheel: [.605, .66], movies: [.87, .7], music: [.86, .33], store: [.71, .66] }, cuts: { map: [2, 4, '50% 45%'] }, walls: ['The tree', 'Snow at the window', 'Stockings', 'Silent street'], desk: ['Fireside', 'Silent street'],
      tiles: { map: 'Lights, rinks, slopes and Santa', movies: 'Holiday films for the couch', books: 'Fireside stories and classics', wheel: 'Spin for tonight\u2019s plan', workshop: 'Trim a tree and save it', store: 'Sweaters, decor and treats', music: 'Playlists by the fire', weather: 'Snowfall and wind chill' } }
  }, T = TEXT[id];

  /* season data: Halloween has its own file, the others keep theirs in the luxe landing config */
  var own = (global.FestoHomeData || {})[id], L = !own && global.FestoLuxe && global.FestoLuxe.seasons[id].landing;
  var DATA = own || { books: L.shelf.books, films: L.cinema.films };
  var PIC = F.rootUrl + 'shared/img/world/' + id;
  var mods = {}; R.modules.forEach(function (m) { mods[m.id] = m; });
  function href(m, q) { return F.url(id, m, q); }
  function raw(tag, attrs, html) { var e = h(tag, attrs); e.innerHTML = html; return e; }

  var LINE = {
    home: '<path d="M4 20V11l8-7 8 7v9h-5.500v-5.500h-5V20z"/>', map: '<path d="M9 5L4 7v13l5-2 6 2 5-2V5l-5 2zM9 5v13M15 7v13"/>', store: '<path d="M5 8h14l1 12H4zM9 8V7a3 3 0 0 1 6 0v1"/>',
    music: '<path d="M9 18V6l10-2v12"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>', weather: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400"/>',
    grid: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>', arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', play: '<path d="M8 5l11 7-11 7z" fill="currentColor"/>', pause: '<path d="M8 5v14M16 5v14" stroke-width="4"/>', next: '<path d="M6 6l9 6-9 6zM18 6v12"/>', down: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>'
  };
  function line(k) { return '<svg class="ln" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">' + LINE[k] + '</svg>'; }

  /* ---------- header + hero ---------- */
  var tabs = (R.tabs || []).filter(function (t) { return mods[t]; }).slice(0, 3);
  var top = h('header', { class: 'top' },
    h('a', { class: 'brand', href: F.url('hub', null, 'choose=1'), title: 'All seasons' }, 'Festo'),
    h('nav', { class: 'switch', 'aria-label': 'Change season' }, ORDER.map(function (s) {
      var n = F.seasons.get(s).name; return raw('a', { href: F.url(s, 'landing'), 'aria-label': n, title: n, 'aria-current': s === id ? 'page' : null }, A.mark(s)); })));

  var lineEl = h('p', { class: 'line' }), now0 = F.until(R.countdown, F.now());
  lineEl.textContent = (now0.on ? T.line.on : T.line.off).replace('{date}', now0.date.toLocaleDateString('en-US', { month: 'long', day: 'numeric' }));
  var UNITS = ['days', 'hrs', 'min', 'sec'], cells = {};
  var count = h('div', { class: 'count', role: 'timer' }, UNITS.map(function (u) { cells[u] = h('b', null, '--'); return h('span', { class: 'cell' }, cells[u], h('small', null, u)); }));
  var until = h('p', { class: 'until' }), scene = h('div', { class: 'scene' }), spots = h('div', { class: 'spots', 'aria-hidden': 'true' }), veil = h('div', { class: 'veil' });
  var MENU = ['map', 'pumpkin', 'workshop', 'game', 'movies', 'books', 'wheel', 'music', 'store', 'weather'].filter(function (m) { return mods[m]; });
  var items = MENU.map(function (m) { return h('a', { href: href(m), 'data-m': m }, h('b', null, mods[m].title), h('small', null, T.tiles[m])); });
  var menu = h('nav', { class: 'menu', 'aria-label': R.name }, items);
  var hero = h('section', { class: 'hero', 'aria-label': R.name }, scene, spots, h('div', { class: 'hero-in' },
    h('div', { class: 'title' }, h('h1', null, R.name), lineEl), menu, h('div', { class: 'clock' }, h('button', { class: 'sound', type: 'button' }), h('div', null, until, count))), veil);
  var dots = MENU.filter(function (m) { return T.spots[m]; }).map(function (m) { var a = h('a', { class: 'spot', href: href(m), tabindex: '-1', 'data-m': m }, h('i'), h('span', null, mods[m].title)); a.at = T.spots[m]; spots.appendChild(a); return a; });
  var cam, picked = null, small = global.matchMedia('(max-width: 760px)'), safe = null;
  function pin(place) {                            /* world.js calls this as the camera moves: keep each dot on its object, clear of the words */
    var W = hero.clientWidth, H = hero.clientHeight;
    if (!safe || safe[2] !== W || safe.h !== H) { var b = hero.getBoundingClientRect(), t = hero.querySelector('.title').getBoundingClientRect(), n = menu.getBoundingClientRect(), k = count.getBoundingClientRect(); safe = small.matches ? [0, t.top - b.top - 24, W] : [Math.max(t.right, n.right) - b.left + 16, k.top - b.top - 60, W, k.left - b.left - 30]; safe.h = H; }
    dots.forEach(function (a) {
      var p = place(a.at[0], a.at[1]); a.style.transform = 'translate(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px)';
      a.hidden = p[0] < Math.max(26, safe[0]) || p[0] > W - 26 || p[1] < 96 || p[1] > (small.matches ? safe[1] : H - 40) || (!small.matches && p[1] > safe[1] && p[0] > safe[3]); a.classList.toggle('flip', p[0] > W - 190);
    });
  }
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { safe = null; });
  function pick(m) {
    if (m === picked || !cam) return; picked = m;
    items.concat(dots).forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-m') === m); }); hero.classList.toggle('is-picking', !!m);
    var at = m && T.spots[m], cut = m && T.cuts[m]; if (scene.classList.contains('is-plain')) return; cam.scene(cut, cut && cut[2]); if (at) cam.look(at[0], at[1], at[2]); else if (!cut) cam.wide();
  }
  function held(e) { return e.altKey || e.ctrlKey || e.metaKey || e.shiftKey; }
  items.forEach(function (a, i) {
    var m = a.getAttribute('data-m');
    a.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') pick(m); }); a.addEventListener('focus', function () { if (a.matches(':focus-visible')) pick(m); });
    a.addEventListener('keydown', function (e) { var d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d && !held(e)) { e.preventDefault(); items[(i + d + items.length) % items.length].focus(); } });
  });
  menu.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && !menu.contains(doc.activeElement)) pick(null); });
  menu.addEventListener('focusout', function (e) { if (!menu.contains(e.relatedTarget)) pick(null); });
  doc.addEventListener('keydown', function (e) { if (/^Arrow(Down|Up)$/.test(e.key) && !held(e) && doc.activeElement === doc.body && global.scrollY < 40) { e.preventDefault(); items[e.key === 'ArrowDown' ? 0 : items.length - 1].focus(); } });
  dots.forEach(function (a) { a.addEventListener('pointerenter', function () { items.forEach(function (x) { x.classList.toggle('hint', x.getAttribute('data-m') === a.getAttribute('data-m')); }); }); a.addEventListener('pointerleave', function () { items.forEach(function (x) { x.classList.remove('hint'); }); }); });
  /* opening something: the camera rushes in, then the page changes */
  var touch = global.matchMedia('(hover: none)'), CAN = 'onpagereveal' in global;
  function toCard(m) { var a = items[MENU.indexOf(m)]; menu.scrollTo({ left: a.offsetLeft - 20, behavior: reduced ? 'auto' : 'smooth' }); }
  hero.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-m]'); if (!a || !cam || e.button || held(e)) return; var m = a.getAttribute('data-m');
    /* touch has no hover: the first tap shows you the thing, the second opens it. The phone's labelled cards open at once */
    if (touch.matches && picked !== m && (a.classList.contains('spot') || !small.matches)) { e.preventDefault(); if (small.matches) { swiped = true; toCard(m); } pick(m); return; }
    if (reduced) return;
    e.preventDefault(); pick(m); hero.classList.add('is-leaving'); hero.classList.toggle('carries', CAN && m !== 'movies' && m !== 'books'); cam.dive(function () { global.location.href = a.href; });
  });
  global.addEventListener('pageshow', function (e) { if (e.persisted) { hero.classList.remove('is-leaving'); picked = undefined; pick(null); cam.back(); } });
  /* on a phone the menu is a row you swipe; the card at the left edge is what the camera looks at */
  var st, swiped = false;
  ['touchstart', 'pointerdown', 'wheel'].forEach(function (n) { menu.addEventListener(n, function () { swiped = true; }, { passive: true }); });
  menu.addEventListener('scroll', function () { if (!small.matches || !swiped) return; clearTimeout(st); st = setTimeout(function () {
    var x = menu.scrollLeft + 20; pick(items.reduce(function (p, c) { return Math.abs(c.offsetLeft - x) < Math.abs(p.offsetLeft - x) ? c : p; }).getAttribute('data-m')); }, 60); }, { passive: true });
  if (small.matches && !reduced && !F.store.get('festo_menu_hint', false)) setTimeout(function () {   /* once ever: show that the row moves */
    if (swiped) return; menu.scrollTo({ left: 64, behavior: 'smooth' }); setTimeout(function () { if (!swiped) menu.scrollTo({ left: 0, behavior: 'smooth' }); F.store.set('festo_menu_hint', true); }, 650); }, 1800);

  /* the header and hero go in first, so a problem further down can never leave a blank page */
  var app = $('#app'), main = h('main', { id: 'main' }, hero); app.textContent = ''; app.appendChild(top); app.appendChild(main);
  cam = global.FestoWorld.mount(scene, id, pin);
  scene.addEventListener('festo:ready', function () { cam.preload(Object.keys(T.cuts).map(function (k) { return T.cuts[k]; })); });

  function tick() {
    var c = R.countdown, g = F.until(c, F.now()), s = g.seconds;
    var v = [Math.floor(s / 86400), Math.floor(s % 86400 / 3600), Math.floor(s % 3600 / 60), s % 60];
    UNITS.forEach(function (u, i) { var t = i ? F.util.pad2(v[i]) : String(v[i]), n = cells[u]; if (n.textContent !== t) { n.textContent = t; if (!reduced) { n.classList.remove('pop'); void n.offsetWidth; n.classList.add('pop'); } } });
    until.textContent = g.on ? (c.mode === 'window' ? c.label + ' is here. Time left' : c.todayLabel) : 'Until ' + c.label;
  }
  tick(); setInterval(tick, 1000);

  /* ---------- music ---------- */
  var Radio = global.FestoRadio.init(id, { mini: false }) || global.FestoRadio, stations = Radio.stations();
  var beating = false, levels = null, pName = h('b'), pSub = h('small'), pBtn = raw('button', { class: 'play', type: 'button' }, line('play'));
  var player = h('section', { class: 'player wrap', 'aria-label': 'Season radio' }, h('img', { class: 'player-art', src: PIC + '-music.avif', alt: '', width: 120, height: 90 }),
    h('div', { class: 'player-t', 'aria-live': 'polite' }, pSub, pName), h('span', { class: 'bars', 'aria-hidden': 'true' }, Array.apply(null, Array(22)).map(function () { return h('i'); })),
    pBtn, raw('button', { class: 'skip', type: 'button', 'aria-label': 'Next station', onclick: function () { Radio.next(); } }, line('next')), h('a', { class: 'more', href: href('music') }, 'Playlists'));
  var sound = hero.querySelector('.sound');
  [pBtn, sound].forEach(function (b) { b.addEventListener('click', function () { Radio.play(); }); });
  Radio.on(function (st) {
    var s = stations[st.station]; if (!s) return;
    pName.textContent = s.n; pSub.textContent = st.suspended ? 'Tap anywhere to resume' : 'Station ' + (st.station + 1) + ' of ' + stations.length;
    pBtn.innerHTML = line(st.playing ? 'pause' : 'play'); pBtn.setAttribute('aria-label', st.playing ? 'Pause radio' : 'Play radio');
    sound.innerHTML = line(st.playing ? 'pause' : 'play') + '<span>' + F.dom.esc(s.n) + '</span>'; sound.setAttribute('aria-label', (st.playing ? 'Pause ' : 'Play ') + s.n);
    var on = st.playing && !st.suspended; player.classList.toggle('is-on', on); if (on && !beating && !reduced) { beating = true; beat(); }
  });
  /* the bars follow the sound that is really playing */
  function beat() {
    var an = Radio.analyser(), bars = player.querySelectorAll('.bars i'), i, v;
    if (!player.classList.contains('is-on')) { for (i = 0; i < bars.length; i++) bars[i].style.transform = ''; beating = false; cam.level(0); return; }
    if (an) { levels = levels && levels.length === an.frequencyBinCount ? levels : new Uint8Array(an.frequencyBinCount); an.getByteFrequencyData(levels); for (i = 0; i < bars.length; i++) { v = levels[Math.floor(Math.pow(i / bars.length, 1.7) * levels.length * .5)] / 255; bars[i].style.transform = 'scaleY(' + Math.max(.12, v).toFixed(2) + ')'; } for (v = 0, i = 1; i < 9; i++) v += levels[i]; cam.level(v / 8 / 255); }
    requestAnimationFrame(beat);
  }

  /* ---------- tiles ---------- */
  var ORDERED = ['map', 'movies', 'books', 'pumpkin', 'workshop', 'game', 'wheel', 'store', 'music', 'weather'];
  var tileList = ORDERED.filter(function (m) { return mods[m]; }).map(function (m) { return { id: m, href: href(m), title: mods[m].title, sub: T.tiles[m] }; });
  if (tileList.length % 2) tileList.push({ id: 'walls', href: '#wallpapers', title: 'Wallpapers', sub: 'Four for your phone, two for your desk' });
  var carved = id === 'halloween' ? F.store.get('festo_halloween_pumpkin_gallery', []) : [];
  var tiles = h('section', { class: 'wrap', id: 'explore', 'aria-label': 'Explore ' + R.name }, h('div', { class: 'tiles' }, tileList.map(function (t) {
    var mine = t.id === 'pumpkin' && carved[0] && /^data:image\//.test(carved[0].thumb || '');
    return h('a', { class: 'tile' + (mine ? ' is-mine' : ''), href: t.href }, h('img', { src: PIC + '-' + t.id + '.avif', alt: '', loading: 'lazy', width: 720, height: 540 }),
      mine ? h('img', { class: 'carved', src: carved[0].thumb, alt: 'Your last pumpkin' }) : null,
      h('span', { class: 'tile-t' }, h('b', null, t.title), h('small', null, mine ? 'Your last pumpkin' : t.sub))); })));

  /* ---------- today: weather, a film, a book and the saved plan ---------- */
  var day = F.util.dayOfYear(F.now()), film = DATA.films[day % DATA.films.length], book = DATA.books[day % DATA.books.length];
  var wxB = h('b', null, 'Local weather'), wxS = h('small', null, 'See the forecast');
  function find(t) { return 'q=' + encodeURIComponent(t.replace(/\u2019/g, '\'')); }
  function card(mod, small, title, sub, art, q) { return h('a', { class: 'now', href: href(mod, q) }, art, h('span', null, h('em', null, small), title, sub)); }
  function cover(it, kind) { var img = h('img', { alt: '', width: 256, height: 384 }), s = h('span', { class: 'cover' }, img); if (global.FestoCovers) global.FestoCovers.attach(img, it, kind); return s; }
  var SAVE = 'festo_' + id + '_plan', planL = h('ul', { class: 'plan' }), planC = h('div', { class: 'now plan-c' }, h('span', null, h('em', null, 'My plan'), planL));
  function plan() {
    var list = F.store.get(SAVE, []); planL.textContent = '';
    if (!list.length) { planL.appendChild(h('li', { class: 'none' }, 'Spin the wheel and save an idea to start your plan.')); return; }
    list.slice(0, 4).forEach(function (p) {
      planL.appendChild(h('li', null, h('button', { type: 'button', 'aria-label': 'Mark done: ' + p.title, onclick: function () {
        F.store.set(SAVE, F.store.get(SAVE, []).filter(function (x) { return x.title !== p.title; })); plan(); toast('Done.', function () { F.store.set(SAVE, list); plan(); }); } }), h('span', null, p.title))); });
    if (list.length > 4) planL.appendChild(h('li', { class: 'none' }, h('a', { class: 'more', href: href('wheel') }, 'See all ' + list.length)));
  }
  var today = h('section', { class: 'wrap' }, h('div', { class: 'head' }, h('h2', null, 'Today'), h('time', { class: 'date' }, F.now().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }))),
    h('div', { class: 'nows' }, card('weather', 'Outside', wxB, wxS, h('img', { class: 'now-pic', src: PIC + '-weather.avif', alt: '', loading: 'lazy' })),
      card('movies', 'Tonight\u2019s film', h('b', null, film.title), h('small', null, film.year), cover(film, 'movie'), find(film.title)),
      card('books', 'Today\u2019s book', h('b', null, book.t), h('small', null, book.a), cover({ title: book.t.replace('\u2019', '\''), author: book.a, year: String(book.y) }, 'book'), find(book.t)), planC));
  plan();
  var SKY = [[0, 'Clear skies'], [2, 'A few clouds'], [3, 'Overcast'], [48, 'Fog'], [57, 'Drizzle'], [67, 'Rain'], [77, 'Snow'], [82, 'Showers'], [86, 'Snow showers'], [99, 'Thunderstorms']];
  function weather(loc) {
    if (/festoOffline/.test(location.search)) return;
    fetch('https://api.open-meteo.com/v1/forecast?latitude=' + loc.lat.toFixed(2) + '&longitude=' + loc.lon.toFixed(2) + '&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,sunset&temperature_unit=fahrenheit&forecast_days=1&timezone=auto').then(function (r) { return r.json(); }).then(function (w) {
      var c = w.current, sky = SKY.filter(function (s) { return c.weather_code <= s[0]; })[0], m = F.store.get('festo_units', '') === 'metric', deg = function (f) { return Math.round(m ? (f - 32) / 1.8 : f) + '\u00b0'; };
      var ss = w.daily.sunset[0].slice(11).split(':'), hr = +ss[0];
      wxB.textContent = deg(c.temperature_2m) + ', ' + sky[1].toLowerCase(); wxS.textContent = (loc.label && loc.source !== 'device' ? loc.label + '. ' : '') + 'High ' + deg(w.daily.temperature_2m_max[0]) + ', low ' + deg(w.daily.temperature_2m_min[0]) + '. Sunset ' + (hr % 12 || 12) + ':' + ss[1] + (hr < 12 ? ' AM' : ' PM');
      var snowing = [71, 73, 75, 77, 85, 86].indexOf(c.weather_code) >= 0; if (id === 'christmas') { cam.snow(snowing); if (snowing && !now0.on) lineEl.textContent = 'It\u2019s snowing in ' + (loc.source === 'device' || !loc.label ? 'your town' : loc.label.split(',')[0]) + '. The fire\u2019s lit.'; }
    }).catch(function () { /* offline: the card still opens the weather page */ });
  }

  /* ---------- wheel + fact ---------- */
  var W = global[id.toUpperCase() + '_WHEEL'], segs = W.segments, N = segs.length, step = 360 / N, turn = 0, spinning = false;
  function pt(a, r) { a = (a - 90) * Math.PI / 180; return (r * Math.cos(a)).toFixed(2) + ' ' + (r * Math.sin(a)).toFixed(2); }
  var disc = raw('div', { class: 'disc' }, '<svg viewBox="-104 -104 208 208" aria-hidden="true"><circle r="103" class="rim"/>' + segs.map(function (s, i) {
    var m = i * step; return '<path d="M0 0L' + pt(m - step / 2, 94) + 'A94 94 0 0 1 ' + pt(m + step / 2, 94) + 'z" fill="' + s.color + '" stroke="#fff" stroke-width="2"/><g transform="rotate(' + (m - 90) + ')"><text x="86" y="0" dominant-baseline="central" text-anchor="end">' + F.dom.esc(s.label) + '</text></g>'; }).join('') + '</svg>');
  var spinB = h('button', { class: 'spin-b', type: 'button', onclick: spin }, 'Spin');
  var out = h('div', { class: 'pick', 'aria-live': 'polite' }, h('p', null, 'Spin for an idea, then save it.'));
  function spin() {
    if (spinning) return; spinning = true; spinB.disabled = true;
    var k = Math.floor(Math.random() * N), base = ((-k * step) % 360 + 360) % 360, cur = ((turn % 360) + 360) % 360;
    turn += 360 * 5 + ((base - cur + 360) % 360) + (Math.random() - .5) * step * .6;
    disc.style.transform = 'rotate(' + turn + 'deg)';
    setTimeout(function () { spinning = false; spinB.disabled = false; show(segs[k]); }, reduced ? 60 : 3700);
  }
  function show(s) {
    var pool = (W.pools || {})[s.pool] || [], idea = pool[Math.floor(Math.random() * pool.length)] || { title: s.label, blurb: '' }, c = (idea.cta || []).filter(function (x) { return x.module && mods[x.module]; })[0];
    out.textContent = '';
    out.appendChild(h('small', null, s.label)); out.appendChild(h('b', null, idea.title)); out.appendChild(h('p', null, idea.blurb || ''));
    out.appendChild(h('div', { class: 'acts' }, h('button', { class: 'btn', type: 'button', onclick: function (e) {
      var list = F.store.get(SAVE, []); if (!list.some(function (p) { return p.title === idea.title; })) { list.unshift({ title: idea.title, icon: s.icon, label: s.label, blurb: idea.blurb }); F.store.set(SAVE, list); }
      e.currentTarget.textContent = 'In your plan'; e.currentTarget.disabled = true; plan(); toast('Added to your plan'); } }, 'Add to my plan'), c ? h('a', { class: 'more', href: href(c.module, c.query) }, c.label) : null));
  }
  var facts = (global.FESTO_FACTS || {})[id] || [], fi = facts.length ? F.util.dayOfYear(F.now()) % facts.length : 0, fT = h('p', { class: 'fact-t', 'aria-live': 'polite' }, facts[fi]);
  var play = h('section', { class: 'wrap duo' },
    h('div', { class: 'card wheel', style: { '--pic': 'url("' + PIC + '-wheel-wide.avif")' } }, h('div', { class: 'disc-box' }, h('span', { class: 'pin', 'aria-hidden': 'true' }), disc, spinB), h('div', { class: 'wheel-t' }, h('h2', null, T.wheel), out, h('a', { class: 'more', href: href('wheel') }, 'Open the full wheel'))),
    h('div', { class: 'card fact', style: { '--pic': 'url("' + PIC + '-map-wide.avif")' } }, h('h2', null, T.fact), fT,
      h('button', { class: 'btn', type: 'button', onclick: function () { fi = (fi + 1) % facts.length; fT.textContent = facts[fi]; } }, 'Tell me another')));

  /* ---------- films + books ---------- */
  function shelf(title, n, unit, mod, items, kind) {
    return h('section', { class: 'wrap shelf' }, h('div', { class: 'head' }, h('h2', null, title), h('a', { class: 'more', href: href(mod) }, 'See all ' + n.toLocaleString('en-US') + ' ' + unit)),
      h('div', { class: 'strip', tabindex: '0', role: 'group', 'aria-label': title }, items.map(function (it) {
        var img = h('img', { alt: '', width: 256, height: 384 }), a = h('a', { class: 'poster', href: href(mod, find(it.title)) }, h('span', { class: 'cover' }, img), h('b', null, it.title), h('small', null, kind === 'book' ? it.author : it.year));
        if (global.FestoCovers) global.FestoCovers.attach(img, it, kind);
        return a; })));
  }
  var films = shelf('Movie night', R.counts.films, 'films', 'movies', DATA.films, 'movie');
  var books = shelf('On the shelf', R.counts.books, 'books', 'books', DATA.books.map(function (b) { return { title: b.t.replace('\u2019', '\''), author: b.a, year: String(b.y) }; }), 'book');

  /* ---------- nearby ---------- */
  var MAP = global[id.toUpperCase() + '_MAP'], nearT = h('h2'), nearL = h('ul', { class: 'near' });
  var near = h('section', { class: 'wrap' }, h('div', { class: 'head' }, nearT, h('a', { class: 'more', href: href('map') }, 'Open the map')), nearL);
  function places(loc) {
    var from = function (p) { return F.geo.haversine(loc, { lat: p.lat, lon: p.lon }); };
    if (loc !== R.location && Math.min.apply(null, MAP.places.map(from)) > 160) return places(R.location); /* nothing within 100 miles: show the season's own city */
    var you = loc.source === 'device' || loc.label === 'Your location';
    nearT.textContent = T.near + ' ' + (you ? 'you' : loc.label || R.location.label); nearL.textContent = '';
    MAP.places.map(function (p) { return { p: p, km: from(p) }; }).sort(function (a, b) { return a.km - b.km; }).slice(0, 3).forEach(function (x) {
      var mi = F.util.km2mi(x.km); nearL.appendChild(h('li', null, h('a', { href: href('map', 'id=' + encodeURIComponent(x.p.id)) }, h('span', { class: 'mi' }, (mi < 10 ? mi.toFixed(1) : Math.round(mi).toLocaleString('en-US')) + ' mi'), h('b', null, x.p.name), h('small', null, x.p.desc)))); });
  }
  places(R.location); F.geo.get({ season: id }).then(function (l) { places(l); weather(l); }, function () { weather(R.location); });

  /* ---------- wallpapers ---------- */
  var dev = 'phone', wallsBox = h('div', { class: 'walls' });
  function drawWalls() {
    var wide = dev === 'desktop', names = wide ? T.desk : T.walls; wallsBox.className = 'walls is-' + dev; wallsBox.textContent = '';
    names.forEach(function (n, i) {
      var src = PIC + (wide ? '-desk' : '-wall') + (i + 1) + '.jpg';
      wallsBox.appendChild(h('figure', null, h('img', { src: src, alt: n, loading: 'lazy', width: wide ? 2560 : 1080, height: wide ? 1440 : 1920 }), h('figcaption', null, h('b', null, n), raw('a', { class: 'dl', href: src, download: 'festo-' + n.toLowerCase().replace(/[^a-z]+/g, '-') + '.jpg', 'aria-label': 'Download ' + n }, line('down'))))); });
  }
  drawWalls();
  var sizes = h('div', { class: 'seg', role: 'group', 'aria-label': 'Wallpaper size' }, ['phone', 'desktop'].map(function (k) {
    return h('button', { type: 'button', 'aria-pressed': String(k === dev), onclick: function (e) { dev = k; Array.prototype.forEach.call(sizes.children, function (b) { b.setAttribute('aria-pressed', String(b === e.currentTarget)); }); drawWalls(); } }, k === 'phone' ? 'Phone' : 'Desktop'); }));
  var walls = h('section', { class: 'wrap', id: 'wallpapers' }, h('div', { class: 'head' }, h('h2', null, 'Wallpapers'), sizes), wallsBox);
  var toastEl = h('div', { class: 'toast', role: 'status' }), tt;
  function toast(m, undo) { toastEl.textContent = m; if (undo) toastEl.appendChild(h('button', { type: 'button', onclick: function () { undo(); toastEl.classList.remove('on'); } }, 'Undo')); toastEl.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { toastEl.classList.remove('on'); }, undo ? 5000 : 2600); }

  /* ---------- page ---------- */
  var foot = h('footer', { class: 'foot wrap' }, h('p', null, 'Posters via Wikipedia, book covers via Open Library, map \u00a9 OpenStreetMap contributors.'), doc.body.getAttribute('data-edition') ? h('a', { class: 'more', href: doc.body.getAttribute('data-edition') }, 'Halloween Edition') : null, h('a', { class: 'more', href: F.url('hub', null, 'choose=1') }, 'All seasons'));
  var bar = h('nav', { class: 'bar', 'aria-label': 'Main' }, raw('a', { href: '#top', 'aria-current': 'page' }, line('home') + 'Home'), tabs.map(function (t) { return raw('a', { href: href(t) }, line(t) + F.dom.esc(mods[t].label)); }), raw('a', { href: '#explore' }, line('grid') + 'Explore'));
  [player, today, tiles, play, films, books, near, walls].forEach(function (n) { main.appendChild(n); });
  [foot, bar, toastEl].forEach(function (n) { app.appendChild(n); });
})(window);
