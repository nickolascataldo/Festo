/* Spectral Map: real haunts, scream parks, costume shops and graveyards on a night street map. The page itself is shared/summer/map-page.js. */
(function () {
  'use strict';
  var h = Festo.dom.h, S = FestoSummer;
  S.map({
    data: window.HALLOWEEN_MAP, name: 'Map of spooky places', route: ['#7dffa0', '#06260f'], page: { bare: true }, auto: true, slider: true, counts: true, cap: 12,
    look: { paranormal: ['paranormal', '#7dffa0'], haunted: ['haunted', '#ff9a3c'], spirit: ['spirit', '#c07bff'], historic: ['historic', '#ffd76a'], graveyard: ['graveyard', '#8fd0ff'] },
    names: { paranormal: 'ghost tour', haunted: 'haunted house', spirit: 'costume shop', historic: 'historic house', graveyard: 'cemetery' },
    google: { paranormal: 'ghost tour', haunted: 'haunted house attraction', spirit: 'spirit halloween', historic: 'historic house museum', graveyard: 'historic cemetery' }
  });
  var side = document.querySelector('.mp-side'), stage = document.querySelector('.mp-stage'); side.insertBefore(h('h1', { class: 'hw-map-h' }, 'Locate spooky spots'), side.firstChild);
  var veil = h('div', { class: 'mp-veil', 'aria-hidden': 'true' }); S.fog(veil); S.bats(veil, 2); stage.appendChild(veil);
})();
