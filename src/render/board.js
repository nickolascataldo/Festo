// The frame screen: four real lanes side by side, each boss waiting at the pins. The lamp slides to the lane you point at.
import * as THREE from 'three';
import { envScene, std } from './arenas.js';
import { glossy, makeBall } from './materials.js';
import { BALL } from '../data/balls.js';
import { mat, box as part, put, arrow, pin, grp, halo, bossSet, COL } from './models.js';

const GAP = 2.06, END = -5.6, FOOT = END + 2.4, X = (i) => (i - 1.5) * GAP, R = 0.17, SLOPE = 0.4;
const ease = (dt, k) => 1 - Math.exp(-dt * k), rnd = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; };
// maple planks, every one with its own shade and grain
const planks = () => canvasTex(512, 4096, (g, w, h) => {
  const bw = w / 26; for (let b = 0; b < 26; b++) { let y = -rnd(b, 1) * 700; while (y < h) { const l = 500 + rnd(b, y) * 900, t = 0.8 + 0.28 * rnd(b * 7, l); g.fillStyle = `rgb(${214 * t | 0},${160 * t | 0},${98 * t | 0})`; g.fillRect(b * bw, y, bw + 1, l); for (let k = 0; k < 46; k++) { g.fillStyle = `rgba(90,45,12,${0.03 + 0.09 * rnd(k, l)})`; g.fillRect(b * bw + rnd(k, b + y) * bw, y, 0.6 + rnd(k, 3) * 1.6, l); } g.fillStyle = 'rgba(50,22,6,.7)'; g.fillRect(b * bw, y, bw, 2); y += l; } g.fillStyle = 'rgba(50,22,6,.55)'; g.fillRect(b * bw, 0, 1.3, h); }
  g.fillStyle = '#4a1f0c'; for (let i = -3; i <= 3; i++) { const x = w / 2 + i * w / 7.4, y = h * 0.66 + Math.abs(i) * 60; g.beginPath(); g.moveTo(x, y - 70); g.lineTo(x + 12, y); g.lineTo(x - 12, y); g.fill(); }
});
// A boss's own colour, lifted so its sign glows instead of going muddy.
const glow = (hex) => { const c = new THREE.Color(hex), h = c.getHSL({}); return c.setHSL(h.h, Math.max(h.s, 0.62), Math.max(h.l, 0.44)); };
const paint = (L) => canvasTex(1000, 500, (g, w, h) => {
  const c = glow(L.color), a = c.clone().offsetHSL(0, 0, 0.03), b = c.clone().offsetHSL(0.03, 0, -0.17), k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, `#${a.getHexString()}`); k.addColorStop(1, `#${b.getHexString()}`); g.fillStyle = k; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.lineJoin = 'round'; g.strokeStyle = '#160a3d';
  g.font = '700 84px "Barlow Condensed"'; g.lineWidth = 12; g.strokeText(L.small, w / 2, 92); g.fillStyle = '#fff'; g.fillText(L.small, w / 2, 92); let z = 164; do { g.font = `${z}px Shrikhand`; z -= 4; } while (g.measureText(L.name).width > w - 80); g.lineWidth = 24; g.strokeText(L.name, w / 2, 252); g.fillStyle = '#fffaf0'; g.fillText(L.name, w / 2, 252);
  g.font = '134px "Bowlby One"'; g.lineWidth = 22; g.strokeText(L.score, w / 2, 442); g.fillStyle = '#ffd34d'; g.fillText(L.score, w / 2, 442);
});
// The Long Haul's lane is far too long for the pit, so here it is folded short.
const short = () => grp(part(1.7, 0.1, 2.6, mat('#e8b878', { roughness: 0.12 }), 0, 0.05, -0.2), ...[-1, 1].map((s) => part(0.2, 0.26, 2.6, mat(COL.hot), s * 0.98, 0.12, -0.2)), ...[0, 1, 2].map((i) => put(arrow(COL.hot, 0.7), 0, 0.12, 0.75 - i * 0.62, -Math.PI / 2, 0, 0, 0.7)), pin('plain', 1.5, 0, -1.1), pin('plain', 1.3, -0.62, -1.25), pin('plain', 1.3, 0.62, -1.25));
const SIZE = [0.88, 0.95, 1, 1];
// What each boss does while the lamp is on it. Everyone else sways a little.
const part2 = (g, n) => g.getObjectByName(n);
const ALIVE = {
  pinball: (g, t, dt, k) => { for (let i = 0; i < 3; i++) { const h = Math.max(0, Math.sin(t * 3.4 - i * 2.1)) ** 8 * k; part2(g, `cap${i}`).position.y = 1.0 - 0.16 * h; } const a = t * 3.4 / 2; part2(g, 'steel').position.set(1.12 - 0.5 * k * (0.5 + 0.5 * Math.sin(a)), 0.42, 0.65 + 0.12 * k * Math.sin(a * 2)); },
  curler: (g, t, dt, k) => { part2(g, 'stone').rotation.y += dt * (0.12 + 0.9 * k); },
  windmill: (g, t, dt, k) => { part2(g, 'sails').rotation.z += dt * (0.3 + 1.1 * k); },
  train: (g, t, dt, k) => { for (const [n, p] of [['engine', 0], ['wagon', 1.3]]) part2(g, n).position.y = 0.04 + 0.02 * k * Math.sin(t * 19 + p); },
  trapdoor: (g, t, dt, k) => { part2(g, 'lid').position.x = 0.72 - 0.35 * k * (0.5 + 0.5 * Math.sin(t * 1.7)); },
  hand: (g, t, dt) => { part2(g, 'hand').userData.tick(t, dt); },
  kraken: (g, t) => { part2(g, 'head').position.y = 0.05 * Math.sin(t * 1.4); part2(g, 'arm0').userData.tick(t); part2(g, 'arm1').userData.tick(t); },
  magnetrail: (g, t, dt, k) => { part2(g, 'cart').position.x = 0.7 * Math.sin(t * 0.9) * (0.4 + 0.6 * k); },
  turntable: (g, t, dt, k) => { part2(g, 'record').rotation.y += dt * (0.4 + 1.8 * k); },
  seesaw: (g, t) => { const a = 0.24 * Math.sin(t * 1.3), r = part2(g, 'rider'); part2(g, 'top').rotation.z = -a; r.position.set(0.85 * Math.sin(t * 1.3 - 0.6), 1.35 - 0.85 * Math.sin(t * 1.3 - 0.6) * Math.tan(a), 0.1); },
  setter: (g, t, dt, k) => { part2(g, 'face').position.y = 1.85 + 0.05 * Math.sin(t * 2.4) * k; },
  castle: (g, t) => { for (const i of [0, 1]) part2(g, `flag${i}`).rotation.y = 0.35 * Math.sin(t * 3.1 + i); },
  wrecker: (g, t, dt, k) => { part2(g, 'arm').rotation.z = -0.42 * Math.cos(t * 1.9) * (0.35 + 0.65 * k); },
  rival: (g, t, dt, k) => { part2(g, 'red').userData.ball.rotation.x -= dt * (0.6 + 4 * k); part2(g, 'own').userData.ball.rotation.x -= dt * (0.5 + 3 * k); },
  crosswind: (g, t, dt, k) => { const f = g.children[0].children; for (let i = 1; i < 5; i++) f[i].rotation.z += dt * (1.2 + 7 * k); },
  carousel: (g, t, dt, k) => { g.rotation.y += dt * (0.15 + 0.7 * k); },
  drifting: (g, t, dt, k) => { g.rotation.y += dt * (0.1 + 0.35 * k); },
  phantom: (g, t, dt, k) => { g.children.slice(1, 4).forEach((p, i) => { p.position.y = (0.05 + 0.05 * Math.sin(t * 1.7 + i * 2)) * k; }); },
};

export class BoardRoom {
  constructor(stage) {
    const s = this.scene = new THREE.Scene(); this.stage = stage; this.behind = true; this.camera = new THREE.PerspectiveCamera(Math.atan(SLOPE) * 360 / Math.PI, 1, 0.1, 60); this.exposure = 1.12; this.t = 0; this.lx = X(0); this.v = 0; this.px = 0; this.pick = this.now = 0; this.lanes = [];
    s.background = new THREE.Color('#0a0520'); s.fog = new THREE.Fog('#140a3a', 12, 38); s.environment = stage.pmrem.fromScene(envScene([['#cfd6ff', 1.6, 5], ['#7a4dff', 1.0, 4], ['#ff9a5a', 0.8, 3]]), 0.04).texture; s.environmentIntensity = 0.5; s.add(new THREE.HemisphereLight('#8f7cff', '#2a1030', 0.55));
    const add = (geo, m, x, y, z, shade = true) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = shade; s.add(q); return q; }, box = (w, h, d, ...a) => add(new THREE.BoxGeometry(w, h, d), ...a);
    const wood = planks(), wide = wood.clone(); wide.wrapS = wide.wrapT = THREE.RepeatWrapping; wide.repeat.set(14, 0.6);
    const floor = (w, d, m, x, y, z) => { const f = add(new THREE.PlaneGeometry(w, d), m, x, y, z); f.rotation.x = -Math.PI / 2; f.castShadow = false; f.userData.floor = true; }, laneM = glossy({ map: wood }, { gloss: 0.85, blur: 1.6 });
    for (let i = 0; i < 4; i++) floor(1.06, 15, laneM, X(i), 0, END + 6.4); floor(30, 6, glossy({ map: wide, color: '#8a5230' }, { gloss: 0.5, blur: 2 }), 0, 0.002, 9.4);
    const dark = std({ color: '#2c1d58', roughness: 0.4, metalness: 0.2 }), brass = std({ color: '#c9a050', metalness: 1, roughness: 0.25 }), slat = std({ color: '#5b3420', roughness: 0.5 }), M = new THREE.Matrix4(), many = (geo, m, list) => { const q = new THREE.InstancedMesh(geo, m, list.length); list.forEach((p, i) => q.setMatrixAt(i, M.makeTranslation(...p))); q.receiveShadow = true; q.frustumCulled = false; s.add(q); };
    // walnut slats, a brass rail with warm bulbs, a beamed ceiling
    box(30, 9, 0.2, std({ color: '#3a1f18', roughness: 0.9 }), 0, 7.15, END - 0.75); many(new THREE.BoxGeometry(0.11, 7, 0.1), slat, Array.from({ length: 150 }, (_, i) => [(i - 74.5) * 0.2, 6.15, END - 0.55])); many(new THREE.BoxGeometry(0.22, 0.3, 16), std({ color: '#2a1a16', roughness: 0.7 }), Array.from({ length: 17 }, (_, i) => [(i - 8) * 1.6, 7.2, END + 7]));
    box(30, 0.07, 0.07, brass, 0, 3.12, END + 0.3); many(new THREE.SphereGeometry(0.032, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc46a').multiplyScalar(2.4) }), Array.from({ length: 130 }, (_, i) => [(i - 64.5) * 0.202, 3.06, END + 0.36]));
    for (const k of [-1, 1]) { box(10.6, 2.66, 0.4, dark, k * 9.5, 1.33, END + 0.1); box(10.6, 0.05, 0.46, brass, k * 9.5, 2.68, END + 0.1); for (let i = 0; i < 6; i++) box(1.5, 2.1, 0.05, std({ color: '#3a2674', roughness: 0.55 }), k * (5.15 + i * 1.72), 1.35, END + 0.32); floor(11, 15, std({ color: '#2a1550', roughness: 0.95 }), k * 9.6, -0.02, END + 6.4); }
    const gutter = std({ color: '#15102a', roughness: 0.3, side: THREE.DoubleSide }), pipe = new THREE.CylinderGeometry(0.15, 0.15, 15, 24, 1, true, Math.PI / 2, Math.PI);
    for (let i = 0; i < 4; i++) {
      const x = X(i), L = { i, x, k: 0, on: 0, strip: new THREE.MeshBasicMaterial(), back: std({ roughness: 0.8 }), face: new THREE.MeshBasicMaterial(), tint: new THREE.Color(), set: null }; this.lanes.push(L);
      for (const k of [-1, 1]) { add(pipe, gutter, x + k * 0.68, 0, END + 6.4).rotation.x = Math.PI / 2; box(0.26, 0.16, 15, dark, x + k * 0.96, 0.04, END + 6.4); box(0.03, 0.02, 14.4, L.strip, x + k * 0.9, 0.13, END + 6.4, false); box(0.1, 1.75, 2.4, dark, x + k * 0.95, 0.87, END - 1); }
      box(1.9, 1.9, 0.1, L.back, x, 0.9, END - 1.9); box(1.96, 1.03, 0.5, dark, x, 2.24, END + 0.1); for (const y of [1.72, 2.78]) box(2, 0.05, 0.56, brass, x, y, END + 0.1); add(new THREE.PlaneGeometry(1.86, 0.93), L.face, x, 2.25, END + 0.36, false);
      L.pit = new THREE.PointLight('#fff', 0, 3.2, 1.6); L.pit.position.set(x, 1.5, END - 1.2); L.fill = new THREE.PointLight('#fff', 0, 4.5, 1.6); L.fill.position.set(x, 1.6, END + 1.5); s.add(L.pit, L.fill); L.wash = halo('#fff', 1.15, x, 3.75, END - 0.42, 1); L.wash.scale.set(1, 1.5, 1); s.add(L.wash);
    }
    // the lamp on its rail: one light on the boss, one down the lane, and the beam you can see in the air
    const spot = (c, k, d, a, soft) => { const l = new THREE.SpotLight(c, k, d, a, soft, 1.6); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0008; l.shadow.normalBias = 0.03; l.shadow.radius = 5; s.add(l, l.target); return l; };
    this.lamp = spot('#fff1d6', 105, 14, 0.36, 0.75); this.near = spot('#ffe6bd', 100, 16, 0.44, 1);
    for (const k of [-1, 1]) { const l = new THREE.PointLight('#7a4dff', 14, 10, 1.6); l.position.set(k * 4.6, 3.4, END + 3.4); s.add(l); }
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.95, 1, 64, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'varying vec3 n,v; varying float h; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=normalize(-p.xyz); h=uv.y; gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec3 n,v; varying float h; void main(){ float e=pow(abs(dot(normalize(n),normalize(v))),2.4); gl_FragColor=vec4(vec3(1.,.90,.70)*e*(.10+.9*h*h)*.12,1.); }' })); this.beam.userData.floor = true; s.add(this.beam);
    this.ball = new THREE.Group(); s.add(this.ball);
  }

  // lanes: [{ name, small, score, color, boss, size, done, passed, rack }], now: the frame to play, ball: its first ball, fresh: the lane before it was just won.
  set(lanes, now, ball, fresh, glide) {
    lanes.forEach((d, i) => {
      const L = this.lanes[i], who = JSON.stringify([d.boss, d.size, d.rack, d.passed]), sign = JSON.stringify([d.name, d.small, d.score, d.color]); L.d = d; L.live = !d.done || (fresh && i === now - 1);
      if (sign !== L.sign) { L.sign = sign; L.face.map?.dispose(); L.face.map = paint(d); L.face.needsUpdate = true; L.tint.copy(glow(d.color)); L.back.color.copy(L.tint).multiplyScalar(0.8); L.pit.color.copy(L.tint); L.fill.color.copy(L.tint).lerp(new THREE.Color('#ffdcb4'), 0.6); L.wash.material.uniforms.c.value.copy(L.tint); }
      if (who !== L.who || L.down) { L.who = who; L.down = false; this.stand(L, d); }
      if (d.done && !d.passed && !L.live) this.topple(L, 0, true); if (!glide) L.on = L.live ? 1 : 0;
    });
    this.now = now; this.pick = fresh ? now - 1 : now; if (!glide) { this.lx = X(this.pick); this.v = 0; this.lanes.forEach((L, i) => { L.k = i === this.pick ? 1 : 0; }); } this.seat(ball); if (fresh) this.ball.visible = false; this.px = X(this.pick); this.shown = false;
  }
  // Scale a boss to its pit and stand it in the middle.
  stand(L, d) {
    if (L.set) { this.scene.remove(L.set); L.set.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); }
    const g = d.boss ? (d.boss === 'longhaul' ? short() : bossSet(d.boss)) : grp([[1], [2, 3], [4, 5, 6], [7, 8, 9, 10], [11, 12, 13, 14, 15]].flatMap((r, y) => r.flatMap((n, i) => (d.rack[n] ? [pin(d.rack[n], 1, (i - (r.length - 1) / 2) * 0.6, 0.8 - y * 0.48)] : [])))); 
    g.updateMatrixWorld(true); const b = new THREE.Box3(), q = new THREE.Box3(); for (const o of g.children) if (!this.air(o)) b.union(q.setFromObject(o)); const w = b.max.x - b.min.x, h = b.max.y, k = Math.min(1.78 / w, 1.55 / h, 0.68) * (d.boss ? SIZE[d.size] ?? 1 : 0.9);
    g.children.forEach((o) => { o.position.x -= (b.min.x + b.max.x) / 2; }); g.scale.setScalar(k); g.position.set(L.x, 0, Math.max(END - 1.75 - b.min.z * k, END + 0.12 - Math.max(b.max.z, 0.6) * k)); g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = !o.material.transparent && o.material.blending !== THREE.AdditiveBlending; }); L.set = g; this.scene.add(g);
  }
  air(o) { return o.isMesh && o.material.blending === THREE.AdditiveBlending; }
  // Knock a boss to pieces. Every part flies off on its own arc and comes to rest in the pit.
  topple(L, hit = 0, still = false) {
    if (!L.set || L.down) return; L.down = true; const g = L.set, s = g.scale.x, box = new THREE.Box3(), z = new THREE.Vector3(); g.rotation.y = 0; g.updateMatrixWorld(true);
    L.bits = g.children.map((o, i) => { if (this.air(o)) { o.visible = false; return null; } box.setFromObject(o).getSize(z); const a = (k) => rnd(i + L.i * 31, k) - 0.5; return { o, r: Math.max(0.03, Math.min(z.x, z.y, z.z) / 2 / s), half: Math.min(0.75, z.length() / 2), v: new THREE.Vector3(a(1) * 5 + Math.sign(o.position.x) * 1.2, 2.2 + rnd(i, 2) * 4.4, -1.5 - rnd(i, 3) * 3.2), w: new THREE.Vector3(a(4) * 13 - 5, a(5) * 7, a(6) * 13), end: (a(7) > 0 ? 1 : -1) * Math.PI / 2 }; }).filter(Boolean);
    if (still) for (let i = 0; i < 150; i++) this.fall(L, 1 / 60);
  }
  fall(L, dt) {
    const s = L.set.scale.x; for (const b of L.bits) {
      const p = b.o.position; b.v.y -= 15 * dt; p.addScaledVector(b.v, dt); const e = (0.86 - Math.min(0.6, b.half * 0.6)) / s; if (Math.abs(p.x) > e) { p.x = Math.sign(p.x) * e; b.v.x *= -0.4; } const back = (END - 1.75 - L.set.position.z) / s + b.half / s * 0.6, front = (END - 0.1 - L.set.position.z) / s; if (p.z < back) { p.z = back; b.v.z = Math.abs(b.v.z) * 0.35; } if (p.z > Math.max(front, back + 0.1)) { p.z = Math.max(front, back + 0.1); b.v.z = -Math.abs(b.v.z) * 0.3; }
      if (p.y < b.r) { p.y = b.r; if (b.v.y < -1.2) b.v.y *= -0.32; else b.v.y = 0; b.v.x *= 0.72; b.v.z *= 0.72; b.w.multiplyScalar(0.6); b.o.rotation.z += (b.end - b.o.rotation.z) * ease(dt, 9); b.o.rotation.x *= 1 - ease(dt, 9); } b.o.rotation.x += b.w.x * dt; b.o.rotation.y += b.w.y * dt; b.o.rotation.z += b.w.z * dt;
    }
  }
  seat(id, enter) { if (id && id !== this.ballId) { this.ballId = id; this.ball.clear(); const b = this.mesh = makeBall(BALL[id]); b.scale.setScalar(R); b.userData.ball.rotation.set(0.7, 0.3, 0.1); b.traverse((o) => { o.castShadow = true; }); this.ball.add(b); } this.roll = null; this.ball.position.set(X(this.now), R, enter ? 4.5 : FOOT); this.ball.visible = true; }
  // The ball goes down lane i. Resolves when it reaches the boss; `through` knocks the boss over.
  send(i, through) { this.pick = i; this.ball.position.set(X(i), R, through ? 6 : FOOT); this.ball.visible = true; return new Promise((done) => { this.roll = { v: through ? 9 : 1.5, to: through ? END - 0.2 : END + 0.6, through, i, done }; }); }
  point(i) { this.pick = i; }

  // Fit four lanes into what the side panel leaves free, with the signs just under the cards. A narrow screen shows two and slides along.
  frame({ W, H, side, head, wide }) {
    const c = this.camera, a = (W - side) / H, half = wide ? 4.35 : 1.75, d = Math.max(8.2, half / (SLOPE * a)), goal = wide ? 0 : THREE.MathUtils.clamp(X(this.pick), -GAP, GAP); this.px += (goal - this.px) * (this.shown ? ease(this.dt ?? 0, 5) : 1); this.W = W; this.H = H;
    c.aspect = W / H; c.position.set(this.px + (wide ? (this.lx - this.px) * 0.05 : 0), 0.95 + d * 0.125, END + 0.36 + d); c.rotation.set(0, 0, 0); c.lookAt(this.px, 1, END); c.clearViewOffset(); c.updateMatrixWorld(); const top = this.at(this.px, 2.83, END + 0.38).y, want = Math.max(head + 26, H * (wide ? 0.5 : 0.46) - this.at(this.px, 0, END + 0.38).y + top); c.setViewOffset(W, H, -side / 2, Math.round(top - want), W, H);
  }
  at(x, y, z) { const p = (this.p ??= new THREE.Vector3()).set(x, y, z).project(this.camera); return { x: (p.x * 0.5 + 0.5) * this.W, y: (0.5 - p.y * 0.5) * this.H }; }
  // Where lane i stands on screen: its sign's box and the middle of the lane in front of it.
  spot(i) { const a = this.at(X(i) - 0.98, 2.8, END + 0.38), b = this.at(X(i) + 0.98, 0, END + 0.38), f = this.at(X(i), 0, FOOT + 0.9); return { l: a.x, r: b.x, t: a.y, b: b.y, foot: f.x, floor: f.y }; }

  update(dt, stage) {
    this.t += dt; this.dt = dt; const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n, goal = X(this.pick); for (let i = 0; i < n; i++) { this.v += ((goal - this.lx) * 60 - this.v * 15.5) * h; this.lx += this.v * h; }
    const x = this.lx, l = this.lamp, q = this.near; l.position.set(x, 4.3, END + 3.4); l.target.position.set(x, 0.5, END - 0.4); q.position.set(x, 4.5, END + 4.6); q.target.position.set(x, 0, FOOT + 0.1);
    const top = (this.a ??= new THREE.Vector3()).set(x, 4.3, END + 3.4), foot = (this.b ??= new THREE.Vector3()).set(x, 0, END - 0.3); this.beam.position.copy(top).lerp(foot, 0.5); this.beam.scale.y = top.distanceTo(foot); this.beam.quaternion.setFromUnitVectors((this.up ??= new THREE.Vector3(0, 1, 0)), top.sub(foot).normalize());
    for (const L of this.lanes) {
      const near = Math.max(0, 1 - Math.abs(x - L.x) / (GAP * 0.8)), want = L.live ? 1 : 0; L.k += (near - L.k) * ease(dt, 12); L.on += (want - L.on) * ease(dt, 4); const k = L.k, on = L.on; L.face.color.setScalar(0.26 + 0.42 * on + 0.3 * k); L.strip.color.copy(L.tint).multiplyScalar(0.1 + 0.3 * on + 1.6 * k); L.pit.intensity = 0.5 + 3.6 * on + 2.4 * k; L.fill.intensity = 0.8 + 2.2 * on + 0.6 * k; L.wash.material.uniforms.c.value.copy(L.tint).multiplyScalar(0.10 + 0.25 * on + 0.3 * k);
      if (L.down) { if (dt) this.fall(L, Math.min(dt, 0.033)); } else if (L.set && L.d) { const f = L.d.boss && ALIVE[L.d.boss]; if (f) f(L.set, this.t, dt, k); else if (L.d.boss) L.set.rotation.y = 0.16 * k * Math.sin(this.t * 1.1); }
    }
    const b = this.ball.position, r = this.roll; if (r) { if (!r.through) r.v += 22 * dt; b.z -= r.v * dt; b.x = X(r.i); this.mesh.userData.ball.rotation.x -= r.v * dt / R; if (b.z < r.to) { this.roll = null; if (r.through) { this.ball.visible = false; this.topple(this.lanes[r.i]); this.lanes[r.i].live = false; } r.done(); } } else if (this.ball.visible) { const z = (FOOT - b.z) * ease(dt, 5); b.z += z; this.mesh.userData.ball.rotation.x += z / R; b.x += (X(this.now) - b.x) * ease(dt, 8); }
    stage.mirror(this.scene, this.camera);
  }
}
