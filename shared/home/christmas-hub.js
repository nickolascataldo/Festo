/* Christmas on the tile home screen (hub.js): the words, the countdown, the snow check and the advent house.
   Drawings: christmas-art.js · snowy scene: snowfall.js · colours and layout: christmas.css */
(function (global) {
  'use strict';
  var F = global.Festo, C = (global.FestoHub = global.FestoHub || {}).christmas = {
    line: { on: 'Merry Christmas. The fire\u2019s lit and the tree\u2019s on.', off: 'The fire\u2019s lit and the cocoa\u2019s hot. Come in.' },
    words: { short: true, radio: 'Christmas radio', fact: 'Christmas fact', factPic: 'ginger', wheel: 'Ten ways to spend a cold evening, with real ideas behind each one.', ask: 'What should we do tonight?', plan: 'My Christmas plan', near: 'Christmas spots near', films: 'Films for tonight', books: 'Books for the fireside' },
    tiles: [
      ['map', 'Lights, rinks and Santa', 0], ['movies', '1,020 films for the sofa', 1], ['books', '500 reads by the fire', 2], ['workshop', 'Decorate, then drop the gifts', 3],
      ['store', 'Gifts, treats and decorations', 1], ['wheel', 'Spin for tonight\u2019s plan', 2], ['music', 'Carols and fireside playlists', 3], ['weather', 'Snow, frost and road warnings', 0]
    ],
    tips: [
      ['tree', 'Water the tree every day', 'A fresh tree can drink a few pints a day. Keep the water above the cut end so it holds its needles.'],
      ['lights', 'Test lights on the floor', 'Plug each string in before it goes up. Finding a dead one is much easier when it isn\u2019t on the tree.'],
      ['gift', 'Label before you stack', 'Write the tag as soon as a gift is wrapped. Five plain boxes look the same by midnight.'],
      ['cookie', 'Chill the dough first', 'An hour in the fridge helps cut cookies keep their shape in the oven.'],
      ['mitten', 'Dress for sledding in layers', 'Wear a warm layer under a waterproof one, and pack spare mittens. The first pair always gets soaked.'],
      ['candle', 'Put candles out before bed', 'Keep them a foot from anything that burns, and use battery candles near the tree.'],
      ['mug', 'Make cocoa for a crowd', 'Keep it warm in a slow cooker on low and put the toppings beside it. Everyone builds their own.'],
      ['sled', 'Pack returns in one bag', 'Put gift receipts in one envelope by the door. January you will be glad.']
    ],
    calTitle: 'Show sleeps, hours or minutes',
    when: function (g) { return g.on ? 'Today is Christmas' : 'Thursday, December 25'.replace(/^\w+/, g.date.toLocaleDateString('en-US', { weekday: 'long' })); },
    count: function (mode, g) {
      var n = F.now(), s = g.seconds, P = F.util.pad2;
      if (g.on) return [25, 'December', 'Merry Christmas!', 100];
      var sleeps = Math.round((new Date(g.date.getFullYear(), g.date.getMonth(), g.date.getDate()) - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5);
      var v = [sleeps, Math.floor(s / 3600), Math.floor(s / 60)][mode], u = ['sleep', 'hour', 'minute'][mode], d = Math.floor(s / 86400);
      return [v.toLocaleString('en-US'), u + (v === 1 ? '' : 's') + ' until Christmas', (d ? d + (d === 1 ? ' day  ' : ' days  ') : '') + P(Math.floor(s % 86400 / 3600)) + ' hr  ' + P(Math.floor(s % 3600 / 60)) + ' min  ' + P(s % 60) + ' sec', Math.max(4, Math.min(100, 100 - s / 86400 / 24 * 100)).toFixed(1)];
    }
  };

  /* ---------- snow check: is it going to be a white Christmas where you are? ---------- */
  C.card = function (x) {
    var h = x.h, t = h('h3', null, 'Checking the sky'), p = h('p', null, 'Looking for snow where you are.'), m = h('p', { class: 'uv-m' }), art = h('div', { class: 'gauge thermo' }), INK = 'stroke="#0f3546" stroke-width="4"';
    art.innerHTML = '<svg viewBox="0 0 270 176" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round"><g ' + INK + '><path d="M54 116V34a20 20 0 0 1 40 0V116a32 32 0 1 1-40 0z" fill="#fff"/><circle cx="74" cy="140" r="20" fill="#e8432e"/></g><path class="merc" d="M74 140V34" stroke="#e8432e" stroke-width="14" pathLength="100" stroke-dasharray="100" stroke-dashoffset="80"/><path d="M104 40h12M104 60h8M104 80h12M104 100h8" ' + INK + '/><text class="tnow" x="188" y="66">\u2013\u2013</text><text class="tcap" x="188" y="112">right now</text></svg>';
    function snow(cm) { return F.store.get('festo_units', '') === 'metric' ? (cm < 1 ? cm.toFixed(1) : Math.round(cm)) + ' cm' : cm < .26 ? 'a dusting' : cm / 2.54 < 1 ? (cm / 2.54).toFixed(1) + ' inches' : Math.round(cm / 2.54) + (Math.round(cm / 2.54) === 1 ? ' inch' : ' inches'); }
    function deg(f) { return Math.round(F.store.get('festo_units', '') === 'metric' ? (f - 32) / 1.8 : f) + '\u00b0'; }
    function name(iso) { return new Date(iso + 'T12:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }); }
    return {
      el: h('article', { class: 'day sun' }, h('h2', null, 'Snow check'), h('div', { class: 'day-c' }, art, h('div', { class: 'day-t', 'aria-live': 'polite' }, t, p, m), h('a', { class: 'btn', href: x.href('weather') }, 'See the full forecast'))),
      update: function (loc) {
        fetch('https://api.open-meteo.com/v1/forecast?latitude=' + loc.lat.toFixed(2) + '&longitude=' + loc.lon.toFixed(2) + '&current=temperature_2m,weather_code&hourly=snow_depth&daily=snowfall_sum,temperature_2m_max,temperature_2m_min&temperature_unit=fahrenheit&forecast_days=14&timezone=auto').then(function (r) { return r.json(); }).then(function (w) {
          var D = w.daily, i = D.time.map(function (d) { return d.slice(5) === '12-25'; }).indexOf(true), now = w.current.temperature_2m, place = loc.source === 'device' || !loc.label ? 'you' : loc.label.split(',')[0];
          art.querySelector('.tnow').textContent = deg(now); art.querySelector('.merc').style.strokeDashoffset = 100 - Math.max(14, Math.min(100, 24 + now * .72));
          if (i >= 0) {
            var fall = D.snowfall_sum[i] || 0, deep = 0, day = D.time[i]; w.hourly.time.forEach(function (q, k) { if (q.slice(0, 10) === day) deep = Math.max(deep, (w.hourly.snow_depth[k] || 0) * 100); });
            /* the U.S. weather service counts a white Christmas as an inch or more on the ground */
            t.textContent = deep >= 2.5 ? 'A white Christmas looks likely' : fall > 0 ? 'Some flakes for Christmas' : 'No white Christmas here';
            p.textContent = deep >= 2.5 ? 'The forecast has ' + snow(deep) + ' on the ground near ' + place + '.' : fall > 0 ? 'Up to ' + snow(fall) + ' could fall on Christmas Day near ' + place + '.' : 'No snow in the Christmas forecast near ' + place + '. We put some on this page instead.';
            m.textContent = 'Christmas Day: high ' + deg(D.temperature_2m_max[i]) + ', low ' + deg(D.temperature_2m_min[i]);
          } else {
            var k = D.snowfall_sum.findIndex(function (v) { return v > .2; }); t.textContent = k < 0 ? 'No snow on the way' : k ? 'Snow is on the way' : 'Snow today'; p.textContent = k < 0 ? 'Nothing in the two-week forecast near ' + place + '.' : 'About ' + snow(D.snowfall_sum[k]) + ' near ' + place + ' on ' + name(D.time[k]) + '.'; m.textContent = 'Today: high ' + deg(D.temperature_2m_max[0]) + ', low ' + deg(D.temperature_2m_min[0]);
          }
          if ([71, 73, 75, 77, 85, 86].indexOf(w.current.weather_code) >= 0 && C.fall) C.fall(2);   /* real snow outside: more snow on the page */
        }).catch(function () { t.textContent = 'No forecast right now'; p.textContent = 'Check your connection, then open the forecast.'; });
      }
    };
  };

  /* ---------- advent house: 24 doors, one a day in December ---------- */
  var DOORS = [
    ['tree', 'Pick the tree', 'Measure the ceiling first, then go and choose one together.', 'map', '', 'Open the map'], ['candle', 'Light the first candle', 'Eat dinner by candlelight tonight. Phones go in a drawer.', 'music', '', 'Put on carols'],
    ['books', 'Start a chapter a night', '\u201cA Christmas Carol\u201d has five short parts. Start one tonight.', 'books', 'q=A%20Christmas%20Carol', 'Find the book'], ['mug', 'Cocoa taste test', 'Make three kinds, hide the labels and vote.', 'wheel', '', 'Get another idea'],
    ['stocking', 'Hang the stockings', 'Everyone adds one secret thing to somebody else\u2019s.', 'store', '', 'Find stocking gifts'], ['lights', 'Go on a light walk', 'Take a flask, pick a loop and score every house out of ten.', 'map', 'cat=lights', 'Find light displays'],
    ['movies', 'Start with \u201cKlaus\u201d', 'A mailman, a toymaker and a very cold island.', 'movies', 'q=Klaus', 'See the film'], ['ginger', 'Build a gingerbread house', 'Bake the walls the night before so they\u2019re firm enough to stand.', 'wheel', '', 'Get another idea'],
    ['skate', 'Go skating', 'Hold the rail for one lap, then let go.', 'map', 'cat=rinks', 'Find a rink'], ['gift', 'Wrap three gifts', 'Three tonight means fewer on Christmas Eve.', 'store', '#crafts', 'Get wrapping supplies'],
    ['ornament', 'Make an ornament', 'Salt dough, a cookie cutter and a straw to punch the hole.', 'store', '', 'Find craft supplies'], ['music', 'Sing one out loud', 'Pick a carol everyone half knows. That\u2019s the fun part.', 'music', '', 'Play a carol'],
    ['snowman', 'Build a snowman', 'No snow? Use socks and rice, or three stacked pancakes.', 'weather', '', 'Check for snow'], ['cookie', 'Swap cookies', 'Bake a double batch and trade half with a neighbor.', 'wheel', '', 'Get another idea'],
    ['movies', '\u201cHome Alone\u201d night', 'Order a plain cheese pizza, just for you.', 'movies', 'q=Home%20Alone', 'See the film'], ['mitten', 'Give warm things away', 'Bag up coats and gloves you\u2019ve outgrown and drop them at a shelter.', 'map', '', 'Open the map'],
    ['weather', 'Shake up the evening', 'Turn off the big lights and leave only the tree on.', 'music', '', 'Put on something slow'], ['sled', 'Find a hill', 'Pack a sled, a towel and dry socks for the ride home.', 'map', 'cat=ski', 'Find snow'],
    ['books', 'Read a poem aloud', '\u201cThe Night Before Christmas\u201d takes about five minutes.', 'books', 'q=The%20Night%20Before%20Christmas', 'Find the book'], ['store', 'Check the list twice', 'Who\u2019s missing? Write it down before you shop.', 'store', '', 'Open the shop'],
    ['movies', '\u201cThe Muppet Christmas Carol\u201d', 'The shortest route to a whole room singing.', 'movies', 'q=The%20Muppet%20Christmas%20Carol', 'See the film'], ['tree', 'Take the photo', 'Everybody by the tree, timer on, no retakes.', 'wheel', '', 'Get another idea'],
    ['lights', 'Last light run', 'Pajamas on, cocoa in the car, one more drive past the best street.', 'map', 'cat=lights', 'Find light displays'], ['ornament', 'Leave out a snack', 'Cookies for Santa, a carrot for the reindeer. Then \u201cIt\u2019s a Wonderful Life\u201d and bed.', 'movies', 'q=It\'s%20a%20Wonderful%20Life', 'See the film']
  ];
  C.extra = function (x) {
    var h = x.h, S = x.S, n = x.now, day = n.getMonth() === 11 ? n.getDate() : 0, KEY = 'festo_christmas_advent'; if (n.getMonth() < 10) return null;   /* November and December only */
    var st = F.store.get(KEY, null); if (!st || st.year !== n.getFullYear()) st = { year: n.getFullYear(), open: [] };
    var note = h('div', { class: 'note door-note', 'aria-live': 'polite' }), doors = [], left = h('p', { class: 'left' });
    function say(kids) { note.textContent = ''; kids.forEach(function (k) { if (k) note.appendChild(k); }); }
    function show(i) { var d = DOORS[i]; say([h('div', { class: 'door-art' }, S.pic(d[0])), h('small', null, 'December ' + (i + 1)), h('h3', null, d[1]), h('p', null, d[2]), h('a', { class: 'btn', href: x.href(d[3], d[4] || null) }, d[5])]); }
    function tally() { var c = st.open.length, ready = Math.min(24, day); left.textContent = !day ? 'The first door opens December 1.' : c >= 24 ? 'Every door is open.' : c >= ready ? 'All caught up. Come back tomorrow.' : (ready - c) + (ready - c === 1 ? ' door is' : ' doors are') + ' waiting.'; }
    function label(i) { doors[i].setAttribute('aria-label', 'Door ' + (i + 1) + (st.open.indexOf(i + 1) >= 0 ? ', open: ' + DOORS[i][1] : i + 1 > day ? ', opens December ' + (i + 1) : i + 1 === day ? ', today' : '')); }
    function open(i) {
      if (i + 1 > day) { S.toast('Door ' + (i + 1) + ' opens ' + (day && i === day ? 'tomorrow' : 'December ' + (i + 1)) + '.'); doors[i].classList.remove('no'); void doors[i].offsetWidth; doors[i].classList.add('no'); return; }
      if (st.open.indexOf(i + 1) < 0) { st.open.push(i + 1); F.store.set(KEY, st); } doors.forEach(function (d, k) { d.classList.toggle('on', k === i); }); doors[i].classList.add('is-open'); label(i); tally(); show(i);
    }
    var grid = h('div', { class: 'doors' }, DOORS.map(function (d, i) { var b = h('button', { type: 'button', class: 'door d' + i % 4 + (i + 1 === day ? ' today' : '') + (i + 1 > day ? ' shut' : '') + (st.open.indexOf(i + 1) >= 0 ? ' is-open' : ''), onclick: function () { open(i); } }, h('span', { class: 'in' }, S.pic(d[0])), h('span', { class: 'leafd' }, String(i + 1))); doors.push(b); return b; }));
    doors.forEach(function (d, i) { label(i); }); tally();
    var t = Math.min(24, day) - 1;
    if (t >= 0 && st.open.indexOf(t + 1) >= 0) { doors[t].classList.add('on'); show(t); }
    else say([h('div', { class: 'door-art' }, S.pic('gift')), h('h3', null, t < 0 ? 'Not yet' : t === 23 && day > 24 ? 'All 24 doors are ready' : 'Door ' + (t + 1) + ' is ready'), h('p', null, 'Each one hides a small plan for the evening.'), t < 0 ? null : h('button', { class: 'btn', type: 'button', onclick: function () { open(t); } }, t === 23 && day > 24 ? 'Open door 24' : 'Open today\u2019s door')]);
    var roof = h('div', { class: 'roof', 'aria-hidden': 'true' }); roof.innerHTML = '<svg viewBox="0 0 800 120" preserveAspectRatio="none"><path d="M0 112L90 8H710L800 112Q775 132 750 112Q725 160 700 112Q675 146 650 112Q625 132 600 112Q575 160 550 112Q525 146 500 112Q475 132 450 112Q425 160 400 112Q375 146 350 112Q325 132 300 112Q275 160 250 112Q225 146 200 112Q175 132 150 112Q125 160 100 112Q75 146 50 112Q25 132 0 112z" fill="#fff" stroke="#0f3546" stroke-width="3" vector-effect="non-scaling-stroke"/></svg><span class="attic">' + global.FestoSummerArt.pic('music') + '</span>';
    return h('section', { class: 'advent' }, h('div', { class: 'wrap' }, h('div', { class: 'adv-t' }, h('h2', null, 'The advent house'), left, note), h('div', { class: 'house' }, roof, h('i', { class: 'chim', 'aria-hidden': 'true' }), grid)));
  };
})(window);
