(function () {
  var P = FestoSummer.page({"module":"books","title":"Spooky Reads","line":"Five hundred books to read with one lamp on.","credit":"Covers via Open Library and Google Books."});
  Festo.guard('this list', function () {
    FestoCatalog.mount(P.main, Object.assign({ kind: 'book', data: spookyBookData }, {"keys":{"saved":"festo_spooky_reading_list","liked":"festo_spooky_book_likes","seen":"festo_spooky_books_read","taste":"festo_spooky_book_tag_affinity"},"savedName":"My coven list","prefer":["gothic-mystery","psychological-thriller","creature-feature","whodunit","small-town-secrets","manor-house"]}));
  });
})();
