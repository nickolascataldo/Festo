/* Meadow Music: one birdhouse per station, on a branch. The bird sings while it plays. The playlists and player are shared/summer/music-page.js. */
(function () {
  'use strict';
  var h = Festo.dom.h, S = FestoSummer, A = SpringArt;
  var MOOD = { birds: ['#8fd6f5', '#cdeefd', ['bird', 'nest', 'blossom', 'butterfly']], folk: ['#ffd23f', '#fff0b0', ['daffodil', 'boots', 'daisy', 'kite']], cottage: ['#ff8fae', '#ffd9e4', ['tulip', 'basket', 'bee', 'cake']], other: ['#a5e06e', '#ddf6c4', ['tree', 'sunflower', 'can', 'seedling']] };
  function sleeve(p) { var m = MOOD[p.cat.id] || MOOD.other; return '<svg class="slv" viewBox="0 0 200 200" aria-hidden="true"><rect width="200" height="200" fill="' + m[1] + '"/><path d="M0 128Q60 92 120 122T200 112V200H0z" fill="#0b2a20" opacity=".10" transform="translate(0 -3)"/><path d="M0 128Q60 92 120 122T200 112V200H0z" fill="' + m[0] + '"/><path d="M0 164Q70 140 130 164T200 156V200H0z" fill="#4fb06a"/>' + A.nest(m[2][p.n % m[2].length], 112, 100, 96) + '</svg>'; }
  S.beats({
    data: window.SPRING_MUSIC, line: 'Pick a birdhouse to start the radio, or play a Spotify playlist below.', rest: 'Meadow radio', title: ['#14382c'], label: '#d92f63', sleeve: sleeve, station: function (s) { return A('birdhouse') + '<span>' + Festo.dom.esc(s.short) + '</span>'; },
    radio: function (x) {
      var el = h('section', { class: 'mm', 'aria-label': 'Meadow radio' }, S.raw('div', { class: 'mm-bg', 'aria-hidden': 'true' }, '<span class="cl k1">' + A('cloud') + '</span><span class="cl k3">' + A('cloud') + '</span><b>' + A('sun') + '</b>'), h('div', { class: 'mm-c' }, h('div', { class: 'bx-lcd', 'aria-live': 'polite' }, x.sub, x.name, x.bars), h('div', { class: 'bx-k' }, x.play, x.skip)), x.dial), sun = el.querySelector('b'); S.petals(el, 14);
      return { el: el, beat: function (n) { sun.style.scale = (1 + n * .16).toFixed(3); } };
    }
  });
})();
