(function () {
  var P = FestoSummer.page({"module":"books","title":"Beach Reads","line":"Five hundred books that survive sand and sunscreen.","art":["books"],"credit":""});
  Festo.guard('this list', function () {
    FestoCatalog.mount(P.main, Object.assign({ kind: 'book', data: summerBookData }, {"keys":{"saved":"festo_summer_reading_list","liked":"festo_summer_book_likes","seen":"festo_summer_books_read","taste":"festo_summer_book_tag_affinity"},"savedName":"My beach bag","prefer":["seaside-town","island-community","tropical-resort","adventure-quest","psychological-thriller","coming-of-age"]}));
  });
})();
