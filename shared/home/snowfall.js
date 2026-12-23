/* ==========================================================================
   FESTO SNOWFALL · the Christmas home scene, drawn live.
     snow     falls, settles on the tiles and can be brushed off with a pointer or finger
     lights   a string of bulbs across the top; each tap lights one and plays the next note of Jingle Bells
     village  hills, trees, cabin and snowman from season-worlds.js
   Pauses off screen and in hidden tabs. Reduced motion: settled snow only, nothing falls.
   ========================================================================== */
(function (global) {
  'use strict';
  var W = global.FestoWorlds, INK = '#0f3546', NO = 'stroke="none"', C = global.FestoHub.christmas;
  var COL = ['#ff5a45', '#ffd23f', '#58d29a', '#5cc0ff', '#ff9ec0'], TUNE = [64, 64, 64, 64, 64, 64, 64, 67, 60, 62, 64, 65, 65, 65, 65, 65, 64, 64, 64, 64, 62, 62, 64, 62, 67];
  function village() {
    var d = W.draw;
    return '<svg class="village" viewBox="0 0 1600 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" fill="none">' +
      '<path d="M-10 128C160 112 330 140 480 200S820 110 1010 180S1380 90 1610 190V430H-10z" fill="#8fc6ea" ' + NO + '/>' + [[540, 206, .5], [620, 196, .56], [900, 170, .5], [1130, 176, .58], [1300, 150, .52], [1500, 164, .6]].map(function (t) { return d('pine', t[0], t[1], t[2]); }).join('') +
      '<path d="M-10 300C200 210 420 250 640 288S1130 220 1610 280V430H-10z" fill="#cfeafb" ' + NO + '/>' + d('cabin', 1360, 296, 1.05) + d('cabin', 250, 290, .8) + d('pine', 1520, 320, 1.05, 0, 1) + d('pine', 1210, 300, .8) + d('pine', 90, 326, 1.05, 0, 1) + d('pine', 420, 300, .72) + d('pine', 760, 304, .7) + d('pine', 980, 296, .62) +
      '<path d="M-10 366C240 300 560 334 860 352S1360 316 1610 350V430H-10z" fill="#fff" ' + NO + '/></svg>';
  }
  function aurora() { return '<svg class="aurora" viewBox="0 0 1600 420" preserveAspectRatio="none" aria-hidden="true"><path d="M-20 170C240 60 420 190 700 110S1200 40 1620 130V250C1300 150 1060 250 760 210S260 250-20 300z" fill="#46d6ae" opacity=".34"/><path d="M-20 90C300 10 560 120 860 50S1330 20 1620 60V120C1300 80 1080 140 840 110S300 130-20 180z" fill="#8a7bea" opacity=".34"/></svg>'; }

  C.scene = function (x) {
    var h = x.h, S = x.S, calm = x.calm, cv = h('canvas', { class: 'flakes', 'aria-hidden': 'true' }), back = h('div', { class: 'night', 'aria-hidden': 'true' }), string = h('div', { class: 'string', 'aria-hidden': 'true' }); back.innerHTML = aurora() + village();
    var sec = h('section', { class: 'beach snowy', 'aria-label': 'Christmas' }, back, string, h('div', { class: 'wrap board' }, x.say, h('div', { class: 'side' }, x.cal, x.player, h('div', { class: 'camp', 'aria-hidden': 'true' }, S.pic('tree', 'fir'), S.pic('gift', 'box1'), S.pic('snowman', 'man'))), x.tiles), cv); x.main.appendChild(sec);

    /* ---------- the lights ---------- */
    var ac, beat = 0, told = 0;
    function ding() {
      var A = global.AudioContext || global.webkitAudioContext; if (!A) return; ac = ac || new A(); ac.resume(); var t = ac.currentTime, f = 440 * Math.pow(2, (TUNE[beat % TUNE.length] + 12 - 69) / 12); beat++;
      [[1, .2, 1.3], [2.76, .06, .6], [5.4, .03, .3]].forEach(function (o) { var a = ac.createOscillator(), g = ac.createGain(); a.frequency.value = f * o[0]; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o[1], t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + o[2]); a.connect(g).connect(ac.destination); a.start(t); a.stop(t + o[2] + .05); });
    }
    function hang() {
      var w = sec.clientWidth, n = Math.max(6, Math.round(w / 78)), span = w / Math.max(2, Math.round(w / 420)), sag = 30, path = 'M0 4', i;
      for (i = 0; i < w - 1; i += span) path += 'Q' + (i + span / 2) + ' ' + (4 + sag * 2) + ' ' + (i + span) + ' 4';
      string.innerHTML = '<svg width="' + w + '" height="90"><path d="' + path + '" fill="none" stroke="' + INK + '" stroke-width="5"/></svg>';
      for (i = 0; i < n; i++) { (function (i) {
        var px = (i + .5) * w / n, u = (px % span) / span, y = 4 + 4 * sag * u * (1 - u), b = h('button', { type: 'button', tabindex: '-1', class: 'bulb', style: 'left:' + (px - 22).toFixed(1) + 'px;top:' + (y - 6).toFixed(1) + 'px;--c:' + COL[i % 5] + ';--w:' + (i % 3) * .9 + 's;rotate:' + ((u - .5) * -22).toFixed(1) + 'deg' });
        b.innerHTML = '<svg viewBox="-22 -18 44 50"><g stroke="' + INK + '" stroke-width="3" stroke-linejoin="round" transform="translate(0 6)">' + global.FestoSummerArt.bulb(0, 0, COL[i % 5], 1.1) + '</g></svg>';
        b.addEventListener('click', function () { ding(); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); if (!told) { told = 1; S.toast('Keep tapping the lights to play a carol.'); } }); string.appendChild(b);
      })(i); }
    }

    /* ---------- the snow ---------- */
    var ctx = cv.getContext('2d'), K = 1, w = 0, ht = 0, STEP = 7, caps = [], fl = [], puff = [], seen = true, raf = 0, last = 0, more = 1, mx = -999, my = -999;
    var hosts = [x.player].concat([].slice.call(x.tiles.children)); C.fall = function (k) { more = k; flakes(); };
    function flakes() { var n = calm ? 0 : Math.round(Math.min(150, w * ht / 9500) * more); while (fl.length < n) fl.push({ x: Math.random() * w, y: Math.random() * ht, r: 1.6 + Math.random() * 3.1, v: 26 + Math.random() * 40, p: Math.random() * 6 }); fl.length = Math.min(fl.length, n); }
    function size() {
      var nw = sec.clientWidth; K = Math.min(2, global.devicePixelRatio || 1); ht = sec.clientHeight; if (nw !== w) { w = nw; hang(); } cv.width = Math.round(w * K); cv.height = Math.round(ht * K); flakes();
      caps = hosts.map(function (el, k) { var n = Math.max(4, Math.floor((el.offsetWidth - 22) / STEP)), old = caps[k]; return { el: el, h: old && old.h.length === n ? old.h : Array.from({ length: n }, function (_, i) { return full(i, n, k) * .8; }), seed: k }; }); draw(0);
    }
    function full(i, n, k) { var e = Math.min(1, Math.min(i, n - 1 - i) / 3.2); return Math.sin(e * 1.57) * (11 + 3.5 * Math.sin(i * .55 + k * 2) + 2 * Math.sin(i * 1.3 + k)); }
    function cap(c, r) {
      var n = c.h.length, x0 = r.x + 11 + (r.w - 22 - (n - 1) * STEP) / 2, y = r.y + 3, i = 0;
      while (i < n) {
        while (i < n && c.h[i] < 1.2) i++; var a = i; while (i < n && c.h[i] >= 1.2) i++; if (i - a < 2) continue;
        ctx.beginPath(); ctx.moveTo(x0 + a * STEP - 4, y + 1); for (var j = a; j < i; j++) { var X = x0 + j * STEP, N = j + 1 < i ? (c.h[j] + c.h[j + 1]) / 2 : c.h[j]; ctx.quadraticCurveTo(X, y - c.h[j], X + STEP / 2, y - N); }
        ctx.lineTo(x0 + (i - 1) * STEP + 4, y + 1); for (j = i - 1; j >= a; j--) ctx.lineTo(x0 + j * STEP, y + 1 + c.h[j] * (.3 + .32 * Math.sin(j * .8 + c.seed * 1.7))); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.fill(); ctx.stroke();
      }
    }
    function draw(dt) {
      var b = sec.getBoundingClientRect(), t = last / 1000, i, R = caps.map(function (c) { var q = c.el.getBoundingClientRect(); return { x: q.left - b.left, y: q.top - b.top, w: q.width, b: q.bottom - b.top }; });
      var solid = R.concat([x.cal, x.say.lastChild].map(function (el) { var q = el.getBoundingClientRect(); return { x: q.left - b.left, y: q.top - b.top, w: q.width, b: q.bottom - b.top }; }));   /* flakes pass behind cards, never over their words */
      ctx.setTransform(K, 0, 0, K, 0, 0); ctx.clearRect(0, 0, w, ht);
      caps.forEach(function (c, k) { cap(c, R[k]); }); ctx.fillStyle = '#fff';
      for (i = 0; i < fl.length; i++) {
        var f = fl[i], dx = f.x - mx, dy = f.y - my, near = dx * dx + dy * dy; f.y += f.v * dt; f.x += (Math.sin(t * .7 + f.p) * 16 + 6) * dt; if (near < 5000) { f.x += dx * dt * 3; f.y += dy * dt * 2; }
        for (var k = 0; k < R.length; k++) { var q = R[k], c = caps[k], n = c.h.length, j = Math.floor((f.x - q.x - 11) / STEP); if (j >= 0 && j < n && f.y > q.y - c.h[j] && f.y < q.y + 8) { for (var z = -2; z <= 2; z++) if (c.h[j + z] !== undefined) c.h[j + z] = Math.min(full(j + z, n, k), c.h[j + z] + (3 - Math.abs(z)) * .5); f.y = -8; f.x = Math.random() * w; break; } }
        if (f.y > ht + 6) { f.y = -8; f.x = Math.random() * w; } if (f.x > w + 6) f.x = -6;
        if (solid.some(function (q) { return f.x > q.x - 3 && f.x < q.x + q.w + 3 && f.y > q.y - 2 && f.y < q.b + 7; })) continue;
        ctx.globalAlpha = .92; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.3); ctx.fill();
      }
      for (i = puff.length - 1; i >= 0; i--) { var u = puff[i]; u.l -= dt * 1.5; if (u.l <= 0) { puff.splice(i, 1); continue; } u.vy += 420 * dt; u.x += u.vx * dt; u.y += u.vy * dt; ctx.globalAlpha = Math.min(1, u.l * 1.6); ctx.beginPath(); ctx.arc(u.x, u.y, u.r, 0, 6.3); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    function brush(e) {
      var b = sec.getBoundingClientRect(), ox = mx; mx = e.clientX - b.left; my = e.clientY - b.top; var push = ox < -900 ? 0 : Math.max(-9, Math.min(9, mx - ox)), hit = 0;
      caps.forEach(function (c) { var q = c.el.getBoundingClientRect(), x0 = q.left - b.left + 11, y0 = q.top - b.top; if (my < y0 - 24 || my > y0 + 15) return; c.h.forEach(function (v, i) { var X = x0 + i * STEP; if (v > 1 && Math.abs(X - mx) < 20) { c.h[i] = 0; hit = 1; if (!calm && puff.length < 160) for (var k = 0; k < 2; k++) puff.push({ x: X, y: y0 - v * .5, vx: push * 14 + (Math.random() - .5) * 110, vy: -50 - Math.random() * 120, r: 1.6 + Math.random() * 3, l: 1 }); } }); }); if (hit && calm) draw(0);
    }
    sec.addEventListener('pointermove', brush); sec.addEventListener('pointerdown', brush); sec.addEventListener('pointerleave', function () { mx = my = -999; });
    function loop(t) { raf = 0; if (!seen || document.hidden || calm) return; if (t - last > 15) { var dt = Math.min(.05, (t - last) / 1000); last = t; draw(dt); } raf = requestAnimationFrame(loop); } function go() { if (!raf && !calm) raf = requestAnimationFrame(loop); }
    new ResizeObserver(size).observe(sec); new IntersectionObserver(function (q) { seen = q[0].isIntersecting; go(); }).observe(sec); document.addEventListener('visibilitychange', go); go();
  };
})(window);
