(function () {
  var P = FestoSummer.page({"module":"books","title":"Fireside Reads","line":"Five hundred books for a chair by the fire.","art":["books"],"credit":""});
  Festo.guard('this list', function () {
    FestoCatalog.mount(P.main, Object.assign({ kind: 'book', data: christmasBookData }, {"keys":{"saved":"festo_christmas_reading_list","liked":"festo_christmas_book_likes","seen":"festo_christmas_books_read","taste":"festo_christmas_book_tag_affinity"},"savedName":"My fireside list","prefer":["romantic-comedy","cozy","winter-wonderland","small-town-secrets","whodunit","childhood-wonder"]}));
  });
})();
