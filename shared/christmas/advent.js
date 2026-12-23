/* FESTO ADVENT · one small plan for each evening from December 1 to 24: [photo, title, text, page, query, button] */
window.FESTO_ADVENT = (function () {
  'use strict';
  var DOORS = [
    ['tree', 'Pick the tree', 'Measure the ceiling first, then go and choose one together.', 'map', '', 'Open the map'], ['candle', 'Light the first candle', 'Eat dinner by candlelight tonight. Phones go in a drawer.', 'music', '', 'Put on carols'],
    ['books', 'Start a chapter a night', '\u201cA Christmas Carol\u201d has five short parts. Start one tonight.', 'books', 'q=A%20Christmas%20Carol', 'Find the book'], ['mug', 'Cocoa taste test', 'Make three kinds, hide the labels and vote.', 'wheel', '', 'Get another idea'],
    ['stocking', 'Hang the stockings', 'Everyone adds one secret thing to somebody else\u2019s.', 'store', '', 'Find stocking gifts'], ['lights', 'Go on a light walk', 'Take a flask, pick a loop and score every house out of ten.', 'map', 'cat=lights', 'Find light displays'],
    ['movies', 'Start with \u201cKlaus\u201d', 'A mailman, a toymaker and a very cold island.', 'movies', 'q=Klaus', 'See the film'], ['ginger', 'Build a gingerbread house', 'Bake the walls the night before so they\u2019re firm enough to stand.', 'wheel', '', 'Get another idea'],
    ['skate', 'Go skating', 'Hold the rail for one lap, then let go.', 'map', 'cat=rinks', 'Find a rink'], ['gift', 'Wrap three gifts', 'Three tonight means fewer on Christmas Eve.', 'store', '#crafts', 'Get wrapping supplies'],
    ['ornament', 'Make an ornament', 'Salt dough, a cookie cutter and a straw to punch the hole.', 'store', '', 'Find craft supplies'], ['music', 'Sing one out loud', 'Pick a carol everyone half knows. That\u2019s the fun part.', 'music', '', 'Play a carol'],
    ['snowman', 'Build a snowman', 'No snow? Use socks and rice, or three stacked pancakes.', 'weather', '', 'Check for snow'], ['cookie', 'Swap cookies', 'Bake a double batch and trade half with a neighbor.', 'wheel', '', 'Get another idea'],
    ['movies', '\u201cHome Alone\u201d night', 'Order a plain cheese pizza, just for you.', 'movies', 'q=Home%20Alone', 'See the film'], ['mitten', 'Give warm things away', 'Bag up coats and gloves you\u2019ve outgrown and drop them at a shelter.', 'map', '', 'Open the map'],
    ['weather', 'Shake up the evening', 'Turn off the big lights and leave only the tree on.', 'music', '', 'Put on something slow'], ['sled', 'Find a hill', 'Pack a sled, a towel and dry socks for the ride home.', 'map', 'cat=ski', 'Find snow'],
    ['books', 'Read a poem aloud', '\u201cThe Night Before Christmas\u201d takes about five minutes.', 'books', 'q=The%20Night%20Before%20Christmas', 'Find the book'], ['store', 'Check the list twice', 'Who\u2019s missing? Write it down before you shop.', 'store', '', 'Open the shop'],
    ['movies', '\u201cThe Muppet Christmas Carol\u201d', 'The shortest route to a whole room singing.', 'movies', 'q=The%20Muppet%20Christmas%20Carol', 'See the film'], ['tree', 'Take the photo', 'Everybody by the tree, timer on, no retakes.', 'wheel', '', 'Get another idea'],
    ['lights', 'Last light run', 'Pajamas on, cocoa in the car, one more drive past the best street.', 'map', 'cat=lights', 'Find light displays'], ['ornament', 'Leave out a snack', 'Cookies for Santa, a carrot for the reindeer. Then \u201cIt\u2019s a Wonderful Life\u201d and bed.', 'movies', 'q=It\'s%20a%20Wonderful%20Life', 'See the film']
  ];
  var PH = { tree: 'farm', candle: 'cd12', books: 'book', mug: 'ct01', stocking: 'cd04', lights: 'joy', movies: 'tv', ginger: 'cr02', skate: 'rink', gift: 'gifts', ornament: 'cd05', music: 'record', snowman: 'path', cookie: 'ct04', mitten: 'ca05', weather: 'multi', sled: 'sled', store: 'cr14' };
  return DOORS.map(function (d) { return [PH[d[0]] || 'bokeh'].concat(d.slice(1)); });
})();
