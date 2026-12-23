// Thirty-four bosses. Fourteen small ones (also met in a tiny version), twelve big ones, and eight that only ever wait in the last frame.
// env(e, size): size 0 = tiny, 1 = small, 2 = big, 3 = final. `ease` scales the frame's target for [tiny, small] or [big / final], measured with tools/balance.js.
// It never drops below 0.8: a boss that needs more help than that gets a gentler trick instead. `balls` = extra Rental Balls for that frame.
// `tag` keeps a boss away from alleys that already do the same thing to the lane.
import { LANE, setterMove } from '../lane.js';
import { hashSeed } from '../rng.js';
export const SIZES = ['Tiny boss', 'Small boss', 'Big boss', 'Final boss'];
// Where the pinball bumpers stand, near to far. There is always a way through.
const POPS = [[[0, 6.2], [-0.17, 11.4], [-0.38, 8.8]], [[-0.05, 8.6], [-0.36, 5.6], [0.4, 11.8]], [[-0.13, 11.6], [0.02, 5.2], [-0.4, 8.0]]];
// Where the popcorn lands.
const CORN = [[[0.09, 6.1], [-0.34, 9], [0.29, 11.5]], [[0.06, 6.2], [0.33, 7.9], [-0.34, 11.1]], [[0.17, 8.8], [-0.34, 5.3], [-0.3, 11.8]]];   // the middle is shut, a slanted line to the pocket is always open
export const BOSSES = [
  { id: 'gutterking', kind: 'small', name: 'The Gutter King', color: '#7a8f2a', text: 'Blocks sit on the lane edges.', ease: [0.9, 0.85],
    env: (e, size) => { e.blocks = size ? 0.12 : 0.1; if (size) e.noSaves = true; } },
  { id: 'slime', kind: 'small', tag: 'slick', name: 'The Slick Slime', color: '#3fa34d', text: 'The whole lane is slippery. Hook hardly grips.', ease: [0.95, 0.95],
    env: (e, size) => { e.oilEnd = LANE.length - 2; e.oilMu = 0.02; e.dryMu = size ? 0.1 : 0.15; } },
  { id: 'anchor', kind: 'small', tag: 'heavy', name: 'The Heavyweight Anchor', color: '#5b6470', text: 'Standard pins wear heavy armour.', ease: [0.95, 0.85],
    env: (e, size) => { e.armor = size ? 1.6 : 1.3; } },
  { id: 'carpet', kind: 'small', tag: 'slow', name: 'The Friction Carpet', color: '#a23b72', text: 'A strip of carpet drags your ball down.', ease: [0.8, 0.85],
    env: (e, size) => { e.carpet = [size ? 4.5 : 5.5, 8]; e.carpetDrag = size ? 4.2 : 3.2; } },
  { id: 'drifting', kind: 'small', name: 'The Drifting Pins', color: '#2a9d9d', text: 'The rack backs away from your ball.', ease: [0.85, 0.85],
    env: (e, size) => { const v = size ? 0.4 : 0.25; e.rackMotion = (t, s) => ({ x: 0, z: s < 0 ? 0.7 : 0.7 - Math.min(0.98, s * v) }); } },
  { id: 'crosswind', kind: 'small', tag: 'push', name: 'The Crosswind', color: '#4b8fd6', text: 'Two big fans shove your ball sideways. Your line does not show it, so aim into the wind.', ease: [0.9, 0.85],
    env: (e, size, run) => { const h = hashSeed(`${run?.seed}/${run?.round}/${run?.frame}`); e.wind = (size ? [0.17, 0.2, 0.23] : [0.1, 0.12, 0.14])[h % 3] * (h & 8 ? 1 : -1); } },
  { id: 'toll', kind: 'small', name: 'The Toll Keeper', color: '#d08a1c', text: 'Every ball you roll costs a token.', ease: [1, 1],
    env: (e, size) => { e.toll = size ? 2 : 1; } },
  { id: 'shrinker', kind: 'small', name: 'The Shrinker', color: '#8a4fd0', text: 'All of your balls are smaller.', ease: [0.9, 0.85],
    env: (e, size) => { e.ballSize = (e.ballSize ?? 1) * (size ? 0.84 : 0.91); } },
  { id: 'pinball', kind: 'small', name: 'The Pinball Machine', color: '#ff3d8b', text: 'Bumpers kick your ball around, and they move after every ball. You get one more ball.', ease: [0.9, 0.85], balls: 1,
    env: (e, size, run) => { const n = (run?.f?.throws ?? 0) + (run?.frame ?? 0), L = POPS[n % POPS.length], s = n % 2 ? -1 : 1; e.pops = L.slice(0, size ? 3 : 2).map(([x, d]) => [x * s, d, 0.08]); e.bumpers = true; } },
  { id: 'curler', kind: 'small', name: 'The Curling Stone', color: '#3d6fa8', text: 'A heavy stone sits in your way. Smash it into the pins, or roll past it.', ease: [0.85, 0.8],
    env: (e, size, run) => { const h = hashSeed(`${run?.seed}/${run?.round}/${run?.frame}/${run?.f?.throws ?? 0}`), x = [-0.16, -0.08, 0, 0.08, 0.16][h % 5]; e.stones = [{ x, d: 13.6, r: size ? 0.18 : 0.16, m: size ? 9 : 6 }]; } },
  { id: 'windmill', kind: 'small', name: 'The Windmill', color: '#1f9e8f', text: 'Sails sweep the lane. Roll between them.', ease: [0.9, 0.9],
    env: (e, size) => { e.mill = { d: 3.4, h: 0.5, R: 0.45, n: 3, period: size ? 6 : 7 }; } },
  { id: 'train', kind: 'small', name: 'The Toy Train', color: '#e0452b', text: 'A train crosses the lane. If it meets your ball, it takes it away.', ease: [0.9, 0.9],
    env: (e, size) => { e.train = { d: 8.2, v: size ? 1.35 : 1.1, span: 5, gap: 0.33, cars: size ? 4 : 3 }; } },
  { id: 'popcorn', kind: 'small', tag: 'slow', name: 'The Popcorn Spill', color: '#e8a21c', text: 'Heaps of popcorn slow your ball and push it aside. They move after every ball.', ease: [0.9, 1],
    env: (e, size, run) => { const n = (run?.f?.throws ?? 0) + (run?.frame ?? 0), s = n % 2 ? -1 : 1; e.corn = CORN[n % CORN.length].slice(0, size ? 3 : 2).map(([x, d]) => [x * s, d, 0.14]); } },
  { id: 'magnetrail', kind: 'small', tag: 'push', name: 'The Rail Magnet', color: '#c22f5e', text: 'A magnet runs up and down beside the lane and pulls your ball its way.', ease: [0.95, 0.85],
    env: (e, size, run) => { const h = hashSeed(`${run?.seed}/${run?.round}/${run?.frame}`); e.rail = { side: h & 4 ? 1 : -1, d0: 2.6, d1: 13, pull: size ? 1.25 : 0.85, period: 5.2 }; } },

  { id: 'collector', kind: 'big', name: 'The Pin Collector', color: '#3f6fb5', text: 'One pin wears a shield. It eats the first hit.', bad: 'Balls that cannot pierce score 10% less. You get one more ball.', ease: [0.85], balls: 1,
    env: (e) => { e.shields = 1; e.pierceTax = 0.9; } },
  { id: 'splitmaster', kind: 'big', name: 'The Split Master', color: '#b5432f', text: 'Flips your rack left to right as you let go.', bad: 'Your aim arrow is tiny.', ease: [0.85],
    env: (e) => { e.flip = true; e.noAim = true; } },
  { id: 'phantom', kind: 'big', name: 'The Phantom Rack', color: '#6b5ca5', text: 'Some pins are missing. The rest fade from sight.', bad: 'Your aim shakes half as much again.', ease: [0.85],
    env: (e) => { e.missing = 2; e.hidden = true; e.swayMul = 1.5; } },
  { id: 'shifting', kind: 'big', name: 'The Shifting Rack', color: '#c77d1e', text: 'The rack slides from side to side.', bad: 'Rewind is switched off.', ease: [0.85],
    env: (e) => { e.rackMotion = (t) => ({ x: Math.sin(t * 2.1) * 0.12, z: 0 }); e.noRewind = true; } },
  { id: 'longhaul', kind: 'big', name: 'The Long Haul', color: '#d1481f', text: 'The lane is more than half as long again.', bad: 'Small misses grow on the way.', ease: [0.85],
    env: (e) => { e.extra = 9; e.oilEnd = LANE.length - 5.5; e.swayMul = 1.3; } },
  { id: 'separator', kind: 'big', name: 'The Separator', color: '#0f9d8a', text: 'A wide lane. Five pins left, five pins right, nothing between.', bad: 'One ball can only reach one side, so you get two more.', ease: [0.85], balls: 2,
    env: (e) => { e.wide = 0.36; e.apart = 0.55; } },
  { id: 'castle', kind: 'big', name: 'The Castle Wall', color: '#2f8fd6', text: 'A brick wall guards every new rack. Smash through it.', bad: 'Your first ball loses speed in the bricks.', ease: [1],
    env: (e, size, run) => { if (run?.f?.fresh ?? true) e.wall = 2; } },
  { id: 'wrecker', kind: 'big', name: 'The Wrecking Ball', color: '#e07b12', text: 'An iron ball swings across the lane. Time your roll.', bad: 'It knocks your ball into the gutter.', ease: [0.9],
    env: (e) => { e.wreck = [{ d: 10.2, r: 0.19, L: 1.45, amp: 0.62, period: 2.9 }]; } },
  { id: 'trapdoor', kind: 'big', name: 'The Trapdoors', color: '#6a3fd6', text: 'Hatches open on one side, then the other. Pick your side and your moment.', bad: 'A ball that falls in is gone.', ease: [1],
    env: (e) => { e.traps = [[-1, 4.8, 0], [1, 4.8, 0.5], [-1, 8.4, -0.12], [1, 8.4, 0.38]].map(([s, d, phase]) => ({ x: s * 0.2665, d, w: 0.5, l: 0.7, period: 3.8, phase })); } },
  { id: 'hand', kind: 'big', tag: 'push', name: 'The Giant\'s Hand', color: '#c98a1a', text: 'A giant finger flicks your ball aside. Aim to the other side.', bad: 'It changes sides after every ball.', ease: [1],
    env: (e, size, run) => { e.flick = { d: 6, side: (run?.f?.throws ?? 0) % 2 ? -1 : 1, v: 0.3 }; } },
  { id: 'turntable', kind: 'big', tag: 'push', name: 'The Turntable', color: '#4a3bd0', text: 'A giant record turns in the lane and swings your ball round. It stops, then spins back.', bad: 'The line does not show the spin.', ease: [1],
    env: (e) => { e.disc = { d: 6.2, r: 0.49, w: 2.6, grip: 0.14, period: 6 }; } },
  { id: 'seesaw', kind: 'big', tag: 'push', name: 'The Seesaw Lane', color: '#18a08c', text: 'The lane tips left, then right, and your ball rolls downhill.', bad: 'Let go as it levels out, or aim uphill.', ease: [0.8],
    env: (e) => { e.seesaw = { d0: 3.4, d1: 12.6, a: 0.105, period: 5 }; } },

  { id: 'deepend', kind: 'final', tag: 'slick', name: 'The Deep End', color: '#0a8fc4', text: 'Open water in the lane. Roll fast and your ball skips across.', bad: 'Too slow and it sinks.', ease: [0.85],
    env: (e) => { e.water = [5, 10.6]; } },
  { id: 'kingpin', kind: 'final', name: 'The Kingpin', color: '#c4262f', text: 'A giant pin stands in the middle of your rack.', bad: 'It hardly moves, and it shields the pins behind it.', ease: [1],
    env: (e) => { e.kingpin = 1.55; } },
  { id: 'gatekeeper', kind: 'final', name: 'The Gatekeeper', color: '#e0a010', text: 'A gate slides across the lane. Time your roll.', bad: 'Hit it and your ball is thrown in the gutter.', ease: [0.85],
    env: (e) => { e.gate = { d: 10.4, w: 0.24, reach: 0.4, period: 3.4 }; } },
  { id: 'carousel', kind: 'final', name: 'The Carousel', color: '#d6489a', text: 'Your rack rides round in circles.', bad: 'It never stands still.', ease: [0.85],
    env: (e) => { e.rackMotion = (t) => ({ x: Math.sin(t * 2) * 0.1, z: Math.cos(t * 2) * 0.1 - 0.02 }); } },
  { id: 'champion', kind: 'final', name: 'The Grand Champion', color: '#2f6bd6', text: 'The score to beat goes up 8% with every ball you roll.', bad: 'Your aim shakes half as much again.', ease: [0.85],
    env: (e) => { e.raise = 0.08; e.swayMul = 1.5; } },
  { id: 'rival', kind: 'final', name: 'The Rival', color: '#c21f3a', text: 'The Rival rolls a ball every time you do. Roll hard and get there first.', bad: 'Pins the Rival hits first pay you nothing.', ease: [0.85],
    env: (e, size, run) => { e.rival = { side: (run?.f?.throws ?? 0) % 2 ? 1 : -1, power: 0.58 }; } },
  { id: 'kraken', kind: 'final', name: 'The Kraken', color: '#7a2fb8', text: 'Three tentacles slam down in a wave, then rise again. Roll while they are up.', bad: 'If one catches your ball, it goes in the gutter.', ease: [1],
    env: (e) => { e.arms = [[-1, 5.6, 0], [1, 8.4, -0.07], [-1, 11.2, -0.14]].map(([side, d, phase]) => ({ side, d, phase, period: 4.6 })); } },
  { id: 'setter', kind: 'final', name: 'The Mad Pinsetter', color: '#d9541e', text: 'The machine keeps lifting your pins and putting them down in odd shapes.', bad: 'You never get a normal rack.', ease: [1],
    env: (e, size, run) => { const first = hashSeed(`${run?.seed}/${run?.round}`) % 4; e.setter = { first }; e.rackMotion = (t, s, h) => setterMove(t, s, h, first); } },
];
export const BOSS = Object.fromEntries(BOSSES.map((b) => [b.id, b]));
