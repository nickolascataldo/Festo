/* ==========================================================================
   FESTO ART · the four small season marks (the season switcher) and the picture banner on the inside pages.
   The big pictures are files in shared/img/world/. Home screens bring them to life with world.js.
   ========================================================================== */
(function (global) {
  'use strict';
  function times(k, fn) { var s = ''; for (var i = 0; i < k; i++) s += fn(i); return s; }
  function n(v) { return Math.round(v * 10) / 10; }
  /* ---------- season marks, centred on 0,0, about 24 units wide ---------- */
  var MARK = {
    spring: times(5, function (i) { return '<circle cx="0" cy="-6.6" r="5" fill="#ff8fb0" transform="rotate(' + i * 72 + ')"/>'; }) + '<circle r="4" fill="#ffd451"/>',
    summer: times(8, function (i) { return '<path d="M-2.6-7.6L0-13L2.6-7.6z" fill="#ff8a3c" transform="rotate(' + i * 45 + ')"/>'; }) + '<circle r="7" fill="#ffcf33"/>',
    halloween: '<path d="M0-3l2-4 2 4c4-5 9-5 13-2-4 0-5 3-5 6-3-2-5-1-6 2l-6 5-6-5c-1-3-3-4-6-2 0-3-1-6-5-6 4-3 9-3 13 2l2-4z" fill="#8b5cf0"/>',
    christmas: '<g fill="none" stroke="#4d9fe0" stroke-width="2.4" stroke-linecap="round">' + times(3, function (i) { return '<path d="M0-12V12M-4-9L0-5L4-9M-4 9L0 5L4 9" transform="rotate(' + i * 60 + ')"/>'; }) + '</g>'
  };

  global.FestoArt = {
    mark: function (s) { return '<svg viewBox="-16 -16 32 32" aria-hidden="true">' + MARK[s] + '</svg>'; }
  };
  /* Festo.shell.mount puts Festo.scenes[season]() behind the title bar of every inside page: the part of the season's
     picture that belongs to that page (the fire for the cinema, the presents for the shop). */
  var F = global.Festo;
  if (F && F.scenes) Object.keys(MARK).forEach(function (s) { F.scenes[s] = function () {
    var here = decodeURI(location.pathname), m = F.seasons.get(s).modules.filter(function (x) { return decodeURI(new URL(F.url(s, x.id), location.href).pathname) === here; })[0];
    return '<img class="banner" src="' + F.rootUrl + 'shared/img/world/' + s + '-' + (m ? m.id : 'map') + '-wide.avif" alt="">'; }; });
})(window);
