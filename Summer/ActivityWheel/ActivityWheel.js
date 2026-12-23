/* Activity Wheel: half a wheel rising over a picnic table. The page itself is shared/summer/wheel-page.js. */
(function () {
  'use strict';
  var h = Festo.dom.h, S = FestoSummer;
  function prop(id, c) { return S.raw('span', { class: 'art pr ' + c, 'aria-hidden': 'true' }, FestoShopArt(id)); }
  var hills = S.raw('div', { class: 'aw-land', 'aria-hidden': 'true' }, '<svg viewBox="0 0 1440 360" preserveAspectRatio="none"><path d="M0 130Q260 20 560 110T1080 90 1440 60V360H0z" fill="#8fd47e" stroke="#0f3546" stroke-width="3" vector-effect="non-scaling-stroke"/><path d="M0 230Q380 120 760 210T1440 170V360H0z" fill="#57bf6c" stroke="#0f3546" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>');
  FestoSummer.spinner({
    data: window.SUMMER_WHEEL, places: SUMMER_MAP.places, line: 'Spin it, then go and do it.', plan: 'My summer plan',
    scene: function (wheel, out) { return h('div', { class: 'aw-park' }, hills, S.raw('span', { class: 'aw-cloud a', 'aria-hidden': 'true' }, '<svg viewBox="0 0 170 80"><path d="M28 74a22 22 0 0 1 0-44 26 26 0 0 1 40-16 32 32 0 0 1 56 12 24 24 0 0 1 20 48z" fill="#fff" stroke="#0f3546" stroke-width="3" stroke-linejoin="round"/></svg>'), S.raw('span', { class: 'aw-cloud b', 'aria-hidden': 'true' }, '<svg viewBox="0 0 170 80"><path d="M28 74a22 22 0 0 1 0-44 26 26 0 0 1 40-16 32 32 0 0 1 56 12 24 24 0 0 1 20 48z" fill="#fff" stroke="#0f3546" stroke-width="3" stroke-linejoin="round"/></svg>'), h('div', { class: 'aw-table', 'aria-hidden': 'true' }), h('div', { class: 'wrap aw' }, h('div', { class: 'aw-w' }, wheel), out, prop('sf12', 'basket'), S.pic('sunscreen', 'pr lotion'), prop('sa01', 'hat'), S.pic('towel', 'pr towel'))); }
  });
})();
