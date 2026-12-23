/* Spring Spinner: the wheel is the middle of a giant daisy. The page itself is shared/summer/wheel-page.js. */
(function () {
  'use strict';
  var h = Festo.dom.h, S = FestoSummer, A = SpringArt;
  S.spinner({
    data: window.SPRING_WHEEL, places: SPRING_MAP.places, line: 'Give it a spin. Whatever it lands on is your afternoon.', plan: 'My spring plan',
    scene: function (wheel, out) {
      var p = '', i; for (i = 0; i < 18; i++) p += '<g transform="rotate(' + i * 20 + ')"><path d="M0-150C-62-190-56-288 0-298C56-288 62-190 0-150z" fill="#0b2a20" opacity=".13" transform="translate(2 5)"/><path d="M0-150C-62-190-56-288 0-298C56-288 62-190 0-150z" fill="' + (i % 2 ? '#fff' : '#fdf3f7') + '" stroke="#d9e9de" stroke-width="1"/></g>';
      var el = h('div', { class: 'dz' }, S.raw('div', { class: 'dz-bg', 'aria-hidden': 'true' }, '<span class="cl k1">' + A('cloud') + '</span><span class="cl k3">' + A('cloud') + '</span>' + A('butterfly', 'z1') + A('bee', 'z2') + A('tulip', 'z3') + A('daffodil', 'z4')), h('div', { class: 'wrap dz-in' }, h('div', { class: 'dz-w' }, S.raw('div', { class: 'dz-p', 'aria-hidden': 'true' }, '<svg viewBox="-300 -300 600 600">' + p + '</svg>'), wheel), out)); S.petals(el, 14); return el;
    }
  });
})();
