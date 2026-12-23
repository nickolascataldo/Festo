/* Coven Shop: the shared shop (shared/engines/shop.js) in carved wooden frames, plus a candy calculator for the big night. */
(function () {
  'use strict';
  var F = Festo, h = F.dom.h, S = FestoSummer, A = HalloweenArt, KEY = 'festo_halloween_candy';
  /* how much candy to buy: pieces for everyone at the door, 15% spare, about 90 pieces to a big bag */
  function candy(shop) {
    var st = Object.assign({ kids: 40, each: 2, me: true }, F.store.get(KEY, {}) || {}), n1 = h('b', { class: 'cy-n' }), n2 = h('p', { 'aria-live': 'polite' }), kids = h('input', { type: 'range', min: '5', max: '250', step: '5', value: String(st.kids), 'aria-label': 'Trick-or-treaters' }), kn = h('b'), each = h('div', { class: 'seg', role: 'group', 'aria-label': 'Pieces each' }, [1, 2, 3, 4].map(function (k) { return h('button', { type: 'button', onclick: function () { st.each = k; show(); } }, String(k)); })), me = h('input', { type: 'checkbox', checked: st.me ? true : null });
    function show() { var p = Math.ceil(st.kids * st.each * 1.15 / 5) * 5 + (st.me ? 30 : 0), b = Math.ceil(p / 90); kn.textContent = st.kids; [].forEach.call(each.children, function (x, i) { x.setAttribute('aria-pressed', String(i + 1 === st.each)); }); n1.textContent = p + ' pieces'; n2.textContent = 'About ' + b + (b === 1 ? ' big bag' : ' big bags') + ' of 90. That covers ' + st.kids + ' trick-or-treaters with a little spare' + (st.me ? ', and you.' : '.'); F.store.set(KEY, st); }
    kids.addEventListener('input', function () { st.kids = +kids.value; show(); }); me.addEventListener('change', function () { st.me = me.checked; show(); }); show();
    return h('section', { class: 'cy' }, S.raw('span', { class: 'cy-a', 'aria-hidden': 'true' }, A('candybowl')), h('div', null, h('h2', null, 'How much candy do I need?'), h('label', { class: 'cy-k' }, h('span', null, 'Trick-or-treaters ', kn), kids), h('div', { class: 'cy-r' }, h('span', null, 'Pieces each'), each), h('label', { class: 'cy-me' }, me, 'Add 30 pieces for me')), h('div', { class: 'cy-o' }, n1, n2, h('button', { class: 'btn', type: 'button', onclick: function () { shop.open(shop.by.ht01); } }, 'See candy bags')));
  }
  FestoShop({
    data: window.HALLOWEEN_STORE, photo: HalloweenPhoto, h1: 'Coven Shop', find: 'Search costumes, decor and candy', bag: 'store', extra: candy,
    dept: { costumes: ['hc06', 'Capes, masks, wigs and paint', 'Get dressed'], decor: ['porch', 'Haunt the house, inside and out', 'Decorate'], crafts: ['hr02', 'Carve, paint, sew and pour', 'Make something'], treats: ['ht02', 'Candy, bakes and party food', 'Fill the bowl'] },
    names: { costumes: 'Costumes & Masks', decor: 'Decorations', crafts: 'Arts & Crafts', treats: 'Treats & Snacks' }, featuredTitle: 'Worth buying early', featured: ['hd01', 'hc15', 'hd11', 'hr02', 'ht05', 'hc12', 'hd16', 'ht06'], kitsTitle: 'Everything for one night',
    kits: [['Haunt the front yard', 'Low light and a little fog do most of the work.', ['hd01', 'hd03', 'hd06', 'hd04', 'hd11'], 'hd13'], ['Carving night', 'Newspaper down first. Save the seeds.', ['hr02', 'hr03', 'hr01', 'hd09', 'ht05'], 'jacks'], ['Party at our place', 'Dim the lamps and put the bowl by the door.', ['hd15', 'hd14', 'ht08', 'ht09', 'ht14', 'hd13'], 'table']]
  });
  S.embers(document.querySelector('.ms-head'), 18);
})();
