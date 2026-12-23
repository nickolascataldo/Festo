/* My Garden: set your last frost, plant seed packets in the bed, and see what needs water. Growing data: shared/spring/grow.js. ?plant=peas opens a packet. */
(function () {
  'use strict';
  var F = Festo, h = F.dom.h, S = FestoSummer, A = SpringArt, G = SPRING_GROW, KEY = 'festo_spring_garden', now = F.now(), DAY = 864e5, P = S.page({ module: 'garden', line: 'Pick a packet and plant it. The bed keeps track of watering and harvest.' });
  var st = Object.assign({ frost: '04-15', set: false, plants: {} }, F.store.get(KEY, {}) || {}), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  function iso(d) { return d.getFullYear() + '-' + F.util.pad2(d.getMonth() + 1) + '-' + F.util.pad2(d.getDate()); } function day(s) { var p = s.split('-'); return new Date(+p[0], p[1] - 1, +p[2]); } function days(a, b) { return Math.round((b - a) / DAY); } function md(d) { return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric' }); }
  function frost() { var p = st.frost.split('-'), d = new Date(today.getFullYear(), p[0] - 1, +p[1]); return days(d, today) > 60 ? new Date(today.getFullYear() + 1, p[0] - 1, +p[1]) : d; }
  function save() { F.store.set(KEY, st); } function by(id) { return G.filter(function (p) { return p.id === id; })[0]; }

  /* ---------- the bed ---------- */
  var bed = h('div', { class: 'gb' }), say = h('p', { class: 'gb-say', role: 'status' });
  function water(id, p) { var old = st.plants[id].water; st.plants[id].water = iso(today); save(); draw(); S.blip(620, 70, 'sine'); S.toast(p.name + ' watered', function () { st.plants[id].water = old; save(); draw(); }); }
  function draw() {
    bed.textContent = ''; var ids = Object.keys(st.plants).filter(by), thirsty = 0;
    ids.forEach(function (id) {
      var p = by(id), x = st.plants[id], on = day(x.on), age = Math.max(0, days(on, today)), k = Math.min(1, age / p.days), left = p.days - age, due = days(day(x.water), today) >= p.water; if (due) thirsty++;
      bed.appendChild(h('article', { class: 'gp' + (due ? ' is-dry' : '') }, S.raw('button', { class: 'gp-a', type: 'button', 'aria-label': p.name + ', details', onclick: function () { open(p); } }, '<span style="--k:' + (.42 + k * .58).toFixed(2) + '">' + A(k < .25 ? 'seedling' : p.art) + '</span>'), h('div', { class: 'gp-t' }, h('b', null, p.name), h('small', null, on > today ? 'Goes in ' + md(on) : left > 0 ? 'Day ' + (age + 1) + '. Ready around ' + md(new Date(+today + left * DAY)) : 'Ready to pick'), h('i', { class: 'gp-b', role: 'img', 'aria-label': Math.round(k * 100) + '% grown' }, h('u', { style: { width: k * 100 + '%' } })), on > today ? null : due ? h('button', { class: 'btn', type: 'button', onclick: function () { water(id, p); } }, 'Water it') : h('span', { class: 'gp-ok' }, 'Water in ' + (p.water - days(day(x.water), today)) + (p.water - days(day(x.water), today) === 1 ? ' day' : ' days')))));
    });
    if (!ids.length) bed.appendChild(h('div', { class: 'gb-none' }, S.raw('span', { 'aria-hidden': 'true' }, A('can')), h('h3', null, 'Nothing planted yet'), h('p', null, 'Windowsill herbs grow in any month. Start there.'), h('button', { class: 'btn', type: 'button', onclick: function () { open(by('pot')); } }, 'Plant herbs')));
    say.textContent = !ids.length ? '' : thirsty ? thirsty + (thirsty === 1 ? ' plant is' : ' plants are') + ' due a drink. Push a finger in first: if the soil\u2019s damp an inch down, wait.' : 'Nothing needs water today.';
  }

  /* ---------- a seed packet ---------- */
  var one = S.sheet('Seed packet');
  function open(p) {
    var x = st.plants[p.id], w = G.when(p, frost(), today), when = h('input', { type: 'date', value: x ? x.on : iso(today), 'aria-label': 'Planting date' }); one.body.textContent = '';
    [S.raw('div', { class: 'gs-a', 'aria-hidden': 'true' }, A(p.art)), h('h2', null, p.name), h('p', { class: 'gs-w' + (w.go ? ' is-go' : '') }, w.text), h('p', null, p.how), h('dl', { class: 'gs-d' }, h('div', null, h('dt', null, p.id === 'sunflower' || p.id === 'marigold' ? 'Flowers in' : 'Ready in'), h('dd', null, 'About ' + p.days + ' days')), h('div', null, h('dt', null, 'In dry weather'), h('dd', null, 'Water every ' + p.water + ' days'))), h('label', { class: 'gs-l' }, h('span', null, 'Planted on'), when),
      h('div', { class: 'acts' }, h('button', { class: 'btn big', type: 'button', onclick: function () { var v = when.value || iso(today); st.plants[p.id] = { on: v, water: x ? x.water : v < iso(today) ? iso(today) : v }; save(); draw(); packs(); one.close(); S.blip(520, 90, 'sine'); S.toast(x ? 'Date saved' : p.name + ' planted'); bed.scrollIntoView({ block: 'center', behavior: F.motion.reduced() ? 'auto' : 'smooth' }); } }, x ? 'Save the date' : 'Plant it'), x ? h('button', { class: 'btn alt big', type: 'button', onclick: function () { delete st.plants[p.id]; save(); draw(); packs(); one.close(); S.toast(p.name + ' removed', function () { st.plants[p.id] = x; save(); draw(); packs(); }); } }, 'Pull it up') : null)].forEach(function (n) { one.body.appendChild(n); }); one.open();
  }
  var grid = h('ul', { class: 'gk' }), only = false, seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Which packets' }, [['All packets', false], ['Plant now', true]].map(function (o) { return h('button', { type: 'button', 'aria-pressed': String(o[1] === only), onclick: function (e) { only = o[1]; [].forEach.call(seg.children, function (b) { b.setAttribute('aria-pressed', String(b === e.currentTarget)); }); packs(); } }, o[0]); }));
  var HUE = ['#ff8fae', '#ffd23f', '#8fd6f5', '#a5e06e', '#c9b8ff', '#ffb27a'];
  function packs() { grid.textContent = ''; G.map(function (p, i) { return { p: p, i: i, w: G.when(p, frost(), today) }; }).filter(function (x) { return !only || x.w.go; }).sort(function (a, b) { return b.w.go - a.w.go || (a.w.at || 0) - (b.w.at || 0); }).forEach(function (x) { grid.appendChild(h('li', null, S.raw('button', { type: 'button', class: 'pk', style: { '--c': HUE[x.i % 6] }, onclick: function () { open(x.p); } }, '<span class="pk-a">' + A(x.p.art) + '</span><b>' + x.p.name + '</b><small class="' + (x.w.go ? 'is-go' : '') + '">' + x.w.text + '</small>' + (st.plants[x.p.id] ? '<em>In your bed</em>' : '')))); }); }

  /* ---------- the year at a glance ---------- */
  var cal = h('div', { class: 'gy', tabindex: '0', role: 'group', 'aria-label': 'Planting calendar, scrolls sideways' });
  function year() { var f = frost(), y0 = new Date(f.getFullYear(), 0, 1), len = 304, pos = function (w) { return F.util.clamp((days(y0, f) + w * 7) / len * 100, 0, 100); }; cal.innerHTML = '<div class="gy-m"><span></span><div>' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'].map(function (m) { return '<b>' + m + '</b>'; }).join('') + '</div></div>' + G.filter(function (p) { return p.id !== 'pot'; }).map(function (p) { var o = pos(p.out), e = pos(p.end), a = p.inside ? pos(p.inside) : o, r0 = pos(p.out + p.days / 7), r1 = pos(p.end + p.days / 7 + 3), bar = function (c, l, r) { return r > l ? '<i class="' + c + '" style="left:' + l.toFixed(1) + '%;width:' + (r - l).toFixed(1) + '%"></i>' : ''; }; return '<div class="gy-r"><span>' + A(p.art, 'mini') + p.name + '</span><div>' + bar('in', a, o) + bar('out', o, e) + bar('up', Math.max(r0, e), r1) + '</div></div>'; }).join(''); }
  var fin = h('input', { type: 'date', id: 'frost', value: iso(frost()) }), fsay = h('p'); function fs() { fsay.textContent = st.set ? 'Every date on this page counts from here.' : 'April 15 is only a guess. Search your ZIP code and \u201clast frost date\u201d, then set it here.'; } fs();
  fin.addEventListener('change', function () { if (!fin.value) return; st.frost = fin.value.slice(5); st.set = true; save(); fs(); packs(); year(); S.toast('Dates updated'); });
  P.main.classList.add('wrap');
  [h('section', { class: 'gb-w' }, bed, say),
    h('section', { class: 'gf sheet-p' }, S.raw('span', { class: 'gf-a', 'aria-hidden': 'true' }, A('sun')), h('div', null, h('label', { for: 'frost' }, 'Your average last frost'), fsay), fin),
    h('section', null, h('div', { class: 'gk-h' }, h('h2', null, 'Seed packets'), seg), grid),
    h('section', null, h('h2', null, 'The growing year'), h('p', { class: 'gy-k' }, S.raw('span', null, '<i class="in"></i>Start indoors'), S.raw('span', null, '<i class="out"></i>Plant outside'), S.raw('span', null, '<i class="up"></i>Pick or enjoy')), cal),
    h('section', { class: 'gn sheet-p' }, S.raw('span', { 'aria-hidden': 'true' }, A('boots')), h('div', null, h('h2', null, 'Need pots, seeds or gloves?'), h('p', null, 'The shop has a soil calculator too.')), h('a', { class: 'btn', href: S.href('store') }, 'Open the shop'))].forEach(function (x) { P.main.appendChild(x); });
  draw(); packs(); year(); var ask = by(new URLSearchParams(location.search).get('plant')); if (ask) open(ask);
})();
