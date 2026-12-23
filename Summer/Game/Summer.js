/* Summer Arcade: one cabinet, two games. ?game=surf opens Surf Hop. */
(function () {
  'use strict';
  var F = Festo, h = F.dom.h, S = FestoSummer, P = S.page({ module: 'game', line: 'Two quick games. Beat your best.', art: ['game'] });
  var G = [{ id: 'cone', cfg: SUMMER_ARCADE, pic: 'game', line: 'Drop scoops and build the tallest cone on the beach.', how: ['Tap or press Space to drop the scoop.', 'Line it up dead center for a Perfect.', 'Perfects in a row are worth more each time.'] }, { id: 'surf', cfg: SUMMER_SURF, pic: 'ring', line: 'Ride the wave, hop the buoys, grab the starfish.', how: ['Tap or press Space to jump.', 'Tap again in the air for a second hop.', 'Starfish are worth 5 points each.'] }];
  var now = G.filter(function (g) { return g.id === new URLSearchParams(location.search).get('game'); })[0] || G[0];
  function best(g) { return +F.store.get(g.cfg.storageKey + '_best', 0) || 0; }
  var screen = h('div', { class: 'cab-s' }), side = h('div', { class: 'cab-side' }, h('section', { class: 'note' }, h('h2', null, 'How to play'), h('ol', { class: 'how' }, now.how.map(function (t) { return h('li', null, t); })), h('p', { class: 'keys' }, 'P pauses.')),
    h('nav', { class: 'cab-g', 'aria-label': 'Games' }, G.map(function (g) { var b = best(g); return h('a', { href: '?game=' + g.id, 'aria-current': g === now ? 'true' : null }, S.pic(g.pic), h('span', null, h('b', null, g.cfg.title), h('small', null, g.line), h('strong', null, b ? 'Your best: ' + b.toLocaleString('en-US') : 'Not played yet'))); })));
  P.main.classList.add('wrap'); P.main.appendChild(h('div', { class: 'cab-w' }, h('section', { class: 'cab', 'aria-label': now.cfg.title }, h('p', { class: 'cab-t', 'aria-hidden': 'true' }, now.cfg.title), screen, h('div', { class: 'cab-d', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'))), side));
  F.guard('the arcade', function () { var a = FestoArcade.mount(screen, now.cfg); window.FestoArcade.last = a; });
  screen.addEventListener('click', function (e) { if (e.target.closest('.fxa-card button')) screen.parentNode.scrollIntoView({ behavior: F.motion.reduced() ? 'auto' : 'smooth', block: 'start' }); });
})();
