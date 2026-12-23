// Turns physics events into score, one readable entry at a time. The order pins fall in is the order they pay.
import { BALL } from './data/balls.js';
import { PIN } from './data/pins.js';
import { CARD } from './data/cards.js';
import { RULES, BOOSTS } from './data/arenas.js';
import { pierces } from './physics.js';

export const CALLS = {
  strike: { name: 'Strike', pins: 50, x: 2, upPins: 30, upX: 0.5 },
  split: { name: 'Split Saved', pins: 40, x: 2.5, upPins: 40, upX: 0.8 },
  spare: { name: 'Spare', pins: 30, x: 1.5, upPins: 35, upX: 0.6 },
  crowd: { name: 'Crowd', pins: 20, x: 1, upPins: 30, upX: 0.5, hint: '7 or more pins' },
  cluster: { name: 'Cluster', pins: 10, x: 1, upPins: 30, upX: 0.6, hint: '4 to 6 pins' },
  pickoff: { name: 'Pick-off', pins: 5, x: 1, upPins: 30, upX: 0.8, hint: '1 to 3 pins' },
  double: { name: 'Strikes in a Row', pins: 0, x: 1, upPins: 60, upX: 0.4 },   // paid on top of the strike, from the second one in a row; nothing until you train it
  gutter: { name: 'Nothing', pins: 0, x: 0, upPins: 0, upX: 0 },
};
export function callValue(id, level = 1) {
  const c = CALLS[id];
  return { pins: c.pins + c.upPins * (level - 1), x: +(c.x + c.upX * (level - 1)).toFixed(2) };
}

// How high a kind of throw stands right now: what you have trained it to, plus what this alley adds.
export const levelOf = (run, id) => (run.levels?.[id] ?? 1) + (BOOSTS[run.arena?.boost]?.call === id ? BOOSTS[run.arena.boost].n : 0);

// Two or more groups of standing pins with a gap between them and the front pin gone.
export function isSplit(left, headDown, spread = 1) {
  if (left.length < 2 || !headDown) return false;
  const seen = new Set([0]), stack = [0];
  while (stack.length) {
    const a = left[stack.pop()];
    left.forEach((b, i) => { if (!seen.has(i) && Math.hypot(a.x - b.x, a.z - b.z) < 0.36 * Math.max(1, spread)) { seen.add(i); stack.push(i); } });
  }
  return seen.size < left.length;
}

export class ThrowScore {
  // ctx: { ball:{id,stars}, fused, carry, cards, run, frame, env, fresh, startCount, rackPins, power, quick, split, exempt }
  constructor(ctx) {
    this.ctx = ctx;
    this.entries = [];
    this.P = 0; this.M = 1; this.flat = 0; this.tokens = 0;
    this.down = 0; this.chains = 0; this.directs = new Set(); this.ice = false; this.mirrorUsed = false;
    this.cuts = []; this.broken = []; this.paid = 0; this.order = [];
    const def = BALL[ctx.ball.id], stars = ctx.ball.stars ?? 0;
    this.kinds = new Set([ctx.ball.id, ...(ctx.fused ? [ctx.fused.id] : []), ...(ctx.partner ? [ctx.partner.id] : [])]);
    this.boost = BOOSTS[ctx.run.arena?.boost] ?? {};
    this.count = ctx.run.has?.('headcount') ? ctx.run.count ?? 1 : 1;   // Head Count: how many times each pin counts
    if (ctx.carry > 0) this.add({ src: 'carry', label: 'Power kept', dM: ctx.carry });
    const p = (def.pins ?? 0) + stars * 15, m = (def.power ?? 0) + stars * 2;
    if (p || m) this.add({ src: 'ball', label: stars ? `${def.name} ${'★'.repeat(stars)}` : def.name, dP: p, dM: m });
    if (this.kinds.has('slingshot')) { const k = Math.round(Math.max(0, Math.min(1, ctx.power / 1.25)) * 8); if (k) this.add({ src: 'ball', label: 'Slingshot', dM: k }); }
    if (ctx.frame.sudden) { this.add({ src: 'card', id: 'sudden', label: 'Sudden Strike', dP: ctx.frame.sudden * 10 }); }
    this.hook('start');
  }

  add(e) {
    if (e.xP) e = { ...e, dP: Math.round(this.P * (e.xP - 1)) };   // times Pinfall: worth more the more Pinfall came before it
    if (e.dP) this.P += e.dP;
    if (e.dM) this.M += e.dM;
    if (e.xM !== undefined && e.xM !== 1) this.M *= e.xM;
    if (e.flat) this.flat += e.flat;
    if (e.tokens) this.tokens += e.tokens;
    this.M = Math.round(this.M * 100) / 100;
    const entry = { ...e, P: this.P, M: this.M, total: this.total };
    this.entries.push(entry);
    return entry;
  }
  get total() { return Math.round(this.P * this.M + this.flat); }

  hook(name, arg) {
    const rule = RULES[this.ctx.run.arena?.rule]?.[name], own = rule?.(this, arg); if (own) this.add({ src: 'alley', ...own });
    for (const [i, c] of this.ctx.cards.entries()) {
      // Copycat pays whatever the card on its right pays; two in a row look further along
      let k = i; while (CARD[this.ctx.cards[k]?.id]?.copy) k++; const d = this.ctx.cards[k]; if (!d || (k !== i && name !== 'tally')) continue;
      const fn = CARD[d.id][name];
      if (!fn) continue;
      const out = fn(this, arg, d, k);
      if (out) for (const e of [].concat(out)) this.add({ src: 'card', id: c.id, uid: c.uid, label: CARD[c.id].name, ...e });
    }
  }

  // A special pin pays a multiplier. Mirror Ball doubles up the first one.
  special(x, ev, label) {
    this.paid++; x = +(x + (this.ctx.run.up?.special ?? 0) + (this.boost.special ?? 0)).toFixed(2);
    this.add({ src: 'pin', pin: ev.pin, kind: ev.kind, order: ev.order, label, xM: x, at: ev });
    if (this.kinds.has('mirror') && !this.mirrorUsed) {
      this.mirrorUsed = true;
      this.add({ src: 'ball', label: 'Mirror Ball', xM: x, at: ev });
    }
    this.hook('onSpecial', ev);
  }

  event(ev) {
    switch (ev.type) {
      case 'direct':
        if (this.directs.has(ev.pin)) break;
        this.directs.add(ev.pin);
        if (this.kinds.has('shrunken')) this.add({ src: 'ball', label: 'Tiny touch', dM: 4, at: ev });
        break;
      case 'fall': this.fall(ev); break;
      case 'iron': this.special(1.5, { ...ev, kind: 'iron' }, 'Iron'); break;
      case 'swap': this.add({ src: 'pin', kind: 'switch', pin: ev.pin, label: 'Switcheroo', dM: 3, at: ev }); break;
      case 'ice': this.ice = true; this.add({ src: 'pin', kind: 'ice', pin: ev.pin, label: 'Ice', dM: 1, at: ev }); break;
      case 'mystery': {
        const e = { src: 'pin', kind: 'mystery', pin: ev.pin, at: ev };
        if (ev.roll === 'tokens') this.add({ ...e, label: '+3 tokens', tokens: 3 });
        else if (ev.roll === 'double') this.special(2, { ...ev, kind: 'mystery' }, 'Mystery x2');
        else if (ev.roll === 'power') this.add({ ...e, label: 'Mystery', dM: 6 });
        else if (ev.roll === 'jackpot') this.special(5, { ...ev, kind: 'mystery' }, 'JACKPOT');
        else if (ev.roll === 'dud') this.add({ ...e, label: 'Dud' });
        break;
      }
      case 'bank': if (this.kinds.has('bouncy') && ev.kind !== 'kickback') this.add({ src: 'ball', label: 'Bank', dM: 3, at: ev }); break;
      case 'portal': this.hook('onPortal', ev); break;
    }
  }

  fall(ev) {
    if (ev.cause === 'rival') { this.stolen = (this.stolen ?? 0) + 1; return; }   // his pin, his points
    this.down++;
    this.order.push({ spot: ev.spot, kind: ev.kind, cause: ev.cause });
    const { env, run } = this.ctx;
    if (ev.cause === 'void') { this.add({ src: 'pin', pin: ev.pin, kind: ev.kind, order: ev.order, cause: 'void', label: 'Void', flat: Math.round(this.ctx.frame.target * 0.06), at: ev }); return; }
    let dP = 10 + (env.pinValue ?? 0) + (run.worth?.[ev.spot] ?? 0), dM = 0;
    if (ev.burning) dP += 10;
    if (ev.frozen) dP += 10;
    if (ev.plasma) dM = 2;
    if (ev.cause === 'chain') { this.chains++; dM = 1 + (this.ice ? 1 : 0) + (this.ctx.frame.letter ? 2 : 0); dP += (run.up?.chain ?? 0) + (this.boost.chain ?? 0); }
    if (ev.spot >= 7) dP += this.boost.back ?? 0; if (ev.spot === 1) dP += this.boost.head ?? 0;
    dP *= this.count; this.pinSum = (this.pinSum ?? 0) + dP;
    this.add({ src: 'pin', pin: ev.pin, kind: ev.kind, order: ev.order, cause: ev.cause, label: ev.cause === 'chain' ? 'Chain' : 'Hit', dP, dM, at: ev });
    this.hook('onFall', ev);
    if (ev.kind === 'glass') { this.broken.push(ev.spot); this.special(3, ev, 'Glass'); }
    if (ev.kind === 'gold') this.special(ev.cause === 'ball' ? 2.5 : 1.5, ev, 'Gold');
    if (ev.kind === 'cutter') this.cuts.push(ev.spot);
  }

  // Once the pins have settled: name the throw, then cards from left to right, then boss taxes.
  tally(left) {
    const { ctx } = this, f = ctx.frame, run = ctx.run;
    const cleared = left.length === 0 && this.down > 0 && !this.stolen;
    let call = 'gutter';
    if (cleared) call = ctx.fresh ? 'strike' : ctx.split ? 'split' : 'spare';
    else if (this.down >= 7) call = 'crowd';
    else if (this.down >= 4) call = 'cluster';
    else if (this.down >= 1) call = 'pickoff';
    this.call = call; this.cleared = cleared; this.left = left.length;
    if (call === 'gutter') { this.M = this.flat ? this.M : 0; this.hook('onMiss'); }
    else {
      this.powerBeforeCall = this.M;
      if (this.kinds.has('planet')) { run.levels[call] = (run.levels[call] ?? 1) + 1; this.levelled = call; }
      const level = this.level = levelOf(run, call), v = callValue(call, level);
      const again = call === 'spare' || call === 'split' ? ctx.rackPins * 10 : 0;
      this.add({ src: 'call', id: call, label: CALLS[call].name, level, dP: v.pins + again, xM: v.x, again });
      const row = run.levels?.double ?? 1; if (call === 'strike' && run.streak > 0 && row > 1) { const d = callValue('double', row); this.add({ src: 'call', id: 'double', label: CALLS.double.name, level: row, dP: d.pins, xM: d.x }); }
      if (run.perk?.xM) this.add({ src: 'call', id: 'bag', label: run.perk.name, xM: run.perk.xM });
      this.hook('tally');
      if (run.cutBonus) this.add({ src: 'cut', label: 'Cut spots', xM: 1 + run.cutBonus });
      if (f.surge) this.add({ src: 'card', id: 'surge', label: 'Score Surge', xM: 2 ** f.surge });
      if (f.sparetime && (call === 'spare' || call === 'split')) this.add({ src: 'card', id: 'sparetime', label: 'Spare Time', xM: 2 });
      if (this.called && cleared) this.add({ src: 'card', id: 'calledshot', label: 'Called Shot', xM: 3 });
      if (this.bet && cleared) this.add({ src: 'card', id: 'sidebet', label: 'Side Bet', tokens: 5 });
      if (this.kinds.has('glass')) this.add({ src: 'ball', label: 'Glass Ball', xM: 2 });
      if (!ctx.exempt) {
        if (ctx.env.pierceTax && ![...this.kinds].some(pierces)) this.add({ src: 'boss', label: 'Shield tax', xM: ctx.env.pierceTax });

      }
    }
    return this;
  }
}
