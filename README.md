# Festo

Live site: https://festoapp.com

A four-season lifestyle app: **Spring Haven**, **Summer Solstice**, **Halloween Hollow** and **Christmas Sanctuary**.
Every season has the same eight parts, each one built for that season: a book vault, a cinema vault, an activity wheel,
a game or studio (Halloween pumpkin studio, Christmas workshop, Summer Cone Stack arcade), a map, a shop, music and a
weather page. Plain HTML, CSS and JavaScript. No build step, no framework, no API keys.

## Run it

Open `index.html`, or serve the folder with any static server (`python -m http.server`). Both work. The browser asks
before it shares your location, and falls back to your saved city, a city search, or the season's default city.

## How it is put together

```
index.html + index.js         the main page: a wheel of four season worlds, countdowns and the Today cards
<Season>/<Landing>/           a season's home screen
<Season>/<Module>/            one folder per module: a small page, its script, and its data (store-data.js, ...)
shared/
  festo-core.js / .css        the shell (scene, app bar, tab bar, launcher), helpers, storage, fonts, shared styles
  seasons/index.js            the registry: names, routes, module list, tab choices, countdown, default city, counts
  seasons/<season>.facts.js   the daily facts
  home/                       the four home screens and the look the inside pages share:
                              world.js (living scene + camera), home.js, home.css, tokens.css, pages.css, art.js
  img/world/                  every scene, tile, banner and wallpaper, cut from img/season/*-card.jpg
  scenes/<season>.js          the older vector scenes, used where a page has no picture
  themes/<season>.css         each season's look: colours, type, buttons, cards, tab bar
  navs.js                     the second navigation style for each season
  home/hub.js, hub.css        the tile home screen for Summer. summer-art.js (drawings), summer-hub.js (words), shore.js (live sea)
                              The Christmas home is its own page: a snow globe menu in Christmas/Christmas Landing/ChristmasLanding.js
  summer/                     the page frame and page engines the rebuilt seasons share: frame.js, pages.css, map-page.js, store-page.js, music-page.js, wheel-page.js
  christmas/                  Christmas uses real photos, not drawings: photos.js (every photo, by name, from Unsplash), xmas.js (header, tabs, snow, globe),
                              photo.css (the look, loaded last), advent.js (24 doors), lists.js (film and book picks), shop-art.js and pages.css (older parts underneath)
  halloween/                  Halloween is cartoon drawings with real photos in the shop: art.js (every drawing, by name), photos.js (shop photos), hallow.js (header, tabs,
                              fog, embers, bats), halloween.css (the look, loaded last), lists.js (film and book stages), wood.svg, stone.svg
                              The Halloween home is a witch's cabinet menu in Halloween/Halloween Landing page/ApothecaryHome.js
  spring/                     Spring is a paper pop-up garden: art.js (every drawing, by name), photos.js (shop and recipe photos), bloom.js (header, tabs, petals),
                              spring.css (the look, loaded last), lists.js and picks.js (film and book stages), grow.js (seed packets and planting dates)
                              The Spring home is Spring/SpringLanding/PaperGarden.js. Spring also has Garden, Kitchen, Fresh Start and Countdown pages
  engines/shop.js             the photo shop shared by Spring, Halloween and Christmas
  home/season-worlds.js       the drawings on the main page's wheel and its four full-screen backdrops
  summer/                     frame.js (header, sheets, wheel and gauge for every Summer page), pages.css (the eight page layouts), shop-art.js (the shop's drawings)
  engines/                    catalog (all eight film and book lists), wheel, store, map, weather, music, studio, arcade, pumpkin, landing, covers, vault
tools/                        regen-pages.js (rebuilds the small module pages) and check-site.mjs (link + data audit)
```

Scripts are classic `<script>` tags, so every page also works from `file://`.

### Navigation

Every season has one header and, on phones, one tab bar with a More button. `navs.js` holds the older navigation styles and is no longer shown on the season pages.

## Data and live services

- Books and films are real titles in `Book Data` / `Movie Data` folders. Cards are never invented. Covers come from
  Open Library and Wikipedia, with a title plate when none is found.
- Live services (all free, no key): Open-Meteo (weather, UV, air quality, city search), OpenStreetMap tiles and Overpass
  (places), FOSSGIS routing, Spotify embeds. If one is down the page still shows its built-in data.
- The shops list product **types** with a rough price tier and links to retailer searches. There is no checkout.
- Please respect the [OpenStreetMap tile policy](https://operations.osmfoundation.org/policies/tiles/) if traffic grows.

## Developer switches

Add to any URL: `?festoNow=2026-10-31T12:00` (pretend it is that date), `?festoOffline=1` (no network calls),
`?festoMock=uv11|snow|rain` (fake weather on the weather pages).

## Checks

```
node tools/check-site.mjs          every link, case-exact paths, empty files, font count, viewport
node tools/check-site.mjs --data   also audits the eight book and movie datasets
node tools/regen-pages.js          rebuild every module page, lists included, from tools/pages.json
```
