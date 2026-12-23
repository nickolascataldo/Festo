// Bridges the run rules and the physics: builds the lane for the ball you picked and lets go of it.
import { LaneSim } from './physics.js';
import { BALL } from './data/balls.js';
import { LANE, BALL_R, halfOf } from './lane.js';

export function makeSim(R, run, slot, { flip = false, seed, junk = [] } = {}) {
  const env = run.env(slot);
  let pins = run.pinsFor(env);
  if (flip) pins = run.flipPins(pins);
  return new LaneSim(R, { rack: pins, env, junk, seed: seed ?? run.rng.int(1e9) });
}

export function launch(sim, { ball, fused, partner }, { x, angle, power, spin }) {
  const def = BALL[ball.id];
  const main = sim.addBall({ x, z: sim.env.extra, angle, power, spin, def, fused: fused ? BALL[fused.id] : null });
  if (partner) {
    const far = LANE.length + sim.env.extra, side = x > 0 ? -1 : 1, px = Math.max(-0.4, Math.min(0.4, x + side * 0.3));
    // The second ball mirrors your line so it arrives on the other side of the head pin.
    sim.addBall({ x: px, z: sim.env.extra, angle: Math.atan((-(x + Math.tan(angle) * far) * 1.0 + side * 0.02 - px) / far), power, spin: 0, def: BALL[partner.id] });
  }
  // The Rival rolls the moment you do, from his own side, a little ahead of you and a little slower than a hard throw.
  const r = sim.env.rival; if (r) {
    const pins = sim.live(), front = pins.reduce((a, b) => (b.home.z > a.home.z ? b : a), pins[0]), goal = (pins.length > 8 ? r.side * 0.09 : front?.home.x ?? 0) + (sim.rng.next() - 0.5) * 0.08, px = r.side * RIVAL.x;
    sim.addBall({ x: px, z: -RIVAL.d, angle: Math.atan((goal - px) / (LANE.length - RIVAL.d)), power: r.power, spin: 0, def: RIVAL.def, rival: true });
  }
  return main;
}
export const RIVAL = { x: 0.37, d: 0.9, def: { ...BALL.house, id: 'rival', name: 'Rival', mass: 1, speed: 1, look: { a: '#d3122f', b: '#3a0512', c: '#ffd34d', p: 'marble' } } };
export const ballRadius = (id, env) => BALL_R * (BALL[id].size ?? 1) * (env.ballSize ?? 1);
export const ballSpeed = (id) => BALL[id].speed ?? 1;

// Aim so the predicted path crosses the pin deck at x = goal.
export function solveAim(predict, params, env, goal, radius = BALL_R) {
  if (env.portal) { const plain = { ...env, portal: false }, a = solveAim(predict, params, plain, -goal, radius); return Math.abs(predict({ ...params, angle: a }, env, radius).at(-1).x - goal) < 0.05 ? a : solveAim(predict, params, plain, goal, radius); }
  let angle = params.angle ?? 0; if (env.bumpers || env.magnet) { const lim = halfOf(env) - radius - 0.01; goal = Math.max(-lim, Math.min(lim, goal)); }   // no ball reaches past a bumper
  for (let k = 0; k < 10; k++) { const end = predict({ ...params, angle }, env, radius).at(-1); angle -= (end.x - goal) / Math.max(4, -end.z); }
  return Math.max(-0.09, Math.min(0.09, angle));
}
