/* Halloween's featured books and films for the season home (shared/home/home.js). The other seasons keep theirs in
   shared/luxe/<season>-landing.js. */
(function (global) {
  'use strict';
  var BOOKS = [
    { t: 'Dracula', a: 'Bram Stoker', y: 1897, w: 36, h: 192, c1: '#7a1418', c2: '#3a0608', rib: true, b: 'Jonathan Harker travels to a castle in the Carpathians and slowly realises his host never eats, never sleeps and casts no reflection.' },
    { t: 'Frankenstein', a: 'Mary Shelley', y: 1818, w: 42, h: 202, c1: '#23402e', c2: '#0c1a12', b: 'A young scientist stitches life into dead tissue, then flees from what he has made. His creature follows him into the Arctic ice.' },
    { t: 'Carmilla', a: 'J. Sheridan Le Fanu', y: 1872, w: 30, h: 168, c1: '#4a1640', c2: '#1d0619', lean: true, b: 'In a lonely Styrian schloss, Laura welcomes a mysterious guest whose affection grows stranger by the night.' },
    { t: 'The Turn of the Screw', s: 'Turn of the Screw', a: 'Henry James', y: 1898, w: 28, h: 162, c1: '#14141c', c2: '#040408', b: 'A governess at a remote English estate becomes convinced that the two children in her care are being visited by ghosts.' },
    { t: 'Strange Case of Dr Jekyll and Mr Hyde', s: 'Jekyll & Hyde', a: 'Robert Louis Stevenson', y: 1886, w: 34, h: 182, c1: '#5a3a14', c2: '#241406', rib: true, b: 'A London lawyer uncovers the link between his respected friend Dr Jekyll and the brutal Mr Hyde.' },
    { t: 'The Picture of Dorian Gray', s: 'Dorian Gray', a: 'Oscar Wilde', y: 1890, w: 38, h: 196, c1: '#1f3a3a', c2: '#081616', b: 'A beautiful young man wishes his portrait would age instead of him, and every sin he commits is painted onto the canvas.' },
    { t: 'The Haunting of Hill House', s: 'Hill House', a: 'Shirley Jackson', y: 1959, w: 34, h: 178, c1: '#5e1020', c2: '#24040b', b: 'Four people move into a notorious mansion to study the supernatural. Hill House is not sane.' },
    { t: 'Something Wicked This Way Comes', s: 'Something Wicked', a: 'Ray Bradbury', y: 1962, w: 36, h: 186, c1: '#2a1a40', c2: '#0e0818', rib: true, b: 'Two boys watch a carnival arrive at three in the morning. Its carousel can make you younger or older.' },
    { t: 'The Shining', a: 'Stephen King', y: 1977, w: 40, h: 198, c1: '#6e1c14', c2: '#2a0806', b: 'A recovering alcoholic takes a winter caretaker job at the isolated Overlook Hotel with his wife and his psychic son.' }
  ];
  var FILMS = [
    { title: 'Hocus Pocus', year: '1993', rating: 7.2, wikiSlug: 'Hocus_Pocus_(1993_film)' },
    { title: 'Halloween', year: '1978', rating: 7.6, wikiSlug: 'Halloween_(1978_film)' },
    { title: 'The Nightmare Before Christmas', year: '1993', rating: 7.8, wikiSlug: 'The_Nightmare_Before_Christmas' },
    { title: 'Coraline', year: '2009', rating: 7.9, wikiSlug: 'Coraline_(film)' },
    { title: 'Beetlejuice', year: '1988', rating: 7.4, wikiSlug: 'Beetlejuice' },
    { title: 'The Shining', year: '1980', rating: 8.4, wikiSlug: 'The_Shining_(film)' }
  ];
  global.FestoHomeData = global.FestoHomeData || {};
  global.FestoHomeData.halloween = { books: BOOKS, films: FILMS };
})(window);
