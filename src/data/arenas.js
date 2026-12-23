// The alleys. Each one is a look (render/arenas.js and render/holidays.js, travels.js, wonders.js) plus one rule, and several alleys may share a rule.
// A rule may bend the lane (env), deal pins (deal), and score through the same hooks the cards use (onFall, tally, after).
// `text` is the whole rule in one sentence, `short` the reminder in the side panel. `tag` keeps an alley apart from bosses that do the same thing to the lane.
// Every alley also favours one kind of throw or pin (`boost`), is easy, fair or hard (`hard` 0 to 2, measured with tools/balance.js alleys), and pays a prize once you beat its last boss: the harder, the better.
export const RULES = {
  none: { short: 'No tricks', text: 'No tricks.' },
  fire: { short: 'Bigger blasts', text: 'Fire spreads further and blasts are 25% wider.', env: (e) => { e.blast *= 1.25; } },
  float: { short: 'Low gravity', text: 'Low gravity. Pins float and bump each other for longer.', env: (e) => { e.gravity = 5.6; } },
  wet: { short: 'Wet lane', text: 'A wet lane: less hook, a little faster.', tag: 'slick', env: (e) => { e.oilMu *= 0.7; e.dryMu *= 0.75; e.speedMul *= 1.08; } },
  money: { short: 'A Mystery Pin every frame', text: 'One plain pin turns into a Mystery Pin every frame.', deal: (run, plain) => ({ [run.rng.pick(plain)]: 'mystery' }) },
  luck: { short: 'A Gold Pin every frame', text: 'One plain pin turns to gold every frame.', deal: (run, plain) => ({ [run.rng.pick(plain)]: 'gold' }) },
  gifts: { short: 'Two special pins every frame', text: 'Two plain pins are swapped for special ones every frame.', k: 2, deal: (run, plain) => Object.fromEntries(run.rng.shuffle(plain).slice(0, 2).map((s) => [s, run.rng.pick(['gold', 'glass', 'fire', 'ice', 'mystery', 'switch'])])) },
  haunt: { short: 'Pins left standing: +10', text: 'Pins you leave standing are worth 10 more next time.', onFall: (ts, ev) => { const n = ts.ctx.frame.pins?.find((p) => p.id === ev.pin)?.left; return n ? { label: 'Haunted', dP: 10 * n, at: ev } : null; } },
  party: { short: 'Strikes: +60 Pinfall', text: 'Every strike adds 60 Pinfall.', tally: (ts) => (ts.call === 'strike' ? { label: 'Fireworks', dP: 60 } : null) },
  feast: { short: 'Every pin: +5 Pinfall', text: 'Every pin is worth 5 more Pinfall.', env: (e) => { e.pinValue = (e.pinValue ?? 0) + 5; } },
  eggs: { short: 'Three pins: +25 Pinfall', text: 'Three painted pins are worth 25 more Pinfall.', mark: 3, onFall: (ts, ev) => (ts.ctx.frame.marks?.includes(ev.spot) ? { label: 'Egg', dP: 25, at: ev } : null) },
  stone: { short: 'Heavy pins, +8 each', text: 'Heavy stone pins, worth 8 more Pinfall each.', tag: 'heavy', env: (e) => { e.armor = Math.max(e.armor ?? 1, 1.5); e.stone = true; e.pinValue = (e.pinValue ?? 0) + 8; } },
  dry: { short: 'No oil, big hooks', text: 'Not a drop of oil. Your ball hooks early and hard.', env: (e) => { e.oilEnd = 1.5; e.oilMu = 0.09; e.dryMu = 0.2; } },
  swell: { short: 'The swell moves your ball', text: 'The swell carries your ball left, then right.', tag: 'push', env: (e) => { e.swell = 0.3; } },
  lean: { short: 'The deck leans', text: 'The ship leans, and your ball drifts with it. It leans the other way every ball.', tag: 'push', env: (e, run) => { e.tilt = 0.11 * ((run.f?.throws ?? 0) % 2 ? -1 : 1); } },
  breeze: { short: 'Sea wind to the right', text: 'Sea wind blows your ball to the right. Your line does not show it.', tag: 'push', env: (e, run) => { e.wind = 0.12; } },
  ice: { short: 'Fast ice, no hook', text: 'Sheet ice: fast, and almost no hook.', tag: 'slick', env: (e) => { e.oilEnd = 30; e.oilMu = 0.012; e.speedMul *= 1.1; } },
  light: { short: 'Light pins', text: 'Light pins. They fly further and hit more.', env: (e) => { e.pinMass *= 0.72; } },
  maze: { short: 'One pin gone, the rest +8', text: 'One pin is missing. The others are worth 8 more Pinfall.', env: (e) => { e.missing = (e.missing ?? 0) + 1; e.pinValue = (e.pinValue ?? 0) + 8; } },
  fast: { short: 'Balls roll 10% faster', text: 'A fast lane: every ball rolls 10% quicker.', env: (e) => { e.speedMul *= 1.1; } },
  bumpers: { short: 'Bumpers are up', text: 'Bumpers are up. No ball ends in the gutter.', env: (e) => { if (!e.noSaves) e.bumpers = true; } },
  grow: { short: 'Clear a rack: every pin +3', text: 'Clear a rack and every pin grows by 3 Pinfall.', after: (run, ts, grow) => { if (ts.cleared) for (const s in run.rack) grow(+s, 3); } },
  quake: { short: 'Pins wobble', text: 'The ground shakes as your ball lands. Pins wobble.', env: (e) => { e.shockwave = Math.max(e.shockwave ?? 0, 0.28); } },
};
export const BOOSTS = {
  strike: { call: 'strike', n: 2, short: 'Strikes +2 levels', text: 'Strikes count two levels higher.' },
  spare: { call: 'spare', n: 2, short: 'Spares +2 levels', text: 'Spares count two levels higher.' },
  split: { call: 'split', n: 3, short: 'Splits +3 levels', text: 'Saved splits count three levels higher.' },
  crowd: { call: 'crowd', n: 2, short: '7 or more pins: +2 levels', text: 'Throws that take 7 or more pins count two levels higher.' },
  cluster: { call: 'cluster', n: 2, short: '4 to 6 pins: +2 levels', text: 'Throws that take 4 to 6 pins count two levels higher.' },
  pickoff: { call: 'pickoff', n: 3, short: '1 to 3 pins: +3 levels', text: 'Throws that take 1 to 3 pins count three levels higher.' },
  chain: { chain: 8, short: 'Chained pins: +8', text: 'Pins knocked down by pins pay 8 more Pinfall.' },
  special: { special: 0.5, short: 'Special pins: x0.5 more', text: 'Glass, Gold, Iron and Mystery Pins multiply by x0.5 more.' },
  back: { back: 20, short: 'Back row: +20', text: 'The back row pays 20 more Pinfall a pin.' },
  head: { head: 60, short: 'Front pin: +60', text: 'The front pin pays 60 more Pinfall.' },
};
export const HARD = ['Easy', 'Fair', 'Hard'];
export const PRIZES = {
  tokens: { name: '10 tokens', tokens: 10 }, cards: { name: 'Card Pack', pack: 'cards' }, pins: { name: 'Pin Pack', pack: 'pins' }, coach: { name: 'Lesson Pack', pack: 'coach' },
  balls: { name: 'Ball Pack', pack: 'balls' }, lucky: { name: 'Lucky Strike', pack: 'lucky' }, champion: { name: 'Champion Pack', pack: 'champion' },
};
// season = [month, first day, last day, month...]: an alley that is always on offer at its time of year.
export const ARENAS = [
  { id: 'regular', name: 'League Night', rule: 'none', boost: 'spare', hard: 0, prize: 'cards' },
  { id: 'volcano', name: 'Volcano', rule: 'fire', boost: 'chain', hard: 1, prize: 'pins' },
  { id: 'space', name: 'Deep Space', rule: 'float', boost: 'pickoff', hard: 1, prize: 'balls' },
  { id: 'aquarium', name: 'Aquarium', rule: 'wet', boost: 'spare', hard: 0, prize: 'pins' },
  { id: 'casino', name: 'Casino', rule: 'money', boost: 'special', hard: 0, prize: 'tokens' },
  { id: 'christmas', name: 'Christmas', rule: 'gifts', hard: 0, prize: 'coach', season: [[12, 1, 27]] },
  { id: 'halloween', name: 'Halloween', rule: 'haunt', hard: 1, prize: 'pins', season: [[10, 1, 31]] },
  { id: 'july', name: 'Fourth of July', rule: 'party', hard: 1, prize: 'cards', season: [[7, 1, 7]] },
  { id: 'thanksgiving', name: 'Thanksgiving', rule: 'feast', hard: 1, prize: 'coach', season: [[11, 1, 30]] },
  { id: 'easter', name: 'Easter', rule: 'eggs', hard: 1, prize: 'pins', season: [[3, 20, 31], [4, 1, 25]] },
  { id: 'presidents', name: 'Hall of Presidents', rule: 'stone', boost: 'split', hard: 2, prize: 'champion', season: [[2, 15, 22]] },
  { id: 'desert', name: 'Desert', rule: 'dry', boost: 'split', hard: 2, prize: 'champion' },
  { id: 'ocean', name: 'Open Ocean', rule: 'swell', boost: 'head', hard: 2, prize: 'champion' },
  { id: 'ship', name: 'Old Ship', rule: 'lean', boost: 'strike', hard: 2, prize: 'champion' },
  { id: 'beach', name: 'Beach', rule: 'breeze', boost: 'cluster', hard: 2, prize: 'lucky' },
  { id: 'icecave', name: 'Ice Cave', rule: 'ice', boost: 'strike', hard: 2, prize: 'lucky' },
  { id: 'dinosaurs', name: 'Dinosaur Valley', rule: 'quake', boost: 'pickoff', hard: 0, prize: 'tokens' },
  { id: 'flowers', name: 'Flower Field', rule: 'grow', hard: 1, prize: 'coach' },
  { id: 'grid', name: 'Neon Grid', rule: 'fast', boost: 'chain', hard: 1, prize: 'balls' },
  { id: 'backrooms', name: 'Yellow Rooms', rule: 'maze', boost: 'pickoff', hard: 1, prize: 'balls' },
  { id: 'newyear', name: 'New Year\'s Eve', rule: 'light', boost: 'crowd', hard: 1, prize: 'cards', season: [[12, 28, 31], [1, 1, 6]] },
  { id: 'valentine', name: 'Valentine\'s Day', rule: 'bumpers', boost: 'cluster', hard: 0, prize: 'pins', season: [[2, 1, 14]] },
  { id: 'stpatrick', name: 'St. Patrick\'s Day', rule: 'luck', hard: 0, prize: 'tokens', season: [[3, 10, 19]] },
];
for (const a of ARENAS) { const r = RULES[a.rule]; const b = BOOSTS[a.boost]; a.lane = r === RULES.none ? '' : r.text; a.plus = b?.text ?? ''; a.text = [a.lane, a.plus].filter(Boolean).join(' '); a.short = [r === RULES.none ? '' : r.short, b?.short].filter(Boolean).join('. '); a.k = r.k ?? 1; a.tag = r.tag; }
export const ARENA = Object.fromEntries(ARENAS.map((a) => [a.id, a]));
export const ruleOf = (a) => RULES[a.rule];
export const inSeason = (a, d = new Date()) => !!a.season?.some(([m, x, y]) => d.getMonth() + 1 === m && d.getDate() >= x && d.getDate() <= y);
