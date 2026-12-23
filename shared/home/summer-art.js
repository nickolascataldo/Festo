/* ==========================================================================
   FESTO SUMMER ART · every picture on the Summer screens, drawn as outlined vector art so it is sharp at any size.
   FestoSummerArt.pic(name) returns an <svg> string. Classes inside a drawing are hooks for the hover motion in hub.css.
   House style: one ink outline (4 units on a 200 x 170 board), flat colour, one shade shape and one highlight per object.
   ========================================================================== */
(function (global) {
  'use strict';
  var INK = '#0f3546', TEAL = '#1fb8b8', AQUA = '#7fe0e6', SUN = '#ffd23f', GOLD = '#f5a623', CORAL = '#ff6f59', RED = '#e8432e', PINK = '#ff8fb1', CREAM = '#fff6df', WHITE = '#ffffff', LEAF = '#3fae5a', TAN = '#e2b06a', BROWN = '#9a5b32', SKY = '#4aa8e8', PLUM = '#8f5fd6';
  function f(n) { return +n.toFixed(1); }
  function pol(cx, cy, r, deg) { var a = deg * Math.PI / 180; return [f(cx + Math.cos(a) * r), f(cy + Math.sin(a) * r)]; }
  function p(d, fill, extra) { return '<path d="' + d + '" fill="' + (fill || 'none') + '"' + (extra ? ' ' + extra : '') + '/>'; }
  function c(x, y, r, fill, extra) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + (fill || 'none') + '"' + (extra ? ' ' + extra : '') + '/>'; }
  function r(x, y, w, h, rx, fill, extra) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + rx + '" fill="' + fill + '"' + (extra ? ' ' + extra : '') + '/>'; }
  function e(x, y, a, b, fill, extra) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + a + '" ry="' + b + '" fill="' + fill + '"' + (extra ? ' ' + extra : '') + '/>'; }
  function g(cls, s, t) { return '<g' + (cls ? ' class="' + cls + '"' : '') + (t ? ' transform="' + t + '"' : '') + '>' + s + '</g>'; }
  function shade(d) { return p(d, INK, 'stroke="none" opacity=".16"'); }
  function lite(d) { return p(d, WHITE, 'stroke="none" opacity=".6"'); }
  function thin(d, col, w) { return p(d, '', 'stroke-width="' + (w || 2.6) + '"' + (col ? ' stroke="' + col + '"' : '')); }
  function sector(cx, cy, rad, a, b, fill) { var s = pol(cx, cy, rad, a), t = pol(cx, cy, rad, b); return p('M' + cx + ' ' + cy + 'L' + s + 'A' + rad + ' ' + rad + ' 0 0 1 ' + t + 'z', fill); }
  function rays(cx, cy, r1, r2, n, w) { var s = ''; for (var i = 0; i < n; i++) { var a = i * 360 / n - 90; s += 'M' + pol(cx, cy, r1, a - w) + 'L' + pol(cx, cy, r2, a) + 'L' + pol(cx, cy, r1, a + w) + 'z'; } return p(s, GOLD); }
  function shades(x, y, k) { return g('shades', p('M-34-8H34', '', 'stroke-width="5"') + p('M-34-9H-4C-3 8-10 15-19 15S-35 7-34-9z', INK) + p('M34-9H4C3 8 10 15 19 15S35 7 34-9z', INK) + p('M-28-4h9l-7 11z M10-4h9l-7 11z', AQUA, 'stroke="none" opacity=".75"'), 'translate(' + x + ' ' + y + ') scale(' + (k || 1) + ')'); }
  function hat(x, y, k) { return g('hat', e(0, 8, 52, 14, TAN) + shade('M-51 8C-40 24 40 24 51 8C34 16-34 16-51 8z') + p('M-28 6C-28-26-18-34 0-34S28-26 28 6C14 12-14 12-28 6z', SUN) + p('M-29-2C-12 5 12 5 29-2L28 7C12 13-12 13-28 7z', CORAL) + lite('M-19-10C-18-22-13-27-7-28L-10-9z') + thin('M-44 10C-34 16-24 17-16 18M44 10C36 15 28 17 20 18', BROWN, 2), 'translate(' + x + ' ' + y + ') scale(' + (k || 1) + ')'); }
  function bottle(x, y, k) { return g('', r(-17, -34, 34, 72, 9, SUN) + r(-11, -50, 22, 16, 4, WHITE) + p('M-17-4H17V22H-17z', CORAL) + c(0, 9, 7, SUN, 'stroke-width="2.6"') + lite('M-12-28h6v20h-6z') + shade('M9-34q8 0 8 9V29q0 9-9 9z'), 'translate(' + x + ' ' + y + ') scale(' + (k || 1) + ')'); }
  function note(x, y, col, cls) { return g(cls, p('M-3 14V-16L17-21V8', '', 'stroke-width="5"') + e(-9, 15, 8, 6, col) + e(11, 9, 8, 6, col), 'translate(' + x + ' ' + y + ')'); }
  function umbrellaTop(x, y, rad, cols) { var s = '', n = 8; for (var i = 0; i < n; i++) { var a = pol(x, y, rad, i * 45), b = pol(x, y, rad, i * 45 + 45), m = pol(x, y, rad * .9, i * 45 + 22.5); s += p('M' + x + ' ' + y + 'L' + a + 'Q' + m + ' ' + b + 'z', cols[i % cols.length]); } return s + c(x, y, 6, WHITE); }

  var PICS = {
    map: function () {
      return p('M24 52L74 34L126 52L176 34V134L126 152L74 134L24 152z', CREAM) +
        p('M24 88C40 78 56 104 74 92L74 134L24 152z', TEAL) + p('M74 92C92 80 104 118 126 112V152L74 134z', AQUA) + p('M126 112C146 106 154 126 176 116V134L126 152z', TEAL) +
        p('M144 66l16-6v18l-16 6z', LEAF, 'stroke-width="2.6"') + p('M36 66l20-7v11l-20 7z', SUN, 'stroke-width="2.6"') +
        thin('M34 120q6-5 11 0t11 0M138 132q6-5 11 0t11 0', WHITE, 3) + shade('M74 34L126 52V152L74 134z') + p('M74 34V134M126 52V152', '') +
        p('M46 104C58 74 84 118 104 100', '', 'stroke="' + RED + '" stroke-width="5" stroke-dasharray="3 10" class="route"') + c(46, 104, 5, RED) +
        e(105, 101, 13, 5, INK, 'stroke="none" opacity=".25"') + g('pin', p('M105 100C82 72 73 58 73 43a32 32 0 0 1 64 0C137 58 128 72 105 100z', CORAL) + shade('M112 12c16 4 25 16 25 31c0 15-9 29-32 57c12-24 26-54 7-88z') + c(105, 43, 13, WHITE) + lite('M83 40c0-10 6-17 14-19l1 7c-6 2-9 6-9 13z'));
    },
    movies: function () {
      var pop = [[60, 62, 15], [142, 62, 15], [78, 46, 17], [124, 46, 17], [101, 36, 19], [90, 62, 17], [114, 62, 17]].map(function (b, i) { return g('pop pop' + i % 3, c(b[0], b[1], b[2], i % 2 ? '#fff1b8' : CREAM) + thin('M' + (b[0] - 6) + ' ' + (b[1] - 2) + 'q5-7 11-1', GOLD, 3)); }).join('');
      return g('clap', r(118, 78, 66, 50, 6, INK) + p('M118 78L122 62L186 74L184 90z', WHITE) + p('M132 64l12 2-6 18-12-2zM156 69l12 2-6 17-12-2z', INK, 'stroke="none"') + thin('M130 106h40M130 116h26', AQUA, 3), 'rotate(9 150 95)') + pop +
        p('M48 68H154L140 156H62z', WHITE) + p('M48 68H69L78 156H62zM90 68H111V156H94zM133 68H154L140 156H124z', RED, 'stroke-width="2.6"') + shade('M126 68H154L140 156H118z') + p('M48 68H154L140 156H62z') +
        g('', c(101, 110, 21, SUN) + p('M101 97l4 9 10 1-8 7 3 10-9-6-9 6 3-10-8-7 10-1z', WHITE, 'stroke-width="2.6"')) + lite('M56 76h7l6 52h-7z');
    },
    books: function () {
      function bk(x, y, w, col, page) { return p('M' + (x + 9) + ' ' + y + 'H' + (x + w) + 'V' + (y + 7) + 'H' + (x + 12) + 'V' + (y + 21) + 'H' + (x + w) + 'V' + (y + 28) + 'H' + (x + 9) + 'A9 14 0 0 1 ' + (x + 9) + ' ' + y + 'z', col) + p('M' + (x + 12) + ' ' + (y + 7) + 'H' + (x + w - 5) + 'V' + (y + 21) + 'H' + (x + 12) + 'z', page || CREAM, 'stroke-width="3"') + thin('M' + (x + 20) + ' ' + (y + 12) + 'H' + (x + w - 11) + 'M' + (x + 20) + ' ' + (y + 17) + 'H' + (x + w - 11), TAN, 1.8); }
      return e(100, 153, 78, 8, INK, 'stroke="none" opacity=".18"') + bk(22, 122, 152, CORAL) + p('M142 143v18l7-6 7 6v-18z', SUN, 'stroke-width="3"') + bk(34, 94, 136, TEAL) + bk(26, 66, 142, PLUM) +
        g('cover', p('M46 60C66 44 86 46 100 58C114 46 134 44 156 58L152 12C132 2 114 4 100 16C86 4 66 2 48 14z', WHITE) + p('M100 16V58') + shade('M100 16C108 9 118 6 128 6L130 48C118 47 108 50 100 58z') + thin('M58 24C70 18 82 19 91 26M59 35C71 29 82 30 91 37M110 26C119 19 131 18 142 22M110 37C119 30 131 29 143 33', INK, 2.4) + p('M118 9v28l7-6 7 6V7z', RED, 'stroke-width="3"'));
    },
    wheel: function () {
      var cols = [CORAL, SUN, TEAL, PINK, SKY, GOLD, LEAF, PLUM], s = ''; cols.forEach(function (k, i) { s += sector(100, 78, 58, i * 45, i * 45 + 45, k); });
      var pegs = ''; for (var i = 0; i < 8; i++) { var q = pol(100, 78, 64, i * 45); pegs += c(q[0], q[1], 3.4, WHITE, 'stroke-width="2.4"'); }
      return p('M76 128L58 160H142L124 128z', TAN) + shade('M106 128H124L142 160H118z') + g('turn', c(100, 78, 70, WHITE) + s + pegs) + lite('M50 60C55 42 68 31 84 27L86 34C73 38 62 47 57 62z') + c(100, 78, 14, WHITE) + c(100, 78, 5, INK) + p('M100 34L86 8Q100 0 114 8z', RED);
    },
    game: function () {
      return g('scoops', p('M72 98L100 164L128 98z', TAN) + thin('M82 102L108 142M96 102L116 126M118 102L92 142M104 102L84 126', BROWN, 2.4) + shade('M108 98H128L100 164z') +
        g('sc sc1', p('M62 98C56 74 78 62 100 62S144 74 138 98C134 108 128 98 122 104S112 114 106 103S92 108 86 104S68 110 62 98z', PINK) + thin('M112 76l6 3M84 80l5-4M100 88h6', WHITE, 3.4)) +
        g('sc sc2', p('M68 70C62 48 80 38 100 38S138 48 132 70C128 78 122 71 116 76S104 80 98 74S78 82 68 70z', '#8fe3c0') + p('M88 54l5 5M110 50l6 4M102 64l6-3', '', 'stroke="' + BROWN + '" stroke-width="4"')) +
        g('sc sc3', p('M74 44C68 24 84 14 100 14S132 24 126 44C120 52 114 45 108 49S94 53 88 48S78 51 74 44z', '#fff1b8') + lite('M82 34C82 25 89 20 96 19L95 25C90 26 87 30 87 35z')) +
        g('cherry', c(102, 11, 8, RED) + thin('M103 4C106-2 112-5 118-5', LEAF, 3.4))) +
        g('star', p('M160 52l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z', SUN)) + g('star star2', p('M36 84l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z', WHITE));
    },
    store: function () {
      return g('', bottle(140, 58, .86), 'rotate(10 140 70)') + g('', p('M52 66L46 26h20l8 40z', SKY) + p('M44 22h24v10H44z', WHITE), '') + g('', hat(92, 56, .82), 'rotate(-10 92 56)') +
        p('M34 72H166L154 156H46z', CORAL) + p('M39 104H161.500L158.700 124H41.800z', CREAM, 'stroke-width="3"') + shade('M136 72H166L154 156H124z') + p('M34 72H166L154 156H46z') +
        p('M68 72V92M132 72V92', '') + p('M68 90C68 132 132 132 132 90', '', 'stroke-width="11"') + p('M68 90C68 132 132 132 132 90', '', 'stroke="' + SUN + '" stroke-width="4"') + c(68, 88, 5, SUN) + c(132, 88, 5, SUN) + lite('M43 80h8l7 20h-12z');
    },
    music: function () {
      function sp(x) { return c(x, 112, 26, WHITE) + c(x, 112, 19, INK) + g('cone', c(x, 112, 11, TEAL) + c(x, 112, 4, WHITE, 'stroke="none"')); }
      return p('M58 62V42Q58 30 70 30H130Q142 30 142 42V62', '', 'stroke-width="12"') + p('M58 62V42Q58 30 70 30H130Q142 30 142 42V62', '', 'stroke="' + WHITE + '" stroke-width="5"') +
        r(18, 60, 164, 92, 16, SUN) + shade('M18 128H182V136q0 16-16 16H34q-16 0-16-16z') + r(18, 60, 164, 92, 16, 'none') + sp(54) + sp(146) + r(80, 94, 40, 28, 5, CORAL) + c(92, 107, 5, WHITE, 'stroke-width="2.6"') + c(108, 107, 5, WHITE, 'stroke-width="2.6"') +
        r(66, 69, 68, 14, 5, INK) + g('eq', p('M74 80v-5M82 80v-8M90 80v-4M98 80v-7M106 80v-5M114 80v-8M122 80v-4', '', 'stroke="' + AQUA + '" stroke-width="4"')) + p('M84 134h8M97 134h8M110 134h8', '', 'stroke-width="6"') + lite('M28 70h22q-14 4-22 14z') +
        note(30, 32, CORAL, 'nt nt1') + note(168, 26, TEAL, 'nt nt2');
    },
    weather: function () {
      return g('rays', rays(96, 74, 50, 72, 12, 9)) + c(96, 74, 45, SUN) + p('M96 29a45 45 0 0 1 0 90a56 56 0 0 0 0-90z', GOLD, 'stroke="none" opacity=".55"') + c(96, 74, 45) + lite('M62 62C65 49 74 41 85 38L87 45C78 48 71 54 69 64z') + shades(96, 68, 1.05) + p('M80 95Q96 109 112 95', '') + c(66, 90, 6, CORAL, 'stroke="none" opacity=".7"') + c(126, 90, 6, CORAL, 'stroke="none" opacity=".7"') +
        g('cloud', p('M108 152a20 20 0 0 1-2-40a28 28 0 0 1 52-8a24 24 0 0 1 10 48z', WHITE) + shade('M108 152a20 20 0 0 1-17-11c20 5 62 6 98-14a24 24 0 0 1-21 25z'));
    },
    ring: function () { var s = ''; for (var i = 0; i < 8; i++) { var a = pol(100, 85, 70, i * 45), b = pol(100, 85, 70, i * 45 + 45); s += p('M100 85L' + a + 'A70 70 0 0 1 ' + b + 'z', i % 2 ? WHITE : CORAL); } return s + c(100, 85, 30, '#38c6cf') + p('M44 66A60 60 0 0 1 82 28', '', 'stroke="#fff" stroke-width="7" opacity=".75"') + shade('M168 78a70 70 0 0 1-120 54a84 84 0 0 0 120-54z'); },
    umbrella: function () { return e(112, 96, 78, 74, INK, 'stroke="none" opacity=".16"') + umbrellaTop(100, 85, 80, [CORAL, CREAM]); },
    towel: function () { var fr = ''; for (var x = 36; x < 168; x += 9) fr += 'M' + x + ' 14v-9M' + x + ' 156v9'; return thin(fr, INK, 3) + r(32, 14, 136, 142, 5, TEAL) + p('M32 34H168V46H32zM32 122H168V134H32z', SUN, 'stroke-width="3"') + p('M32 60H168V66H32zM32 104H168V110H32z', WHITE, 'stroke="none"') + shade('M146 14h17q5 0 5 5V151q0 5-5 5h-17z') + g('', shades(84, 82, .9), 'rotate(-12 84 82)'); },
    starfish: function () { var s = '', i, a, b; for (i = 0; i < 5; i++) { a = pol(100, 85, 68, i * 72 - 90); b = pol(100, 85, 27, i * 72 - 54); var m = pol(100, 85, 27, i * 72 - 126); s += (i ? 'Q' + m + ' ' : 'M') + a + 'Q' + pol(100, 85, 74, i * 72 - 80) + ' ' + b; } var d = ''; for (i = 0; i < 5; i++) for (var k = 12; k < 56; k += 13) { a = pol(100, 85, k, i * 72 - 90); d += c(a[0], a[1], 3.2 - k * .02, '#ffd9b8', 'stroke="none"'); } return p(s + 'z', CORAL) + d; },
    leaf: function () { return p('M100 164C98 130 98 104 100 84', '', 'stroke-width="7" stroke="' + INK + '"') + p('M100 120C70 132 34 118 24 88L52 92L18 66C20 44 34 28 50 20L62 48L64 14C78 4 90 4 100 16C110 4 122 4 136 14L138 48L150 20C166 28 180 44 182 66L148 92L176 88C166 118 130 132 100 120z', LEAF) + shade('M100 16C110 4 122 4 136 14L138 48L150 20C166 28 180 44 182 66L148 92L176 88C166 118 130 132 100 120z') + thin('M100 22V120M100 60L74 40M100 84L44 74M100 60L126 40M100 84L156 74M100 106L62 112M100 106L138 112', '#c8f0b0', 3); },
    flops: function () { function fl(t) { return g('', p('M0-52C22-52 26-26 20-2S24 50 0 50S-14 22-20-2S-22-52 0-52z', AQUA) + p('M0-52C22-52 26-26 20-2S24 50 0 50C10 30 6-20 0-52z', INK, 'stroke="none" opacity=".14"') + p('M0-32L-18 0M0-32L19 0', '', 'stroke-width="10"') + p('M0-32L-18 0M0-32L19 0', '', 'stroke="' + CORAL + '" stroke-width="4"'), t); } return fl('translate(72 86) rotate(-8)') + fl('translate(128 90) scale(-1 1) rotate(-14)'); },
    sundae: function () {
      return e(100, 160, 44, 6, INK, 'stroke="none" opacity=".18"') + g('', p('M140 24l-12 44', '', 'stroke-width="13"') + p('M140 24l-12 44', '', 'stroke="' + BROWN + '" stroke-width="5"')) + c(68, 72, 25, PINK) + c(132, 72, 25, '#8fe3c0') + c(100, 52, 28, '#fff1b8') + p('M72 46C74 24 90 20 100 20S126 24 128 46C124 56 119 44 113 50S105 62 99 52S88 60 84 50S75 54 72 46z', BROWN) + thin('M86 34l5 3M104 30l6 2M112 40l5-3M97 41h5', SUN, 3.6) + c(101, 14, 9, RED) + thin('M102 6C105 0 110-3 116-3', LEAF, 3.4) +
        p('M42 78H158C156 114 132 126 112 130V146H128V156H72V146H88V130C68 126 44 114 42 78z', AQUA, 'fill-opacity=".9"') + p('M48 96C82 106 118 106 152 96C147 112 135 120 118 126H82C65 120 53 112 48 96z', PINK, 'stroke="none"') + p('M42 78H158C156 114 132 126 112 130V146H128V156H72V146H88V130C68 126 44 114 42 78z') + lite('M52 85h8c1 12 5 21 12 28c-11-5-18-14-20-28z');
    },
    bottle: function () { return g('', r(46, 44, 46, 112, 14, SKY) + r(54, 24, 30, 22, 5, INK) + p('M69 24V12h16', '', 'stroke-width="6"') + p('M46 82H92V116H46z', WHITE) + p('M69 88c8 10 9 13 9 16a9 9 0 0 1-18 0c0-3 1-6 9-16z', TEAL, 'stroke-width="3"') + lite('M53 52h7v26h-7z') + shade('M80 44q12 1 12 14V142q0 14-12 14z')) + hat(136, 126, .98); },
    sunscreen: function () { return g('', bottle(70, 92, 1.45)) + g('', c(140, 112, 26, SUN)) + g('rays', rays(140, 112, 30, 44, 10, 11)) + c(140, 112, 25, SUN); },
    cooler: function () { return p('M56 66V48Q56 36 68 36H132Q144 36 144 48V66', '', 'stroke-width="7"') + r(28, 78, 144, 76, 10, TEAL) + r(22, 60, 156, 24, 8, WHITE) + p('M28 108H172V122H28z', WHITE, 'stroke-width="3"') + r(88, 78, 24, 18, 4, SUN) + shade('M146 84H172V144q0 10-10 10H146z') + lite('M36 92h8v12h-8z'); },
    melon: function () { return g('', p('M20 62A82 82 0 0 0 180 62z', LEAF) + p('M31 62A70 70 0 0 0 169 62z', CREAM, 'stroke="none"') + p('M38 62A63 63 0 0 0 162 62z', CORAL, 'stroke-width="3"') + p('M66 78v8M88 90v8M112 90v8M134 78v8M100 72v7M76 102v6M124 102v6', '', 'stroke-width="6"') + lite('M48 70h10c3 12 9 20 17 27c-14-5-23-14-27-27z')); }
  };
  /* small symbols for the wheel wedges, 40 x 40, centred on 0,0 */
  var MINI = {
    beach: g('', p('M-15 2A16 16 0 0 1 15 2z', CORAL) + p('M-5 2A7 16 0 0 1 5 2z', WHITE) + p('M0-14V16')), splash: p('M0-16C10-3 13 2 13 7A13 12 0 0 1-13 7C-13 2-10-3 0-16z', AQUA) + lite('M-8 6c0-3 2-6 4-9l1 12z'),
    picnic: p('M-16-6A16 16 0 0 0 16-6z', LEAF) + p('M-11-6A11 11 0 0 0 11-6z', CORAL) + p('M-4-1v3M4-1v3'), stars: p('M0-16l5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2z', SUN),
    hike: p('M-17 13L-5-11L3 3L8-4L17 13z', LEAF) + p('M-5-11L-10-1L-5-4L-1-3z', WHITE), frozen: p('M-8 2L0 17L8 2z', TAN) + p('M-10 3A10 12 0 1 1 10 3Q5 7 0 3Q-5 7-10 3z', PINK), fest: p('M-6 11V-11L10-14V8') + e(-10, 11, 5, 4, SUN) + e(6, 8, 5, 4, SUN),
    market: p('M-15-4H15L11 14H-11z', TAN) + c(-6, -8, 6, RED) + c(6, -8, 6, LEAF), yard: c(0, 0, 14, WHITE) + p('M0-14A14 14 0 0 1 0 14A24 24 0 0 0 0-14z', CORAL) + p('M-14 0A24 24 0 0 0 14 0', '', 'stroke-width="2"'), sunset: p('M-13 5A13 13 0 0 1 13 5z', SUN) + p('M-17 6H17M-11 12H11M0-15v3M-13-9l2 2M13-9l-2 2')
  };
  /* a season can bring its own drawing for a name ('christmas-map'); without one, the shared drawing is used */
  var SEASON = document.documentElement.getAttribute('data-season') + '-'; function own(set, n) { return set[SEASON + n] || set[n]; }
  global.FestoSummerArt = {
    PICS: PICS, MINI: MINI, kit: { INK: INK, TEAL: TEAL, AQUA: AQUA, SUN: SUN, GOLD: GOLD, CORAL: CORAL, RED: RED, PINK: PINK, CREAM: CREAM, WHITE: WHITE, LEAF: LEAF, TAN: TAN, BROWN: BROWN, SKY: SKY, PLUM: PLUM, f: f, pol: pol, p: p, c: c, r: r, e: e, g: g, shade: shade, lite: lite, thin: thin, rays: rays, shades: shades, hat: hat, bottle: bottle, umbrellaTop: umbrellaTop },
    names: Object.keys(PICS),
    pic: function (n, cls) { return '<svg class="pic ' + (cls || '') + ' pic-' + n + '" viewBox="0 -14 200 186" aria-hidden="true" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">' + own(PICS, n)() + '</svg>'; },
    mini: function (n) { return '<g stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" fill="none">' + (own(MINI, n) || '') + '</g>'; }
  };
})(window);
