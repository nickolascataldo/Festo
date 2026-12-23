(function () {
  var P = FestoSummer.page({"module":"books","title":"Spring Reads","line":"500 books for a park bench.","credit":"Covers via Open Library."});
  Festo.guard('this list', function () {
    FestoCatalog.mount(P.main, Object.assign({ kind: 'book', data: springBookData }, {"keys":{"saved":"festo_spring_reading_list","liked":"festo_spring_book_likes","seen":"festo_spring_books_read","taste":"festo_spring_book_tag_affinity"},"savedName":"My reading list","prefer":["romantic","cottagecore","nature-solitude","springtime-rebirth","english-countryside","whimsical"]}));
  });
})();
