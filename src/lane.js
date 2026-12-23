// Lane geometry shared by the physics, the renderer and the aim preview. Metres.
// x = across the lane, y = up, -z = toward the pins. Pin sizes and spacing are regulation.
export const LANE = {
  length: 15,            // foul line to head pin (regulation is 18.29; shortened so pins read bigger)
  halfWidth: 0.533,
  gutter: 0.235,
  gutterDepth: 0.1,
  deck: 1.32,            // head pin to the edge of the pit
  kickback: 0.8,         // x of the side walls around the deck
  pitDepth: 0.1,        // the pit starts level with the gutters and a slow belt runs to the cushion, so
  pitBack: 0.15,         // the ball and pins end up at the back in plain sight
  pitLength: 1.3,
  oilEnd: 10,            // oil stops here and the dry boards make the ball hook
};
// Height of whatever a pin or ball rests on at (x, d metres down the lane): deck, gutter or the sloping pit floor.
export const floorAt = (x, d) => (d > LANE.length + LANE.deck ? -LANE.pitDepth - (LANE.pitBack - LANE.pitDepth) * Math.min(1.1, (d - LANE.length - LANE.deck) / LANE.pitLength) : Math.abs(x) < LANE.halfWidth + 0.05 ? 0 : -LANE.gutterDepth * 0.8);
export const PIN_SPACING = 0.3048;
export const ROW = PIN_SPACING * Math.sqrt(3) / 2;
export const BALL_R = 0.108;
export const PIN_H = 0.381;
export const PIN_COM = 0.147;

// USBC pin profile: [height, radius]
export const PIN_PROFILE = [
  [0, 0.0258], [0.019, 0.0286], [0.0572, 0.0359], [0.0857, 0.0496], [0.1143, 0.0605], [0.149, 0.0573],
  [0.184, 0.047], [0.219, 0.0314], [0.238, 0.025], [0.254, 0.0228], [0.276, 0.02375], [0.299, 0.0266],
  [0.32, 0.0306], [0.343, 0.03235], [0.36, 0.0282], [0.373, 0.0178], [0.381, 0.0],
];

// Spots 1-10 are the regulation rack. 11-15 are the fifth row that Pin Heavy opens up.
export function spotPos(spot, spread = 1) {
  let row = 0, first = 1;
  while (spot >= first + row + 1) { first += row + 1; row++; }
  const col = spot - first;
  return { x: (col - row / 2) * PIN_SPACING * spread, z: -(LANE.length + row * ROW * spread), row };
}

// Where a spot's pin stands under this boss. The Separator deals five to each side: one in front, two and two behind it.
export const halfOf = (env) => LANE.halfWidth + (env.wide ?? 0);
const APART = { 1: [-1, 0, 0], 2: [-1, -1, 1], 3: [-1, 1, 1], 4: [-1, -1.35, 2], 5: [-1, 1.35, 2], 6: [1, 0, 0], 7: [1, -1, 1], 8: [1, 1, 1], 9: [1, -1.35, 2], 10: [1, 1.35, 2] };
export function rackPos(spot, env = {}) {
  const k = env.pinSpread ?? 1; if (!env.apart) return spotPos(spot, k); const a = APART[spot] ?? [spot % 2 ? 1 : -1, ((spot - 11) >> 1) * 0.9 - 0.9, 3];
  return { x: a[0] * env.apart + a[1] * 0.1524 * k, z: -(LANE.length + a[2] * ROW * k), row: a[2] };
}

export const speedOf = (power) => 5.2 + 5.3 * power;   // metres per second

// Fast 2D model of the same skid-then-hook motion the physics engine produces. Used for the aim line.
export function predictPath({ x, angle, power, spin }, env, radius = BALL_R, steps = 160) {
  const v = speedOf(power) * (env.speedMul ?? 1);
  let px = x, pz = env.extra ?? 0, vx = Math.sin(angle) * v, vz = -Math.cos(angle) * v;
  const hook = spin * (env.hookMul ?? 1);
  let sx = vx * 0.6 - hook * SPIN_RATE * radius, sz = vz * 0.6;
  const dt = 1 / 100, pts = [{ x: px, z: pz }];
  let flicked = false, ported = !env.portal; const half = halfOf(env); for (let i = 0; i < steps * (env.extra ? 3.4 : 2); i++) {
    const mu = muAt(-pz, env), s = Math.hypot(sx, sz);
    if (s > 1e-3) {
      const a = Math.min(mu * 9.81, s / (3.5 * dt));
      vx -= (a * sx / s) * dt; vz -= (a * sz / s) * dt;
      const ns = Math.max(0, s - 3.5 * a * dt);
      sx *= ns / s; sz *= ns / s;
    }
    if (env.carpet && -pz > env.carpet[0] && -pz < env.carpet[1]) vz += env.carpetDrag * dt;
    vx += (drift(env, -pz) + (env.feel ?? 0) * gust(env, -pz)) * dt;   // the line knows a leaning floor, never the wind (`feel` = how much of it a practised hand allows for)
    if (env.feel && (env.rail || env.disc || env.seesaw)) vx += env.feel * shove(env, px, -pz, (env.at ?? 0) + i * dt, Math.hypot(vx, vz)) * dt;
    if (env.flick && env.feel && !flicked && -pz > env.flick.d) { flicked = true; vx += env.feel * env.flick.v * env.flick.side; }
    px += vx * dt; pz += vz * dt; if (!ported && -pz > 7) { ported = true; px = -px; vx = -vx; sx = -sx; }   // out of the other portal
    if (env.bumpers || env.magnet) {
      const lim = half - radius;
      if (Math.abs(px) > lim) { px = Math.sign(px) * lim; vx *= -0.55; }
    }
    pts.push({ x: px, z: pz });
    if (-pz > LANE.length - 0.05 || Math.abs(px) > half || vz > -0.5) break;
  }
  return pts;
}

// Sideways push on a ball d metres down the lane. drift: a leaning deck or the swell of the sea. gust: the blast in front of each fan, so the ball visibly kicks sideways as it passes one.
export const drift = (e, d) => (e.tilt ?? 0) + (e.swell ? e.swell * Math.cos(d * 0.42) : 0);
export const FANS = [4.6, 11.4];
export const gust = (e, d) => (e.wind ? e.wind * 7 * FANS.reduce((a, f) => a + Math.exp(-(((d - f) / 0.9) ** 2)), 0) : 0);
// The heavier the ball, the less the wind can do with it.
export const windOn = (m) => Math.max(0.45, Math.min(1.5, 6.6 / m));
// Where the Gatekeeper's gate is at time t.
export const gateX = (g, t) => Math.sin(t / g.period * Math.PI * 2) * g.reach;
// Where a wrecking ball hangs at time t: across the lane, how high its middle is, and how far the chain leans.
export const wreckAt = (w, t) => { const a = w.amp * Math.sin((t / w.period + (w.phase ?? 0)) * Math.PI * 2); return { x: w.L * Math.sin(a), y: w.r + 0.025 + w.L * (1 - Math.cos(a)), a }; };
// The windmill: how far its first sail has turned from hanging straight down.
export const millAt = (m, t) => t / m.period * Math.PI * 2;
// The toy train: where car i is. It leaves one tunnel, crosses the lane and goes into the other.
export const carAt = (q, i, t) => -q.span / 2 + ((((q.v * t - i * q.gap) % q.span) + q.span) % q.span);
// A trapdoor: 0 shut, 1 wide open.
const wave = (u, a, e) => { u = ((u % 1) + 1) % 1; const s = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }; return s(u / e) * (1 - s((u - a) / e)); };
export const trapAt = (h, t) => wave(t / h.period + h.phase, 0.42, 0.07);
// A tentacle: 0 reared up beside the lane, 1 flat across its half.
export const armAt = (a, t) => wave(t / a.period + a.phase, 0.46, 0.1);
// Does anything that moves touch a ball of radius r at x, d metres down the lane, at time t? Physics and bots ask the same question.
export function danger(e, x, d, t, r = BALL_R) {
  if (e.mill && Math.abs(d - e.mill.d) < r + 0.03) for (let i = 0, m = e.mill; i < m.n; i++) { const a = millAt(m, t) + i * Math.PI * 2 / m.n, sx = Math.sin(a), sy = -Math.cos(a), py = r - m.h, k = Math.max(0, Math.min(m.R, x * sx + py * sy)); if (Math.hypot(x - k * sx, py - k * sy) < r + 0.045) return { what: 'mill' }; }
  if (e.train && Math.abs(d - e.train.d) < r + 0.085) for (let i = 0; i < e.train.cars; i++) if (Math.abs(x - carAt(e.train, i, t)) < r + 0.14) return { what: 'train', i };
  for (const [i, h] of (e.traps ?? []).entries()) if (Math.abs(d - h.d) < h.l / 2 - 0.03 && Math.abs(x - h.x) < h.w / 2 && trapAt(h, t) > 0.55) return { what: 'trap', i };
  for (const [i, a] of (e.arms ?? []).entries()) if (Math.abs(d - a.d) < r + 0.06 && a.side * x > 0.07 - r && armAt(a, t) > 0.72) return { what: 'arm', i };
  return null;
}
// The rail magnet: how far down the lane it is.
export const railAt = (q, t) => q.d0 + (q.d1 - q.d0) * (0.5 - 0.5 * Math.cos(t / q.period * Math.PI * 2));
// The turntable: how fast it turns (radians a second, + = to the left) and how far it has turned.
export const spinAt = (q, t) => q.w * Math.sin(t / q.period * Math.PI * 2);
export const turnAt = (q, t) => q.w * q.period / (Math.PI * 2) * (1 - Math.cos(t / q.period * Math.PI * 2));
// The seesaw: its lean in radians, + = the right side is down. liftAt: how high its boards are under a ball.
export const leanAt = (q, t) => q.a * Math.sin(t / q.period * Math.PI * 2);
export const liftAt = (q, x, d, t) => { const s = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }; return (0.066 - x * Math.tan(leanAt(q, t))) * s((d - q.d0 + 0.12) / 0.24) * s((q.d1 - d + 0.12) / 0.24); };
// Sideways push of all three on a ball at x, d metres down the lane, going v metres a second.
export function shove(e, x, d, t, v) {
  let a = 0; if (e.rail) a += e.rail.side * e.rail.pull * Math.exp(-(((d - railAt(e.rail, t)) / 0.8) ** 2));
  if (e.disc && Math.hypot(x, d - e.disc.d) < e.disc.r) a -= v * spinAt(e.disc, t) * e.disc.grip;
  if (e.seesaw && d > e.seesaw.d0 && d < e.seesaw.d1) a += 1.8 * Math.sin(leanAt(e.seesaw, t)); return a;
}
// The Mad Pinsetter: every few seconds it lifts the pins and puts them down in another shape. s = seconds since you let go (below 0 before that): then it stops where it is.
export const SETTER = { period: 3.4, move: 0.75 };
const row = (h) => Math.round((-h.z - LANE.length) / ROW), side = (h) => Math.sign(Math.round(h.x * 20)) || (row(h) ? 1 : -1);
const SHAPES = [
  (h) => ({ x: h.x + (3 - row(h)) * 0.05, z: h.z }),   // leaning right
  (h) => ({ x: h.x + side(h) * (row(h) > 2 ? 0.03 : 0.11), z: h.z }),   // pulled apart
  (h) => ({ x: h.x - (3 - row(h)) * 0.05, z: h.z }),   // leaning left
  (h) => ({ x: h.x, z: -(2 * LANE.length + 3 * ROW) - h.z }),   // back to front
];
export function setterAt(t, s, first = 0) {
  const { period: P, move: m } = SETTER; if (s >= 0) { const t0 = t - s; t = Math.max(t0, Math.min(t, Math.floor(t0 / P) * P + m)); }
  const n = Math.floor(t / P), u = t - n * P, k = Math.min(1, u / m); return { n, u, k, now: (n + first) % 4, was: (n + first + 3) % 4 };
}
export function setterMove(t, s, h, first = 0) {
  const q = setterAt(t, s, first), a = SHAPES[q.was](h), b = SHAPES[q.now](h), e = Math.max(0, Math.min(1, (q.k - 0.25) / 0.5)), w = e * e * (3 - 2 * e); return { x: a.x + (b.x - a.x) * w - h.x, z: a.z + (b.z - a.z) * w - h.z, y: 0.18 * Math.sin(Math.PI * q.k) ** 0.7 };
}
export const SPIN_RATE = 34;   // rad/s of side rotation at full hook

export function muAt(d, env) {
  if (env.icePatch && d > env.icePatch[0] && d < env.icePatch[1]) return 0.005;
  if (env.water && d > env.water[0] && d < env.water[1]) return 0;
  return d < (env.oilEnd ?? LANE.oilEnd) ? env.oilMu : env.dryMu;
}

export function defaultEnv() {
  return {
    oilMu: 0.035, dryMu: 0.2, oilEnd: LANE.oilEnd, speedMul: 1, hookMul: 1, gravity: 9.81,
    bumpers: false, magnet: 0, gravityWell: 0, shockwave: 0, vents: false, icePatch: null, portal: false,
    carpet: null, carpetDrag: 0, blocks: 0, wind: 0, gate: null, toll: 0, raise: 0, kingpin: 0, pinMass: 1, pinSpread: 1, brittle: false, blast: 1,
    boss: null, size: 0, swell: 0, stone: false,
    wide: 0, apart: 0, extra: 0, water: null, skipSpeed: 8.4,
    pops: null, stones: null, wall: 0, wreck: null, rival: null, mill: null, train: null, traps: null, flick: null, arms: null, corn: null, rail: null, disc: null, seesaw: null, setter: null,   // things in the way: pinball bumpers, curling stones, rows of castle wall, wrecking balls, and someone rolling against you
    // wider lane, split rack, metres of lane added in front of the foul line, a stretch of open water
  };
}
