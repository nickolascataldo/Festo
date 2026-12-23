/* Sound Vault: a gramophone in a graveyard. Each station is a headstone, and the horn glows with the music. The playlists and player are shared/summer/music-page.js. */
(function () {
  'use strict';
  var h = Festo.dom.h, S = FestoSummer, A = HalloweenArt;
  var MOOD = { ambient: ['#0f4a4c', '#062022', ['ghost', 'grave', 'candle', 'web', 'raven']], road: ['#b8500e', '#4b1a08', ['pumpkin', 'bat', 'skull', 'pumpkin3', 'tree']], kids: ['#6d35c4', '#2c1260', ['candybowl', 'pumpkin1', 'hat', 'ghost', 'corn']], other: ['#7a1f36', '#2e0a18', ['ball', 'potions', 'cauldron', 'house', 'skull']] };
  function sleeve(p) { var m = MOOD[p.cat.id] || MOOD.other, id = 'sl' + p.n + Math.random().toString(36).slice(2, 6); return '<svg class="slv" viewBox="0 0 200 200" aria-hidden="true"><defs><radialGradient id="' + id + '" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="' + m[0] + '"/><stop offset="1" stop-color="' + m[1] + '"/></radialGradient></defs><rect width="200" height="200" fill="url(#' + id + ')"/><circle cx="100" cy="98" r="72" fill="none" stroke="#ffe9c4" stroke-opacity=".22" stroke-width="3"/>' + A.nest(m[2][p.n % m[2].length], 118, 100, 100) + '</svg>'; }
  S.beats({
    data: window.HALLOWEEN_MUSIC, line: 'Pick a headstone to start the gramophone, or play a Spotify playlist below.', rest: 'Gramophone radio', title: ['#8ff5e4'], label: '#6d35c4', sleeve: sleeve, station: function (s) { return '<i>R.I.P.</i><span>' + Festo.dom.esc(s.short) + '</span>'; },
    radio: function (x) {
      var horn = S.raw('div', { class: 'gm-h', 'aria-hidden': 'true' }, '<b class="gm-glow"></b>' + A('phono')), glow = horn.querySelector('.gm-glow');
      var el = h('section', { class: 'gm', 'aria-label': 'Gramophone radio' }, horn, h('div', { class: 'gm-c' }, h('div', { class: 'bx-lcd', 'aria-live': 'polite' }, x.sub, x.name, x.bars), h('div', { class: 'bx-k' }, x.play, x.skip)), x.dial); S.fog(el); S.embers(el, 16, ['120,255,220', '160,120,255']);
      return { el: el, beat: function (n) { glow.style.opacity = (.35 + n * .65).toFixed(2); glow.style.scale = (1 + n * .35).toFixed(3); } };
    }
  });
})();
