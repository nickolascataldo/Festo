/* ==========================================================================
   FESTO HALLOWEEN LISTS · dresses the film and book lists (engines/catalog.js).
   Films: tonight's pick is on the screen of an old picture palace, with a ghostly audience. Books: the pick lies open on the witch's desk.
   ========================================================================== */
(function (global) {
  'use strict';
  var F = global.Festo, h = F.dom.h, S = global.FestoSummer, A = global.HalloweenArt, mount = global.FestoCatalog.mount;
  function prop(n, c) { return S.raw('span', { class: 'pr ' + c, 'aria-hidden': 'true' }, A(n)); }
  global.FestoCatalog.mount = function (root, cfg) {
    mount(root, cfg); var film = cfg.kind === 'movie', spot = root.querySelector('.ct-spot'), set = h('div', { class: 'set set-' + cfg.kind }); spot.parentNode.insertBefore(set, spot);
    if (film) {
      set.appendChild(h('i', { class: 'cur l', 'aria-hidden': 'true' })); set.appendChild(h('i', { class: 'cur r', 'aria-hidden': 'true' })); set.appendChild(h('i', { class: 'val', 'aria-hidden': 'true' })); set.appendChild(h('div', { class: 'scr' }, spot));
      var seats = h('div', { class: 'seats', 'aria-hidden': 'true' }); ['pumpkin', 'ghost', 'hat', 'pumpkin3', 'ghost', 'skull', 'pumpkin1', 'ghost', 'hat'].forEach(function (n, i) { seats.appendChild(S.raw('span', { class: 's' + i }, A(n))); }); set.appendChild(seats);
      setTimeout(function () { set.classList.add('open'); }, F.motion.reduced() ? 0 : 300);
    } else { set.appendChild(h('div', { class: 'grim' }, spot)); [['stick', 'd1'], ['skull', 'd2'], ['potions', 'd3'], ['raven', 'd4']].forEach(function (d) { set.appendChild(prop(d[0], d[1])); }); S.embers(set, 20, ['255,190,90', '190,120,255']); }
  };
})(window);
