/* Festo main page: one big wheel with four drawn worlds. Turn it (drag, tap a world, use the season buttons or the arrow
   keys) and the whole screen changes season. Drawings: shared/home/season-worlds.js. Outline style: shared/home/hub.css. */
Festo.dom.ready(function () {
  'use strict';
  var F = Festo, h = F.dom.h, Art = FestoWorlds, root = document.getElementById('app'), calm = F.motion.reduced();
  var IDS = ['spring', 'summer', 'halloween', 'christmas'], HOME = 'festo_home_season', DAY = 86400000;
  var LOOK = {
    spring: ['#ff8fb1', 'Gardens, blooms and birdsong.'], summer: ['#ffd23f', 'Beaches, sun and long evenings.'],
    halloween: ['#ff9130', 'Haunted houses, pumpkins and scary films.'], christmas: ['#ff6f59', 'Lights, snow and a warm fire.']
  };
  var DO = {
    spring: [['map', 'Find a garden to walk', 'Open the trails'], ['movies', 'Pick a film for a rainy night', 'Open Cinema'], ['store', 'Plan a window box', 'Open the shop'], ['books', 'Start a new book outside', 'Open Spring Reads'], ['wheel', 'Spin for a spring outing', 'Open the wheel'], ['music', 'Play birdsong with breakfast', 'Open the music'], ['weather', 'Check the pollen before you go', 'Open the forecast']],
    summer: [['wheel', 'Spin for a summer day out', 'Open the wheel'], ['map', 'Find a beach for the weekend', 'Open the map'], ['game', 'Beat your best at Surf Hop', 'Open the arcade'], ['movies', 'Plan a movie night outside', 'Open Cinema'], ['store', 'Pack the beach bag', 'Open the shop'], ['music', 'Put on the beach radio', 'Open Summer Beats'], ['books', 'Pick a book for the sand', 'Open Beach Reads']],
    halloween: [['pumpkin', 'Carve a pumpkin on screen', 'Open the studio'], ['movies', 'Pick tonight\u2019s scary film', 'Open Cinema'], ['map', 'Find a haunted house', 'Open the map'], ['books', 'Read a ghost story in bed', 'Open Spooky Reads'], ['music', 'Fill the house with thunder', 'Open the Sound Vault'], ['wheel', 'Spin for a spooky night in', 'Open the wheel'], ['store', 'Plan your costume early', 'Open the shop']],
    christmas: [['movies', 'Pick a film for the sofa', 'Open Cinema'], ['map', 'Drive past the best lights', 'Open Light Radar'], ['music', 'Put carols on by the fire', 'Open Hearth Music'], ['workshop', 'Help out in Santa\u2019s workshop', 'Open the workshop'], ['wheel', 'Spin for a family activity', 'Open the wheel'], ['books', 'Read a story aloud tonight', 'Open Fireside Reads'], ['store', 'Finish the gift list', 'Open the shop']]
  };
  function info(id) { return F.seasons.get(id); }
  function raw(tag, a, html) { var e = h(tag, a); e.innerHTML = html; return e; }
  function days(n, one) { return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : 'In ' + n + ' days'; }
  function wait(id) { var c = info(id).countdown, u = F.until(c, F.now()), d = Math.ceil(u.seconds / 86400); return u.on ? 'here now' : 'in ' + d + (d === 1 ? ' day' : ' days'); }

  /* ---------- holidays (United States) ---------- */
  function holidays(y) {
    function nth(m, wd, n) { var d = new Date(y, m, 1); return new Date(y, m, 1 + (wd - d.getDay() + 7) % 7 + (n - 1) * 7); }
    function last(m, wd) { var d = new Date(y, m + 1, 0); return new Date(y, m, d.getDate() - (d.getDay() - wd + 7) % 7); }
    var a = y % 19, b = Math.floor(y / 100), k = y % 100, d = Math.floor(b / 4), g = Math.floor((8 * b + 13) / 25), hh = (19 * a + b - d - g + 15) % 30, i = Math.floor(k / 4), l = (32 + 2 * (b % 4) + 2 * i - hh - k % 4) % 7, m = Math.floor((a + 11 * hh + 19 * l) / 433), mo = Math.floor((hh + l - 7 * m + 90) / 25), east = new Date(y, mo - 1, (hh + l - 7 * m + 33 * mo + 19) % 32);
    return [['New Year\u2019s Day', new Date(y, 0, 1)], ['Valentine\u2019s Day', new Date(y, 1, 14)], ['St. Patrick\u2019s Day', new Date(y, 2, 17)], ['Easter', east], ['Mother\u2019s Day', nth(4, 0, 2)], ['Memorial Day', last(4, 1)], ['Juneteenth', new Date(y, 5, 19)], ['Father\u2019s Day', nth(5, 0, 3)], ['Fourth of July', new Date(y, 6, 4)], ['Labor Day', nth(8, 1, 1)], ['Halloween', new Date(y, 9, 31)], ['Thanksgiving', nth(10, 4, 4)], ['Christmas Eve', new Date(y, 11, 24)], ['Christmas Day', new Date(y, 11, 25)], ['New Year\u2019s Eve', new Date(y, 11, 31)]];
  }
  function coming() { var n = F.now(), t = new Date(n.getFullYear(), n.getMonth(), n.getDate()); return holidays(n.getFullYear()).concat(holidays(n.getFullYear() + 1)).filter(function (x) { return x[1] >= t; }).sort(function (a, b) { return a[1] - b[1]; }).slice(0, 3).map(function (x) { return [x[0], Math.round((x[1] - t) / DAY), x[1]]; }); }

  /* ---------- the wheel ---------- */
  var L = 'C-95 -30 -110 -150 -205 -205', SECTOR = 'M0 0' + L + 'A290 290 0 0 1 205 -205C150 -110 30 -95 0 0z';
  var svg = '<svg viewBox="-352 -352 704 704" aria-hidden="true" fill="none" stroke-linejoin="round"><defs><clipPath id="sec"><path d="' + SECTOR + '"/></clipPath><path id="rim" d="M-311 0A311 311 0 0 1 311 0"/></defs><circle r="342" fill="#fff" stroke="#0f3546" stroke-width="7"/>' +
    IDS.map(function (id, i) {
      var pegs = [-45, -33, 33].map(function (a) { return '<circle cx="' + (Math.sin(a * Math.PI / 180) * 316).toFixed(1) + '" cy="' + (-Math.cos(a * Math.PI / 180) * 316).toFixed(1) + '" r="' + (a === -45 ? 11 : 7) + '" fill="' + (a === -45 ? '#ffd23f' : LOOK[id][0]) + '" stroke="#0f3546" stroke-width="4"/>'; }).join('');
      return '<g transform="rotate(' + i * 90 + ')"><g class="wd" data-id="' + id + '"><g clip-path="url(#sec)">' + Art.slice(id) + '</g><path d="' + SECTOR + '" stroke="#0f3546" stroke-width="7"/></g>' + pegs + '<text class="rim"><textPath href="#rim" startOffset="50%" text-anchor="middle">' + info(id).countdown.label + ' ' + wait(id) + '</textPath></text></g>';
    }).join('') + '</svg>';
  var disc = raw('div', { class: 'w-disc' }, svg), wheel = h('div', { class: 'w-wheel' },
    raw('span', { class: 'w-pin', 'aria-hidden': 'true' }, '<svg viewBox="0 0 44 50"><path d="M4 4H40L22 46z" fill="#ffd23f" stroke="#0f3546" stroke-width="5" stroke-linejoin="round"/></svg>'), disc, h('h1', { class: 'w-hub' }, 'Festo'));

  /* ---------- the words and cards ---------- */
  var name = h('h2', { class: 'w-name' }), tag = h('p', { class: 'w-tag' }), upto = h('p', { class: 'w-upto' }), clock = h('div', { class: 'w-clock' }), nums = {};
  [['d', 'days'], ['h', 'hours'], ['m', 'min'], ['s', 'sec']].forEach(function (x) { nums[x[0]] = h('b'); nums[x[0] + 'l'] = h('small', null, x[1]); clock.appendChild(h('span', null, nums[x[0]], nums[x[0] + 'l'])); });
  var enter = h('a', { class: 'btn w-enter', onclick: function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); dive(); } });
  var always = h('input', { type: 'checkbox', onchange: function () { if (always.checked) F.store.set(HOME, cur); else F.store.remove(HOME); } }), alwaysT = h('span');
  var pick = h('nav', { class: 'w-pick', 'aria-label': 'Seasons' }, IDS.map(function (id) { return h('button', { type: 'button', style: { '--c': LOOK[id][0] }, 'data-id': id, onclick: function () { turnTo(id); } }, h('b', null, info(id).countdown.label)); }));
  var hol = h('section', { class: 'w-card' }), todo = h('section', { class: 'w-card' }), back = h('section', { class: 'w-card' });
  var say = h('p', { class: 'w-sr', role: 'status' }), sky = h('div', { class: 'w-sky', 'aria-hidden': 'true' }), air = h('canvas', { class: 'w-air', 'aria-hidden': 'true' }), layers = {};
  root.appendChild(sky); root.appendChild(air);
  root.appendChild(h('main', { class: 'w' }, h('div', { class: 'w-mid' }, wheel, pick),
    h('section', { class: 'w-info' }, name, tag, h('div', { class: 'w-count' }, upto, clock), enter, h('label', { class: 'w-always' }, always, alwaysT)),
    h('aside', { class: 'w-today', 'aria-label': 'Today' }, hol, todo, back), say));

  (function () {
    var l = coming(); hol.appendChild(h('h3', null, 'Next holiday')); hol.appendChild(h('p', { class: 'w-big' }, l[0][0])); hol.appendChild(h('p', null, days(l[0][1])));
    hol.appendChild(h('ul', null, l.slice(1).map(function (x) { return h('li', null, h('span', null, x[0]), h('b', null, days(x[1]))); })));
  })();
  function drawBack() {
    var l = F.store.get('festo_last_page', null), s = l && info(l.season), m = s && s.modules.filter(function (x) { return x.id === l.module; })[0], n = Math.floor(F.now() / DAY); back.textContent = '';
    if (m) { back.appendChild(h('h3', null, 'Pick up where you left off')); back.appendChild(h('p', { class: 'w-big' }, m.title)); back.appendChild(h('a', { class: 'btn alt', href: F.url(l.season, l.module) }, 'Go back to it')); return; }
    var f = FESTO_FACTS[cur]; back.appendChild(h('h3', null, 'Did you know?')); back.appendChild(h('p', null, f[n % f.length]));
  }
  function drawTodo() { var n = F.now(), l = DO[cur], x = l[n.getDay() % l.length]; todo.textContent = ''; todo.appendChild(h('h3', null, 'One thing to do')); todo.appendChild(h('p', { class: 'w-big' }, x[1])); todo.appendChild(h('a', { class: 'btn', href: F.url(cur, x[0]) }, x[2])); }
  function tick() {
    var c = info(cur).countdown, u = F.until(c, F.now()), s = u.seconds; upto.textContent = u.on ? (c.mode === 'window' ? c.label + ' ends in' : c.todayLabel) : c.label + (c.mode === 'window' ? ' starts in' : ' is in');
    [['d', Math.floor(s / 86400), 'day'], ['h', Math.floor(s / 3600) % 24, 'hour'], ['m', Math.floor(s / 60) % 60], ['s', s % 60]].forEach(function (x) { nums[x[0]].textContent = x[1]; if (x[2]) nums[x[0] + 'l'].textContent = x[2] + (x[1] === 1 ? '' : 's'); });
  }

  /* ---------- changing season ---------- */
  var cur = null, turn = 0, z = 1, grab = null, leaving = false;
  function show(id) {
    if (id === cur) return; var first = !cur; cur = id; var s = info(id), l = layers[id];
    if (!l) { l = layers[id] = raw('div', { class: 'w-back' }, Art.back(id)); sky.appendChild(l); }
    if (!first) { var b = wheel.getBoundingClientRect(); l.style.setProperty('--x', (b.left + b.width / 2) + 'px'); l.style.setProperty('--y', (b.top + b.height / 2) + 'px'); }
    l.style.zIndex = ++z; l.hidden = false; l.classList.remove('wipe'); void l.offsetWidth; if (!first && !calm) l.classList.add('wipe');
    clearTimeout(show.t); show.t = setTimeout(function () { IDS.forEach(function (k) { if (k !== cur && layers[k]) layers[k].hidden = true; }); }, first || calm ? 0 : 900);
    document.body.setAttribute('data-season', id); root.style.setProperty('--c', LOOK[id][0]);
    name.textContent = s.name; tag.textContent = LOOK[id][1]; enter.textContent = 'Enter ' + s.countdown.label; enter.href = F.url(id, 'landing'); alwaysT.textContent = 'Always open ' + s.countdown.label; always.checked = F.store.get(HOME, null) === id;
    [].forEach.call(pick.children, function (x) { x.setAttribute('aria-pressed', String(x.getAttribute('data-id') === id)); }); [].forEach.call(disc.querySelectorAll('.wd'), function (x) { x.classList.toggle('on', x.getAttribute('data-id') === id); });
    tick(); drawTodo(); drawBack(); seed(id); if (!first) say.textContent = s.name + ', ' + wait(id);
  }
  function nearest(t) { return IDS[((Math.round(-t / 90) % 4) + 4) % 4]; }
  function set(t, glide) { turn = t; disc.classList.toggle('glide', !!glide); disc.style.transform = 'rotate(' + t + 'deg)'; show(nearest(t)); }
  function turnTo(id) { var to = -IDS.indexOf(id) * 90, d = ((to - turn) % 360 + 540) % 360 - 180; set(turn + d, true); }
  function step(n) { set(Math.round(turn / 90) * 90 - n * 90, true); }
  function dive() { if (leaving) return; leaving = true; var url = F.url(cur, 'landing'); if (calm) { location.href = url; return; } document.body.classList.add('dive'); setTimeout(function () { location.href = url; }, 620); }
  window.addEventListener('pageshow', function (e) { if (e.persisted) { leaving = false; document.body.classList.remove('dive'); drawBack(); } });

  function ang(e) { var b = wheel.getBoundingClientRect(); return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) * 180 / Math.PI; }
  wheel.addEventListener('pointerdown', function (e) { if (e.button || leaving) return; var a = ang(e); grab = { a: a, x: e.clientX, y: e.clientY, far: 0, v: 0, t: e.timeStamp, on: e.target.closest && e.target.closest('.wd') }; turn = shown(); wheel.setPointerCapture(e.pointerId); });
  function shown() { var m = new DOMMatrix(getComputedStyle(disc).transform), a = Math.atan2(m.b, m.a) * 180 / Math.PI; return turn + (((a - turn) % 360 + 540) % 360 - 180); }
  wheel.addEventListener('pointermove', function (e) {
    if (!grab) return; var a = ang(e), d = ((a - grab.a) % 360 + 540) % 360 - 180; grab.far = Math.max(grab.far, Math.hypot(e.clientX - grab.x, e.clientY - grab.y)); if (grab.far < 6) return;
    grab.v = grab.v * .6 + d / Math.max(1, e.timeStamp - grab.t) * .4; grab.t = e.timeStamp; grab.a = a; wheel.classList.add('held'); set(turn + d);
  });
  function drop(e) {
    if (!grab) return; var g = grab; grab = null; wheel.classList.remove('held');
    if (g.far < 6 && e.type === 'pointerup') { var id = g.on && g.on.getAttribute('data-id'); if (id && id !== cur) turnTo(id); else if (id) dive(); else step(1); return; }
    var still = e.timeStamp - g.t > 90; set(Math.round((turn + (still ? 0 : g.v * 260)) / 90) * 90, true);
  }
  wheel.addEventListener('pointerup', drop); wheel.addEventListener('pointercancel', drop);
  document.addEventListener('keydown', function (e) { if (e.metaKey || e.ctrlKey || e.altKey || e.target === always) return; if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); });

  /* the backdrop drifts a little with the pointer */
  if (!calm && window.matchMedia('(hover: hover)').matches) window.addEventListener('pointermove', function (e) { sky.style.setProperty('--px', (e.clientX / innerWidth - .5).toFixed(3)); sky.style.setProperty('--py', (e.clientY / innerHeight - .5).toFixed(3)); }, { passive: true });

  /* ---------- petals, bubbles, leaves and snow ---------- */
  var ctx = air.getContext('2d'), bits = [], KIND, vw, vh, lastT = 0;
  function size() { var k = Math.min(2, devicePixelRatio || 1); vw = innerWidth; vh = innerHeight; air.width = vw * k; air.height = vh * k; ctx.setTransform(k, 0, 0, k, 0, 0); }
  function bit(any) { var up = KIND === 'summer'; return { x: Math.random() * vw, y: any ? Math.random() * vh : up ? vh + 20 : -20, s: .5 + Math.random() * .9, a: Math.random() * 6.3, w: Math.random() * 6.3, c: Math.floor(Math.random() * 3) }; }
  function seed(id) { if (calm) return; KIND = id; if (!vw) size(); bits = []; for (var i = 0, n = (id === 'christmas' ? 90 : id === 'summer' ? 26 : 40) * Math.min(1, .45 + vw / 2400); i < n; i++) bits.push(bit(true)); }
  function draw(o) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.s, o.s); ctx.lineWidth = 2.5; ctx.strokeStyle = '#0f3546'; ctx.beginPath();
    if (KIND === 'christmas') { ctx.fillStyle = '#fff'; ctx.arc(0, 0, 4.5, 0, 7); ctx.fill(); }
    else if (KIND === 'summer') { ctx.arc(0, 0, 11, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 7, 3.5, 4.6); ctx.stroke(); }
    else if (KIND === 'spring') { ctx.rotate(o.a); ctx.scale(1, .45 + .5 * Math.abs(Math.sin(o.a * 1.3))); ctx.moveTo(0, 10); ctx.bezierCurveTo(-14, 0, -8, -12, 0, -7); ctx.bezierCurveTo(8, -12, 14, 0, 0, 10); ctx.fillStyle = ['#ffb3ca', '#ff8fb1', '#fff'][o.c]; ctx.fill(); ctx.stroke(); }
    else { ctx.rotate(o.a); ctx.scale(1, .5 + .5 * Math.abs(Math.sin(o.a))); ctx.moveTo(0, -15); ctx.bezierCurveTo(12, -8, 11, 6, 0, 12); ctx.bezierCurveTo(-11, 6, -12, -8, 0, -15); ctx.fillStyle = ['#ff9130', '#e8432e', '#ffd23f'][o.c]; ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(0, 18); ctx.stroke(); }
    ctx.restore();
  }
  function frame(t) {
    requestAnimationFrame(frame); if (document.hidden) { lastT = 0; return; } var dt = lastT ? Math.min(.05, (t - lastT) / 1000) : .016; lastT = t; ctx.clearRect(0, 0, vw, vh);
    var v = { spring: 46, summer: -38, halloween: 62, christmas: 52 }[KIND]; bits.forEach(function (o, i) { o.a += dt * (o.c + .8); o.w += dt; o.y += v * o.s * dt; o.x += Math.sin(o.w) * 22 * dt + (KIND === 'halloween' ? 26 * dt : 0); if (o.y > vh + 24 || o.y < -24 || o.x > vw + 30) bits[i] = bit(); draw(bits[i]); });
  }
  size(); window.addEventListener('resize', function () { size(); });

  var start = F.store.get(HOME, null); start = IDS.indexOf(start) < 0 ? F.seasons.detect(F.now()) : start; set(-IDS.indexOf(start) * 90); setInterval(tick, 1000); if (!calm) requestAnimationFrame(frame);
});
