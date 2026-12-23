/* Hearth Music: a radio in front of the fireplace, a photo for each station, and firelight that follows the music.
   The playlists and player are shared/summer/music-page.js. */
(function () {
  'use strict';
  var h = Festo.dom.h, S = FestoSummer, MOOD = { fireside: ['fire', 'cd12', 'room', 'cr05', 'book', 'cd04'], vintage: ['record', 'cd11', 'cd10', 'tv', 'cr13', 'ct03'], pop: ['multi', 'joy', 'cd05', 'cd14', 'family', 'gifts'], other: ['cabin', 'path', 'cabin2', 'ct01', 'village', 'aurora'] }, ST = ['fire', 'cabin', 'cd12', 'village'];
  function sleeve(p) { var l = MOOD[p.cat.id] || MOOD.other; return '<img class="slv" src="' + FestoPhoto(l[p.n % l.length], 480, 480) + '" alt="" width="240" height="240" loading="lazy">'; }
  function station(s, k) { return FestoPhotoTag(ST[k % 4], 120, 120) + '<span>' + Festo.dom.esc(s.short) + '</span>'; }
  S.beats({
    data: window.CHRISTMAS_MUSIC, line: 'Hearth radio and seventeen playlists.', rest: 'Hearth radio', title: ['#fff'], label: '#7a1a1e', sleeve: sleeve, station: station,
    radio: function (x) {
      var glow = h('div', { class: 'hr-glow', 'aria-hidden': 'true' }), el = h('section', { class: 'hr', 'aria-label': 'Hearth radio' }, glow, h('div', { class: 'rd' }, h('div', { class: 'bx-lcd', 'aria-live': 'polite' }, x.sub, x.name, x.bars), h('div', { class: 'bx-k' }, x.play, x.skip, h('span', null, 'Pick a picture to change the song.')), x.dial));
      return { el: el, beat: function (n) { glow.style.opacity = (.35 + n * .65).toFixed(2); } };
    }
  });
})();
