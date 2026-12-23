(function () {
  var P = FestoSummer.page({"module":"movies","title":"Summer Cinema","line":"Six hundred films for long, warm evenings.","credit":"","art":["movies"]});
  Festo.guard('this list', function () {
    FestoCatalog.mount(P.main, Object.assign({ kind: 'movie', data: summerData }, {"keys":{"saved":"festo_summer_watchlist","liked":"festo_summer_likes","seen":"festo_summer_watched","taste":"festo_summer_tag_affinity"},"savedName":"My watchlist","groups":[{"label":"Blockbusters","cats":[1,10,14]},{"label":"Beach and islands","cats":[2,8,12]},{"label":"Road trips","cats":[5]},{"label":"Growing up","cats":[3,4,25]},{"label":"Romance","cats":[7]},{"label":"Sharks and creatures","cats":[6,23]},{"label":"Slashers","cats":[13]},{"label":"Animated and family","cats":[11,17]},{"label":"Sports","cats":[15]},{"label":"TV","cats":[18,20]}]}));
  });
})();
