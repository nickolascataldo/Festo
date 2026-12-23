(function () {
  var P = FestoSummer.page({"module":"movies","title":"Movie Crypt","line":"601 films, from first scares to full dread.","credit":"Posters and plots via Wikipedia and Wikidata."});
  Festo.guard('this list', function () {
    FestoCatalog.mount(P.main, Object.assign({ kind: 'movie', data: halloweenData }, {"keys":{"saved":"festo_halloween_watchlist","liked":"festo_halloween_likes","seen":"festo_halloween_watched","taste":"festo_halloween_tag_affinity"},"savedName":"My watchlist","groups":[{"label":"Slashers","cats":[4,6]},{"label":"Ghosts and hauntings","cats":[7,12,14]},{"label":"Vampires, wolves, monsters","cats":[8,9,10]},{"label":"Witches","cats":[3]},{"label":"Funny","cats":[11,17,19]},{"label":"Animated","cats":[2,13,17,18]},{"label":"Folk horror","cats":[5]},{"label":"Anime","cats":[15,16]},{"label":"TV episodes","cats":[14,17,18,19,20]}]}));
  });
})();
