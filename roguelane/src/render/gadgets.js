// The third set of obstacles: popcorn heaps, a magnet on a rail, a giant record, a seesaw deck and the Mad Pinsetter.
// Where they are at any moment comes from src/lane.js, the same sums the physics uses.
import * as THREE from 'three';
import { LANE, ROW, railAt, turnAt, spinAt, leanAt, liftAt, setterAt, SETTER } from '../lane.js';
import { parts, mat, G } from './kit.js';
import { time } from './materials.js';

const keep = {}, once = (k, f) => keep[k] ??= f(), M = (kind, o = {}) => once(kind + JSON.stringify(o), () => mat(kind, o, { obj: true })), PI = Math.PI;
const put = (g, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
const fig = (geo, m, s, x = 0, y = 0, z = 0, ry = 0) => { const o = new THREE.Mesh(geo, m); o.scale.setScalar(s); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; return o; }, name = (o, n) => { o.name = n; return o; };
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

// --- popcorn: every kernel flies on its own when a ball ploughs through ---
const kernel = (i) => once(`kernel${i}`, () => { const P = parts(), c = ['#fff3cf', '#ffe9a8', '#fffaf0']; for (let k = 0; k < 6; k++) { const a = k * 2.4 + i * 1.3, y = Math.sin(k * 1.9 + i) * 0.45; P.add(G.ball(1), c[(k + i) % 3], Math.cos(a) * 0.5, y, Math.sin(a) * 0.5, 0, 0, 0, 0.42 + 0.16 * Math.sin(k * 3.1 + i)); } return P.add(G.ball(1), '#d98a1e', 0, -0.2, 0, 0, 0, 0, 0.4).geo(); });
function cart(P, x, z) {   // the machine it all came from
  const box = (c, w, h, d, X, Y, Z) => P.box(c, w, h, d, x + X, Y, z + Z), r = '#e01f3d', w = '#fff6e4', y = '#ffbe2e';
  box(r, 0.46, 0.34, 0.4, 0, 0.17, 0); box(y, 0.5, 0.03, 0.44, 0, 0.35, 0); box(y, 0.48, 0.03, 0.42, 0, 0.015, 0); for (const X of [-0.21, 0.21]) for (const Z of [-0.18, 0.18]) box(r, 0.035, 0.36, 0.035, X, 0.54, Z); box(w, 0.4, 0.03, 0.34, 0, 0.38, 0);
  for (let i = 0; i < 8; i++) box(i % 2 ? w : r, 0.065, 0.075, 0.5, -0.2275 + i * 0.065, 0.76, 0); box(y, 0.54, 0.025, 0.52, 0, 0.81, 0); P.add(G.ball(2), y, x, 0.86, z, 0, 0, 0, 0.045);
  for (const Z of [-0.22, 0.22]) P.add(G.torus(0.12, 36), y, x, -0.02, z + Z, 0, 0, 0, 0.13).add(G.cyl(20), y, x, -0.02, z + Z, PI / 2, 0, 0, 0.03, 0.03, 0.03).box(y, 0.24, 0.016, 0.016, x, -0.02, z + Z).box(y, 0.016, 0.24, 0.016, x, -0.02, z + Z);
  for (let i = 0; i < 46; i++) { const a = i * 2.4, q = Math.sqrt(i / 46) * 0.17; P.add(G.ball(1), i % 3 ? '#fff3cf' : '#ffe08a', x + Math.cos(a) * q, 0.41 + (0.18 - q) * 0.8 + 0.02 * Math.sin(i * 5), z + Math.sin(a) * q * 0.9, 0, 0, 0, 0.03); } return P;
}
function corn(g, list) {
  put(g, cart(parts(), -1.42, -list[0][1]).geo(), M('gloss', { roughness: 0.4, clearcoat: 0.6 }));
  const K = 84, n = list.length * K, sets = [0, 1, 2].map((i) => { const m = new THREE.InstancedMesh(kernel(i), M('matte', { roughness: 0.75 }), Math.ceil(n / 3)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); return m; });
  const all = Array.from({ length: n }, (_, i) => { const h = i / K | 0, k = i % K, [x, d, r] = list[h], q = Math.sqrt((k + 0.5) / K), a = k * 2.39996, s = 0.021 + 0.006 * Math.sin(i * 7.3); return { h, s, x: x + Math.cos(a) * q * r, z: -d + Math.sin(a) * q * r, y: s * 0.8 + 0.085 * (1 - q * q) * (0.55 + 0.45 * Math.abs(Math.sin(i * 3.7))), fall: 0.5 + 0.5 * Math.abs(Math.sin(i * 12.9)) + h * 0.12, v: null, rx: i, ry: i * 1.7, wx: 0 }; });
  const F = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), C = new THREE.Vector3(); let vy = 0, busy = true;
  return {
    burst(i, vx, vz) { busy = true; for (const o of all) if (o.h === i) { const k = 0.25 + Math.random() * 0.6, side = o.x - list[i][0]; o.v = [vx * k * 0.4 + side * 9 + (Math.random() - 0.5) * 1.2, 0.7 + Math.random() * 1.9, vz * k * 0.42 + (Math.random() - 0.5) * 1.2]; o.wx = 6 + Math.random() * 14; } },
    tick(t, dt) {
      if (!busy) return; busy = false; vy = Math.min(3.4, vy + 9 * dt);
      all.forEach((o, i) => {
        if (o.fall > 0) { o.fall = Math.max(0, o.fall - vy * dt); busy = true; }
        if (o.v) { busy = true; const v = o.v; v[1] -= 9.8 * dt; o.x += v[0] * dt; o.y += v[1] * dt; o.z += v[2] * dt; o.rx += o.wx * dt; const ax = Math.abs(o.x), fl = (ax < LANE.halfWidth ? 0 : ax < LANE.halfWidth + LANE.gutter ? -LANE.gutterDepth : -0.13) + o.s * 0.8; if (o.y < fl) { o.y = fl; if (v[1] < -0.6) { v[1] *= -0.35; v[0] *= 0.6; v[2] *= 0.6; o.wx *= 0.5; } else { v[1] = 0; const q = Math.exp(-dt * 7); v[0] *= q; v[2] *= q; o.wx *= q; if (Math.hypot(v[0], v[2]) < 0.03) o.v = null; } } }
        sets[i % 3].setMatrixAt(i / 3 | 0, F.compose(V.set(o.x, o.y + o.fall, o.z), Q.setFromEuler(E.set(o.rx, o.ry, 0)), C.setScalar(o.s)));
      }); for (const m of sets) m.instanceMatrix.needsUpdate = true;
    },
  };
}

// --- the rail magnet ---
const horseshoe = () => once('horseshoe', () => { const P = parts(); P.add(G.torus(0.34, 56, PI), '#e8213f', 0, 0, 0, PI / 2, 0, -PI / 2, 0.15); for (const s of [-1, 1]) P.add(G.cyl(32), '#e8213f', -0.05, 0, s * 0.15, 0, 0, PI / 2, 0.051, 0.1, 0.051).add(G.cyl(32), '#e9eef6', -0.135, 0, s * 0.15, 0, 0, PI / 2, 0.052, 0.075, 0.052); return P.geo(); });   // its open end faces -x
function rail(g, q) {
  const X = q.side * 1.0, P = parts(), a = q.d0 - 0.4, b = q.d1 + 0.4; for (const x of [-0.05, 0.05]) P.add(G.cyl(16), '#dfe6ef', X + x, 0.15, -(a + b) / 2, PI / 2, 0, 0, 0.014, b - a, 0.014); for (let d = a; d <= b + 0.01; d += (b - a) / 9) P.box('#3a2f8f', 0.15, 0.03, 0.06, X, 0.125, -d).box('#3a2f8f', 0.05, 0.3, 0.05, X, -0.03, -d); for (const d of [a, b]) P.box('#ffbe2e', 0.17, 0.1, 0.04, X, 0.16, -d); put(g, P.geo(), M('gloss'));
  const c = new THREE.Group(); g.add(c); put(c, parts().box('#ffbe2e', 0.17, 0.035, 0.34, 0, 0.19, 0).add(G.cyl(24), '#3a2f8f', 0, 0.225, 0, 0, 0, 0, 0.045, 0.06, 0.045).geo(), M('gloss')); const h = put(c, horseshoe(), M('gloss'), 0, 0.3, 0); h.rotation.y = q.side > 0 ? 0 : PI; c.position.x = X;
  // rings of pull washing across the boards towards it
  const m = new THREE.Mesh(new THREE.PlaneGeometry(LANE.halfWidth * 2, 2.2), once(`pull${q.side}`, () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: time }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 u; uniform float uT; void main(){ vec2 p=vec2(${q.side > 0 ? '1.45-u.x' : 'u.x+.45'},(u.y-.5)*2.06); float r=length(p), k=smoothstep(.34,.5,abs(fract(r*4.2+uT*.9)-.5)), a=k*smoothstep(1.35,.45,r)*smoothstep(1.,.6,abs(u.y-.5)*2.); gl_FragColor=vec4(mix(vec3(.95,.10,.30),vec3(.30,.35,1.),r*.8),a*.75); }` }))); m.rotation.x = -PI / 2; m.position.y = 0.006; m.userData.floor = true; g.add(m);
  return (t) => { const d = railAt(q, t); c.position.z = m.position.z = -d; h.position.y = 0.3 + 0.006 * Math.sin(t * 9); };
}

// --- the giant record ---
const vinyl = () => once('vinyl', () => new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 1, map: canvas(1024, 1024, (g) => {
  g.translate(512, 512); const disc = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); }; disc(512, '#ffbe2e'); disc(498, '#1b1430'); for (let r = 486; r > 196; r -= 5) { g.strokeStyle = r % 60 < 6 ? '#0b0716' : r % 2 ? '#2c2150' : '#231a40'; g.lineWidth = r % 60 < 6 ? 7 : 2.2; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }
  for (const a of [0.4, 0.4 + PI]) { const q = g.createConicGradient(a - 0.35, 0, 0); q.addColorStop(0, 'rgba(150,130,255,0)'); q.addColorStop(0.055, 'rgba(170,150,255,.42)'); q.addColorStop(0.11, 'rgba(150,130,255,0)'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 486, 0, 7); g.fill(); }
  disc(190, '#ff2f7d'); g.fillStyle = '#ffd23a'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 176, i * PI * 2 / 3, i * PI * 2 / 3 + PI / 3); g.fill(); } disc(92, '#fff6e4'); g.fillStyle = '#4a3bd0'; for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * PI * 2 / 5); g.beginPath(); g.moveTo(0, -78); g.lineTo(18, -24); g.lineTo(-18, -24); g.fill(); g.restore(); } disc(27, '#4a3bd0'); disc(12, '#e9eef6');
}) }));
const platter = (r, h) => { const g = new THREE.CylinderGeometry(r, r, h, 96), c = new THREE.Mesh(g, [M('metal', {}), vinyl(), vinyl()]); if (!g.attributes.color) c.material = [once('rim', () => new THREE.MeshStandardMaterial({ color: '#ffbe2e', metalness: 0.7, roughness: 0.3 })), vinyl(), vinyl()]; c.receiveShadow = true; return c; };
const toneArm = () => once('tonearm', () => parts().add(G.cyl(40), '#4a3bd0', 0, 0.05, 0, 0, 0, 0, 0.12, 0.12, 0.12).add(G.cyl(40), '#e9eef6', 0, 0.14, 0, 0, 0, 0, 0.075, 0.08, 0.075).add(G.torus(0.12, 40), '#ffbe2e', 0, 0.11, 0, PI / 2, 0, 0, 0.12).add(G.tube([[0, 0.2, 0.14], [0, 0.21, 0], [0, 0.2, -0.3], [-0.05, 0.19, -0.5], [-0.13, 0.17, -0.62]], 0.017, 40, 14), '#e9eef6').add(G.cyl(28), '#8b93a3', 0, 0.2, 0.15, PI / 2, 0, 0, 0.045, 0.09, 0.045).box('#ff2f7d', 0.06, 0.035, 0.12, -0.17, 0.16, -0.67, 0, 0.75, 0).geo());
function disc(g, q) {
  const p = platter(q.r, 0.012); p.position.set(0, 0.002, -q.d); p.userData.floor = true; g.add(p); const a = put(g, toneArm(), M('gloss'), 1.0, 0.1, -q.d + 0.32); put(g, parts().box('#3a2f8f', 0.3, 0.3, 0.34, 0, -0.03, 0).geo(), M('gloss'), 1.0, 0, -q.d + 0.32);
  const pts = [[0, 0.075], [0.09, 0], [0.03, 0], [0.03, -0.075], [-0.03, -0.075], [-0.03, 0], [-0.09, 0]], arrows = [-1, 1].map((s) => { const m = new THREE.Mesh(G.slab(pts, 0.004), new THREE.MeshBasicMaterial({ color: '#ffd23a', transparent: true })); m.rotation.set(-PI / 2, 0, -s * PI / 2); m.position.set(s * 0.2, 0.013, -q.d - q.r - 0.14); m.userData.floor = true; g.add(m); return m; });   // which way it swings you, and how hard
  return (t) => { p.rotation.y = turnAt(q, t); const w = -spinAt(q, t) / q.w; arrows.forEach((m, i) => { const k = Math.max(0, w * (i ? 1 : -1)); m.material.opacity = k; m.visible = k > 0.03; m.scale.setScalar(0.6 + 0.8 * k); }); a.rotation.y = 0.03 * Math.sin(t * 1.3); };
}

// --- the seesaw deck ---
function deck(len, w) {
  const P = parts(), n = 8, b = w / n; for (let i = 0; i < n; i++) P.box(i % 2 ? '#f4bf6e' : '#ffd08a', b - 0.003, 0.022, len, -w / 2 + (i + 0.5) * b, 0, 0); for (const s of [-1, 1]) { P.box('#18a08c', 0.035, 0.032, len, s * (w / 2 - 0.017), 0.001, 0); for (let i = 0; i < 10; i++) P.box(i % 2 ? '#ffbe2e' : '#231a3a', w / 10, 0.026, 0.07, -w / 2 + (i + 0.5) * w / 10, 0.001, s * (len / 2 - 0.035)); } return P;
}
function seesaw(g, q) {
  const len = q.d1 - q.d0, z = -(q.d0 + q.d1) / 2, top = new THREE.Group(); top.position.set(0, 0.054, z); g.add(top); const P = deck(len, 1.05); for (let d = -len / 2 + 1.1; d < len / 2 - 0.5; d += 1.7) for (const s of [-1, 1]) P.add(G.slab([[0, 0.07], [0.06, 0], [0, -0.07], [-0.022, -0.07], [0.036, 0], [-0.022, 0.07]], 0.004), '#18a08c', s * 0.4, 0.0125, d, -PI / 2, 0, s > 0 ? 0 : PI); put(top, P.geo(), M('wood', { roughness: 0.32, clearcoat: 0.6 }));
  const B = parts(), pist = []; for (const s of [-1, 1]) for (const k of [-1, 1]) { B.add(G.cyl(28), '#3a2f8f', s * 0.65, 0.0, z + k * len * 0.36, 0, 0, 0, 0.05, 0.18, 0.05).add(G.torus(0.16, 32), '#ffbe2e', s * 0.65, 0.09, z + k * len * 0.36, PI / 2, 0, 0, 0.05); const r = put(g, parts().add(G.cyl(24), '#e9eef6', 0, -0.06, 0, 0, 0, 0, 0.024, 0.18, 0.024).box('#ffbe2e', 0.16, 0.024, 0.07, -s * 0.06, 0.03, 0).geo(), M('metal'), s * 0.65, 0, z + k * len * 0.36); pist.push([r, s]); } put(g, B.geo(), M('gloss'));
  return (t) => { const a = leanAt(q, t); top.rotation.z = -a; for (const [r, s] of pist) r.position.y = 0.054 - s * 0.58 * Math.sin(a) - 0.03; };
}

// --- the Mad Pinsetter ---
const cup = () => once('cup', () => parts().add(G.lathe([[0.024, 0.16], [0.03, 0.05], [0.05, 0.02], [0.056, -0.05], [0.046, -0.05], [0.04, 0.01], [0, 0.02]], 28), '#e9eef6').add(G.torus(0.13, 32), '#ffbe2e', 0, -0.045, 0, PI / 2, 0, 0, 0.052).geo());
function face() {   // a machine in a bad mood: two lamps under a heavy steel brow
  const g = new THREE.Group(), P = parts(); P.add(G.slab([[-0.62, -0.09], [0.62, -0.09], [0.66, 0.02], [0.52, 0.16], [-0.52, 0.16], [-0.66, 0.02]], 0.62, 0.025), '#f0641e').box('#231a3a', 1.2, 0.035, 0.66, 0, -0.1, 0); for (let i = 0; i < 9; i++) P.box('#e9eef6', 0.014, 0.075, 0.02, -0.12 + i * 0.03, 0.005, 0.345); P.box('#231a3a', 0.29, 0.09, 0.012, 0, 0.005, 0.336); for (const s of [-1, 1]) P.add(G.torus(0.16, 40), '#e9eef6', s * 0.3, 0.045, 0.34, 0, 0, 0, 0.088).box('#8e2f0c', 0.26, 0.055, 0.09, s * 0.29, 0.12, 0.37, 0, 0, s * 0.38).add(G.cyl(20), '#ffbe2e', s * 0.52, 0.19, 0, 0, 0, 0, 0.035, 0.12, 0.035);
  put(g, P.geo(), M('gloss')); const lamp = new THREE.MeshPhysicalMaterial({ color: '#ffe26a', emissive: '#ffb000', emissiveIntensity: 0.9, roughness: 0.15, clearcoat: 1 }), dark = once('pupil', () => new THREE.MeshPhysicalMaterial({ color: '#1a0c08', roughness: 0.15, clearcoat: 1 })), ball = once('eye', () => new THREE.SphereGeometry(1, 32, 24)); g.userData.pupils = [-1, 1].map((s) => { const e = put(g, ball, lamp, s * 0.3, 0.045, 0.33); e.scale.set(0.08, 0.08, 0.035); const p = put(g, ball, dark, s * 0.29, 0.035, 0.362); p.scale.set(0.028, 0.034, 0.012); return [p, s]; }); return g;
}
function setter(g, q) {
  const f = face(); f.position.set(0, 1.4, -(LANE.length + ROW * 1.5)); g.add(f); const cups = Array.from({ length: 16 }, () => put(g, cup(), M('gloss'))); let on = 0;
  return (t, dt, sim) => {
    const s = sim.thrown ? t - (sim.throwT ?? t) : -1, a = setterAt(t, s, q.first), want = a.k < 1 || (s < 0 && a.u > SETTER.period - 0.4); on = Math.max(0, Math.min(1, on + (want ? dt : -dt) / 0.35)); const ease = on * on * (3 - 2 * on), y = a.k < 1 ? 0.18 * Math.sin(PI * a.k) ** 0.7 : 0;
    f.position.y = 0.515 + y + (1 - ease) * 1.1; f.visible = on > 0.02; const list = sim.pins.filter((p) => p.standing && p.body); cups.forEach((c, i) => { const p = list[i]; c.visible = !!p && on > 0.02 && (sim.held ?? true); if (c.visible) { const b = p.body.translation(); c.position.set(b.x, 0.39 + y + (1 - ease) * 1.1, b.z); } });
    for (const [p, k] of f.userData.pupils) p.position.x = k * 0.29 + 0.02 * Math.sin(t * 2.1);
  };
}

// --- figures for the cards and the frame screen, about 3.4 wide ---
export const FIGURES2 = {
  popcorn: () => { const heap = parts(); for (let i = 0; i < 130; i++) { const a = i * 2.4, q = Math.sqrt(i / 130); heap.add(G.ball(1), ['#fff3cf', '#ffe9a8', '#fffaf0'][i % 3], 0.75 + Math.cos(a) * q * 0.85, 0.08 + 0.42 * (1 - q * q) * (0.5 + 0.5 * Math.abs(Math.sin(i * 3.7))), 0.45 + Math.sin(a) * q * 0.6, 0, 0, 0, 0.085).add(G.ball(1), ['#ffe9a8', '#fffaf0', '#ffdf8e'][i % 3], 0.75 + Math.cos(a) * q * 0.85 + 0.06, 0.13 + 0.42 * (1 - q * q) * (0.5 + 0.5 * Math.abs(Math.sin(i * 3.7))), 0.45 + Math.sin(a) * q * 0.6 + 0.03, 0, 0, 0, 0.07); } return [fig(cart(parts(), 0, 0).geo(), M('gloss', { roughness: 0.4, clearcoat: 0.6 }), 2.5, -0.72, 0.33, -0.45, 0.25), fig(heap.geo(), M('matte', { roughness: 0.75 }), 1)]; },
  magnetrail: () => { const P = parts(); for (const z of [-0.14, 0.14]) P.add(G.cyl(16), '#dfe6ef', 0, 0.3, z, 0, 0, PI / 2, 0.05, 3.4, 0.05); for (let i = 0; i < 5; i++) P.box('#3a2f8f', 0.16, 0.26, 0.5, -1.4 + i * 0.7, 0.13, 0); const c = new THREE.Group(); c.add(fig(parts().box('#ffbe2e', 0.95, 0.14, 0.55, 0, 0.44, 0).add(G.cyl(24), '#3a2f8f', 0, 0.58, 0, 0, 0, 0, 0.16, 0.2, 0.16).geo(), M('gloss'), 1)); const h = fig(horseshoe(), M('gloss'), 4.4, 0, 1.35, 0); h.rotation.set(PI / 2, 0, PI - 0.4, 'ZYX'); c.add(h); return [fig(P.geo(), M('gloss'), 1), name(c, 'cart')]; },
  turntable: () => { const P = parts(); P.box('#4a3bd0', 3.3, 0.3, 2.5, 0, 0.15, 0).box('#6d5cf0', 3.1, 0.03, 2.3, 0, 0.31, 0); for (const x of [-1.5, 1.5]) for (const z of [-1.1, 1.1]) P.add(G.cyl(20), '#ffbe2e', x, 0.33, z, 0, 0, 0, 0.05, 0.04, 0.05); const d = platter(1.05, 0.08); d.position.set(-0.45, 0.37, 0); return [fig(P.geo(), M('gloss'), 1), name(d, 'record'), fig(toneArm(), M('gloss'), 2.0, 1.2, 0.32, 0.45, 0.35)]; },
  seesaw: () => { const t = new THREE.Group(); t.add(fig(deck(1.7, 3.3).geo(), M('wood', { roughness: 0.32, clearcoat: 0.6 }), 1)); t.children[0].scale.y = 4; t.position.y = 0.85; t.rotation.z = -0.24; return [fig(parts().add(G.slab([[-0.5, 0], [0.5, 0], [0.12, 0.74], [-0.12, 0.74]], 1.2, 0.03), '#4a3bd0').add(G.cyl(32), '#ffbe2e', 0, 0.74, 0, PI / 2, 0, 0, 0.14, 1.5, 0.14).geo(), M('gloss'), 1), name(t, 'top')]; },
  setter: () => { const f = face(); f.scale.setScalar(2.3); f.position.set(0, 1.85, -0.1); return [name(f, 'face')]; }, cup,
};

export class Gadgets {
  constructor(stage) { this.stage = stage; this.run = []; }
  dress(env, g) {
    this.run = []; this.corn = env.corn ? corn(g, env.corn) : null; this.seesaw = env.seesaw;
    if (this.corn) this.run.push(this.corn.tick); if (env.rail) this.run.push(rail(g, env.rail)); if (env.disc) this.run.push(disc(g, env.disc)); if (env.seesaw) this.run.push(seesaw(g, env.seesaw)); if (env.setter) this.run.push(setter(g, env.setter));
  }
  // The seesaw's boards carry the ball up and down with them.
  lift(p, t) { return this.seesaw && Math.abs(p.x) < LANE.halfWidth && p.y > 0 ? liftAt(this.seesaw, p.x, -p.z, t) : 0; }
  sync(sim, dt) { for (const f of this.run) f(sim.t, dt, sim); }
}
