/* Christmas home: a snow globe is the menu. Point at a page and its photo appears inside the glass; shake the globe (drag, tap or the button) to stir the snow. */
(function () {
  'use strict';
  var F = Festo, h = F.dom.h, S = FestoSummer, Ph = FestoPhoto, R = S.R, L = FestoLuxe.seasons.christmas.landing, calm = F.motion.reduced(), app = document.querySelector('#app');
  var MENU = [['map', 'village', 'Christmas Map', 'Tree farms, lights, markets and Santa'], ['store', 'cocoa', 'Magic Shop', 'Gifts, decor, crafts and treats'], ['countdown', 'cabin', 'Countdown', 'Open today\u2019s advent door'], ['movies', 'tv', 'Cinema', '1,020 films for the sofa'], ['books', 'book', 'Fireside Reads', '500 books by the fire'], ['music', 'record', 'Hearth Music', 'Carols and playlists'], ['workshop', 'cr02', 'Workshop', 'Decorate, then drop the gifts'], ['wheel', 'rink', 'Spin Wheel', 'Pick tonight\u2019s plan'], ['weather', 'path', 'Snow & Frost', 'Will it be a white Christmas?']];
  document.body.classList.add('xm', 'is-globe'); app.textContent = '';

  /* ---------- the globe ---------- */
  var first = Ph('cabin', 1200, 1200), A = h('img', { class: 'on', src: first, alt: '' }), B = h('img', { alt: '' }), scene = h('div', { class: 'gl-scene' }, A, B), glass = h('div', { class: 'gl-glass' }, scene), n1 = h('b'), n2 = h('span');
  var globe = h('div', { class: 'globe' }, glass, h('div', { class: 'gl-base', role: 'timer' }, h('div', { class: 'gl-plaque' }, n1, n2))), snow = S.snowIn(scene, innerWidth < 700 ? 90 : 150), top = A, cur = 'cabin', token = 0;
  function show(name) { if (name === cur) return; cur = name; var t = ++token, next = top === A ? B : A, src = Ph(name, 1200, 1200), im = new Image(); im.onload = function () { if (t !== token) return; next.src = src; next.classList.add('on'); top.classList.remove('on'); top = next; }; im.src = src; }
  function shake(k) { snow.shake(k || 1); if (!calm) { globe.classList.remove('shaken'); void globe.offsetWidth; globe.classList.add('shaken'); } }
  var last = null; glass.addEventListener('pointerdown', function (e) { last = [e.clientX, e.clientY]; shake(.8); }); addEventListener('pointerup', function () { last = null; globe.style.transform = ''; });
  addEventListener('pointermove', function (e) { if (!last || calm) return; var dx = e.clientX - last[0], dy = e.clientY - last[1]; globe.style.transform = 'translate(' + Math.max(-24, Math.min(24, dx * .25)) + 'px,' + Math.max(-16, Math.min(16, dy * .2)) + 'px) rotate(' + Math.max(-9, Math.min(9, dx * .06)) + 'deg)'; if (Math.abs(e.movementX) + Math.abs(e.movementY) > 14) snow.shake(.25); });
  function tick() { var n = F.now(), g = F.until(R.countdown, n), d = Math.round((new Date(g.date.getFullYear(), g.date.getMonth(), g.date.getDate()) - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5), s = g.seconds; n1.textContent = g.on ? 'Merry Christmas' : d + (d === 1 ? ' sleep' : ' sleeps'); n2.textContent = g.on ? 'December 25' : F.util.pad2(Math.floor(s / 3600)) + ':' + F.util.pad2(Math.floor(s % 3600 / 60)) + ':' + F.util.pad2(s % 60) + ' to go'; } tick(); setInterval(tick, 1000);

  /* ---------- the menu around it ---------- */
  var touched = false, items = MENU.map(function (m) { var a = h('a', { class: 'gl-i', href: S.href(m[0]) }, Ph.img(m[1], 132, 132, { loading: 'eager' }), h('span', null, h('b', null, m[2]), h('small', null, m[3]))); function on() { touched = true; show(m[1]); mark(a); } a.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') on(); }); a.addEventListener('focus', on); return a; });
  function mark(a) { items.forEach(function (x) { x.classList.toggle('now', x === a); }); }
  var k = 2; mark(items[2]); if (!calm) setInterval(function () { if (touched || document.hidden) return; k = (k + 1) % MENU.length; show(MENU[k][1]); mark(items[k]); }, 5200);

  /* ---------- below the globe ---------- */
  function strip(title, mod, all, list, kind) { return h('section', { class: 'xm-strip' }, h('div', { class: 'xm-sh' }, h('h2', null, title), h('a', { href: S.href(mod) }, all)), h('div', { class: 'xm-posters', tabindex: '0', role: 'group', 'aria-label': title }, list.map(function (it) { var img = h('img', { alt: '', width: 256, height: 384, loading: 'lazy' }), a = h('a', { href: S.href(mod, 'q=' + encodeURIComponent(it.title)) }, h('span', { class: 'cover' }, img), h('b', null, it.title), h('small', null, kind === 'book' ? it.author : it.year)); FestoCovers.attach(img, it, kind); return a; }))); }
  var facts = window.FESTO_FACTS.christmas, fact = facts[F.util.dayOfYear(F.now()) % facts.length].replace(/'/g, '\u2019'), wT = h('h3', null, 'Checking the sky'), wP = h('p', null, 'Looking for snow where you are.');
  function card(img, title, kids, link, text) { return h('article', { class: 'xm-card' }, Ph.img(img, 420, 220), h('div', null, h('h2', null, title), kids, h('a', { class: 'btn', href: link }, text))); }
  [S.top('home'), h('main', { id: 'main' },
    h('section', { class: 'gl-stage' }, h('div', { class: 'gl-bgs', 'aria-hidden': 'true' }), h('h1', null, 'Christmas'), h('nav', { class: 'gl-menu', 'aria-label': 'Christmas pages' }, items), h('div', { class: 'gl-mid' }, globe, S.raw('button', { class: 'gl-shake', type: 'button', onclick: function () { shake(1.3); } }, S.ico('weather') + '<span>Shake it</span>'))),
    h('div', { class: 'xm-low' }, h('div', { class: 'xm-cards' }, card('farm', 'Did you know?', h('p', null, fact), S.href('countdown') + '#fact', 'More holiday facts'), card('path', 'White Christmas?', h('div', { 'aria-live': 'polite' }, wT, wP), S.href('weather'), 'See the forecast'), card('santa', 'Near you', h('p', null, 'Find a tree farm, a light display, an ice rink or a photo with Santa close to home.'), S.href('map', 'near=me'), 'Find places near me')),
      strip('Films for tonight', 'movies', 'See all 1,020', L.cinema.films, 'movie'), strip('Books for the fireside', 'books', 'See all 500', L.shelf.books.map(function (b) { return { title: b.t.replace('\u2019', '\''), author: b.a, year: String(b.y) }; }), 'book'))),
    S.foot('Posters via Wikipedia, book covers via Open Library, weather via Open-Meteo.'), S.bar('home')].forEach(function (n) { app.appendChild(n); });

  F.geo.get({ season: 'christmas' }).then(function (l) {
    return fetch('https://api.open-meteo.com/v1/forecast?latitude=' + l.lat.toFixed(2) + '&longitude=' + l.lon.toFixed(2) + '&hourly=snow_depth&daily=snowfall_sum,temperature_2m_max&temperature_unit=fahrenheit&forecast_days=14&timezone=auto').then(function (r) { return r.json(); }).then(function (w) {
      var D = w.daily, i = D.time.map(function (d) { return d.slice(5) === '12-25'; }).indexOf(true), at = l.label && l.source !== 'device' ? l.label.split(',')[0] : 'you';
      if (i < 0) { var s = D.snowfall_sum.findIndex(function (v) { return v > .2; }); wT.textContent = s < 0 ? 'No snow on the way' : 'Snow is on the way'; wP.textContent = s < 0 ? 'Nothing in the two-week forecast near ' + at + '.' : 'It could fall near ' + at + ' on ' + new Date(D.time[s] + 'T12:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) + '.'; return; }
      var deep = 0; w.hourly.time.forEach(function (q, j) { if (q.slice(0, 10) === D.time[i]) deep = Math.max(deep, w.hourly.snow_depth[j] || 0); });
      wT.textContent = deep >= .025 ? 'Looks likely' : D.snowfall_sum[i] > 0 ? 'Maybe a few flakes' : 'Not this year'; wP.textContent = deep >= .025 ? 'The forecast has about ' + Math.round(deep * 39.4) + ' in. on the ground near ' + at + ' on Christmas Day.' : 'Christmas Day near ' + at + ' reaches ' + Math.round(D.temperature_2m_max[i]) + '\u00b0F' + (D.snowfall_sum[i] > 0 ? ', with a little snow possible.' : ', with no snow in the forecast.');
    });
  }).catch(function () { wT.textContent = 'No forecast right now'; wP.textContent = 'Check your connection and try again.'; });
})();
