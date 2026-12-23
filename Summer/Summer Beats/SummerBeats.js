/* Summer Beats: a boombox for Festo's beach radio. The page itself is shared/summer/music-page.js. */
(function () {
  'use strict';
  var h = Festo.dom.h, S = FestoSummer;
  /* a sunset sleeve for each playlist: same horizon, different sky, sun and foreground */
  var SKY = [['#ff947c', '#ffd23f', '#0b8a98'], ['#b99cf2', '#ff8fb1', '#2b5fa8'], ['#ffd23f', '#ff6f59', '#17a7ad'], ['#2cc3cb', '#fff1b8', '#0f6f86'], ['#ff8fb1', '#ffd23f', '#6a4bb0'], ['#7cc4f5', '#ff947c', '#0f7f8f'], ['#0f4a6b', '#ffb03a', '#0a2f47']];
  function sleeve(p) {
    var s = SKY[p.n * 3 % SKY.length], x = [100, 66, 134, 100, 78][p.n % 5], y = 84 + p.n % 3 * 9, d = p.cat.id, i, ray = '';
    if (p.n % 2) for (i = 0; i < 12; i++) ray += '<path d="M' + x + ' ' + y + 'L' + (x + Math.cos(i * Math.PI / 6 - .13) * 260).toFixed(0) + ' ' + (y + Math.sin(i * Math.PI / 6 - .13) * 260).toFixed(0) + 'L' + (x + Math.cos(i * Math.PI / 6 + .13) * 260).toFixed(0) + ' ' + (y + Math.sin(i * Math.PI / 6 + .13) * 260).toFixed(0) + 'z" fill="#fff" opacity=".28"/>';
    var front = d === 'road' ? '<path d="M0 128H200V200H0z" fill="' + s[2] + '"/><path d="M88 128H112L176 200H24z" fill="#0f3546"/><path d="M100 136v10M100 156v14M100 182v18" stroke="#ffd23f" stroke-width="5"/>' : '<path d="M0 130q12.500-9 25 0t25 0 25 0 25 0 25 0 25 0 25 0 25 0V200H0z" fill="' + s[2] + '"/><path d="M' + (x - 30) + ' 148H' + (x + 30) + 'M' + (x - 20) + ' 162H' + (x + 20) + 'M' + (x - 11) + ' 176H' + (x + 11) + '" stroke="' + s[1] + '" stroke-width="6"/>';
    var bit = d === 'party' ? '<g transform="translate(140 150) rotate(12)"><path d="M0 40V-22" stroke="#0f3546" stroke-width="6"/><path d="M-44-14Q-36-58 0-58T44-14Q30-24 15-14 0-24-15-14-30-24-44-14z" fill="#fff" stroke="#0f3546" stroke-width="4"/><path d="M-15-14Q-12-46 0-58 12-46 15-14 0-24-15-14z" fill="#ff6f59" stroke="#0f3546" stroke-width="4"/></g>' : d === 'chill' ? '<path d="M-6 200V150C40 96 104 100 118 132 98 126 88 138 96 150 112 172 160 160 206 176V206H-6z" fill="#fff" stroke="#0f3546" stroke-width="4"/><path d="M-6 206V166C30 122 74 116 92 126 70 134 66 156 84 170 108 188 160 178 206 190V206z" fill="#2cc3cb" stroke="#0f3546" stroke-width="4"/>' : d === 'hits' ? '<g transform="translate(34 200) rotate(-6)" stroke="#0f3546" stroke-width="4" stroke-linejoin="round"><path d="M-7 0Q-10-60 6-106L14-104Q2-58 7 0z" fill="#b8763f"/><path d="M10-106Q44-136 66-102 38-114 10-104zM10-106Q-22-138-44-100-20-114 10-104zM10-106Q32-154 66-146 34-134 12-104zM10-106Q-8-154-40-144-12-134 8-104z" fill="#2f9e63"/></g>' : '';
    return '<svg class="slv" viewBox="0 0 200 200" aria-hidden="true"><rect width="200" height="200" fill="' + s[0] + '"/>' + ray + '<circle cx="' + x + '" cy="' + y + '" r="' + (38 + p.n % 4 * 5) + '" fill="' + s[1] + '" stroke="#0f3546" stroke-width="4"/>' + front + bit + '</svg>';
  }

  function cone(c) { return S.raw('span', { class: 'bx-cone ' + c, 'aria-hidden': 'true' }, '<svg viewBox="-60 -60 120 120"><g stroke="#0f3546" stroke-width="5"><circle r="55" fill="#0f3546"/><circle r="46" fill="#5a7480"/><circle class="cn" r="34" fill="#ffd23f"/><circle class="cn" r="14" fill="#ff6f59"/></g></svg>'); }
  FestoSummer.beats({
    data: window.SUMMER_MUSIC, line: 'Beach radio and fourteen playlists.', rest: 'Beach radio', title: ['#ff8fb1', '#ffb03a', '#ffd23f', '#8be08f', '#8fd6ff', '#c3aaf5', '#ff947c'], sleeve: sleeve,
    radio: function (x) { return { el: h('section', { class: 'bx', 'aria-label': 'Beach radio' }, h('span', { class: 'bx-handle', 'aria-hidden': 'true' }), cone('l'), h('div', { class: 'bx-m' }, h('div', { class: 'bx-lcd', 'aria-live': 'polite' }, x.sub, x.name, x.bars), x.dial, h('div', { class: 'bx-k' }, x.play, x.skip, h('span', null, 'Plays on while you browse Summer.'))), cone('r')) }; }
  });
})();
