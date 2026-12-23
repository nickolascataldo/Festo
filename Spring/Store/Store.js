/* Garden Shop: the shared shop (shared/engines/shop.js) under a striped awning, plus a soil calculator for raised beds and pots. */
(function () {
  'use strict';
  var F = Festo, h = F.dom.h, S = FestoSummer, A = SpringArt, KEY = 'festo_spring_soil';
  function soil() {
    var st = Object.assign({ l: 6, w: 3, d: 10 }, F.store.get(KEY, {}) || {}), n = h('b', { class: 'so-n' }), t = h('p', { 'aria-live': 'polite' }), buy = h('a', { class: 'btn', target: '_blank', rel: 'noopener', href: F.links.search('amazon', 'raised bed potting soil 1.5 cu ft') }, 'Shop soil on Amazon');
    function row(k, name, lo, hi, u) { var o = h('output'), i = h('input', { type: 'range', min: String(lo), max: String(hi), step: '1', value: String(st[k]), 'aria-label': name }); function set() { st[k] = +i.value; o.textContent = st[k] + ' ' + u; } i.addEventListener('input', function () { set(); show(); }); set(); return h('label', { class: 'so-r' }, h('span', null, name), o, i); }
    function show() { var v = st.l * st.w * st.d / 12, b = Math.ceil(v / 1.5); n.textContent = b + (b === 1 ? ' bag' : ' bags'); t.textContent = 'That bed holds ' + (Math.round(v * 10) / 10) + ' cubic feet. Bags here are 1.5 cubic feet each.'; F.store.set(KEY, st); }
    var rows = [row('l', 'Length', 1, 16, 'ft'), row('w', 'Width', 1, 6, 'ft'), row('d', 'Depth', 4, 24, 'in')]; show();
    return h('section', { class: 'so' }, S.raw('span', { class: 'so-a', 'aria-hidden': 'true' }, A('seedling')), h('div', null, h('h2', null, 'How much soil do I need?'), rows), h('div', { class: 'so-o' }, n, t, buy));
  }
  FestoShop({
    data: window.SPRING_STORE, photo: SpringPhoto, h1: 'Garden Shop', find: 'Search planters, seeds and rain boots', bag: 'store', extra: soil,
    dept: { clothing: ['pc02', 'Rain gear, light layers and sun hats', 'Get dressed'], crafts: ['pk14', 'Press, paint, plant and stitch', 'Make something'], decor: ['pd03', 'Planters, wreaths and lights', 'Dress the porch'], food: ['pf13', 'Baking, brunch and picnics', 'Set the table'] },
    names: { clothing: 'Clothing', crafts: 'Crafts & Growing', decor: 'Home & Garden', food: 'Food & Picnic' }, featuredTitle: 'Good for right now', featured: ['pk04', 'pk10', 'pc02', 'pd07', 'pd10', 'pf10', 'pc07', 'pd09'], kitsTitle: 'Everything for one afternoon',
    kits: [['Start a garden', 'Two feet of windowsill is enough to begin.', ['pk04', 'pk10', 'pc07', 'pd07', 'pf10'], 'pk04'], ['Rainy day kit', 'Go out in it, then come home and paint.', ['pc01', 'pc02', 'pk02', 'pk14', 'pf01'], 'pc02'], ['Picnic in the park', 'Pack the cake last so it rides on top.', ['pf06', 'pf11', 'pc05', 'pd12', 'pf08'], 'picnic']]
  });
  document.querySelector('.ms-head').insertBefore(S.raw('div', { class: 'awn', 'aria-hidden': 'true' }, new Array(17).join('<i></i>')), document.querySelector('.ms-head').firstChild);
})();
