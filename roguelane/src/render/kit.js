// Building blocks the outdoor alleys share: skies, ground, weather, water, and things made of coloured parts merged into one mesh.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { time } from './materials.js';
import { NOISE } from './glsl.js';
import { relief, round, grain } from './grain.js';

export const { sin, cos, PI, abs, max, min, hypot } = Math;
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), K = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color();
let S = 1; export const seed = (n) => { S = n; }; export const rnd = () => ((S = (S * 16807) % 2147483647) / 2147483647); export const rr = (a, b) => a + (b - a) * rnd(); export const pick = (l) => l[Math.floor(rnd() * l.length)];
export const v3 = (c, k = 1) => { C.set(c).multiplyScalar(k); return `vec3(${C.r.toFixed(4)},${C.g.toFixed(4)},${C.b.toFixed(4)})`; };
const smooth = (x, a, b) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export { smooth };

// --- shapes -------------------------------------------------------------------------------------------------------------
const cache = new Map(), once = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
export const G = {
  box: () => once('b', () => new THREE.BoxGeometry(1, 1, 1)), ball: (d = 3) => once(`s${d}`, () => round(d)), cyl: (n = 20, a = 1, b = 1) => once(`c${n},${a},${b}`, () => new THREE.CylinderGeometry(a, b, 1, n)),
  cone: (n = 20) => once(`k${n}`, () => new THREE.ConeGeometry(1, 1, n)), torus: (r = 0.25, n = 40, a = PI * 2) => once(`t${r},${n},${a}`, () => new THREE.TorusGeometry(1, r, 12, n, a)), cap: (l = 1) => once(`p${l}`, () => new THREE.CapsuleGeometry(1, l, 8, 18)),
  lathe: (pts, n = 32) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n), tube: (pts, r = 0.05, n = 24, m = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, m),
  slab: (pts, d = 0.1, bevel = 0) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 }); g.translate(0, 0, -d / 2); return g; },
};
// A thing made of parts. Colour is a hex, or a function of the finished position for shading that belongs to the paint.
export class Parts {
  constructor() { this.l = []; }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); if (!g.attributes.normal) g.computeVertexNormals();
    g.applyMatrix4(M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), K.set(sx, sy, sz))); const p = g.attributes.position, c = new Float32Array(p.count * 3); const fn = typeof color === 'function'; if (!fn) C.set(color);
    for (let i = 0; i < p.count; i++) { if (fn) C.set(color(p.getX(i), p.getY(i), p.getZ(i), i)); c[i * 3] = C.r; c[i * 3 + 1] = C.g; c[i * 3 + 2] = C.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.morphAttributes = {}; this.l.push(g); return this;
  }
  box(c, w, h, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { return this.add(G.box(), c, x, y, z, rx, ry, rz, w, h, d); }
  geo() { const g = mergeGeometries(this.l); this.l = []; return g; }
}
export const parts = () => new Parts();
export const wrap = (geo, color) => new Parts().add(geo, color).geo();

// --- surfaces -----------------------------------------------------------------------------------------------------------
// Vertex-coloured paint with real grain in it. kind picks how rough and how the light catches it.
const KIND = {
  matte: [{ roughness: 0.82 }, 'c*=.80+.30*B.g+.12*C.g; gH=B.g*.5+C.g*.5;', 0.03, 1.2], gloss: [{ roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.08 }, 'c*=.93+.10*B.g; gH=B.g*.3;', 0.004, 1],
  bark: [{ roughness: 0.95 }, 'float q=texture2D(tN,vec2((vW.x+vW.z)*1.7,vW.y*.22)).g; float r=texture2D(tN,vec2((vW.x-vW.z)*3.1,vW.y*.5)).g; c*=.35+1.0*q+.35*r; gH=q*.8+r*.5;', 0.09, 1], leaf: [{ roughness: 0.7, side: THREE.DoubleSide }, 'c*=.78+.44*B.g; gH=0.;', 0, 2],
  stone: [{ roughness: 0.85 }, 'float k=smoothstep(.0,.07,A.r+(C.g-.5)*.10); c*=(.55+.62*B.g+.28*C.g)*(.62+.38*k); gH=B.g*.6+C.g*.35+k*.3;', 0.07, 1.1], cloth: [{ roughness: 1, side: THREE.DoubleSide }, 'float w=sin(vW.x*240.)*sin(vW.y*240.+vW.z*240.); c*=.90+.18*B.g+.05*w*smoothstep(8.,2.,length(vViewPosition)); gH=B.g*.3;', 0.02, 1.6],
  wood: [{ roughness: 0.6 }, 'float q=texture2D(tN,vec2((vW.x+vW.z*.35)*.5+vW.y*2.3,vW.y*.4+vW.z*1.6)).g, r=texture2D(tN,vec2((vW.x+vW.z)*.42,vW.y*5.1)).g; c*=.52+.62*r+.36*q; gH=r*.8;', 0.035, 1], metal: [{ roughness: 0.3, metalness: 0.9 }, 'c*=.86+.24*B.g; gH=C.g*.2;', 0.006, 1],
  marble: [{ roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06 }, 'float v=abs(texture2D(tN,vec2(p.x*.23+p.z*.21,p.y*.16+B.g*.22)).g-.5), v2=abs(texture2D(tN,vec2(p.y*.31+p.x*.12,p.z*.27+A.g*.3)).g-.5); c*=.90+.14*A.g; c=mix(c*vec3(.55,.56,.62),c,smoothstep(.0,.055,v)*.72+.28); c=mix(c*vec3(.70,.68,.70),c,smoothstep(.0,.03,v2)); gH=0.;', 0, 1],
  snowy: [{ roughness: 0.9 }, 'float up=smoothstep(.25,.62,normalize(vG).y+(B.g-.5)*.9); c*=.72+.5*B.g; c=mix(c,vec3(.90,.95,1.05),up); gH=B.g*.4+up*.5;', 0.05, 1.3],
};
export function mat(kind = 'matte', o = {}, x = {}) { const [p, paint, bump, scale] = KIND[kind], q = { vertexColors: true, ...p, ...o }; const T = q.clearcoat ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial; return relief(new T(q), { uT: time, scale: x.scale ?? scale, bump: x.bump ?? bump, obj: x.obj ?? false, far: x.far ?? 24, key: `${kind}${x.key ?? ''}`, paint: paint + (x.paint ?? ''), lit: x.lit ?? '' }); }
export const shine = (color, k = 2) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) }); m.toneMapped = false; return m; };
export const mesh = (g, geo, m, x = 0, y = 0, z = 0, { ry = 0, s = 1, shadow = true, floor = false } = {}) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); o.castShadow = shadow; o.receiveShadow = true; if (floor) o.userData.floor = true; g.add(o); return o; };
// Many copies: each entry is { x, y, z, ry, rx, rz, s, sx, sy, sz, c }.
export function many(g, geo, m, list, { shadow = true, floor = false } = {}) {
  const o = new THREE.InstancedMesh(geo, m, list.length); list.forEach((e, i) => { const s = e.s ?? 1; o.setMatrixAt(i, M.compose(V.set(e.x ?? 0, e.y ?? 0, e.z ?? 0), Q.setFromEuler(E.set(e.rx ?? 0, e.ry ?? 0, e.rz ?? 0)), K.set((e.sx ?? 1) * s, (e.sy ?? 1) * s, (e.sz ?? e.sx ?? 1) * s))); if (e.c) o.setColorAt(i, C.set(e.c).multiplyScalar(e.k ?? 1)); });
  o.castShadow = shadow; o.receiveShadow = true; o.frustumCulled = false; if (floor) o.userData.floor = true; g.add(o); return o;
}

// Thousands of small things: full detail beside the approach, a light version (`build(1)`), left out of the lane reflection, further down.
export function field(g, build, m, list, o) { const near = (e) => Math.hypot(e.x, e.z - 2.5) < 5; many(g, build(0), m, list.filter(near), o); many(g, build(1), m, list.filter((e) => !near(e)), { ...o, floor: true }); }

// --- sky ----------------------------------------------------------------------------------------------------------------
// Colours from the horizon up, a sun or moon, and clouds that are lit from its side.
export function sky(dome, { low, mid, top, sun = [0.4, 0.5, -1], sunC = '#fff4d8', size = 0.03, halo = 0.5, cloud = 0, cloudC = '#ffffff', shadeC = '#9fb0d8', speed = 0.006, stars = 0, moon = false, extra = '' }) {
  const s = new THREE.Vector3(...sun).normalize(); return dome(`void main(){ vec3 d=normalize(vP), s=vec3(${s.x.toFixed(4)},${s.y.toFixed(4)},${s.z.toFixed(4)}); float h=max(0.,d.y), a=dot(d,s); vec3 c=mix(${v3(low)},${v3(mid)},smoothstep(0.,.22,h)); c=mix(c,${v3(top)},smoothstep(.16,.75,h));
  ${stars ? `vec3 q=d*140.; vec3 i=floor(q); float r=h31(i); float st=smoothstep(.988,1.,r)*smoothstep(.42,.05,length(fract(q)-.5)); c+=vec3(1.,.96,.9)*st*${stars.toFixed(2)}*smoothstep(.02,.25,h)*(.75+.25*sin(uT*(.6+r*2.)+r*90.));` : ''}
  c+=${v3(sunC)}*(pow(max(0.,a),14.)*${(halo * 0.5).toFixed(3)}+pow(max(0.,a),120.)*${halo.toFixed(3)}); float disc=smoothstep(${(1 - size * size * 0.62).toFixed(6)},${(1 - size * size * 0.42).toFixed(6)},a);
  ${moon ? `if(disc>0.){ vec3 m=(d-s*a)/${size.toFixed(3)}; float cr=fbm(m*1.9+4.), c2=fbm(m*5.+9.); c=mix(c,${v3(sunC, 1.5)}*(.62+.55*smoothstep(.30,.62,cr)+.18*c2),disc); }` : `c=mix(c,${v3(sunC, 3)},disc);`}
  ${extra}
  ${cloud ? `if(d.y>.012){ vec2 u=d.xz/(d.y+.16)*1.35; vec3 k=vec3(u,uT*${speed.toFixed(4)}); k.x+=uT*${(speed * 1.6).toFixed(4)}; float n=fbm(k*1.1+fbm(k*2.3)*.55), n2=fbm(k*1.1+vec3(s.x,s.z,0.)*.16+fbm(k*2.3+.12)*.55); float m=smoothstep(${(0.62 - cloud * 0.22).toFixed(3)},${(0.80 - cloud * 0.18).toFixed(3)},n)*smoothstep(.012,.12,d.y); float lit=clamp(.55+(n-n2)*4.5,0.,1.); vec3 cc=mix(${v3(shadeC)},${v3(cloudC, 1.12)},lit)+${v3(sunC)}*pow(max(0.,a),9.)*.35; c=mix(c,cc,m*.92); }` : ''}
  gl_FragColor=vec4(c,1.); }`);
}

// --- ground -------------------------------------------------------------------------------------------------------------
// Flat beside the lane, rising into hills further out. `at` gives the height so props can stand on it.
export function land(g, m, { y = -0.17, hill = 1.4, near = 4.5, far = 22, wave = 0.06, w = 90, d = 80, n = 130, z = -14, f = null } = {}) {
  const at = (x, q) => y + (f ? f(x, q) : 0) + hill * smooth(abs(x), near, far) * (0.8 + 0.55 * sin(x * 0.31 + q * 0.17) * cos(q * 0.23) + 0.25 * sin(x * 0.7 - q * 0.5)) + hill * 0.9 * smooth(-q, 24, 46) + wave * smooth(abs(x), 1.5, 3) * (sin(x * 1.7 + q * 0.6) * 0.6 + sin(q * 1.3 - x * 0.8) * 0.4);
  const geo = new THREE.PlaneGeometry(w, d, n, n); geo.rotateX(-PI / 2); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / (w / 2), x = Math.sign(u) * abs(u) ** 1.7 * w / 2, q = p.getZ(i) + z; p.setX(i, x); p.setY(i, at(x, q)); p.setZ(i, q); } geo.computeVertexNormals();
  const o = new THREE.Mesh(geo, m); o.receiveShadow = true; o.userData.floor = true; g.add(o); return at;
}
const soil = (color, o, x) => relief(new THREE.MeshStandardMaterial({ color, roughness: 0.95, ...o }), { uT: time, far: 34, ...x });
export const dirt = {
  snow: () => soil('#eef4ff', { roughness: 0.75 }, { scale: 0.9, bump: 0.09, key: 'snow', paint: 'c*=.80+.26*B.g+.06*C.g; c=mix(c,c*vec3(.72,.84,1.10),smoothstep(.55,.35,A.g)); gH=A.g*.8+B.g*.35+C.b*.05;', lit: 'float s=step(.985,texture2D(tN,vW.xz*2.7+cameraPosition.xz*.05).b)*step(.55,texture2D(tN,vW.xz*.9).g); e+=vec3(1.4,1.6,2.)*s*smoothstep(9.,2.,length(vViewPosition));' }),
  grass: (a = '#5fae3a', b = '#2f7a2a', c2 = '#b8c84a') => soil(a, {}, { scale: 1, bump: 0.10, key: `grass${a}${b}`, paint: `float n=texture2D(tN,vW.xz*.05).g; c=mix(${v3(b)},c,smoothstep(.3,.7,n*.6+B.g*.4)); c=mix(c,${v3(c2)},smoothstep(.60,.80,A.g)*.45); c*=.55+.55*C.g+.35*C.b; gH=C.g*.7+C.b*.5;` }),
  sand: (a = '#eec48a', b = '#c98a4e') => soil(a, { roughness: 1 }, { scale: 1, bump: 0.12, key: `sand${a}`, paint: `float w=texture2D(tN,vW.xz*.045).g, r=sin((vW.z*1.3+vW.x*.55+w*7.)*5.2+B.g*2.2)*.5+.5; r*=smoothstep(.35,.6,texture2D(tN,vW.xz*.03+.3).g)*.8+.2; c=mix(${v3(b)},c,.45+.4*r+.3*(w-.5)); c*=.86+.22*C.b; gH=r*.55+C.b*.10;` }),
  leaves: () => soil('#7c5a2c', {}, { scale: 1.6, bump: 0.10, key: 'leaves', paint: 'float n=texture2D(tN,vW.xz*.06).g; c=mix(vec3(.16,.19,.05),c,smoothstep(.35,.6,n)); vec3 l=mix(vec3(.75,.17,.03),vec3(.95,.52,.07),C.a); float fd=smoothstep(26.,7.,length(vViewPosition)); c=mix(c,l,mix(.42+.3*(n-.5),step(.42,B.a)*.8*smoothstep(.0,.10,C.r),.25+.75*fd)); c*=.6+.5*C.g; gH=C.r*.8+C.g*.4;' }),
  mud: (a = '#4a3b4d', b = '#2c3a2a') => soil(a, {}, { scale: 1.1, bump: 0.12, key: `mud${a}`, paint: `float n=texture2D(tN,vW.xz*.07).g; c=mix(${v3(b)},c,smoothstep(.35,.65,n)); c*=.5+.6*B.g+.35*C.g; gH=B.g*.6+C.g*.6;` }),
};

// --- plants -------------------------------------------------------------------------------------------------------------
// Leaves are single cards whose light comes from the crown they belong to, so a tree reads as soft foliage and not as a ball.
export function crown(P, n, x, y, z, r, cols, leaf = 0.16, flatY = 0.8) {
  const pos = [], nor = [], col = [], c = new THREE.Color(); for (let i = 0; i < n; i++) {
    const u = rr(-1, 1), a = rr(0, PI * 2), q = Math.sqrt(1 - u * u), d = [cos(a) * q, u, sin(a) * q], k = r * (0.72 + 0.34 * rnd()), px = x + d[0] * k, py = y + d[1] * k * flatY, pz = z + d[2] * k, t = rr(0, 6), w = leaf * rr(0.7, 1.3), A = [cos(t), rr(-0.4, 0.4), sin(t)], B = [-sin(t) * 0.7 + d[0] * 0.3, rr(0.2, 0.9), cos(t) * 0.7 + d[2] * 0.3]; c.set(pick(cols)); const sh = 0.58 + 0.42 * smooth(u, -0.9, 0.5) + rr(-0.06, 0.06);
    for (const [i1, j1] of [[-0.5, 0], [0, 0.36], [0, -0.36], [0.5, 0], [0, -0.36], [0, 0.36]]) { pos.push(px + (A[0] * i1 + B[0] * j1) * w * 2, py + (A[1] * i1 + B[1] * j1) * w * 2, pz + (A[2] * i1 + B[2] * j1) * w * 2); nor.push(d[0], d[1] * 0.8 + 0.35, d[2]); col.push(c.r * sh, c.g * sh, c.b * sh); }
  } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); P.l.push(g); return P;
}
export function tree(cols, { trunk = '#6b4a34', h = 3.4, r = 1.25, n = 1500, leaf = 0.15 } = {}) { const w = parts(), l = parts(), top = h * 0.62; w.add(G.tube([[0, -0.2, 0], [0.05, top * 0.4, 0.02], [-0.04, top, 0]], 0.13, 14, 9), trunk); const tips = []; for (let i = 0; i < 6; i++) { const a = i * 1.05 + rr(-0.3, 0.3), q = r * rr(0.55, 0.85), y = h * rr(0.68, 0.95); tips.push([cos(a) * q, y, sin(a) * q]); w.add(G.tube([[0, top * rr(0.6, 0.95), 0], [cos(a) * q * 0.5, y * 0.86, sin(a) * q * 0.5], tips[i]], 0.05, 10, 6), trunk); } tips.push([0, h * 1.02, 0], [0, h * 0.8, 0]); for (const [x, y, z] of tips) crown(l, Math.round(n / tips.length), x, y, z, r * 0.62, cols, leaf); return { wood: w.geo(), leaf: l.geo() }; }
export function pine(h = 3, { a = '#1f6b46', b = '#0d3f2c', tiers = 7 } = {}) {   // tiers of drooping boughs with ragged tips
  const P = parts(); P.add(G.cyl(9, 0.8, 1), '#5a3c28', 0, h * 0.06, 0, 0, 0, 0, h * 0.03, h * 0.2, h * 0.03); const hi = new THREE.Color(a), lo = new THREE.Color(b), c = new THREE.Color();
  for (let t = 0; t < tiers; t++) { const k = t / (tiers - 1), y0 = h * (0.12 + 0.72 * k), r = h * 0.3 * (1 - k * 0.86), th = h * 0.26 * (1 - k * 0.35), N = 34, pos = [], tw = rr(0, 6); const ring = (i) => { const a1 = i / N * PI * 2 + tw, z = i % 2 ? 1 : 0.70 + 0.08 * sin(i * 2.7 + t); return [cos(a1) * r * z, y0 - (i % 2 ? 0.075 * h * (1 - k * 0.6) : 0.02 * h) + 0.012 * h * sin(i * 5.1 + t), sin(a1) * r * z]; };
    for (let i = 0; i < N; i++) { const p = ring(i), q = ring((i + 1) % N), m = [(p[0] + q[0]) * 0.24, y0 + th * 0.42, (p[2] + q[2]) * 0.24]; pos.push(...p, 0, y0 + th, 0, ...q, ...p, ...q, 0, y0 + th * 0.12, 0); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); P.add(g, (x, y, z) => c.copy(lo).lerp(hi, min(1, hypot(x, z) / r * 0.9 + 0.05))); }
  return P.geo();
}
export function palm(h = 4) { const w = parts(), l = parts(), bend = h * 0.22, pts = []; for (let i = 0; i <= 6; i++) { const k = i / 6; pts.push([bend * k * k, h * k, 0]); } w.add(G.tube(pts, 0.11, 26, 10), (x, y) => (sin(y * 26) > 0.2 ? '#a88458' : '#82623e')); const top = pts.at(-1); for (let i = 0; i < 5; i++) w.add(G.ball(2), '#6b4323', top[0] + cos(i * 1.3) * 0.13, top[1] - 0.09, sin(i * 1.3) * 0.13, 0, 0, 0, 0.09);
  const pos = [], N = 13, c = []; for (let f = 0; f < 13; f++) { const a = f / 13 * PI * 2 + (f % 2) * 0.2, L = h * rr(0.42, 0.52), up = f % 2 ? 0.34 : 0.62, P = (k) => [top[0] + cos(a) * L * k, top[1] + L * (up * k - 1.05 * k * k * (0.7 + 0.3 * (1 - up))), sin(a) * L * k]; const sx = -sin(a), sz = cos(a); for (let i = 0; i < N * 2; i++) { const k = 0.08 + 0.9 * i / (N * 2), p = P(k), q = P(min(1, k + 0.055)), w2 = L * 0.24 * sin(PI * min(1, k * 0.86 + 0.12)); for (const s of [-1, 1]) { const tip = P(min(1, k + 0.13)); pos.push(...p, tip[0] + sx * s * w2, tip[1] - w2 * 0.45, tip[2] + sz * s * w2, ...q); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const nn = g.attributes.normal; for (let i = 0; i < nn.count; i++) if (nn.getY(i) < 0) nn.setXYZ(i, -nn.getX(i), -nn.getY(i), -nn.getZ(i)); l.add(g, (x, y, z, i) => (i % 3 === 1 ? '#8cc04a' : i % 9 < 3 ? '#3f8a35' : '#2f7431')); return { wood: w.geo(), leaf: l.geo() }; }
// Swaying blades. fn(i) returns [x, z] or null.
export function grass(g, n, spot, at, cols, { h = 0.16, w = 0.012, wind = 0.35 } = {}) {
  const pos = [], nor = []; for (let b = 0; b < 6; b++) { const a = b * 1.05, dx = cos(a) * 0.035, dz = sin(a) * 0.035, lx = cos(a * 2.3) * 0.4, lz = sin(a * 1.7) * 0.4, k = 0.7 + 0.3 * sin(b * 9.1); const p = [[dx - w, 0, dz], [dx + w, 0, dz], [dx + lx * h * 0.35 + w * 0.6, h * 0.6 * k, dz + lz * h * 0.35], [dx + lx * h * 0.35 - w * 0.6, h * 0.6 * k, dz + lz * h * 0.35], [dx + lx * h, h * k, dz + lz * h]]; for (const i of [0, 1, 2, 0, 2, 3, 3, 2, 4]) { pos.push(...p[i]); nor.push(0, 1, 0.25); } }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.75 });
  m.onBeforeCompile = (s) => { s.uniforms.uT = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; varying float vH;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvH=position.y/${h.toFixed(3)}; { vec3 o=instanceMatrix[3].xyz; float s=sin(uT*1.7+o.x*.9+o.z*.6)+.5*sin(uT*3.1+o.x*2.3); transformed.x+=s*vH*vH*${(h * wind).toFixed(4)}; }`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=.45+.75*vH;'); }; m.customProgramCacheKey = () => `grass${h}${wind}`;
  const list = []; for (let i = 0; i < n; i++) { const p = spot(i); if (p) list.push({ x: p[0], z: p[1], y: at(p[0], p[1]) - 0.01, ry: rr(0, 6), s: rr(0.7, 1.5), c: pick(cols) }); } return many(g, q, m, list, { shadow: false, floor: true });
}
// Boulders, and limbs: a tube whose thickness changes along the way, for necks, tails and branches.
export const rock = () => once('rock', () => { const g = G.ball(3).clone(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.16 * sin(x * 3.1 + y * 2.3) + 0.12 * sin(z * 4.7 - y * 3.9) + 0.07 * sin(x * 9 + z * 7); p.setXYZ(i, x * k, y * k * 0.8, z * k); } g.computeVertexNormals(); return wrap(g, '#ffffff'); });
export function limb(pts, radii, n = 40, m = 16) { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(c, n, 1, m), p = g.attributes.position, o = new THREE.Vector3(); for (let i = 0; i <= n; i++) { c.getPointAt(i / n, o); const f = i / n * (radii.length - 1), a = Math.floor(f), t = f - a, u = t * t * (3 - 2 * t), r = radii[a] + ((radii[a + 1] ?? radii[a]) - radii[a]) * u; for (let j = 0; j <= m; j++) { const k = i * (m + 1) + j; p.setXYZ(k, o.x + (p.getX(k) - o.x) * r, o.y + (p.getY(k) - o.y) * r, o.z + (p.getZ(k) - o.z) * r); } } g.computeVertexNormals(); return g; }
export const lanes = (z0, z1, step, f) => { for (let z = z0; z >= z1; z -= step) for (const s of [-1, 1]) f(s, z); };
// Both sides of the lane, never on it.
export const beside = (a, b, z0, z1) => () => [(rnd() < 0.5 ? -1 : 1) * rr(a, b), rr(z0, z1)];

// --- things on lines ----------------------------------------------------------------------------------------------------
const sag = (a, b, d, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - d * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k];
export function stringLights(g, runs, cols, { step = 0.32, drop = 0.35, r = 0.035, k = 2.4, wire = '#1c1a24' } = {}) {
  const L = [], W = parts(); for (const [a, b] of runs) { const n = max(2, Math.round(hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / step)); W.add(G.tube([0, 0.25, 0.5, 0.75, 1].map((q) => sag(a, b, drop, q)), 0.007, 16, 5), wire); for (let i = 1; i < n; i++) { const p = sag(a, b, drop, i / n); L.push({ x: p[0], y: p[1] - r * 1.4, z: p[2], s: r, sy: 1.35, c: cols[i % cols.length], k }); } }
  mesh(g, W.geo(), mat('matte'), 0, 0, 0, { shadow: false }); const m = new THREE.MeshBasicMaterial(); m.toneMapped = false; return many(g, G.ball(2), m, L, { shadow: false });
}
export function bunting(g, runs, cols, { step = 0.34, drop = 0.3, h = 0.3 } = {}) { const P = parts(), t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0, -1, 0, 0.5, 0, 0], 3)); t.computeVertexNormals(); for (const [a, b] of runs) { const n = max(2, Math.round(hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / step)), ry = -Math.atan2(b[2] - a[2], b[0] - a[0]); P.add(G.tube([0, 0.25, 0.5, 0.75, 1].map((q) => sag(a, b, drop, q)), 0.008, 16, 5), '#f4efe6'); for (let i = 0; i < n; i++) { const p = sag(a, b, drop, (i + 0.5) / n); P.add(t, cols[i % cols.length], p[0], p[1], p[2], 0.12 * sin(i * 2.1), ry, 0, h * 0.82, h, 1); } } return mesh(g, P.geo(), mat('cloth'), 0, 0, 0); }

// --- weather ------------------------------------------------------------------------------------------------------------
// Flakes, petals, leaves or sparks that fall for ever inside a box. One draw call, no work on the main thread.
export function drift(g, { n = 900, cols = ['#ffffff'], size = 0.03, box = [16, 7, 26], at = [0, 3.2, -9], fall = 0.55, sway = 0.5, wind = 0.1, shape = 'flake', k = 1, lane = true } = {}) {
  const q = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)), p = new Float32Array(n * 4), c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p.set([rnd(), rnd(), rnd(), rnd()], i * 4); C.set(pick(cols)).multiplyScalar(k); c.set([C.r, C.g, C.b], i * 3); } q.setAttribute('aP', new THREE.InstancedBufferAttribute(p, 4)); q.setAttribute('aC', new THREE.InstancedBufferAttribute(c, 3));
  const flat = shape !== 'flake', m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: time }, vertexShader: `attribute vec4 aP; attribute vec3 aC; uniform float uT; varying vec3 vC; varying vec2 vU; varying float vA; void main(){ vU=uv*2.-1.; float s=${size.toFixed(3)}*(.6+.8*aP.w), f=${fall.toFixed(3)}*(.7+.6*aP.w); vec3 B=vec3(${box.map((v) => v.toFixed(1)).join()}); vec3 o=vec3(aP.x*B.x+uT*${wind.toFixed(3)}+sin(uT*(.5+aP.y)+aP.z*40.)*${sway.toFixed(3)},aP.y*B.y-uT*f,aP.z*B.z+cos(uT*(.4+aP.x)+aP.w*30.)*${(sway * 0.6).toFixed(3)}); vec3 u=fract(o/B); vA=smoothstep(0.,.10,u.y)*smoothstep(1.,.92,u.y); vec3 w=(u-.5)*B+vec3(${at.map((v) => v.toFixed(2)).join()}); ${lane ? '' : 'w.x+=sign(w.x+.001)*1.1;'}
  ${flat ? 'float a=uT*(1.+aP.x*2.)+aP.y*50., b=uT*(.7+aP.z)+aP.w*50.; vec3 e=vec3(position.x*s,position.y*s,0.); e.yz=mat2(cos(a),-sin(a),sin(a),cos(a))*e.yz; e.xy=mat2(cos(b),-sin(b),sin(b),cos(b))*e.xy; vC=aC*(.72+.4*abs(cos(a))); gl_Position=projectionMatrix*viewMatrix*vec4(w+e,1.);' : 'vC=aC; vec4 v=viewMatrix*vec4(w,1.); v.xy+=position.xy*s; gl_Position=projectionMatrix*v;'} }`,
    fragmentShader: `varying vec3 vC; varying vec2 vU; varying float vA; void main(){ float d=${{ flake: 'smoothstep(1.,.15,length(vU))', petal: 'smoothstep(1.,.9,length(vU*vec2(1.5,1.))+.25*vU.y)', leaf: 'smoothstep(1.,.92,abs(vU.x)*(1.35+.5*vU.y)+abs(vU.y)*.9+.10*sin(vU.y*16.))', bit: 'step(max(abs(vU.x)*1.5,abs(vU.y)),1.)' }[shape]}; if(d<.02) discard; gl_FragColor=vec4(vC,d*vA); }` });
  const o = new THREE.Mesh(q, m); q.instanceCount = n; o.frustumCulled = false; o.renderOrder = 4; o.userData.floor = true; g.add(o); return o;
}
// Shells climb, burst into round flowers and rain down, each on its own slow clock.
export function fireworks(g, { shells = 9, n = 170, cols = [['#ff3b4e', '#ffd0c0'], ['#f4f6ff', '#9fc4ff'], ['#3f7bff', '#c0e0ff'], ['#ffc83a', '#ff7a2a']], z = -40, w = 34, y = [9, 17], r = 6 } = {}) {
  const N = shells * n, P = new Float32Array(N * 3).fill(0), d = new Float32Array(N * 4), c = new Float32Array(N * 3), e = new Float32Array(N * 3), o = new Float32Array(N * 4); let i = 0; for (let s = 0; s < shells; s++) { const [a, b] = cols[s % cols.length], x = (s / (shells - 1) - 0.5) * w + rr(-1.5, 1.5), h = rr(...y), T = rr(4.6, 6.4), ph = s * 0.618 % 1; for (let k = 0; k < n; k++, i++) { const u = 1 - 2 * (k + 0.5) / n, q = Math.sqrt(1 - u * u), t = k * 2.39996, ring = s % 3 === 1 ? 0.55 + 0.45 * (k % 2) : rr(0.86, 1); d.set([cos(t) * q * ring, u * ring, sin(t) * q * ring, rnd()], i * 4); C.set(a).multiplyScalar(2.6); c.set([C.r, C.g, C.b], i * 3); C.set(b).multiplyScalar(2.2); e.set([C.r, C.g, C.b], i * 3); o.set([x, h, T, ph], i * 4); } }
  const q = new THREE.BufferGeometry(); for (const [k, v, s] of [['position', P, 3], ['aD', d, 4], ['aC', c, 3], ['aE', e, 3], ['aO', o, 4]]) q.setAttribute(k, new THREE.BufferAttribute(v, s));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: time }, vertexShader: `attribute vec4 aD,aO; attribute vec3 aC,aE; uniform float uT; varying vec4 vC; void main(){ float T=aO.z, t=mod(uT/T+aO.w,1.)*T, n=floor(uT/T+aO.w); vec2 j=fract(sin(vec2(n*12.9+aO.w*78.,n*39.3+aO.w*11.))*43758.5)-.5; vec3 p=vec3(aO.x+j.x*7.,aO.y+j.y*4.,${z.toFixed(1)}); float R=${r.toFixed(2)}*(.75+.5*abs(j.x)); float up=1.1; vec3 w; float a; if(t<up){ float k=t/up; w=vec3(p.x,mix(-2.,p.y,1.-(1.-k)*(1.-k))-aD.w*1.6*(1.-k),p.z); a=step(.86,aD.w)*.9*(1.-k*.4); vC=vec4(vec3(1.6,1.1,.6),a); } else { float s=t-up; w=p+aD.xyz*R*(1.-exp(-s*2.3)); w.y-=s*s*.42; a=exp(-s*1.05)*smoothstep(0.,.05,s)*(.75+.25*sin(s*(9.+aD.w*9.)+aD.w*60.)*step(.9,s)); vC=vec4(mix(aC,aE,smoothstep(.2,1.4,s)),a); } vec4 v=viewMatrix*vec4(w,1.); gl_PointSize=(t<up?70.:115.)*(.7+.6*aD.w)/-v.z*4.; gl_Position=projectionMatrix*v; }`, fragmentShader: 'varying vec4 vC; void main(){ float d=length(gl_PointCoord-.5); float k=smoothstep(.5,.0,d); gl_FragColor=vec4(vC.rgb*k*k*vC.a,1.); }' });
  const pt = new THREE.Points(q, m); pt.frustumCulled = false; pt.renderOrder = -5; g.add(pt); return pt;
}
// Birds or bats on wide circles, wings beating. Returns the function that moves them.
export function flock(g, { n = 10, color = '#ffffff', flap = 9, size = [1, 1.6], r = [3, 9], y = [3, 6], speed = [0.12, 0.26], at = [0, 0, -18], wide = 1.5 } = {}) {
  const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.05, 0.16, 0.05, 0.02, 0.05, 0, -0.07, 0.16, 0.05, 0.02, 0.34, 0.02, 0.07, 0.19, 0, -0.07, 0.16, 0.05, 0.02, 0.19, 0, -0.07, 0.05, 0, -0.07, 0, 0, 0.05, 0.05, 0, -0.07, 0, 0, -0.08, 0, 0, 0.05, 0, 0, -0.08, -0.05, 0, -0.07, 0, 0, 0.05, -0.05, 0, -0.07, -0.16, 0.05, 0.02, -0.16, 0.05, 0.02, -0.05, 0, -0.07, -0.19, 0, -0.07, -0.16, 0.05, 0.02, -0.19, 0, -0.07, -0.34, 0.02, 0.07], 3));
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { s.uniforms.uT = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>\n{ float w=uT*${flap.toFixed(1)}+instanceMatrix[3].x*.3; transformed.y+=abs(transformed.x)*sin(w)*1.1; }`); }; m.customProgramCacheKey = () => `flock${flap}`;
  const o = many(g, wing, m, Array.from({ length: n }, () => ({})), { shadow: false }), l = Array.from({ length: n }, () => [rr(0, 6), rr(...r), rr(...y), rr(...speed), rr(...size)]), Y = new THREE.Vector3(0, 1, 0);
  return (t) => { l.forEach(([a, R, h, w, s], i) => { const u = a + t * w; V.set(cos(u) * R * wide + at[0], h + at[1] + 0.5 * sin(t * 0.9 + i), at[2] + sin(u) * R); Q.setFromAxisAngle(Y, -u + PI); o.setMatrixAt(i, M.compose(V, Q, K.setScalar(s))); }); o.instanceMatrix.needsUpdate = true; };
}
// Rolling water with its own light. `calm` keeps a flat strip beside the lane; foam gathers along it.
export function sea(g, { y = -0.32, deep = '#0a4f8f', mid = '#128fb8', glow = '#6ff0dc', skyC = '#a8dcff', sun = [0.4, 0.5, -1], sunC = '#fff0c8', h = 0.16, foam = 1, edge = 0.95, rimZ = -19.1, size = 240, parent = g, shore = '' } = {}) {
  const s = new THREE.Vector3(...sun).normalize(), geo = new THREE.PlaneGeometry(2, 2, 220, 220); geo.rotateX(-PI / 2); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const f = (v) => Math.sign(v) * abs(v) ** 2.6 * size / 2; p.setXYZ(i, f(p.getX(i)), 0, f(p.getZ(i)) - 8); }
  const W = 'float wave(vec2 p){ float t=uT; return sin(p.x*.55+p.y*.32+t*.9)*.5+sin(p.x*-.31+p.y*.72+t*1.15)*.34+sin(p.x*1.25+p.y*.9-t*1.5)*.18+sin(p.x*-1.7+p.y*1.45+t*1.9)*.11; }';
  const m = new THREE.ShaderMaterial({ uniforms: { uT: time, tN: { value: grain() } }, vertexShader: `uniform float uT; varying vec3 vW; varying float vH; ${W} void main(){ vec4 w=modelMatrix*vec4(position,1.); float k=smoothstep(.6,3.4,max(abs(w.x)-(${edge.toFixed(2)}),max(w.z-7.,${rimZ.toFixed(1)}-w.z))); vH=wave(w.xz); w.y+=vH*${h.toFixed(3)}*(.18+.82*k); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uT; uniform sampler2D tN; varying vec3 vW; varying float vH; ${W} void main(){ vec2 p=vW.xz; float t=uT, dist=length(cameraPosition-vW), f=smoothstep(60.,4.,dist); vec4 a=texture2D(tN,p*.11+vec2(t*.016,t*.011)), b=texture2D(tN,p*.31+vec2(-t*.030,t*.022)), c=texture2D(tN,p*.93+vec2(t*.05,-t*.04)); float e=.06; vec2 g=vec2(wave(p+vec2(e,0.))-wave(p),wave(p+vec2(0.,e))-wave(p))/e*${(h * 1.25).toFixed(3)}; vec2 e2=vec2(.0021,0.); vec2 s1=vec2(texture2D(tN,p*.31+vec2(-t*.030,t*.022)+e2).g-b.g,texture2D(tN,p*.31+vec2(-t*.030,t*.022)+e2.yx).g-b.g)*13.+vec2(texture2D(tN,p*.93+vec2(t*.05,-t*.04)+e2).g-c.g,texture2D(tN,p*.93+vec2(t*.05,-t*.04)+e2.yx).g-c.g)*7.*f; vec3 n=normalize(vec3(-g.x-s1.x*.28,1.,-g.y-s1.y*.28)), v=normalize(cameraPosition-vW), l=vec3(${s.x.toFixed(4)},${s.y.toFixed(4)},${s.z.toFixed(4)});
  float fr=.03+.97*pow(1.-max(0.,dot(n,v)),4.6); vec3 base=mix(${v3(deep)},${v3(mid)},smoothstep(-.7,.9,vH+(a.g-.5)*1.5)); base+=${v3(glow)}*pow(max(0.,dot(normalize(vec3(-l.x,.35,-l.z)),v)*.5+.5),3.)*smoothstep(.1,1.,vH)*.28; float d=max(0.,dot(n,l))*.55+.55; vec3 col=mix(base*d,${v3(skyC)},min(.85,fr)); float sp=pow(max(0.,dot(reflect(-l,n),v)),220.); col+=${v3(sunC, 3.2)}*sp*(.35+.65*step(.45,c.b)); col+=${v3(sunC, 0.5)}*pow(max(0.,dot(reflect(-l,n),v)),22.)*.35;
  float ds=${shore || `max(abs(p.x)-(${edge.toFixed(2)}),max(p.y-7.,${rimZ.toFixed(1)}-p.y))`}, lace=smoothstep(.02,.16,texture2D(tN,p*.42+vec2(t*.012,-t*.008)+(b.g-.5)*.10).r-.02*c.g); float fm=smoothstep(.85,.0,ds+(b.g-.5)*.7+.12*sin(t*1.3+p.y*.8))*(1.-lace*.75)+smoothstep(.55,1.25,vH+(b.g-.5)*1.3)*(1.-lace)*.55*f; col=mix(col,vec3(.93,.98,1.)*(.72+.3*d),clamp(fm*${foam.toFixed(2)},0.,.95)); col=mix(col,${v3(skyC)},smoothstep(45.,115.,dist)*.8); gl_FragColor=vec4(col,1.); }` });
  const o = new THREE.Mesh(geo, m); o.position.y = y; o.frustumCulled = false; o.userData.floor = true; parent.add(o); return o;
}
export { relief, round, grain, time, NOISE, C as tmpColor };
