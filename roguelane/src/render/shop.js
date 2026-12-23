// The pro shop: its own little 3D room. Frames, board, rack and shelf are built around wherever the goods stand on screen.
import * as THREE from 'three';
import { envScene, std, neon, pinLine } from './arenas.js';
import { makeBall, makePin } from './materials.js';
import { PIN_COM } from '../lane.js';
import { relief, grain } from './grain.js';
import { BALL } from '../data/balls.js';

// A box with rounded edges: every point of a finely cut cube is pulled onto a ball rolling round the inner box.
class RoundedBoxGeometry extends THREE.BoxGeometry {
  constructor(w, h, d, n, r) {
    const q = n * 2 + 1; super(1, 1, 1, q, q, q); const p = this.attributes.position, m = this.attributes.normal, I = new THREE.Vector3(w / 2 - r, h / 2 - r, d / 2 - r), v = new THREE.Vector3(), s = new THREE.Vector3(), f = new THREE.Vector3(), t = 0.5 / q + 1e-4;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f.fromBufferAttribute(m, i); s.set(Math.sign(v.x), Math.sign(v.y), Math.sign(v.z)); v.set(...['x', 'y', 'z'].map((k) => (f[k] ? f[k] : (Math.abs(v[k]) <= t ? 0 : s[k] * (Math.abs(v[k]) - t) / (0.5 - t))))); for (const k of ['x', 'y', 'z']) if (!f[k] && Math.abs(v[k]) < 1e-3) v[k] = 0; v.normalize(); p.setXYZ(i, s.x * I.x + v.x * r, s.y * I.y + v.y * r, s.z * I.z + v.z * r); m.setXYZ(i, v.x, v.y, v.z); }
  }
}
const Z = 10, HALF = Math.tan(Math.PI / 12) * Z;
export class ShopRoom {
  constructor(stage) {
    const s = this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60); this.exposure = 1.05; this.t = 0; this.mx = 0; this.my = 0;
    s.background = new THREE.Color('#2a1580'); s.environment = stage.pmrem.fromScene(envScene([['#fff0d8', 5, 6], ['#ff4a9c', 2, 3], ['#30c8ff', 2, 3]]), 0.03).texture; s.environmentIntensity = 0.7;
    const key = new THREE.DirectionalLight('#fff0dc', 2.1); key.position.set(-2.5, 6, 7); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -7, right: 7, top: 5, bottom: -5, near: 1, far: 18 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02; key.shadow.radius = 5; s.add(key, new THREE.HemisphereLight('#efe4ff', '#5a34b8', 1.35));
    // painted boards under a row of soft lamps, wooden shelves with real grain, a buttoned velvet back
    const uT = this.uT = { value: 0 }, wood = (p, up) => relief(new THREE.MeshPhysicalMaterial({ roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.2, ...p }), { uT, scale: 1.4, bump: 0.018, far: 60, key: up ? 'woodup' : 'wood', paint: up ? 'vec3 vQ=vW.yxz; float w=texture2D(tN,vec2(vQ.x*.10,(vQ.y+vQ.z)*1.05)).g, v=texture2D(tN,vec2(vQ.x*.31,(vQ.y+vQ.z)*3.6)).g; float ring=.5+.5*sin((w*9.+(vQ.y+vQ.z)*7.)*3.); c*=.58+.36*ring*.6+.5*v; c=mix(c,c*vec3(.62,.42,.30),smoothstep(.62,.72,w)*.55); gH=v*.7+ring*.12;' : 'float w=texture2D(tN,vec2(vW.x*.10,(vW.y+vW.z)*1.05)).g, v=texture2D(tN,vec2(vW.x*.31,(vW.y+vW.z)*3.6)).g; float ring=.5+.5*sin((w*9.+(vW.y+vW.z)*7.)*3.); c*=.58+.36*ring*.6+.5*v; c=mix(c,c*vec3(.62,.42,.30),smoothstep(.62,.72,w)*.55); gH=v*.7+ring*.12;' });
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), relief(std({ color: '#6a3fe0', roughness: 0.6 }), { uT, scale: 1.1, bump: 0.05, far: 60, key: 'boards', paint: 'float q=vW.x/.52, i=floor(q), f=fract(q), w=texture2D(tN,vec2((vW.x+rnd(vec2(i,1.))*9.)*.9,vW.y*.07+rnd(vec2(i,2.)))).g; float gap=smoothstep(.0,.035,min(f,1.-f)); c*=(.55+.55*rnd(vec2(i,3.)))*(.55+.8*w)*(.25+.75*gap); c=mix(c,vec3(.30,.10,.42),smoothstep(.62,.75,w)*.35); gH=gap*.7+w*.5;', lit: 'float l=0.; for(int k=-3;k<4;k++){ float d=3.9-vW.y; l+=smoothstep(.55+d*.34,.0,abs(vW.x-float(k)*2.6))*smoothstep(7.,0.,d); } e+=(c*2.6+vec3(.10,.03,.08))*vec3(1.,.62,.82)*l*.62+c*.10;' })); wall.position.z = -1.5; s.add(wall);
    this.dyn = new THREE.Group(); s.add(this.dyn); this.bulbM = new THREE.MeshBasicMaterial({ toneMapped: false }); this.bulbG = new THREE.SphereGeometry(0.05, 12, 8);
    this.plankM = wood({ color: '#e8a458' }); this.railM = new THREE.MeshPhysicalMaterial({ color: '#ff2f55', roughness: 0.25, clearcoat: 1 }); this.steel = std({ color: '#e6ebf5', metalness: 0.95, roughness: 0.2 });
    this.goldM = new THREE.MeshPhysicalMaterial({ color: '#ffb526', metalness: 0.35, roughness: 0.28, clearcoat: 1, emissive: '#7a3d00', emissiveIntensity: 0.55 });
    this.sign = this.makeSign(); this.lampM = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.5, 1.7) });
    this.woodM = wood({ color: '#a9552a', roughness: 0.3 }); this.woodUp = wood({ color: '#a9552a', roughness: 0.3 }, true); this.brassM = new THREE.MeshPhysicalMaterial({ color: '#f2b53c', metalness: 0.62, roughness: 0.24, clearcoat: 0.6, emissive: '#6b3600', emissiveIntensity: 0.5 }); this.panelM = std({ color: '#4a1fb0', roughness: 0.45 });
    this.bayM = new THREE.ShaderMaterial({ uniforms: { uS: { value: new THREE.Vector2(1, 1) }, tN: { value: grain() } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform vec2 uS; uniform sampler2D tN; void main(){ vec2 p=u*uS; float n=max(1.,floor(uS.x/.13)), f=fract(u.x*n)*2.-1., flute=sqrt(max(0.,1.-f*f*.92)); float d=uS.y-p.y; float lamp=1.25*exp(-d*1.3)+.42, scallop=.82+.18*cos((u.x*max(1.,floor(uS.x/.9)))*6.2832); float ao=smoothstep(0.,.22,p.x)*smoothstep(0.,.22,uS.x-p.x)*(.55+.45*smoothstep(0.,.16,p.y)); vec3 c=mix(vec3(.085,.022,.27),vec3(.30,.085,.66),flute)*(.9+.2*texture2D(tN,p*.7).g); c*=lamp*scallop*(.42+.58*ao); c+=vec3(.60,.26,.08)*exp(-d*3.4)*flute*.34; gl_FragColor=vec4(c,1.); }' });
    this.slateM = std({ color: '#1c6a4c', roughness: 0.92 });
    this.matM = std({ color: '#fff0d6', roughness: 0.9 });
    // flames that lick up from behind the best thing in stock
    this.fire = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { uT, tN: { value: grain() }, uH: { value: new THREE.Vector2(0.5, 0.7) }, uK: { value: 0 } }, transparent: true, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform vec2 uH; uniform float uT,uK; uniform sampler2D tN; void main(){ vec2 p=(u-vec2(.5,.36))*vec2(uH.x*3.2,uH.y*3.2); float a=texture2D(tN,vec2(p.x*.42,p.y*.15-uT*.26)).g, b=texture2D(tN,vec2(p.x*1.1+.4,p.y*.38-uT*.58)).g, n=smoothstep(.22,.80,a*.6+b*.4); float up=smoothstep(-uH.y,uH.y*1.1,p.y); vec2 q=abs(p+vec2((a-.5)*.34*up,0.))-uH; float d=length(max(q,0.))+min(max(q.x,q.y),0.); float reach=(.07+.62*up*up)*uH.x*2.; float k=clamp(n*1.45-d/reach*1.15-.08,0.,1.)*uK; vec3 c=mix(vec3(.80,.03,.02),vec3(1.15,.20,.015),smoothstep(.04,.40,k)); c=mix(c,vec3(1.35,.62,.07),smoothstep(.42,.95,k)); gl_FragColor=vec4(c,smoothstep(.01,.22,k)); }' })); this.fire.position.z = 0.42; this.fire.renderOrder = 6; this.fire.visible = false; s.add(this.fire);
  }
  makeSign() {
    const g = new THREE.Group(), c = document.createElement('canvas'); c.width = 1024; c.height = 300; const x = c.getContext('2d'); x.font = '190px Shrikhand'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; for (const [w, col, b] of [[26, '#ff2f55', 60], [12, '#ff7aa0', 24], [0, '#fff', 0]]) { x.shadowColor = '#ff2f55'; x.shadowBlur = b; if (w) { x.strokeStyle = col; x.lineWidth = w; x.strokeText('Pro Shop', 512, 160); } else { x.fillStyle = col; x.fillText('Pro Shop', 512, 160); } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, color: new THREE.Color(1.5, 1.5, 1.5) })); g.add(m);
    for (const s of [-1, 1]) { const n = neon(pinLine(1.05), s < 0 ? '#ffd52e' : '#19d3ff', 0.03, true); n.position.set(s * 2.05, -0.52, 0); n.rotation.z = -s * 0.12; g.add(n); } this.scene.add(g); g.position.z = -1.2; return g;
  }
  start() { for (const o of this.dyn.children) if (o.geometry !== this.bulbG) o.geometry?.dispose(); this.dyn.clear(); this.lines = []; }
  put(geo, m, x, y, z, shade = true) { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = shade; this.dyn.add(q); return q; }
  // a board with softened edges, so every edge catches the light
  bar(w, h, d, m, x, y, z, r = 0.018) { return this.put(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), m, x, y, z); }
  // the back of a bay: fluted panels, lit from a lamp strip along its top
  flutes(w, h, x, y, z) { const m = this.bayM.clone(); m.uniforms.uS.value = new THREE.Vector2(w, h); this.put(new THREE.PlaneGeometry(w, h), m, x, y, z, false); }
  bay(x0, x1, y0, y1, z = -0.62) { const w = x1 - x0, h = y1 - y0; this.flutes(w, h, (x0 + x1) / 2, (y0 + y1) / 2, z); this.bar(w - 0.12, 0.05, 0.1, this.brassM, (x0 + x1) / 2, y1 - 0.03, 0.2); this.put(new RoundedBoxGeometry(w - 0.2, 0.022, 0.05, 2, 0.01), this.lampM, (x0 + x1) / 2, y1 - 0.062, 0.2, false); }
  // One fitted cabinet: a sign beam, two columns of lit bays and, when there is room, a middle column for the till. Numbers are screen pixels; a slot is where one thing stands: middle x, feet y, width and height.
  layout({ W, H, top, zones, counter, cols, shelf, floor, sign, tag }) {
    const k = JSON.stringify([W, H, top, zones, counter, cols, shelf, floor, sign], (_, n) => (typeof n === 'number' ? Math.round(n) : n)); if (k === this.k) return; this.k = k; this.camera.aspect = W / H; this.camera.updateProjectionMatrix(); this.start();
    const U = 2 * HALF / H, X = (p) => (p - W / 2) * U, Y = (p) => (H / 2 - p) * U, zone = (n) => zones[n].map((q) => ({ x: X(q.x), y: Y(q.y), w: q.w * U, h: q.h * U, kind: q.kind })), B = this.brassM, wd = this.woodM, bar = (...a) => this.bar(...a);
    const L = cols.l.map(X), M = cols.m?.map(X), R = cols.r.map(X), yT = Y(top), yS = Y(shelf), yF = Y(floor), cy = Y(counter), lip = tag * U, P = 0.15, x0 = L[0], x1 = R[1], mid = (x0 + x1) / 2, full = x1 - x0;
    // bays
    this.bay(x0, x1, yS, yT); for (const [a, b] of [L, ...(M ? [M] : []), R]) this.bay(a, b, yF, yS - lip);
    // uprights with brass caps and feet
    const posts = [x0, ...(M ? [L[1], R[0]] : [L[1]]), x1]; for (const x of posts) { const t = x === x0 || x === x1 ? yT : yS - lip; bar(P, t - cy + 0.1, 0.8, this.woodUp, x, (t + cy) / 2, -0.16, 0.03); bar(0.035, t - cy - 0.1, 0.02, B, x, (t + cy) / 2, 0.25, 0.008); for (const y of [t - 0.05, yF - lip / 2]) bar(P + 0.05, 0.05, 0.86, B, x, y, -0.15); }
    // shelves: a thick board, a lamp strip under it, a brass line along the front
    for (const [a, b, y] of [[x0, x1, yS], [...L, yF], [...R, yF]]) { const w = b - a, m = (a + b) / 2; bar(w, lip, 0.86, wd, m, y - lip / 2, -0.12, 0.02); bar(w, 0.024, 0.03, B, m, y - 0.02, 0.315, 0.008); bar(w, 0.024, 0.03, B, m, y - lip + 0.02, 0.315, 0.008); }
    if (M) { const w = M[1] - M[0]; bar(w, lip, 0.86, wd, (M[0] + M[1]) / 2, yF - lip / 2, -0.12, 0.02); bar(w, 0.024, 0.03, B, (M[0] + M[1]) / 2, yF - 0.02, 0.315, 0.008); bar(w, 0.024, 0.03, B, (M[0] + M[1]) / 2, yF - lip + 0.02, 0.315, 0.008); }
    // the base under the shelves: recessed panels
    { const yb = yF - lip, h = yb - cy; if (h > 0.06) { bar(full, h, 0.7, wd, mid, (yb + cy) / 2, -0.12, 0.02); if (h > 0.25) for (const [a, b] of [L, ...(M ? [M] : []), R]) { const n = Math.max(1, Math.round((b - a) / 1.3)), w = (b - a) / n; for (let q = 0; q < n; q++) { const x = a + w * (q + 0.5); bar(w - 0.18, h - 0.14, 0.03, B, x, (yb + cy) / 2, 0.23); this.flutes(w - 0.21, h - 0.17, x, (yb + cy) / 2, 0.25); } } } }
    // the beam on top with the sign
    { const yb = yT, yt = sign ? Y(sign.top) : yT + 0.2, h = yt - yb; bar(full + 0.34, h, 0.95, wd, mid, yb + h / 2, -0.1, 0.03); for (const y of [yb + 0.02, yt - 0.02]) bar(full + 0.4, 0.05, 1.02, B, mid, y, -0.1); if (sign) { bar(full * 0.985, h - 0.16, 0.03, this.panelM, mid, yb + h / 2, 0.375); } }
    // the shelf that rotates: each place is dressed for what stands there
    for (const q of zone('shelf')) {
      if (q.kind === 'lane' || q.kind === 'rack') { const m = q.w * 0.07, w = q.w + m, h = q.h + m * 0.6, y = q.y + h / 2, t = 0.045; for (const v of [-1, 1]) { bar(w + t * 2, t, 0.08, B, q.x, y + v * h / 2, -0.02); bar(t, h, 0.08, B, q.x + v * (w + t) / 2, y, -0.02); } this.put(new THREE.PlaneGeometry(w, h), this.matM, q.x, y, -0.05, false); }
      else if (q.kind === 'play') { const y = q.y + q.h * 0.92, r = this.put(new THREE.CapsuleGeometry(0.018, q.w * 1.05, 6, 14), B, q.x, y, 0.02); r.rotation.z = Math.PI / 2; for (const v of [-1, 1]) { bar(0.03, y - q.y, 0.03, B, q.x + v * q.w * 0.54, (y + q.y) / 2, -0.08, 0.012); bar(0.055, 0.12, 0.05, this.railM, q.x + v * q.w * 0.24, y - 0.03, 0.04, 0.012); } }
      else { const r = q.w * 0.36, c = (a, b, h, m, y) => this.put(new THREE.CylinderGeometry(a, b, h, 48), m, q.x, y, -0.05); c(r, r * 1.12, 0.05, B, q.y + 0.025); }
    }
    // pins at both ends of it
    if (M) { const q = zone('shelf'), k = q[0].h * 0.72 / 0.381, off = Math.min((q[0].x - q[0].w / 2 - x0) / 2, q[0].w * 0.7); if (off > q[0].w * 0.24) for (const [v, type] of [[-1, 'plain'], [1, 'gold']]) { const p = makePin(type); p.scale.setScalar(k); p.position.set(v < 0 ? x0 + off : x1 - off, yS + PIN_COM * k, -0.2); p.traverse((o) => { o.castShadow = true; }); this.dyn.add(p); } }
    // the lessons hang on the coach's chalkboard
    { const l = zone('up'), t = 0.05, x = (l[0].x + l[1].x) / 2, w = l[1].x - l[0].x + l[0].w * 1.13, y = yF + 0.03, h = l[0].h * 1.05; this.put(new THREE.PlaneGeometry(w, h), this.slateM, x, y + h / 2, -0.3, false); for (const v of [-1, 1]) { bar(w + t * 2, t, 0.07, this.plankM, x, y + h / 2 + v * h / 2, -0.28); bar(t, h, 0.07, this.plankM, x + v * (w + t) / 2, y + h / 2, -0.28); } }
    // the counter in front
    bar(30, 0.13, 2, wd, 0, cy - 0.065, 0.2, 0.04); bar(30, 0.03, 0.03, B, 0, cy - 0.065, 1.21, 0.01); this.put(new THREE.PlaneGeometry(30, 3), this.panelM, 0, cy - 1.63, 1.18); this.lights();
    this.sign.visible = !!sign; if (sign) { this.sign.position.set(X(sign.x) * 0.957, Y(sign.y) * 0.957, 0.43); this.sign.scale.setScalar(sign.w * U / 4.9 * 0.957); }
  }
  lights() {
    const n = this.lines.reduce((a, [p, q]) => a + Math.max(1, Math.floor((q - p) / 0.22)) + 1, 0); this.bulbs = new THREE.InstancedMesh(this.bulbG, this.bulbM, Math.max(1, n)); let i = 0; const M = new THREE.Matrix4(); for (const [p, q, y, z] of this.lines) { const c = Math.max(1, Math.floor((q - p) / 0.22)); for (let j = 0; j <= c; j++) this.bulbs.setMatrixAt(i++, M.makeTranslation(p + (q - p) * j / c, y, z)); } this.bulbs.count = i; this.dyn.add(this.bulbs);
  }
  // The loading picture: the ball return running along the wall. Its rails sit a quarter of the way up.
  rail() {
    this.start(); this.camera.aspect = innerWidth / innerHeight; this.camera.updateProjectionMatrix(); this.sign.visible = false; const y = -HALF + 0.255 * 2 * HALF, B = this.brassM; for (const z of [0.16, -0.16]) { const r = this.put(new THREE.CapsuleGeometry(0.045, 24, 8, 20), this.steel, 0, y - 0.045, z); r.rotation.z = Math.PI / 2; }
    this.bar(24, 0.09, 0.9, this.woodM, 0, y - 0.2, 0); this.bar(24, 0.03, 0.03, B, 0, y - 0.2, 0.46, 0.01); for (let x = -9; x <= 9; x += 1.5) this.bar(0.07, 0.16, 0.44, B, x, y - 0.12, 0); this.bar(24, 3.2, 0.7, this.woodM, 0, y - 1.85, -0.1); for (let x = -9; x <= 9; x += 1.5) { this.bar(1.3, 0.84, 0.03, B, x + 0.75, y - 0.76, 0.25); this.flutes(1.24, 0.78, x + 0.75, y - 0.76, 0.268); } this.lines.push([-8, 8, y - 0.2, 0.5]); this.lights();
  }
  point(px, py) { this.mx = px / innerWidth - 0.5; this.my = py / innerHeight - 0.5; }
  update(dt) {
    this.t += dt; this.uT.value = this.t; const c = this.camera; c.position.x += (this.mx * 0.5 - c.position.x) * Math.min(1, dt * 4); c.position.y += (-this.my * 0.3 - c.position.y) * Math.min(1, dt * 4); c.position.z = Z; c.lookAt(0, 0, 0); if (!this.bulbs) return;
    const C = this.C ??= new THREE.Color(), cs = this.cs ??= ['#ffd98a', '#ff6a9a', '#8fe0ff'].map((x) => new THREE.Color(x)); for (let i = 0; i < this.bulbs.count; i++) this.bulbs.setColorAt(i, C.copy(cs[i % 3]).multiplyScalar(1.55 + 0.75 * Math.sin(this.t * 1.5 - i * 0.42))); if (this.bulbs.count) this.bulbs.instanceColor.needsUpdate = true;
    const F = this.fire, U = 2 * HALF / innerHeight * (Z - 0.42) / Z, o = this.hot, k = F.material.uniforms; k.uK.value += ((o ? 1 : 0) - k.uK.value) * Math.min(1, dt * 3); F.visible = !!o; if (o) { const w = o.w * U, h = o.h * U; F.position.set((o.x - innerWidth / 2) * U + c.position.x * 0.042, (innerHeight / 2 - o.y) * U + h * 0.224 + c.position.y * 0.042, 0.42); F.scale.set(w * 1.6, h * 1.6, 1); k.uH.value.set(0.5 * w / h, 0.5); }
  }
}
