/* ==========================================================================
   FestoCatalog: the one engine behind all eight film and book lists.

   FestoCatalog.mount(main, {
     kind: 'movie' | 'book', data: [...],
     keys: { saved, liked, seen, taste },            // localStorage names, so lists saved on the old pages still load
     savedName: 'My watchlist',
     order: [4, 10, ...],                            // category numbers to show first (optional)
     groups: [{ label, cats: [4, 6] }],              // hand-made filters (optional)
     prefer: ['spring-break', ...]                   // tags to offer as filters first (optional)
   })
   The page opens on rows, one per category. A search, a filter, a category or a sort switches it to one grid.
   State lives in the address (?q= &f= &cat= &sort=) so a view can be shared and the back button works.
   ========================================================================== */
(function (global) {
  'use strict';
  var F = global.Festo, V = global.FestoVault, h = F.dom.h;
  var ROW = 16, ROWS = 4, PAGE = 48;
  function icon(n, style) { return h('i', { class: 'fa-' + (style || 'solid') + ' fa-' + n, 'aria-hidden': 'true' }); }
  function catTitle(x) { return String(x.categoryLabel || x.category || 'More').replace(/^\d+\.\s*/, ''); }
  function catNum(x) { var m = /^(\d+)\./.exec(x.categoryLabel || ''); return m ? +m[1] : 999; }
  function fold(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2018\u2019]/g, '\'').toLowerCase(); }
  /* stored descriptions are cut at a fixed length: end on the last whole sentence */
  function tidy(s) { s = String(s || '').trim(); if (!s || /[.!?"\u201d)]$/.test(s)) return s; var i = s.lastIndexOf('. '); return i > 60 ? s.slice(0, i + 1) : s + '\u2026'; }
  function plural(n, one, many) { return n.toLocaleString('en-US') + ' ' + (n === 1 ? one : many); }

  function mount(root, cfg) {
    var book = cfg.kind === 'book', K = cfg.keys, one = book ? 'book' : 'film', many = book ? 'books' : 'films';
    var doneWord = book ? 'Read' : 'Watched';
    var all = V.dedupe(cfg.data);

    /* The same title can sit in two categories under two ids. twin[id] is the id the lists use for both. */
    var twin = {}, first = {}, byId = {};
    all.forEach(function (x) {
      var k = fold(x.title) + '|' + x.year; if (!(k in first)) first[k] = x.id; twin[x.id] = first[k]; byId[x.id] = x;
      if (!x.tags && x.category && !x.cast) { x.tags = {}; x.tags[x.category] = .8; }
      x._s = fold([x.title, x.author, x.year, (x.cast || []).join(' '), catTitle(x), Object.keys(x.tags || {}).join(' ').replace(/-/g, ' ')].join(' '));
    });
    function unique(list) { var seen = {}; return list.filter(function (x) { var t = twin[x.id]; if (seen[t]) return false; seen[t] = 1; return true; }); }
    var titles = unique(all);

    /* ---------- saved, liked, seen ---------- */
    function ids(k) { return F.store.get(K[k], []) || []; }
    function has(k, x) { return ids(k).some(function (i) { return twin[i] === twin[x.id]; }); }
    function toggle(k, x) {
      var on = has(k, x), list = ids(k).filter(function (i) { return twin[i] !== twin[x.id]; });
      if (!on) list.push(x.id); F.store.set(K[k], list); learn(x, on ? -3 : 3); return !on;
    }
    function listOf(k) { return unique(ids(k).map(function (i) { return byId[i]; }).filter(Boolean).reverse()); }

    /* what you open, save and like teaches the "For you" filter; it never leaves this browser */
    function traits(x) { var t = {}; if (x.tags) return x.tags; t[x.category] = .8; (x.cast || []).slice(0, 4).forEach(function (c) { t['cast:' + c] = .5; }); return t; }
    function learn(x, by) { var p = F.store.get(K.taste, {}) || {}, t = traits(x); Object.keys(t).forEach(function (k) { p[k] = (p[k] || 0) + (Number(t[k]) || .5) * by; }); F.store.set(K.taste, p); }
    function forYou() {
      var p = F.store.get(K.taste, {}) || {};
      return titles.map(function (x) { var t = traits(x), s = 0; Object.keys(t).forEach(function (k) { if (p[k]) s += (Number(t[k]) || .5) * p[k]; }); return { x: x, s: s }; })
        .filter(function (r) { return r.s > 0 && !has('seen', r.x); }).sort(function (a, b) { return b.s - a.s; }).slice(0, 48).map(function (r) { return r.x; });
    }

    /* ---------- categories and filters ---------- */
    var cats = [], catBy = {};
    all.forEach(function (x) { var t = catTitle(x), c = catBy[t]; if (!c) { c = catBy[t] = { title: t, n: catNum(x), items: [] }; cats.push(c); } c.items.push(x); });
    function rank(c) { var i = (cfg.order || []).indexOf(c.n); return i < 0 ? 100 + c.n : i; }
    cats.sort(function (a, b) { return rank(a) - rank(b); });

    var filters = [{ id: 'all', label: 'All' }, { id: 'saved', label: cfg.savedName, live: 'saved' }, { id: 'you', label: 'For you' }, { id: 'seen', label: doneWord, live: 'seen' }];
    if (cfg.groups) cfg.groups.forEach(function (g) { filters.push({ id: 'g:' + fold(g.label).replace(/[^a-z0-9]+/g, '-'), label: g.label, test: function (x) { return g.cats.indexOf(catNum(x)) >= 0; } }); });
    else V.tagPills(titles, { max: 8, minCount: 8, prefer: cfg.prefer }).forEach(function (p) { filters.push({ id: 't:' + p.key, label: p.label.charAt(0) + p.label.slice(1).toLowerCase(), test: function (x) { return x.tags && x.tags[p.key] >= .7; } }); });
    var filterBy = {}; filters.forEach(function (f) { filterBy[f.id] = f; });

    var SORTS = { pick: 'Our order', top: 'Highest rated', 'new': 'Newest first', old: 'Oldest first', az: 'A to Z' };
    var CMP = { top: function (a, b) { return (b.rating || 0) - (a.rating || 0); }, 'new': function (a, b) { return parseInt(b.year, 10) - parseInt(a.year, 10); }, old: function (a, b) { return parseInt(a.year, 10) - parseInt(b.year, 10); }, az: function (a, b) { return fold(a.title).replace(/^(the|an?) /, '').localeCompare(fold(b.title).replace(/^(the|an?) /, '')); } };

    /* ---------- state in the address ---------- */
    var st;
    function read() {
      var u = new URLSearchParams(location.search), f = u.get('f'), c = u.get('cat'), s = u.get('sort');
      st = { q: u.get('q') || '', f: filterBy[f] ? f : 'all', cat: catBy[c] ? c : '', sort: SORTS[s] ? s : 'pick' };
    }
    function write(push) {
      var u = new URLSearchParams(location.search); ['q', 'f', 'cat', 'sort'].forEach(function (k) { u.delete(k); });
      if (st.q) u.set('q', st.q); if (st.f !== 'all') u.set('f', st.f); if (st.cat) u.set('cat', st.cat); if (st.sort !== 'pick') u.set('sort', st.sort);
      var s = u.toString(); try { history[push ? 'pushState' : 'replaceState'](null, '', location.pathname + (s ? '?' + s : '')); } catch (e) { /* file:// in some browsers */ }
    }
    read();

    /* ---------- page ---------- */
    var input = h('input', { class: 'fx-input', id: 'catalogSearch', type: 'search', autocomplete: 'off', enterkeyhint: 'search', placeholder: book ? 'Title, author or mood' : 'Title, actor or year', 'aria-label': 'Search ' + many });
    var catSel = h('select', { class: 'fx-select', 'aria-label': 'Category' }, h('option', { value: '' }, 'All categories'), cats.map(function (c) { return h('option', { value: c.title }, c.title + ' (' + c.items.length + ')'); }));
    var sortSel = h('select', { class: 'fx-select', 'aria-label': 'Sort' }, Object.keys(SORTS).map(function (k) { return h('option', { value: k }, SORTS[k]); }));
    var pills = h('div', { class: 'ct-pills', role: 'group', 'aria-label': 'Filter ' + many });
    var spot = h('section', { class: 'ct-spot', 'aria-label': 'A ' + one + ' to try' });
    var head = h('div', { class: 'ct-head' }), out = h('div', { class: 'ct-out' }), end = h('div', { class: 'ct-end', 'aria-hidden': 'true' });
    root.classList.add('ct');
    [spot, h('div', { class: 'ct-bar' }, h('div', { class: 'fx-search ct-search' }, icon('magnifying-glass'), input), catSel, sortSel), pills, head, out, end,
      h('p', { class: 'ct-credit' }, book ? 'Covers from Open Library and Wikipedia. Descriptions from Wikipedia, CC BY-SA.' : 'Posters and descriptions from Wikipedia, CC BY-SA.')].forEach(function (n) { root.appendChild(n); });
    if (F.shell && F.shell.setAction) F.shell.setAction({ icon: 'magnifying-glass', label: 'Search', onclick: function () { input.focus(); input.scrollIntoView({ behavior: F.motion.reduced() ? 'auto' : 'smooth', block: 'center' }); } });

    function drawPills() {
      pills.textContent = '';
      filters.forEach(function (f) {
        pills.appendChild(h('button', { class: 'fx-pill' + (st.f === f.id ? ' is-active' : ''), type: 'button', 'aria-pressed': String(st.f === f.id), onclick: function () { st.f = f.id; if (f.id !== 'all') st.cat = ''; go(true); } },
          f.label + (f.live && ids(f.live).length ? ' (' + listOf(f.live).length + ')' : '')));
      });
    }

    /* ---------- a card ---------- */
    function cover(x) { var img = h('img', { alt: '', width: 256, height: 384 }), b = h('span', { class: 'ct-cover' }, img); global.FestoCovers.attach(img, x, cfg.kind); return b; }
    function mark(b, x) { var on = has('saved', x); b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', (on ? 'Remove ' : 'Save ') + x.title); b.textContent = ''; b.appendChild(icon('bookmark', on ? 'solid' : 'regular')); }
    function card(x) {
      var save = h('button', { class: 'ct-save', type: 'button', onclick: function () { saveIt(x); } }); mark(save, x);
      var c = h('article', { class: 'ct-card' + (has('seen', x) ? ' is-seen' : ''), 'data-t': twin[x.id] },
        h('button', { class: 'ct-open', type: 'button', onclick: function () { open(x); } }, cover(x),
          h('b', null, x.title), h('small', null, h('span', null, book ? x.author : x.year), x.rating ? h('span', { class: 'ct-star', 'aria-label': 'Rated ' + x.rating.toFixed(1) }, '\u2605 ' + x.rating.toFixed(1)) : null)), save);
      return c;
    }
    function refresh(x) {                                   /* one title changed: fix its cards in place, so nothing jumps */
      root.querySelectorAll('.ct-card[data-t="' + twin[x.id] + '"]').forEach(function (c) { mark(c.querySelector('.ct-save'), x); c.classList.toggle('is-seen', has('seen', x)); });
      drawPills(); if (spotX && twin[spotX.id] === twin[x.id]) drawSpotSave();
      if (st.f === 'saved' || st.f === 'seen') draw();
    }
    function saveIt(x) { var on = toggle('saved', x); refresh(x); F.ui.toast(on ? 'Saved to ' + cfg.savedName.replace(/^My/, 'my') : 'Removed from ' + cfg.savedName.replace(/^My/, 'my')); return on; }

    /* ---------- the pick at the top ---------- */
    var spotX = null, spotSave = h('button', { class: 'fx-btn fx-btn--ghost', type: 'button', onclick: function () { saveIt(spotX); } });
    var good = titles.filter(function (x) { return x.rating >= (book ? 4 : 7); }); if (good.length < 20) good = titles;
    function drawSpotSave() { var on = has('saved', spotX); spotSave.textContent = ''; spotSave.appendChild(icon('bookmark', on ? 'solid' : 'regular')); spotSave.appendChild(doc(on ? ' Saved' : ' Save')); spotSave.setAttribute('aria-pressed', String(on)); }
    function doc(s) { return document.createTextNode(s); }
    function drawSpot(x, again) {
      spotX = x; spot.textContent = '';
      var about = h('p', { class: 'ct-about' }, catTitle(x)), b = h('button', { class: 'fx-btn fx-btn--ghost', type: 'button', onclick: function () { drawSpot(another(), true); } }, 'Pick another');
      drawSpotSave();
      spot.appendChild(h('button', { class: 'ct-spot-pic', type: 'button', 'aria-label': 'Open ' + x.title, onclick: function () { open(x); } }, cover(x)));
      spot.appendChild(h('div', { class: 'ct-spot-t', 'aria-live': again ? 'polite' : null }, h('p', { class: 'ct-when' }, again ? 'How about this one?' : book ? 'Need something to read?' : 'Need a film for tonight?'), h('h2', null, x.title),
        h('p', { class: 'ct-facts' }, facts(x)), about, h('div', { class: 'ct-acts' }, h('button', { class: 'fx-btn', type: 'button', onclick: function () { open(x); } }, 'See details'), spotSave, b)));
      global.FestoCovers.resolve(x, cfg.kind, { overview: true }).then(function (i) { if (spotX === x && i.overview) about.textContent = tidy(i.overview); });
      if (again) b.focus();
    }
    function another() { var pool = good.filter(function (x) { return x !== spotX && !has('seen', x); }); if (!pool.length) pool = titles; return pool[Math.floor(Math.random() * pool.length)]; }
    function facts(x) { return [book ? x.author : null, x.year, book && x.pages ? x.pages + ' pages' : null, x.rating ? '\u2605 ' + x.rating.toFixed(1) : null].filter(Boolean).join('  \u00b7  '); }

    /* ---------- results ---------- */
    function found() {
      var q = fold(st.q).trim(), tag = q.charAt(0) === '#' ? q.slice(1).replace(/\s+/g, '-') : '', f = filterBy[st.f], list;
      if (st.f === 'saved' || st.f === 'seen') list = listOf(st.f); else if (st.f === 'you') list = forYou();
      else { list = st.cat ? catBy[st.cat].items : all; if (f.test) list = list.filter(f.test); list = unique(list); }
      if (st.cat && st.f !== 'all' && !f.test) list = list.filter(function (x) { return catTitle(x) === st.cat; });
      if (tag) list = list.filter(function (x) { return x.tags && x.tags[tag]; });
      else if (q) {
        var words = q.split(/\s+/); list = list.filter(function (x) { return words.every(function (w) { return x._s.indexOf(w) >= 0; }); });
        var score = function (x) { var t = fold(x.title); return t === q ? 0 : t.indexOf(q) === 0 ? 1 : t.indexOf(q) >= 0 ? 2 : 3; };
        list = list.map(function (x, i) { return { x: x, i: i, s: score(x) }; }).sort(function (a, b) { return a.s - b.s || a.i - b.i; }).map(function (r) { return r.x; });
      }
      return CMP[st.sort] ? list.slice().sort(CMP[st.sort]) : list;
    }
    var queue = [], io = null;
    function more() { var fn = queue.shift(); if (fn) out.appendChild(fn()); }
    if ('IntersectionObserver' in global) { io = new IntersectionObserver(function (e) { if (e[0].isIntersecting && queue.length) { more(); io.unobserve(end); io.observe(end); } }, { rootMargin: '900px' }); io.observe(end); }

    function row(c) {
      var items = unique(c.items), strip = h('div', { class: 'ct-strip', tabindex: '-1' }, items.slice(0, ROW).map(card));
      function slide(d) { strip.scrollBy({ left: d * strip.clientWidth * .85, behavior: F.motion.reduced() ? 'auto' : 'smooth' }); }
      return h('section', { class: 'ct-row', 'aria-label': c.title }, h('div', { class: 'ct-row-h' }, h('h2', null, c.title),
        h('button', { class: 'ct-all', type: 'button', onclick: function () { st.cat = c.title; go(true); top(); } }, 'See all ' + items.length),
        h('span', { class: 'ct-arrows', 'aria-hidden': 'true' }, h('button', { type: 'button', tabindex: '-1', onclick: function () { slide(-1); } }, icon('chevron-left')), h('button', { type: 'button', tabindex: '-1', onclick: function () { slide(1); } }, icon('chevron-right')))), strip);
    }
    function browsing() { return !st.q.trim() && st.f === 'all' && !st.cat && st.sort === 'pick'; }
    function empty() {
      var e = { saved: ['Nothing saved yet', 'Tap the bookmark on any ' + one + ' and it lands here.'], seen: ['Nothing marked yet', 'Open a ' + one + ' and tap ' + doneWord + ' to keep track.'], you: ['We don\u2019t know your taste yet', 'Open, save or like a few ' + many + ' and this fills up.'] }[st.f];
      if (st.q || !e) e = ['No ' + many + ' match that', 'Check the spelling, or search the whole list.'];
      return h('div', { class: 'ct-empty' }, h('h3', null, e[0]), h('p', null, e[1]), h('button', { class: 'fx-btn', type: 'button', onclick: clear }, 'Show all ' + many));
    }
    function clear() { st = { q: '', f: 'all', cat: '', sort: 'pick' }; go(true); }
    function draw() {
      out.textContent = ''; head.textContent = ''; queue = [];
      input.value = st.q; catSel.value = st.cat; sortSel.value = st.sort; drawPills();
      var rows = browsing(); spot.hidden = !rows; out.className = 'ct-out' + (rows ? '' : ' is-grid');
      if (rows) { queue = cats.map(function (c) { return function () { return row(c); }; }); for (var i = 0; i < ROWS; i++) more(); if (!io) while (queue.length) more(); }
      else {
        var list = found(), name = st.cat || (st.f !== 'all' ? filterBy[st.f].label : st.q ? 'Results' : 'All ' + many);
        head.appendChild(h('h2', null, name)); head.appendChild(h('p', { role: 'status' }, plural(list.length, one, many)));
        head.appendChild(h('button', { class: 'ct-all', type: 'button', onclick: clear }, 'Clear'));
        if (!list.length) { out.appendChild(empty()); return; }
        for (var k = 0; k < list.length; k += PAGE) (function (part) { queue.push(function () { var f = document.createDocumentFragment(); part.forEach(function (x) { f.appendChild(card(x)); }); return f; }); })(list.slice(k, k + PAGE));
        more(); if (!io) while (queue.length) more();
      }
      if (io) { io.unobserve(end); io.observe(end); }
    }
    function top() { var y = pills.getBoundingClientRect().top + global.scrollY - 90; if (global.scrollY > y) global.scrollTo({ top: y }); }
    function go(push) { write(push); draw(); }

    input.addEventListener('input', F.dom.debounce(function () { st.q = input.value; go(false); }, 160));
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') input.blur(); });
    catSel.addEventListener('change', function () { st.cat = catSel.value; if (['saved', 'seen', 'you'].indexOf(st.f) >= 0 || !st.cat) st.f = 'all'; go(true); });
    sortSel.addEventListener('change', function () { st.sort = sortSel.value; go(true); });
    global.addEventListener('popstate', function () { read(); draw(); });

    /* ---------- one title ---------- */
    var body = h('div', { class: 'ct-body' });
    var sheet = h('div', { class: 'fx-modal ct-modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'ctTitle', 'aria-hidden': 'true' },
      h('div', { class: 'fx-modal-card ct-sheet' }, h('button', { class: 'fx-modal-close', type: 'button', 'data-fx-close': '1', 'aria-label': 'Close' }, icon('xmark')), body));
    document.body.appendChild(sheet);
    var modal = F.ui.modal(sheet), opened = null; modal.onclose = function () { document.documentElement.classList.remove('ct-lock'); opened = null; };
    function look(q) { modal.close(); st = { q: q, f: 'all', cat: '', sort: 'pick' }; go(true); top(); }
    function act(k, onText, offText, ic, x, main) {
      var b = h('button', { class: 'fx-btn' + (main ? '' : ' fx-btn--ghost'), type: 'button' });
      function paint() { var on = has(k, x); b.textContent = ''; b.appendChild(icon(on ? (k === 'seen' ? 'check' : ic) : ic, on || k === 'seen' ? 'solid' : 'regular')); b.appendChild(doc(' ' + (on ? onText : offText))); b.setAttribute('aria-pressed', String(on)); b.classList.toggle('is-on', on); }
      b.addEventListener('click', function () { if (k === 'saved') saveIt(x); else { toggle(k, x); refresh(x); } paint(); }); paint(); return b;
    }
    function link(url, text, rel) { return h('a', { class: 'ct-link', href: url, target: '_blank', rel: 'noopener noreferrer' + (rel ? ' ' + rel : '') }, text); }
    function similar(x) {
      var t = traits(x), c = catTitle(x);
      return titles.filter(function (y) { return twin[y.id] !== twin[x.id]; }).map(function (y) { var u = traits(y), s = catTitle(y) === c ? .6 : 0; Object.keys(t).forEach(function (k) { if (u[k]) s += t[k] * u[k]; }); return { y: y, s: s + (y.rating || 0) / 50 }; })
        .sort(function (a, b) { return b.s - a.s; }).slice(0, 8).map(function (r) { return r.y; });
    }
    function open(x) {
      opened = x; learn(x, 1); body.textContent = '';
      var about = h('p', { class: 'ct-text' }, F.flags.offline ? 'Connect to the internet to load the description.' : 'Loading the description\u2026');
      var wiki = link('https://en.wikipedia.org/wiki/' + encodeURIComponent(String(x.wikiSlug || x.title).replace(/ /g, '_')).replace(/%25/g, '%'), 'Wikipedia'), L = book ? F.links.book(x) : F.links.movie(x);
      var chips = book ? Object.keys(x.tags || {}).sort(function (a, b) { return x.tags[b] - x.tags[a]; }).slice(0, 8).map(function (t) { return ['#' + t, t.replace(/-/g, ' ')]; }) : (x.cast || []).map(function (c) { return [c, c]; });
      var moods = !book && x.tags ? Object.keys(x.tags).sort(function (a, b) { return x.tags[b] - x.tags[a]; }).slice(0, 6).map(function (t) { return ['#' + t, t.replace(/-/g, ' ')]; }) : [];
      function chipRow(title, list) { return list.length ? h('div', { class: 'ct-block' }, h('h3', null, title), h('div', { class: 'ct-chips' }, list.map(function (c) { return h('button', { class: 'fx-pill', type: 'button', onclick: function () { look(c[0]); } }, c[1]); }))) : null; }
      var links = book ? [link(L.bookshop, 'Bookshop'), link(L.amazon, 'Amazon', L.affiliate ? 'sponsored' : ''), link(L.library, 'Library'), link(L.goodreads, 'Goodreads'), wiki] : [link(L.watch, 'Where to watch'), link(L.trailer, 'Find the trailer'), wiki];
      [h('div', { class: 'ct-top' }, cover(x), h('div', { class: 'ct-info' }, h('h2', { id: 'ctTitle' }, x.title), h('p', { class: 'ct-facts' }, facts(x)),
        h('button', { class: 'ct-all', type: 'button', onclick: function () { modal.close(); st = { q: '', f: 'all', cat: catTitle(x), sort: 'pick' }; go(true); top(); } }, catTitle(x))), h('div', { class: 'ct-acts' }, act('saved', 'Saved', 'Save', 'bookmark', x, true), act('seen', doneWord, book ? 'Mark as read' : 'Mark as watched', book ? 'book-open' : 'eye', x), act('liked', 'Liked', 'Like', 'heart', x))),
        about, h('div', { class: 'ct-block' }, h('h3', null, book ? 'Find a copy' : 'Watch it'), h('div', { class: 'ct-links' }, links), book && L.affiliate ? h('small', null, 'Amazon links may earn Festo a commission.') : null),
        chipRow(book ? 'Moods' : 'Cast', chips), chipRow('Moods', moods),
        book && x.author ? chipRow('Author', [[x.author, 'More by ' + x.author]]) : null,
        h('div', { class: 'ct-block' }, h('h3', null, 'More like this'), h('div', { class: 'ct-strip' }, similar(x).map(function (y) { return h('button', { class: 'ct-mini', type: 'button', onclick: function () { open(y); } }, cover(y), h('b', null, y.title)); })))
      ].forEach(function (n) { if (n) body.appendChild(n); });
      document.documentElement.classList.add('ct-lock'); if (!modal.isOpen()) modal.open(); sheet.querySelector('.ct-sheet').scrollTop = 0;
      global.FestoCovers.resolve(x, cfg.kind, { overview: true }).then(function (i) { if (opened !== x) return; about.textContent = tidy(i.overview) || 'No description on file. The Wikipedia link may have more.'; if (i.wikiUrl) wiki.href = i.wikiUrl; });
    }

    /* once the banner is gone, the title bar gets a backing so the filters don't show through it */
    var down = false; global.addEventListener('scroll', function () { var d = global.scrollY > 120; if (d !== down) { down = d; document.documentElement.classList.toggle('ct-down', d); } }, { passive: true });

    /* ---------- start ---------- */
    drawSpot(good[F.util.dayOfYear(F.now()) % good.length]);
    draw();
    /* a poster on the home screen links here with its title: open that one straight away */
    if (st.q) { var q = fold(st.q).trim(), hit = titles.filter(function (x) { return fold(x.title) === q; })[0] || (found().length === 1 ? found()[0] : null); if (hit) open(hit); }
  }

  global.FestoCatalog = { mount: mount };
})(window);
