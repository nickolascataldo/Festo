/* ==========================================================================
   FESTO CHRISTMAS LISTS · dresses the film and book lists (engines/catalog.js).
   Films: tonight's pick is on the screen in a room lit by the tree. Books: the pick lies open in front of the stockings.
   ========================================================================== */
(function (global) {
  'use strict';
  var F = global.Festo, h = F.dom.h, mount = global.FestoCatalog.mount;
  global.FestoCatalog.mount = function (root, cfg) {
    mount(root, cfg); var spot = root.querySelector('.ct-spot'), set = h('div', { class: 'set set-' + cfg.kind }); spot.parentNode.insertBefore(set, spot);
    set.appendChild(h('div', { class: cfg.kind === 'movie' ? 'tv' : 'obook' }, spot));
  };
})(window);
