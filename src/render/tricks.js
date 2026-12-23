// The things bosses put in your way: pinball bumpers, curling stones, a brick wall, a wrecking ball and the Rival's ball.
// Everything here is drawn exactly where src/physics.js and src/lane.js say it is.
import * as THREE from 'three';
import { LANE, wreckAt } from '../lane.js';
import { BRICK } from '../physics.js';
import { RIVAL } from '../throwing.js';
import { parts, mat, G } from './kit.js';
import { makeBall } from './materials.js';

const keep = {}, once = (k, f) => keep[k] ??= f();
const M = (kind, o = {}, x = {}) => once(kind + JSON.stringify(o), () => mat(kind, o, { obj: true, ...x }));
const put = (g, geo, m, x = 0, y = 0, z = 0, shade = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = shade; o.receiveShadow = true; g.add(o); return o; };
const POP = [['#ff2f7d', '#ffd23a'], ['#1aa7ff', '#fff3da'], ['#ffb31a', '#ff3d5e']];

const stone = () => once('stone', () => {   // drawn 0.14 wide, stretched to its real size below
  const body = parts().add(G.lathe([[0, -0.062], [0.075, -0.062], [0.118, -0.046], [0.137, -0.022], [0.14, 0], [0.137, 0.022], [0.118, 0.046], [0.075, 0.062], [0, 0.062]], 56), '#8e98a6').geo();
  const trim = parts().add(G.lathe([[0.1395, -0.013], [0.1425, -0.009], [0.1425, 0.009], [0.1395, 0.013]], 56), '#dfe6ee').add(G.cyl(48), '#e01f3d', 0, 0.066, 0, 0, 0, 0, 0.074, 0.012, 0.074).add(G.torus(0.14, 48), '#ffd34d', 0, 0.071, 0, Math.PI / 2, 0, 0, 0.06, 0.06, 0.05)
    .add(G.tube([[0, 0.066, 0.03], [0, 0.1, 0.034], [0, 0.118, 0.012], [0, 0.118, -0.05], [0, 0.114, -0.075]], 0.0125, 30, 12), '#e01f3d').add(G.ball(2), '#e01f3d', 0, 0.114, -0.077, 0, 0, 0, 0.0135).geo();
  return [body, trim];
});
const brick = (w, shade) => once(`brick${w.toFixed(3)}${shade}`, () => { const a = w / 2 - 0.007, b = BRICK.h / 2 - 0.007, c = ['#c98d5a', '#b87a4a', '#d8a06a', '#a96c42'][shade]; return parts().add(G.slab([[-a, -b], [a, -b], [a, b], [-a, b]], BRICK.d - 0.014, 0.007), c).geo(); });

export class Tricks {
  constructor(stage) { this.stage = stage; this.views = []; this.pops = []; this.wrecks = []; }

  // Fixed things and things on rails. Called when the lane is dressed for a boss.
  dress(env, g) {
    this.pops = []; this.wrecks = []; this.rival = null;
    (env.pops ?? []).forEach(([x, d, r], i) => this.pops.push(this.bumper(g, x, d, r, POP[i % 3])));
    for (const w of env.wreck ?? []) this.wrecks.push(this.crane(g, w));
    if (env.rival) {
      const b = this.rival = makeBall(RIVAL.def); b.scale.setScalar(0.108); b.position.set(env.rival.side * RIVAL.x, 0.108, -RIVAL.d); g.add(b);
      const m = new THREE.Mesh(new THREE.RingGeometry(0.13, 0.155, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff3152').multiplyScalar(1.6), transparent: true, opacity: 0.85 })); m.rotation.x = -Math.PI / 2; m.position.set(env.rival.side * RIVAL.x, 0.006, -RIVAL.d); m.userData.floor = true; g.add(m); this.ring = m;
    }
  }
  bumper(g, x, d, r, [c, cap]) {
    const q = new THREE.Group(); q.position.set(x, 0, -d); g.add(q);
    put(q, parts().add(G.lathe([[0, 0], [r * 1.14, 0], [r * 1.14, 0.014], [r * 0.98, 0.034], [r * 0.86, 0.045], [r * 0.86, 0.16], [0, 0.16]], 44), (x, y) => (y > 0.045 ? c : '#fff3da')).geo(), M('gloss'));
    const ring = put(q, parts().add(G.torus(0.09, 48), '#e9eef6', 0, 0, 0, Math.PI / 2, 0, 0, r * 0.98).geo(), M('metal'), 0, 0.045, 0);
    const lamp = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.22, clearcoat: 1, emissive: c, emissiveIntensity: 0.45 }), top = new THREE.Group(); top.position.y = 0.17; q.add(top);
    put(top, once(`cap${r}`, () => G.lathe([[0, -0.03], [r * 1.12, -0.028], [r * 1.24, -0.006], [r * 1.1, 0.022], [r * 0.6, 0.038], [0, 0.041]], 48)), lamp);
    const pts = Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5, k = r * (i % 2 ? 0.34 : 0.8); return [Math.sin(a) * k, Math.cos(a) * k]; }), s = put(top, once(`star${r}`, () => G.slab(pts, 0.006, 0.002)), new THREE.MeshPhysicalMaterial({ color: cap, roughness: 0.3, clearcoat: 1, emissive: cap, emissiveIntensity: 0.35 }), 0, 0.04, 0); s.rotation.x = -Math.PI / 2;
    return { q, top, ring, lamp, k: 0 };
  }
  pop(i) { const p = this.pops[i]; if (p) p.k = 1; }

  // A steel frame over the lane with an iron ball on a chain.
  crane(g, w) {
    const X = LANE.halfWidth + 0.46, H = w.L + w.r + 0.025, P = parts(), y = '#f2a516', k = '#231a3a';
    for (const s of [-1, 1]) {
      P.box(k, 0.3, 0.06, 0.4, s * X, -0.02, 0); for (const z of [-0.09, 0.09]) P.box(y, 0.05, H + 0.1, 0.05, s * X, H / 2, z);
      for (let i = 0; i < 7; i++) { const y0 = 0.08 + i * (H - 0.1) / 7, h = (H - 0.1) / 7; P.box(y, 0.026, Math.hypot(h, 0.18), 0.026, s * X, y0 + h / 2, 0, (i % 2 ? 1 : -1) * Math.atan(0.18 / h)); }
      for (let i = 0; i < 4; i++) P.box(k, 0.054, 0.05, 0.054, s * X, 0.16 + i * 0.12, 0.09);
    }
    for (const z of [-0.09, 0.09]) P.box(y, X * 2 + 0.1, 0.06, 0.05, 0, H + 0.06, z); for (let i = 0; i < 12; i++) P.box(y, 0.024, 0.024, 0.2, -X + (i + 0.5) * X / 6, H + 0.06, 0, 0, (i % 2 ? 1 : -1) * 0.7); P.box(k, 0.16, 0.1, 0.24, 0, H + 0.05, 0);
    const f = put(g, P.geo(), M('gloss'), 0, 0, -w.d), arm = new THREE.Group(); arm.position.set(0, H, -w.d); g.add(arm); const L = parts(), n = Math.floor((w.L - w.r) / 0.052);
    for (let i = 0; i < n; i++) L.add(G.torus(0.26, 20), '#c4cdd9', 0, -0.03 - i * 0.052, 0, 0, i % 2 ? Math.PI / 2 : 0, 0, 0.021, 0.034, 0.021); put(arm, L.geo(), M('metal'));
    const B = parts().add(G.ball(4), '#59606e', 0, -w.L, 0, 0, 0, 0, w.r).add(G.torus(0.05, 56), '#8b93a3', 0, -w.L, 0, Math.PI / 2, 0, 0, w.r * 0.99).add(G.cyl(24), '#8b93a3', 0, -w.L + w.r * 1.0, 0, 0, 0, 0, w.r * 0.3, 0.07, w.r * 0.3); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; B.add(G.ball(2), '#aab3c2', Math.cos(a) * w.r * 0.94, -w.L + w.r * 0.34, Math.sin(a) * w.r * 0.94, 0, 0, 0, 0.014); }
    put(arm, B.geo(), M('metal', { roughness: 0.42 })); void f; return { w, arm };
  }

  // Loose things: a mesh for every stone and brick of this throw. What is left of the last ones rides the belt out of the pit.
  attach(sim) {
    const st = this.stage; for (const v of this.views) if (v.m.position.z < -(LANE.length + LANE.deck - 0.15)) (st.leaving ??= []).push({ v, t: 0 }); else st.scene.remove(v.m);
    this.views = (sim.props ?? []).map((o, i) => {
      const m = new THREE.Group(); if (o.type === 'stone') { const [a, b] = stone(); put(m, a, M('stone', { roughness: 0.32 }, { scale: 9, bump: 0.004 })); put(m, b, M('gloss')); for (const q of m.children) q.scale.set(o.r / 0.14, o.h / 0.124, o.r / 0.14); } else put(m, brick(o.w, (i * 7 + o.row) % 4), M('stone', {}, { scale: 3, bump: 0.02 }));
      st.scene.add(m); return { m, o, p: new THREE.Vector3(), q: new THREE.Quaternion(), pp: null, drop: o.type === 'stone' ? 0.45 : 0.5 + (o.row ?? 0) * 0.22 + (i % 5) * 0.03, dv: 0 };
    });
  }
  read(v) { const t = v.o.body.translation(), q = v.o.body.rotation(); v.p.set(t.x, t.y, t.z); v.q.set(q.x, q.y, q.z, q.w); }
  snapshot() { for (const v of this.views) if (v.pp) { v.pp.copy(v.p); v.pq.copy(v.q); this.read(v); } }
  sync(sim, alpha, dt) {
    for (const v of this.views) {
      if (!v.pp) { this.read(v); v.pp = v.p.clone(); v.pq = v.q.clone(); } v.m.position.lerpVectors(v.pp, v.p, alpha); v.m.quaternion.slerpQuaternions(v.pq, v.q, alpha);
      if (v.drop > 0 || v.dv) { v.dv += 14 * dt; v.drop -= v.dv * dt; if (v.drop <= 0) { v.drop = 0; if (v.dv > 1.2) { v.dv *= -0.18; this.stage.onDrop?.(v.m.position.x); } else v.dv = 0; } if (sim.thrown) v.drop = v.dv = 0; v.m.position.y += Math.max(0, v.drop); }
    }
    for (const p of this.pops) { p.k *= Math.exp(-dt * 5); p.top.position.y = 0.17 - 0.03 * p.k; p.ring.position.y = 0.045 + 0.05 * p.k; p.lamp.emissiveIntensity = 0.45 + 3.2 * p.k; p.q.scale.set(1 + 0.12 * p.k, 1, 1 + 0.12 * p.k); }
    for (const c of this.wrecks) c.arm.rotation.z = wreckAt(c.w, sim.t).a;
    if (this.rival) { this.rival.visible = this.ring.visible = !sim.thrown; this.rival.userData.ball.rotation.x -= dt * 0.9; }
  }
}
