// Sealed packs. You see `show` things and keep `pick` of them. Better odds of something rare than the shelf.
export const PACKS = [
  { id: 'cards', name: 'Card Pack', what: 'cards', text: 'Two permanent cards and an upgrade for one kind of throw.', price: 4, show: 3, pick: 1, weight: 4, color: '#6d3bff', glow: '#b79bff' },
  { id: 'pins', name: 'Pin Pack', what: 'pins', text: 'Special pins. Swap one in for a plain pin on your rack.', price: 4, show: 3, pick: 1, weight: 3, color: '#ff3b5c', glow: '#ff9aa9' },
  { id: 'coach', name: 'Lesson Pack', what: 'upgrades', text: 'Upgrades for the kinds of throw you bowl. They last the whole run.', price: 4, show: 3, pick: 1, weight: 3, color: '#0fae86', glow: '#9dffdf' },
  { id: 'balls', name: 'Ball Pack', what: 'balls', text: 'Special balls. Swap one in for a ball in your bag.', price: 6, show: 3, pick: 1, weight: 3, color: '#12b8d6', glow: '#8cf0ff' },
  { id: 'lucky', name: 'Lucky Strike', what: 'prizes', text: 'Cards, pins and balls all mixed together.', price: 8, show: 5, pick: 2, weight: 1.6, color: '#ffb400', glow: '#fff0a0' },
  { id: 'champion', name: 'Champion Pack', what: 'prizes', text: 'A rare card, a rare ball or an upgrade for your rack.', price: 0, show: 3, pick: 1, weight: 0, color: '#ffb400', glow: '#fff0a0' },
];
export const PACK = Object.fromEntries(PACKS.map((p) => [p.id, p]));
