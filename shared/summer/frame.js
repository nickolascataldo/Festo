/* ==========================================================================
   FESTO SUMMER FRAME · what every Summer page shares: top bar, search, title band, phone bar, pop-up sheet and message.
   var P = FestoSummer.page({ module: 'map', title: 'Summer Map', line: '...', art: ['map', 'ring'] })  →  { main, mast }
   Each page then builds its own body. Look: hub.css (shared with the home screen) + summer/pages.css.
   ========================================================================== */
(function (global) {
  'use strict';
  var F = global.Festo, doc = document, h = F.dom.h, ID = doc.documentElement.getAttribute('data-season') || 'summer', R = F.seasons.get(ID), Art = global.FestoSummerArt, S = global.FestoSummer = {};
  var LINE = {
    home: '<path d="M4 20V11l8-7 8 7v9h-5.500v-5.500h-5V20z"/>', map: '<path d="M9 5L4 7v13l5-2 6 2 5-2V5l-5 2zM9 5v13M15 7v13"/>', store: '<path d="M5 8h14l1 12H4zM9 8V7a3 3 0 0 1 6 0v1"/>', music: '<path d="M9 18V6l10-2v12"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>',
    wheel: '<circle cx="12" cy="12" r="8.500"/><path d="M12 3.500v17M3.500 12h17M6 6l12 12M18 6L6 18"/>', find: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l5 5"/>', play: '<path d="M8 5l11 7-11 7z" fill="currentColor"/>', pause: '<path d="M8 5v14M16 5v14" stroke-width="4"/>', next: '<path d="M6 6l9 6-9 6zM18 6v12"/>',
    heart: '<path d="M12 20C5 15 3 11.500 3 8.500a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1c0 3-2 6.500-9 11.500z"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', here: '<circle cx="12" cy="12" r="6.500"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>', check: '<path d="M5 12.500l4.500 4.500L19 7"/>', plus: '<path d="M12 5v14M5 12h14"/>', out: '<path d="M8 6h10v10M18 6L6 18"/>'
  };
  S.R = R; S.mods = {}; R.modules.forEach(function (m) { S.mods[m.id] = m; });
  S.href = function (m, q) { return F.url(ID, m, q); }; S.home = F.url(ID, 'landing');
  S.raw = function (tag, attrs, html) { var e = h(tag, attrs); e.innerHTML = html; return e; };
  S.line = function (k) { return '<svg class="ln' + (k === 'heart' ? ' ln-heart' : '') + '" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">' + LINE[k] + '</svg>'; };
  S.pic = function (n, cls) { return S.raw('span', { class: 'art ' + (cls || ''), 'aria-hidden': 'true' }, Art.pic(n)); };
  S.mini = function (n) { return '<svg class="mini" viewBox="-22 -22 44 44" aria-hidden="true">' + Art.mini(n) + '</svg>'; };
  S.hour = function (t) { var x = +String(t).slice(11, 13); return (x % 12 || 12) + (x < 12 ? ' AM' : ' PM'); };
  S.clock = function (t) { var x = +t.slice(11, 13); return (x % 12 || 12) + ':' + t.slice(14, 16) + (x < 12 ? ' AM' : ' PM'); };

  /* ---------- top bar + search ---------- */
  S.top = function (now) {
    var box = h('input', { type: 'search', id: 'q', placeholder: 'Find a film or book', autocomplete: 'off', 'aria-label': 'Search Festo' }), hits = h('div', { class: 'hits', hidden: true });
    var form = h('form', { class: 'search', role: 'search' }, S.raw('span', { class: 'search-i' }, S.line('find')), box, hits);
    function look() {
      var q = box.value.trim(), low = q.toLowerCase(); hits.textContent = ''; hits.hidden = !q; if (!q) return;
      R.modules.filter(function (m) { return (m.title + ' ' + m.label).toLowerCase().indexOf(low) >= 0; }).slice(0, 3).forEach(function (m) { hits.appendChild(h('a', { href: S.href(m.id) }, 'Open ' + m.title)); });
      hits.appendChild(h('a', { href: S.href('movies', 'q=' + encodeURIComponent(q)) }, 'Films matching \u201c' + q + '\u201d')); hits.appendChild(h('a', { href: S.href('books', 'q=' + encodeURIComponent(q)) }, 'Books matching \u201c' + q + '\u201d'));
    }
    box.addEventListener('input', look); box.addEventListener('focus', look);
    form.addEventListener('submit', function (e) { e.preventDefault(); var a = hits.querySelector('a'); if (a) global.location.href = a.href; });
    form.addEventListener('keydown', function (e) {
      var l = [box].concat([].slice.call(hits.querySelectorAll('a'))), i = l.indexOf(doc.activeElement), d = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (d && !hits.hidden) { e.preventDefault(); l[(i + d + l.length) % l.length].focus(); } if (e.key === 'Escape') { box.focus(); hits.hidden = true; } });
    form.addEventListener('focusout', function (e) { if (!form.contains(e.relatedTarget)) hits.hidden = true; });
    var L = [['home', 'Home'], ['map', 'Map'], ['store', 'Shop'], ['music', 'Music'], ['movies', 'Films'], ['books', 'Books']]; if (now === 'home') L.shift();
    return h('header', { class: 'top' }, h('div', { class: 'top-in' }, h('a', { class: 'brand', href: F.url('hub', null, 'choose=1'), title: 'All seasons' }, 'Festo'),
      h('nav', { class: 'links', 'aria-label': 'Main' }, L.map(function (m) { return h('a', { href: m[0] === 'home' ? S.home : S.href(m[0]), 'aria-current': m[0] === now ? 'page' : null }, m[1]); })), form, h('a', { class: 'seasons', href: F.url('hub', null, 'choose=1') }, 'Seasons')));
  };
  S.bar = function (now) { return h('nav', { class: 'bar', 'aria-label': 'Quick links' }, [['home', 'Home'], ['map', 'Map'], ['store', 'Shop'], ['wheel', 'Wheel'], ['music', 'Music']].map(function (t) { return S.raw('a', { href: t[0] === 'home' ? (now === 'home' ? '#top' : S.home) : S.href(t[0]), 'aria-current': t[0] === now ? 'page' : null }, S.line(t[0]) + t[1]); })); };
  S.foot = function (credit) { return h('footer', { class: 'foot' }, h('div', { class: 'wrap' }, h('p', null, credit || ''), h('a', { href: F.url('hub', null, 'choose=1') }, 'All seasons'))); };

  /* ---------- messages and pop-up sheets ---------- */
  var toastEl, tt; S.toast = function (m, undo) {
    if (!toastEl) { toastEl = h('div', { class: 'toast', role: 'status' }); doc.body.appendChild(toastEl); } toastEl.textContent = m; toastEl.classList.toggle('has-undo', !!undo);
    if (undo) toastEl.appendChild(h('button', { type: 'button', onclick: function () { undo(); toastEl.classList.remove('on'); } }, 'Undo')); toastEl.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { toastEl.classList.remove('on'); }, undo ? 5000 : 2600); };
  F.ui.toast = function (m) { S.toast(m); };
  S.sheet = function (label) {
    var body = h('div', { class: 'sheet-b' }), el = h('div', { class: 'fx-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': label, 'aria-hidden': 'true' }, h('div', { class: 'fx-modal-card' }, S.raw('button', { class: 'fx-modal-close', type: 'button', 'data-fx-close': '1', 'aria-label': 'Close' }, S.line('close')), body)); doc.body.appendChild(el);
    var m = F.ui.modal(el); m.onclose = function () { doc.documentElement.classList.remove('ct-lock'); };
    return { body: body, close: m.close, isOpen: m.isOpen, open: function () { doc.documentElement.classList.add('ct-lock'); if (!m.isOpen()) m.open(); el.firstChild.scrollTop = 0; } };
  };

  /* ---------- the plan, shared by the home screen and the wheel ---------- */
  S.PLAN = 'festo_' + ID + '_plan';
  S.plan = function (max) {
    var ul = h('ul', { class: 'plan' }); function draw() {
      var l = F.store.get(S.PLAN, []); ul.textContent = ''; if (!l.length) { ul.appendChild(h('li', { class: 'none' }, 'Nothing yet. Spin, then save an idea you like.')); return; }
      l.slice(0, max).forEach(function (p) { ul.appendChild(h('li', null, h('button', { type: 'button', 'aria-label': 'Mark done: ' + p.title, onclick: function () { F.store.set(S.PLAN, F.store.get(S.PLAN, []).filter(function (x) { return x.title !== p.title; })); draw(); S.toast('Done.', function () { F.store.set(S.PLAN, l); draw(); }); } }), h('span', null, p.title))); });
      if (l.length > max) ul.appendChild(h('li', { class: 'none' }, h('a', { href: S.href('wheel') }, 'See all ' + l.length))); }
    ul.draw = draw; ul.add = function (x, s) { var l = F.store.get(S.PLAN, []); if (!l.some(function (p) { return p.title === x.title; })) { l.unshift({ title: x.title, icon: s.icon, label: s.label, blurb: x.blurb }); F.store.set(S.PLAN, l); } draw(); }; draw(); return ul;
  };


  /* ---------- the big wheel: S.wheel(segments, onStop) → { el, spin }. Tap Spin, or grab the wheel and let go ---------- */
  var WC = ID === 'christmas' ? ['#ff7a6b', '#4cc38a', '#ffd23f', '#a9dcff', '#ffffff', '#ff7a6b', '#4cc38a', '#ffd23f', '#a9dcff', '#ffffff'] : ['#2cc3cb', '#7cc4f5', '#ff8a5c', '#b99cf2', '#57bf6c', '#ff8fb1', '#ffd23f', '#ff6f59', '#37cfcf', '#ffb03a']; S.colour = function (i) { return WC[i % WC.length]; };
  S.wheel = function (segs, done) {
    var N = segs.length, step = 360 / N, turn = 0, busy = false, calm = F.motion.reduced(), grab = null;
    function pt(a, r) { a = (a - 90) * Math.PI / 180; return (r * Math.cos(a)).toFixed(2) + ' ' + (r * Math.sin(a)).toFixed(2); }
    function two(s) { var w = s.split(' '), k = Math.ceil(w.length / 2); return w.length < 2 ? [s] : [w.slice(0, k).join(' '), w.slice(k).join(' ')]; }
    var disc = S.raw('div', { class: 'disc' }, '<svg viewBox="-216 -216 432 432" aria-hidden="true"><circle r="210" fill="#fff" stroke="#0f3546" stroke-width="6"/>' + segs.map(function (s, i) { var m = i * step; return '<path d="M0 0L' + pt(m - step / 2, 194) + 'A194 194 0 0 1 ' + pt(m + step / 2, 194) + 'z" fill="' + S.colour(i) + '" stroke="#0f3546" stroke-width="4" stroke-linejoin="round"/><g transform="rotate(' + m + ')"><g transform="translate(0 -161) scale(1.32)">' + Art.mini(s.id) + '</g>' + two(s.label).map(function (t, k) { return '<text y="' + (-120 + k * 17) + '"' + (t.length > 10 ? ' style="font-size:14px"' : '') + '>' + F.dom.esc(t) + '</text>'; }).join('') + '</g>'; }).join('') + '</svg>');
    function spin() { if (busy) return; busy = true; btn.disabled = true; disc.style.transition = ''; var k = Math.floor(Math.random() * N), base = ((-k * step) % 360 + 360) % 360, cur = ((turn % 360) + 360) % 360; turn += 1800 + ((base - cur + 360) % 360) + (Math.random() - .5) * step * .6; void disc.offsetWidth; disc.style.transform = 'rotate(' + turn + 'deg)'; setTimeout(function () { busy = false; btn.disabled = false; done(segs[k], k); }, calm ? 60 : 3700); }
    var btn = h('button', { class: 'spin-b', type: 'button', onclick: spin }, 'Spin');
    function a(e) { var b = disc.parentNode.getBoundingClientRect(); return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) * 180 / Math.PI; }
    disc.addEventListener('pointerdown', function (e) { if (busy || calm || e.pointerType === 'touch') return; grab = { at: a(e), from: turn, moved: 0 }; disc.setPointerCapture(e.pointerId); disc.style.transition = 'none'; });
    disc.addEventListener('pointermove', function (e) { if (!grab) return; var d = ((a(e) - grab.at) % 360 + 540) % 360 - 180; grab.moved = Math.max(grab.moved, Math.abs(d)); turn = grab.from + d; disc.style.transform = 'rotate(' + turn + 'deg)'; });
    function drop() { if (!grab) return; var m = grab.moved; grab = null; disc.style.transition = ''; if (m > 8) spin(); } disc.addEventListener('pointerup', drop); disc.addEventListener('pointercancel', drop);
    return { spin: spin, el: h('div', { class: 'disc-box' }, S.raw('span', { class: 'pin', 'aria-hidden': 'true' }, '<svg viewBox="0 0 44 50"><path d="M4 4H40L22 46z" fill="#ffd23f" stroke="#0f3546" stroke-width="5" stroke-linejoin="round"/></svg>'), disc, btn) };
  };

  /* ---------- the UV scale (World Health Organization bands) ---------- */
  var BANDS = [[3, 'Low', '#57bf6c', 'You\u2019re fine outside. Sunglasses help on bright days.'], [6, 'Moderate', '#ffd23f', 'Wear a hat and sunscreen, and find shade around midday.'], [8, 'High', '#ff9f43', 'Cover up, use SPF 30 or more, and stay in the shade from 10 to 4.'], [11, 'Very high', '#f0523d', 'Skin burns fast. Keep out of the midday sun and reapply often.'], [99, 'Extreme', '#8f5fd6', 'Stay indoors or in full shade at midday.']], STOP = [0, 3, 6, 8, 11, 14];
  function ang(v) { return -180 + Math.min(14, v) / 14 * 180; } function at(r, d) { return (Math.cos(d * Math.PI / 180) * r).toFixed(1) + ' ' + (Math.sin(d * Math.PI / 180) * r).toFixed(1); }
  S.uv = { bands: BANDS, ang: ang, gauge: function () { return S.raw('div', { class: 'gauge' }, '<svg viewBox="-112 -112 224 138" role="img" aria-label="UV scale from 0 to 11 and above"><g stroke="#0f3546" stroke-width="4" stroke-linejoin="round">' + BANDS.map(function (b, i) { var a = ang(STOP[i]), z = ang(STOP[i + 1]); return '<path d="M' + at(104, a) + 'A104 104 0 0 1 ' + at(104, z) + 'L' + at(64, z) + 'A64 64 0 0 0 ' + at(64, a) + 'z" fill="' + b[2] + '"/>'; }).join('') + '</g>' + ['0', '3', '6', '8', '11'].map(function (n, i) { var p = at(84, (ang(STOP[i]) + ang(STOP[i + 1])) / 2).split(' '); return '<text x="' + p[0] + '" y="' + p[1] + '">' + ['0-2', '3-5', '6-7', '8-10', '11+'][i] + '</text>'; }).join('') + '<g class="needle"><path d="M-7 0L0-74L7 0z" fill="#0f3546"/></g><circle r="20" fill="#fff" stroke="#0f3546" stroke-width="4"/><text class="uv" y="1">?</text></svg>'); } };

  /* ---------- a page ---------- */
  function wave() { var d = 'M0 22', i; if (ID === 'christmas') { d = 'M0 26'; for (i = 0; i < 9; i++) d += 'c50-20 95-24 140-6s115 28 180 6'; } else for (i = 0; i < 24; i++) d += 'q30 ' + (i % 2 ? 26 : -26) + ' 60 0'; return S.raw('span', { class: 'mast-w', 'aria-hidden': 'true' }, '<svg viewBox="0 0 1440 40" preserveAspectRatio="xMinYMin slice"><path d="' + d + 'V60H0z" fill="var(--bg)"/><path d="' + d + '" fill="none" stroke="#0f3546" stroke-width="3"/></svg>'); }
  S.page = function (o) {
    var app = doc.querySelector('#app'), m = S.mods[o.module], mast = h('div', { class: 'mast' }, h('div', { class: 'wrap mast-in' }, h('div', { class: 'mast-t' }, h('h1', null, (o.title || m.title).replace(/'/g, '\u2019')), o.line ? h('p', null, o.line) : null)), wave()), main = h('main', { id: 'main', class: 'pg pg-' + o.module });
    doc.body.classList.add('is-' + o.module); app.textContent = ''; [S.top(o.module), mast, main, S.foot(o.credit), S.bar(o.module)].forEach(function (n) { app.appendChild(n); });
    (o.art || []).forEach(function (n, i) { mast.firstChild.appendChild(S.pic(n, 'mast-a a' + i)); });
    return { main: main, mast: mast.firstChild };
  };
})(window);
