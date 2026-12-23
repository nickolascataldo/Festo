/* ==========================================================================
   FESTO CHRISTMAS SCENERY · moving parts the Christmas pages share.
   FestoHearth.fire()      → { el, level(0..1), flare() }  a log fire; level() makes it burn harder, tapping it makes it flare
   FestoHearth.snow(host)  → soft snow falling behind whatever is in host
   FestoHearth.string(n)   → a string of coloured bulbs, as wide as its box
   ========================================================================== */
(function (global) {
  'use strict';
  var F = global.Festo, S = global.FestoSummer, A = global.FestoSummerArt, INK = '#0f3546', H = global.FestoHearth = {}, calm = F.motion.reduced();

  /* one flame standing on 0,0 */
  var FL = 'M0 0C-34 0-44-26-34-50C-28-64-14-70-18-96C-2-90 4-74 6-64C12-68 14-76 14-84C32-66 42-46 38-26C34-8 20 0 0 0z';
  function flame(x, k, col, n) { return '<g class="fl" data-n="' + n + '" transform="translate(' + x + ' 0) scale(' + k + ')"><path d="' + FL + '" fill="' + col + '"/></g>'; }
  H.fire = function () {
    var b = S.raw('button', { class: 'fire', type: 'button', 'aria-label': 'Stoke the fire', onclick: flare }, '<svg viewBox="-150 -150 300 178" aria-hidden="true" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><g class="sparks" stroke="none"></g>' +
      flame(-52, .92, '#f0523d', 0) + flame(52, .98, '#f0523d', 1) + flame(0, 1.34, '#ff8a3c', 2) + '<g stroke="none">' + flame(-38, .6, '#ffb03a', 3) + flame(40, .62, '#ffb03a', 4) + flame(2, .84, '#ffd23f', 5) + flame(2, .46, '#fff6c9', 6) + '</g>' +
      '<g><path d="M-104-6L96 18" stroke-width="30"/><path d="M-104-6L96 18" stroke="#9a5b32" stroke-width="22"/><path d="M104-6L-96 18" stroke-width="30"/><path d="M104-6L-96 18" stroke="#b8763f" stroke-width="22"/><circle cx="104" cy="-6" r="11" fill="#f0c677"/><circle cx="-104" cy="-6" r="11" fill="#e2a866"/><path d="M-60 6l30-4M20-2l40-5" stroke="#7d4022" stroke-width="3"/></g></svg>');
    var fl = [].slice.call(b.querySelectorAll('.fl')).map(function (g) { return g.firstChild; }), box = b.querySelector('.sparks'), lv = 0, want = 0, boost = 0, bits = [];
    function flare() { boost = 1; for (var i = 0; i < 16; i++) spark(1.6); if (F.audio && !F.audio.muted) for (i = 0; i < 7; i++) setTimeout(function () { F.audio.blip(90 + Math.random() * 260, 18, 'square', .025); }, Math.random() * 420); }
    function spark(k) { if (calm || bits.length > 40) return; var c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('r', (1.5 + Math.random() * 2.6).toFixed(1)); c.setAttribute('fill', Math.random() < .5 ? '#ffd23f' : '#ff8a3c'); box.appendChild(c); bits.push({ e: c, x: (Math.random() - .5) * 110, y: -30, vx: (Math.random() - .5) * 26, vy: -(46 + Math.random() * 60) * (k || 1), t: 0 }); }
    if (!calm) F.motion.loop(function (dt, ms) {
      var t = ms / 1000; dt = Math.min(dt, .05); lv += (want - lv) * Math.min(1, dt * 14); boost = Math.max(0, boost - dt * 1.1);
      fl.forEach(function (p, i) { var a = Math.sin(t * (5 + i * .9) + i * 2.1) * .07 + Math.sin(t * (11 + i) + i) * .04, y = .86 + a + lv * .42 + boost * .34, x = 1 - a * .6 + boost * .06; p.setAttribute('transform', 'skewX(' + (Math.sin(t * (2.6 + i * .3) + i) * 5).toFixed(2) + ') scale(' + x.toFixed(3) + ' ' + y.toFixed(3) + ')'); });
      if (Math.random() < dt * (3 + lv * 14)) spark();
      for (var i = bits.length - 1; i >= 0; i--) { var s = bits[i]; s.t += dt; s.x += (s.vx + Math.sin(t * 5 + i) * 14) * dt; s.y += s.vy * dt; s.e.setAttribute('transform', 'translate(' + s.x.toFixed(1) + ' ' + s.y.toFixed(1) + ')'); s.e.setAttribute('opacity', Math.max(0, 1 - s.t / 1.7).toFixed(2)); if (s.t > 1.7) { s.e.remove(); bits.splice(i, 1); } }
    }).start();
    return { el: b, level: function (n) { want = Math.min(1, n); }, flare: flare };
  };

  H.snow = function (host, n) {
    var cv = document.createElement('canvas'), c = cv.getContext('2d'), W, Hh, d = Math.min(2, global.devicePixelRatio || 1), l = [], i; cv.className = 'fall'; cv.setAttribute('aria-hidden', 'true'); host.insertBefore(cv, host.firstChild);
    for (i = 0; i < (n || 70); i++) l.push({ x: Math.random(), y: Math.random(), r: 1.4 + Math.random() * 3, v: 22 + Math.random() * 42, w: Math.random() * 6 });
    function size() { W = host.clientWidth; Hh = host.clientHeight; cv.width = W * d; cv.height = Hh * d; paint(0, 0); }
    function paint(dt, t) { c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, Hh); c.fillStyle = '#fff'; l.forEach(function (f) { f.y += f.v * dt / Hh; if (f.y > 1.02) { f.y = -.02; f.x = Math.random(); } c.globalAlpha = .55 + f.r / 10; c.beginPath(); c.arc(f.x * W + Math.sin(t + f.w) * 14, f.y * Hh, f.r, 0, 7); c.fill(); }); }
    size(); if (global.ResizeObserver) new ResizeObserver(size).observe(host); if (!calm) F.motion.loop(function (dt, ms) { paint(Math.min(dt, .05), ms / 1000); }).start();
    return cv;
  };

  var COL = ['#ff5b47', '#ffd23f', '#4aa8e8', '#7fdcae', '#ff8fb1'];
  H.string = function (n, cls) {
    var w = n * 60, s = '', d = 'M0 6', i; for (i = 0; i < n / 2; i++) d += 'q60 44 120 0';
    for (i = 0; i < n; i++) { var u = (i % 2 ? .75 : .25), y = 6 + 2 * u * (1 - u) * 44; s += '<g class="tw tw' + i % 3 + '">' + A.bulb(i * 60 + 30, y + 14, COL[i % 5], .95, u < .5 ? 8 : -8) + '</g>'; }
    return S.raw('span', { class: 'lights ' + (cls || ''), 'aria-hidden': 'true' }, '<svg viewBox="0 0 ' + w + ' 56" height="56" width="' + w + '" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="' + d + '" fill="none"/>' + s + '</svg>');
  };
})(window);
