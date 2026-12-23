// The lane simulation. Real rigid bodies (Rapier), no graphics, so tests and the balance bot run it in Node.
// Everything the rest of the game needs to know comes out of `sim.events`.
import { LANE, FANS, BALL_R, PIN_H, PIN_COM, PIN_PROFILE, ROW, spotPos, speedOf, SPIN_RATE, defaultEnv, gateX, drift, gust, windOn, rackPos, halfOf, wreckAt, danger, carAt, shove, setterAt, spinAt, railAt } from './lane.js';
import { Rng } from './rng.js';

export const DT = 1 / 240;
const DECK_MU = 0.9;
const FELL_COS = 0.78;            // about 39 degrees of lean counts as down
const DECK_Z = -LANE.length, EDGE = -(LANE.length + LANE.deck + 0.05), BELT = -(LANE.length + LANE.deck + LANE.pitLength - 0.2);
const WAVE = { z0: -(LANE.length - 0.75), z1: -(LANE.length + LANE.deck + 0.15), t1: 0.28, t2: 0.82 };
const v3 = (x, y, z) => ({ x, y, z }), lerp = (a, b, t) => a + (b - a) * t, ramp = (t, a, b) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
export const SWEEP_TIME = WAVE.t2 + 0.46;

function lathePoints(from, to, seg = 14) {
  const pts = [];
  for (const [y, r] of PIN_PROFILE) {
    if (y < from || y > to) continue;
    if (r === 0) { pts.push(0, y - PIN_COM, 0); continue; }
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      pts.push(Math.cos(a) * r, y - PIN_COM, Math.sin(a) * r);
    }
  }
  return new Float32Array(pts);
}
const LOWER = lathePoints(0, 0.238), UPPER = lathePoints(0.238, 0.381);

// Balls that go through shields and armour.
const PIERCE = new Set(['heavy', 'void', 'plasma', 'meteor', 'ghost']);
export const pierces = (id) => PIERCE.has(id);

export class LaneSim {
  constructor(R, { rack, env = {}, seed = 1, junk = [] }) {
    this.R = R;
    this.env = { ...defaultEnv(), ...env };
    this.rng = new Rng(seed);
    this.world = new R.World(v3(0, -this.env.gravity, 0));
    this.world.timestep = DT;
    this.world.numSolverIterations = 8;
    this.world.integrationParameters.lengthUnit = 0.1;   // pins are 38 cm tall: tighten contact tolerances to match
    this.world.integrationParameters.contact_natural_frequency = 60;
    this.queue = new R.EventQueue(true);
    this.owner = new Map();       // collider handle -> { kind, ref }
    this.events = [];
    this.t = 0;
    this.balls = [];
    this.pins = [];
    this.timers = [];
    this.props = [];              // stones and bricks: loose things that are neither ball nor pin
    this.order = 0;
    this.impactT = null;
    this.thrown = false;
    this.done = false;
    this.calm = 0;
    this.buildLane();
    for (const p of rack) this.addPin(p);
    this.junk = junk.map((j) => this.addJunk(j));
  }

  emit(type, data = {}) { this.events.push({ type, t: this.t, ...data }); }
  after(delay, fn) { this.timers.push({ at: this.t + delay, fn }); }

  box(hx, hy, hz, x, y, z, friction, restitution, kind, ref) {
    const { R } = this;
    const c = this.world.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z)
      .setFriction(friction).setRestitution(restitution)
      .setFrictionCombineRule(R.CoefficientCombineRule.Multiply)
      .setRestitutionCombineRule(R.CoefficientCombineRule.Multiply));
    this.owner.set(c.handle, { kind, ref });
    return c;
  }

  buildLane() {
    const e = this.env, L = LANE, w = halfOf(e), wide = w - L.halfWidth, back = 3 + e.extra;
    // One slab for the whole lane and pin deck. Separate slabs made fast balls trip on the seams and fly over the pins, so oil and grip live on the ball instead (see gripAt).
    this.box(w, 0.05, (L.length + L.deck + back) / 2, 0, -0.05, -(L.length + L.deck - back) / 2, DECK_MU, 0, 'lane');
    const gx = w + L.gutter / 2, end = L.length + L.deck, mid = (end - back) / 2;
    for (const s of [-1, 1]) {
      this.box(L.gutter / 2, 0.05, (end + back) / 2, s * gx, -L.gutterDepth - 0.05, -mid, 0.1, 0.1, 'gutter');
      this.box(0.03, 0.12, (end + back) / 2, s * (w + L.gutter + 0.03), -0.04, -mid, 0.1, 0.2, 'wall');
      this.box(0.03, 1.4, 1.75, s * (L.kickback + wide + 0.03), 1.0, -(L.length + 1.15), 0.35, 0.75, 'kickback');
      if (e.bumpers) this.box(0.02, 0.1, (end + e.extra) / 2, s * (w + 0.02), 0.08, -(end - e.extra) / 2, 0.05, 0.85, 'bumper');
    }
    { // sloping pit floor: whatever lands here rolls back against the cushion
      const run = L.pitLength + 0.4, a = Math.atan((L.pitBack - L.pitDepth) / L.pitLength), y = -L.pitDepth - Math.tan(a) * run / 2 - 0.05 / Math.cos(a);
      const c = this.box(1.6, 0.05, run / 2 / Math.cos(a), 0, y, -(end + run / 2), 0.8, 0.05, 'pit'); c.setRotation({ x: -Math.sin(a / 2), y: 0, z: 0, w: Math.cos(a / 2) });
    }
    this.box(1.6, 1.2, 0.05, 0, 0.8, -(end + 1.35), 1, 0.08, 'curtain');
    if (e.gate) {
      const g = e.gate; this.gate = this.world.createRigidBody(this.R.RigidBodyDesc.kinematicPositionBased().setTranslation(gateX(g, 0), 0.19, -g.d));
      this.owner.set(this.world.createCollider(this.R.ColliderDesc.cuboid(g.w / 2, 0.19, 0.05).setFriction(0.1).setRestitution(0.4), this.gate).handle, { kind: 'gate' });
    }
    // Pinball bumpers: fixed posts that kick (see contact).
    for (const [i, [x, d, r]] of (e.pops ?? []).entries()) {
      const c = this.world.createCollider(this.R.ColliderDesc.cylinder(0.11, r).setTranslation(x, 0.11, -d).setFriction(0.05).setRestitution(0.3)); this.owner.set(c.handle, { kind: 'pop', ref: { i, x, z: -d } });
    }
    for (const s of e.stones ?? []) this.addProp('stone', this.R.ColliderDesc.cylinder(0.075, s.r), { x: s.x, y: 0.076, z: -s.d, mass: s.m, mu: 0.05, bounce: 0.75, flat: true, r: s.r, h: 0.15 });
    if (e.wall) for (const b of wallBricks(e.wall)) this.addProp('brick', this.R.ColliderDesc.cuboid(b.w / 2 - 0.0015, BRICK.h / 2 - 0.0005, BRICK.d / 2), { ...b, z: -BRICK.at, mass: 2.4 * b.w, mu: 0.5, bounce: 0.25 });
    this.wrecks = (e.wreck ?? []).map((w) => {
      const p = wreckAt(w, 0), body = this.world.createRigidBody(this.R.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x, p.y, -w.d));
      this.owner.set(this.world.createCollider(this.R.ColliderDesc.ball(w.r).setFriction(0.1).setRestitution(0.4), body).handle, { kind: 'wreck', ref: body }); return { w, body };
    });
    if (e.blocks) {
      // Gutter King: solid blocks sitting on the lane edges.
      const bw = e.blocks;
      this.blocks = [[-1, 5.2], [1, 8.0], [-1, 10.8]].map(([s, d]) => {
        this.box(bw / 2, 0.11, 0.42, s * (w - bw / 2), 0.11, -d, 0.2, 0.5, 'block');
        return { x: s * (w - bw / 2), z: -d, w: bw };
      });
    }
  }

  // Something loose on the lane. flat: it can turn but never tip over.
  addProp(type, shape, { x, y, z, mass, mu, bounce, flat = false, ...size }) {
    const { R } = this, d = R.RigidBodyDesc.dynamic().setTranslation(x, y, z).setAngularDamping(0.4).setLinearDamping(0.05); if (flat) d.enabledRotations(false, true, false);
    const body = this.world.createRigidBody(d), o = { type, body, x, y, z, touched: false, prevSpeed: 0, ...size };
    const c = this.world.createCollider(shape.setMass(mass).setFriction(mu).setRestitution(bounce).setFrictionCombineRule(R.CoefficientCombineRule.Multiply).setRestitutionCombineRule(R.CoefficientCombineRule.Multiply).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS), body);
    this.owner.set(c.handle, { kind: 'prop', ref: o }); body.sleep(); this.props.push(o); return o;
  }
  // Does anything in this alley move before you roll?
  get moves() { return !!(this.env.gate || this.env.rackMotion || this.env.wreck || this.env.mill || this.env.train || this.env.traps || this.env.arms || this.env.rail || this.env.disc || this.env.seesaw); }

  addPin({ spot, type = 'plain', x, z, id, shield = false, armor = 1, poisoned = false, big = 1, egg = false }) {
    const { R, env } = this;
    const p = rackPos(spot, env);
    x ??= p.x; z ??= p.z;
    const mass = 1.53 * env.pinMass * armor * (type === 'iron' ? 1.7 : 1) * big ** 3, com = PIN_COM * big + 0.0005, body = this.pinBody(x, com, z, mass, big);
    const pin = {
      id: id ?? spot, spot, type, body, standing: true, removed: false, cause: null, touched: false,
      shield, armor, big, com, egg, hits: 0, lastHit: -1, burning: false, frozen: false, poisoned, slick: false, home: { x, z }, colliders: [],
    };
    this.pinShape(pin, 'pin');
    if (shield) body.lockTranslations(true, true), body.lockRotations(true, true);
    body.sleep();
    this.pins.push(pin);
    return pin;
  }

  pinBody(x, y, z, mass, k = 1) {
    return this.world.createRigidBody(this.R.RigidBodyDesc.dynamic().setTranslation(x, y, z).setLinearDamping(0.05).setAngularDamping(0.25)
      .setAdditionalMassProperties(mass, v3(0, 0, 0), v3(0.0122 * mass * k * k / 1.53, 0.0021 * mass * k * k / 1.53, 0.0122 * mass * k * k / 1.53), { x: 0, y: 0, z: 0, w: 1 }));
  }
  pinShape(ref, kind) {
    const { R } = this;
    const k = ref.big ?? 1; for (const half of [LOWER, UPPER]) {
      const pts = k === 1 ? half : half.map((v) => v * k);
      const c = this.world.createCollider(R.ColliderDesc.convexHull(pts).setDensity(0).setFriction(0.32).setRestitution(kind === 'pin' ? 0.78 : 0.3)
        .setFrictionCombineRule(R.CoefficientCombineRule.Multiply)
        .setRestitutionCombineRule(R.CoefficientCombineRule.Multiply)
        .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS), ref.body);
      this.owner.set(c.handle, { kind, ref });
      ref.colliders.push(c);
    }
  }
  // Pins from earlier throws that are still lying in the pit. They never score and never get back onto the deck.
  addJunk({ type, p, q, tag }) {
    const body = this.pinBody(p.x, p.y, p.z, 1.53); body.setRotation(q, false); body.setAngularDamping(1.5);
    const j = { type, body, tag, junk: true, standing: false, removed: false, colliders: [], prevSpeed: 0 }; this.pinShape(j, 'junk'); body.sleep(); return j;
  }

  // Clearing the deck: standing pins are lifted, a wave runs down the boards and rolls everything else into the pit, the pins are set back down.
  startSweep() {
    if (this.sweepT !== undefined || !this.done) return; const { R } = this; this.sweepT = 0;
    this.lifted = this.live().map((p) => { const t = p.body.translation(), q = p.body.rotation(); p.body.setBodyType(R.RigidBodyType.KinematicPositionBased, true); return { p, x: t.x, y: t.y, z: t.z, q }; });
    this.lying = this.pins.filter((p) => p.body && !p.standing && !p.removed);
  }
  stepSweep(dt) {
    const t = this.sweepT += dt, up = this.lift = ramp(t, 0, 0.3) - ramp(t, WAVE.t2 + 0.08, WAVE.t2 + 0.42), z = this.waveZ = lerp(WAVE.z0, WAVE.z1, ramp(t, WAVE.t1, WAVE.t2));
    for (const { p, x, y, z, q } of this.lifted) {   // lifted out of the way and straightened
      p.body.setNextKinematicTranslation(v3(x, y + (p.com - y) * ramp(t, 0, 0.3) + up * 0.32, z)); const k = 1 - ramp(t, 0, 0.3), n = Math.hypot(q.x * k, q.y, q.z * k, q.w) || 1; p.body.setNextKinematicRotation({ x: q.x * k / n, y: q.y / n, z: q.z * k / n, w: q.w / n });
    }
    if (t < WAVE.t1) return;
    for (const o of this.props) { const q = o.body.translation(); if (q.z < EDGE - 0.02) continue; const v = o.body.linvel(); o.sweep ??= Math.max(2.4, (q.z - EDGE + 0.3) / 0.6); o.body.setLinvel(v3(v.x * 0.98, Math.min(v.y, 0.6), Math.min(v.z, -o.sweep)), true); }   // bricks and stones go the same way
    for (const p of this.lying) { if (!p.body || p.removed) continue;
      const q = p.body.translation(); if (q.z < EDGE - 0.02 || (q.z < z && t < WAVE.t2)) continue; const v = p.body.linvel();
      if (!p.waved) { p.waved = true; p.body.applyTorqueImpulse(v3(-0.02 - this.rng.next() * 0.02, (this.rng.next() - 0.5) * 0.03, 0), true); v.y += 0.55 + this.rng.next() * 0.5; }
      p.body.setLinvel(v3(v.x * 0.98, v.y, Math.min(v.z, -2.4)), true);
    }
  }

  // Moving-rack bosses slide the pins as fixed scenery, then let go of them just before the crash.
  holdRack(hold) {
    for (const p of this.pins) if (p.standing && !p.removed) {
      p.body.setBodyType(hold ? this.R.RigidBodyType.KinematicPositionBased : this.R.RigidBodyType.Dynamic, true);
      if (!hold) { p.body.setLinvel(v3(0, 0, 0), true); p.body.setAngvel(v3(0, 0, 0), true); }
    }
    this.held = hold;
  }

  addBall({ x, z = 0, angle = 0, power = 0.7, spin = 0, def, speed, mass, radius, vx, vz, child = false, fused = null, rival = false }) {
    const { R, env } = this;
    const r = radius ?? BALL_R * (def.size ?? 1) * (env.ballSize ?? 1);
    const m = mass ?? 6.6 * (def.mass ?? 1) * (env.ballMass ?? 1);
    const v = speed ?? speedOf(power) * (def.speed ?? 1) * env.speedMul;
    vx ??= Math.sin(angle) * v; vz ??= -Math.cos(angle) * v;
    const body = this.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, r + 0.002, z)
      .setCcdEnabled(true).setLinvel(vx, 0, vz).setAngularDamping(0)
      .setAngvel(v3(0.4 * vz / r, 0, -0.4 * vx / r - spin * SPIN_RATE * env.hookMul)));
    const vol = (4 / 3) * Math.PI * r ** 3;
    const c = this.world.createCollider(R.ColliderDesc.ball(r).setDensity(m / vol).setFriction(1)
      .setRestitution(def.bounce ?? 0.7)
      .setFrictionCombineRule(R.CoefficientCombineRule.Multiply)
      .setRestitutionCombineRule(R.CoefficientCombineRule.Multiply)
      .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS), body);
    const kinds = new Set([def.id, ...(fused ? [fused.id] : [])]);
    const ball = {
      id: this.balls.length, def, kinds, body, r, m, spin, child, rival, collider: c, dead: false, gutter: false, banks: 0,
      firstHit: false, burning: false, flags: {}, cruise: null, steerLeft: kinds.has('swipe') ? 1 : 0, start: { x, angle, power, spin },
    };
    this.owner.set(c.handle, { kind: 'ball', ref: ball });
    this.balls.push(ball);
    this.thrown = true;
    if (kinds.has('ghost')) ball.cruise = { vx, vz };
    return ball;
  }

  // --- helpers used by balls, pins and bosses ---------------------------------------------------------------
  live() { return this.pins.filter((p) => p.standing && !p.removed); }
  near(x, z, r, not) {
    return this.live().filter((p) => p !== not && Math.hypot(p.body.translation().x - x, p.body.translation().z - z) < r);
  }
  topple(pin, dx, dz, force = 1, cause = 'chain') {
    if (!pin.standing || pin.removed) return;
    this.breakShield(pin);
    pin.cause ??= cause; pin.touched = true;
    const d = Math.hypot(dx, dz) || 1, m = pin.body.mass(), p = pin.body.translation();
    const k = 2.6 * force * m;
    pin.body.applyImpulseAtPoint(v3((dx / d) * k, 0.35 * k, (dz / d) * k), v3(p.x, p.y + 0.15, p.z), true);
  }
  blast(x, z, radius, force, except, cause = 'chain') {
    radius *= this.env.blast;
    this.emit('blast', { x, z, radius });
    for (const p of this.near(x, z, radius, except)) {
      const t = p.body.translation(), dx = t.x - x, dz = t.z - z, d = Math.hypot(dx, dz);
      this.topple(p, dx || 0.01, dz, force * (1.15 - 0.6 * d / radius), cause);
    }
  }
  breakShield(pin, ball) {
    if (!pin.shield) return false;
    pin.shield = false;
    pin.body.lockTranslations(false, true); pin.body.lockRotations(false, true);
    const p = pin.body.translation();
    this.emit('shield', { x: p.x, z: p.z, pin: pin.id });
    return true;
  }
  remove(pin, how) {
    if (pin.removed) return;
    const p = pin.body.translation();
    this.fall(pin);
    pin.removed = true;
    this.emit('remove', { pin: pin.id, how, x: p.x, y: p.y, z: p.z });
    this.world.removeRigidBody(pin.body);
    pin.body = null;
  }
  fall(pin) {
    if (!pin.standing) return;
    pin.standing = false;
    pin.cause ??= 'chain';
    pin.order = ++this.order;
    const p = pin.body.translation();
    this.emit('fall', { pin: pin.id, spot: pin.spot, kind: pin.type, cause: pin.cause, order: pin.order, burning: pin.burning, frozen: pin.frozen, plasma: pin.plasma, x: p.x, y: p.y, z: p.z });
    if (pin.type === 'mystery') this.mystery(pin, p);
    if ((pin.frozen || this.env.brittle) && pin.type !== 'glass') {
      this.after(0.03, () => { if (!pin.removed) { this.remove(pin, pin.frozen ? 'ice' : 'shard'); this.shards(p.x, p.z, pin); } });
    }
  }
  shards(x, z, pin) {
    for (const q of this.near(x, z, 0.4, pin)) if (this.rng.chance(0.55)) {
      const t = q.body.translation(); this.topple(q, t.x - x, t.z - z, 0.75);
    }
  }
  mystery(pin, p) {
    const roll = this.rng.weighted([['tokens', 3], ['double', 3], ['power', 3], ['blast', 2], ['jackpot', 0.7], ['dud', 1]], (o) => o[1])[0];
    this.emit('mystery', { pin: pin.id, roll, x: p.x, y: p.y, z: p.z });
    if (roll === 'blast') this.after(0.05, () => this.blast(p.x, p.z, 0.62, 1.1, pin));
  }
  ignite(pin, delay = 0.45) {
    if (pin.burning || !pin.standing || pin.removed) return;
    pin.burning = true;
    this.emit('ignite', { pin: pin.id });
    this.after(delay, () => {
      if (!pin.standing || pin.removed) return;
      const a = this.rng.range(0, 6.28);
      this.topple(pin, Math.cos(a), Math.sin(a) * 0.6 - 0.2, 0.95);
      const t = pin.body.translation();
      for (const q of this.near(t.x, t.z, 0.36, pin)) if (this.rng.chance(0.5)) this.ignite(q, 0.35);
    });
  }

  // --- contacts ---------------------------------------------------------------------------------------------
  contact(h1, h2, started) {
    if (!started) return;
    const a = this.owner.get(h1), b = this.owner.get(h2);
    if (!a || !b) return;
    if (this.done || a.kind === 'junk' || b.kind === 'junk') {   // after the count, or among old pins, it is only noise
      const p = [a, b].find((o) => o.kind === 'pin' || o.kind === 'junk')?.ref; if (p?.body && p.prevSpeed > 0.7) this.emit('clack', { v: p.prevSpeed, soft: a.kind !== b.kind, ...pos(p.body) }); return;
    }
    if (a.kind === 'ball' && b.kind === 'pin') this.ballPin(a.ref, b.ref);
    else if (b.kind === 'ball' && a.kind === 'pin') this.ballPin(b.ref, a.ref);
    else if (a.kind === 'pin' && b.kind === 'pin') this.pinPin(a.ref, b.ref);
    else {
      const ball = a.kind === 'ball' ? a.ref : b.kind === 'ball' ? b.ref : null;
      const other = a.kind === 'ball' || a.kind === 'pin' ? b.kind : a.kind;
      if (ball) {
        if (other === 'gutter' && !ball.gutter && !ball.kinds.has('ghost')) { ball.gutter = true; this.emit('gutter', { ball: ball.id }); }
        if (other === 'bumper' || other === 'block' || other === 'kickback') { ball.banks++; this.emit('bank', { ball: ball.id, kind: other, ...pos(ball.body) }); }
        if (other === 'curtain' && !ball.flags.cushion) { ball.flags.cushion = true; this.emit('cushion', { ball: ball.id, v: Math.hypot(ball.prev?.x ?? 0, ball.prev?.z ?? 0), ...pos(ball.body) }); }
        if (other === 'pit' && !ball.dead) { ball.dead = true; this.emit('pit', { ball: ball.id }); }
        if (other === 'gate' && !ball.flags.gated) {   // swatted aside, never stuck
          ball.flags.gated = true; const p = ball.body.translation(), s = Math.sign(p.x - this.gate.translation().x) || 1; ball.body.setLinvel(v3(s * 2.4, 0.3, Math.min(-3, ball.prev.z * 0.45)), true); this.emit('gate', { ball: ball.id, ...pos(ball.body) });
        }
        const thing = (a.kind === 'ball' ? b : a).ref;
        if (other === 'pop' && !(this.t - (ball.flags.popped ?? -1) < 0.08)) {   // a pinball bumper throws the ball off sideways, and never back at you
          ball.flags.popped = this.t; const p = ball.body.translation(), n = (p.x - thing.x) / (Math.hypot(p.x - thing.x, p.z - thing.z) || 1), s = Math.abs(n) < 0.05 ? (this.rng.chance(0.5) ? 1 : -1) : Math.abs(thing.x) > 0.2 ? -Math.sign(thing.x) : Math.sign(n);   // no ball fits between an outer bumper and the rail
          ball.kick = { s, x: thing.x, z: thing.z, out: s * (0.7 + 1.5 * Math.abs(n)), on: Math.min(-5, ball.prev.z * 0.92), t: this.t }; ball.body.setLinvel(v3(s * 4.2, 0, -0.6), true); ball.banks++; this.emit('pop', { ball: ball.id, i: thing.i, x: thing.x, y: 0.12, z: thing.z });
        }
        if (other === 'wreck' && !ball.flags.wrecked) {
          ball.flags.wrecked = true; const p = ball.body.translation(), s = Math.sign(p.x - thing.translation().x) || 1; ball.body.setLinvel(v3(s * 3.1, 0.7, Math.min(-3, ball.prev.z * 0.4)), true); this.emit('wreck', { ball: ball.id, ...pos(ball.body) });
        }
        if (other === 'prop' && !thing.touched) { thing.touched = true; const v = ball.prev ?? ball.body.linvel(); this.emit('bash', { what: thing.type, ball: ball.id, v: Math.hypot(v.x, v.z), n: this.props.filter((o) => o.touched).length, ...pos(thing.body) });
          if (thing.type === 'stone') this.after(DT * 2, () => {   // the stone takes the ball's line, and the ball follows it in
            const b = ball.body.linvel(), s = thing.body.linvel(); thing.body.setLinvel(v3(v.x + s.x * 0.35, 0, v.z * 0.9), true); if (!ball.dead) ball.body.setLinvel(v3(v.x + (b.x - v.x) * 0.45, Math.min(b.y, 0.2), v.z * 0.6), true);
          });
        }
        if (ball.flags.leaping && (other === 'lane')) this.land(ball);
      } else {
        const pin = a.kind === 'pin' ? a.ref : b.kind === 'pin' ? b.ref : null;
        const prop = a.kind === 'prop' ? a.ref : b.kind === 'prop' ? b.ref : null;
        if (pin && prop) this.propPin(prop, pin);
        else if (prop && prop.prevSpeed > 1.2) this.emit('knock', { what: prop.type, v: prop.prevSpeed, ...pos(prop.body) });
        else if (pin && pin.body && pin.prevSpeed > 0.8) this.emit('clack', { v: pin.prevSpeed, soft: other !== 'kickback', ...pos(pin.body) });
      }
    }
  }

  // A flying brick or a sliding stone meets a pin. Whatever falls because of it is a chain.
  propPin(prop, pin) {
    if (!pin.body) return; const v = Math.max(prop.prevSpeed, pin.prevSpeed ?? 0), p = pos(pin.body); if (v < 0.12) return;
    if (this.impactT === null) { this.impactT = this.t; this.emit('impact', { v, x: p.x, z: p.z, ball: 0 }); } else this.emit('clack', { v, ...p });
    if (this.held) this.release = true; if (pin.shield) { if (v > 1.2) this.breakShield(pin); return; }
    if (pin.standing) pin.cause ??= 'chain'; this.touchPin(pin, v, null);
  }

  ballPin(ball, pin) {
    if (!pin.body || !ball.body) return;
    const v = ball.prev ?? ball.body.linvel(), speed = Math.hypot(v.x, v.z);
    const p = pin.body.translation();
    if (this.impactT === null) { this.impactT = this.t; this.emit('impact', { v: speed, x: p.x, z: p.z, ball: ball.id }); }
    if (this.held) this.release = true;
    if (ball.rival && pin.standing) pin.cause ??= 'rival';   // whoever touches a pin first owns it
    if (ball.flags.leaping) this.land(ball);
    const k = ball.kinds, piercing = [...k].some((id) => PIERCE.has(id));
    if (pin.shield && !piercing) { pin.cause ??= 'ball'; this.breakShield(pin, ball); return; }
    if (pin.shield) this.breakShield(pin, ball);
    this.emit('hit', { pin: pin.id, ball: ball.id, v: speed, x: p.x, y: 0.16, z: p.z });
    const first = !pin.touched;
    if (pin.standing) pin.cause ??= 'ball';
    if (first && pin.standing && !ball.rival) this.emit('direct', { pin: pin.id, ball: ball.id, x: p.x, z: p.z });
    this.touchPin(pin, speed, ball);
    if (!pin.body || pin.removed) return;
    if (k.has('magma') || ball.burning) { this.ignite(pin, 0.3); for (const q of this.near(p.x, p.z, 0.34, pin)) this.ignite(q, this.rng.range(0.35, 0.7)); }
    if (k.has('frost')) for (const q of this.near(p.x, p.z, 0.36)) if (!q.frozen) { q.frozen = true; this.emit('freeze', { pin: q.id }); }
    if (k.has('toxic')) for (const q of this.near(p.x, p.z, 0.42)) this.poison(q);
    if (k.has('plasma')) for (const q of this.near(p.x, p.z, 0.36)) { q.cause ??= 'ball'; q.plasma = true; this.after(0.02, () => q.body && this.remove(q, 'plasma')); }
    if (!ball.firstHit) {
      ball.firstHit = true;
      if (k.has('lightning')) {
        const far = this.live().filter((q) => !q.touched && q !== pin).map((q) => ({ q, d: Math.hypot(q.body.translation().x - p.x, q.body.translation().z - p.z) + (q.type !== 'plain' ? 0.5 : 0) }))
          .sort((m, n) => n.d - m.d).slice(0, 3);
        far.forEach(({ q }, i) => this.after(0.1 + i * 0.13, () => {
          if (!q.standing || q.removed) return;
          const t = q.body.translation();
          this.emit('zap', { x0: p.x, z0: p.z, x: t.x, z: t.z, pin: q.id });
          this.topple(q, this.rng.range(-1, 1), this.rng.range(-0.6, 0.8), 1.1);
        }));
      }
      if (this.env.shockwave) this.after(0.02, () => this.blast(p.x, p.z - 0.1, 0.62, 0.55 * this.env.shockwave, null));
    }
  }

  pinPin(a, b) {
    if (!a.body || !b.body) return;
    const sa = a.prevSpeed ?? 0, sb = b.prevSpeed ?? 0, v = Math.max(sa, sb);
    if (v > 0.35) this.emit('clack', { v, ...pos(a.body) });
    const src = sa >= sb ? a : b, dst = src === a ? b : a;
    if (v < 0.12) return;
    if (dst.shield) { if (v > 1.2) this.breakShield(dst); return; }
    if (dst.standing && !dst.touched) dst.cause ??= src.cause === 'rival' ? 'rival' : 'chain';
    this.touchPin(dst, v, null);
    if (src.burning && dst.standing && this.rng.chance(0.5)) this.ignite(dst, 0.4);
  }

  // Special pins react the first time anything touches them.
  touchPin(pin, speed, ball) {
    const first = !pin.touched;
    pin.touched = true;
    if (!pin.body) return;
    const p = pos(pin.body);
    if (pin.type === 'iron' && pin.hits < 3 && this.t - pin.lastHit > 0.12 && speed > 0.9) {
      pin.hits++; pin.lastHit = this.t; this.emit('iron', { pin: pin.id, n: pin.hits, ...p });
    }
    if (!first) return;
    if (pin.type === 'glass') this.after(0, () => pin.body && this.remove(pin, 'glass'));
    if (pin.type === 'fire') this.after(0.05, () => { this.emit('fire', { pin: pin.id, ...p }); for (const q of this.near(p.x, p.z, 0.4 * this.env.blast, pin)) this.ignite(q, this.rng.range(0.25, 0.6)); this.blast(p.x, p.z, 0.42, 0.7, pin); if (ball) ball.burning = true; });
    if (pin.type === 'ice') { this.emit('ice', { pin: pin.id, ...p }); for (const q of this.near(p.x, p.z, 0.55, pin)) { q.slick = true; for (const c of q.colliders) { c.setFriction(0.04); c.setRestitution(0.98); } } }
    if (pin.type === 'sticky') this.after(0.06, () => {
      this.emit('sticky', { pin: pin.id, ...p });
      for (const q of this.near(p.x, p.z, 0.72, pin)) { const t = q.body.translation(); this.topple(q, p.x - t.x, p.z - t.z, 0.8); }
      if (ball) { const v = ball.body.linvel(); ball.body.setLinvel(v3(v.x * 0.55, v.y, v.z * 0.55), true); }
    });
    if (pin.type === 'switch' && !pin.swapped) this.after(0, () => this.swap(pin, ball));
  }

  swap(pin, ball) {
    if (!pin.body || !pin.standing) return;
    const p = { ...pin.body.translation() };
    const pool = this.live().filter((q) => q !== pin && !q.touched && !q.shield && q.type !== 'switch');
    if (!pool.length) return;
    const far = (q) => Math.hypot(q.body.translation().x - p.x, q.body.translation().z - p.z);
    const target = pool.sort((a, b) => ((b.type !== 'plain') - (a.type !== 'plain')) || far(b) - far(a))[0];
    const q = { ...target.body.translation() }, lv = pin.body.linvel(), av = pin.body.angvel(), rot = pin.body.rotation();
    pin.swapped = true; pin.touched = false; pin.cause = null;
    target.body.setTranslation(v3(p.x, p.y, p.z), true); target.body.setRotation(rot, true);
    target.body.setLinvel(lv, true); target.body.setAngvel(av, true); target.cause = ball ? 'ball' : 'chain';
    pin.body.setTranslation(v3(q.x, PIN_COM + 0.0005, q.z), true); pin.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
    pin.body.setLinvel(v3(0, 0, 0), true); pin.body.setAngvel(v3(0, 0, 0), true);
    this.emit('swap', { pin: pin.id, other: target.id, x0: p.x, z0: p.z, x: q.x, z: q.z });
    this.touchPin(target, 3, ball);
  }

  poison(pin) {
    if (pin.poisoned || !pin.standing) return;
    pin.poisoned = true; this.emit('poison', { pin: pin.id });
    this.toxicCount = (this.toxicCount ?? 0) + 1;
    this.after(0.9 + this.toxicCount * 0.22, () => { if (pin.standing && !pin.removed) { pin.cause = 'chain'; this.remove(pin, 'toxic'); } });
  }

  land(ball) {
    ball.flags.leaping = false;
    ball.body.setGravityScale(1, true);
    const p = ball.body.translation(), v = ball.body.linvel();
    ball.body.setLinvel(v3(v.x, Math.max(0, v.y), v.z * 0.8), true);
    this.impactT ??= this.t;
    this.emit('crater', { x: p.x, z: p.z });
    this.blast(p.x, p.z, 0.85, 1.1, null);
    if (this.held) this.release = true;
  }

  // Friction of the boards `d` metres from the foul line: oil, then dry, then the pin deck.
  gripAt(d) {
    const e = this.env; if (d > LANE.length - 0.35) return DECK_MU;
    if (e.icePatch && d > e.icePatch[0] && d < e.icePatch[1]) return 0.005;
    if (e.water && d > e.water[0] && d < e.water[1]) return 0;
    return d < e.oilEnd ? e.oilMu : e.dryMu;
  }

  // Open water: a fast ball skips off it and loses a little speed each time, a slow one goes under.
  skip(ball, p, v) {
    const s = Math.hypot(v.x, v.z), c = ball.cruise; if (s < this.env.skipSpeed) { ball.sunk = 0.001; ball.collider.setSensor(true); ball.body.setGravityScale(0.4, true); this.emit('sink', { ball: ball.id, x: p.x, z: p.z }); return; }
    const k = 0.95; ball.body.setLinvel(v3(v.x * k, 1.25 * Math.sqrt(this.env.gravity / 9.81), v.z * k), true); if (c) { c.vx *= k; c.vz *= k; } ball.skips = (ball.skips ?? 0) + 1; this.emit('skip', { ball: ball.id, x: p.x, z: p.z, n: ball.skips, v: s });
  }

  // Something that moves got the ball.
  get risky() { const e = this.env; return e.mill || e.train || e.traps || e.arms; }
  caught(ball, c, p, v) {
    ball.flags.caught = true; this.emit(c.what, { ball: ball.id, i: c.i, x: p.x, y: p.y, z: p.z }); const go = (x, y, z) => ball.body.setLinvel(v3(x, y, z), true);
    if (c.what === 'mill') go(3.4, 1.1, Math.min(-3, v.z * 0.4));   // swatted the way the sails turn
    else if (c.what === 'arm') go(this.env.arms[c.i].side * 3.6, 0.3, -2.2);   // swept along the tentacle, off its own side
    else if (c.what === 'trap') { const h = this.env.traps[c.i]; go((h.x - p.x) * 4, -2.6, (-(h.d + h.l / 2 - ball.r - 0.04) - p.z) * 7); ball.sunk = 0.001; ball.collider.setSensor(true); ball.body.setGravityScale(1.6, true); }
    else { const w = Math.max(1, c.i); ball.ride = { i: w, t: this.t, x: p.x, y: p.y, z: p.z }; ball.collider.setSensor(true); }   // the engine has no room, the wagons do
  }

  // --- per-step behaviour -----------------------------------------------------------------------------------
  stepBall(ball, dt) {
    const p = ball.body.translation(), v = ball.body.linvel(), k = ball.kinds, e = this.env, d = -p.z;
    ball.prev = { ...v };
    const ghost = k.has('ghost'), half = halfOf(e);
    if (ball.dead) return;
    if (d > LANE.length + LANE.deck + 0.2 || p.y < -0.15) { ball.dead = true; this.emit('pit', { ball: ball.id }); return; }
    const mu = ball.gutter ? DECK_MU : this.gripAt(d); if (mu !== ball.mu) { ball.mu = mu; ball.collider.setFriction(mu / DECK_MU); }

    if (ball.sunk) { ball.sunk += dt; const q = Math.exp(-dt * 5); ball.body.setLinvel(v3(v.x * q, Math.max(v.y, -0.5), v.z * q), true); if (ball.sunk > 0.75) { ball.dead = true; this.emit('pit', { ball: ball.id, sunk: true }); } return; }
    if (ball.ride) {   // in a wagon, on its way into the tunnel
      const q = ball.ride, k = Math.min(1, (this.t - q.t) / 0.22), x = carAt(e.train, q.i, this.t); ball.body.setTranslation(v3(lerp(q.x, x, k), lerp(q.y, 0.2, k) + Math.sin(k * Math.PI) * 0.22, lerp(q.z, -e.train.d, k)), true); ball.body.setLinvel(v3(0, 0, 0), true);
      if (x > 1.25 || x < q.x - 0.6) { ball.dead = true; this.emit('pit', { ball: ball.id }); } return;
    }
    if (this.risky && !ghost && !ball.gutter && !ball.flags.caught && p.y < 0.34) { const c = danger(e, p.x, d, this.t, ball.r); if (c) { this.caught(ball, c, p, v); return; } }
    if (e.flick && !ball.flags.flicked && !ball.gutter && !ghost && d > e.flick.d) { ball.flags.flicked = true; ball.body.setLinvel(v3(v.x + e.flick.side * e.flick.v * windOn(ball.m), v.y, v.z), true); this.emit('flick', { ball: ball.id, dir: e.flick.side, ...pos(ball.body) }); return; }
    if (e.water && d > e.water[0] && d < e.water[1] && p.y < ball.r + 0.012 && v.y < 0.05 && !ball.gutter) this.skip(ball, p, v);
    if (ghost) {
      // Holds its speed through everything and floats over the gutters.
      const c = ball.cruise;
      if (Math.abs(p.x) > half + 0.12) c.vx = -Math.sign(p.x) * Math.abs(c.vx) * 0.6;
      ball.body.setLinvel(v3(v.x * 0.2 + c.vx * 0.8, Math.abs(p.x) > half - 0.05 ? (ball.r - p.y) * 12 : v.y, c.vz), true);
    } else {
      if (e.carpet && d > e.carpet[0] && d < e.carpet[1]) ball.body.setLinvel(v3(v.x * (1 - 0.35 * dt), v.y, v.z + e.carpetDrag * dt * (v.z < -2.2 ? 1 : 0)), true);
      const lim = half - ball.r * 0.25;
      if ((e.magnet || k.has('bouncy')) && Math.abs(p.x) > lim && !ball.gutter && d < LANE.length + 0.9 && p.y > 0) {
        if (k.has('bouncy')) {
          ball.body.setTranslation(v3(Math.sign(p.x) * lim, p.y, p.z), true);
          ball.body.setLinvel(v3(-Math.sign(p.x) * Math.max(0.7, Math.abs(v.x) * 1.05), v.y, v.z), true);
          ball.banks++; this.emit('bank', { ball: ball.id, kind: 'bouncy', x: p.x, y: p.y, z: p.z });
        }
      }
      if (e.magnet && Math.abs(p.x) > 0.36 && !ball.gutter) ball.body.applyImpulse(v3(-Math.sign(p.x) * e.magnet * ball.m * (Math.abs(p.x) - 0.36) * 14 * dt, 0, 0), true);
    }
    if ((this.props.length || e.pops) && !ghost && !ball.gutter && v.z > -2.4 && d < LANE.length + LANE.deck) ball.body.setLinvel(v3(v.x, v.y, v.z - 9 * dt), true);   // nothing on the lane can stop a ball for good
    if (e.wind && !ball.gutter) for (const f of FANS) if (d > f - 0.6 && !(ball.flags.blown >= f)) { ball.flags.blown = f; this.emit('gust', { ball: ball.id, dir: Math.sign(e.wind), k: Math.abs(e.wind), ...pos(ball.body) }); }
    if ((e.wind || e.swell || e.tilt) && !ball.gutter && d > 0 && d < LANE.length + 0.6) ball.body.applyImpulse(v3((drift(e, d) + gust(e, d) * windOn(ball.m)) * ball.m * dt, 0, 0), true);
    if ((e.rail || e.disc || e.seesaw) && !ghost && !ball.gutter && d > 0 && d < LANE.length) {
      const a = shove(e, p.x, d, this.t, Math.hypot(v.x, v.z)); if (a) ball.body.applyImpulse(v3(a * ball.m * dt, 0, 0), true);
      if (!ball.flags.shoved && (e.rail ? Math.abs(d - railAt(e.rail, this.t)) < 0.5 : e.disc ? a : d > e.seesaw.d0)) { ball.flags.shoved = true; this.emit(e.rail ? 'pull' : e.disc ? 'spin' : 'lean', { ball: ball.id, k: e.disc ? Math.abs(spinAt(e.disc, this.t)) / e.disc.w : Math.min(1, Math.abs(a)), ...pos(ball.body) }); }
    }
    if (e.corn && !ghost && !ball.gutter) for (const [i, [x, z, r]] of e.corn.entries()) if (!(ball.flags.corn & 1 << i) && Math.hypot(p.x - x, d - z) < r + ball.r * 0.6) {   // ploughing through a heap: slower, and pushed off to the side it met
      ball.flags.corn |= 1 << i; const k = Math.max(0.88, 0.88 + 0.1 * (ball.m / 6.6 - 1)), q = v3(v.x * k + Math.max(-1, Math.min(1, (p.x - x) / r)) * 0.11, v.y, v.z * Math.min(1, k)); ball.body.setLinvel(q, true); this.emit('corn', { ball: ball.id, i, x: p.x, y: 0.1, z: p.z, vx: v.x, vz: v.z }); return;
    }
    if (ball.kick) {   // first out sideways, clear of the bumper, then on down the lane
      const q = ball.kick; if (Math.abs(p.x - q.x) < ball.r + 0.1 && p.z > q.z && this.t - q.t < 0.2) ball.body.setLinvel(v3(q.s * 4.2, v.y, -0.6), true); else { ball.body.setLinvel(v3(q.out, v.y, q.on), true); ball.kick = null; }
    }
    if (ball.steer) { ball.body.setLinvel(v3(v.x + ball.steer, v.y, v.z), true); ball.steer = 0; }
    if (e.portal && !ball.flags.ported && d > 7 && d < 7.4 && p.y > 0) {
      ball.flags.ported = true;
      this.emit('portal', { x0: p.x, z: p.z, x: -p.x, ball: ball.id });
      const w = ball.body.angvel(); ball.body.setTranslation(v3(-p.x, p.y, p.z), true); ball.body.setLinvel(v3(-v.x, v.y, v.z), true); ball.body.setAngvel(v3(w.x, -w.y, -w.z), true);   // a true mirror image, so the ball meets the other pocket
    }
    if (e.vents && !ball.burning && d > 6 && d < 9 && Math.abs(p.x) < 0.42) { ball.burning = true; this.emit('vent', { ball: ball.id }); }
    if (e.icePatch && !ball.flags.iced && d > e.icePatch[0]) { ball.flags.iced = true; const m = 1.18; ball.body.setLinvel(v3(v.x * m, v.y, v.z * m), true); }

    if (k.has('splitter') && !ball.child && !ball.flags.split && d > LANE.length * 0.55) {
      ball.flags.split = true;
      this.emit('split', { x: p.x, z: p.z });
      for (const s of [-1, 1]) {
        const kid = this.addBall({ x: p.x + s * 0.12, z: p.z, def: ball.def, vx: v.x + s * 0.26, vz: v.z, mass: ball.m * 0.6, radius: ball.r * 0.8, child: true });
        kid.kinds = ball.kinds;
      }
    }
    if (k.has('meteor') && !ball.flags.leapt && !ball.gutter && d > LANE.length - 4.6) {
      ball.flags.leapt = ball.flags.leaping = true;
      const T = (LANE.length + 0.22 - d) / Math.max(3, -v.z), g = (8 * 1.7) / (T * T);
      ball.body.setGravityScale(g / e.gravity, true);
      ball.body.setLinvel(v3(v.x, g * T / 2, v.z), true);
      this.emit('leap', { ball: ball.id });
    }
    if (k.has('vortex') && d > LANE.length - 0.5) {
      if (!ball.flags.vortex) { ball.flags.vortex = true; this.impactT ??= this.t; this.emit('vortex', { ball: ball.id }); if (this.held) this.release = true; }
      for (const q of this.pins) if (q.body && !q.removed) {
        const t = q.body.translation(), dx = t.x - p.x, dz = t.z - p.z, r = Math.hypot(dx, dz);
        if (r < 0.62 && r > 0.02) {
          if (q.shield) continue;
          const f = 34 * q.body.mass() * (1 - r / 0.62) * dt;
          q.body.applyImpulseAtPoint(v3((-dz / r * 0.9 - dx / r * 0.5) * f, 0.2 * f, (dx / r * 0.9 - dz / r * 0.5) * f), v3(t.x, t.y + 0.1, t.z), true);
          if (q.standing) q.cause ??= 'chain';
        }
      }
    }
    if (k.has('blackhole') && d > LANE.length + 0.3 && !ball.gutter) {
      if (!ball.flags.hole) {
        ball.flags.hole = this.t; this.impactT ??= this.t; if (this.held) this.release = true;
        ball.collider.setSensor(true); ball.body.setGravityScale(0, true); this.emit('hole', { ball: ball.id, x: p.x, z: p.z });
      }
      const age = this.t - ball.flags.hole;
      ball.body.setLinvel(v3(v.x * 0.9, (0.3 - p.y) * 5, v.z * 0.9), true);
      for (const q of this.pins) if (q.body && !q.removed) {
        const t = q.body.translation(), dx = p.x - t.x, dy = 0.3 - t.y, dz = p.z - t.z, r = Math.hypot(dx, dy, dz);
        if (r > 0.86) continue;
        if (q.shield) { if (age > 0.4) this.breakShield(q); continue; }
        if (q.standing) q.cause ??= 'chain';
        const f = 24 * q.body.mass() * Math.min(1, age * 2.5) * (1.1 - r) * dt;
        q.body.applyImpulseAtPoint(v3(dx / r * f, dy / r * f + 0.1 * f, dz / r * f), v3(t.x, t.y + 0.1, t.z), true);
        if (r < 0.2 && age > 0.35) this.after(0, () => this.remove(q, 'hole'));
      }
      if (age > 1.15) { ball.dead = true; this.emit('holeEnd', { ball: ball.id, x: p.x, z: p.z }); ball.body.setTranslation(v3(p.x, -5, p.z - 3), true); ball.body.setLinvel(v3(0, 0, 0), true); }
    }
    if (k.has('void') && d > LANE.length - 0.3) {
      for (const q of this.near(p.x, p.z, 0.52)) { this.impactT ??= this.t; q.cause = 'void'; if (this.held) this.release = true; this.breakShield(q); this.remove(q, 'void'); }
    }
  }

  steer(dx) {
    for (const b of this.balls) if (b.steerLeft > 0 && !b.dead && !b.child && this.impactT === null) {
      const use = Math.min(b.steerLeft, Math.abs(dx)); b.steerLeft -= use; b.steer = (b.steer ?? 0) + Math.sign(dx) * use * 1.5;
    }
  }

  stepBoss(dt) {
    const e = this.env;
    if (e.gravityWell && this.impactT !== null && this.t - this.impactT < 0.9) {
      for (const q of this.pins) if (q.body && !q.shield) {
        const t = q.body.translation(), dx = -t.x, dz = -(LANE.length + ROW * 1.5) - t.z, r = Math.hypot(dx, dz);
        if (r > 0.08) { const f = 6.5 * e.gravityWell * q.body.mass() * dt; q.body.applyImpulseAtPoint(v3(dx / r * f, 0, dz / r * f), v3(t.x, t.y + 0.12, t.z), true); if (q.standing) q.cause ??= 'chain'; }
      }
    }
    if (!this.held) return;
    if (e.setter) { const q = setterAt(this.t, this.thrown ? this.t - (this.throwT ?? this.t) : -1), k = q.k < 1 ? q.n * 2 : q.n * 2 + 1; if (this.setK !== undefined && k !== this.setK) this.emit('setter', { down: q.k >= 1, z: -LANE.length - 0.4, x: 0 }); this.setK = k; }
    // Let go a few steps before the ball arrives: a held pin is as solid as a wall.
    for (const b of this.balls) if (!b.dead && b.body) {
      const t = b.body.translation(), v = b.body.linvel(), reach = b.r + 0.08 + Math.hypot(v.x, v.z) * dt * 4;
      if (this.near(t.x, t.z, reach).length) this.release = true;
    }
    if (this.release) { this.holdRack(false); this.release = false; return; }
    for (const q of this.pins) if (q.body && q.standing) {
      const off = e.rackMotion(this.t, this.thrown ? this.t - (this.throwT ?? this.t) : -1, q.home);
      q.body.setNextKinematicTranslation(v3(q.home.x + off.x, q.com + (off.y ?? 0), q.home.z + off.z));
    }
  }

  step() {
    const dt = DT;
    if (this.thrown && this.throwT === undefined) this.throwT = this.t;
    if (this.env.rackMotion && !this.held && !this.startedHold) { this.startedHold = true; this.holdRack(true); }
    for (const b of this.balls) if (b.body) this.stepBall(b, dt);
    this.stepBoss(dt);
    if (this.gate) this.gate.setNextKinematicTranslation(v3(gateX(this.env.gate, this.t + dt), 0.19, -this.env.gate.d));
    for (const { w, body } of this.wrecks) { const p = wreckAt(w, this.t + dt); body.setNextKinematicTranslation(v3(p.x, p.y, -w.d)); }
    for (const o of this.props) { const v = o.body.linvel(); o.prevSpeed = Math.hypot(v.x, v.y, v.z); }
    for (const p of this.pins) if (p.body) {
      if (this.impactT === null && !this.held && !p.touched) { p.prevSpeed = 0; if (!p.body.isSleeping()) p.body.sleep(); continue; }
      const v = p.body.linvel(); p.prevSpeed = Math.hypot(v.x, v.y, v.z);
    }
    for (const j of this.junk) { const v = j.body.linvel(), z = j.body.translation().z; j.prevSpeed = Math.hypot(v.x, v.y, v.z); if (z > EDGE && v.z > -0.4) j.body.setLinvel(v3(v.x, Math.min(v.y, 0), -0.6), true); }
    // The belt in the pit carries whatever lies on it to the cushion.
    for (const o of [...this.balls, ...this.pins]) if (o.body && !o.standing && !o.removed) { const q = o.body.translation(); if (q.z < EDGE && q.z > BELT && q.y < 0.12) { const v = o.body.linvel(); if (v.z > -0.5) o.body.setLinvel(v3(v.x, v.y, Math.max(-0.5, v.z - dt * 5)), true); } }
    if (this.sweepT !== undefined && this.sweepT < SWEEP_TIME) this.stepSweep(dt);
    this.world.step(this.queue);
    this.t += dt;
    const pairs = [];
    this.queue.drainCollisionEvents((h1, h2, s) => pairs.push([h1, h2, s]));
    for (const [a, b, s] of pairs) this.contact(a, b, s);
    if (this.timers.length) {
      const due = this.timers.filter((x) => x.at <= this.t);
      if (due.length) { this.timers = this.timers.filter((x) => x.at > this.t); due.forEach((x) => x.fn()); }
    }
    let moving = false;
    for (const p of this.pins) {
      if (!p.body || p.removed) continue;
      const q = p.body.rotation(), up = 1 - 2 * (q.x * q.x + q.z * q.z), y = p.body.translation().y;
      if (!this.done && p.standing && (up < FELL_COS || y < 0.06)) this.fall(p);
      if (p.standing && !this.held && p.touched && (p.prevSpeed > 0.06 || up < 0.995)) moving = true;
    }
    if (!this.impactT) for (const o of this.props) if (o.prevSpeed > 0.5 && o.body.translation().z > EDGE) moving = true;   // a stone still on its way counts
    if (this.thrown && !this.done) this.checkDone(moving, dt);
  }

  checkDone(moving, dt) {
    const ballsDone = this.balls.every((b) => b.dead || (b.gutter && -b.body.translation().z > LANE.length - 0.5));
    const since = this.impactT === null ? 0 : this.t - this.impactT;
    const stalled = this.t - this.throwT > 7.5;
    this.calm = ballsDone && !moving && !this.timers.length ? this.calm + dt : 0;
    const allDown = this.live().length === 0;
    if (this.calm > 0.22 || since > 3.4 || stalled || (allDown && since > 0.5)) this.finish();
  }

  finish() {
    if (this.done) return;
    for (const p of this.pins) {
      if (!p.body || !p.standing) continue;
      const q = p.body.rotation(), up = 1 - 2 * (q.x * q.x + q.z * q.z);
      if (up < 0.95) this.fall(p); else p.body.setBodyType(this.R.RigidBodyType.KinematicPositionBased, true);   // counted as standing, so it stays standing
    }
    this.done = true; this.timers = [];
    this.emit('done');
  }

  // Pins still up, straightened, ready to seed the next throw.
  // The Kingpin is cut down to size once it has fallen.
  normalSize(p) { if (!p.body || p.big === 1) return; for (let i = p.body.numColliders() - 1; i >= 0; i--) { const c = p.body.collider(i); this.owner.delete(c.handle); this.world.removeCollider(c, false); } p.big = 1; p.com = PIN_COM + 0.0005; this.pinShape(p, 'pin'); }
  leave() {
    return this.pins.filter((p) => p.standing && !p.removed).map((p) => {
      const t = p.body.translation();
      const moved = this.env.rackMotion ? p.home : { x: t.x, z: t.z };
      return { spot: p.spot, type: p.type, id: p.id, x: moved.x, z: moved.z, shield: p.shield, armor: p.armor, big: p.big, egg: p.egg };
    });
  }
  free() { this.world.free(); this.queue.free(); }
}

// The castle wall: rows of bricks right across the lane, every other row shifted by half a brick, with battlements on top.
export const BRICK = { w: 0.2132, h: 0.112, d: 0.1, at: 12.3 };
export function wallBricks(rows) {
  const out = [], { w, h } = BRICK, half = w * 2.5; for (let r = 0; r < rows; r++) { const y = h * (r + 0.5) + 0.0005; for (let i = 0; i < (r % 2 ? 6 : 5); i++) { const x0 = r % 2 ? Math.max(-half, -half + (i - 0.5) * w) : -half + i * w, x1 = r % 2 ? Math.min(half, -half + (i + 0.5) * w) : x0 + w; out.push({ x: (x0 + x1) / 2, y, w: x1 - x0, row: r }); } }
  for (const i of [-2, 0, 2]) out.push({ x: i * w * 0.95, y: h * (rows + 0.5) + 0.0005, w: w * 0.62, row: rows, top: true }); return out;
}

function pos(body) { const p = body.translation(); return { x: p.x, y: p.y, z: p.z }; }

// Run a throw to the end without graphics.
export function runThrow(sim, throws) {
  for (const t of [].concat(throws)) sim.addBall(t);
  let guard = 0;
  while (!sim.done && guard++ < 4000) sim.step();
  return sim;
}
