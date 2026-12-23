// A run: rounds, frames, your bag, your rack, your cards, tokens and the shop. No graphics, no physics stepping.
import { Rng } from './rng.js';
import { BALLS, BALL } from './data/balls.js';
import { PINS, PIN } from './data/pins.js';
import { CARDS, CARD } from './data/cards.js';
import { BOSSES, BOSS } from './data/bosses.js';
import { ARENAS, ARENA, PRIZES, ruleOf, inSeason } from './data/arenas.js';
import { PACKS, PACK } from './data/packs.js';
import { ThrowScore, isSplit, CALLS, callValue } from './score.js';
import { defaultEnv, rackPos } from './lane.js';

export const ROUNDS = 3, FRAMES = 4, LANE_SLOTS = 5, PLAY_SLOTS = 3, MAX_BALLS = 7;
// Power you keep. Clearing the rack banks some for good, strikes in a row bank a little more, up to 4 each.
export const bank = (call, streak) => (call === 'strike' ? 2 + Math.min(2, streak) : call === 'split' ? 4 : call === 'spare' ? 2 : 0);
export const TIER_AT = [0, 6, 14, 24];     // frames cleared (across all runs) that unlock each content tier

export const STARTERS = [
  { id: 'rental', name: 'Rental Bag', text: 'Four Rental Balls and a Glass Pin.', balls: ['house', 'house', 'house', 'house'], rack: { 5: 'glass' }, tokens: 4, need: 0, home: 'regular' },
  { id: 'firebug', name: 'Firebug Bag', text: 'A Magma Ball and a Fire Pin, but only 1 token.', balls: ['house', 'house', 'house', 'magma'], rack: { 5: 'fire' }, tokens: 1, need: 8, home: 'volcano' },
  { id: 'highroller', name: 'High Roller Bag', text: 'A Money Ball, Interest Rate and 8 tokens. No special pins.', balls: ['house', 'house', 'house', 'money'], rack: {}, cards: ['interest'], tokens: 8, need: 16, home: 'casino' },
  // Bags that bend a rule for the whole run. slots: permanent cards you can hold; max: balls you can ever hold; xM: Power on every throw; noPacks; off: tokens off every price; less: tokens off every frame's pay.
  { id: 'pocket', name: 'Pocket Bag', text: 'Five balls, but room for only 4 permanent cards. Every frame pays 1 token less.', balls: ['house', 'house', 'house', 'house', 'house'], rack: { 5: 'glass' }, tokens: 4, need: 4, home: 'aquarium', slots: 4, less: 1 },
  { id: 'trio', name: 'Three-Ball Bag', text: 'Never more than 3 balls. Every throw pays x1.75 Power.', balls: ['house', 'house', 'house'], rack: { 5: 'glass' }, tokens: 4, need: 12, home: 'grid', max: 3, xM: 1.75 },
  { id: 'nopacks', name: 'Plain Paper Bag', text: 'The shop has no packs. It sells a ball and a card in their place, and everything costs 1 less.', balls: ['house', 'house', 'house', 'house'], rack: { 5: 'glass' }, tokens: 4, need: 20, home: 'dinosaurs', noPacks: true, off: 1 },
  { id: 'collector', name: 'Collector Bag', text: 'Room for 6 permanent cards, but never more than 4 balls.', balls: ['house', 'house', 'house', 'house'], rack: { 5: 'glass' }, tokens: 4, need: 32, home: 'flowers', slots: 6, max: 4 },
  { id: 'minimal', name: 'Seven-Pin Bag', text: 'The whole back row but one is gone. Two Iron Pins.', balls: ['house', 'house', 'house', 'heavy'], rack: { 2: 'iron', 3: 'iron' }, cut: [7, 8, 10], tokens: 4, need: 26, home: 'space' },
];

// House levels: beat the house on one to open the next.
export const LEVELS = [
  { id: 0, name: 'Open Bowl', text: 'The normal game', k: 1 },
  { id: 1, name: 'League Night', text: 'Targets 35% higher', k: 1.35 },
  { id: 2, name: 'Tournament', text: 'Higher targets, shakier hands', k: 1.35, sway: 1.5 },
  { id: 3, name: 'Hall of Fame', text: 'Targets 80% higher, shaky hands, thin pay', k: 1.8, sway: 1.5, pay: -1 },
];
export const REWARD = [4, 5, 5, 8];
// Who waits in each frame: no boss, a tiny one (0), a small one (1), a big one (2) or the final one (3).
export const LADDER = [[null, null, 0, 1], [null, 0, 1, 2], [null, 1, 2, 3]];
export const ladder = (round) => LADDER[Math.min(round, LADDER.length) - 1];

const TARGETS = [
  [3500, 7500, 13000, 19500],
  [27000, 39000, 56000, 80000],
  [122000, 200000, 310000, 500000],
];
export function targetFor(round, frame) {
  if (round <= ROUNDS) return TARGETS[round - 1][frame];
  const over = (round - ROUNDS - 1) * FRAMES + frame + 1;
  return Math.round(500000 * 1.6 ** over / 1000) * 1000;
}

// What you get for skipping a frame without a boss: one of these, shown before you choose.
export const GIFTS = { tokens: { n: 10 }, card: {}, ball: {}, calm: {}, shop: {}, rolls: { n: 3 }, lesson: { n: 3 } };

let uid = 1;
export class Run {
  constructor({ seed = 'LANE', starter = 'rental', played = 0, unlockAll = false, daily = false, level = 0, lastFinal = null, now = new Date() } = {}) {
    Object.assign(this, { seed, starter, daily, played, unlockAll, level, pack: null, round: 1, frame: 0, streak: 0, levels: {}, cutBonus: 0, total: 0, best: 0, bestCall: null, cleared: 0, over: false, won: false, rewindUsed: false, seen: [], heat: 0, worth: {}, up: { chain: 0, special: 0 }, count: 1, beenTo: [], met: [], day: +now, gifts: {}, boon: { balls: [], calm: 0, shop: 0, rolls: 0 }, floor: 0, skips: 0, passed: [] });
    this.rng = new Rng(seed);
    const s = STARTERS.find((x) => x.id === starter);
    this.tokens = s.tokens;
    this.bag = s.balls.map((id) => ({ id, stars: 0 }));
    this.rack = {};
    for (let i = 1; i <= 10; i++) if (!(s.cut ?? []).includes(i)) this.rack[i] = s.rack[i] ?? 'plain';
    this.cards = (s.cards ?? []).map((id) => ({ id, uid: uid++ }));
    this.plays = [];
    this.final = this.rng.pick(BOSSES.filter((b) => b.kind === 'final' && b.id !== lastFinal)).id;
    this.makeOffer();
    this.startFrame();
  }

  tier() { return this.unlockAll ? 9 : TIER_AT.filter((n) => this.played + this.cleared >= n).length - 1; }
  get perk() { return STARTERS.find((s) => s.id === this.starter) ?? STARTERS[0]; }
  // How many permanent cards and balls this bag has room for.
  get slots() { return this.perk.slots ?? LANE_SLOTS; }
  get maxBalls() { return this.perk.max ?? MAX_BALLS; }
  has(id) { return this.cards.some((c) => c.id === id); }
  get arena() { return ARENA[this.plan.arena]; }
  get prize() { return PRIZES[this.arena.prize]; }
  // Makes the pin on a spot worth n more for the rest of the run.
  grow(spot, n) { if (this.rack[spot] !== undefined) this.worth[spot] = (this.worth[spot] ?? 0) + n; }

  // --- alleys -----------------------------------------------------------------------------------------------
  // Before every round you pick one of three alleys. Each brings its own rule and its own bosses. Until you pick, the first one stands in.
  makeOffer() {
    const fresh = ARENAS.filter((a) => !this.beenTo.includes(a.id)), pool = this.rng.shuffle(fresh.length > 3 ? fresh : ARENAS), out = [], hard = (a) => this.round === 1 && a.hard === 2;
    const twice = (a) => a.tag && this.round === ROUNDS && a.tag === BOSS[this.final].tag;   // the last boss must not repeat the alley's own trick
    const add = (a) => { if (a && out.length < 3 && !twice(a) && !out.some((o) => o.id === a.id || o.rule === a.rule) && !(hard(a) && out.some(hard))) out.push(a); };
    if (this.round === 1) add(ARENA[STARTERS.find((s) => s.id === this.starter).home]);
    add(pool.find((a) => inSeason(a, new Date(this.day)))); if (this.round > 1) { for (const a of pool) if (!out.some((o) => o.hard === 2)) add(a.hard === 2 ? a : null); for (const a of pool) if (!out.some((o) => o.hard < 2)) add(a.hard < 2 ? a : null); } pool.forEach(add);   // later rounds always offer one hard alley and one that is not
    const sizes = ladder(this.round), met = new Set(this.met), last = new Set();
    this.offer = out.map((a) => {
      const mine = new Set(), bosses = sizes.map(() => null);
      for (const i of [3, 2, 1, 0]) { const size = sizes[i]; if (size === null) continue; if (size === 3) { bosses[i] = this.final; continue; }
        const kind = size === 2 ? 'big' : 'small', all = BOSSES.filter((b) => b.kind === kind && !mine.has(b.id) && (!b.tag || b.tag !== a.tag)), ok = all.filter((b) => !met.has(b.id)), own = i === 3 ? ok.filter((b) => !last.has(b.id)) : ok, b = this.rng.pick(own.length ? own : ok.length ? ok : all);
        bosses[i] = b.id; mine.add(b.id); if (i === 3) last.add(b.id); }
      return { arena: a.id, bosses };
    });
    this.plan = this.offer[0]; this.choosing = true;
  }
  choose(i) { if (!this.offer[i]) return false; for (const b of this.bag) if (b.overload) b.rest = !b.rest; this.plan = this.offer[i]; this.choosing = false; this.makeGifts(); this.startFrame(); return true; }

  // --- skipping ---------------------------------------------------------------------------------------------
  // Any frame without a boss can be skipped: no pay and no shop, but the gift on its sign is yours.
  makeGifts() {
    this.gifts = {}; const kinds = this.rng.shuffle(Object.keys(GIFTS)), good = (x) => x.rarity === 'rare';
    this.plan.bosses.forEach((b, i) => { if (b || i === FRAMES - 1) return; let kind = kinds.pop(), g = { kind, n: GIFTS[kind].n };
      if (kind === 'card') { const l = this.pool(CARDS, (c) => c.kind === 'lane' && good(c) && !this.has(c.id) && !Object.values(this.gifts).some((q) => q.id === c.id)); if (l.length) { const c = this.roll(l); g = { kind, id: c.id, ...(c.spot ? { spot: +this.rng.pick(Object.keys(this.rack)) } : {}) }; } else g = { kind: 'tokens', n: GIFTS.tokens.n }; }
      if (kind === 'ball') g = { kind, id: this.roll(this.pool(BALLS, good)).id };
      if (kind === 'lesson') g = { kind, n: GIFTS.lesson.n, id: this.rng.pick(this.lists().hits.filter((c) => c.call)).id };
      this.gifts[i] = g; });
  }
  get gift() { return !this.choosing && !this.f.boss && !this.f.throws && !this.shop ? this.gifts[this.frame] ?? null : null; }
  whyNotSkip() { const g = this.gift; if (!g) return 'Only frames without a boss can be skipped'; if (g.kind === 'card' && this.cards.length >= this.slots) return `Your ${this.slots} card slots are full. Sell one first`; return null; }
  skip() {
    if (this.whyNotSkip()) return null; const g = this.gift; this.skips++; this.passed.push(this.frame);
    if (g.kind === 'tokens') this.tokens += g.n; else if (g.kind === 'card') this.take(g.id, uid++, g.spot ? { spot: g.spot } : {}); else if (g.kind === 'ball') this.boon.balls.push(g.id); else if (g.kind === 'calm') this.boon.calm = 1; else if (g.kind === 'shop') this.boon.shop = 1; else if (g.kind === 'rolls') this.boon.rolls = (this.boon.rolls ?? 0) + g.n; else for (let k = 0; k < g.n; k++) this.learn(g.id);
    this.advance(); return g;
  }

  // --- frames -----------------------------------------------------------------------------------------------
  // What frame `i` of this round asks for and pays. The frame board shows all four.
  info(i = this.frame) {
    const main = i === 3, boss = this.plan.bosses[i], size = boss ? ladder(this.round)[i] ?? 1 : null;
    // every frame asks for more than the one before it, whoever waits there
    const ask = (k) => { const b = this.plan.bosses[k], z = b ? ladder(this.round)[k] ?? 1 : 0, own = targetFor(this.round, k) * (b ? BOSS[b].ease[BOSS[b].kind === 'small' ? z : 0] : 1) * this.arena.k * LEVELS[this.level ?? 0].k; return Math.max(own, 1.12 * (k ? ask(k - 1) : this.floor ?? 0)); };
    const raw = ask(i), step = raw < 10000 ? 50 : raw < 100000 ? 100 : 1000;
    return { boss, size, main, target: Math.max(step, Math.round(raw / step) * step), pay: Math.max(1, REWARD[i] + (LEVELS[this.level ?? 0].pay ?? 0) - (this.perk.less ?? 0)) };
  }
  startFrame() {
    const { boss, size, main, target } = this.info();
    this.f = {
      boss, size, main, target, base: target, score: 0, throws: 0,
      hand: this.bag.map((b, slot) => ({ ...b, slot, used: false, resting: b.overload && b.rest })),
      pins: null, fresh: true, rackPins: 0, carry: 0, split: false, strikes: 0, tokens: 0, money: false,
      next: {}, sudden: 0, log: [], rackNo: 0, history: null,
    };
    if (boss) {   // gifts from skipped frames, and the balls some bosses hand out
      const add = (id) => this.f.hand.push({ id, stars: 0, slot: undefined, temp: true, used: false }), w = this.boon ??= { balls: [], calm: 0 }; for (let k = 0; k < (BOSS[boss].balls ?? 0); k++) add('house');
      if (!this.choosing) { w.balls.forEach(add); this.f.calm = w.calm; this.boon = { ...w, balls: [], calm: 0 }; }
    }
    for (const b of this.bag) if (b.overload) b.rest = !b.rest;
    const rule = ruleOf(this.arena), plain = Object.keys(this.rack).filter((s) => this.rack[s] === 'plain');
    if (rule.deal && plain.length) this.f.dealt = rule.deal(this, plain);
    if (rule.mark) this.f.marks = this.rng.shuffle(Object.keys(this.rack).map(Number)).slice(0, rule.mark);
    this.newRack();
  }

  // Everything that bends the lane right now: arena, cards, one-frame effects, boss.
  env(slot = null) {
    const e = defaultEnv(), f = this.f;
    const hidden = f.calm || this.has('ghostslot') && slot !== null && slot === f.hand.length - 1;
    if (f.boss && !hidden) { BOSS[f.boss].env(e, f.size, this); e.boss = f.boss; e.size = f.size; }
    ruleOf(this.arena).env?.(e, this);
    for (const c of this.cards) CARD[c.id].env?.(e, this);
    if (f.expander) { e.ballSize = 1.35; e.ballMass = 1.5; }
    if (f.barrier && !e.noSaves) e.bumpers = true;
    if (f.next.adrenaline) e.speedMul *= 1.5;
    return e;
  }
  // How much your hand shakes while the ball is pulled back: degrees either side, and seconds for one full shake.
  sway(slot) {
    const id = this.f.hand[slot]?.id, slow = this.has('dilation'); if (id === 'magic' || this.f.next.focus) return { deg: 0, period: 1.6 };
    const base = this.gentle() ? 0.22 : Math.min(1, 0.4 + 0.16 * (this.round - 1));
    return { deg: base * (slow ? 0.5 : 1) * (this.env(slot).swayMul ?? 1) * (LEVELS[this.level ?? 0].sway ?? 1), period: slow ? 3.2 : 1.6 };
  }
  // The very first frame a new player ever sees shakes less.
  gentle() { return this.round === 1 && this.frame === 0 && this.played === 0 && this.cleared === 0; }

  layout() {
    const f = this.f, list = [];
    let entries = Object.entries(this.rack).map(([s, type]) => ({ spot: +s, type }));
    if (f.dealt) for (const e of entries) if (e.type === 'plain' && f.dealt[e.spot]) e.type = f.dealt[e.spot];
    if (f.gilt) for (const e of entries) if (e.type === 'plain' && f.gilt[e.spot]) e.type = f.gilt[e.spot];
    if (f.royal) for (const e of entries) { if (e.spot === 5) e.type = 'gold'; if (e.spot === 2 || e.spot === 3) e.type = 'iron'; }
    if (this.has('mirrorrack')) { const by = Object.fromEntries(entries.map((e) => [e.spot, e.type])); for (const e of entries) { const m = MIRROR[e.spot]; if (LEFT.has(m) && by[m] && by[m] !== 'plain') e.type = by[m]; } }
    if (this.has('mysteryrack')) { const types = this.rng.shuffle(entries.map((e) => e.type)); entries = entries.map((e, i) => ({ ...e, type: types[i] })); }
    if (f.sweep) { const sp = entries.filter((e) => e.type !== 'plain'); if (sp.length) entries = sp; }
    for (const e of entries) list.push({ ...e, id: e.spot });
    if (f.doubler) for (const e of entries) if (e.type === 'plain') list.push({ spot: e.spot, type: 'plain', id: 100 + e.spot, twin: true });
    return list;
  }

  newRack() {
    const f = this.f, e = this.env();
    let pins = this.layout();
    if (e.missing) { const gone = new Set(this.rng.shuffle(pins.filter((p) => p.type === 'plain')).slice(0, Math.min(e.missing, pins.length - 3)).map((p) => p.id)); pins = pins.filter((p) => !gone.has(p.id)); }
    if (e.shields) for (const p of this.rng.shuffle(pins).slice(0, e.shields)) p.shield = true;
    if (e.kingpin && pins.length) { const k = pins.find((p) => p.spot === 5) ?? pins[pins.length >> 1]; k.big = e.kingpin; pins = pins.filter((p) => p === k || p.spot !== k.spot); }
    for (const p of pins) {
      const at = rackPos(p.spot, e); p.x = at.x; p.z = at.z - (p.twin ? 0.132 : 0);
      if (e.armor && p.type === 'plain') p.armor = e.armor;
      if (f.marks?.includes(p.spot)) p.egg = true;
    }
    Object.assign(f, { pins, fresh: true, rackPins: 0, carry: 0, split: false, sudden: 0, rackNo: f.rackNo + 1 });
  }

  // Pins as they stand for a throw from this slot. Ghost Slot hides the ball from the boss.
  pinsFor(env) {
    return this.f.pins.map((p) => ({ ...p, shield: env.shields ? p.shield : false, armor: env.armor ? p.armor : 1, big: env.kingpin ? p.big ?? 1 : 1 }));
  }
  // What a spot pays on top of the usual 10: what it has grown to, painted pins, and pins that have been left standing.
  bonus(spot) { const p = this.f.pins?.find((q) => q.spot === spot && !q.twin); return (this.worth[spot] ?? 0) + (this.f.marks?.includes(spot) ? 25 : 0) + (this.arena.rule === 'haunt' ? 10 * (p?.left ?? 0) : 0); }
  flipPins(pins) { return pins.map((p) => ({ ...p, x: -p.x })); }

  available() { return this.f.hand.filter((h) => !h.used && !h.resting && !h.out); }

  // Work out which balls roll. Returns { balls:[{id,stars}], fused, partner }.
  loadout(i) {
    const f = this.f, h = f.hand[i];
    let fused = null, partner = null;
    if (this.has('fuse') && f.throws === 0 && f.hand[i + 1]) fused = f.hand[i + 1];
    if (f.next.doubledown) partner = { id: 'house', stars: 0, spare: true };
    return { ball: h, fused, partner };
  }

  beginThrow(i, { power = 0.8, quick = false, env } = {}) {
    const f = this.f, { ball, fused, partner } = this.loadout(i);
    f.history = JSON.stringify({ f: { ...f, history: null }, tokens: this.tokens, bag: this.bag, rack: this.rack, levels: this.levels, cutBonus: this.cutBonus, streak: this.streak, total: this.total, heat: this.heat, worth: this.worth, up: this.up, count: this.count, cards: this.cards });
    if (env?.toll) this.tokens = Math.max(0, this.tokens - env.toll);
    ball.used = true; f.lastUsed = i;
    if (partner && !partner.spare) { partner.used = true; }
    f.throws++;
    if (ball.id === 'money' || partner?.id === 'money' || fused?.id === 'money') f.money = true;
    const exempt = this.has('slotshield') && ball.slot === 0;
    const ts = new ThrowScore({
      ball, fused, partner, carry: f.fresh ? this.heat : f.carry, cards: this.cards, run: this, frame: f, env, power, quick, exempt,
      fresh: f.fresh, rackPins: f.rackPins, split: f.split, lastBall: this.available().length === 0,
    });
    if (f.next.focus) ts.add({ src: 'card', id: 'focus', label: 'Focus Shot', dM: 4 });
    if (f.next.adrenaline) ts.add({ src: 'card', id: 'adrenaline', label: 'Adrenaline', dM: 6 });
    ts.called = f.next.called; ts.bet = f.next.bet; f.next = {};
    return ts;
  }

  // Fold a finished throw back into the frame. `left` = pins still standing.
  endThrow(ts, left) {
    const f = this.f, ball = ts.ctx.ball, out = { call: ts.call, points: ts.total, notes: [] };
    f.score += ts.total; this.total += ts.total;
    if (ts.cursedMiss) { f.score = Math.floor(f.score * 0.75); }
    if (ts.tokens) this.gain(ts.tokens);
    if (ts.total > this.best) { this.best = ts.total; this.bestCall = ts.call; }
    const heat = this.heat, grown = out.grown = {}, grow = (spot, n) => { if (this.rack[spot] === undefined) return; this.worth[spot] = (this.worth[spot] ?? 0) + n; grown[spot] = (grown[spot] ?? 0) + n; };
    if (ts.cleared) this.heat += bank(ts.call, this.streak) + (this.has('afterburner') ? 2 : 0);
    else if (!ts.down) this.heat = 0;
    else if (!ts.ctx.fresh && !this.has('hothand')) this.heat = Math.floor(this.heat / 2);   // an open rack: half of it cools
    out.heat = this.heat - heat;
    if (ts.call === 'strike') { f.strikes++; this.streak++; } else if (!(ts.down && ts.ctx.fresh)) this.streak = 0;
    for (const o of ts.order) if (o.kind === 'piggy') grow(o.spot, 15);
    for (const c of this.cards) { const had = this.tokens; CARD[c.id].after?.(this, ts, c, grow); if (this.tokens > had) (out.paidBy ??= []).push(c.uid); }
    ruleOf(this.arena).after?.(this, ts, grow);
    f.lastOrder = ts.order; this.lastOrder = ts.order.map((o) => o.spot);
    f.log.push({ call: ts.call, points: ts.total, ball: ball.id, down: ts.down });
    if (ts.levelled) out.levelled = ts.levelled;

    for (const spot of ts.broken) if (this.rack[spot] === 'glass' && this.rng.chance(0.25)) { this.rack[spot] = 'plain'; out.notes.push('A Glass Pin broke for good'); }
    for (const spot of ts.cuts) if (this.rack[spot] === 'cutter' && Object.keys(this.rack).length > 3) { delete this.rack[spot]; this.cutBonus = +(this.cutBonus + 0.3).toFixed(2); out.notes.push(`Spot ${spot} is cut. Every throw gains x0.3`); }
    if (ts.kinds.has('eight')) { for (const s in this.rack) this.rack[s] = 'mystery'; out.notes.push('Every pin is now a Mystery Pin'); }
    const glass = [ball, ts.ctx.partner].find((b) => b?.id === 'glass');
    if (glass && !(this.has('slotshield') && glass.slot === 0) && this.rng.chance(0.25)) {
      out.broke = true; out.notes.push('Your Glass Ball broke');
      if (glass.slot !== undefined && !glass.temp && this.bag[glass.slot]) this.bag[glass.slot] = { ...this.bag[glass.slot], id: 'house', stars: 0 };
      glass.id = 'house'; glass.stars = 0;
    }
    if (ts.call === 'strike' && this.has('recycler') && !f.recycled && !ball.spare) { f.recycled = true; ball.used = false; out.notes.push('Recycler: ball returned'); }

    if (left.length === 0) { this.newRack(); out.reracked = true; }
    else {
      const headDown = !left.some((p) => p.spot === Math.min(...Object.keys(this.rack).map(Number)));
      const was = f.pins; f.rackPins += ts.down; f.pins = left.map((p) => ({ ...p, left: (was.find((q) => q.id === p.id)?.left ?? 0) + 1 })); f.fresh = f.fresh && ts.down === 0 && !ts.stolen;
      f.split = isSplit(left, headDown, this.env().pinSpread);
      f.carry = ts.down > 0 ? +Math.max(0, ts.powerBeforeCall - 1).toFixed(2) : 0;   // Power stays lit while pins stand
      f.sudden = 0;
    }
    out.reached = f.score >= f.target;
    if (!out.reached && ts.ctx.env.raise) out.raised = f.target = Math.round(f.base * (1 + ts.ctx.env.raise * f.throws) / 50) * 50;   // the Grand Champion answers every ball
    out.outOfBalls = this.available().length === 0;
    return out;
  }

  canRewind() { return this.has('rewind') && !this.rewindUsed && !this.env().noRewind && !!this.f.history; }
  rewind() {
    const s = JSON.parse(this.f.history);
    Object.assign(this, { tokens: s.tokens, bag: s.bag, rack: s.rack, levels: s.levels, cutBonus: s.cutBonus, streak: s.streak, total: s.total, heat: s.heat, worth: s.worth, up: s.up ?? this.up, count: s.count, cards: s.cards, f: s.f });
    this.rewindUsed = true;
  }

  gain(n) { this.tokens = Math.max(0, this.tokens + n); if (n > 0) this.f.tokens += n; }

  // Rewards for a cleared frame, as readable lines.
  rewards() {
    const f = this.f, lines = [];
    const left = f.skipped ? 0 : this.available().length;
    lines.push({ label: f.boss ? BOSS[f.boss].name : 'Frame cleared', n: this.info().pay });
    if (left) lines.push({ label: `${left} ball${left > 1 ? 's' : ''} left over`, n: left });
    for (const c of this.cards) { const n = CARD[c.id].frameEnd?.(this); if (n) lines.push({ label: CARD[c.id].name, n }); }
    if (f.cashin && left) lines.push({ label: 'Cash In', n: left * 2 * f.cashin });
    if (f.main && this.prize.tokens) lines.push({ label: `Prize of ${this.arena.name}`, n: this.prize.tokens });
    if (f.money) { const sum = lines.reduce((a, l) => a + l.n, 0) + f.tokens; lines.push({ label: 'Money Ball doubles it', n: sum }); }
    return lines;
  }

  clearFrame(lines) {
    this.tokens += lines.reduce((a, l) => a + l.n, 0);
    this.cleared++;
    if (this.f.main && this.round === ROUNDS) this.won = true;
  }
  advance() {
    this.frame++;
    if (this.frame >= FRAMES) { this.frame = FRAMES - 1; this.floor = this.info().target; this.beenTo.push(this.plan.arena); this.met.push(...this.plan.bosses.filter(Boolean)); this.frame = 0; this.round++; this.rewindUsed = false; this.count = 1; this.passed = []; this.makeOffer(); }
    this.startFrame();
  }

  // --- one-use cards ----------------------------------------------------------------------------------------
  // Returns null if the card can be played now, else the reason it cannot.
  whyNot(id) {
    const f = this.f, used = f.hand.filter((h) => h.used);
    if (['extraturn', 'slotswap', 'endurance'].includes(id) && !used.length) return 'Roll a ball first';
    if (id === 'slotswap' && !this.available().length) return 'You need an unrolled ball to trade';
    if (id === 'turnskip' && f.main) return 'The last boss of a round cannot be skipped';
    if (id === 'cleansweep' && !f.pins.some((p) => p.type !== 'plain')) return 'No special pins on this rack';
    if (id === 'sudden' && !f.pins.some((p) => p.spot <= 3 && !p.twin)) return 'The front pins are already down';
    if (id === 'barrier' && this.env().noSaves) return 'The Gutter King forbids bumpers';
    if (['doubler', 'royal'].includes(id) && !f.fresh) return 'Needs a full rack';
    if (id === 'goldleaf' && !f.pins.some((p) => p.type === 'plain' && !p.twin)) return 'No plain pins on this rack';
    return null;
  }
  play(uidOrIndex) {
    const i = this.plays.findIndex((c) => c.uid === uidOrIndex);
    const card = this.plays[i], f = this.f;
    if (!card || this.whyNot(card.id)) return null;
    this.plays.splice(i, 1);
    const add = (id) => f.hand.push({ id, stars: 0, slot: undefined, temp: true, used: false });
    const back = (n) => { const u = f.hand.filter((h) => h.used); u.slice(-n).forEach((h) => { h.used = false; }); };
    switch (card.id) {
      case 'doubleslot': add('house'); add('house'); break;
      case 'tempslot': add(this.rng.pick(BALLS.filter((b) => b.rarity === 'rare' && b.tier <= this.tier())).id); break;
      case 'slotswap': { const out = this.available().sort((a, b) => BALL[a.id].price - BALL[b.id].price)[0]; out.out = true; f.hand[f.lastUsed].used = false; break; }
      case 'extraturn': f.hand[f.lastUsed].used = false; break;
      case 'endurance': back(2); break;
      case 'expander': f.expander = true; break;
      case 'doubler': f.doubler = true; this.newRack(); break;
      case 'royal': f.royal = true; this.newRack(); break;
      case 'doubledown': f.next.doubledown = true; break;
      case 'adrenaline': f.next.adrenaline = true; break;
      case 'focus': f.next.focus = true; break;
      case 'barrier': f.barrier = true; break;
      case 'surge': f.surge = (f.surge ?? 0) + 1; break;
      case 'flat': { const n = Math.round(f.target * 0.1); f.score += n; this.total += n; break; }
      case 'calledshot': f.next.called = true; break;
      case 'sidebet': f.next.bet = true; break;
      case 'sparetime': f.sparetime = true; break;
      case 'chainletter': f.letter = true; break;
      case 'cashin': f.cashin = (f.cashin ?? 0) + 1; break;
      case 'goldleaf': for (const p of f.pins.filter((q) => q.type === 'plain' && !q.twin).sort((a, b) => a.spot - b.spot).slice(0, 1)) { p.type = 'gold'; (f.gilt ??= {})[p.spot] = 'gold'; } break;
      case 'freshpaint': for (const s in this.rack) this.worth[s] = (this.worth[s] ?? 0) + 5; break;
      case 'turnskip': f.score = Math.max(f.score, f.target); f.skipped = true; break;
      case 'sudden': { const gone = f.pins.filter((p) => p.spot <= 3 && !p.twin); f.pins = f.pins.filter((p) => !gone.includes(p)); f.sudden = gone.length; f.rackPins += f.fresh ? 0 : gone.length; if (!f.pins.length) this.newRack(); break; }
      case 'cleansweep': f.pins = f.pins.filter((p) => p.type !== 'plain'); break;
    }
    return card;
  }

  // --- shop -------------------------------------------------------------------------------------------------
  // Seven things in three places. shelf = three that rotate: permanent cards, one-use cards and sometimes a ball. up = two lessons. pack = a box of pins and one other pack. A reroll changes the shelf only.
  openShop() {
    this.pack = null; this.shop = { reroll: 3, items: [], first: this.cleared === 1 && this.round === 1 }; const s = this.shop;
    const other = s.first ? PACK.cards : this.rng.weighted(PACKS.filter((q) => q.weight && q.id !== 'pins'), (q) => q.weight);
    if (this.perk.noPacks) { const { lane, balls } = this.lists(); s.items.push(...this.draw('ball', balls, 1, 0.5, { zone: 'pack', keep: true }), ...this.draw('card', lane, 1, 0.5, { zone: 'pack', keep: true })); }
    else for (const id of ['pins', other.id]) s.items.push({ type: 'pack', id, price: PACK[id].price, uid: uid++, zone: 'pack', keep: true });
    s.items.push(...this.lessons(2, { zone: 'up', keep: true }));
    s.off = this.perk.off ?? 0; s.free = !!this.boon.shop; if (this.boon.rolls) { s.rolls = this.boon.rolls; s.reroll = 0; } this.boon.shop = this.boon.rolls = 0;   // gifts from skipped frames
    this.stock(this.f.boss ? 'rack' : null); for (const it of s.items) if (it.keep) this.mark(it);
  }
  mark(it) { it.price = this.shop.free ? 0 : Math.max(1, it.price - (this.shop.off ?? 0)); }
  pool(list, extra = () => true) {
    const t = this.tier();
    return list.filter((x) => (x.tier ?? 0) <= t && x.rarity && x.rarity !== 'starter' && extra(x));
  }
  roll(list, luck = 0) { const w = { common: Math.max(2, 6 - luck * 3), rare: 3 + this.round * 0.5 + luck, legendary: 0.7 + this.round * 0.5 + luck * 0.8 }; return this.rng.weighted(list, (x) => w[x.rarity] ?? 1); }
  // Draw `n` different things of one type.
  draw(type, list, n, luck = 0, extra = {}) {
    const out = []; for (let k = 0; k < n; k++) { const free = list.filter((x) => !out.some((i) => i.id === x.id)); if (!free.length) break; const x = this.roll(free, luck); out.push({ type, id: x.id, price: x.price, uid: uid++, ...(x.spot ? { spot: +this.rng.pick(Object.keys(this.rack)) } : {}), ...extra }); } return out;
  }
  lists() { const owned = (x) => !this.cards.some((c) => c.id === x.id); return { lane: this.pool(CARDS, (c) => c.kind === 'lane' && !c.rack && owned(c)), play: this.pool(CARDS, (c) => c.kind === 'play'), hits: this.pool(CARDS, (c) => c.kind === 'hit' && (c.id !== 'upspecial' || Object.values(this.rack).some((t) => PIN[t].fx[1] === 'x'))), pins: this.pool(PINS), balls: this.pool(BALLS) }; }
  // Upgrades lean towards the throws you have already trained, so a plan can be followed.
  lessons(n, extra = {}) { const { hits } = this.lists(), out = []; while (out.length < n && out.length < hits.length) { const x = this.rng.weighted(hits.filter((h) => !out.some((o) => o.id === h.id)), (h) => (h.rarity === 'rare' ? 0.8 : 1) * (1 + 0.7 * ((this.levels[h.call] ?? 1) - 1))); out.push({ type: 'card', id: x.id, price: x.price, uid: uid++, ...extra }); } return out; }
  // What stands on the shelf rotates: never the same mix three times running, and at most one ball.
  stock(extra = null) {
    const s = this.shop, { lane, play, balls } = this.lists(), past = this.mixes ??= [], name = s.first || extra === 'rack' ? 'cards' : this.rng.weighted(Object.keys(MIXES).filter((m) => !(past.at(-1) === m && past.at(-2) === m)), (m) => MIXES[m].w);
    this.mixes = [...past, name].slice(-2); s.mix = MIXES[name].on.slice(); const lanes = this.draw('card', s.first ? lane.filter((c) => c.tally || c.onFall) : lane, 2), plays = this.draw('card', play, 2), ball = this.draw('ball', balls, 1);
    // rack upgrades only turn up after a boss, in place of one permanent card
    const rack = extra === 'rack' ? this.pool(CARDS, (c) => c.rack && this.rackCardOk(c.id)) : []; if (rack.length) { lanes.unshift(...this.draw('card', rack, 1)); s.mix[0] = 'rack'; }
    s.items = [...s.mix.map((k, slot) => { const x = (k === 'ball' ? ball : k === 'play' ? plays : lanes).shift(); if (!x) return x; const it = { ...x, zone: 'shelf', slot }; this.mark(it); return it; }).filter(Boolean), ...s.items.filter((i) => i.keep)];
    for (const it of s.items) if (it.slot === undefined) for (it.slot = 0; s.items.some((o) => o !== it && o.zone === it.zone && o.slot === it.slot);) it.slot++;   // its place, kept when a neighbour is sold
  }
  // Break the seal: pay, then see what is inside. The choice is kept on the run so a reload cannot reroll it.
  openPack(item) { if (this.whyNotBuy(item)) return null; this.tokens -= item.price; this.shop.items = this.shop.items.filter((i) => i !== item); return (this.pack = this.filled(item.id)); }
  filled(id) {
    const p = PACK[id], { lane, play, pins, balls } = this.lists(), z = { price: 0, prize: true };
    const options = id === 'champion' ? this.prizes() : id === 'pins' ? this.draw('pin', pins, p.show, 1, z) : id === 'balls' ? this.draw('ball', balls, p.show, 1, z) : id === 'coach' ? this.lessons(p.show, z)
      : id === 'lucky' ? this.rng.shuffle([...this.draw('card', lane, 2, 2, z), ...this.draw('pin', pins, 1, 2, z), ...this.draw('ball', balls, 1, 2, z), ...(this.rng.chance(0.5) ? this.lessons(1, z) : this.draw('card', play, 1, 2, z))])
        : this.rng.shuffle([...this.draw('card', lane, 2, 1, z), ...this.lessons(1, z)]);
    return { id, options, picks: Math.min(p.pick, options.length), sealed: true };
  }
  // Beating an alley's last boss opens the prize it promised.
  alleyPrize() { const id = this.prize.pack; return (this.pack = id ? this.filled(id) : null); }
  rackCardOk(id) {
    if (this.has(id)) return false; if (id === 'extraslot' || id === 'overload') return this.bag.length < this.maxBalls;
    if (id === 'pinheavy') return !this.rack[13];
    if (id === 'sparse') return Object.values(this.rack).filter((t) => t === 'plain').length > 3;
    if (id === 'mirrorrack') return Object.keys(this.rack).some((s) => this.rack[s] !== 'plain' && MIRROR[s] && MIRROR[s] !== +s);
    return true;
  }
  reroll() { const s = this.shop; if (this.tokens < s.reroll) return false; if (s.rolls) { if (!--s.rolls) s.reroll = 3; } else { this.tokens -= s.reroll; s.reroll++; } s.free = false; s.first = false; this.stock(); return true; }

  // Returns null if it can be bought, else the reason. Pins need a `spot`, balls need a `slot` or a duplicate to polish.
  whyNotBuy(item) {
    if (this.tokens < item.price) return 'Not enough tokens';
    if (item.type === 'card') {
      const c = CARD[item.id];
      if (c.kind === 'lane' && this.cards.length >= this.slots) return `You can hold ${this.slots} permanent cards. Sell one first`;
      if (c.kind === 'play' && this.plays.length >= PLAY_SLOTS) return 'You can hold 3 one-use cards';
    }
    return null;
  }
  buy(item, where) {
    if (this.whyNotBuy(item)) return false;
    if (item.type === 'pin') { if (!this.rack[where]) return false; this.rack[where] = item.id; }
    else if (item.type === 'ball') {
      const twin = this.bag.findIndex((b) => b.id === item.id && b.stars < 3);
      if (where === undefined && twin < 0) return false;
      if (twin >= 0) this.bag[twin].stars++;
      else { this.bag[where] = { ...this.bag[where], id: item.id, stars: 0 }; }
    } else {
      const c = CARD[item.id];
      if (c.kind === 'lane') this.take(c.id, item.uid, { paid: item.price, ...(item.spot ? { spot: item.spot } : {}) });
      else if (c.kind === 'play') this.plays.push({ id: c.id, uid: item.uid, paid: item.price });
      else this.learn(c.id);
    }
    this.tokens -= item.price;
    if (this.shop) this.shop.items = this.shop.items.filter((i) => i !== item);
    if (this.pack?.options.includes(item)) { this.pack.options = this.pack.options.filter((i) => i !== item); this.pack.picks--; }
    return true;
  }
  // An upgrade for one kind of throw or pin works from the moment you take it.
  // What a lesson changes, as counters: { label, was, now, kind }. The card and the buying animation both show it.
  lesson(id) {
    const c = CARD[id]; if (c.call) { const n = this.levels[c.call] ?? 1, a = callValue(c.call, n), b = callValue(c.call, n + 1); return { name: CALLS[c.call].name, level: n, rows: [{ label: 'Pinfall', was: a.pins, now: b.pins, kind: 'p' }, { label: 'Power', was: a.x, now: b.x, kind: 'x' }] }; }
    const p = (name, was, n) => ({ name, rows: [{ label: 'Pinfall', was, now: was + n, kind: 'p' }] }), w = (s) => 10 + (this.worth[s] ?? 0);
    return { upchain: () => p('Chained pins', 10 + this.up.chain, 6), uphead: () => p('Front pin', w(1), 40), upcorner: () => p('Back corners', Math.max(w(7), w(10)), 30), upspecial: () => ({ name: 'Special pins', rows: [{ label: 'Power', was: this.up.special, now: +(this.up.special + 0.4).toFixed(2), kind: 'plus' }] }) }[id]();
  }
  learn(id) { const c = CARD[id]; if (c.call) this.levels[c.call] = (this.levels[c.call] ?? 1) + 1; else c.apply(this); }
  // Hang a permanent card in its slot. Some change your bag or rack for as long as they hang there.
  take(id, u = uid++, extra = {}) {
    const c = { id, uid: u, ...extra }; this.cards.push(c);
    if (id === 'extraslot') this.bag.push({ id: 'house', stars: 0, card: u });
    if (id === 'overload') this.bag.push({ id: 'house', stars: 0, card: u, overload: true, rest: false });
    if (id === 'pinheavy') c.pins = [12, 13, 14].filter((s) => !this.rack[s]).map((s) => { this.rack[s] = 'plain'; return s; });
    if (id === 'sparse') c.pins = Object.keys(this.rack).map(Number).filter((s) => this.rack[s] === 'plain').sort((p, q) => q - p).slice(0, 2).map((s) => { delete this.rack[s]; return s; });
    return c;
  }
  // The card is gone, and so is what it brought.
  lose(c) {
    const i = this.bag.findIndex((b) => b.card === c.uid); if (i >= 0) { this.bag.splice(i, 1); for (const h of this.f?.hand ?? []) if (h.slot === i && !h.temp) { h.slot = undefined; h.temp = true; } else if (h.slot > i) h.slot--; }
    if (c.id === 'pinheavy') for (const s of c.pins ?? []) delete this.rack[s];
    if (c.id === 'sparse') for (const s of c.pins ?? []) this.rack[s] ??= 'plain';
  }
  sellCard(id) {
    for (const list of [this.cards, this.plays]) {
      const i = list.findIndex((c) => c.uid === id);
      if (i >= 0) { const [c] = list.splice(i, 1); this.lose(c); const v = Math.max(1, Math.floor(CARD[c.id].price / 2)); this.tokens += v; return v; }
    }
    return 0;
  }
  moveCard(id, to) { const i = this.cards.findIndex((c) => c.uid === id); if (i < 0) return; const [c] = this.cards.splice(i, 1); this.cards.splice(to, 0, c); }

  // What a Champion Pack holds: a good card, a good ball and a rack upgrade.
  prizes() {
    const owned = (x) => !this.cards.some((c) => c.id === x.id), good = (x) => x.rarity !== 'common', out = [];
    const push = (type, list) => { if (list.length) { const x = this.rng.pick(list); out.push({ type, id: x.id, price: 0, uid: uid++, prize: true }); } };
    push('card', this.pool(CARDS, (c) => c.kind === 'lane' && !c.rack && owned(c) && good(c)));
    push('ball', this.pool(BALLS, good));
    push('card', this.pool(CARDS, (c) => c.rack && this.rackCardOk(c.id)));
    return out;
  }

  // --- save -------------------------------------------------------------------------------------------------
  toJSON() { const { rng, ...rest } = this; return { ...rest, rngState: rng.s, uid }; }
  static from(data) {
    const r = Object.create(Run.prototype); const { rngState, uid: u, ...rest } = data;
    Object.assign(r, rest); r.rng = new Rng(1); r.rng.s = rngState; uid = Math.max(uid, u ?? 1);
    r.boon = { balls: [], calm: 0, shop: 0, rolls: 0, ...r.boon }; r.up ??= { chain: 0, special: 0 }; r.levels ??= {}; r.gifts ??= {}; r.floor ??= 0; r.skips ??= 0; r.passed ??= []; if (r.shop && !r.shop.mix) r.openShop();   // a shop saved before its shelf rotated
    if (!r.plan) { Object.assign(r, { heat: 0, worth: {}, count: 1, beenTo: [], met: [], day: Date.now(), final: 'kingpin' }); r.makeOffer(); r.choosing = false; r.plan = { ...r.plan, arena: ARENA[r.arenas?.[r.round - 1]] ? r.arenas[r.round - 1] : 'regular' }; r.startFrame(); }   // a run saved by an older version
    return r;
  }
}
const MIXES = { cards: { w: 5, on: ['lane', 'lane', 'play'] }, mixed: { w: 3, on: ['lane', 'play', 'ball'] }, tickets: { w: 3, on: ['play', 'play', 'ball'] } };
const MIRROR = { 1: 1, 2: 3, 3: 2, 4: 6, 5: 5, 6: 4, 7: 10, 8: 9, 9: 8, 10: 7, 11: 15, 12: 14, 13: 13, 14: 12, 15: 11 };
const LEFT = new Set([2, 4, 7, 8, 11, 12]);
