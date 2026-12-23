(function () {
  var P = FestoSummer.page({"module":"movies","title":"Christmas Cinema","line":"A thousand films for the sofa.","art":[],"credit":""});
  Festo.guard('this list', function () {
    FestoCatalog.mount(P.main, Object.assign({ kind: 'movie', data: christmasData }, {"keys":{"saved":"festo_christmas_watchlist","liked":"festo_christmas_likes","seen":"festo_christmas_watched","taste":"festo_christmas_tag_affinity"},"savedName":"My watchlist","order":[4,10,3,16,6,7,41,18,23,9,50,1,2,5],"groups":[{"label":"Blockbusters","cats":[4,6,14,18]},{"label":"Animated","cats":[2,10,20,48,50]},{"label":"80s and 90s family","cats":[3,25,37,41,44,47]},{"label":"Romance","cats":[11,12,23,24,31,39,40,46]},{"label":"Action","cats":[7,17,27,49]},{"label":"Old Hollywood","cats":[1,5,21,36,43]},{"label":"Road trips","cats":[16]},{"label":"Horror","cats":[8,9,29]}]}));
  });
})();
