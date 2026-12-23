/* ==========================================================================
   FESTO MUSIC PAGE · FestoSummer.beats(cfg): the season's own radio, and a crate of Spotify playlists.
   cfg = { data, line, title: letter colours, rest: what the radio says when it is off, sleeve(p) → <svg> string, radio(parts) → { el, beat(level) }, station(s, k) → html, on, off }
   Spotify's player loads only after you press play on a playlist.
   ========================================================================== */
FestoSummer.beats = function (cfg) {
  'use strict';
  var F = Festo, h = F.dom.h, S = FestoSummer, C = cfg.data, ID = document.documentElement.getAttribute('data-season'), K = C.storageKey, P = S.page({ module: 'music', line: cfg.line, credit: 'Playlists open in Spotify\u2019s player. You hear 30-second previews unless you\u2019re signed in to Spotify.' });
  (function () { var t = P.mast.querySelector('h1'), s = t.textContent; t.textContent = ''; t.setAttribute('aria-label', s); s.split('').forEach(function (c, i) { t.appendChild(h('span', { 'aria-hidden': 'true', style: { color: cfg.title[i % cfg.title.length] } }, c === ' ' ? '\u00a0' : c)); }); })();
  var R = FestoRadio.init(ID, { mini: false }) || FestoRadio, stations = R.stations(), calm = F.motion.reduced(), favs = F.store.get(K + '_favs', []), all = [], by = {}, mood = '';
  C.categories.forEach(function (c) { c.playlists.forEach(function (p) { p.cat = c; p.n = all.length; all.push(p); by[p.id] = p; }); });

  function sleeve(p) { return cfg.sleeve(p); }

  /* ---------- the boombox ---------- */
  var name = h('b', { class: 'bx-n' }), sub = h('small'), play = h('button', { class: 'play', type: 'button', onclick: function () { if (!R_on) closeDeck(); R.play(); } }), R_on = false, bars = h('span', { class: 'bx-eq', 'aria-hidden': 'true' }), needle = h('i', { class: 'bx-needle' }), i; for (i = 0; i < 18; i++) bars.appendChild(h('i'));
  var dial = h('div', { class: 'bx-dial', role: 'group', 'aria-label': 'Stations' }, needle, stations.map(function (s, k) { var b = h('button', { type: 'button', style: { left: s.x + '%' }, onclick: function () { closeDeck(); R.set(k); if (!R_on) R.play(true); } }, s.short); if (cfg.station) { b.innerHTML = cfg.station(s, k); } return b; }));
  var skip = S.raw('button', { class: 'skip', type: 'button', 'aria-label': 'Next station', onclick: function () { R.next(); } }, S.line('next')), stage = cfg.radio({ name: name, sub: sub, bars: bars, dial: dial, play: play, skip: skip }), boom = stage.el;
  R.on(function (s) { var x = stations[s.station]; if (!x) return; R_on = s.playing; name.textContent = x.n; sub.textContent = s.suspended ? 'Tap anywhere to resume' : s.playing ? 'On air' : cfg.rest; play.innerHTML = S.line(s.playing ? 'pause' : 'play'); play.setAttribute('aria-label', (s.playing ? 'Pause ' : 'Play ') + x.n); needle.style.left = x.x + '%'; [].forEach.call(dial.querySelectorAll('button'), function (b, k) { b.setAttribute('aria-pressed', String(k === s.station)); }); boom.classList.toggle('is-live', s.playing && !s.suspended); });
  var buf; F.motion.loop(function () { var a = R.analyser(); if (stage.beat && !a) stage.beat(0); if (!a) { if (buf) { [].forEach.call(bars.children, function (b) { b.style.transform = ''; }); buf = null; } return; } buf = buf || new Uint8Array(a.frequencyBinCount); a.getByteFrequencyData(buf); if (stage.beat) { var lo = 0, q; for (q = 1; q < 14; q++) lo += buf[q]; stage.beat(lo / 13 / 255); } [].forEach.call(bars.children, function (b, k) { b.style.transform = 'scaleY(' + Math.max(.08, buf[Math.floor(1 + k * k * .3) % buf.length] / 255).toFixed(2) + ')'; }); }).start();

  /* ---------- the deck: one playlist ---------- */
  var deck = h('section', { class: 'dk', 'aria-label': 'Playlist player' }), cur = by[F.store.get(K + '_last', '')] || all[0], live = false;
  function heart(p) { var on = favs.indexOf(p.id) >= 0; return S.raw('button', { class: 'ico', type: 'button', 'aria-pressed': String(on), 'aria-label': (on ? 'Unsave ' : 'Save ') + p.title, onclick: function () { var i = favs.indexOf(p.id); if (i < 0) favs.push(p.id); else favs.splice(i, 1); F.store.set(K + '_favs', favs); draw(); if (p === cur) { var b = deck.querySelector('.ico'); if (b) b.replaceWith(heart(p)); } } }, S.line('heart')); }
  function closeDeck() { if (live) { live = false; drawDeck(); } }
  function drawDeck() {
    deck.textContent = ''; deck.classList.toggle('is-live', live); deck.appendChild(h('div', { class: 'dk-a' }, S.raw('span', { class: 'dk-r', 'aria-hidden': 'true' }, '<svg viewBox="-100 -100 200 200"><circle r="97" fill="#0f3546"/><g fill="none" stroke="#4b6a76" stroke-width="2"><circle r="84"/><circle r="70"/><circle r="56"/></g><circle r="34" fill="' + (cfg.label || '#ff6f59') + '"/><path d="M-20-10a22 22 0 0 1 20-12" stroke="#fff" stroke-width="5" fill="none"/><circle r="6" fill="#fff"/></svg>'), S.raw('span', { class: 'dk-s' }, sleeve(cur))));
    deck.appendChild(h('div', { class: 'dk-t' }, h('small', null, cur.cat.label), h('h2', null, cur.title), h('p', null, cur.blurb), live ? h('iframe', { title: cur.title + ' on Spotify', src: 'https://open.spotify.com/embed/playlist/' + cur.id + '?utm_source=generator&theme=0', allow: 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture', frameborder: '0' }) : null, h('div', { class: 'acts' }, live ? null : h('button', { class: 'btn', type: 'button', onclick: function () { start(cur); } }, 'Play this one'), h('a', { class: 'btn alt', href: 'https://open.spotify.com/playlist/' + cur.id, target: '_blank', rel: 'noopener' }, 'Open in Spotify'), heart(cur))));
  }
  function start(p) { R.play(false); cur = p; live = true; F.store.set(K + '_last', p.id); drawDeck(); draw(); deck.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' }); }

  /* ---------- the crate ---------- */
  var chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Mood' }), rows = h('ol', { class: 'crate' });
  function draw() {
    chips.textContent = ''; [['', 'All moods']].concat(C.categories.map(function (c) { return [c.id, c.label]; }), [['favs', 'Saved' + (favs.length ? ' (' + favs.length + ')' : '')]]).forEach(function (c) { chips.appendChild(h('button', { class: 'chip', type: 'button', 'aria-pressed': String(mood === c[0]), onclick: function () { mood = c[0]; draw(); } }, c[1])); });
    var l = all.filter(function (p) { return !mood || (mood === 'favs' ? favs.indexOf(p.id) >= 0 : p.cat.id === mood); }); rows.textContent = ''; if (!l.length) rows.appendChild(h('li', { class: 'none-b' }, h('h3', null, 'Nothing saved yet'), h('p', null, 'Tap the heart on a playlist to keep it here.')));
    l.forEach(function (p, i) { rows.appendChild(h('li', { class: p === cur && live ? 'on' : '' }, h('span', { class: 'cr-n' }, String(i + 1)), S.raw('span', { class: 'cr-p' }, sleeve(p)), h('span', { class: 'cr-t' }, h('b', null, p.title), h('small', null, p.blurb + (mood && mood !== 'favs' ? '' : ' \u00b7 ' + p.cat.label))), heart(p), S.raw('button', { class: 'play cr-go', type: 'button', 'aria-label': 'Play ' + p.title, onclick: function () { start(p); } }, S.line('play')))); });
  }
  P.main.classList.add('wrap'); [boom, h('h2', { class: 'cr-h' }, 'Playlists'), h('div', { class: 'cr' }, h('div', null, chips, rows), deck)].forEach(function (n) { P.main.appendChild(n); }); drawDeck(); draw();
};
