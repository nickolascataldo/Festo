/* Chimney Drop: Santa flies, you drop the presents. Lead your throw, because gifts fall behind the sleigh. Three misses and the night is over. */
window.CHRISTMAS_CHIMNEY = {
  title: 'Chimney Drop', storageKey: 'festo_christmas_chimney', w: 360, h: 640, howto: 'Tap to drop a gift down each chimney.',
  create: function (env) {
    'use strict';
    var W = env.W, H = env.H, INK = '#0f3546', G = 780, SX = 118, houses, gifts, fx, speed, gone, left, pts, run, over, clock = 0, pop, gapTo, COL = ['#ff7a6b', '#4cc38a', '#ffb95a', '#a98be8', '#5fb8ec'], stars = [], i;
    for (i = 0; i < 34; i++) stars.push([(i * 97 + 23) % W, (i * 53 + 11) % 330, 1 + i % 3 * .7]);
    function reset() { houses = []; gifts = []; fx = []; pop = []; speed = 104; gone = 0; left = 3; pts = 0; run = 0; over = 0; gapTo = 0; add(W + 40); add(W + 270); }
    function add(x) { var w = 116 + Math.random() * 46, top = 418 + Math.random() * 78, side = Math.random() < .5 ? -1 : 1; houses.push({ x: x, w: w, y: top, c: x + w / 2 + side * w * .2, col: COL[Math.floor(Math.random() * COL.length)], ok: 0, no: 0 }); gapTo = w + 66 + Math.random() * 92 + speed * .22; }
    function sy() { return 116 + Math.sin(clock * 1.5) * 13; }
    function chim(o) { return o.y - 88; }
    function tap() { if (over || gifts.length > 2) return; gifts.push({ x: SX - 6, y: sy() + 26, v: 20, r: 0, c: COL[Math.floor(Math.random() * COL.length)] }); env.audio.blip(480, 70, 'triangle', .05); }
    function puff(x, y, col, n) { for (var k = 0; k < n; k++) fx.push({ x: x, y: y, vx: (Math.random() - .5) * 190, vy: -40 - Math.random() * 190, t: 0, c: col[k % col.length], r: 2 + Math.random() * 4 }); }
    function miss(x, y) { left--; run = 0; env.audio.blip(170, 160, 'sawtooth', .035); pop.push({ x: Math.max(40, x), y: y, t: 0, s: 'Missed' }); if (left <= 0) over = .001; }
    function hit(o, g) { var good = Math.abs(g.x - o.c) < 7; run++; var n = 1 + (good ? 1 : 0) + (run >= 5 ? 1 : 0); pts += n; env.setScore(pts); o.ok = .001; puff(o.c, chim(o), ['#ffd23f', '#ff7a6b', '#fff', '#7fdcae'], 18); pop.push({ x: o.c, y: chim(o) - 18, t: 0, s: good ? 'Bullseye +' + n : '+' + n }); env.audio.chord(good ? [659, 784, 988] : [523, 659], 110); }
    function update(dt) {
      clock += dt; var k, o, g; for (k = fx.length - 1; k >= 0; k--) { o = fx[k]; o.t += dt; o.x += (o.vx - speed) * dt; o.y += o.vy * dt; o.vy += 480 * dt; if (o.t > .9) fx.splice(k, 1); } for (k = pop.length - 1; k >= 0; k--) { pop[k].t += dt; pop[k].x -= speed * dt * .6; if (pop[k].t > .9) pop.splice(k, 1); }
      if (over) { over += dt; if (over > 1.1) env.over(); return; }
      speed = Math.min(340, 104 + gone * .0125); gone += speed * dt; houses.forEach(function (h) { h.x -= speed * dt; h.c -= speed * dt; if (h.ok) h.ok += dt; });
      gapTo -= 0; var last = houses[houses.length - 1]; if (last.x + gapTo < W + 40) add(W + 46);
      for (k = 0; k < houses.length; k++) { o = houses[k]; if (!o.ok && !o.no && o.c < -6) { o.no = 1; miss(20, chim(o) - 10); } } if (houses[0].x + houses[0].w < -60) houses.shift();
      for (k = gifts.length - 1; k >= 0; k--) {
        g = gifts[k]; var py = g.y; g.v += G * dt; g.y += g.v * dt; g.x -= speed * dt * .18; g.r += dt * 3; var done = 0;
        for (var j = 0; j < houses.length && !done; j++) { o = houses[j]; var ct = chim(o); if (!o.ok && Math.abs(g.x - o.c) < 21 && py <= ct + 6 && g.y >= ct) { hit(o, g); done = 1; } else if (g.x > o.x - 14 && g.x < o.x + o.w + 14) { var m = o.x + o.w / 2, roof = o.y - 62 + Math.abs(g.x - m) / (o.w / 2 + 14) * 62; if (g.y > roof) { puff(g.x, roof, ['#fff'], 9); miss(g.x, roof - 14); done = 1; } } }
        if (!done && g.y > 590) { puff(g.x, 590, ['#fff'], 9); miss(g.x, 570); done = 1; } if (done) gifts.splice(k, 1);
      }
    }
    function ink(c, w) { c.lineWidth = w || 3.5; c.strokeStyle = INK; c.lineJoin = c.lineCap = 'round'; }
    function shape(c, d, f, w) { var q = new Path2D(d); if (f) { c.fillStyle = f; c.fill(q); } if (w !== 0) { ink(c, w); c.stroke(q); } }
    function box(c, x, y, a, b, f) { c.beginPath(); c.rect(x, y, a, b); c.fillStyle = f; c.fill(); ink(c); c.stroke(); }
    function pine(c, x, y, k) { c.save(); c.translate(x, y); c.scale(k, k); shape(c, 'M-7 0V-14H7V0z', '#8a4f2c'); shape(c, 'M0-120L28-76H16L40-44H24L50-12H-50L-24-44H-40L-16-76H-28z', '#2c9a62'); shape(c, 'M0-120L16-94Q8-86 0-92-8-86-16-94z', '#fff', 3); c.restore(); }
    function gift(c, x, y, r, col) { c.save(); c.translate(x, y); c.rotate(r); box(c, -12, -11, 24, 22, col); c.fillStyle = '#fff'; c.fillRect(-3, -11, 6, 22); ink(c, 3); c.strokeRect(-12, -11, 24, 22); shape(c, 'M0-11C-6-22-18-20-12-12zM0-11C6-22 18-20 12-12z', '#fff', 3); c.restore(); }
    function sleigh(c, y, t) {
      c.save(); c.translate(SX, y); c.rotate(Math.sin(t * 1.5 + .8) * .05); ink(c, 3); c.beginPath(); c.moveTo(26, 2); c.quadraticCurveTo(70, 12, 112, -2); c.stroke();
      [0, 1].forEach(function (n) { c.save(); c.translate(82 + n * 52, -4 + Math.sin(t * 9 + n * 2) * 3); var l = Math.sin(t * 9 + n * 2) * 9; ink(c, 8); c.beginPath(); c.moveTo(-11, 8); c.lineTo(-17 - l, 25); c.moveTo(11, 8); c.lineTo(17 + l, 24); c.stroke(); ink(c, 3); c.strokeStyle = '#a8683a'; c.lineWidth = 3; c.stroke(); shape(c, 'M-18 0C-18-12 8-12 14-10L20-26C24-32 38-26 38-18C38-12 28-14 27-12C26 6 14 12 0 11S-18 8-18 0z', '#c98247'); shape(c, 'M22-27C18-36 22-42 18-48M20-38l-8-4M26-28C26-36 32-38 32-46M29-38l8-2', '', 3); c.fillStyle = INK; c.beginPath(); c.arc(28, -21, 1.8, 0, 7); c.fill(); c.beginPath(); c.arc(38, -18, 3.6, 0, 7); c.fillStyle = n ? '#ff5b47' : INK; c.fill(); if (n) { ink(c, 2); c.stroke(); } c.restore(); });
      shape(c, 'M-34-4C-52-22-46-44-26-42C-10-40-8-20-12-4z', '#8a4f2c'); shape(c, 'M-12 0V-22C-12-34 16-34 16-20V2z', '#e8432e'); shape(c, 'M-11-34a13 13 0 1 1 26 0a13 13 0 1 1-26 0', '#f4cf9c'); shape(c, 'M-10-32C-6-26 14-26 16-32C20-14 10-8 3-8S-14-16-10-32z', '#fff', 3); shape(c, 'M-12-42C-12-60 10-64 18-52C8-56 4-50 18-42z', '#e8432e', 3); shape(c, 'M-14-44H18V-37H-14z', '#fff', 3); c.fillStyle = INK; c.beginPath(); c.arc(8, -33, 1.8, 0, 7); c.fill();
      shape(c, 'M-44-16C-54-20-52-32-42-30C-34-28-34-8-20-8H22C32-8 34-22 44-20C40 4 30 18 14 18H-24C-38 18-44 2-44-16z', '#e8432e'); shape(c, 'M-34 4H30', '', 3); shape(c, 'M-22 18v8M12 18v8M-42 28H26Q42 28 40 14', '', 4); c.restore();
    }
    function draw(c, t, state) {
      if (state !== 'play') clock += .016; var g = c.createLinearGradient(0, 0, 0, H), d = gone || 0, k; g.addColorStop(0, '#123f73'); g.addColorStop(.75, '#2f7db8'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; stars.forEach(function (s, n) { c.globalAlpha = .5 + Math.sin(clock * 2 + n) * .4; c.beginPath(); c.arc(s[0], s[1], s[2], 0, 7); c.fill(); }); c.globalAlpha = 1;
      ink(c); c.beginPath(); c.arc(286, 214, 38, 0, 7); c.fillStyle = '#fff1b8'; c.fill(); c.stroke(); [[274, 204, 7], [298, 222, 9], [292, 196, 4]].forEach(function (m) { c.beginPath(); c.arc(m[0], m[1], m[2], 0, 7); c.fillStyle = '#f2d98a'; c.fill(); });
      c.beginPath(); c.moveTo(-10, H); for (k = -10; k <= W + 10; k += 10) c.lineTo(k, 430 - Math.sin((k + d * .12) * .013) * 32 - Math.sin((k + d * .12) * .031) * 10); c.lineTo(W + 10, H); c.closePath(); c.fillStyle = '#5f9fd0'; c.fill(); ink(c); c.stroke();
      for (k = 0; k < 4; k++) { var px = ((k * 170 - d * .34) % 680 + 680) % 680 - 80; pine(c, px, 494, .8 + k % 2 * .22); }
      c.beginPath(); c.moveTo(-10, H); for (k = -10; k <= W + 10; k += 10) c.lineTo(k, 500 - Math.sin((k + d * .34) * .017) * 14); c.lineTo(W + 10, H); c.closePath(); c.fillStyle = '#bfe1f7'; c.fill(); ink(c); c.stroke();
      (houses || []).forEach(function (o) {
        var x = o.x, y = o.y, w = o.w, m = x + w / 2, ct = chim(o), lit = !o.no; box(c, o.c - 19, ct + 6, 38, y - ct - 30, '#c4553c'); c.fillStyle = '#0f3546'; box(c, o.c - 25, ct, 50, 14, '#fff');
        if (!o.ok && !o.no) { var a = Math.sin(clock * 6) * 4; c.save(); c.translate(o.c, ct - 26 + a); shape(c, 'M-9-9H9L0 5z', '#ffd23f', 3); c.restore(); } if (o.ok && o.ok < 9) { c.fillStyle = '#fff'; for (k = 0; k < 3; k++) { var s = (clock * .5 + k / 3) % 1; c.globalAlpha = (1 - s) * .8; c.beginPath(); c.arc(o.c + Math.sin(s * 6 + k) * 5, ct - s * 44, 5 + s * 9, 0, 7); c.fill(); } c.globalAlpha = 1; }
        box(c, x, y, w, 600 - y, o.col); c.beginPath(); c.moveTo(x - 14, y + 3); c.lineTo(m, y - 62); c.lineTo(x + w + 14, y + 3); c.quadraticCurveTo(x + w * .86, y + 15, x + w * .7, y + 5); c.quadraticCurveTo(m, y + 18, x + w * .3, y + 5); c.quadraticCurveTo(x + w * .14, y + 15, x - 14, y + 3); c.closePath(); c.fillStyle = '#fff'; c.fill(); ink(c); c.stroke();
        [[.16, 28], [.62, 28]].forEach(function (q) { box(c, x + w * q[0], y + q[1], w * .23, 30, o.ok ? '#ffd23f' : lit ? '#fff1b8' : '#3f6478'); ink(c, 2.4); c.beginPath(); c.moveTo(x + w * (q[0] + .115), y + q[1]); c.lineTo(x + w * (q[0] + .115), y + q[1] + 30); c.stroke(); }); box(c, m - 14, y + 78, 28, 600 - y - 78, '#a9261d'); c.beginPath(); c.arc(m + 7, y + 108, 2.500, 0, 7); c.fillStyle = '#ffd23f'; c.fill();
      });
      c.beginPath(); c.moveTo(-10, H + 5); for (k = -10; k <= W + 10; k += 10) c.lineTo(k, 590 - Math.sin((k + d) * .024) * 7); c.lineTo(W + 10, H + 5); c.closePath(); c.fillStyle = '#fff'; c.fill(); ink(c); c.stroke();
      (gifts || []).forEach(function (q) { gift(c, q.x, q.y, q.r, q.c); }); sleigh(c, sy() + (over ? over * over * 60 : 0), clock); (fx || []).forEach(function (p) { c.globalAlpha = 1 - p.t / .9; c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill(); }); c.globalAlpha = 1;
      c.font = '800 24px "Bricolage Grotesque", Figtree, sans-serif'; c.textAlign = 'center'; (pop || []).forEach(function (p) { c.globalAlpha = 1 - p.t / .9; c.lineWidth = 7; c.strokeStyle = INK; c.lineJoin = 'round'; c.strokeText(p.s, p.x, p.y - p.t * 34); c.fillStyle = p.s === 'Missed' ? '#fff' : '#ffd23f'; c.fillText(p.s, p.x, p.y - p.t * 34); }); c.globalAlpha = 1;
      for (k = 0; k < 3; k++) { c.globalAlpha = k < left ? 1 : .28; gift(c, 28 + k * 34, 34, 0, '#e8432e'); } c.globalAlpha = 1; c.fillStyle = '#fff'; for (k = 0; k < 26; k++) { c.beginPath(); c.arc(((k * 71 - d * .6 - clock * 12) % (W + 20) + W + 20) % (W + 20) - 10, (k * 47 + clock * (34 + k % 4 * 9)) % H, 1.6 + k % 3 * .8, 0, 7); c.fill(); }
    }
    return { reset: reset, update: update, draw: draw, tap: tap, _debug: function () { return { houses: houses, gifts: gifts, left: left, speed: speed, pts: pts, sx: SX }; } };
  }
};
