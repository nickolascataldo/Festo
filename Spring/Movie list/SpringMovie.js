(function () {
  var P = FestoSummer.page({"module":"movies","title":"Garden Cinema","line":"491 films for the first warm evenings.","credit":"Posters and plots via Wikipedia and Wikidata."});
  Festo.guard('this list', function () {
    FestoCatalog.mount(P.main, Object.assign({ kind: 'movie', data: springData }, {"keys":{"saved":"festo_spring_watchlist","liked":"festo_spring_likes","seen":"festo_spring_watched","taste":"festo_spring_tag_affinity"},"savedName":"My watchlist","prefer":["spring-break","senior-prom","opening-day","spring-wedding","romantic-comedy","easter-sunday"],"groups":[{"label":"Romance","cats":[5,6,25]},{"label":"Gardens","cats":[18]},{"label":"Baseball","cats":[3]},{"label":"Coming of age","cats":[2,10,12]},{"label":"Anime and Japan","cats":[11]},{"label":"Paris","cats":[15,20]},{"label":"Road trips","cats":[1,17]},{"label":"Outdoors","cats":[7]},{"label":"Ireland","cats":[8]},{"label":"Heists and cons","cats":[16,21]},{"label":"Folk horror","cats":[14,24]}]}));
  });
})();
