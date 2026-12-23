/* FESTO SPRING LISTS · dresses the film and book lists (engines/catalog.js).
   Films: tonight's pick is on a bedsheet strung between two trees. Books: the pick lies open on a picnic blanket. */
(function (global) {
  'use strict';
  var F = global.Festo, h = F.dom.h, S = global.FestoSummer, A = global.SpringArt, mount = global.FestoCatalog.mount;
  function prop(n, c) { return S.raw('span', { class: 'pr ' + c, 'aria-hidden': 'true' }, A(n)); }
  global.FestoCatalog.mount = function (root, cfg) {
    mount(root, cfg); var film = cfg.kind === 'movie', spot = root.querySelector('.ct-spot'), set = h('div', { class: 'set set-' + cfg.kind }); spot.parentNode.insertBefore(set, spot);
    if (film) { set.appendChild(prop('greentree', 'g1')); set.appendChild(prop('greentree', 'g2')); set.appendChild(S.raw('div', { class: 'lts', 'aria-hidden': 'true' }, '<svg viewBox="0 0 1000 80" preserveAspectRatio="none"><path d="M0 8Q500 96 1000 8" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>' + new Array(14).join('<i></i>'))); set.appendChild(h('div', { class: 'scr' }, spot)); S.petals(set, 14); }
    else { set.appendChild(h('div', { class: 'opn' }, spot)); [['basket', 'b1'], ['daisy', 'b2'], ['strawberry', 'b3'], ['bee', 'b4']].forEach(function (d) { set.appendChild(prop(d[0], d[1])); }); S.petals(set, 10); }
  };
})(window);
