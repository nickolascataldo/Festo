// node tools/regen-pages.js [filter]
// Regenerates the small module pages (HTML + the one-line mount script) from shared/seasons/index.js and tools/pages.json.
// Page-specific data lives beside each page (wheel-data.js, store-data.js, map-data.js, ...). Edit pages.json to add a module.
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.resolve(__dirname, '..').split(path.sep).join('/') + '/';
const reg = {};
vm.runInNewContext(fs.readFileSync(R + 'shared/seasons/index.js', 'utf8'), { window: { Festo: { registerSeason: (id, d) => (reg[id] = d) } } });

const LEAFLET_CSS = '<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin="">';
const LEAFLET_JS = '<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin=""></script>';

// The look on every module page: the season colours (tokens.css) and the shared page style (pages.css), the same system as the home screens.
// data-fx-fonts tells Festo.loadFonts that the page already has its fonts. Home screens (shared/home/) are hand-built, so they are skipped here.
const LOOK = {
  cls: 'fh-shell',
  head: ['<link rel="preconnect" href="https://fonts.googleapis.com">', '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>', '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,800&family=Figtree:wght@500;600;700;800&display=swap" data-fx-fonts>', '<link rel="stylesheet" href="../../shared/home/tokens.css?v=3">', '<link rel="stylesheet" href="../../shared/home/pages.css?v=4">'],
  tail: ['<script src="../../shared/radio/stations.js?v=1"></script>', '<script src="../../shared/radio/radio.js?v=1"></script>']
};

// engines: shared/engines/<name>.js, data: files beside the page, js/css: module files beside the page
const pages = require('./pages.json');

const list = v => v || [];
function s0(id) { return reg[id].name; }
// Summer and Christmas pages (seasons on the new look): one light frame, no engine styles. Page code sits beside the page in p.js; their home screens are hand-built.
const NEW = {
  summer: { theme: '#086f80', scripts: [], css: [], lines: { map: 'Beaches, pools, markets, trails and dark skies.', weather: 'UV, heat and the best hours for the beach.', store: 'Fifty-six things for a better summer.', music: 'Beach radio and fourteen playlists.', wheel: 'Spin for a summer day.', game: 'Two quick games. Beat your best.', movies: 'Six hundred films for long evenings.', books: 'Five hundred reads for the sand.' } },
  christmas: { theme: '#5c1517', fonts: 'family=Montserrat:wght@500;600;700;800&family=Oswald:wght@500;600;700', scripts: ['home/season-worlds.js?v=2', 'home/christmas-art.js?v=2'], after: ['christmas/photos.js?v=2', 'christmas/xmas.js?v=2'], css: ['home/christmas.css?v=2', 'christmas/pages.css?v=2', 'christmas/photo.css?v=3'], lines: { countdown: 'An advent calendar, a live countdown, daily facts and things to make.', map: 'Tree farms, light displays, markets, Santa photos, rinks and ski hills near you.', weather: 'Snow, frost and the best night for a light tour.', store: 'Christmas sweaters, decorations, craft kits and treats, with a gift list that keeps track.', music: 'Hearth radio and seventeen Christmas playlists.', wheel: 'Spin for tonight\u2019s Christmas plan.', workshop: 'Decorate a tree, a stocking, an ornament or a gingerbread house, then drop the gifts.', movies: 'Over a thousand Christmas films.', books: 'Five hundred reads by the fire.' } },
  halloween: { theme: '#1c0f24', fonts: 'family=Barlow+Condensed:wght@600;700&family=Barlow:wght@500;600;700&family=Grenze+Gotisch:wght@600;800', scripts: ['halloween/art.js?v=1'], after: ['halloween/photos.js?v=1', 'halloween/hallow.js?v=1'], css: ['halloween/halloween.css?v=1'], lines: { map: 'Haunted houses, ghost tours, costume shops and old cemeteries near you.', weather: 'The moon, the mist and how spooky tonight will be.', store: 'Costumes, decorations, craft kits and candy, with a candy calculator.', music: 'Gramophone radio and Halloween playlists.', wheel: 'Spin for tonight\u2019s Halloween plan.', pumpkin: 'Carve a pumpkin, light it and save the picture.', countdown: 'A pumpkin clock, thirteen nights of plans and a daily fright fact.', movies: 'Six hundred films for dark evenings.', books: 'Five hundred spooky reads.' } },
  spring: { theme: '#ffffff', fonts: 'family=Albert+Sans:wght@500;600;700;800&family=Bagel+Fat+One', scripts: ['spring/art.js?v=1'], after: ['spring/photos.js?v=1', 'spring/bloom.js?v=1'], css: ['spring/spring.css?v=1'], lines: { map: 'Gardens, blooms, trails, birding and picnic spots near you.', weather: 'Do you need an umbrella? Plus the best hour outside, pollen and the forecast.', store: 'Rain gear, planters, craft kits and picnic things, with a soil calculator.', music: 'Birdsong radio and spring playlists.', wheel: 'Spin for this afternoon\u2019s plan.', garden: 'Plant seed packets, track watering and see what to sow and when.', kitchen: 'Eight spring recipes with ingredients you can tick off.', clean: 'Spring cleaning, room by room, with quick jobs for spare minutes.', countdown: 'Days until spring, signs to spot and dates worth knowing.', movies: 'Films for the first warm evenings.', books: 'Five hundred books for a park bench.' } }
};
function buildNew(p) {
  const N = NEW[p.season], s = reg[p.season], m = s.modules.find(x => x.id === p.module), up = '../../shared/', fa = /^(movies|books|game|workshop|pumpkin)$/.test(p.module);
  const js = f => `<script src="${f}"></script>`;
  fs.writeFileSync(R + s.root + '/' + p.dir + '/' + p.file, `<!DOCTYPE html>
<html lang="en" data-season="${p.season}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="${N.theme}">
  <title>${m.title} · ${s.name} · Festo</title>
  <meta name="description" content="${N.lines[p.module]}">
  <link rel="icon" href="${up}img/festo-icon-192.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?${N.fonts || 'family=Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,800&family=Figtree:wght@500;600;700;800'}&display=swap">${fa ? '\n  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">' : ''}${p.leaflet ? '\n  ' + LEAFLET_CSS : ''}
  <link rel="stylesheet" href="${up}home/hub.css?v=3">
${/^(movies|books)$/.test(p.module) ? '  <link rel="stylesheet" href="' + up + 'home/catalog.css?v=1">\n' : ''}  <link rel="stylesheet" href="${up}summer/pages.css?v=2">${N.css.map(c => `\n  <link rel="stylesheet" href="${up}${c}">`).join('')}
</head>
<body id="top">
<div id="app"><noscript><div class="plain"><h1>${m.title}</h1><p>This page needs JavaScript. <a href="${path.posix.relative(s.root + '/' + p.dir, s.root + '/' + s.landing).replace(/ /g, '%20')}">Back to ${s.name}</a></p></div></noscript></div>
${[p.leaflet ? LEAFLET_JS : '', js(up + 'festo-core.js'), js(up + 'seasons/index.js'), js(up + 'radio/stations.js?v=1'), js(up + 'radio/radio.js?v=1'), js(up + 'home/summer-art.js?v=3'), ...N.scripts.map(f => js(up + f)), js(up + 'summer/frame.js?v=3'), ...list(N.after).map(f => js(up + f)), ...list(p.engines).map(e => js(up + (e.includes('/') ? e : 'engines/' + e) + '.js')), ...list(p.data).map(js), js(p.js)].filter(Boolean).join('\n')}
</body>
</html>
`);
  return s.root + '/' + p.dir + '/' + p.file;
}
function build(p) {
  if (NEW[p.season]) return buildNew(p);
  const s = reg[p.season], m = p.module === 'landing' ? { title: s0(p.season) } : s.modules.find(x => x.id === p.module);
  if (!m) throw new Error('unknown module ' + p.season + '.' + p.module);
  const file = R + s.root + '/' + p.dir + '/' + p.file;
  const up = '../../shared/';
  const isMap = !!p.leaflet;
  const landingRel = path.posix.relative(s.root + '/' + p.dir, s.root + '/' + s.landing);
  const lay = LOOK;
  const html = `<!DOCTYPE html>
<html lang="en" data-season="${p.season}" class="${lay.cls}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${p.module === 'landing' ? s.name : m.title + ' · ' + s.name} · Festo</title>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">${isMap ? '\n  ' + LEAFLET_CSS : ''}
  <link rel="stylesheet" href="${up}festo-core.css">
  <link rel="stylesheet" href="${up}engines/fx-engines.css">
  <link rel="stylesheet" href="${up}themes/${p.season}.css">
  <link rel="stylesheet" href="${up}scenes/poster.css?v=4">${p.css ? `\n  <link rel="stylesheet" href="${p.css}">` : ''}
${lay.head.map(l => '  ' + l).join('\n')}
</head>
<body class="fx-body">
  <main id="fx-main" class="fx-main${isMap ? ' fx-main--wide' : ''}">
    <noscript><div class="fx-soon"><h1 class="fx-h2">${m.title}</h1><p class="fx-muted">This page needs JavaScript.</p><a class="fx-btn" href="${landingRel}">Back</a></div></noscript>
  </main>${isMap ? '\n  ' + LEAFLET_JS : ''}
  <script src="${up}festo-core.js"></script>
  <script src="${up}seasons/index.js"></script>
  <script src="${up}scenes/${p.season}.js"></script>
  <script src="${up}scenes/poster.js?v=6"></script>
  <script src="${up}home/art.js?v=3"></script>
  <script src="${up}navs.js"></script>
${list(p.engines).map(e => `  <script src="${up}engines/${e}.js"></script>`).join('\n')}
${list(p.data).map(d => `  <script src="${d}"></script>`).join('\n')}
  <script src="${p.js}"></script>
${lay.tail.map(l => '  ' + l).join('\n')}
</body>
</html>
`.replace(/\n{3,}/g, '\n\n');
  fs.writeFileSync(file, html);
  return s.root + '/' + p.dir + '/' + p.file;
}

const sub = p => (p.subtitle ? `, subtitle: ${JSON.stringify(p.subtitle).replace(/'/g, "\\'").replace(/^"|"$/g, "'")}` : '');
const TEMPLATES = {
  summerlist: (p) => `(function () {
  var P = FestoSummer.page(${JSON.stringify(p.page)});
  Festo.guard('this list', function () {
    FestoCatalog.mount(P.main, Object.assign({ kind: '${p.module === 'books' ? 'book' : 'movie'}', data: ${p.global} }, ${JSON.stringify(p.config)}));
  });
})();
`,
  catalog: (p) => `Festo.dom.ready(function () {
  var main = Festo.shell.mount({ season: '${p.season}', module: '${p.module}' });
  Festo.guard('this list', function () {
    FestoCatalog.mount(main, Object.assign({ kind: '${p.module === 'books' ? 'book' : 'movie'}', data: ${p.global} }, ${JSON.stringify(p.config)}));
  });
});
`,
  music: (p) => `Festo.dom.ready(function () {
  var main = Festo.shell.mount({ season: '${p.season}', module: 'music'${sub(p)} });
  Festo.guard('the music page', function () { FestoMusic.mount(main, window.${p.global}); });
});
`,
  wheel: (p) => `Festo.dom.ready(function () {
  var main = Festo.shell.mount({ season: '${p.season}', module: 'wheel'${sub(p)} });
  Festo.guard('the wheel', function () { FestoWheel.mountPage(main, window.${p.global}); });
});
`,
  store: (p) => `Festo.dom.ready(function () {
  var main = Festo.shell.mount({ season: '${p.season}', module: 'store'${sub(p)} });
  Festo.guard('the shop', function () { FestoStore.mount(main, window.${p.global}); });
});
`,
  landing: (p) => `Festo.dom.ready(function () {
  var main = Festo.shell.mount({ season: '${p.season}', module: 'landing' });
  Festo.guard('the home page', function () { FestoLanding.mount(main, '${p.season}'); });
});
`,
  arcade: (p) => `Festo.dom.ready(function () {
  var main = Festo.shell.mount({ season: '${p.season}', module: '${p.module}'${sub(p)} });
  Festo.guard('the game', function () { FestoArcade.mount(main, window.${p.global}); });
});
`,
  studio: (p) => `Festo.dom.ready(function () {
  var main = Festo.shell.mount({ season: '${p.season}', module: '${p.module}'${sub(p)} });
  Festo.guard('the workshop', function () { FestoStudio.mount(main, window.${p.global}); });
});
`,
  pumpkin: (p) => `Festo.dom.ready(function () {
  var main = Festo.shell.mount({ season: 'halloween', module: 'pumpkin' });
  Festo.guard('the pumpkin studio', function () { FestoPumpkin.mount(main, { storageKey: 'festo_halloween_pumpkin' }); });
});
`,
  map: (p) => `Festo.dom.ready(function () {
  var main = Festo.shell.mount({ season: '${p.season}', module: 'map'${sub(p)} });
  Festo.guard('the map', function () { FestoMap.mount(main, Object.assign({ title: '${p.mapTitle || 'Map'}' }, window.${p.global})); });
});
`
};
const filter = process.argv[2];
let n = 0;
for (const p of pages) {
  if (filter && !(p.season + '.' + p.module).includes(filter)) continue;
  if (p.module === 'landing') continue;
  if (p.template) { const sd = reg[p.season]; fs.writeFileSync(R + sd.root + '/' + p.dir + '/' + p.js, TEMPLATES[p.template](p)); }
  console.log('wrote', build(p)); n++;
}
console.log(n, 'pages');
