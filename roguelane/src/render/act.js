// Runs one celebration on the pin deck. The real ball and the pins you knocked down are the cast: they are lifted out of the
// pit, follow the moves in shows.js, then get dropped back and the physics takes over again, so they end up lying in the pit.
import * as THREE from 'three';
import { LANE, floorAt } from '../lane.js';
import { makePin, makeBall, pinMaterial } from './materials.js';
import { Word } from './letters.js';
import { SHOWS } from './shows.js';

export const sm = (t, a = 0, b = 1) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
const back = (k) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
const E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), END = LANE.length + LANE.deck;
const NEAR = 0.63, WALL = LANE.kickback + 0.008, BACK = -(END + LANE.pitLength) + 0.004;   // the word hangs just in front of the housing, so no letter can touch a wall
const A = new THREE.Vector3();
export const WORD = { strike: 'Strike!', spare: 'Spare!', split: 'Split!' };

const PINS = [[-0.147, 0.028], [-0.033, 0.061], [0.196, 0.033], [0.226, 0.02]];   // along the pin from its balance point: how far, how thick

export class Act {
  constructor(stage, { def, call, sim, snd }) {
    Object.assign(this, { stage, def, call, sim, snd, fx: stage.fx, THREE, t: 0, over: false, done: false, jobs: [], steps: [], tint: new THREE.Color('#fff'), dark: 0.4, lit: 7, dur: call === 'strike' ? 2.5 : call === 'spare' ? 1.8 : 2.1 });
    this.g = new THREE.Group(); stage.scene.add(this.g); this.cam = { p: [0, 1.0, -12.2], t: [0, 0.71, -16.1], f: 30, k: 1 }; this.frame();
    // cast: pins from this throw, plus stand-ins for any that burned up, melted or vanished
    const want = call === 'strike' ? 10 : call === 'spare' ? 3 : 2, down = sim.pins.filter((p) => !p.standing);
    this.pins = down.slice(0, 15).map((p) => { const v = stage.pinViews.get(p.id); if (!v) return null; v.actor = true; if (!p.body) { v.m.material = pinMaterial(v.type); v.m.position.set((Math.random() - 0.5) * 0.9, -0.35, -(END + 0.5)); } v.m.visible = true; return { m: v.m, v, body: p.body, ghost: !p.body }; }).filter(Boolean);
    while (this.pins.length < want) { const m = makePin('plain'); m.position.set((Math.random() - 0.5) * 0.9, -0.35, -(END + 0.5)); this.g.add(m); this.pins.push({ m, ghost: true, extra: true }); }
    for (const p of this.pins) { p.p0 = p.m.position.clone(); p.q0 = p.m.quaternion.clone(); p.last = p.p0.clone(); }
    const b = sim.balls[0], bv = b && stage.ballViews.get(b.id); this.ball = bv ? { m: bv.g, v: bv, body: b.body, r: bv.r } : { m: makeBall(def), r: 0.108, extra: true }; if (!bv) this.g.add(this.ball.m); this.ball.p0 = this.ball.m.position.clone(); if (this.ball.p0.y < -0.6 || !bv) this.ball.p0.set(0, -0.35, -(END + 0.5)); this.ball.last = this.ball.p0.clone(); this.ball.spin = this.ball.m.userData.ball;
    this.word = new Word(WORD[call], def, { font: 'Shrikhand' }); this.word.g.position.set(0, 1 + 0.3 * NEAR, -12.2 - 3.5 * NEAR); this.g.add(this.word.g); this.hit = [];
    this.Pt = [0.1, 0.45, 0.02]; this.Bt = [0.05, 0.4]; this.Lt = [0.25, 0.42, 0.06];
    (SHOWS[def.id]?.[call] ?? SHOWS.house[call])(this); this.n = this.pins.length;
    for (const l of this.word.L) l.visible = false; stage.act = this;
  }
  // Fill the screen with the pin deck, whatever shape the window is.
  frame() { const s = this.stage, a = (s.w - Math.max(0, s.inset)) / s.h, d = 4.05; this.cam.f = Math.min(58, 2 * Math.atan(Math.max(1.84, 1.62 / a) / 2 / d) * 180 / Math.PI) * this.cam.k; }
  // --- used by shows.js ---
  add(...o) { for (const m of o) { this.g.add(m); if (m.step) this.steps.push(m); } return o[0]; }
  at(t, fn) { this.jobs.push({ t, fn }); }
  tw(t, d, fn) { this.jobs.push({ t, d, fn }); }
  color(c, lit = this.lit, dark = this.dark) { this.tint.set(c); this.lit = lit; this.dark = dark; }
  shake(k) { this.stage.shake(k); }
  letter(i) { return this.word.L[i].getWorldPosition(new THREE.Vector3()); }

  pose(m, a, k, p0, q0, s0 = 1) {
    const [x, y, z, rx = 0, ry = 0, rz = 0, s = 1, sy = 1] = a; V.set(x, y, z); Q.setFromEuler(E.set(rx, ry, rz)); if (k < 1) { m.position.lerpVectors(p0, V, k); m.position.y += Math.sin(k * Math.PI) * 0.12; m.quaternion.slerpQuaternions(q0, Q, k); } else { m.position.copy(V); m.quaternion.copy(Q); }
    const q = s0 + (s - s0) * k; m.scale.set(q, q * (1 + (sy - 1) * k), q);
  }
  // The walls, the cushion, the deck and the pit floor are solid for the cast as well: slide anything that would stick into them back out.
  hold(m, r) {
    const p = m.position, s = m.scale.x; if (p.z > -LANE.length + 0.45 || this.loose) return; let hx = r, lx = -r, ly = -r, lz = -r;
    if (!r) { A.set(0, 1, 0).applyQuaternion(m.quaternion); hx = lx = ly = lz = 0; for (const [y, w] of PINS) { const e = w * s, q = y * m.scale.y; hx = Math.max(hx, A.x * q + e); lx = Math.min(lx, A.x * q - e); ly = Math.min(ly, A.y * q - e * Math.sqrt(1 - A.y * A.y)); lz = Math.min(lz, A.z * q - e); } }
    if (hx - lx < WALL * 2) p.x = Math.max(-WALL - lx, Math.min(WALL - hx, p.x)); else p.x = 0;
    p.z = Math.max(p.z, BACK - lz); if (p.y > -0.3) p.y = Math.max(p.y, floorAt(p.x, -p.z) - ly);
  }
  // Pins never overlap each other or the ball either: whatever touches is pushed apart, three rounds a frame.
  part() {
    const L = this.pins.filter((p) => p.m.visible && p.m.scale.x > 0.35), ball = this.B && this.ball.m.scale.x < 0.45 ? this.ball.m : null; if (this.loose) return;
    for (const p of L) p.s ??= PINS.map(() => new THREE.Vector3()); const place = (p) => PINS.forEach(([y], i) => p.s[i].set(0, y, 0).multiply(p.m.scale).applyQuaternion(p.m.quaternion).add(p.m.position)); L.forEach(place);
    const deepest = (a, b) => { let o = 0, u = 0, w = 0; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const q = PINS[i][1] * a.m.scale.x + PINS[j][1] * b.m.scale.x - a.s[i].distanceTo(b.s[j]); if (q > o) { o = q; u = i; w = j; } } return o ? [o, a.s[u], b.s[w]] : null; };
    for (let n = 0; n < 3; n++) for (let i = 0; i < L.length; i++) {
      const a = L[i]; let moved = false;
      if (ball) for (let k = 0; k < 4; k++) { const o = PINS[k][1] * a.m.scale.x + ball.scale.x - a.s[k].distanceTo(ball.position); if (o > 0) { A.subVectors(a.s[k], ball.position); if (A.lengthSq() < 1e-6) A.set(i % 2 ? 1 : -1, 0.3, 0); a.m.position.addScaledVector(A.normalize(), o); place(a); moved = true; } }
      for (let j = i + 1; j < L.length; j++) { const b = L[j]; if (a.m.position.distanceToSquared(b.m.position) > 0.2) continue; const d = deepest(a, b); if (!d) continue; A.subVectors(d[1], d[2]); if (A.lengthSq() < 1e-6) A.set(0.2, i % 2 ? 1 : -1, 0.1); A.normalize(); a.m.position.addScaledVector(A, d[0] / 2); b.m.position.addScaledVector(A, -d[0] / 2); place(b); moved = true; place(a); }
      if (moved) { this.hold(a.m, 0); place(a); }
    }
  }
  update(dt) {
    if (this.over) return; const t = this.t += dt;
    for (const j of this.jobs) { if (j.off || t < j.t) continue; if (j.d === undefined) { j.off = true; j.fn(); } else { const k = Math.min(1, (t - j.t) / j.d); j.fn(k, dt); if (k >= 1) j.off = true; } }
    if (!this.done) {
      if (this.P) this.pins.forEach((p, i) => { p.last.copy(p.m.position); this.pose(p.m, this.P(i, t, this.n), sm(t, this.Pt[0] + i * this.Pt[2], this.Pt[0] + i * this.Pt[2] + this.Pt[1]), p.p0, p.q0, p.ghost ? 0.02 : p.v?.pin.big ?? 1); this.hold(p.m, 0); });
      if (this.B) { const b = this.ball, a = this.B(t), k = sm(t, this.Bt[0], this.Bt[0] + this.Bt[1]); b.last.copy(b.m.position); V.set(a[0], a[1], a[2]); b.m.position.lerpVectors(b.p0, V, k); b.m.visible = true; const s = b.r * (1 + ((a[6] ?? 1) - 1) * k); b.m.scale.set(s, s * (1 + ((a[7] ?? 1) - 1) * k), s); this.hold(b.m, s); if (b.v) b.v.actor = true; b.spin.rotation.set((a[3] ?? 0), (a[4] ?? 0), (a[5] ?? 0)); }
      if (this.P) this.part();
    }
    this.frame(); this.tick?.(t, dt); for (const s of this.steps) s.step(t); this.letters(t);
    if (t >= this.dur && !this.done) this.release(); if (t >= this.dur + 0.55) this.end();
  }
  letters(t) {
    const c = this.stage.camera, W = this.word, a = (this.stage.w - Math.max(0, this.stage.inset)) / this.stage.h, half = Math.tan(c.fov * Math.PI / 360) * (c.position.z - W.g.position.z) * a; W.g.scale.setScalar(Math.min(1.12 * NEAR, 1.74 * half / W.w));
    const n = W.L.length; W.L.forEach((l, i) => {
      const t0 = this.Lt[0] + (this.order?.(i, n) ?? i) * this.Lt[2], raw = Math.min(1, Math.max(0, (t - t0) / this.Lt[1])), out = sm(t, this.dur + i * 0.02, this.dur + 0.38 + i * 0.02); l.visible = raw > 0 && out < 1; if (!l.visible) return;
      if (raw >= 1 && !this.hit[i]) { this.hit[i] = true; this.land?.(i, l); }
      let o = raw < 1 ? this.L(i, raw, n, t) : this.idle?.(i, t - t0 - this.Lt[1], n) ?? [0, 0.012 * Math.sin(t * 5 - i * 0.7), 0, 0, 0.1 * Math.sin(t * 2.4 - i * 0.35), 0, 1]; if (out > 0) o = (this.X ?? ((_, k) => [0, k * k * 0.5, 0, 0, 0, 0, 1 - k]))(i, out, n);
      const [x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, sy = 1] = o; l.position.set(l.userData.x + x, y, z); l.rotation.set(rx, ry, rz); l.scale.set(s, s * sy, s);
    });
  }
  // Hand everything back to the physics: it falls into the pit from wherever the show left it.
  release() {
    this.done = true; const give = (m, body, last, r) => { const p = m.position, q = m.quaternion, v = V.subVectors(p, last).multiplyScalar(60).clampLength(0, 1.6); body.setTranslation({ x: Math.max(-0.66, Math.min(0.66, p.x)), y: Math.max(r, Math.min(1.5, p.y)), z: Math.max(-17.35, Math.min(-15.5, p.z)) }, true); body.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true); body.setLinvel({ x: v.x * 0.5, y: Math.min(0.8, v.y) + 0.5, z: -1.5 - Math.random() * 0.8 }, true); body.setAngvel({ x: (Math.random() - 0.5) * 9, y: (Math.random() - 0.5) * 5, z: (Math.random() - 0.5) * 9 }, true); };
    if (this.P) this.pins.forEach((p) => { if (p.body && !p.v.pin.removed) { p.m.scale.setScalar(1); this.sim.normalSize(p.v.pin); if (p.v.pin.shield) p.v.pin.body.lockTranslations(false, true); give(p.m, p.body, p.last, 0.1); p.v.pp = null; p.v.actor = false; } else p.gone = true; }); else for (const p of this.pins) { if (p.v && p.body) p.v.actor = false; else p.gone = true; }
    if (this.B && this.ball.v) { this.ball.m.scale.setScalar(this.ball.r); give(this.ball.m, this.ball.body, this.ball.last, 0.12); this.ball.body.setGravityScale(1, true); this.ball.body.setEnabled(true); this.sim.balls[0].collider.setSensor(false); this.ball.v.pp = null; this.ball.v.actor = false; }
    for (const p of this.pins) if (p.gone) { const q = p.m.position; this.fx.burst(q.x, q.y, q.z, 7, 0.9, { color: [1.6, 1.5, 1.3], size: 0.03, life: 0.45 }); p.m.visible = false; }
    this.exit?.();
  }
  end() {
    if (this.over) return; if (!this.done) this.release(); this.over = true; this.fx.hole.visible = false; this.stage.scene.remove(this.g);
    this.g.traverse((o) => { if (o.own) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); });
  }
}
