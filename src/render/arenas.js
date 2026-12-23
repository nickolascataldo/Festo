// Five arenas, one per mechanical family. Each returns its scenery, light rig and an update function.
import * as THREE from 'three';
import { LANE, PIN_COM, PIN_PROFILE, spotPos, floorAt } from '../lane.js';
import { boardsTexture, glossy, pinGeo, pinMaterial, time } from './materials.js';
import { NOISE } from './glsl.js';
import { aquarium } from './tank.js';
import { volcano } from './volcano.js';
import { holidays } from './holidays.js';
import { travels } from './travels.js';
import { wonders } from './wonders.js';
import { league, casino, space, nebula, mirrorBall } from './dress.js';

const L = LANE, END = L.length + L.deck;
const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.6, ...o });
const box = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; };
const glow = (color, k = 2) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) }); m.toneMapped = false; return m; };
let S = 11; const rnd = () => ((S = (S * 16807) % 2147483647) / 2147483647), rr = (a, b) => a + (b - a) * rnd();

const shader = (frag, uniforms = {}, o = {}) => new THREE.ShaderMaterial({
  uniforms: { uT: time, ...uniforms }, side: THREE.BackSide, depthWrite: false, fog: false, ...o,
  vertexShader: 'varying vec3 vP; varying vec2 vUv; void main(){ vP=position; vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform float uT; varying vec3 vP; varying vec2 vUv; ${NOISE}\n${frag}`,
});
const dome = (frag, r = 90) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), shader(frag)); m.position.set(0, 0, -8); m.frustumCulled = false; m.renderOrder = -10; return m; };

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// The lane itself, gutters, light rails, ball return, padded pit and the frame around the pins. Every arena wears it differently.
const pad = { value: new THREE.Vector4(0, 0.2, 0, 0) };      // where the ball hit the cushion: x, y, strength
export const cushionHit = (x, y, k) => pad.value.set(x, Math.max(0.05, y), k, 0);
export const cushionRest = (dt) => { pad.value.z *= Math.exp(-dt * 5); };
// A strip of side profile pulled along the lane. pts = [x, y] in metres, s = left or right.
function strip(pts, s, z0, z1) {
  const n = pts.length, seg = 24, P = [], N = [], U = [], I = []; let u = 0; const nor = pts.map((_, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; });
  for (let i = 0; i < n; i++) { if (i) u += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); for (let j = 0; j <= seg; j++) { const z = z0 + (z1 - z0) * j / seg; P.push(s * pts[i][0], pts[i][1], z); N.push(s * nor[i][0], nor[i][1], 0); U.push(u * 2, -z * 0.5); } }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; if (s > 0) I.push(a, b, a + 1, b, b + 1, a + 1); else I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
// Fine scratches and smudges for moulded plastic: only the shine varies.
let scuffT; const scuffTex = () => scuffT ??= (() => { const t = canvasTex(1024, 1024, (c, w) => { c.fillStyle = 'rgb(255,170,255)'; c.fillRect(0, 0, w, w); let sd = 11; const R = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 2600; i++) { const v = 120 + R() * 135 | 0; c.strokeStyle = `rgba(255,${v},255,${0.12 + R() * 0.25})`; c.lineWidth = 0.6 + R() * 1.2; const x = R() * w, y = R() * w, l = 10 + R() * 130; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (R() - 0.5) * 7, y + l); c.stroke(); } }); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; })();
// Ribbed rubber: worn ridges with grit between them.
const beltTex = ([a, b]) => { const t = canvasTex(1024, 1024, (c, w) => { c.fillStyle = a; c.fillRect(0, 0, w, w); for (let y = 0; y < w; y += 64) { const q = c.createLinearGradient(0, y, 0, y + 40); q.addColorStop(0, 'rgba(255,255,255,.55)'); q.addColorStop(0.16, b); q.addColorStop(0.75, b); q.addColorStop(1, 'rgba(0,0,0,.6)'); c.fillStyle = q; c.fillRect(0, y, w, 40); } for (let i = 0; i < 30000; i++) { const v = Math.random(); c.fillStyle = v < 0.5 ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.09)'; c.fillRect(Math.random() * w, Math.random() * w, 1 + v * 3, 1 + v * 2); } for (let i = 0; i < 60; i++) { c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 1 + Math.random() * 3; const x = Math.random() * w; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + Math.random() * 60 - 30, w); c.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
// Glittery laminate with grooves and chrome studs, the way alley furniture is skinned.
let panelT; const panelTex = () => panelT ??= (() => { const t = canvasTex(1024, 1024, (c, w) => { c.fillStyle = '#d9d9d9'; c.fillRect(0, 0, w, w); let sd = 3; const R = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 26000; i++) { const v = 150 + R() * 105 | 0; c.fillStyle = `rgba(${v},${v},${v},.55)`; c.fillRect(R() * w, R() * w, 1 + R() * 2.2, 1 + R() * 2.2); } for (let i = 0; i < 700; i++) { c.fillStyle = 'rgba(255,255,255,.95)'; c.fillRect(R() * w, R() * w, 2.5, 2.5); }
  for (let y = 0; y < w; y += 256) { const q = c.createLinearGradient(0, y, 0, y + 18); q.addColorStop(0, '#5a5a5a'); q.addColorStop(0.45, '#8a8a8a'); q.addColorStop(0.6, '#fff'); q.addColorStop(1, '#d9d9d9'); c.fillStyle = q; c.fillRect(0, y, w, 18); } for (let x = 0; x < w; x += 512) { c.fillStyle = '#6a6a6a'; c.fillRect(x, 0, 7, w); c.fillStyle = '#fff'; c.fillRect(x + 7, 0, 3, w); for (let y = 50; y < w; y += 256) { const q = c.createRadialGradient(x + 38, y - 3, 1, x + 40, y, 12); q.addColorStop(0, '#fff'); q.addColorStop(0.7, '#a8a8a8'); q.addColorStop(1, '#4a4a4a'); c.fillStyle = q; c.beginPath(); c.arc(x + 40, y, 12, 0, 7); c.fill(); } } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; return t; })();
// The sign over a neighbouring lane: its number between crossed pins.
const laneSign = (no, a, b) => canvasTex(1024, 342, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, a); q.addColorStop(1, b); c.fillStyle = q; c.fillRect(0, 0, w, h); c.save(); c.translate(w / 2, h / 2); c.fillStyle = 'rgba(255,255,255,.16)'; for (let i = 0; i < 14; i++) { c.rotate(Math.PI / 7); c.beginPath(); c.moveTo(0, 0); c.lineTo(900, -90); c.lineTo(900, 90); c.fill(); } c.restore();
  const P = pinLine(270); for (const s of [-1, 1]) for (const d of [0, 1]) { c.save(); c.translate(w / 2 + s * (300 + d * 100), h / 2); c.rotate(s * (0.34 + d * 0.16)); c.scale(1, -1); c.translate(0, -135); c.beginPath(); P.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.lineWidth = 16; c.strokeStyle = '#1c1147'; c.stroke(); c.fillStyle = '#fff8ea'; c.fill(); c.fillStyle = '#ff2f55'; for (const y of [168, 186]) c.fillRect(-19, y, 38, 9); c.restore(); }
  c.fillStyle = '#1c1147'; c.beginPath(); c.arc(w / 2, h / 2, 140, 0, 7); c.fill(); c.fillStyle = '#ffd52e'; c.beginPath(); c.arc(w / 2, h / 2, 122, 0, 7); c.fill(); c.fillStyle = '#1c1147'; c.font = '190px "Bowlby One"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(no, w / 2, h / 2 + 10); });
function laneKit(g, st, sign) {
  const laneTex = boardsTexture(st.wood, { w: 1024, h: 8192 });
  const lane = new THREE.Mesh(new THREE.PlaneGeometry(1.066, END), glossy({ map: laneTex, ...(st.laneMat ?? {}) }, { gloss: st.gloss ?? 0.62, oily: true, caustics: st.caustics ?? 0 }));
  laneTex.repeat.set(1, END / 18.4); lane.rotation.x = -Math.PI / 2; lane.position.set(0, 0, -END / 2); lane.receiveShadow = true; lane.userData.floor = true; g.add(lane); const sides = { '-1': new THREE.Group(), 1: new THREE.Group() }, wideFit = [lane], ends = []; g.add(sides[-1], sides[1]);

  const aprTex = boardsTexture(st.approach ?? st.wood, { h: 2048, w: 2048, boards: 40, marks: false, length: 4 });
  aprTex.wrapS = THREE.RepeatWrapping; aprTex.repeat.set(st.aprW ? st.aprW / 1.6 : 1, 1);
  const w = st.aprW ?? 1.9;
  const apr = new THREE.Mesh(new THREE.PlaneGeometry(w, 7), glossy({ map: aprTex }, { gloss: (st.gloss ?? 0.6) * 0.75, blur: 1.6 }));
  apr.rotation.x = -Math.PI / 2; apr.position.set(0, 0.0005, 3.5); apr.receiveShadow = true; apr.userData.floor = true; g.add(apr);

  // One continuous side profile: chrome lip, gutter trough, curb, light channel, curb. Neighbouring strips share their edge, so nothing overlaps or flickers.
  const e = L.halfWidth, chrome = std({ color: '#e6ebf5', metalness: 0.95, roughness: 0.2 }), scuff = scuffTex();
  const trough = st.gutterMat ?? new THREE.MeshPhysicalMaterial({ color: st.gutter ?? '#20272c', roughness: 0.5, roughnessMap: scuff, clearcoat: 0.55, clearcoatRoughness: 0.3 });
  const curbM = st.capMat ?? new THREE.MeshPhysicalMaterial({ color: st.cap, roughness: 0.42, roughnessMap: scuff, clearcoat: 1, clearcoatRoughness: 0.12 });
  const ledU = { uZ: { value: 99 }, uK: { value: 0 }, uT: time, uA: { value: new THREE.Color(st.bulbs?.[0] ?? st.trim) }, uB: { value: new THREE.Color(st.bulbs?.[2] ?? st.strip ?? st.deckLight ?? '#ffffff') } };
  // Steady light that brightens smoothly beside the ball and rolls to the pins on a strike.
  const led = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: ledU, vertexShader: 'varying float z; void main(){ z=position.z; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float z; uniform float uZ,uK,uT; uniform vec3 uA,uB; void main(){ float d=-z; vec3 c=mix(uA,uB,smoothstep(1.,14.,d)); float g=exp(-(z-uZ)*(z-uZ)*.55); float w=pow(.5+.5*sin(d*.9-uT*7.),3.)*uK; gl_FragColor=vec4(c*(.95+g*1.5+w*1.7),1.); }' });
  const curve = (p) => new THREE.CatmullRomCurve3(p.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal').getPoints(p.length * 6).map((v) => [v.x, v.y]);
  const G = L.gutter, D = L.gutterDepth, x1 = e + G, x2 = x1 + 0.15, parts = [
    [[[e, 0], [e + 0.007, -0.003], [e + 0.01, -0.014]], chrome], [curve([[e + 0.01, -0.014], [e + 0.03, -D * 0.78], [e + G * 0.36, -D], [e + G * 0.64, -D], [x1 - 0.02, -D * 0.78], [x1 - 0.004, 0.02]]), trough],
    [curve([[x1 - 0.004, 0.02], [x1 + 0.002, 0.062], [x1 + 0.022, 0.083], [x1 + 0.052, 0.087]]), curbM], [[[x1 + 0.052, 0.087], [x1 + 0.056, 0.081], [x1 + 0.094, 0.081], [x1 + 0.098, 0.087]], led], [curve([[x1 + 0.098, 0.087], [x1 + 0.128, 0.083], [x2 - 0.004, 0.062], [x2, 0.02], [x2, -0.18]]), curbM]];
  const cap = new THREE.Shape(); cap.moveTo(x1 - 0.004, -0.18); for (const i of [2, 3, 4]) for (const [x, y] of parts[i][0]) cap.lineTo(x, y); cap.closePath(); const capG = new THREE.ShapeGeometry(cap);
  for (const s of [-1, 1]) {
    for (const [p, m] of parts) { const q = new THREE.Mesh(strip(p, s, 0.02, -END), m); q.receiveShadow = true; q.castShadow = m === curbM; q.userData.floor = m === trough; sides[s].add(q); }
    const f = new THREE.Mesh(capG, st.capMat ?? new THREE.MeshPhysicalMaterial({ color: st.cap, roughness: 0.35, clearcoat: 1, side: THREE.DoubleSide })); f.scale.x = s; f.position.z = 0.0205; sides[s].add(f); ends.push([f, 0.0205]);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(G, 0.2), std({ color: '#0c0820', side: THREE.DoubleSide })); back.position.set(s * (e + G / 2), -0.1, 0.015); sides[s].add(back); ends.push([back, 0.015]);
  }
  // ball return: two chrome rods on ties, right of the lane
  const RX = x2 + 0.14, rod = new THREE.CapsuleGeometry(0.013, END + 1, 4, 10); for (const o of [-0.055, 0.055]) { const r = new THREE.Mesh(rod, chrome); r.rotation.x = Math.PI / 2; r.position.set(RX + o, -0.035, -END / 2 + 0.5); r.castShadow = true; sides[1].add(r); }
  const M = new THREE.Matrix4(), C = new THREE.Color(), ties = new THREE.InstancedMesh(new THREE.BoxGeometry(0.17, 0.1, 0.05), std({ color: st.house, roughness: 0.5 }), 18); for (let i = 0; i < 18; i++) ties.setMatrixAt(i, M.makeTranslation(RX, -0.105, 0.6 - i * 0.95)); ties.castShadow = true; sides[1].add(ties);
  const cs = (st.bulbs ?? [st.trim, st.strip ?? st.deckLight ?? '#ffffff']).map((x) => new THREE.Color(x)); g.userData.returnX = RX; g.userData.wave = cs;
  const lamps = (t, z, k) => { ledU.uZ.value = z ?? 99; ledU.uK.value = k; };

  // housing around the pins
  const inner = st.innerMat ?? new THREE.MeshPhysicalMaterial({ color: st.inner ?? st.house, roughness: 0.5, map: panelTex(), roughnessMap: scuff, clearcoat: 0.7, clearcoatRoughness: 0.25 }), outer = std({ color: st.houseOut ?? st.house, roughness: 0.5, metalness: st.houseMetal ?? 0 });
  for (const s of [-1, 1]) { const k = box(0.09, 2.3, 3.04, inner, s * (L.kickback + 0.075), 0.71, -(L.length + 1.27)); k.receiveShadow = true; sides[s].add(k); sides[s].add(box(0.07, 2.3, 0.1, outer, s * (L.kickback + 0.03), 0.71, -(END + L.pitLength + 0.05))); sides[s].add(box(0.13, 1.085, 0.17, outer, s * (L.kickback + 0.085), 0.3825, -(L.length - 0.325))); for (const y of [0.3, 0.62]) sides[s].add(box(0.012, 0.02, 2.3, glow(st.trim, 1.5), s * (L.kickback + 0.026), y, -(L.length + 1.05))); }
  // the pit: a ribbed belt you can see, and a quilted cushion that gives when it is hit
  const tilt = Math.atan((L.pitBack - L.pitDepth) / L.pitLength), bl = 1.5, bt = beltTex(st.belt ?? ['#2a2444', '#5b5288']); bt.repeat.set(2, 2);
  const belt = new THREE.Mesh(new THREE.PlaneGeometry(1.72, bl), std({ map: bt, roughness: 0.75, emissive: '#ffffff', emissiveMap: bt, emissiveIntensity: 0.28 })); belt.receiveShadow = true;
  belt.rotation.x = -Math.PI / 2 - tilt; belt.position.set(0, -L.pitDepth - Math.sin(tilt) * bl / 2 + 0.002, -(END + Math.cos(tilt) * bl / 2)); const lip = box(1.72, L.pitDepth, 0.02, std({ color: st.belt?.[0] ?? '#241f38' }), 0, -L.pitDepth / 2 - 0.004, -END - 0.012); g.add(belt, lip); wideFit.push(belt, lip);
  // the door the ball leaves through, in the right-hand wall of the pit
  { const hx = L.kickback + 0.028, hz = -(END + 0.86), hy = floorAt(0, END + 0.86) + 0.118, hole = new THREE.Mesh(new THREE.CircleGeometry(0.165, 40), new THREE.MeshBasicMaterial({ color: '#07040f' })), rim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.018, 12, 48), glow(st.trim, 1.7)); hole.rotation.y = rim.rotation.y = -Math.PI / 2; hole.position.set(hx, hy, hz); rim.position.set(hx - 0.004, hy, hz); sides[1].add(hole, rim); }
  const cushion = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 2.12, 60, 66), new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, uniforms: { uA: { value: new THREE.Color(st.curtain[0]) }, uB: { value: new THREE.Color(st.curtain[1]) }, uP: pad },
    vertexShader: 'uniform vec4 uP; varying vec2 vP; varying float vD; void main(){ vec3 p=position; vP=p.xy; float d=length(p.xy-vec2(uP.x,uP.y-.76)); vD=exp(-d*d*16.)*uP.z; vec2 q=vec2(p.x+p.y,p.x-p.y)*3.4; float puff=pow(abs(sin(q.x*3.1416)*sin(q.y*3.1416)),.45); p.z+=puff*.05-vD*.22; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
    fragmentShader: 'uniform vec3 uA,uB; varying vec2 vP; varying float vD; void main(){ vec2 q=vec2(vP.x+vP.y,vP.x-vP.y)*3.4; vec2 f=abs(sin(q*3.1416)); float puff=pow(f.x*f.y,.45); vec2 c=fract(q+.5)-.5; float seam=smoothstep(.0,.16,min(f.x,f.y)); float lit=dot(normalize(vec3(-cos(q*3.1416)*.55,1.)),normalize(vec3(.25,.6,.75))); vec3 col=mix(uA,uB,puff*.75+.2)*(.45+.75*lit)*mix(.45,1.,seam); float b=smoothstep(.09,.05,length(fract(q)-step(.5,fract(q)))); col=mix(col,uB*1.5+.10,b*.85); col*=1.-vD*.35; gl_FragColor=vec4(col*(.8+.35*smoothstep(-.9,.2,vP.y)),1.); }' }));
  cushion.position.set(0, 0.76, -(END + L.pitLength + 0.052)); g.add(cushion); wideFit.push(cushion);
  // picture panel above the pins
  const mw = 2.35, mh = 0.86, my = 1.42, mz = -(L.length - 0.36);
  const mask = g.userData.mask = new THREE.Group(); mask.name = 'mask'; mask.userData.floor = true; g.add(mask); mask.add(box(mw + 0.12, mh + 0.12, 0.1, outer, 0, my, mz - 0.06));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(mw, mh), new THREE.MeshBasicMaterial({ map: sign, color: new THREE.Color(st.signK ?? 1.15, st.signK ?? 1.15, st.signK ?? 1.15) })); face.position.set(0, my, mz); mask.add(face);
  const sb = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 14, 10), new THREE.MeshBasicMaterial({ toneMapped: false }), 64), per = 2 * (mw + mh + 0.12);
  for (let i = 0; i < 64; i++) { let q = i / 64 * per, x, y; const A = mw + 0.06, B = mh + 0.06; if (q < A) { x = q - A / 2; y = B / 2; } else if (q < A + B) { x = A / 2; y = B / 2 - (q - A); } else if (q < 2 * A + B) { x = A / 2 - (q - A - B); y = -B / 2; } else { x = -A / 2; y = -B / 2 + (q - 2 * A - B); } sb.setMatrixAt(i, M.makeTranslation(x, my + y, mz + 0.01)); } mask.add(sb);
  const white = new THREE.Color(1, 1, 1), signLamps = (t, k) => { for (let i = 0; i < 64; i++) sb.setColorAt(i, C.copy(cs[i % cs.length]).lerp(white, 0.45).multiplyScalar(1.05 + 0.3 * Math.sin(t * (1.1 + k * 6) - i * 0.4) + k * 0.7)); sb.instanceColor.needsUpdate = true; };
  mask.add(box(1.5, 0.03, 0.06, glow(st.deckLight ?? '#fff2d8', 3), 0, 0.96, -(L.length - 0.2)));
  const lamp = new THREE.PointLight(st.deckLight ?? '#fff0d6', st.deckK ?? 5, 4.5, 1.6); lamp.position.set(0, 1.15, -(L.length - 0.15)); g.add(lamp);
  const lamp2 = new THREE.PointLight(st.backLight ?? st.deckLight ?? '#ffdcb0', (st.deckK ?? 5) * 0.55, 4, 1.7); lamp2.position.set(0, 0.9, -(END + 0.4)); g.add(lamp2);
  g.userData.pitLight = [lamp2, lamp2.intensity];
  g.userData.lamps = (t, z, k) => { lamps(t, z, k); signLamps(t, k); };
  // The Separator's lane: both sides slide apart and a wider set of boards goes in between.
  let broad = null; g.userData.widen = (dx) => {
    for (const s of [-1, 1]) sides[s].position.x = s * dx; g.userData.returnX = RX + dx; for (const m of wideFit.slice(1)) m.scale.x = 1 + dx / 0.86; lane.visible = !dx; if (broad) broad.visible = !!dx; if (!dx || broad) return;
    const w2 = 1.066 + dx * 2, t = boardsTexture(st.wood, { w: 1024, h: 4096, boards: 65 }); t.repeat.set(1, END / 18.4); broad = new THREE.Mesh(new THREE.PlaneGeometry(w2, END), glossy({ map: t, ...(st.laneMat ?? {}) }, { gloss: st.gloss ?? 0.62, oily: true, caustics: st.caustics ?? 0 })); broad.rotation.x = -Math.PI / 2; broad.position.set(0, 0, -END / 2); broad.receiveShadow = true; broad.userData.floor = true; g.add(broad);
  };
  // The Long Haul: more boards, gutters and curbs in front of the foul line, inside a tunnel of light so you look down it into the room.
  let more = null; g.userData.stretch = (X) => {
    apr.position.z = 3.5 + X; for (const [m, z] of ends) m.position.z = z + X; if (more) more.visible = !!X; if (!X || more) return; more = new THREE.Group(); g.add(more);
    const t = boardsTexture({ ...st.wood, paint: null }, { w: 1024, h: 4096, marks: false, length: X }), b = new THREE.Mesh(new THREE.PlaneGeometry(1.066, X), glossy({ map: t, ...(st.laneMat ?? {}) }, { gloss: st.gloss ?? 0.62, blur: 1.2 })); b.rotation.x = -Math.PI / 2; b.position.set(0, 0, X / 2); b.receiveShadow = true; b.userData.floor = true; more.add(b);
    for (const s of [-1, 1]) for (const [p, m] of parts) { const q = new THREE.Mesh(strip(p, s, X + 0.02, 0.02), m); q.userData.floor = m === trough; more.add(q); }
    const R0 = 2.35, z0 = 0.3, z1 = X + 9, len = z1 - z0, dark = new THREE.Color(st.bulbs?.[0] ?? st.trim).lerp(new THREE.Color('#1c1147'), 0.72), skin = new THREE.Mesh(new THREE.CylinderGeometry(R0, R0, len, 40, 1, true, -Math.PI / 2 - 0.28, Math.PI + 0.56), std({ color: dark, map: panelTex(), roughness: 0.5, metalness: 0.3, side: THREE.BackSide })); skin.rotation.x = -Math.PI / 2; skin.rotation.y = Math.PI; skin.position.set(0, 0.35, (z0 + z1) / 2); more.add(skin);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(R0 * 2, len), std({ color: dark, map: panelTex(), roughness: 0.4 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, -0.19, (z0 + z1) / 2); fl.userData.floor = true; more.add(fl);
    const hoop = new THREE.TorusGeometry(R0 - 0.05, 0.035, 10, 60, Math.PI + 0.5), n = Math.floor(len / 1.6); for (let i = 0; i <= n; i++) { const h = new THREE.Mesh(hoop, glow(cs[i % cs.length], 1.9)); h.rotation.z = -0.25; h.position.set(0, 0.35, z0 + i * 1.6); more.add(h); }
    const lip = new THREE.Mesh(new THREE.TorusGeometry(R0 + 0.12, 0.2, 14, 60, Math.PI + 0.5), curbM); lip.rotation.z = -0.25; lip.position.set(0, 0.35, z0); more.add(lip);
  };
  return { lane };
}

// Neon tube bent along a list of points.
const neon = (pts, color, r = 0.035, closed = false, k = 2.4) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y, z = 0]) => new THREE.Vector3(x, y, z)), closed, 'catmullrom', 0.2), pts.length * 10, r, 8, closed), glow(color, k)); return m; };
const pinLine = (h) => { const k = h / 0.381, R = PIN_PROFILE.filter(([, q]) => q > 0), r = R.map(([y, q]) => [q * k * 1.15, y * k]); return [...r, [0, h], ...r.slice().reverse().map(([x, y]) => [-x, y])]; };
// The carpet every cosmic bowling alley has.
const cosmic = (o = {}) => canvasTex(2048, 2048, (c, W) => { const w = 1024; c.save(); c.scale(W / w, W / w);
  const cols = o.cols ?? ['#ff2e88', '#19d3ff', '#ffd52e', '#7dff5a', '#ff7a1a'], P = (n) => cols[n % cols.length]; c.fillStyle = o.base ?? '#241a78'; c.fillRect(0, 0, w, w); let sd = 5; const R = () => ((sd = (sd * 16807) % 2147483647) / 2147483647), all = (f) => { const x = R() * w, y = R() * w, a = R() * 7, q = R(); for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { c.save(); c.translate(x + i * w, y + j * w); c.rotate(a); f(q); c.restore(); } };
  for (let n = 0; n < 260; n++) { c.fillStyle = P(n); all((q) => { c.globalAlpha = 0.75; c.fillRect(0, 0, 5 + q * 6, 5 + q * 6); }); } c.globalAlpha = 1; c.lineCap = c.lineJoin = 'round';
  for (let n = 0; n < 15; n++) { c.strokeStyle = P(n); c.lineWidth = 15; all((q) => { c.beginPath(); for (let i = 0; i <= 24; i++) c.lineTo(i * 9 - 108, Math.sin(i * 0.9) * (16 + q * 16)); c.stroke(); }); }
  for (let n = 0; n < 11; n++) { c.strokeStyle = P(n + 2); c.lineWidth = 13; all((q) => { c.beginPath(); c.arc(0, 0, 26 + q * 26, 0, 7); c.stroke(); c.fillStyle = P(n + 4); c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fill(); }); }
  for (let n = 0; n < 9; n++) { c.strokeStyle = P(n + 1); c.lineWidth = 11; all((q) => { const r = 32 + q * 18; c.beginPath(); for (let i = 0; i < 3; i++) c.lineTo(Math.cos(i * 2.094) * r, Math.sin(i * 2.094) * r); c.closePath(); c.stroke(); }); }
  for (let n = 0; n < 8; n++) { c.fillStyle = P(n + 3); all((q) => { c.beginPath(); for (let i = 0; i < 10; i++) { const r = (i % 2 ? 14 : 36) * (0.8 + q * 0.5); c.lineTo(Math.cos(i * 0.628) * r, Math.sin(i * 0.628) * r); } c.fill(); }); }
  c.restore(); for (let i = 0; i < 90000; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.09)' : 'rgba(10,0,50,.17)'; c.fillRect(Math.random() * W, Math.random() * W, 2, 2 + Math.random() * 4); }
});

const MAPLE = { boards: ['#e3b06c', '#d99f58', '#ebbd7e', '#d6964e', '#e0a963'], grain: '#8a5220', seam: '#6f3f17', mark: '#4a1f12', foul: '#1b1b1f' };

const build = {
  // --- League Night: cosmic bowling, black light and neon ---------------------------------------------------------
  regular(g, sign) {
    const violet = '#4a2bd0', hot = '#ff2e88', cyan = '#19d3ff', sun = '#ffd52e';
    const paint = (c, { w, px, py, Y }) => {
      c.fillStyle = hot; c.fillRect(0, 0, 0.03 * px, c.canvas.height); c.fillRect(w - 0.03 * px, 0, 0.03 * px, c.canvas.height);
      c.fillStyle = violet; c.beginPath(); const y = Y(11.4); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.13 : 0.3, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(w / 2 + Math.cos(a) * r * px, y + Math.sin(a) * r * py * 1.9); } c.fill();
    };
    laneKit(g, { wood: { ...MAPLE, mark: '#3a1fa8', foul: hot, paint }, approach: { ...MAPLE, boards: ['#efc58a', '#e8b878', '#f0cb95'] }, aprW: 3.4, gutter: '#3a22a8', cap: '#5b35ff', strip: cyan, bulbs: [hot, sun, cyan], house: '#5b35ff', inner: '#7a55ff', houseOut: '#6a45ff', curtain: ['#a3125a', '#ff3d8f'], belt: ['#1c1250', '#3b2a94'], trim: sun, deckLight: '#fff0dc', backLight: '#ffb0d8', deckK: 6, gloss: 0.7 }, sign);
    const carpet = cosmic(); carpet.wrapS = carpet.wrapT = THREE.RepeatWrapping; carpet.repeat.set(5.2, 8);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(16, 25), std({ map: carpet, roughness: 0.95, emissive: '#fff', emissiveMap: carpet, emissiveIntensity: 0.16 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, -0.17, -7.5); fl.receiveShadow = true; fl.userData.floor = true; g.add(fl);
    // neighbouring lanes
    const tex = boardsTexture({ ...MAPLE, mark: '#3a1fa8' }, { h: 2048, w: 256 }), side = glossy({ map: tex }, { gloss: 0.6 }), pins = [], railG = new THREE.CapsuleGeometry(0.09, END - 0.2, 6, 14);
    for (const x of [-3.05, 3.05]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(1.066, END), side); p.rotation.x = -Math.PI / 2; p.position.set(x, -0.02, -END / 2); p.userData.floor = true; p.receiveShadow = true; g.add(p); const col = x < 0 ? cyan : hot;
      for (const s of [-1, 1]) { const m = new THREE.Mesh(railG, new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.3, clearcoat: 1, emissive: col, emissiveIntensity: 0.25 })); m.rotation.x = Math.PI / 2; m.position.set(x + s * 0.72, -0.02, -END / 2); g.add(m); const h = box(0.1, 1.8, 2.6, new THREE.MeshPhysicalMaterial({ color: '#5a3ae0', map: panelTex(), roughness: 0.45, clearcoat: 0.8 }), x + s * 0.88, 0.76, -(L.length + 1.0)); g.add(h, box(0.13, 1.84, 0.05, glow(col, 1.5), x + s * 0.88, 0.76, -(L.length - 0.32))); }
      const ls = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 0.62), new THREE.MeshBasicMaterial({ map: laneSign(x < 0 ? '6' : '8', x < 0 ? '#35d6ff' : '#ff5aa6', x < 0 ? '#1470d8' : '#b3125c') })); ls.position.set(x, 1.4, -(L.length - 0.395)); g.add(ls, box(1.94, 0.7, 0.08, std({ color: '#2a1690' }), x, 1.4, -(L.length - 0.345))); const cu = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.4), std({ color: '#7a1450', emissive: '#7a1450', emissiveIntensity: 0.5 })); cu.position.set(x, 0.6, -(END + 0.6)); g.add(cu);
      for (let s = 1; s <= 10; s++) { const q = spotPos(s); pins.push([x + q.x, q.z]); }
    }
    const inst = new THREE.InstancedMesh(pinGeo, pinMaterial('plain'), pins.length), M = new THREE.Matrix4(); pins.forEach(([x, z], i) => inst.setMatrixAt(i, M.makeTranslation(x, PIN_COM - 0.02, z))); g.add(inst);
    // back wall with neon: two giant pins and a crash star
    const back = -(L.length + 2.9);
    const sg = new THREE.Group(); sg.position.set(0, 3.75, back + 0.2); g.add(sg); const star = Array.from({ length: 24 }, (_, i) => { const r = i % 2 ? 1.05 : 1.85, a = i * Math.PI / 12; return [Math.cos(a) * r * 1.5, Math.sin(a) * r]; }); sg.add(neon(star, sun, 0.045, true)); sg.traverse((o) => { o.userData.floor = true; });
    const sp = []; for (const s of [-1, 1]) { const n = neon(pinLine(2.7), s < 0 ? hot : cyan, 0.05, true); n.position.set(s * 4.1, -1.7, 0); n.rotation.z = -s * 0.14; sg.add(n); sp.push(n); for (const y of [0.68, 0.76]) { const b = neon([[-0.21, 2.7 * y], [0.21, 2.7 * y]], sun, 0.04); n.add(b); } }
    league(g, { hot, cyan, sun, neon, pinLine, box, glow });
    for (let i = 0; i < 6; i++) for (const x of [-4.6, -1.7, 1.7, 4.6]) g.add(box(1.5, 0.05, 0.12, glow([hot, cyan, sun][(i + (x > 0 ? 1 : 0)) % 3], 2.2), x, 6.3, -0.5 - i * 2.7));
    const ball = mirrorBall(0.42); ball.position.set(0, 4.7, -9.5); g.add(ball, box(0.03, 1.4, 0.03, std({ color: '#ccc' }), 0, 5.6, -9.5));
    for (const [x, c] of [[-5, hot], [5, cyan]]) { const l = new THREE.PointLight(c, 26, 12, 1.6); l.position.set(x, 2.4, -9); g.add(l); }
    return { bg: '#1c1158', fog: null, key: ['#fff2dc', 2.0, [2.4, 7, 2]], hemi: ['#e6d8ff', '#5a3aa8', 1.15], env: [['#fff0d8', 5, 6], ['#ff4a9c', 2.0, 3], ['#30c8ff', 2.0, 3]], exposure: 1.0,
      update: (t) => { ball.rotation.y = t * 0.4; sg.children[0].material.color.set(sun).multiplyScalar(1.9 + 0.2 * Math.sin(t * 1.3)); } };
  },

  // --- Volcano: lives in volcano.js ---
  volcano: (g, sign) => volcano(g, sign, { laneKit, box, glow, shader, dome, rr }),

  // --- Deep Space ---------------------------------------------------------------------------------------------------
  space(g, sign) {
    laneKit(g, { wood: { boards: ['#2b2f57', '#262a50', '#313765', '#2a2c58'], grain: '#8f9cff', seam: '#0c0e24', mark: '#8ff0ff', foul: '#ff7ad1', inlay: '#5b63c9' }, gutter: '#10122a', cap: '#dfe5f2', strip: '#66e0ff', stripK: 2.6, house: '#d8deec', inner: '#4a4690', houseOut: '#eef2fa', houseMetal: 0.4, curtain: ['#0a0824', '#3a2a8c'], trim: '#ff7ad1', deckLight: '#dff4ff', backLight: '#8a6bff', deckK: 6, gloss: 0.95, laneMat: { roughness: 0.25 } }, sign);
    const bake = nebula(g, shader);
    const planet = new THREE.Mesh(new THREE.SphereGeometry(2.1, 64, 48), new THREE.ShaderMaterial({ uniforms: { uT: time }, vertexShader: 'varying vec3 vN,vO; void main(){ vN=normalize(mat3(modelMatrix)*normal); vO=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform float uT; varying vec3 vN,vO; ${NOISE} void main(){ vec3 p=normalize(vO); float a=uT*.01; p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz; float v=fbm(vec3(p.y*7.+fbm(p*3.)*1.1,p.x*.6,p.z*.6)); vec3 c=mix(vec3(.72,.24,.2),vec3(1.,.72,.42),smoothstep(.3,.65,v)); c=mix(c,vec3(1.,.93,.8),smoothstep(.62,.75,v)); float l=max(0.,dot(vN,normalize(vec3(-.75,.5,.55)))); float rim=pow(max(0.,1.-max(0.,vN.z)),3.); gl_FragColor=vec4(c*(l*1.25+.03)+vec3(.35,.25,.9)*rim*.55,1.); }` }));
    planet.position.set(-4.1, 3.0, -46); planet.rotation.z = 0.35; g.add(planet);
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.68, 4.2, 128), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 vP; ${NOISE} void main(){ float r=length(vP.xy)*4.286; float v=vn(vec3(r*3.4,0.,0.))*.7+vn(vec3(r*11.,2.,0.))*.4; float a=smoothstep(11.5,12.2,r)*smoothstep(18.,16.6,r); gl_FragColor=vec4(mix(vec3(.75,.5,.4),vec3(1.,.88,.72),v),a*v*.85); }` }));
    ring.position.copy(planet.position); ring.rotation.set(1.28, 0.32, 0); g.add(ring);
    const fly = space(g, { shader, box, glow, rr });
    const rim = new THREE.DirectionalLight('#ff6fc4', 0.9); rim.position.set(-6, 3, -20); g.add(rim);
    return { bg: '#07061a', fog: null, key: ['#eaf0ff', 2.0, [-4, 7, 3]], hemi: ['#8fa2ff', '#3a1c5c', 0.85], env: [['#bfe4ff', 5, 4], ['#ff6fc4', 2.4, 3], ['#4a3bd0', 2, 5]], exposure: 1.05, motes: 'dust',
      update: fly, bake };
  },

  // --- Aquarium: lives in tank.js ---
  aquarium: (g, sign) => aquarium(g, sign, { laneKit, box, glow, shader, canvasTex, cosmic, rr, MAPLE }),

  // --- Casino -------------------------------------------------------------------------------------------------------
  casino(g, sign) {
    const red = '#a3142a', gold = '#f2b53a', green = '#0d6b46', ivory = '#fff3da';
    laneKit(g, { wood: { boards: ['#7a3320', '#8a3b24', '#6d2c1c', '#944428'], grain: '#30100a', seam: '#2a0d08', mark: gold, foul: gold, inlay: gold }, approach: { boards: ['#8a3b24', '#944428', '#7a3320'], grain: '#30100a', seam: '#2a0d08' }, aprW: 5, gutter: '#3a0d14', capMat: std({ color: '#d9a13a', metalness: 0.95, roughness: 0.25 }), house: ivory, inner: '#8c1530', houseOut: '#c98f2c', houseMetal: 0.9, curtain: ['#3d0410', '#c01f37'], trim: '#ffd25e', deckLight: '#ffe7b8', deckK: 7, gloss: 0.8 }, sign);
    const carpet = canvasTex(1024, 1024, (c, w) => { c.fillStyle = '#7d0f22'; c.fillRect(0, 0, w, w); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const x = i * 128 + 64, y = j * 128 + 64; c.strokeStyle = gold; c.lineWidth = 7; c.beginPath(); c.arc(x, y, 46, 0, 7); c.stroke(); c.fillStyle = (i + j) % 2 ? green : '#c3233c'; c.beginPath(); c.arc(x, y, 34, 0, 7); c.fill(); c.fillStyle = gold; c.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, r = k % 2 ? 9 : 26; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.fill(); c.beginPath(); c.arc(i * 128, j * 128, 13, 0, 7); c.fill(); } });
    carpet.wrapS = carpet.wrapT = THREE.RepeatWrapping; carpet.repeat.set(5, 9);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(18, 32), std({ map: carpet, roughness: 0.95 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, -0.12, -9); fl.receiveShadow = true; fl.userData.floor = true; g.add(fl);
    const bulbs = [], back = canvasTex(2048, 1024, (c, w, h) => { c.fillStyle = red; c.fillRect(0, 0, w, h); c.save(); c.translate(w / 2, h * 0.62); for (let i = 0; i < 48; i++) { c.fillStyle = i % 2 ? '#b9182f' : '#7c0d20'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 1500, i * Math.PI / 24, (i + 1) * Math.PI / 24); c.fill(); } c.restore(); });
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(18, 9), std({ map: back, emissive: '#fff', emissiveMap: back, emissiveIntensity: 0.3 })); wall.position.set(0, 3.6, -(L.length + 3.2)); g.add(wall);
    // roulette wheel on the wall
    const wheel = new THREE.Mesh(new THREE.CircleGeometry(1.75, 74), new THREE.MeshBasicMaterial({ map: canvasTex(1024, 1024, (c, w) => { c.translate(w / 2, w / 2); c.fillStyle = '#5a2a12'; c.beginPath(); c.arc(0, 0, 510, 0, 7); c.fill(); const nums = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26]; nums.forEach((n, i) => { const a = (i / 37) * Math.PI * 2; c.fillStyle = i === 0 ? green : i % 2 ? '#c01f2f' : '#17131a'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 455, a - 0.085, a + 0.085); c.fill(); c.save(); c.rotate(a); c.translate(410, 0); c.rotate(Math.PI / 2); c.fillStyle = ivory; c.font = '900 44px "Bowlby One",Impact'; c.textAlign = 'center'; c.fillText(n, 0, 14); c.restore(); }); c.strokeStyle = gold; c.lineWidth = 16; for (const r of [460, 345, 200]) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); } c.fillStyle = '#5a2a12'; c.beginPath(); c.arc(0, 0, 195, 0, 7); c.fill(); c.fillStyle = gold; for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.fillRect(-10, 0, 20, 170); c.beginPath(); c.arc(0, 170, 26, 0, 7); c.fill(); } c.beginPath(); c.arc(0, 0, 52, 0, 7); c.fill(); }), color: '#e8dcc8' })); wheel.position.set(0, 3.75, -(L.length + 3.1)); g.add(wheel);
    // chips and dice
    const chipG = new THREE.CylinderGeometry(0.42, 0.42, 0.1, 36);
    for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1, x = s * rr(1.7, 5.6), z = -1.5 - rr(0, 14.5), n = 2 + Math.floor(rr(0, 9)), col = ['#c01f37', '#1c4fa0', '#0d6b46', '#1b181f', '#e8b43a'][i % 5]; const side = canvasTex(256, 32, (c) => { c.fillStyle = col; c.fillRect(0, 0, 256, 32); c.fillStyle = ivory; for (let k = 0; k < 8; k++) c.fillRect(k * 32, 0, 14, 32); }); const top = canvasTex(128, 128, (c) => { c.fillStyle = col; c.fillRect(0, 0, 128, 128); c.translate(64, 64); c.fillStyle = ivory; for (let k = 0; k < 8; k++) { c.rotate(Math.PI / 4); c.fillRect(-8, 44, 16, 22); } c.beginPath(); c.arc(0, 0, 32, 0, 7); c.fill(); c.fillStyle = col; pinPath(c, 50); c.fill(); }); const mats = [std({ map: side, roughness: 0.45 }), std({ map: top, roughness: 0.45 }), std({ map: top })]; for (let k = 0; k < n; k++) { const m = new THREE.Mesh(chipG, mats); m.position.set(x + rr(-0.03, 0.03), -0.07 + k * 0.102, z); m.rotation.y = rr(0, 6); m.castShadow = true; g.add(m); } }
    const dieT = [1, 2, 3, 4, 5, 6].map((n) => canvasTex(128, 128, (c) => { c.fillStyle = '#e02a3f'; c.fillRect(0, 0, 128, 128); c.fillStyle = ivory; const P = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [0, 2], [2, 0], [2, 2]], 5: [[0, 0], [0, 2], [2, 0], [2, 2], [1, 1]], 6: [[0, 0], [0, 1], [0, 2], [2, 0], [2, 1], [2, 2]] }[n]; for (const [a, b] of P) { c.beginPath(); c.arc(30 + a * 34, 30 + b * 34, 12, 0, 7); c.fill(); } }));
    for (const [x, z, r, s] of [[-3.1, -11, 0.4, 1.05], [-2.3, -12.6, 1.1, 0.8], [3.0, -9.6, 0.8, 1.0]]) { const d = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), dieT.map((t) => std({ map: t, roughness: 0.15 }))); d.scale.setScalar(s); d.position.set(x, s / 2 - 0.12, z); d.rotation.y = r; d.castShadow = true; g.add(d); }
    // bulbs round an arch, a slow wave of light with no hard switching
    const bg = new THREE.SphereGeometry(0.06, 14, 10), N = 46, bm = new THREE.InstancedMesh(bg, new THREE.MeshBasicMaterial({ toneMapped: false }), N), M = new THREE.Matrix4(), C = new THREE.Color();
    for (let i = 0; i < N; i++) { const a = Math.PI * (i / (N - 1)); bm.setMatrixAt(i, M.makeTranslation(Math.cos(a) * 3.4, 1.5 + Math.sin(a) * 4.3, -(L.length + 2.6))); }
    g.add(bm);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.16, 12, 80, Math.PI), std({ color: '#d9a13a', metalness: 0.95, roughness: 0.25 })); arch.scale.y = 1.265; arch.position.set(0, 1.5, -(L.length + 2.7)); g.add(arch);
    const play = casino(g, { gold, canvasTex, box, glow, pinPath });
    return { bg: '#3a0712', fog: ['#4a0a18', 18, 46], key: ['#ffe3b0', 2.2, [2.6, 7, 2]], hemi: ['#ffd9a8', '#5a1420', 1.05], env: [['#ffe0a0', 6, 6], ['#ff3a50', 1.6, 3], ['#ffbf4a', 2, 4]], exposure: 0.98, motes: 'dust',
      update: (t) => { play(t); wheel.rotation.z = -t * 0.35; for (let i = 0; i < N; i++) { const k = 0.75 + 0.25 * Math.sin(t * 1.4 - i * 0.55); bm.setColorAt(i, C.setRGB(3.2 * k, 2.1 * k, 0.8 * k)); } bm.instanceColor.needsUpdate = true; } };
  },
};

// A bowling pin outline centred on the origin, `h` tall. Shared by the 2D artwork too.
export function pinPath(c, h) {
  const k = h / 100; c.beginPath(); c.moveTo(-7 * k, 50 * k);
  c.bezierCurveTo(-12 * k, 36 * k, -18 * k, 28 * k, -17 * k, 14 * k); c.bezierCurveTo(-16 * k, 0, -7 * k, -10 * k, -6.4 * k, -20 * k);
  c.bezierCurveTo(-6.2 * k, -27 * k, -9.5 * k, -32 * k, -9.5 * k, -39 * k); c.bezierCurveTo(-9.5 * k, -46 * k, -5 * k, -50 * k, 0, -50 * k);
  c.bezierCurveTo(5 * k, -50 * k, 9.5 * k, -46 * k, 9.5 * k, -39 * k); c.bezierCurveTo(9.5 * k, -32 * k, 6.2 * k, -27 * k, 6.4 * k, -20 * k);
  c.bezierCurveTo(7 * k, -10 * k, 16 * k, 0, 17 * k, 14 * k); c.bezierCurveTo(18 * k, 28 * k, 12 * k, 36 * k, 7 * k, 50 * k); c.closePath();
}

{ const kit = { laneKit, dome, glow, box, canvasTex, MAPLE }; Object.assign(build, holidays(kit), travels(kit), wonders(kit)); }
export function buildArena(id, sign) {
  S = 11 + id.length * 7; const g = new THREE.Group(); g.name = `arena-${id}`;
  const rig = build[id](g, sign);
  return { group: g, lamps: g.userData.lamps, ...rig };
}
export { cosmic, neon, pinLine, canvasTex, shader, glow, std, box };
export function envScene(list) {
  const s = new THREE.Scene(); s.background = new THREE.Color('#1a1a1c').multiplyScalar(0.6);
  list.forEach(([c, k, w], i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, i === 0 ? 0.9 : 3), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); if (i === 0) { for (let j = -2; j <= 2; j++) { const q = m.clone(); q.rotation.x = Math.PI / 2; q.position.set(0, 4, j * 2.4); s.add(q); } } else { m.position.set(i % 2 ? -5 : 5, 0.6, i % 2 ? -2 : 1); m.lookAt(0, 0, 0); s.add(m); } });
  return s;
}
