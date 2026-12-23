/* Holiday Spin Wheel: photo wheel in crimson, evergreen and gold over a Christmas market. The page itself is shared/summer/wheel-page.js. */
(function () {
  'use strict';
  var h = Festo.dom.h, S = FestoSummer, A = FestoSummerArt, PH = { carols: 'record', cocoa: 'cocoa', cookies: 'ct04', gingerbread: 'cr02', lights: 'joy', movies: 'tv', santa: 'santa', skating: 'rink', sledding: 'sled', trees: 'farm' };
  A.mini = function (n) { return '<clipPath id="w-' + n + '"><circle r="19"/></clipPath><image href="' + FestoPhoto(PH[n], 160, 160) + '" x="-19" y="-19" width="38" height="38" clip-path="url(#w-' + n + ')"/><circle class="w-ring" r="19"/>'; };
  S.spinner({
    data: window.CHRISTMAS_WHEEL, places: CHRISTMAS_MAP.places, line: 'Spin for tonight\u2019s plan.', plan: 'My Christmas plan',
    scene: function (wheel, out) { var el = h('div', { class: 'wn' }, h('div', { class: 'wrap wn-in' }, h('div', { class: 'wn-w' }, wheel), out)); S.snowIn(el, 70); return el; }
  });
})();
