/* FESTO SHOP · departments, product cards that open real listings on Amazon and other shops, saved items and one shopping list. Used by the Christmas and Halloween shops.
   Money: put your Amazon Associates tag in Festo.config.affiliate.amazonTag (shared/festo-core.js) and every Amazon button carries it.
   To link one exact product, add asin: 'B0...' to it in that season's store-data.js. #decor, #crafts and so on open a department.
   FestoShop({ data, photo, h1, find, bag, dept: {id: [photo, line, button]}, names: {id: long title}, short: {id: tile label}, kits: [[title, line, [ids], photo]], featured: [ids], featuredTitle, kitsTitle, extra(api) }) */
window.FestoShop = function (cfg) {
  'use strict';
  var F = Festo, h = F.dom.h, S = FestoSummer, Ph = cfg.photo, C = cfg.data, K = C.storageKey, TAG = F.config.affiliate.amazonTag;
  var P = S.page({ module: 'store', bare: true, credit: (TAG ? 'As an Amazon Associate, Festo earns from qualifying purchases. ' : '') + 'Shops sell and ship every item. Photos show the kind of thing you\u2019ll find, not one exact product.' });
  var COST = ['', 'Usually under $25', 'Usually $25 to $60', 'Usually over $60'], SHOP = { etsy: 'Etsy', target: 'Target', walmart: 'Walmart' }, wish = F.store.get(K + '_wish', []) || [], list = F.store.get(K + '_list', []) || [], by = {}, cat = {}, st = { cat: '', q: '', tier: 0, saved: false };
  C.items.forEach(function (x) { by[x.id] = x; }); C.categories.forEach(function (c) { cat[c.id] = c; });
  var DEPT = cfg.dept, KITS = cfg.kits;
  function amazon(x) { return x.asin ? 'https://www.amazon.com/dp/' + x.asin + (TAG ? '?tag=' + encodeURIComponent(TAG) : '') : F.links.search('amazon', x.q); }
  function save() { F.store.set(K + '_wish', wish); F.store.set(K + '_list', list); bag(); }
  function flip(a, id) { var i = a.indexOf(id); if (i < 0) a.push(id); else a.splice(i, 1); save(); return i < 0; }
  function buy(x, cls) { return h('a', { class: 'btn ' + (cls || ''), href: amazon(x), target: '_blank', rel: 'noopener sponsored', 'aria-label': 'Shop on Amazon: ' + x.title }, 'Shop on Amazon'); }

  /* ---------- header ---------- */
  var box = h('input', { type: 'search', placeholder: cfg.find, 'aria-label': 'Search the shop', autocomplete: 'off' }), bagB = h('button', { class: 'ms-bag', type: 'button', onclick: function () { showList(); lst.open(); } });
  function bag() { bagB.innerHTML = S.ico(cfg.bag) + '<b>' + list.length + '</b>'; bagB.setAttribute('aria-label', 'Shopping list, ' + list.length + (list.length === 1 ? ' thing' : ' things')); }
  P.main.appendChild(h('header', { class: 'ms-head' }, h('div', { class: 'ms-in' }, h('h1', null, cfg.h1), bagB, h('div', { class: 'ms-find' }, S.raw('span', null, S.line('find')), box))));

  /* ---------- front page ---------- */
  function heart(x) { var on = wish.indexOf(x.id) >= 0; return S.raw('button', { class: 'ms-heart', type: 'button', 'aria-pressed': String(on), 'aria-label': (on ? 'Remove ' : 'Save ') + x.title, onclick: function (e) { var b = e.currentTarget, y = flip(wish, x.id); b.setAttribute('aria-pressed', String(y)); S.toast(y ? 'Saved to your wishlist' : 'Removed'); if (st.saved) draw(); } }, S.line('heart')); }
  function card(x) { return h('article', { class: 'ms-card' }, h('button', { class: 'ms-pic', type: 'button', 'aria-label': 'See ' + x.title, onclick: function () { open(x); } }, Ph.img(x.id, 340, 280)), heart(x), h('div', { class: 'ms-t' }, h('h3', null, x.title), h('p', null, x.blurb), h('small', null, COST[x.tier])), buy(x)); }
  var front = h('div', { class: 'ms-front' },
    h('section', null, h('h2', null, 'Explore categories'), h('div', { class: 'ms-cats' }, C.categories.map(function (c) { var d = DEPT[c.id]; return h('button', { class: 'ms-cat', type: 'button', onclick: function () { go(c.id, true); } }, Ph.img(d[0], 420, 460, { loading: 'eager' }), h('span', null, h('b', null, (cfg.short || {})[c.id] || c.label), h('small', null, d[1]), h('em', null, d[2]))); }))),
    h('section', null, h('h2', null, cfg.featuredTitle), h('div', { class: 'ms-row', tabindex: '0', role: 'group', 'aria-label': cfg.featuredTitle }, cfg.featured.map(function (i) { return card(by[i]); }))),
    h('section', { class: 'ms-kits' }, h('h2', null, cfg.kitsTitle), h('div', null, KITS.map(function (k) { return h('article', null, Ph.img(k[3], 420, 240), h('h3', null, k[0]), h('p', null, k[1]), h('ul', null, k[2].map(function (i) { return h('li', null, by[i].title); })), h('button', { class: 'btn green', type: 'button', onclick: function () { var old = list.slice(); k[2].forEach(function (i) { if (list.indexOf(i) < 0) list.push(i); }); save(); S.toast(list.length === old.length ? 'Already on your list' : 'Added to your shopping list', function () { list = old; save(); }); } }, 'Add all to my list')); }))), cfg.extra({ items: C.items, by: by, open: open, list: function (id) { if (list.indexOf(id) < 0) { list.push(id); save(); } } }));

  /* ---------- a department ---------- */
  var title = h('h2', { tabindex: '-1' }), num = h('span', { role: 'status' }), grid = h('div', { class: 'ms-grid' }), tiers = h('select', { class: 'pick-s', 'aria-label': 'Price' }, ['Any price'].concat(COST.slice(1)).map(function (t, i) { return h('option', { value: String(i) }, t); }));
  var tabs = h('div', { class: 'ms-tabs', role: 'group', 'aria-label': 'Department' }), aisle = h('section', { class: 'ms-aisle', hidden: true }, S.raw('button', { class: 'ms-back', type: 'button', onclick: function () { box.value = ''; st = { cat: '', q: '', tier: 0, saved: false }; tiers.value = '0'; go('', true); } }, '<span aria-hidden="true">\u2039</span> Shop'), h('div', { class: 'ms-ah' }, title, num, tiers), tabs, grid);
  function draw() {
    var t = st.q.trim().toLowerCase(), shop = !!(st.all || st.cat || t || st.saved || st.tier); front.hidden = shop; aisle.hidden = !shop; if (!shop) return;
    var l = C.items.filter(function (x) { return (!st.cat || x.cat === st.cat) && (!st.saved || wish.indexOf(x.id) >= 0) && (!st.tier || x.tier === st.tier) && (!t || (x.title + ' ' + x.blurb + ' ' + x.tags.join(' ')).toLowerCase().indexOf(t) >= 0); });
    title.textContent = st.saved ? 'Wishlist' : st.cat ? cfg.names[st.cat] : t ? 'Results' : 'Everything'; num.textContent = l.length + (l.length === 1 ? ' item' : ' items');
    tabs.textContent = ''; [['', 'All']].concat(C.categories.map(function (c) { return [c.id, c.label]; })).forEach(function (c) { tabs.appendChild(h('button', { type: 'button', 'aria-pressed': String(!st.saved && st.cat === c[0]), onclick: function () { st.saved = false; st.all = !c[0]; go(c[0]); } }, c[1])); });
    tabs.appendChild(h('button', { type: 'button', 'aria-pressed': String(st.saved), onclick: function () { st.saved = !st.saved; if (st.saved) st.cat = ''; draw(); } }, 'Wishlist' + (wish.length ? ' (' + wish.length + ')' : '')));
    fill(l);
  }
  function fill(l) { grid.textContent = ''; l.forEach(function (x) { grid.appendChild(card(x)); }); if (!l.length) grid.appendChild(h('div', { class: 'ms-none' }, h('h3', null, st.saved ? 'Nothing saved yet' : 'Nothing matches'), h('p', null, st.saved ? 'Tap the heart on anything you like.' : 'Try another word, or a different price.'))); }
  function go(c, move) { st.cat = c; if (c) st.saved = false; try { history.replaceState(null, '', location.pathname + location.search + (c ? '#' + c : '')); } catch (e) { /* file:// */ } draw(); if (move) scrollTo({ top: 0, behavior: F.motion.reduced() ? 'auto' : 'instant' }); }

  /* ---------- one product ---------- */
  var one = S.sheet('Product'); one.body.classList.add('ms-one');
  function open(x) {
    one.body.textContent = ''; var l = list.indexOf(x.id) >= 0, like = C.items.filter(function (y) { return y !== x; }).map(function (y) { return [y, y.tags.filter(function (t) { return x.tags.indexOf(t) >= 0; }).length + (y.cat === x.cat ? .5 : 0)]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 4), put = h('button', { class: 'btn alt', type: 'button', 'aria-pressed': String(l), onclick: function () { var y = flip(list, x.id); put.textContent = y ? 'On your list' : 'Add to list'; put.setAttribute('aria-pressed', String(y)); S.toast(y ? 'Added to your shopping list' : 'Removed'); } }, l ? 'On your list' : 'Add to list');
    [h('div', { class: 'ms-hero' }, Ph.img(x.id, 760, 400, { loading: 'eager' })), h('div', { class: 'ms-ob' }, h('h2', null, x.title), h('p', { class: 'ms-cost' }, COST[x.tier]), h('p', null, x.blurb), h('div', { class: 'ms-buy' }, buy(x, 'big'), put, heart(x)),
      h('p', { class: 'ms-alt' }, 'Also at ', Object.keys(SHOP).map(function (r) { return h('a', { href: F.links.search(r, x.q), target: '_blank', rel: 'noopener' }, SHOP[r]); })), h('h3', null, 'Goes well with'), h('div', { class: 'ms-like' }, like.map(function (y) { return h('button', { type: 'button', onclick: function () { open(y[0]); } }, Ph.img(y[0].id, 170, 130), h('b', null, y[0].title)); })))].forEach(function (n) { one.body.appendChild(n); }); one.open();
  }

  /* ---------- shopping list ---------- */
  var lst = S.sheet('Shopping list');
  function showList() {
    lst.body.textContent = ''; lst.body.appendChild(h('h2', null, 'My shopping list')); if (!list.length) { lst.body.appendChild(h('p', null, 'Empty so far. Open anything in the shop and tap Add to list.')); return; }
    lst.body.appendChild(h('ul', { class: 'ms-list' }, list.map(function (id) { return by[id]; }).filter(Boolean).map(function (x) { return h('li', null, Ph.img(x.id, 72, 72), h('span', null, h('b', null, x.title), h('small', null, COST[x.tier])), buy(x), S.raw('button', { class: 'ico', type: 'button', 'aria-label': 'Remove ' + x.title, onclick: function () { flip(list, x.id); showList(); } }, S.line('close'))); })));
    lst.body.appendChild(h('div', { class: 'acts' }, h('button', { class: 'btn alt', type: 'button', onclick: function () { var t = list.map(function (id) { return by[id] ? '\u2022 ' + by[id].title : ''; }).filter(Boolean).join('\n'); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { S.toast('List copied'); }, function () { S.toast('Your browser blocked copying.'); }); } }, 'Copy the list'), h('button', { class: 'btn alt', type: 'button', onclick: function () { var old = list; list = []; save(); showList(); S.toast('List cleared', function () { list = old; save(); showList(); }); } }, 'Clear it')));
  }

  P.main.appendChild(h('div', { class: 'ms-body' }, front, aisle)); bag();
  box.addEventListener('input', F.dom.debounce(function () { st.q = box.value; if (st.q.trim() && st.cat) { st.saved = false; go(''); } else draw(); }, 140)); tiers.addEventListener('change', function () { st.tier = +tiers.value; draw(); });
  function hash() { var c = location.hash.slice(1); return cat[c] ? c : ''; } addEventListener('hashchange', function () { if (hash() !== st.cat) go(hash()); }); st.cat = hash(); draw();
};
