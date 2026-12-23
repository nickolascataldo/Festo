/* Wheel of Fate: a fortune teller's wheel in a striped tent under the moon. The page itself is shared/summer/wheel-page.js. */
(function () {
  'use strict';
  var h = Festo.dom.h, S = FestoSummer, A = HalloweenArt;
  S.spinner({
    data: window.HALLOWEEN_WHEEL, places: HALLOWEEN_MAP.places, line: 'Give it a spin. Whatever it lands on is tonight\u2019s plan.', plan: 'My Halloween plan',
    scene: function (wheel, out) {
      var el = h('div', { class: 'wf' }, S.raw('div', { class: 'wf-bg', 'aria-hidden': 'true' }, '<i class="tent l"></i><i class="tent r"></i>' + A('ball', 'wf-b') + A('candle', 'wf-c1') + A('stick', 'wf-c2') + A('skull', 'wf-s')), h('div', { class: 'wrap wf-in' }, h('div', { class: 'wf-w' }, wheel), out)); S.embers(el, 30, ['255,180,80', '200,110,255', '120,255,200']); S.bats(el, 2); return el;
    }
  });
})();
