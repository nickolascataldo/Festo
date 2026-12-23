/* Pumpkin Carving: the carving studio (shared/engines/pumpkin.js) on a workbench by lantern light. */
(function () {
  'use strict';
  var F = Festo, h = F.dom.h, S = FestoSummer, A = HalloweenArt, P = S.page({ module: 'pumpkin', line: 'Drag across the pumpkin to carve. Light the candle to see it glow.' }); P.main.classList.add('wrap');
  F.guard('the pumpkin studio', function () { FestoPumpkin.mount(P.main, { storageKey: 'festo_halloween_pumpkin' }); });
  var st = P.main.querySelector('.fxp-stage'); if (st) [['pumpkin1', 'pk1'], ['candleS', 'pk2'], ['gourd', 'pk3']].forEach(function (x) { st.appendChild(S.raw('span', { class: 'pk ' + x[1], 'aria-hidden': 'true' }, A(x[0]))); });
  P.main.appendChild(h('section', { class: 'pk-tips' }, h('h2', null, 'When you carve the real one'), h('ul', null, [['pumpkin2', 'Cut from the bottom', 'The lid stays put and the candle sits flat.'], ['scissors', 'Scrape the face thin', 'About an inch thick lets the light through and cuts more easily.'], ['candleS', 'Use an LED candle', 'It won\u2019t cook the lid, and it\u2019s safe around costumes.'], ['corn', 'Keep the seeds', 'Rinse, dry, salt, then 300\u00b0F for about 25 minutes.']].map(function (t) { return h('li', null, S.raw('span', { 'aria-hidden': 'true' }, A(t[0])), h('div', null, h('h3', null, t[1]), h('p', null, t[2]))); })), h('a', { class: 'btn', href: S.href('store') + '#crafts' }, 'Shop carving tools')));
})();
