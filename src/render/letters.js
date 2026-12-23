// Real 3D letters. Each glyph is drawn once, its outline is traced, and the outline is extruded with a bevel.
import * as THREE from 'three';
import { ballMaterial } from './materials.js';

const PX = 150, SIZE = 0.36 / 110;      // capitals come out about 0.36 m tall
const glyphs = {};
function outlines(ch, font) {
  const c = document.createElement('canvas'); let g = c.getContext('2d', { willReadFrequently: true }); g.font = `${PX}px "${font}"`; const adv = g.measureText(ch).width, W = c.width = Math.ceil(adv + 80), H = c.height = 230; g = c.getContext('2d', { willReadFrequently: true });
  g.font = `${PX}px "${font}"`; g.fillText(ch, 40, 165); const d = g.getImageData(0, 0, W, H).data, a = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : d[(y * W + x) * 4 + 3] / 255), next = new Map(), at = new Map();
  // marching squares, always walking with the ink on the left
  const point = (x, y, e) => { const [ax, ay, bx, by] = [[x, y, x, y + 1], [x, y, x + 1, y], [x + 1, y, x + 1, y + 1], [x, y + 1, x + 1, y + 1]][e], k = `${ax},${ay},${e % 2}`; if (!at.has(k)) { const p = a(ax, ay), q = a(bx, by), t = (0.5 - p) / (q - p); at.set(k, [ax + (bx - ax) * t, ay + (by - ay) * t]); } return k; };
  for (let y = -1; y < H; y++) for (let x = -1; x < W; x++) { const on = [a(x, y) > 0.5, a(x + 1, y) > 0.5, a(x + 1, y + 1) > 0.5, a(x, y + 1) > 0.5]; if (on.every((v) => v === on[0])) continue; for (let k = 0; k < 4; k++) if (on[k] && !on[(k + 3) % 4]) { let j = k; while (on[(j + 1) % 4]) j++; next.set(point(x, y, k), point(x, y, (j + 1) % 4)); } }
  const loops = []; while (next.size) { let k = next.keys().next().value; const l = []; while (next.has(k)) { l.push(at.get(k)); const n = next.get(k); next.delete(k); k = n; } if (l.length > 12) loops.push(l); }
  return { adv, loops: loops.map((l) => thin(l, 0.28).map(([x, y]) => new THREE.Vector2((x - 40 - adv / 2) * SIZE, (165 - y) * SIZE))) };
}
// Drop points that sit on a straight run.
function thin(l, eps) {
  const keep = new Uint8Array(l.length), cut = (i, j) => { let m = 0, at = -1; const [ax, ay] = l[i], [bx, by] = l[j % l.length], dx = bx - ax, dy = by - ay, n = Math.hypot(dx, dy) || 1; for (let k = i + 1; k < j; k++) { const e = Math.abs((l[k][0] - ax) * dy - (l[k][1] - ay) * dx) / n; if (e > m) { m = e; at = k; } } if (m > eps) { keep[at] = 1; cut(i, at); cut(at, j); } };
  const h = l.length >> 1; keep[0] = keep[h] = 1; cut(0, h); cut(h, l.length); return l.filter((_, i) => keep[i]);
}
function glyph(ch, font) {
  return glyphs[font + ch] ??= (() => {
    const { adv, loops } = outlines(ch, font), area = (l) => THREE.ShapeUtils.area(l), big = loops.reduce((m, l) => (Math.abs(area(l)) > Math.abs(area(m)) ? l : m)), s = Math.sign(area(big));
    const outer = loops.filter((l) => Math.sign(area(l)) === s).map((l) => new THREE.Shape(l)); for (const l of loops) if (Math.sign(area(l)) !== s) { const host = outer.find((o) => inside(l[0], o.getPoints())); host?.holes.push(new THREE.Path(l)); }
    const face = new THREE.ExtrudeGeometry(outer, { depth: 0.075, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.008, bevelOffset: -0.004, bevelSegments: 3, curveSegments: 1 }), back = new THREE.ExtrudeGeometry(outer.map((o) => new THREE.Shape(o.getPoints())), { depth: 0.05, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.022, bevelSegments: 2, curveSegments: 1 });
    for (const g of [face, back]) g.translate(0, -0.18, 0); return { adv: adv * SIZE, face, back };
  })();
}
const inside = (p, l) => { let r = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i].y > p.y) !== (l[j].y > p.y) && p.x < (l[j].x - l[i].x) * (p.y - l[i].y) / (l[j].y - l[i].y) + l[i].x) r = !r; return r; };

const faces = {}, ink = new THREE.MeshPhysicalMaterial({ color: '#150a38', roughness: 0.35, clearcoat: 0.7 });
// The letters are cut from the same stuff as the ball that earned them.
export function letterMaterial(def) { return faces[def.id] ??= (() => { const m = ballMaterial(def, true); m.side = THREE.FrontSide; m.roughness = Math.max(0.34, m.roughness); m.clearcoat = 0.35; m.clearcoatRoughness = 0.25; return m; })(); }

export class Word {
  constructor(text, def, { font = 'Shrikhand', gap = 0.012 } = {}) {
    this.g = new THREE.Group(); this.L = []; const mat = letterMaterial(def); let x = 0;
    for (const ch of text) { const q = glyph(ch, font), l = new THREE.Group(), f = new THREE.Mesh(q.face, mat), b = new THREE.Mesh(q.back, ink); b.position.z = -0.055; f.castShadow = b.castShadow = true; l.add(f, b); l.userData.x = x + q.adv / 2; x += q.adv + gap; this.g.add(l); this.L.push(l); }
    this.w = x; for (const l of this.L) { l.userData.x -= x / 2; l.position.x = l.userData.x; }
  }
}
