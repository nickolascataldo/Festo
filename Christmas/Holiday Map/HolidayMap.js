/* Christmas Map: a dark street map with glowing pins and real places. The page itself is shared/summer/map-page.js. */
(function () {
  'use strict';
  var PH = { trees: 'farm', lights: 'joy', markets: 'market', santa: 'santa', rinks: 'rink', ski: 'ski', sled: 'sled' }, order = Object.keys(PH), C = window.CHRISTMAS_MAP;
  C.categories.sort(function (a, b) { return order.indexOf(a.id) - order.indexOf(b.id); });
  FestoSummer.map({
    data: C, name: 'Map of Christmas places', route: ['#ff8a3c', '#2a1208'], page: { bare: true }, auto: true, slider: true, counts: true, cap: 12,
    look: { lights: ['lights', '#ffb347'], rinks: ['skating', '#7cc9ff'], ski: ['ski', '#c9d6ff'], sled: ['sledding', '#c79bff'], trees: ['trees', '#4fe08a'], markets: ['market', '#ff8a3c'], santa: ['santa', '#ff5a5a'] },
    thumb: function (c) { return FestoPhoto(PH[c], 112, 112); }, photo: function (p) { return FestoPhoto(PH[p.cat], 800, 400); },
    names: { trees: 'christmas tree farm', lights: 'christmas lights', markets: 'christmas market', santa: 'santa', rinks: 'ice rink', ski: 'ski area', sled: 'snow tubing' },
    google: { trees: 'christmas tree farm', lights: 'christmas light display', markets: 'christmas market', santa: 'photos with santa', rinks: 'ice skating rink', ski: 'ski resort', sled: 'sledding hill' }
  });
  var bar = document.querySelector('.mp-side'); bar.insertBefore(Festo.dom.h('h1', { class: 'xm-map-h' }, 'Christmas Map'), bar.firstChild);
  FestoSummer.snowIn(document.querySelector('.mp-stage'), 46);
})();
