/* FESTO WHEEL PAGE · FestoSummer.spinner(cfg): spin for one of 40 ideas, or open a kind and choose. The plan is the same one the home screen shows.
   cfg = { data, places, line, plan: heading, scene(wheel, result) → the drawn part of the page } */
FestoSummer.spinner = function (cfg) {
  'use strict';
  var F = Festo, h = F.dom.h, S = FestoSummer, W = cfg.data, P = S.page({ module: 'wheel', line: cfg.line, art: [] }), HK = W.saveKey + '_hist', day = F.util.dayOfYear(F.now());
  function link(x) { return (x.cta || []).filter(function (c) { return c.module && S.mods[c.module]; }); }
  function text(x) { return x.replace(/colour/g, 'color'); }

  /* a real place for the kinds that need one: the nearest from the season's map, if it's within 100 miles */
  var here = null; F.geo.get({ season: document.documentElement.getAttribute('data-season') }).then(function (l) { here = l; if (now) spot(now); });
  var now = null, near = h('div', { class: 'aw-near' });
  function spot(x) {
    now = x; near.textContent = ''; var c = link(x).filter(function (y) { return y.module === 'map'; })[0], cat = c && /cat=(\w+)/.exec(c.query || ''); if (!cat || !here) return;
    var p = cfg.places.filter(function (y) { return y.cat === cat[1]; }).map(function (y) { return { p: y, km: F.geo.haversine(here, y) }; }).sort(function (a, b) { return a.km - b.km; })[0], ok = p && p.km < 161, me = here.source !== 'default';
    [S.raw('span', { class: 'aw-pin' }, S.pic('map').innerHTML), h('p', null, h('small', null, ok ? (me ? 'Near you, ' : 'Near ' + here.label + ', ') + (Math.round(F.util.km2mi(p.km)) > 1 ? Math.round(F.util.km2mi(p.km)) + ' miles away' : 'a mile away') : 'Somewhere near you'), h('b', null, ok ? p.p.name : c.label)), h('div', { class: 'acts' }, h('a', { class: 'btn go', href: S.href('map', ok ? 'id=' + p.p.id : c.query) }, 'View on map'), ok ? h('a', { class: 'btn way', href: 'https://www.google.com/maps/dir/?api=1&destination=' + p.p.lat + ',' + p.p.lon, target: '_blank', rel: 'noopener' }, 'Get directions') : null)].forEach(function (n) { near.appendChild(n); });
  }

  /* ---------- the result ---------- */
  var out = h('section', { class: 'aw-out', 'aria-live': 'polite' }), plan = S.plan(50);
  function show(s, x, head) {
    var i = W.segments.indexOf(s); out.textContent = ''; out.style.setProperty('--c', S.colour(i));
    [h('header', null, S.raw('span', { class: 'aw-i' }, S.mini(s.id)), h('p', null, h('small', null, head), h('b', null, s.label))),
      h('div', { class: 'aw-b' }, h('h2', null, x.title), h('p', null, text(x.blurb || '')), x.steps ? h('ol', null, x.steps.map(function (t) { return h('li', null, t); })) : null,
        h('div', { class: 'acts' }, h('button', { class: 'btn', type: 'button', onclick: function (e) { plan.add(x, s); e.currentTarget.textContent = 'In your plan'; e.currentTarget.disabled = true; } }, 'Add to my plan'), link(x).filter(function (c) { return c.module !== 'map'; }).map(function (c) { return h('a', { class: 'btn alt', href: S.href(c.module, c.query) }, c.label); }),
        h('button', { class: 'txt', type: 'button', onclick: function () { show(s, other(s, x), 'Another one'); } }, 'Another ' + s.label.toLowerCase().replace('santa', 'Santa').replace('spirit halloween', 'Spirit Halloween').replace('diy', 'DIY') + ' idea'))), near].forEach(function (n) { out.appendChild(n); }); spot(x);
  }
  function other(s, not) { var l = W.pools[s.pool].filter(function (y) { return y !== not; }); return l[Math.floor(Math.random() * l.length)]; }
  var last = h('ul', { class: 'aw-hist' }); function past() { var l = F.store.get(HK, []).slice(0, 5); last.textContent = ''; if (!l.length) last.appendChild(h('li', { class: 'none' }, 'Your last five spins land here.')); l.forEach(function (p) { last.appendChild(h('li', null, h('b', null, p.title), h('small', null, p.label))); }); }
  var big = S.wheel(W.segments, function (s) { var x = other(s); show(s, x, 'The wheel says'); F.store.set(HK, [{ title: x.title, icon: s.icon, label: s.label }].concat(F.store.get(HK, [])).slice(0, 20)); past(); if (innerWidth < 1000) out.scrollIntoView({ behavior: F.motion.reduced() ? 'auto' : 'smooth', block: 'center' }); });

  /* ---------- choose for yourself ---------- */
  var sheet = S.sheet('Ideas'), kinds = h('div', { class: 'aw-kinds' }, W.segments.map(function (s, i) { return S.raw('button', { type: 'button', style: { '--c': S.colour(i) }, onclick: function () { sheet.body.textContent = ''; sheet.body.appendChild(h('h2', null, s.label)); W.pools[s.pool].forEach(function (x) { sheet.body.appendChild(h('article', { class: 'aw-idea' }, h('h3', null, x.title), h('p', null, text(x.blurb)), h('div', { class: 'acts' }, h('button', { class: 'btn', type: 'button', onclick: function (e) { plan.add(x, s); e.currentTarget.textContent = 'In your plan'; e.currentTarget.disabled = true; } }, 'Add to my plan'), link(x).map(function (c) { return h('a', { class: 'btn alt', href: S.href(c.module, c.query) }, c.label); })))); }); sheet.open(); } }, S.mini(s.id) + '<b>' + F.dom.esc(s.label) + '</b>'); }));
  var copy = h('button', { class: 'btn alt', type: 'button', onclick: function () { var l = F.store.get(W.saveKey, []); if (!l.length) { S.toast('Add an idea first.'); return; } (navigator.clipboard ? navigator.clipboard.writeText(l.map(function (p) { return '\u2022 ' + p.title; }).join('\n')) : Promise.reject()).then(function () { S.toast('Plan copied'); }, function () { S.toast('Your browser blocked copying.'); }); } }, 'Copy my plan');

  P.main.appendChild(cfg.scene(big.el, out));
  P.main.appendChild(h('div', { class: 'wrap aw-low' }, h('section', { class: 'note' }, h('h2', null, cfg.plan), plan, copy), h('section', { class: 'note' }, h('h2', null, 'Last spins'), last)));
  P.main.appendChild(h('section', { class: 'wrap aw-all' }, h('h2', null, 'Rather choose yourself?'), kinds));
  var s0 = W.segments[day % W.segments.length], pool0 = W.pools[s0.pool]; show(s0, pool0[Math.floor(day / W.segments.length) % pool0.length], 'Today\u2019s pick'); past();
};
