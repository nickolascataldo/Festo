/* FESTO MAP PAGE · FestoSummer.map(cfg): chips pick what shows, the list and the map stay in step, a card opens for one place.
   cfg = { data, page, look: { category: [small drawing, colour] }, name, route: [line, outline], dot }. Places come from the page's map-data.js; "Search this area" adds more from OpenStreetMap. ?cat=a,b ?near=me ?id=place */
FestoSummer.map = function (cfg) {
  'use strict';
  var F = Festo, h = F.dom.h, S = FestoSummer, SID = S.R.id || document.documentElement.getAttribute('data-season'), C = cfg.data, M = FestoMap._pure, P = S.page(Object.assign({ module: 'map', art: ['map'], credit: 'Map and nearby places \u00a9 OpenStreetMap contributors.' }, cfg.page));
  var LOOK = cfg.look, MI = 1.609344, calm = F.motion.reduced();
  var u = new URLSearchParams(location.search), by = {}; C.categories.forEach(function (c) { by[c.id] = c; });
  var want = (u.get('cat') || '').split(',').filter(function (c) { return by[c]; }), on = want.slice(), extra = [], here = null, sel = null, q = '', within = 0, onlySaved = false, mode = 'car', route = null, KEY = C.storageKey + '_saved', saved = F.store.get(KEY, []);

  /* ---------- layout ---------- */
  var box = h('input', { type: 'search', placeholder: 'Place, city or ZIP', 'aria-label': 'Search places or a city', autocomplete: 'off' }), towns = h('div', { class: 'hits', hidden: true }), find = h('div', { class: 'search mp-find' }, S.raw('span', { class: 'search-i' }, S.line('find')), box, towns);
  var me = S.raw('button', { class: 'btn mp-me', type: 'button', onclick: locate }, S.line('here') + '<span>Near me</span>');
  var chips = h('div', { class: 'mp-chips', role: 'group', 'aria-label': 'What to show' }), far = h('select', { class: 'pick-s', 'aria-label': 'Distance' }, [['0', 'Any distance'], ['10', 'Within 10 miles'], ['25', 'Within 25 miles'], ['50', 'Within 50 miles'], ['100', 'Within 100 miles']].map(function (o) { return h('option', { value: o[0] }, o[1]); }));
  var farOut = null; if (cfg.slider) { far = h('input', { type: 'range', min: '5', max: '105', step: '5', value: '105', 'aria-label': 'Max distance in miles' }); farOut = h('output', null, 'Any'); }
  var count = h('p', { class: 'mp-count', role: 'status' }), list = h('ul', { class: 'mp-list' }), el = h('div', { class: 'mp-map', role: 'region', 'aria-label': cfg.name }), card = h('article', { class: 'mp-card', hidden: true }), note = h('p', { class: 'mp-note', role: 'status', hidden: true });
  var area = S.raw('button', { class: 'btn mp-area', type: 'button', onclick: function () { search(); } }, S.line('find') + '<span>Search this area</span>');
    P.main.appendChild(h('div', { class: 'mp' }, h('section', { class: 'mp-side', 'aria-label': 'Places' }, h('div', { class: 'mp-bar' }, find, me), chips, cfg.slider ? h('div', { class: 'mp-far' }, h('b', null, 'Max distance'), farOut, far) : null, cfg.google ? h('details', { class: 'mp-g' }, h('summary', null, 'Hours and more places on Google Maps'), h('div', null, C.categories.filter(function (c) { return cfg.google[c.id]; }).map(function (c) { return h('a', { href: '#', target: '_blank', rel: 'noopener', onclick: function (e) { var m = map ? map.getCenter() : { lat: here.lat, lng: here.lon }, z = map ? Math.max(9, Math.min(13, map.getZoom())) : 10, near = here && here.source !== 'default' && (!map || map.getZoom() < 7); e.currentTarget.href = 'https://www.google.com/maps/search/' + encodeURIComponent(cfg.google[c.id]) + '/@' + (near ? here.lat.toFixed(4) + ',' + here.lon.toFixed(4) : m.lat.toFixed(4) + ',' + m.lng.toFixed(4)) + ',' + z + 'z'; } }, c.label); }))) : null, h('div', { class: 'mp-head' }, count, cfg.slider ? null : far), list), h('div', { class: 'mp-stage' }, el, area, note, card)));

  /* ---------- map ---------- */
  var map = null, pins, line, dot, mark = {};
  if (window.L && L.map) {
    map = L.map(el, { zoomControl: false, minZoom: 3, worldCopyJump: true }).setView([38.2, -96], innerWidth < 760 ? 3 : 4); L.control.zoom({ position: 'topright' }).addTo(map);
    var bad = 0; L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '\u00a9 <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }).on('tileerror', function () { if (++bad === 6) say('Map pictures aren\u2019t loading. The list still works.'); }).addTo(map);
    pins = L.layerGroup().addTo(map); line = L.layerGroup().addTo(map); if (window.ResizeObserver) new ResizeObserver(function () { map.invalidateSize(); }).observe(el);
  } else { el.appendChild(h('p', { class: 'mp-off' }, 'The map couldn\u2019t load. Check your connection. The list still works.')); area.hidden = true; }
  function icon(p, big) { var k = LOOK[p.cat]; return L.divIcon({ className: '', html: '<span class="mk' + (big ? ' on' : '') + '" style="--c:' + k[1] + '">' + S.mini(k[0]) + '</span>', iconSize: [46, 54], iconAnchor: [23, 52] }); }
  var nt; function say(t, stay) { note.textContent = t || ''; note.hidden = !t; clearTimeout(nt); if (t && !stay) nt = setTimeout(function () { note.hidden = true; }, 6500); }

  /* ---------- data ---------- */
  function all() { return C.places.concat(extra); }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function get(id) { return all().filter(function (p) { return p.id === id; })[0]; }
  function miles(p) { return here ? F.geo.haversine(here, p) / MI : null; }
  function mi(p) { var d = miles(p); return d == null ? '' : (d < 10 ? d.toFixed(1) : Math.round(d).toLocaleString('en-US')) + ' mi'; }
  function shown() {
    var t = q.toLowerCase(); return all().filter(function (p) { return (!on.length || on.indexOf(p.cat) >= 0) && (!onlySaved || saved.indexOf(p.id) >= 0) && (!within || miles(p) <= within) && (!t || (p.name + ' ' + (p.address || '') + ' ' + (p.desc || '')).toLowerCase().indexOf(t) >= 0); }).sort(function (a, b) { return miles(a) - miles(b); });
  }
  function drawChips() {
    chips.textContent = ''; chips.appendChild(h('button', { class: 'chip', type: 'button', 'aria-pressed': String(!on.length && !onlySaved), onclick: function () { on = []; onlySaved = false; draw(true); } }, h('span', null, 'Everything')));
    C.categories.forEach(function (c) { var k = LOOK[c.id], yes = on.indexOf(c.id) >= 0; chips.appendChild(S.raw('button', { class: 'chip', type: 'button', 'aria-pressed': String(yes), style: { '--c': k[1] }, onclick: function () { var i = on.indexOf(c.id); if (i < 0) on.push(c.id); else on.splice(i, 1); draw(true); } }, (cfg.thumb ? '<img src="' + cfg.thumb(c.id) + '" alt="" width="56" height="56">' : S.mini(k[0])) + '<span>' + F.dom.esc(c.label) + (cfg.counts ? '<small>' + plural(all().filter(function (p) { return p.cat === c.id && (!within || miles(p) <= within); }).length, 'place') + '</small>' : '') + '</span>')); });
    chips.appendChild(S.raw('button', { class: 'chip', type: 'button', 'aria-pressed': String(onlySaved), onclick: function () { onlySaved = !onlySaved; draw(true); } }, S.line('heart') + '<span>Saved' + (saved.length ? ' (' + saved.length + ')' : '') + '</span>'));
  }
  function draw(fit) {
    var l = shown(); drawChips(); count.textContent = l.length + (l.length === 1 ? ' place' : ' places') + (here && here.label && here.source !== 'default' ? ' from ' + (here.label === 'Your location' ? 'you' : here.label) : ''); list.textContent = '';
    if (!l.length) list.appendChild(h('li', { class: 'none' }, h('b', null, onlySaved ? 'Nothing saved yet' : 'Nothing here yet'), h('p', null, onlySaved ? 'Open a place and tap the heart to keep it.' : 'Move the map to where you\u2019re going, then search that area.'), onlySaved ? null : h('button', { class: 'btn', type: 'button', onclick: function () { search(); } }, 'Search this area')));
    l.slice(0, 80).forEach(function (p) { var k = LOOK[p.cat]; list.appendChild(h('li', null, h('button', { type: 'button', class: 'mp-row', 'aria-current': sel === p.id ? 'true' : null, onclick: function () { pick(p.id, true); } }, S.raw('span', { class: 'mp-i', style: { '--c': k[1] } }, S.mini(k[0])), h('span', { class: 'mp-t' }, h('b', null, p.name), h('small', null, p.address || by[p.cat].label)), h('span', { class: 'mi' }, mi(p))))); });
    if (!map) return; pins.clearLayers(); mark = {}; l.forEach(function (p) { mark[p.id] = L.marker([p.lat, p.lon], { icon: icon(p, sel === p.id), title: p.name, alt: p.name, riseOnHover: true, zIndexOffset: sel === p.id ? 900 : 0 }).on('click', function () { pick(p.id); }).addTo(pins); });
    if (fit && l.length) { var near = l.filter(function (p) { return p.lon > -130; }), use = near.length ? near : l; map.fitBounds(L.latLngBounds(use.map(function (p) { return [p.lat, p.lon]; })).pad(.12), { maxZoom: 12, animate: !calm }); }
  }

  /* ---------- one place ---------- */
  function pick(id, go) {
    var old = sel; sel = id; if (route && route.id !== id) { route = null; if (line) line.clearLayers(); }
    [old, id].forEach(function (x) { var p = x && get(x); if (map && p && mark[x]) { mark[x].setIcon(icon(p, x === sel)); mark[x].setZIndexOffset(x === sel ? 900 : 0); } });
    list.querySelectorAll('.mp-row').forEach(function (b) { b.removeAttribute('aria-current'); }); var p = id && get(id), i = p ? shown().indexOf(p) : -1, row = i >= 0 && list.children[i]; if (row) row.firstChild.setAttribute('aria-current', 'true');
    if (p && map && go) { map.flyTo([p.lat, p.lon], Math.max(map.getZoom(), 12), { animate: !calm, duration: .9 }); if (innerWidth < 760) el.parentNode.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }); }
    drawCard();
  }
  function drawCard() {
    var p = sel && get(sel); card.hidden = !p; card.textContent = ''; if (!p) return;
    var k = LOOK[p.cat], L2 = M.dirLinks(p, here && here.source !== 'default' ? here : null), yes = saved.indexOf(p.id) >= 0, heart = S.raw('button', { class: 'ico', type: 'button', 'aria-pressed': String(yes), 'aria-label': (yes ? 'Remove ' : 'Save ') + p.name, onclick: function () { var i = saved.indexOf(p.id); if (i < 0) saved.push(p.id); else saved.splice(i, 1); F.store.set(KEY, saved); if (p.source === 'osm') keep(); S.toast(i < 0 ? 'Saved' : 'Removed'); draw(); drawCard(); } }, S.line('heart'));
    [h('div', { class: 'mp-art', style: { '--c': k[1] } }, cfg.photo ? h('img', { src: cfg.photo(p), alt: '', width: 400, height: 200 }) : S.raw('span', null, S.mini(k[0])), S.raw('button', { class: 'ico mp-x', type: 'button', 'aria-label': 'Close', onclick: function () { pick(null); } }, S.line('close'))),
      h('div', { class: 'mp-b' }, h('h2', null, p.name), h('p', { class: 'mp-w' }, [p.address, here ? mi(p) + ' away' : ''].filter(Boolean).join(' \u00b7 ')), p.desc ? h('p', null, p.desc) : null, p.note ? h('p', { class: 'mp-tip' }, p.note) : null,
        h('div', { class: 'seg', role: 'group', 'aria-label': 'Travel by' }, [['walk', 'Walk'], ['bike', 'Bike'], ['car', 'Drive']].map(function (m) { return h('button', { type: 'button', 'aria-pressed': String(mode === m[0]), onclick: function () { mode = m[0]; if (route) go(p); else drawCard(); } }, m[1]); })),
        route ? h('p', { class: 'mp-w' }, (route.sec ? M.fmtDur(route.sec) + ' \u00b7 ' : 'Straight line: ') + Math.round(route.km / MI * 10) / 10 + ' miles') : null,
        h('div', { class: 'acts' }, h('button', { class: 'btn', type: 'button', onclick: function () { go(p); } }, 'Show the route'), h('a', { class: 'btn alt', href: L2.google, target: '_blank', rel: 'noopener' }, 'Google Maps'), p.url && /^https?:/i.test(p.url) ? h('a', { class: 'btn alt', href: p.url, target: '_blank', rel: 'noopener' }, 'Website') : null, heart))].forEach(function (n) { card.appendChild(n); });
  }
  /* a saved OpenStreetMap place has to survive a reload, so its details are stored too */
  function keep() { F.store.set(C.storageKey + '_places', extra.filter(function (p) { return saved.indexOf(p.id) >= 0; })); }
  extra = (F.store.get(C.storageKey + '_places', []) || []).filter(function (p) { return p && by[p.cat] && saved.indexOf(p.id) >= 0; });

  function go(p) {
    if (!here || here.source === 'default') { say('Finding you first\u2026', true); F.geo.get({ ask: true, season: SID }).then(function (l) { if (l.source === 'device') { origin(l); go(p); } else say('Type your city in the search box, then try the route again.'); }); return; }
    var way = { walk: 'routed-foot', bike: 'routed-bike', car: 'routed-car' }[mode]; say('Finding a route\u2026', true);
    F.net.json('https://routing.openstreetmap.de/' + way + '/route/v1/driving/' + here.lon + ',' + here.lat + ';' + p.lon + ',' + p.lat + '?overview=full&geometries=geojson', { timeoutMs: 9000, retries: 0 }).then(function (d) {
      var r = d.routes[0]; if (sel !== p.id) return; route = { id: p.id, km: r.distance / 1000, sec: r.duration }; say(''); if (map) { line.clearLayers(); L.geoJSON(r.geometry, { style: { color: cfg.route[1], weight: 10 } }).addTo(line); var a = L.geoJSON(r.geometry, { style: { color: cfg.route[0], weight: 5 } }).addTo(line); var wide = el.clientWidth > 700; map.invalidateSize(); map.fitBounds(a.getBounds(), { paddingTopLeft: [wide ? 450 : 40, 80], paddingBottomRight: [70, wide ? 60 : 250], maxZoom: 16, animate: false }); } drawCard();
    }).catch(function () { if (sel !== p.id) return; route = { id: p.id, km: F.geo.haversine(here, p), sec: 0 }; say('No route right now. Google Maps has full directions.'); drawCard(); });
  }
  function origin(l) { here = l; if (map) { if (dot) map.removeLayer(dot); dot = null; if (l.source !== 'default') dot = L.circleMarker([l.lat, l.lon], { radius: 10, color: '#0f3546', weight: 4, fillColor: '#ffd23f', fillOpacity: 1 }).addTo(map).bindTooltip('You start here'); } }
  function locate() { say('Finding you\u2026', true); return F.geo.get({ ask: true, season: SID }).then(function (l) { if (l.source !== 'device') { say('Your browser didn\u2019t share a location. Type your city instead.'); return false; } origin(l); if (map) map.setView([l.lat, l.lon], 11); say(''); draw(); return true; }); }

  /* ---------- OpenStreetMap search ---------- */
  function search() {
    var c = map ? map.getCenter() : { lat: here.lat, lng: here.lon }, r = 12; if (map) { var b = map.getBounds(); r = Math.min(20, Math.max(3, F.geo.haversine({ lat: b.getNorth(), lon: c.lng }, { lat: b.getSouth(), lon: c.lng }) / MI / 2)); }
    if (map && map.getZoom() < 8) { map.setZoom(10); say('Zoomed in. Move to the right spot and search again.'); return; }
    var cats = C.categories.filter(function (x) { return !on.length || on.indexOf(x.id) >= 0; }), body = new URLSearchParams({ data: M.buildOverpass(cats, M.bboxFor(c.lat, c.lng, r), 120) }), urls = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
    area.disabled = true; say('Searching here. It can take half a minute.', true);
    urls.reduce(function (p, url) { return p.catch(function () { return F.net.json(url, { method: 'POST', body: body, timeoutMs: 28000, retries: 0 }); }); }, Promise.reject()).then(function (d) {
      var have = {}, n = 0; extra.forEach(function (p) { have[p.id] = 1; }); near(M.parseOverpass(d, cats), c).forEach(function (p) { if (!have[p.id]) { have[p.id] = 1; extra.push(p); n++; } }); area.disabled = false; onlySaved = false; draw(); say(n ? 'Added ' + n + ' places. Check hours before you go.' : 'Nothing new here. Try zooming out or moving the map.');
    }, function () { if (!cfg.names) { area.disabled = false; say('The place search is busy. Try again in a minute.'); return; } byName(cats, c, r); });
  }

  /* cfg.cap: keep only the closest few of each kind, so one kind can't bury the rest. Places with no name of their own are left out. */
  function near(l, c) { if (!cfg.cap) return l; var n = {}, o = { lat: c.lat, lon: c.lng }; return l.filter(function (p) { return !C.categories.some(function (x) { return x.label === p.name; }); }).sort(function (a, b) { return F.geo.haversine(o, a) - F.geo.haversine(o, b); }).filter(function (p) { n[p.cat] = (n[p.cat] || 0) + 1; return n[p.cat] <= cfg.cap; }); }

  /* the area search is sometimes overloaded, so ask OpenStreetMap's name search instead, one category a second as its rules ask */
  function byName(cats, c, r) {
    var b = M.bboxFor(c.lat, c.lng, r * 1.6), jobs = cats.filter(function (x) { return cfg.names[x.id]; }), n = 0, bad = 0, i = 0;
    (function next() {
      if (i >= jobs.length) { area.disabled = false; draw(); say(bad === jobs.length ? 'The place search is busy. Use the Google Maps links in the list.' : n ? 'Added ' + n + ' places. Check hours before you go.' : 'Nothing new here. The Google Maps links in the list show more.'); return; }
      var x = jobs[i++]; say('Looking for ' + x.label.toLowerCase() + '\u2026', true);
      F.net.json('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=15&bounded=1&extratags=1&addressdetails=1&q=' + encodeURIComponent(cfg.names[x.id]) + '&viewbox=' + [b.w, b.n, b.e, b.s].map(function (v) { return v.toFixed(3); }).join(','), { timeoutMs: 9000, retries: 0 }).then(function (d) {
        d.forEach(function (p) { var id = 'osm-' + p.osm_type + '-' + p.osm_id; if (!p.name || p.category === 'highway' || get(id) || /^rink\s*\w+$/i.test(p.name)) return; var a = p.address || {}, t = p.extratags || {}; extra.push({ id: id, cat: x.id, name: p.name, lat: +p.lat, lon: +p.lon, address: [a.road, a.city || a.town || a.village].filter(Boolean).join(', '), desc: t.opening_hours ? 'Hours: ' + t.opening_hours : '', url: t.website || '', source: 'osm' }); n++; }); draw();
      }, function () { bad++; }).then(function () { setTimeout(next, 1100); });
    })();
  }

  /* ---------- search box ---------- */
  box.addEventListener('input', F.dom.debounce(function () {
    q = box.value.trim(); draw(); towns.textContent = ''; towns.hidden = true; if (q.length < 3) return; var asked = q;
    F.geo.search(q).then(function (l) { if (asked !== q) return; l.slice(0, 4).forEach(function (x) { towns.appendChild(h('button', { type: 'button', onclick: function () { box.value = q = ''; towns.hidden = true; F.geo.save(x); origin(Object.assign({ source: 'saved' }, x)); if (map) map.setView([x.lat, x.lon], 11); draw(); } }, 'Go to ' + x.label)); }); towns.hidden = !towns.children.length; }, function () {});
  }, 260)); find.addEventListener('focusout', function (e) { if (!find.contains(e.relatedTarget)) towns.hidden = true; });
  far.addEventListener('change', function () { within = cfg.slider && +far.value > 100 ? 0 : +far.value; if (farOut) farOut.textContent = within ? within + ' mi' : 'Any'; if (within && here.source === 'default') say('Distances start from ' + here.label + '. Tap Near me to use yours.'); draw(true); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sel) pick(null); });

  F.geo.get({ season: SID }).then(function (l) {
    origin(l); draw(want.length > 0); var id = u.get('id'); if (id && get(id)) pick(id, true);
    else if (u.get('near') === 'me') locate().then(function (ok) { if (ok) search(); }); else if (cfg.auto && l.source !== 'default' && map) { map.setView([l.lat, l.lon], 10); search(); }
  });
};
