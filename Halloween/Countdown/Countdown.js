/* Halloween Countdown: the pumpkin clock, a carved timer, thirteen nights of plans (October 19 to 31), dates worth knowing and one fact a day. ?night=5 opens a night. */
(function () {
  'use strict';
  var F = Festo, h = F.dom.h, S = FestoSummer, A = HalloweenArt, now = F.now(), KEY = 'festo_halloween_nights', FACTS = window.FESTO_FACTS.halloween, P = S.page({ module: 'countdown', bare: true });
  /* [prop, title, what to do, page, query, button] */
  var N = [
    ['jars', 'Start with something gentle', 'Pick a funny one tonight. You have twelve nights to work up to the scary stuff.', 'movies', null, 'Pick a film'],
    ['hat', 'Settle the costume', 'Decide now while the good sizes are still in stock.', 'store', '#costumes', 'Look at costumes'],
    ['spider', 'Dress the front door', 'Cobwebs, a wreath and one light. Ten minutes, and the street knows.', 'store', '#decor', 'Get decorations'],
    ['book', 'Read one ghost story', 'Poe or Shirley Jackson. Lamp low, phone in another room.', 'books', null, 'Find a book'],
    ['grave', 'Walk an old cemetery', 'Go in daylight and read the stones. Leave everything as you found it.', 'map', null, 'Find one nearby'],
    ['corn', 'Bake something orange', 'Pumpkin bread, or cookies you can put faces on.', 'store', '#treats', 'See baking kits'],
    ['house', 'Book the haunted house', 'The last weekend sells out first. Check opening nights tonight.', 'map', null, 'Find a haunted house'],
    ['wheel', 'Let the wheel decide', 'One spin, no arguing. Whatever it lands on is tonight\u2019s plan.', 'wheel', null, 'Spin the wheel'],
    ['phono', 'Build the porch playlist', 'You need about two hours of it for the thirty-first.', 'music', null, 'Open the music'],
    ['pumpkin1', 'Practice your pumpkin', 'Carve it on the screen first, then buy the real one tomorrow.', 'pumpkin', null, 'Start carving'],
    ['pumpkins', 'Carve the real one', 'Two days ahead is right. Any earlier and it sags.', 'pumpkin', null, 'Use your design'],
    ['candybowl', 'Fill the bowl', 'Count the kids on your street, then add a few pieces for yourself.', 'store', null, 'Work out the candy'],
    ['ghost', 'Happy Halloween', 'Porch light on, music up. Save one good film for when the doorbell stops.', 'movies', null, 'Tonight\u2019s film']];
  var oct = now.getMonth() === 9, today = oct && now.getDate() >= 19 ? now.getDate() - 18 : 0, st = F.store.get(KEY, null); if (!st || st.year !== now.getFullYear()) st = { year: now.getFullYear(), done: [] };
  var g0 = F.until(S.R.countdown, now), H = g0.date, WD = H.toLocaleDateString('en-US', { weekday: 'long' });

  /* ---------- the clock ---------- */
  var ck = S.raw('div', { class: 'hd-ck', role: 'img', 'aria-label': 'A pumpkin with a clock face showing the time now' }, A('clock')); S.clockHands(ck);
  var cells = ['Days', 'Hours', 'Minutes', 'Seconds'].map(function (n) { var b = h('b', null, '00'); return [b, h('div', null, b, h('span', null, n))]; }), head = h('p', { class: 'hd-on' });
  function tick() { var g = F.until(S.R.countdown, F.now()), s = g.on ? 0 : g.seconds; head.textContent = g.on ? 'It\u2019s tonight. Go and get the door.' : WD + ', October 31, ' + H.getFullYear(); [Math.floor(s / 86400), Math.floor(s % 86400 / 3600), Math.floor(s % 3600 / 60), s % 60].forEach(function (v, i) { var t = F.util.pad2(v), c = cells[i][0]; if (c.textContent !== t) { var first = !c.textContent.trim(); c.textContent = t; if (first) return; c.classList.remove('flip'); void c.offsetWidth; c.classList.add('flip'); } }); } tick(); setInterval(tick, 1000);
  var stage = h('section', { class: 'hd-stage' }, S.raw('div', { class: 'hd-sky', 'aria-hidden': 'true' }, '<span class="moon"></span>' + A('house', 'hc-house') + A('tree', 'tl') + A('tree', 'tr')), h('h1', null, 'Halloween Countdown'), h('div', { class: 'hd-row' }, ck, h('div', { class: 'hd-pl', role: 'timer', 'aria-label': 'Time until Halloween' }, h('div', { class: 'hd-tiles' }, cells.map(function (c) { return c[1]; })), head, h('button', { class: 'btn', type: 'button', onclick: ics }, 'Add to my calendar'))));
  function ics() { var y = H.getFullYear(), t = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Festo//Halloween//EN', 'BEGIN:VEVENT', 'UID:festo-halloween-' + y, 'DTSTAMP:' + y + '0101T000000Z', 'DTSTART;VALUE=DATE:' + y + '1031', 'DTEND;VALUE=DATE:' + y + '1101', 'SUMMARY:Halloween', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Halloween is in two weeks', 'TRIGGER:-P14D', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'), a = h('a', { href: URL.createObjectURL(new Blob([t], { type: 'text/calendar' })), download: 'halloween-' + y + '.ics' }); document.body.appendChild(a); a.click(); a.remove(); S.toast('Saved. Open the file to add it, with a reminder two weeks before.'); }

  /* ---------- thirteen nights ---------- */
  var one = S.sheet('One night'), btn = [], line = h('p', { role: 'status' });
  function name(i) { return 'October ' + (i + 19); }
  function label(i) { var d = st.done.indexOf(i + 1) >= 0; btn[i].classList.toggle('is-lit', d); btn[i].setAttribute('aria-label', name(i) + ': ' + N[i][1] + (d ? ', done' : '') + (i + 1 === today ? ', tonight' : '')); }
  function say() { line.textContent = today ? (today === 13 ? 'This is the last one. ' : 'Tonight is night ' + today + '. ') + st.done.length + ' of 13 pumpkins lit.' : 'One plan a night, October 19 to 31. Look ahead now and light a pumpkin as you do each one.'; }
  function open(i) {
    var n = N[i], done = st.done.indexOf(i + 1) >= 0, q = n[4]; one.body.textContent = '';
    [S.raw('div', { class: 'hd-op', 'aria-hidden': 'true' }, A(n[0])), h('p', { class: 'hd-d' }, name(i)), h('h2', null, n[1]), h('p', null, n[2]), h('div', { class: 'acts' }, h('a', { class: 'btn big', href: S.href(n[3], q && q[0] !== '#' ? q : null) + (q && q[0] === '#' ? q : '') }, n[5]), h('button', { class: 'btn alt big', type: 'button', onclick: function () { if (done) st.done.splice(st.done.indexOf(i + 1), 1); else st.done.push(i + 1); F.store.set(KEY, st); label(i); say(); S.blip(done ? 160 : 520, 90, 'sine'); one.close(); } }, done ? 'Put it out' : 'Light this pumpkin'))].forEach(function (x) { one.body.appendChild(x); }); one.open();
  }
  var nights = h('ol', { class: 'hd-n' }, N.map(function (n, i) { var b = S.raw('button', { type: 'button', class: i + 1 === today ? 'today' : '', onclick: function () { open(i); } }, A(['pumpkin', 'pumpkin1', 'pumpkin2', 'pumpkin3'][i % 4]) + '<b>' + (i + 19) + '</b><span>' + F.dom.esc(n[1]) + '</span>'); btn.push(b); return h('li', null, b); }));
  btn.forEach(function (b, i) { label(i); }); say();

  /* ---------- dates worth knowing ---------- */
  function f13() { var d = new Date(now.getFullYear(), now.getMonth(), 13); while (d.getDay() !== 5 || d < now) d = new Date(d.getFullYear(), d.getMonth() + 1, 13); return d; }
  function moon(d) { var SY = 29.530588853, k = (d.getTime() - 947182440000) / 864e5 / SY, f = k - Math.floor(k); return { f: f, name: f < .034 || f > .966 ? 'New moon' : f < .216 ? 'Waxing crescent' : f < .284 ? 'First quarter' : f < .466 ? 'Waxing gibbous' : f < .534 ? 'Full moon' : f < .716 ? 'Waning gibbous' : f < .784 ? 'Last quarter' : 'Waning crescent' }; }
  function away(d) { var n = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5); return n < 1 ? 'Today' : n === 1 ? 'Tomorrow' : 'In ' + n + ' days'; }
  function long(d) { return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }); }
  var fd = f13(), y = H.getFullYear(), ev = new Date(y, 9, 31, 21), m = moon(ev), full = new Date(y, 9, 1, 21), best = full, i, q; for (i = 0; i < 31; i++) { q = new Date(y, 9, 1 + i, 21); if (Math.abs(moon(q).f - .5) < Math.abs(moon(best).f - .5)) best = q; }
  var DATES = [['raven', 'Next Friday the 13th', long(fd), away(fd)], ['ball', 'October\u2019s full moon', long(best), 'Around then, give or take a day'], ['bat', 'Moon on Halloween night', m.name, m.f > .3 && m.f < .7 ? 'Bright enough to trick-or-treat by' : 'Bring a flashlight'], ['candle', 'Day of the Dead', long(new Date(y, 10, 1)) + ' and 2', 'D\u00eda de los Muertos follows Halloween']];
  var n = F.util.dayOfYear(now) % FACTS.length, ft = h('p', { 'aria-live': 'polite' }), fn = h('h2'); function fact() { fn.textContent = 'Fright fact #' + (n + 1); ft.textContent = FACTS[n].replace(/'/g, '\u2019'); } fact();
  [stage, h('div', { class: 'hd-body wrap' },
    h('section', null, h('h2', null, 'Thirteen nights'), line, nights),
    h('section', { class: 'hd-dates' }, h('h2', null, 'Dates worth knowing'), h('ul', null, DATES.map(function (d) { return h('li', null, S.raw('span', { 'aria-hidden': 'true' }, A(d[0])), h('div', null, h('h3', null, d[1]), h('b', null, d[2]), h('p', null, d[3]))); }))),
    h('section', { class: 'hc-p hc-fact', id: 'fact' }, S.raw('span', { class: 'hc-sk' }, A('skull')), h('div', null, fn, ft, h('button', { class: 'btn alt', type: 'button', onclick: function () { n = (n + 1) % FACTS.length; fact(); } }, 'Another one'))))].forEach(function (x) { P.main.appendChild(x); });
  S.fog(stage); S.bats(stage, 3); S.embers(stage, innerWidth < 700 ? 16 : 32);
  var ask = +new URLSearchParams(location.search).get('night'); if (ask > 0 && ask < 14) open(ask - 1);
})();
