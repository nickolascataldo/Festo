/* ==========================================================================
   FESTO SEASON WORLDS · the drawings on the main page (index.html): four scenes for the wheel and four full-screen backdrops.
   FestoWorlds.slice(id) → what sits inside one quarter of the wheel (upright at the top, centre of the wheel = 0,0)
   FestoWorlds.back(id)  → an <svg> backdrop, 1440 x 900, in layers (.lay, --d = how far it drifts with the pointer)
   Same house style as summer-art.js: one ink outline, flat colour. Every object stands on 0,0 and grows upwards.
   ========================================================================== */
(function (global) {
  'use strict';
  var K = global.FestoSummerArt.kit, p = K.p, c = K.c, r = K.r, e = K.e, g = K.g, thin = K.thin, lite = K.lite, shade = K.shade, INK = K.INK, W = '#fff', NO = 'stroke="none"';
  var SUN = '#ffd23f', CORAL = '#ff6f59', RED = '#e8432e', PINK = '#ff8fb1', LEAF = '#3fae5a', BROWN = '#9a5b32', TEAL = '#1fb8b8', NIGHT = '#1b1140';

  function at(s, x, y, k, flip, cls) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + (flip ? -(k || 1) : (k || 1)) + ' ' + (k || 1) + ')">' + (cls ? g(cls, s) : s) + '</g>'; }
  /* overlapping circles that read as one outlined shape */
  function blob(l, fill) { return l.map(function (b) { return c(b[0], b[1], b[2], fill, 'stroke-width="8"'); }).join('') + l.map(function (b) { return c(b[0], b[1], b[2], fill, NO); }).join(''); }
  function flower(x, y, k, col) { var s = '', i; for (i = 0; i < 5; i++) s += '<ellipse cx="0" cy="-7" rx="5" ry="7" fill="' + (col || W) + '" stroke-width="2" transform="rotate(' + i * 72 + ')"/>'; return at(s + c(0, 0, 3.6, SUN, 'stroke-width="1.6"'), x, y, k || 1); }
  function star(x, y, k, col, cls) { return at(p('M0-14L4-4.500L14-4L6.500 3L9 13L0 7.500L-9 13L-6.500 3L-14-4L-4-4.500z', col || SUN), x, y, k, 0, cls); }
  function cloud(x, y, k, col) { return at(g('', blob([[-34, -14, 18], [-10, -26, 24], [20, -20, 22], [42, -11, 13]], col || W) + r(-50, -16, 104, 16, 8, col || W, NO) + p('M-46 0H50', '')), x, y, k, 0, 'drift'); }

  var O = {
    tulip: function (col) { return p('M-2.500 0V-36H2.500V0z', LEAF, 'stroke-width="3"') + p('M0-1C-17-7-20-22-17-30C-6-25 0-14 0-1z', LEAF) + p('M0-1C13-5 17-16 15-23C5-20 0-11 0-1z', '#57c873') + p('M-14-59L-7-50L0-63L7-50L14-59C19-43 13-31 0-31S-19-43-14-59z', col) + p('M4-33C12-36 15-46 13-56L7-50z', INK, NO + ' opacity=".16"'); },
    blossom: function () {
      return p('M-13 0C-6-28-8-46-24-70L-14-76L0-56L16-84L27-79C13-52 8-28 15 0z', BROWN) + shade('M4 0C2-28 8-52 27-79C13-52 8-28 15 0z') + blob([[-40, -92, 27], [-8, -118, 32], [30, -110, 29], [48, -84, 21], [2, -86, 26]], '#ffb3ca') +
        c(-46, -100, 8, '#ffd3e0', NO) + c(24, -122, 9, '#ffd3e0', NO) + flower(-34, -100, 1.1) + flower(2, -124, 1.2) + flower(34, -106, 1) + flower(-4, -94, .9) + flower(50, -84, .85) + flower(-50, -80, .8);
    },
    butterfly: function (a, b) { return g('flap', p('M0 0C-8-22-32-26-32-10C-32 2-14 6 0 0z', a) + p('M0 0C-14 2-24 12-16 20C-8 26 0 12 0 0z', b) + p('M0 0C8-22 32-26 32-10C32 2 14 6 0 0z', a) + p('M0 0C14 2 24 12 16 20C8 26 0 12 0 0z', b)) + p('M0-7V13', '', 'stroke-width="6"') + thin('M0-8Q-3-17-9-19M0-8Q3-17 9-19'); },
    palm: function () {
      var fr = 'M0 0C16-30 60-36 90-2C74-8 66-8 58-6C52-12 44-12 38-6C28-12 14-8 0 0z', s = '';
      [[24, 1], [24, -1], [-14, 1], [-14, -1], [-52, 1], [-52, -1]].forEach(function (a, i) { s += '<g transform="translate(26 -128) scale(' + a[1] + ' 1) rotate(' + a[0] + ')">' + p(fr, i % 2 ? '#2f9a51' : '#4cc06a') + '</g>'; });
      return p('M-9 0C-5-48 2-90 18-130L34-126C18-88 14-48 13 0z', '#d99a5b') + thin('M-7-22Q3-16 14-22M-4-48Q5-42 15-48M1-74Q10-68 20-74M8-100Q16-94 26-100') + g('sway', s) + c(20, -119, 8, BROWN) + c(33, -117, 8, BROWN);
    },
    parasol: function () { return p('M-3 0V-84H3V0z', W, 'stroke-width="3"') + p('M-62-74A62 58 0 0 1 62-74Q47-86 31-74Q16-86 0-74Q-16-86-31-74Q-47-86-62-74z', CORAL) + p('M-31-74Q-28-118 0-132Q28-118 31-74Q16-86 0-74Q-16-86-31-74z', W) + p('M0-74Q-10-108 0-132Q10-108 0-74z', CORAL, 'stroke-width="3"') + c(0, -134, 5, SUN); },
    ball: function () { return c(0, -20, 20, W) + p('M0-40C-12-34-14-8-4 0A20 20 0 0 1-19-27C-15-35-8-40 0-40z', CORAL, 'stroke-width="3"') + p('M0-40C14-32 14-10 4 0A20 20 0 0 0 19-14C20-28 12-38 0-40z', SUN, 'stroke-width="3"'); },
    boat: function () { return p('M-34-14H36L26 4H-24z', RED) + p('M-2-14V-74', '', 'stroke-width="5"') + p('M4-72C26-52 32-38 32-22H4z', W) + p('M-8-64V-22H-30C-26-38-20-50-8-64z', SUN); },
    pumpkin: function (face) {
      return p('M-4-54C-4-66 4-72 14-70L13-62C8-62 6-58 7-52z', '#4a8a3a') + e(-22, -26, 19, 25, '#f0781e') + e(22, -26, 19, 25, '#f0781e') + e(0, -27, 21, 29, '#ff9130') + (face === false ? thin('M-8-52C-14-36-14-18-8-2M8-52C14-36 14-18 8-2', '#c65a10') : g('glow', p('M-19-32L-11-43L-5-32zM19-32L11-43L5-32z', '#ffe681', 'stroke-width="2.6"') + p('M-23-24Q-14-18-8-18V-13H-1V-17Q14-17 23-24Q18-6 9-5V-9H3V-4Q-18-3-23-24z', '#ffe681', 'stroke-width="2.6"')));
    },
    house: function () {
      function win(x, y) { return g('glow', p('M' + (x - 8) + ' ' + y + 'V' + (y - 14) + 'A8 9 0 0 1 ' + (x + 8) + ' ' + (y - 14) + 'V' + y + 'z', '#ffd45e', 'stroke-width="3"')) + thin('M' + x + ' ' + (y - 23) + 'V' + y + 'M' + (x - 8) + ' ' + (y - 11) + 'H' + (x + 8), INK, 2); }
      return r(-22, -82, 84, 82, 2, '#7a5cc4') + p('M-34-78L-8-112H52L74-78z', '#3c2a7e') + r(-58, -116, 40, 116, 2, '#6a4db4') + p('M-68-112L-38-164L-8-112z', '#3c2a7e') + p('M-38-164V-180M-38-180l14 5-14 5', RED, 'stroke-width="3"') + win(-38, -78) + win(-38, -34) + win(4, -44) + win(42, -44) + p('M12 0V-24A11 12 0 0 1 34-24V0z', '#2a1c5e') + c(29, -13, 2, SUN, NO) + p('M22-104l8-14 8 14z', '#ffd45e', 'stroke-width="3"') + shade('M52-82h10V0H52z');
    },
    dead: function () { return '<g fill="none" stroke-linecap="round" stroke="' + NIGHT + '">' + [['M0 0C-6-40 8-72-2-116', 17], ['M0-54C-20-70-40-74-52-98', 9], ['M-34-78C-46-76-58-76-68-84', 6], ['M1-78C22-92 34-102 40-128', 9], ['M26-100C40-100 52-104 62-116', 6], ['M-2-114C-8-128-20-134-22-150', 7], ['M-1-116C6-130 8-138 6-154', 6]].map(function (b) { return '<path d="' + b[0] + '" stroke-width="' + b[1] + '"/>'; }).join('') + '</g>'; },
    grave: function (t) { return p('M-22 0V-36A22 22 0 0 1 22-36V0z', '#a9a4c9') + shade('M10-55A22 22 0 0 1 22-36V0H10z') + thin(t ? 'M-10-36H8M-8-26H6' : 'M0-46V-22M-8-38H8'); },
    bat: function () { return g('flap', p('M0-4C-3-12-7-13-10-6C-20-18-38-16-48-4C-38-6-32 0-30 8C-22 2-12 4-8 12C-4 8 4 8 8 12C12 4 22 2 30 8C32 0 38-6 48-4C38-16 20-18 10-6C7-13 3-12 0-4z', NIGHT, NO)) + c(-3, -2, 1.6, SUN, NO) + c(4, -2, 1.6, SUN, NO); },
    ghost: function () { return p('M-26 0C-22-14-26-26-26-42A26 28 0 0 1 26-42C26-26 22-14 26 0C18 4 14-6 8-4S0 4-6-2S-18 2-26 0z', W) + e(-9, -44, 4, 6, INK, NO) + e(9, -44, 4, 6, INK, NO) + e(0, -30, 5, 6, INK, NO) + e(-17, -34, 4, 3, PINK, NO) + e(17, -34, 4, 3, PINK, NO); },
    pine: function (lit) {
      var s = r(-9, -16, 18, 18, 2, BROWN) + p('M0-156L34-102H20L48-60H30L62-14H-62L-30-60H-48L-20-102H-34z', '#2c9a62') + shade('M0-156L34-102H20L48-60H30L62-14H26C22-50 14-100 0-156z');
      s += p('M0-156L20-124Q12-114 5-122Q-3-110-9-120Q-16-114-20-124zM-34-102Q-24-92-16-100Q-4-90 6-100Q18-92 34-102H20L-20-102zM-48-60Q-36-50-26-58Q-12-46 2-58Q16-48 28-58Q38-50 48-60zM-62-14Q-48-26-34-15Q-18-26-2-15Q16-26 32-15Q48-24 62-14z', W, 'stroke-width="3"');
      if (lit) s += [[-10, -110, RED], [12, -84, SUN], [-20, -76, '#4aa8e8'], [0, -40, PINK], [-34, -34, SUN], [30, -36, RED], [14, -114, '#4aa8e8']].map(function (b, i) { return c(b[0], b[1], 5.500, b[2], 'stroke-width="2.6" class="tw tw' + i % 3 + '"'); }).join('') + star(0, -164, 1.15);
      return s;
    },
    cabin: function () {
      return r(28, -118, 20, 40, 2, '#c4553c') + r(24, -124, 28, 9, 4, W) + r(-58, -62, 116, 62, 3, '#b86a3e') + thin('M-58-46H58M-58-31H58M-58-16H58', '#7d4022', 2.6) + p('M-80-56L0-116L80-56Q66-44 54-54Q40-42 26-54Q12-42-2-54Q-18-42-32-54Q-46-42-58-54Q-70-46-80-56z', W) + p('M-8-88a8 8 0 1 1 16 0a8 8 0 1 1-16 0', '#2c9a62', 'stroke-width="5"') + p('M-6-80l6 4 6-4v7l-6-3-6 3z', RED, 'stroke-width="2"') +
        g('glow', r(-44, -40, 28, 24, 2, '#ffd45e') + r(22, -40, 26, 24, 2, '#ffd45e')) + thin('M-30-40V-16M-44-28H-16M35-40V-16M22-28H48', INK, 2.4) + p('M-8 0V-30A9 9 0 0 1 12-30V0z', RED) + c(7, -14, 2, SUN, NO);
    },
    snowman: function () { return c(0, -22, 24, W) + c(0, -60, 18, W) + p('M-19-50Q0-38 19-50L17-42Q0-32-17-42zM8-42l10 20-9 3-7-20z', RED) + p('M-20-74H20M-13-74V-96H13V-74z', INK) + r(-13, -81, 26, 6, 0, RED, NO) + c(-6, -63, 2.4, INK, NO) + c(6, -63, 2.4, INK, NO) + p('M0-59L18-55L0-53z', '#ff9130', 'stroke-width="2.4"') + c(0, -28, 2.600, INK, NO) + c(0, -16, 2.600, INK, NO) + thin('M-22-30L-42-44M-36-40l-2-11M22-30L42-42M35-38l4-10', BROWN, 4); },
    gift: function (a, b) { return r(-20, -32, 40, 32, 3, a) + r(-24, -40, 48, 12, 3, a) + r(-5, -40, 10, 40, 0, b, 'stroke-width="3"') + p('M0-40C-18-44-22-60-12-60C-4-60 0-50 0-40C0-50 4-60 12-60C22-60 18-44 0-40z', b); }
  };
  function put(n, x, y, k, flip, arg, arg2, cls) { return at(O[n](arg, arg2), x, y, k, flip, cls); }
  function rays(x, y, a, b, n, col) { var s = '', i, t = Math.PI * 2 / n; function q(R, w) { return (Math.cos(w) * R).toFixed(1) + ' ' + (Math.sin(w) * R).toFixed(1); } for (i = 0; i < n; i++) s += 'M' + q(a, i * t - t * .25) + 'L' + q(b, i * t - t * .25) + 'L' + q(b, i * t + t * .25) + 'L' + q(a, i * t + t * .25) + 'z'; return '<g transform="translate(' + x + ' ' + y + ')">' + g('turn', p(s, col, NO)) + '</g>'; }
  function swell(y, col, amp, len, cls) { var d = 'M-200 ' + y, i, n = Math.ceil(1900 / len); for (i = 0; i < n; i++) d += 'q' + len / 4 + ' ' + -amp + ' ' + len / 2 + ' 0t' + len / 2 + ' 0'; return g(cls || '', p(d + 'V1000H-200z', col)); }
  function lay(d, s) { return '<g class="lay" style="--d:' + d + '">' + s + '</g>'; }
  function dots(n, seed, w, h0, col) { var s = '', i, v = seed; function rnd() { v = (v * 16807) % 2147483647; return v / 2147483647; } for (i = 0; i < n; i++) s += c((rnd() * w).toFixed(0), (rnd() * h0).toFixed(0), (1.2 + rnd() * 2.4).toFixed(1), col, NO + ' class="tw tw' + i % 3 + '"'); return s; }

  var SLICE = {
    spring: function () { return r(-320, -320, 640, 330, 0, '#a5defc', NO) + c(92, -238, 27, SUN) + cloud(-8, -240, .62) + e(-90, -40, 220, 130, '#a4e08c') + e(120, -36, 200, 122, '#6fcf7c') + put('blossom', -66, -148, .86) + put('tulip', 28, -122, .72, 0, RED) + put('tulip', 58, -128, .8, 0, SUN) + put('tulip', 90, -134, .72, 0, PINK) + put('tulip', 0, -112, .62, 0, '#b99cf2') + put('butterfly', 52, -206, .62, 0, '#b99cf2', PINK); },
    summer: function () { return r(-320, -320, 640, 330, 0, '#8fe0f5', NO) + rays(-52, -238, 40, 64, 12, '#ffb03a') + c(-52, -238, 32, SUN) + cloud(34, -262, .5) + r(-320, -192, 640, 200, 0, TEAL) + thin('M-120-176q8-7 16 0t16 0M-40-180q8-7 16 0t16 0M-86-160q8-7 16 0t16 0', W, 3.4) + put('boat', -4, -178, .5) + e(70, -40, 230, 116, '#ffe09a') + put('palm', 88, -140, .78) + put('parasol', 14, -112, .62) + put('ball', -40, -118, .72); },
    halloween: function () { return r(-320, -320, 640, 330, 0, '#4a35a0', NO) + c(-54, -226, 58, '#6a52c4', NO) + c(-54, -226, 43, '#ffdf8e') + c(-66, -236, 8, '#f3c566', NO) + c(-42, -216, 5, '#f3c566', NO) + e(-70, -40, 230, 118, '#33237a') + e(120, -34, 200, 130, '#2a1c66') + put('house', 58, -152, .72) + put('dead', -100, -140, .62) + put('grave', -34, -138, .5) + put('pumpkin', 6, -112, .66) + put('pumpkin', 50, -124, .5) + put('ghost', -58, -124, .5, 0, 0, 0, 'bob') + put('bat', -20, -252, .5) + put('bat', 26, -270, .36); },
    christmas: function () { return r(-320, -320, 640, 330, 0, '#1d5a8c', NO) + p('M-220-250C-140-300-60-220 40-262S180-280 240-240V-200C160-250 80-210 0-222S-140-200-220-206z', '#5fd6b4', NO + ' opacity=".5"') + dots(26, 77, 1, 1, W) + '<g transform="translate(-190 -290)">' + dots(22, 41, 380, 110, W) + '</g>' + e(-100, -30, 230, 130, '#dcf1fb') + e(120, -36, 220, 126, W) + put('cabin', 62, -142, .7) + put('pine', -54, -130, .8, 0, 1) + put('snowman', 2, -104, .52) + put('gift', 36, -108, .5, 0, RED, SUN) + put('gift', -26, -102, .42, 0, '#2c9a62', RED); }
  };

  function row(n, x0, dx, y, ks, args) { return args.map(function (a, i) { return put(n, x0 + i * dx, y + (i % 3) * 14, ks + (i % 2) * .18, i % 2, a); }).join(''); }
  var BACK = {
    spring: function () {
      var t = [RED, SUN, PINK, '#b99cf2', CORAL, W];
      return r(-200, -300, 1840, 1400, 0, '#b5e6ff', NO) + lay(4, '<g fill="none" opacity=".75">' + [['#ff9db4', 640], ['#ffd98a', 606], ['#b7eaa0', 572], ['#a7c8ff', 538]].map(function (a) { return '<circle cx="720" cy="820" r="' + a[1] + '" stroke="' + a[0] + '" stroke-width="35"/>'; }).join('') + '</g>') + lay(8, cloud(400, 130, 1.5) + cloud(1230, 160, 1.7) + cloud(820, 110, 1)) +
        lay(14, e(250, 960, 640, 330, '#bdeaa0') + e(1220, 980, 640, 340, '#a4e08c') + put('blossom', 470, 690, .8) + put('blossom', 990, 680, .8, 1)) + lay(24, e(720, 1130, 1100, 370, '#7dd47f') + put('blossom', 90, 830, 2.3) + put('blossom', 1370, 830, 2.3, 1)) +
        lay(38, row('tulip', 180, 72, 850, 1.25, [0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5, 0, 1, 2, 3].map(function (i) { return t[i]; })) + e(720, 1010, 1100, 120, '#4fbd68') + row('tulip', 20, 108, 912, 1.7, [2, 0, 1, 3, 5, 4, 2, 1, 0, 3, 5, 1, 2, 4].map(function (i) { return t[i]; })) + put('butterfly', 430, 300, 1, 0, '#b99cf2', PINK, 'bob') + put('butterfly', 1010, 600, .9, 0, SUN, CORAL, 'bob'));
    },
    summer: function () {
      return r(-200, -300, 1840, 1400, 0, '#8fe0f5', NO) + lay(4, rays(720, 440, 330, 1400, 18, '#b5ecf8')) + lay(8, cloud(410, 130, 1.5) + cloud(1220, 170, 1.9)) + lay(12, swell(610, '#37cfcf', 16, 120, 'sea1') + put('boat', 420, 628, 1.1, 0, 0, 0, 'bob') + put('boat', 1050, 622, .8, 1, 0, 0, 'bob')) + lay(18, swell(668, '#1fb8b8', 20, 160, 'sea2')) + lay(24, swell(728, '#17a0a8', 18, 140, 'sea1') + swell(782, W, 16, 190, 'sea2')) +
        lay(34, swell(800, '#ffe09a', 16, 190, 'sea2') + put('palm', 70, 880, 3.1) + put('palm', 1375, 880, 3.1, 1) + put('parasol', 330, 890, 1.35) + put('ball', 455, 884, 1.2) + put('ball', 1130, 892, .9) + at(p('M-60 0L-46-22H58L46 0z', SUN) + thin('M-30-1L-17-21M0-1L12-21M28-1L40-21', CORAL, 7), 980, 890, 1.3));
    },
    halloween: function () {
      return r(-200, -300, 1840, 1400, 0, '#3b2a8a', NO) + lay(3, dots(50, 9, 1440, 460, '#cfc3ff')) + lay(5, c(720, 430, 520, '#4a36a4', NO) + c(720, 430, 430, '#6048c0', NO)) + lay(9, cloud(420, 130, 1.4, '#6a55c4') + cloud(1260, 200, 1.8, '#6a55c4')) +
        lay(14, e(260, 980, 640, 340, '#33237a') + e(1200, 980, 660, 350, '#33237a') + put('house', 1080, 660, 1.1) + put('dead', 430, 690, 1)) + lay(24, e(720, 1130, 1100, 370, '#261961') + put('dead', 70, 850, 3.4) + put('dead', 1390, 850, 3.4, 1) + put('grave', 330, 820, 1.2) + put('grave', 430, 806, 1, 0, 1) + put('grave', 1080, 812, 1.2, 0, 1)) +
        lay(36, e(720, 1020, 1100, 130, '#1b1140') + put('ghost', 455, 860, 1.2, 0, 0, 0, 'bob') + put('ghost', 980, 860, 1, 1, 0, 0, 'bob') + put('pumpkin', 210, 896, 1.8) + put('pumpkin', 310, 902, 1.2, 1) + put('pumpkin', 700, 908, 1.3) + put('pumpkin', 1130, 902, 1.4) + put('pumpkin', 1240, 896, 1.9, 1) + put('bat', 330, 150, 1.3) + put('bat', 1010, 110, 1.1) + put('bat', 1150, 470, .8));
    },
    christmas: function () {
      return r(-200, -300, 1840, 1400, 0, '#164a78', NO) + lay(3, dots(70, 21, 1440, 520, W)) + lay(6, g('aur', p('M-200 260C100 60 300 360 620 190S1200 90 1640 260V430C1300 260 1000 400 700 330S200 480-200 420z', '#58d3b0', NO + ' opacity=".34"') + p('M-200 160C200 20 420 240 760 100S1300 40 1640 150V250C1300 160 1000 260 720 220S160 320-200 260z', '#9be8ff', NO + ' opacity=".24"'))) +
        lay(12, e(240, 980, 640, 350, '#a9d7ee') + e(1220, 980, 660, 340, '#bfe3f4') + put('pine', 350, 700, .9) + put('pine', 440, 680, .7) + put('pine', 1000, 690, .8) + put('pine', 1090, 710, 1)) + lay(22, e(720, 1130, 1100, 370, '#dcf1fb') + put('pine', 90, 850, 3) + put('pine', 1375, 850, 3, 1) + put('cabin', 330, 822, 1.3) + put('cabin', 1130, 815, 1.2)) +
        lay(34, e(720, 1010, 1100, 120, W) + put('snowman', 440, 892, 1.4) + put('pine', 720, 905, .8, 0, 1) + put('gift', 200, 896, 1.6, 0, RED, SUN) + put('gift', 275, 902, 1.1, 0, '#4aa8e8', W) + put('gift', 985, 896, 1.2, 0, '#2c9a62', RED) + put('gift', 1230, 896, 1.6, 0, SUN, RED));
    }
  };
  var G = ' fill="none" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
  global.FestoWorlds = {
    draw: put, cloud: cloud, dots: dots,   /* draw('pine', x, y, scale, flip, lit) */
    slice: function (id) { return '<g' + G + '>' + SLICE[id]() + '</g>'; },
    back: function (id) { return '<svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true"' + G + '>' + BACK[id]() + '</svg>'; }
  };
})(window);
