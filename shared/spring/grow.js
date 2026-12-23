/* What to grow, used by the garden page and the home page.
   Weeks count from your last frost: inside = start seeds indoors, out = sow or plant outside (minus means before the frost date). days = sowing outside (or planting out) to harvest or first flowers. water = days between waterings in dry weather. */
window.SPRING_GROW = [
  { id: 'peas', art: 'peas', name: 'Peas', out: -5, end: 1, days: 65, water: 3, how: 'Push seeds an inch deep, two inches apart, beside something to climb.' },
  { id: 'radish', art: 'radish', name: 'Radishes', out: -5, end: 4, days: 28, water: 2, how: 'Sow half an inch deep and thin to two inches. Pull them young.' },
  { id: 'lettuce', art: 'lettuce', name: 'Lettuce', out: -3, end: 3, days: 50, water: 2, how: 'Barely cover the seed. Pick the outer leaves and it keeps going.' },
  { id: 'carrot', art: 'carrot', name: 'Carrots', out: -3, end: 5, days: 75, water: 3, how: 'Loose soil, no stones. Keep the surface damp until they sprout.' },
  { id: 'strawberry', art: 'strawberry', name: 'Strawberries', out: -3, end: 2, days: 90, water: 3, how: 'Set the crown level with the soil. June types fruit best in their second year.' },
  { id: 'tomato', art: 'tomato', name: 'Tomatoes', inside: -6, out: 1, end: 4, days: 75, water: 3, how: 'Bury the stem up to its top leaves. It grows roots all the way along.' },
  { id: 'basil', art: 'basil', name: 'Basil', inside: -6, out: 2, end: 6, days: 50, water: 2, how: 'It hates the cold, so wait. Pinch the tips to keep it bushy.' },
  { id: 'marigold', art: 'marigold', name: 'Marigolds', inside: -6, out: 1, end: 6, days: 50, water: 3, how: 'Give them a foot each. Snip dead flowers and more will come.' },
  { id: 'sunflower', art: 'sunflower', name: 'Sunflowers', out: 1, end: 6, days: 80, water: 4, how: 'An inch deep in full sun. Net the seedlings if you have squirrels.' },
  { id: 'bean', art: 'bean', name: 'Green beans', out: 1, end: 7, days: 55, water: 3, how: 'Sow straight into warm soil, an inch deep. Pick often.' },
  { id: 'zucchini', art: 'zucchini', name: 'Zucchini', out: 2, end: 6, days: 55, water: 3, how: 'One plant feeds a household. Two feeds the street.' },
  { id: 'pot', art: 'seedling', name: 'Windowsill herbs', inside: -20, out: 40, end: 41, days: 35, water: 3, how: 'Chives or parsley in a pot with drainage, by your brightest window. Any month.' }
];
/* status(plant, frost date, today) → what you could do with it now */
window.SPRING_GROW.when = function (p, frost, now) {
  var w = (now - frost) / 6048e5; if (p.id === 'pot') return { go: true, text: 'Any time, indoors' };
  if (w >= p.out && w <= p.end) return { go: true, text: 'Plant outside now' }; if (p.inside && w >= p.inside && w < p.out) return { go: true, text: 'Start indoors now' };
  var n = new Date(frost.getTime() + (p.inside || p.out) * 6048e5); if (n < now) n = new Date(n.getFullYear() + 1, n.getMonth(), n.getDate()); return { go: false, at: n, text: (p.inside ? 'Start indoors around ' : 'Sow around ') + n.toLocaleDateString('en-US', { month: 'long', day: 'numeric' }) };
};
