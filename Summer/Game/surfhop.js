/* Surf Hop: tap to jump, tap again in the air for a second hop. Clear the buoys and rocks, grab the starfish. */
window.SUMMER_SURF = {
  title: 'Surf Hop', storageKey: 'festo_summer_surfhop', w: 360, h: 640, howto: 'Tap to jump. Tap again in the air to go higher.',
  create: function (env) {
    'use strict';
    var W = env.W, H = env.H, INK = '#0f3546', SEA = 452, X = 92, y, vy, jumps, speed, dist, stars, things, gap, fx, dead, deadT, lean, pts;
    function wave(x, t) { return Math.sin(x * .021 + t * 2.1) * 8 + Math.sin(x * .009 + t * 1.3) * 7; }
    var clock = 0;
    function reset() { y = SEA; vy = 0; jumps = 0; speed = 190; dist = 0; stars = 0; things = []; gap = 330; fx = []; dead = false; deadT = 0; lean = 0; pts = 0; }
    function score() { var n = Math.floor(dist / 60) + stars * 5; if (n !== pts) { pts = n; env.setScore(n); } }
    function splash(x, yy, n, c) { for (var i = 0; i < n; i++) fx.push({ x: x, y: yy, vx: (Math.random() - .5) * 220, vy: -60 - Math.random() * 190, t: 0, c: c || '#fff', r: 2 + Math.random() * 4 }); }
    function tap() { if (dead || jumps > 1) return; vy = jumps ? -500 : -590; jumps++; env.audio.blip(jumps > 1 ? 560 : 420, 80, 'triangle', .05); splash(X, y + 14, jumps > 1 ? 4 : 9); }
    function spawn() {
      var k = Math.random(), hard = Math.min(1, dist / 9000), kind = k < .45 ? 'buoy' : k < .8 ? 'rock' : 'fin'; things.push({ k: kind, x: W + 50, r: kind === 'rock' ? 25 : 19 }); if (Math.random() < hard * .4) things.push({ k: 'buoy', x: W + 50 + 58, r: 19 });
      if (Math.random() < .7) { var n = 3, top = 118 + Math.random() * 60; for (var i = 0; i < n; i++) things.push({ k: 'star', x: W + 14 + i * 42, up: top - Math.abs(i - 1) * 16, r: 16 }); }
      gap = 280 + Math.random() * 210 + speed * .32;
    }
    function update(dt) {
      clock += dt; var i; for (i = fx.length - 1; i >= 0; i--) { var p = fx[i]; p.t += dt; p.x += (p.vx - speed * .5) * dt; p.y += p.vy * dt; p.vy += 620 * dt; if (p.t > .8) fx.splice(i, 1); }
      if (dead) { deadT += dt; vy += 1500 * dt; y += vy * dt; lean += dt * 7; if (deadT > .9) env.over(); return; }
      speed = Math.min(430, 190 + dist * .021); dist += speed * dt; vy += 1560 * dt; y += vy * dt; var floor = SEA + wave(X, clock) - 20; if (y >= floor) { if (jumps && vy > 0) splash(X, floor + 16, 10); y = floor; vy = 0; jumps = 0; } lean += ((jumps ? Math.max(-.5, Math.min(.55, vy / 1100)) : Math.cos(X * .021 + clock * 2.1) * .12) - lean) * Math.min(1, dt * 11);
      gap -= speed * dt; if (gap <= 0) spawn();
      for (i = things.length - 1; i >= 0; i--) { var o = things[i]; o.x -= speed * dt; var oy = o.k === 'star' ? SEA - o.up : SEA + wave(o.x, clock) - 8, dx = o.x - X, dy = oy - (y - 12); if (dx * dx + dy * dy < (o.r + 15) * (o.r + 15)) { if (o.k === 'star') { stars++; things.splice(i, 1); splash(o.x, oy, 7, '#ffd23f'); env.audio.blip(760, 70, 'triangle', .05); continue; } dead = true; vy = -420; env.audio.blip(150, 180, 'sawtooth', .04); splash(X, y, 16); } if (o.x < -60) things.splice(i, 1); }
      score();
    }
    function ink(c, w) { c.lineWidth = w || 3.5; c.strokeStyle = INK; c.lineJoin = c.lineCap = 'round'; }
    function sea(c, t, off, col, amp) { c.beginPath(); c.moveTo(-5, H + 5); for (var x = -5; x <= W + 5; x += 9) c.lineTo(x, SEA + off + wave(x + off * 6, t) * amp); c.lineTo(W + 5, H + 5); c.closePath(); c.fillStyle = col; c.fill(); }
    function star(c, x, yy, r, rot) { c.beginPath(); for (var i = 0; i < 10; i++) { var a = rot + i * Math.PI / 5, q = i % 2 ? r * .5 : r; c.lineTo(x + Math.sin(a) * q, yy - Math.cos(a) * q); } c.closePath(); }
    function draw(c, t, state) {
      if (state !== 'play') clock += .016; var k = clock, i, d = dist || 0; c.fillStyle = '#8fd6ff'; c.fillRect(0, 0, W, H); c.fillStyle = '#c6ecff'; c.fillRect(0, 230, W, 240); ink(c);
      c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(272, 128, 46, 0, 7); c.fill(); c.stroke();
      for (i = 0; i < 3; i++) { var cx = ((i * 190 - d * .06 * (1 + i * .3)) % 560 + 560) % 560 - 110, cy = 92 + i * 78; c.beginPath(); c.moveTo(cx, cy); c.bezierCurveTo(cx - 20, cy, cx - 20, cy - 26, cx + 2, cy - 26); c.bezierCurveTo(cx + 6, cy - 50, cx + 40, cy - 52, cx + 47, cy - 31); c.bezierCurveTo(cx + 66, cy - 42, cx + 84, cy - 28, cx + 78, cy - 15); c.bezierCurveTo(cx + 94, cy - 14, cx + 93, cy, cx + 80, cy); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.stroke(); }
      for (i = 0; i < 3; i++) { var hx = ((i * 260 - d * .13) % 780 + 780) % 780 - 210; c.beginPath(); c.moveTo(hx, SEA + 20); c.quadraticCurveTo(hx + 40, SEA - 92, hx + 92, SEA - 66); c.quadraticCurveTo(hx + 150, SEA - 118, hx + 210, SEA + 20); c.closePath(); c.fillStyle = i % 2 ? '#57bf6c' : '#8fd47e'; c.fill(); c.stroke(); }
      sea(c, k, -14, '#7fe0e4', .7);
      things.forEach(function (o) { var oy = o.k === 'star' ? SEA - o.up : SEA + wave(o.x, k) - 8; ink(c); c.save(); c.translate(o.x, oy);
        if (o.k === 'star') { star(c, 0, Math.sin(k * 5 + o.x * .02) * 3, 17, Math.sin(k * 3) * .2); c.fillStyle = '#ffd23f'; c.fill(); c.stroke(); }
        else if (o.k === 'buoy') { c.rotate(Math.sin(k * 3 + o.x * .01) * .12); c.beginPath(); c.moveTo(-9, -26); c.lineTo(9, -26); c.lineTo(17, 12); c.lineTo(-17, 12); c.closePath(); c.fillStyle = '#ff6f59'; c.fill(); c.stroke(); c.beginPath(); c.moveTo(-13, -10); c.lineTo(13, -10); c.lineTo(15, 1); c.lineTo(-15, 1); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.stroke(); c.beginPath(); c.arc(0, -33, 6, 0, 7); c.fillStyle = '#ffd23f'; c.fill(); c.stroke(); }
        else if (o.k === 'rock') { c.beginPath(); c.moveTo(-30, 18); c.lineTo(-22, -10); c.lineTo(-6, -24); c.lineTo(12, -18); c.lineTo(26, -2); c.lineTo(31, 18); c.closePath(); c.fillStyle = '#7e95a0'; c.fill(); c.stroke(); c.beginPath(); c.moveTo(-14, -6); c.lineTo(-4, -14); c.lineWidth = 3; c.strokeStyle = '#c4d3da'; c.stroke(); }
        else { c.beginPath(); c.moveTo(-22, 16); c.quadraticCurveTo(-10, -26, 18, -30); c.quadraticCurveTo(8, -8, 20, 16); c.closePath(); c.fillStyle = '#5a7480'; c.fill(); c.stroke(); }
        c.restore(); });
      c.save(); c.translate(X, y); c.rotate(lean); ink(c); c.beginPath(); c.ellipse(0, 10, 44, 7.5, 0, 0, 7); c.fillStyle = '#ff6f59'; c.fill(); c.stroke(); c.beginPath(); c.moveTo(-26, 10); c.lineTo(28, 10); c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke();
      ink(c, 11); c.beginPath(); c.moveTo(-14, 2); c.lineTo(-7, -14); c.lineTo(3, -15); c.lineTo(14, 2); c.stroke(); c.lineWidth = 5; c.strokeStyle = '#d99058'; c.stroke(); ink(c, 23); c.beginPath(); c.moveTo(-2, -18); c.lineTo(4, -36); c.stroke(); c.lineWidth = 16; c.strokeStyle = '#ffd23f'; c.stroke();
      ink(c, 10); c.beginPath(); c.moveTo(-18, -40); c.lineTo(3, -33); c.lineTo(24, -41); c.stroke(); c.lineWidth = 4.5; c.strokeStyle = '#d99058'; c.stroke(); ink(c); c.beginPath(); c.arc(8, -56, 12.500, 0, 7); c.fillStyle = '#d99058'; c.fill(); c.stroke(); c.beginPath(); c.arc(8, -58, 12.500, Math.PI * .92, Math.PI * 1.98); c.quadraticCurveTo(8, -56, -5, -52); c.closePath(); c.fillStyle = '#7a4a22'; c.fill(); c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(14, -54, 1.8, 0, 7); c.fill(); c.restore();
      sea(c, k, 12, '#2cc3cb', 1); ink(c); c.beginPath(); for (i = -5; i <= W + 5; i += 9) c.lineTo(i, SEA + 12 + wave(i + 72, k)); c.stroke(); sea(c, k * 1.2, 70, '#17a7ad', 1.1); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 4;
      for (i = 0; i < 6; i++) { var lx = ((i * 97 - d * (1 + i % 3 * .1)) % 460 + 460) % 460 - 50, ly = SEA + 44 + i % 3 * 46; c.beginPath(); c.moveTo(lx, ly); c.quadraticCurveTo(lx + 10, ly - 8, lx + 20, ly); c.quadraticCurveTo(lx + 30, ly + 8, lx + 40, ly); c.stroke(); }
      fx.forEach(function (p) { c.globalAlpha = 1 - p.t / .8; c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill(); }); c.globalAlpha = 1;
    }
    return { reset: reset, update: update, draw: draw, tap: tap, _debug: function () { return { y: y, things: things, dist: dist, dead: dead, jumps: jumps }; } };
  }
};
