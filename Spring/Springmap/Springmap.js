/* Garden Trails: gardens, blooms, trailheads, birding and picnic spots on a folded paper map. The page itself is shared/summer/map-page.js. */
(function () {
  'use strict';
  var h = Festo.dom.h, S = FestoSummer;
  S.map({
    data: window.SPRING_MAP, name: 'Map of spring places', route: ['#d92f63', '#ffffff'], page: { bare: true }, auto: true, slider: true, counts: true, cap: 12,
    look: { gardens: ['gardens', '#d92f63'], blooms: ['blooms', '#7452d6'], trails: ['trails', '#1b7a50'], birds: ['birds', '#1c78ad'], picnic: ['picnic', '#c4570c'] },
    names: { gardens: 'garden', blooms: 'bloom', trails: 'trailhead', birds: 'birding spot', picnic: 'picnic spot' },
    google: { gardens: 'botanical garden', blooms: 'wildflowers', trails: 'hiking trail', birds: 'bird sanctuary', picnic: 'picnic area' }
  });
  var side = document.querySelector('.mp-side'); side.insertBefore(h('h1', { class: 'sp-map-h' }, 'Garden Trails'), side.firstChild);
})();
