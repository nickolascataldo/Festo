// Renderer, cameras, mirror reflection, post, and the live view of a LaneSim.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { Tricks } from './tricks.js';
import { Movers } from './movers.js';
import { Gadgets } from './gadgets.js';
import { LANE, FANS, PIN_COM, spotPos, BALL_R, floorAt, gateX } from '../lane.js';
import { buildArena, envScene, cushionHit, cushionRest } from './arenas.js';
import { makeBall, makePin, pinMaterial, reflect, oil, time, heatBall } from './materials.js';
import { Fx } from './fx.js';
import { Fan } from './fan.js';
import { NOISE } from './glsl.js';
import { sampler } from './props.js';
import { Word } from './letters.js';
import { BALL } from '../data/balls.js';
import { SWEEP_TIME } from '../physics.js';

const DECK = new THREE.Vector3(0, 0.18, -(LANE.length + 0.4));
const Grade = {
  uniforms: { tDiffuse: { value: null }, uV: { value: 0.32 }, uHit: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) } },
  vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'varying vec2 u; uniform sampler2D tDiffuse; uniform float uV,uHit; uniform vec3 uTint; void main(){ vec2 d=u-.5; float r=dot(d,d); vec2 o=d*r*uHit*.05; vec3 c=vec3(texture2D(tDiffuse,u-o).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u+o).b); c*=1.-uV*smoothstep(.12,.62,r); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.1); gl_FragColor=vec4(c*uTint,1.); }',
};

// One invalid pixel would be smeared over the whole picture by the bloom, so it is removed first.
const Clean = { uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D tDiffuse; void main(){ vec4 c=texture2D(tDiffuse,u); if(any(isnan(c))||any(isinf(c))) c=vec4(0.,0.,0.,1.); gl_FragColor=vec4(clamp(c.rgb,0.,24.),1.); }' };

const chan = new MessageChannel(), waiting = []; chan.port1.onmessage = () => waiting.shift()?.();
const breathe = () => new Promise((f) => { waiting.push(f); chan.port2.postMessage(0); });   // lets the page draw and answer taps between two pieces of work

export class Stage {
  constructor(canvas) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.info.autoReset = false; r.debug.checkShaderErrors = false;   // asking the driver for its error log makes it wait for every shader in turn
    this.touch = matchMedia?.('(pointer: coarse)').matches ?? false; this.lite = this.touch; this.busyN = 0; this.sent = new WeakSet(); this.mirrorT = 1;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(26, 1, 0.25, 220);
    this.cam = { p: new THREE.Vector3(0, 1.5, 4.8), t: new THREE.Vector3(0, 0.4, -9), f: 26, vp: new THREE.Vector3(), vt: new THREE.Vector3(), vf: 0 };
    this.mode = 'aim'; this.trauma = 0; this.shakeK = 1; this.hit = 0; this.t = 0; this.punch = 0;
    this.key = new THREE.DirectionalLight('#fff', 2); this.key.castShadow = true; this.key.shadow.mapSize.set(this.touch ? 512 : 1024, this.touch ? 2048 : 4096);
    const sc = this.key.shadow.camera; sc.left = -2.2; sc.right = 2.2; sc.top = 11; sc.bottom = -11; sc.near = 0.5; sc.far = 24; this.key.shadow.bias = -0.0004; this.key.shadow.normalBias = 0.012; this.key.shadow.radius = 3;
    this.key.target.position.set(0, 0, -7.2); this.scene.add(this.key, this.key.target);
    this.hemi = new THREE.HemisphereLight('#fff', '#444', 1); this.scene.add(this.hemi);
    this.pmrem = new THREE.PMREMGenerator(r); this.arenas = {};
    this.signC = document.createElement('canvas'); this.signC.width = 1200; this.signC.height = 440;
    this.sign = new THREE.CanvasTexture(this.signC); this.sign.colorSpace = THREE.SRGBColorSpace; this.sign.anisotropy = 8;
    // oil film the ball wipes a track through
    this.oilC = document.createElement('canvas'); this.oilC.width = 128; this.oilC.height = 1024; this.oilG = this.oilC.getContext('2d'); this.oilT = new THREE.CanvasTexture(this.oilC); this.oilT.flipY = false; oil.tex.value = this.oilT; this.freshOil();
    this.mirrorRT = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType }); reflect.tex.value = this.mirrorRT.texture; this.mcam = new THREE.PerspectiveCamera();
    const rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(r, rt); this.composer.addPass(this.pass = new RenderPass(this.scene, this.camera)); this.composer.addPass(new ShaderPass(Clean));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.13, 0.5, 1.5); this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass()); this.grade = new ShaderPass(Grade); this.composer.addPass(this.grade);
    this.fx = new Fx(this.scene); this.showLight = new THREE.PointLight('#fff', 0, 12, 1.2); this.showLight.position.set(0, 2.7, -12.4); this.scene.add(this.showLight);
    this.world = new THREE.Group(); this.scene.add(this.world);
    this.pinViews = new Map(); this.ballViews = new Map();
    this.buildAim(); this.buildSpots(); this.extras = new THREE.Group(); this.scene.add(this.extras);
    this.quality = 1; this.slowFrames = 0;
    this.resize();
  }

  // --- look -------------------------------------------------------------------------------------------------
  setArena(id) {
    if (this.arena?.id === id) return;
    if (this.arena) this.world.remove(this.arena.group);
    if (!this.arenas[id]) { const a = buildArena(id, this.sign); a.id = id; const es = envScene(a.env); a.envMap = this.pmrem.fromScene(es, 0.03).texture; a.bake?.(this.renderer); this.arenas[id] = a; }
    this.dressKey = null; const a = this.arena = this.arenas[id]; this.world.add(a.group); this.rig = { key: a.key[1], hemi: a.hemi[2] };
    this.scene.background = new THREE.Color(a.bg); this.scene.fog = a.fog ? new THREE.Fog(a.fog[0], a.fog[1], a.fog[2]) : null;
    this.scene.environment = a.envMap; this.scene.environmentIntensity = 0.75;
    this.key.color.set(a.key[0]); this.key.intensity = a.key[1]; this.key.position.set(a.key[2][0], a.key[2][1], a.key[2][2] - 7.2);
    this.hemi.color.set(a.hemi[0]); this.hemi.groundColor.set(a.hemi[1]); this.hemi.intensity = a.hemi[2];
    this.fx.setMotes(a.motes ?? null);
  }
  paintSign(draw) { const c = document.createElement('canvas'); c.width = 1200; c.height = 440; const n = this.signNo = (this.signNo ?? 0) + 1; draw(c.getContext('2d'), 1200, 440, () => { if (n !== this.signNo) return; this.signC.getContext('2d').drawImage(c, 0, 0); this.sign.needsUpdate = true; }); }
  freshOil() { this.oilG.fillStyle = '#000'; this.oilG.fillRect(0, 0, 128, 1024); this.oilT.needsUpdate = true; }

  resize() {
    const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, 2, Math.sqrt((this.touch ? 1.05e6 : 2.6e6) / (w * h))) * this.quality;   // a fixed number of pixels, however sharp the screen is
    this.w = w; this.h = h; this.renderer.setPixelRatio(pr); this.renderer.setSize(w, h, false); this.composer.setPixelRatio(pr); this.composer.setSize(w, h);
    const k = 0.5; this.mirrorRT.setSize(Math.max(64, w * pr * k | 0), Math.max(64, h * pr * k | 0)); this.bloom.setSize(w * pr * 0.5, h * pr * 0.5);
    this.camera.aspect = w / h; this.inset = -1; this.camera.updateProjectionMatrix(); this.onSize?.();
  }
  // The side panel takes `px` off the left, so the picture is centred in what is left.
  setInset(px) { if (px === this.inset) return; this.inset = px; this.camera.setViewOffset(this.w, this.h, -px / 2, 0, this.w, this.h); this.onSize?.(); }
  // Hold a smooth frame rate. First the floor's reflection is redrawn less often, then the picture gets fewer pixels.
  // If fewer pixels did not help, the graphics card was not the slow part, so the sharp picture comes back and stays.
  adapt(dt) {
    if (dt > 0.1 || this.covered || this.busyN) return; const T = this.trial;
    if (T) { T.n++; T.sum += dt; if (T.n < 50) return; this.trial = null; if (T.sum / T.n > T.was * 0.93) { this.quality = T.from; this.settled = true; this.resize(); } return; }
    this.avg = (this.avg ?? dt) * 0.95 + dt * 0.05; if (dt > 0.022) this.slowFrames++; else this.slowFrames = Math.max(0, this.slowFrames - 0.6);
    if (this.slowFrames < 30) return; this.slowFrames = 0; if (!this.lite) { this.lite = true; return; } if (this.settled || this.quality <= 0.6) return;
    this.trial = { n: 0, sum: 0, was: this.avg, from: this.quality }; this.quality -= 0.2; this.resize();
  }

  // --- camera -----------------------------------------------------------------------------------------------
  goal() {
    const a = (this.w - Math.max(0, this.inset)) / this.h, tall = Math.max(0, 1 - a), g = { p: new THREE.Vector3(), t: new THREE.Vector3(), f: 26 };
    if (this.mode === 'aim') {
      // Pitch and zoom so the ball always sits just above the tray and the pins just below the scoreboard, whatever the window shape.
      const X = this.extra ?? 0, py = 1.75 + tall * 0.35, k = 1 - 2 * ((this.floorPx ?? 100) + 62) / this.h; let half = 0.17, d = 7.4;
      for (let i = 0; i < 5; i++) { d = Math.max(7.4 - tall * 2, 1.9 / (2 * half * a)); const sign = (this.topPx ?? 0) + 8 + 1.56 * this.h / (2 * half * (d + 15.8 + X)), kp = 1 - 2 * Math.max((this.headPx ?? 100) + 66, sign) / this.h; const sep = Math.atan((py - 0.1) / d) - Math.atan((py - 0.42) / (d + 15.8 + X)); half = THREE.MathUtils.clamp(Math.tan(sep) / Math.max(0.2, k + kp), 0.1, 0.42); }
      g.f = Math.atan(half) * 360 / Math.PI;
      const x = (this.aimX ?? 0) * 0.35, pitch = Math.atan((py - 0.1) / d) - Math.atan(k * half); g.p.set(x, py, d + X); g.t.set(x * 0.3, py - Math.tan(pitch) * (d + 9), X - 9);
    } else if (this.mode === 'title') { const s = Math.sin(this.t * 0.16); g.f = 34 + tall * 18; g.p.set(1.3 * s, 0.6, -LANE.length + 3.5 + tall); g.t.set(0.1 * s, 0.66 + tall * 0.1, -(LANE.length + 0.3)); }
    else if (this.mode === 'intro') { const s = Math.sin(this.t * 0.22); g.f = 44 + tall * 16; g.p.set(0.5 * s, 1.5, -LANE.length + 6.2); g.t.set(0.05 * s, 1.15 + tall * 0.1, -LANE.length - 0.6); }        // low and wide behind the logo
    else if (this.mode === 'board') { const s = Math.sin(this.t * 0.2); g.f = 40 + tall * 14; g.p.set(0.8 * s, 1.9, 1.5); g.t.set(0.1 * s, 0.9, -LANE.length); }
    else if (this.mode === 'fly') { const k = Math.min(1, (this.flyT ?? 0) / 1.35), e = k * k * (3 - 2 * k), s = Math.sin(e * Math.PI); g.f = 54 + tall * 14 - e * 12; g.p.set(0.45 * s, 1.75 - 0.75 * e, 1.8 + (this.extra ?? 0) - (13.2 + (this.extra ?? 0)) * e); g.t.set(-0.3 * s, 1.95 - 1.75 * e, g.p.z - 7); }   // a swoop down the room at the start of a frame
    else if (this.mode === 'roll') {
      const b = this.focus ?? DECK, z = Math.max(b.z + 2.5, -LANE.length + 2.75), near = THREE.MathUtils.smoothstep(-b.z, 6, 13.5);
      g.f = 34 + tall * 14; g.p.set(b.x * 0.4 * (1 - near), 0.95 + near * 0.2, z); g.t.set(b.x * 0.35 * (1 - near), 0.12 + near * 0.12, Math.max(z - 4.6, DECK.z)); if (near > 0.9) g.t.copy(DECK);
    } else if (this.mode === 'crash') {
      const o = (this.crashT ?? 0), k = this.tense ?? 0, w = this.tenseAt; g.f = 32 + tall * 15; g.p.set(0.42 * Math.sin(o * 0.5 + 0.5), 1.12, -LANE.length + 2.45 + tall * 0.6); g.t.set(0, 0.3 + tall * 0.12, DECK.z - 0.25);
      if (k > 0.01 && w) { g.p.lerp(new THREE.Vector3(w.x * 0.45 + 0.35 * Math.sign(w.x || 1), 0.5, w.z + 1.75), k); g.t.lerp(new THREE.Vector3(w.x, 0.2, w.z), k); g.f += (27 + tall * 9 - g.f) * k; }   // one pin left: lean right in
    } else if (this.mode === 'show' && this.act) { const c = this.act.cam; g.p.set(c.p[0], c.p[1], c.p[2]); g.t.set(c.t[0], c.t[1], c.t[2]); g.f = c.f; }
    else if (this.mode === 'pit') { const s = Math.sin(this.t * 0.6); g.f = 36 + tall * 14; g.p.set(0.35 * s, 0.98, -LANE.length + 1.55 + tall * 0.5); g.t.set(0.05 * s, 0.12 + tall * 0.06, -LANE.length - 1.75); }

    return g;
  }
  cut() { const g = this.goal(); this.cam.p.copy(g.p); this.cam.t.copy(g.t); this.cam.f = g.f; this.cam.vp.set(0, 0, 0); this.cam.vt.set(0, 0, 0); this.cam.vf = 0; }
  moveCamera(dt) {
    this.flyT = this.mode === 'fly' ? (this.flyT ?? 0) + dt : 0;
    const g = this.goal(), c = this.cam, stiff = { roll: 46, fly: 60, crash: 22, aim: 20, title: 8, intro: 7, board: 7, show: this.act?.cam.stiff ?? 34, pit: 26 }[this.mode] ?? 20, damp = 2 * Math.sqrt(stiff), n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n;
    for (let i = 0; i < n; i++) { for (const [x, v, q] of [[c.p, c.vp, g.p], [c.t, c.vt, g.t]]) for (const k of ['x', 'y', 'z']) { v[k] += ((q[k] - x[k]) * stiff - v[k] * damp) * h; x[k] += v[k] * h; } c.vf += ((g.f - c.f) * stiff - c.vf * damp) * h; c.f += c.vf * h; }
    this.trauma = Math.max(0, this.trauma - dt * 1.7); const s = this.trauma ** 2 * 0.05 * this.shakeK, t = this.t * 38;
    this.camera.position.set(c.p.x + Math.sin(t * 1.1) * s, c.p.y + Math.sin(t * 1.37 + 1) * s, c.p.z);
    this.camera.lookAt(c.t.x + Math.sin(t * 0.9 + 2) * s * 1.6, c.t.y + Math.cos(t * 1.21) * s * 1.6, c.t.z); this.camera.rotateZ(Math.sin(t) * s * 0.25);
    this.punch *= Math.exp(-dt * 8); const f = c.f - this.punch * 1.6; if (Math.abs(this.camera.fov - f) > 0.001) { this.camera.fov = f; this.camera.updateProjectionMatrix(); }
  }
  shake(k) { this.trauma = Math.min(1, this.trauma + k); }

  // --- aiming -----------------------------------------------------------------------------------------------
  buildAim() {
    this.aim = new THREE.Group(); this.scene.add(this.aim); const n = this.aimN = 220;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('aU', new THREE.BufferAttribute(new Float32Array(n * 4), 2)); const idx = []; for (let i = 0; i < n - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(idx);
    this.aimLine = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: time, uEnd: { value: 1 }, uHead: { value: 1 }, uC: { value: new THREE.Color('#fff4dc') }, uP: { value: 0 } }, vertexShader: 'attribute vec2 aU; varying vec2 u; void main(){ u=aU; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec2 u; uniform float uT,uP,uEnd,uHead; uniform vec3 uC; float arrow(vec2 p,float g){ float t=uEnd-p.x; float w=t<uHead?.155*max(t,0.)/uHead:.05; return w+g-abs(p.y); } void main(){ float f=fwidth(u.y)*1.2+.0008; float o=arrow(u-vec2(.03,0.),.016), i=arrow(u,0.); if(u.x>uEnd-uHead-.022&&u.x<uEnd-uHead) o=max(o,.171-abs(u.y)); float ao=smoothstep(0.,f,o), ai=smoothstep(0.,f,i); float d=fract(u.x*1.6+abs(u.y)*2.4-uT*(.5+uP*1.6)); float s=smoothstep(.46,.5,d)*smoothstep(1.,.96,d); vec3 c=mix(vec3(.082,.039,.22),mix(uC,uC*.74,s),ai); float a=ao*smoothstep(.12,.42,u.x); if(a<.01) discard; gl_FragColor=vec4(c,a*.96); }' }));
    this.aimLine.frustumCulled = false; this.aimLine.userData.floor = true; this.aimLine.renderOrder = 5; this.aim.add(this.aimLine);
    this.aim.visible = false;
  }
  // A fat painted arrow that follows the ball's real path for `len` metres.
  setAim(path, { len, color, power }) {
    const p = this.aimLine.geometry.attributes.position, u = this.aimLine.geometry.attributes.aU, X = path[0].z, m = path.length, end = Math.min(len, X - path[m - 1].z), head = Math.min(end * 0.4, 1.0), N = this.aimN; let k = 0;
    for (let i = 0; i < N; i++) { const s = 0.1 + (end - 0.06) * i / (N - 1); while (k < m - 2 && X - path[k + 1].z < s) k++; const a = path[k], b = path[k + 1], t = Math.min(1, Math.max(0, (s - X + a.z) / Math.max(1e-6, a.z - b.z))), x = a.x + (b.x - a.x) * t, w = 0.18; p.setXYZ(i * 2, x - w, 0.009, X - s); p.setXYZ(i * 2 + 1, x + w, 0.009, X - s); u.setXY(i * 2, s, -w); u.setXY(i * 2 + 1, s, w); }
    p.needsUpdate = u.needsUpdate = true; const un = this.aimLine.material.uniforms; un.uP.value = power; un.uEnd.value = end; un.uHead.value = head; un.uC.value.set(color); this.aim.visible = true;
  }

  // --- rack editing spots -----------------------------------------------------------------------------------
  buildSpots() {
    this.spots = new THREE.Group(); this.spots.visible = false; this.scene.add(this.spots); this.spotList = [];
    const g = new THREE.RingGeometry(0.075, 0.098, 40);
    for (let s = 1; s <= 15; s++) { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ffd25e', transparent: true, opacity: 0.9, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.userData = { spot: s, floor: true }; this.spots.add(m); this.spotList.push(m); }
  }
  showSpots(on, rack = {}, spread = 1, hover = 0) {
    this.spots.visible = on; if (!on) return;
    for (const m of this.spotList) { const s = m.userData.spot, p = spotPos(s, spread); m.visible = !!rack[s]; m.position.set(p.x, 0.006, p.z); const h = s === hover, k = h ? 1.35 : 1 + 0.07 * Math.sin(this.t * 5 + s); m.scale.setScalar(k); m.material.color.set(h ? '#ffffff' : '#ffd25e').multiplyScalar(h ? 2.2 : 1.3); }
  }
  // Which rack spot is under the pointer? Tests the standing pin's column as well as the ring.
  pickSpot(px, py, rack, spread = 1) {
    let best = 0, bd = 46; const v = new THREE.Vector3();
    for (const s of Object.keys(rack)) { const p = spotPos(+s, spread); for (const y of [0.02, 0.16, 0.3]) { v.set(p.x, y, p.z).project(this.camera); const d = Math.hypot((v.x * 0.5 + 0.5) * this.w - px, (0.5 - v.y * 0.5) * this.h - py); if (d < bd) { bd = d; best = +s; } } }
    return best;
  }
  project(x, y, z) { const v = this._v ??= new THREE.Vector3(); v.set(x, y, z).project(this.camera); return { x: (v.x * 0.5 + 0.5) * this.w, y: (0.5 - v.y * 0.5) * this.h, ok: v.z < 1 }; }

  // --- showing a simulation ---------------------------------------------------------------------------------
  // Views are matched by pin id so pins persist between throws instead of popping.
  attach(sim, { drop = false } = {}) {
    this.sim = sim; const keep = new Set(); this.act?.end();
    for (const v of this.junk ?? []) if (!sim.junk.some((j) => j.tag === v)) this.scene.remove(v.m);   // pins already lying in the pit
    this.junk = sim.junk.map((j) => { const v = j.tag; v.pin = j; v.pp = null; v.off = null; v.drop = v.dv = 0; if (!v.m.parent) this.scene.add(v.m); return v; });
    for (const p of sim.pins) {
      keep.add(p.id); let v = this.pinViews.get(p.id);
      if (!v || v.type !== p.type) { if (v) this.scene.remove(v.m); v = { m: makePin(p.type), type: p.type, prev: null }; this.scene.add(v.m); this.pinViews.set(p.id, v); v.fresh = true; }
      const at = p.body.translation(); v.off = !drop && !v.fresh && v.m.position.distanceTo(at) > 0.02 ? new THREE.Vector3().subVectors(v.m.position, at) : null; v.fresh = false;
      v.actor = false; v.pin = p; v.fade = 0; v.gone = false; v.m.visible = true; v.big = p.big ?? 1; v.m.scale.setScalar(v.big); v.plain = p.egg && p.type === 'plain' ? 'egg' : p.armor > 1 ? (sim.env.stone ? 'marble' : 'armor') : ''; v.state = v.plain; v.m.material = pinMaterial(p.type, v.state);
      v.drop = drop ? 1 + (p.spot % 5) * 0.03 : 0; v.dv = 0; v.p = new THREE.Vector3(); v.q = new THREE.Quaternion(); v.pp = null;
      if (p.shield && !v.bub) { v.bub = new THREE.Mesh(this.bubG ??= new THREE.SphereGeometry(0.5, 28, 20), this.bubM ??= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: time }, vertexShader: 'varying vec3 n,v,o; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=normalize(-m.xyz); o=position; gl_Position=projectionMatrix*m; }', fragmentShader: 'varying vec3 n,v,o; uniform float uT; void main(){ float f=pow(max(0.,1.-abs(dot(normalize(n),normalize(v)))),1.8); float h=.5+.5*sin(o.y*60.-uT*5.); gl_FragColor=vec4(vec3(.35,.75,1.6)*(f*1.3+.10+h*.07),1.); }' })); v.bub.scale.set(0.2, 0.46, 0.2); v.bub.position.y = 0.045; v.m.add(v.bub); }
      if (v.bub) v.bub.visible = !!p.shield;
    }
    for (const [id, v] of this.pinViews) if (!keep.has(id)) { this.scene.remove(v.m); this.pinViews.delete(id); }
    for (const v of this.ballViews.values()) this.scene.remove(v.g); this.ballViews.clear();
    this.blocks?.forEach((b) => this.scene.remove(b)); this.blocks = [];
    for (const b of sim.blocks ?? []) { const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, 0.22, 0.84), this.blockM ??= new THREE.MeshPhysicalMaterial({ color: '#8fa52c', roughness: 0.45, clearcoat: 0.6 })); m.position.set(b.x, 0.11, b.z); m.castShadow = true; const c = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.012, 0.05, 0.852), this.blockM2 ??= new THREE.MeshStandardMaterial({ color: '#f2c230', metalness: 0.6, roughness: 0.3 })); c.position.y = 0.07; m.add(c); this.scene.add(m); this.blocks.push(m); }
    this.movers ??= new Movers(this); this.gadgets ??= new Gadgets(this); (this.tricks ??= new Tricks(this)).attach(sim); this.dressLane(sim.env);
  }
  // Visible lane tricks: carpet, ice, vents, portals, bumpers, slime.
  dressLane(env) {
    const key = JSON.stringify([env.carpet, env.icePatch, env.vents, env.portal, env.bumpers, env.boss === 'slime', env.magnet, env.gravityWell, Math.sign(env.wind ?? 0), env.gate, env.wide, env.extra, env.water, env.pops, env.wreck, env.rival, env.mill, env.train, env.traps, env.flick, env.arms, env.corn, env.rail, env.disc, env.seesaw, env.setter]);
    if (key === this.dressKey) return; this.dressKey = key; this.extras.clear(); this.gate = this.fan = null; this.extra = env.extra ?? 0; this.arena.group.userData.widen(env.wide ?? 0); this.arena.group.userData.stretch(this.extra); if (this.swell) this.swell.scale.x = 1 + (env.wide ?? 0) / 0.6;
    if (env.water) this.pool(env.water);
    const strip = (d0, d1, mat, y = 0.004) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.066, d1 - d0), mat); m.rotation.x = -Math.PI / 2; m.position.set(0, y, -(d0 + d1) / 2); m.userData.floor = true; m.receiveShadow = true; this.extras.add(m); return m; };
    const fx = (frag, o = {}) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: time }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 u; uniform float uT; ${frag}`, ...o });
    if (env.carpet) { const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#8e2a62'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#f3b229' : '#1c8a87'; g.beginPath(); g.ellipse(i * 64 + 32, j * 64 + 32, 22, 13, (i + j) * 0.8, 0, 7); g.fill(); } for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.22})`; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, (env.carpet[1] - env.carpet[0]) * 2); strip(env.carpet[0], env.carpet[1], new THREE.MeshStandardMaterial({ map: t, roughness: 1 }), 0.006); }
    if (env.icePatch) strip(env.icePatch[0], env.icePatch[1], new THREE.MeshPhysicalMaterial({ color: '#c9f0ff', roughness: 0.05, transparent: true, opacity: 0.55, clearcoat: 1, envMapIntensity: 2 }));
    if (env.boss === 'slime') strip(0.2, 13.4, fx('void main(){ float w=sin(u.x*9.+sin(u.y*40.+uT)*1.4+uT*.7)*sin(u.y*70.-uT*1.3+u.x*4.); float e=smoothstep(0.,.07,u.x)*smoothstep(1.,.93,u.x); gl_FragColor=vec4(mix(vec3(.12,.5,.13),vec3(.6,1.,.35),smoothstep(.55,.95,w)),(.42+.4*smoothstep(.6,.95,w))*e); }'));
    if (env.vents) for (const d of [6.4, 7.5, 8.6]) strip(d - 0.16, d + 0.16, fx('void main(){ float g=step(.35,fract(u.x*11.)); float p=.6+.4*sin(uT*5.+u.x*8.); gl_FragColor=vec4(mix(vec3(.08),vec3(4.,1.1,.15)*p,g),1.); }'));
    if (env.portal) for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.9), fx(`void main(){ vec2 p=u*2.-1.; float r=length(p),a=atan(p.y,p.x); float k=smoothstep(1.,.75,r)*smoothstep(.2,.8,r)*(.6+.4*sin(a*5.+r*14.-uT*7.)); gl_FragColor=vec4((${s > 0 ? 'vec3(3.,1.1,.2)' : 'vec3(.3,1.5,3.2)'})*k,1.); }`, { blending: THREE.AdditiveBlending })); m.rotation.x = -Math.PI / 2; m.position.set(s * 0.32, 0.012, -7.2); m.userData.floor = true; this.extras.add(m); }
    if (env.bumpers) for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, LANE.length - 0.4, 6, 14), new THREE.MeshPhysicalMaterial({ color: '#f3b229', roughness: 0.3, clearcoat: 1 })); m.rotation.x = Math.PI / 2; m.position.set(s * (LANE.halfWidth + 0.045), 0.1, -LANE.length / 2); m.castShadow = true; this.extras.add(m); }
    if (env.wind) { this.fan = FANS.map((d) => new Fan(Math.sign(env.wind), d)); this.extras.add(...this.fan.map((f) => f.g)); }   // one by the bowler, one near the pins
    if (env.gate) this.buildGate(env.gate);
    this.tricks.dress(env, this.extras); this.movers.dress(env, this.extras); this.gadgets.dress(env, this.extras);
    if (env.magnet) for (const s of [-1, 1]) strip(0.3, 14.4, fx(`void main(){ float e=${s > 0 ? 'u.x' : '1.-u.x'}; float k=smoothstep(.9,1.,e)*(.5+.5*sin(u.y*90.+uT*8.)); gl_FragColor=vec4(vec3(1.,.35,.2)*2.*k,1.); }`, { blending: THREE.AdditiveBlending }));
  }

  // The Deep End: the boards stop and there is a tiled pool in their place. Every skip leaves a ring on it.
  pool([a, b]) {
    const w = 1.066, l = b - a, z = -(a + b) / 2, chrome = new THREE.MeshPhysicalMaterial({ color: '#e6ebf5', metalness: 0.95, roughness: 0.18 }); this.rings ??= Array.from({ length: 5 }, () => new THREE.Vector3(0, 0, -99)); this.rings.forEach((r) => { r.z = -99; });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), new THREE.ShaderMaterial({ uniforms: { uT: time, uR: { value: this.rings }, uZ: { value: new THREE.Vector2(-b, -a) } }, vertexShader: 'varying vec3 vW; void main(){ vec4 q=modelMatrix*vec4(position,1.); vW=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }', fragmentShader: `varying vec3 vW; uniform float uT; uniform vec3 uR[5]; uniform vec2 uZ; ${NOISE}
      float wv(vec2 p){ float s=sin(p.x*9.+uT*1.6+sin(p.y*4.))*.010+sin(p.y*7.-uT*2.1+p.x*3.)*.012+(vn(vec3(p*8.,uT*.9))-.5)*.030; for(int i=0;i<5;i++){ float t=uT-uR[i].z, r=length(p-uR[i].xy); s+=sin((r-t*1.5)*26.)*exp(-abs(r-t*1.5)*5.)*exp(-t*1.7)*step(0.,t)*.075; } return s; }
      void main(){ vec2 p=vW.xz; float e=.012; vec2 g=vec2(wv(p+vec2(e,0.))-wv(p),wv(p+vec2(0.,e))-wv(p))/e; vec3 n=normalize(vec3(-g.x,1.,-g.y)), v=normalize(cameraPosition-vW), r=refract(-v,n,.75); float D=.62; vec2 lo=vec2(-.533,uZ.x), hi=vec2(.533,uZ.y); float tb=D/max(.02,-r.y); vec2 q=p+r.xz*tb; vec2 tx=(mix(lo,hi,step(0.,r.xz))-p)/(r.xz+vec2(1e-5)); float ts=min(tx.x,tx.y), t=min(tb,ts); vec3 h=vec3(p.x,0.,p.y)+r*t; vec2 uv=t<tb?(tx.x<tx.y?h.zy:h.xy):h.xz; vec2 f=abs(fract(uv/.088)-.5); float fw=fwidth(p.x)+fwidth(p.y); float line=smoothstep(.44,.49,max(f.x,f.y))*(1.-smoothstep(.012,.06,fw)); float id=h31(vec3(floor(uv/.088),2.)); vec3 c=mix(vec3(.015,.25,.50),vec3(.03,.42,.62),id); if(t>=tb&&abs(h.x)<.09) c=vec3(.02,.10,.30); c=mix(c,vec3(.45,.80,.90),line*.7); vec3 k=cell(vec3(h.xz*4.5+n.xz*.5,uT*.55)); c*=.62+1.25*pow(1.-clamp(k.y-k.x,0.,1.),7.)+.12*k.x; c*=mix(vec3(1.),vec3(.45,.80,.95),clamp(t*1.1,0.,1.)); float fr=.03+.97*pow(1.-max(0.,dot(n,v)),4.); c=mix(c,vec3(.45,.80,1.),fr*.42); vec3 L=normalize(vec3(.2,.8,-.55)); c+=vec3(2.6)*pow(max(0.,dot(reflect(-L,n),v)),140.); float ed=min(.533-abs(p.x),min(p.y-uZ.x,uZ.y-p.y)); c+=vec3(.55,.7,.75)*smoothstep(.035,.0,ed+.012*sin(p.y*30.+uT*2.)); gl_FragColor=vec4(c,1.); }` })); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.0035, z); m.userData.floor = true; this.extras.add(m);
    for (const d of [a, b]) { const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.006, 0.05), chrome); r.position.set(0, 0.003, -d); r.userData.floor = true; this.extras.add(r); }
  }
  ripple(x, z) { if (!this.rings) return; this.rings.push(this.rings.shift().set(x, z, time.value)); }

  // The Gatekeeper: a barred gate hanging from a rail, sliding from side to side.
  buildGate(g) {
    const gold = new THREE.MeshPhysicalMaterial({ color: '#ffbe3a', metalness: 0.8, roughness: 0.24, clearcoat: 0.6, emissive: '#6a3c00', emissiveIntensity: 0.5 }), iron = new THREE.MeshPhysicalMaterial({ color: '#4a3a9c', metalness: 0.5, roughness: 0.35, clearcoat: 0.6 }), red = new THREE.MeshPhysicalMaterial({ color: '#ff2f55', roughness: 0.3, clearcoat: 1, emissive: '#a90c36', emissiveIntensity: 0.4 });
    const X = LANE.halfWidth + 0.43, box = (w, h, d, m, x, y, z = 0, o = this.extras) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; o.add(b); return b; }, z = -g.d;
    for (const s of [-1, 1]) { box(0.09, 0.86, 0.09, iron, s * X, 0.35, z); box(0.13, 0.05, 0.13, gold, s * X, 0.8, z); const o = new THREE.Mesh(new THREE.SphereGeometry(0.055, 20, 14), red); o.position.set(s * X, 0.87, z); this.extras.add(o); }
    box(X * 2, 0.045, 0.045, gold, 0, 0.66, z); const q = this.gate = new THREE.Group(); q.position.z = z; this.extras.add(q); const h = 0.385, w = g.w;
    for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.6, 12), gold); r.position.set(-w / 2 + 0.014 + i * (w - 0.028) / 3, 0.345, 0); r.castShadow = true; q.add(r); }
    box(w, 0.035, 0.05, gold, 0, 0.03, 0, q); box(w, 0.035, 0.05, gold, 0, h - 0.02, 0, q); box(w * 0.62, 0.2, 0.03, red, 0, 0.21, 0.012, q); const bolt = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 10, 28), gold); bolt.position.set(0, 0.215, 0.034); q.add(bolt); box(0.03, 0.05, 0.02, gold, 0, 0.19, 0.034, q);
  }

  ballView(id, def, r) { let v = this.ballViews.get(id); if (!v) { const g = makeBall(def); v = { g, r, spin: new THREE.Quaternion(), p: new THREE.Vector3(), q: new THREE.Quaternion(), pp: null, def }; this.scene.add(g); this.ballViews.set(id, v); } v.g.scale.setScalar(r); return v; }
  // The ball sitting on the approach while you aim.
  // You can turn the ball in place: yaw follows the hook you give it, pitch rolls it towards you. It glides there and keeps that pose when you let go.
  turnBall(yaw, pitch) { const q = new THREE.Quaternion(); (this.turnTo ??= new THREE.Quaternion()).premultiply(q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw)).premultiply(q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), pitch)); }
  setReady(def, x, r, z = 0, tilt = 0) { let v = this.ballViews.get('ready'); if (!def) return this.clearBalls(); if (!v || v.def !== def) { this.clearBalls(); v = this.ballView('ready', def, r); } v.g.scale.setScalar(r); v.g.position.set(x, r, z + (this.extra ?? 0)); v.g.visible = true; const b = v.g.userData.ball; b.rotation.set(0.55, 0.35, 0.1); (this.turned ??= new THREE.Quaternion()).slerp(this.turnTo ??= new THREE.Quaternion(), 0.3); b.quaternion.premultiply(this.turned).premultiply(this.tiltQ ??= new THREE.Quaternion()); this.tiltQ.setFromAxisAngle(this.tiltX ??= new THREE.Vector3(1, 0, 0), tilt); this.pose = (this.pose ?? new THREE.Quaternion()).copy(b.quaternion); }
  // The ball leaves the pit through the round door and comes home along the track beside the lane, so it never just vanishes.
  returnBalls() {
    this.homes ??= []; let i = 0; for (const [id, v] of [...this.ballViews]) { if (!v.g.visible || id === 'ready') continue; this.ballViews.delete(id); const b = this.sim?.balls.find((q) => q.id === id); if (b) b.gone = true; if (b?.rival) { (this.leaving ??= []).push({ v: { m: v.g }, t: 0 }); continue; } const p = v.g.position; this.homes.push({ g: v.g, t: -0.14 * i++, r: v.r, x: p.x, y: p.y, z: p.z, pit: p.z < -(LANE.length + LANE.deck) }); }
    return i;
  }
  stepHome(dt) {
    if (!this.homes?.length) return; const RX = this.arena.group.userData.returnX ?? 1.06, S = THREE.MathUtils.smoothstep, L = THREE.MathUtils.lerp, dz = -(LANE.length + LANE.deck + 0.86);
    for (const h of this.homes) {
      h.t += dt; const a = S(h.t, 0, 0.5), b = S(h.t, 0.5, 0.72), r = Math.min(h.r, 0.115), s = L(h.r, r, a), x1 = h.pit ? 0.8 : h.x, z1 = h.pit ? dz : h.z, k = Math.max(0, h.t - 0.62) / 1.5, z = k ? z1 + (1.5 - z1) * (k * k * (1.6 - 0.6 * k)) : L(h.z, z1, a), x = L(L(h.x, x1, a), RX, b), y = L(L(h.y, h.pit ? floorAt(0, LANE.length + LANE.deck + 0.86) + s : h.y, a), r * 0.86 - 0.03, b) + (h.pit ? 0 : Math.sin(b * Math.PI) * 0.25), b0 = h.g.userData.ball;
      if (h.px !== undefined) { const dx = x - h.px, ds = z - h.pz, d = Math.hypot(dx, ds); if (d > 1e-5) b0.quaternion.premultiply((this._q ??= new THREE.Quaternion()).setFromAxisAngle((this._a ??= new THREE.Vector3()).set(ds / d, 0, -dx / d), d / s)); } h.px = x; h.pz = z; h.g.position.set(x, y, z); h.g.scale.setScalar(s); if (k >= 1) { this.scene.remove(h.g); h.over = true; }
    } this.homes = this.homes.filter((h) => !h.over);
  }
  clearBalls() { for (const v of this.ballViews.values()) this.scene.remove(v.g); this.ballViews.clear(); }
  releaseReady() { this.clearBalls(); this.keep = this.pose?.clone(); }

  // Clearing the deck: a wave of the room's own light runs down the boards and the fallen pins roll into the pit with it.
  startSweep() { this.sim.startSweep(); this.wave(); }
  wave() {
    if (!this.swell) {
      this.swell = new THREE.Mesh(new THREE.PlaneGeometry(1.52, 1.5), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uK: { value: 0 }, uT: time }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: 'varying vec2 u; uniform vec3 uA,uB; uniform float uK,uT; void main(){ float x=abs(u.x*2.-1.),bow=x*x*.12,y=u.y+bow; float crest=smoothstep(.86,.97,y)*smoothstep(1.,.97,y),tail=pow(clamp(y/.95,0.,1.),2.6)*step(y,.97); float ln=.75+.25*sin(u.x*46.); vec3 c=mix(uA,uB,u.y)*(tail*.55*ln+crest*2.2); gl_FragColor=vec4(c*uK*smoothstep(1.,.86,x),1.); }' }));
      this.swell.rotation.x = -Math.PI / 2; this.swell.position.y = 0.012; this.swell.renderOrder = 3; this.swell.userData.floor = true; this.scene.add(this.swell);
    }
    const c = this.arena.group.userData.wave, u = this.swell.material.uniforms; u.uA.value.copy(c[0]); u.uB.value.copy(c[1 % c.length]).lerp(new THREE.Color('#fff'), 0.35);
  }
  stepWave(dt) {
    const s = this.sim, m = this.swell; if (!m) return; const on = s?.sweepT !== undefined && s.sweepT < SWEEP_TIME, z = s?.waveZ ?? 0, k = on ? THREE.MathUtils.smoothstep(s.sweepT, 0.2, 0.34) * (1 - THREE.MathUtils.smoothstep(s.sweepT, 0.78, 1.0)) : 0; m.material.uniforms.uK.value = k; m.visible = k > 0.002; if (!m.visible) return;
    m.position.z = z + 0.72; const c = m.material.uniforms.uB.value; if (s.sweepT > 0.3 && s.sweepT < 0.82) for (let i = 0; i < 2; i++) this.fx.spawn((Math.random() - 0.5) * 1.1, 0.03, z + Math.random() * 0.2, (Math.random() - 0.5) * 0.3, 0.35 + Math.random() * 0.4, -1.2, { color: [c.r * 1.7, c.g * 1.7, c.b * 1.7], size: 0.022, life: 0.45, grav: -1.5 });
  }
  // Everything knocked down so far, handed to the next throw so it stays where it fell. Old pins beyond `max` ride the belt out under the cushion.
  takeJunk(max = 12) {
    const s = this.sim, out = []; if (!s) return out;
    for (const v of [...this.junk ?? [], ...this.pinViews.values()]) { const p = v.pin; if (!p.body || p.standing || v.m.position.z > -(LANE.length + LANE.deck - 0.15)) continue; if (this.pinViews.get(p.id) === v) this.pinViews.delete(p.id); v.actor = false; out.push({ type: v.type, p: p.body.translation(), q: p.body.rotation(), tag: v }); }
    for (const o of out.splice(0, Math.max(0, out.length - max))) (this.leaving ??= []).push({ v: o.tag, t: 0 }); this.junk = out.map((o) => o.tag); return out;
  }
  clearPit() { for (const v of this.junk ?? []) this.scene.remove(v.m); for (const l of this.leaving ?? []) this.scene.remove(l.v.m); for (const h of this.homes ?? []) this.scene.remove(h.g); this.junk = []; this.leaving = []; this.homes = []; if (this.swell) this.swell.visible = false; }
  stepLeaving(dt) { if (!this.leaving?.length) return; for (const l of this.leaving) { l.t += dt; const m = l.v.m; m.position.z -= dt * 0.9; m.position.y -= dt * 0.24; if (l.t > 1.3) { this.scene.remove(m); l.over = true; } } this.leaving = this.leaving.filter((l) => !l.over); }

  sync(alpha, dt) {
    const s = this.sim; if (!s) return; this.stepWave(dt); this.stepLeaving(dt); if (this.gate && s.env.gate) this.gate.position.x = gateX(s.env.gate, s.t); this.tricks.sync(s, alpha, dt); this.movers.sync(s, dt); this.gadgets.sync(s, dt); for (const f of this.fan ?? []) f.update(dt, s.env.wind ?? 0, this.fx);
    for (const v of [...this.junk ?? [], ...this.pinViews.values()]) {
      const p = v.pin, m = v.m; if (v.actor) continue;
      if (!p.body) { m.visible = false; continue; }
      const t = p.body.translation(), q = p.body.rotation();
      if (!v.pp) { v.pp = new THREE.Vector3(t.x, t.y, t.z); v.pq = new THREE.Quaternion(q.x, q.y, q.z, q.w); v.p.copy(v.pp); v.q.copy(v.pq); }
      m.position.lerpVectors(v.pp, v.p, alpha); m.quaternion.slerpQuaternions(v.pq, v.q, alpha);
      if (v.drop > 0 || v.dv) { v.dv += 9.8 * dt * 1.5; v.drop -= v.dv * dt; if (v.drop <= 0) { v.drop = 0; if (v.dv > 1.2) { v.dv = -v.dv * 0.22; this.onDrop?.(m.position.x); } else v.dv = 0; } m.position.y += Math.max(0, v.drop); }
      if (p.junk) continue;
      if (v.off) { v.off.multiplyScalar(Math.exp(-dt * 9)); m.position.add(v.off); if (v.off.lengthSq() < 1e-6) v.off = null; }

      const st = p.frozen ? 'frozen' : p.burning ? 'burning' : p.poisoned ? 'toxic' : v.plain ?? ''; if (st !== v.state) { v.state = st; m.material = pinMaterial(v.type, st); }
      if (v.bub) v.bub.visible = p.shield;
      if (s.env.hidden && p.standing && s.impactT === null) { const k = this.reveal ?? 0; m.visible = k > 0.02; m.scale.setScalar(v.big * (k < 1 ? 0.55 + 0.45 * k : 1)); } else { m.visible = true; m.scale.setScalar(p.big ?? 1); }
      if (p.burning && Math.random() < dt * 26) this.fx.fire(m.position.x, m.position.y + 0.05, m.position.z, 1, 0.6);
    }
    for (const b of s.balls) {
      if (b.gone) continue; const v = this.ballView(b.id, b.def, b.r); if (v.actor) continue; const t = b.body.translation(), q = b.body.rotation();
      if (!v.pp) { v.pp = new THREE.Vector3(t.x, t.y, t.z); v.pq = new THREE.Quaternion(q.x, q.y, q.z, q.w); v.p.copy(v.pp); v.q.copy(v.pq); }
      v.g.position.lerpVectors(v.pp, v.p, alpha); v.g.position.y += this.gadgets.lift(v.g.position, s.t); v.g.userData.ball.quaternion.slerpQuaternions(v.pq, v.q, alpha); if (this.keep && v.hold === undefined) { v.hold = this.keep.clone(); this.keep = null; } if (v.hold) v.g.userData.ball.quaternion.multiply(v.hold); v.g.visible = v.p.y > -1;
      if (b.r !== v.r) { v.r = b.r; }
      if (!b.dead) this.trail(b, v, dt);
      heatBall(b.def, b.burning ? 1 : 0);
    }
  }

  // Called around each physics step so the picture can be interpolated between steps.
  snapshot() {
    const s = this.sim; this.tricks.snapshot();
    for (const v of [...this.junk ?? [], ...this.pinViews.values()]) if (v.pin.body && v.pp) { v.pp.copy(v.p); v.pq.copy(v.q); const t = v.pin.body.translation(), q = v.pin.body.rotation(); v.p.set(t.x, t.y, t.z); v.q.set(q.x, q.y, q.z, q.w); }
    for (const b of s.balls) { const v = this.ballViews.get(b.id); if (v?.pp) { v.pp.copy(v.p); v.pq.copy(v.q); const t = b.body.translation(), q = b.body.rotation(); v.p.set(t.x, t.y, t.z); v.q.set(q.x, q.y, q.z, q.w); } }
  }
  trail(b, v, dt) {
    const p = v.g.position, k = b.kinds, f = this.fx, n = dt * 60;
    if (p.y < b.r * 1.6 && -p.z < 12 && Math.abs(p.x) < 0.53) { this.oilG.fillStyle = 'rgba(255,255,255,.55)'; this.oilG.fillRect((p.x / 1.066 + 0.5) * 128 - 3, (-p.z / 18.4) * 1024 - 5, 6, 12); this.oilT.needsUpdate = true; }
    if (k.has('magma') || b.burning || b.flags.leaping) f.fire(p.x, p.y, p.z + b.r * 0.5, Math.ceil(1.6 * n), 1);
    if (b.flags.leaping) f.smoke(p.x, p.y, p.z + 0.1, 1);
    if (k.has('frost')) for (let i = 0; i < n; i++) f.spawn(p.x + (Math.random() - 0.5) * 0.2, 0.03 + Math.random() * 0.2, p.z + 0.1, 0, 0.1, 0.4, { color: [0.7, 1.3, 1.7], alpha: 0.5, size: 0.03, life: 0.8 });
    if (k.has('toxic')) f.spawn(p.x, 0.02, p.z, (Math.random() - 0.5) * 0.2, 0.15, 0, { color: [0.5, 1.3, 0.1], alpha: 0.5, size: 0.07, life: 1.2 });
    if (k.has('lightning') || k.has('plasma')) if (Math.random() < 0.6 * n) f.sparks(p.x, p.y, p.z, 2, 0.5, k.has('plasma') ? [3, 1.2, 3.4] : [1, 2.6, 4]);
    if (b.rival) f.spawn(p.x + (Math.random() - 0.5) * 0.1, p.y, p.z + 0.1, 0, 0.06, 0.4, { color: [2.6, 0.25, 0.4], alpha: 0.6, size: 0.05, life: 0.45 });
    if (k.has('money') && Math.random() < 0.25 * n) f.spawn(p.x, 0.1, p.z, (Math.random() - 0.5) * 0.5, 0.9, 0.3, { color: [2.6, 1.7, 0.35], size: 0.025, life: 0.6, grav: -4 });
    if (k.has('ghost') || k.has('void') || k.has('magic')) f.spawn(p.x + (Math.random() - 0.5) * 0.12, p.y + (Math.random() - 0.5) * 0.12, p.z + 0.12, 0, 0.05, 0.3, { color: k.has('void') ? [0.5, 0.15, 1.4] : [0.5, 0.7, 1.1], alpha: 0.4, size: 0.09, life: 0.6 });
  }

  // --- frame ------------------------------------------------------------------------------------------------
  // Compile everything the celebrations need for these balls in this room before it is needed, so nothing hitches mid-game.
  // Shaders depend on the lights in the room, so this runs once per room. The browser compiles in the background where it can.
  warm(defs) {
    const key = `${this.arena?.id}|${defs.map((d) => d.id).sort()}`; if (key === this.warmKey) return; this.warmKey = key; const ball = new THREE.SphereGeometry(0.01, 6, 4), all = [];
    const make = [() => { for (const m of (this.kit ??= [...sampler().children, ...[this.fx.rings[0].m, this.fx.bolts[0].m, this.fx.hole, ...this.aim.children].filter((m) => m.material).map((m) => new THREE.Mesh(ball, m.material))])) all.push(m); }, ...defs.flatMap((d) => [() => all.push(new Word('Strike!pal', d).g), () => all.push(makeBall(d))]),
      () => { for (const [t, s] of [['plain', 'frozen'], ['plain', 'burning'], ['plain', 'toxic'], ['gold', ''], ['glass', ''], ['ice', ''], ['fire', ''], ['iron', '']]) all.push(new THREE.Mesh(ball, pinMaterial(t, s))); }];
    this.compiling = true; (async () => {
      for (const f of make) { f(); await breathe(); if (this.warmKey !== key) return; } await this.build(all, this.camera, this.scene, 4); if (this.warmKey === key) { this.warmQ = all; this.compiling = false; }
    })().catch((e) => { console.error(e); this.compiling = false; });
  }
  // Hand every material in `objects` to the graphics driver, a few milliseconds at a time, and wait while it builds them side by side.
  // Drawing them without this makes the driver build them one after the other with the whole page frozen.
  async build(objects, camera, scene, slice = 12) {
    const r = this.renderer, list = [], mats = new Set(); for (const o of objects) o.traverse((q) => { if (q.material) list.push(q); }); this.busyN++;
    try {
      for (let i = 0; i < list.length;) { const t = performance.now(), rt = r.getRenderTarget(); r.setRenderTarget(this.composer.renderTarget1); do { const part = list.slice(i, i += 4); for (const m of r.compile({ traverse: (f) => part.forEach(f), traverseVisible() {} }, camera, scene)) mats.add(m); } while (i < list.length && performance.now() - t < slice); r.setRenderTarget(rt); await breathe(); }
      // Browsers sometimes never report the last one as finished. If nothing new has finished for a moment, ask for it outright, which settles it.
      const gl = r.getContext(); let left = new Set([...mats].map((m) => r.properties.get(m).currentProgram).filter(Boolean)), t1 = performance.now();
      for (;;) {
        const still = [...left].filter((p) => p.program && !p.isReady()); if (!still.length) break; if (still.length < left.size) t1 = performance.now(); left = new Set(still);
        if (performance.now() - t1 > 350) { gl.getProgramParameter(still[0].program, gl.LINK_STATUS); left.delete(still[0]); t1 = performance.now() - 300; } await new Promise((f) => setTimeout(f, 8));
      }
      // then the pictures on them, one at a time
      const pics = new Set(); for (const m of mats) for (const v of [...Object.values(m), ...Object.values(m.uniforms ?? {}).map((u) => u?.value)]) if (v?.isTexture && !v.isRenderTargetTexture && v.version > 0 && !this.sent.has(v)) pics.add(v);
      let t = performance.now(); for (const v of pics) { if (v.image && v.image.complete !== false) { this.sent.add(v); r.initTexture(v); } if (performance.now() - t > slice) { await breathe(); t = performance.now(); } }
    } finally { this.busyN--; }
  }
  // Materials depend on the lights around them, so each alley is prepared as if it had already taken this one's place.
  async ahead(ids) {
    for (const id of ids) {
      const a = this.arenas[id]; if (!a || this.arena.id === id) continue; a.update?.(this.t); a.lamps?.(this.t, null, 0);
      const as = Object.create(this.scene, { environment: { value: a.envMap }, fog: { value: a.fog ? new THREE.Fog(...a.fog) : null }, traverseVisible: { value: (f) => { for (const c of this.scene.children) if (c !== this.world) c.traverseVisible(f); a.group.traverseVisible(f); } } });
      this.busyN++; try { await this.build([a.group, ...this.scene.children.filter((c) => c !== this.world)], this.camera, as, 5); } catch (e) { console.error(e); } finally { this.busyN--; }
    }
  }
  // What the shadow maps are drawn with: a plain thing, many copies of a thing, and many copies with their own colours.
  shades() {
    if (this.shadeKit) return this.shadeKit; const g = this.shadeKit = new THREE.Group(), geo = new THREE.BoxGeometry(0.01, 0.01, 0.01); for (const side of [THREE.BackSide, THREE.DoubleSide, THREE.FrontSide]) { const m = new THREE.MeshDepthMaterial({ side }), many = () => new THREE.InstancedMesh(geo, m, 1), c = many(); c.setColorAt(0, new THREE.Color()); g.add(new THREE.Mesh(geo, m), many(), c); }
    return g;
  }
  // Get everything the next picture needs ready while it is still covered.
  // `also` names other alleys the player can look at from here. They are made ready in the background once this one is on screen.
  prepare() {
    const also = this.also ?? []; this.also = null; if (this.sim) this.sync(1, 0);   // stands the pins up, so they are part of it
    const one = (s, c) => { if (s === this.scene) { this.arena.update?.(this.t); this.arena.lamps?.(this.t, null, 0); } return this.build([s, this.shades()], c, s); };   // lamps get their colours on their first update, which changes their material
    const all = async () => { if (!this.posted) { this.posted = true; const b = this.bloom, quad = new THREE.PlaneGeometry(); quad.deleteAttribute('normal'); await this.build([...this.composer.passes.map((p) => p.material), b.materialHighPassFilter, ...b.separableBlurMaterials, b.compositeMaterial, b.blendMaterial].filter(Boolean).map((m) => new THREE.Mesh(quad, m)), this.camera, new THREE.Scene()); } await one(this.scene, this.camera); if (this.room) await one(this.room.scene, this.room.camera); };
    const p = this.preparing = all().catch((e) => console.error(e)).then(() => { if (this.preparing === p) this.preparing = null; }); if (also.length) p.then(() => this.ahead(also)); return p;
  }
  // Compiling is not enough: the graphics driver only finishes a shader when something is drawn with it. So draw each one once, tiny and under the floor, one per frame.
  // Under a closed shutter it takes a few at a time, and the shutter waits for it (see curtain in main.js).
  warmStep() {
    if (this.warming) { this.scene.remove(...this.warming); this.warming = null; } if (!this.warmQ?.length) return;
    this.warming = this.warmQ.splice(0, this.covered ? 4 : 1); for (const m of this.warming) { m.traverse((o) => { o.frustumCulled = false; }); m.position.set(0, -0.45, -17); m.scale.setScalar(0.02); this.scene.add(m); }
  }
  // The frame screen gets the alley behind it ready too, so the next frame starts without a hitch.
  get warmth() { return !!(this.compiling || this.warmQ?.length || this.warming); }
  get ready() { return this.preparing ? false : this.room ? !this.room.behind || (!this.warmth && this.room.shown) : !this.compiling && !this.warmQ?.length; }
  // The reflection keeps the view it was drawn from, so it stays in place while it is a frame or two old. That halves the work of a frame.
  mirror(scene = this.scene, c = this.camera) {
    if (scene === this.mirrored && this.mirrorT < (this.lite ? 0.045 : 0.022)) return; this.mirrored = scene; this.mirrorT = 0;
    const m = this.mcam; c.updateMatrixWorld();
    m.projectionMatrix.copy(c.projectionMatrix);
    // reflect the camera through y = 0
    const M = new THREE.Matrix4().makeScale(1, -1, 1), w = c.matrixWorld.clone().premultiply(M); w.multiply(new THREE.Matrix4().makeScale(1, -1, 1));
    m.matrixAutoUpdate = false; m.matrix.copy(w); m.matrixWorld.copy(w); m.matrixWorldInverse.copy(w).invert(); m.matrixWorldAutoUpdate = false;
    reflect.mat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
    // clip away everything under the floor
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.002).applyMatrix4(m.matrixWorldInverse), q = new THREE.Vector4(), P = m.projectionMatrix, cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant);
    q.x = (Math.sign(cp.x) + P.elements[8]) / P.elements[0]; q.y = (Math.sign(cp.y) + P.elements[9]) / P.elements[5]; q.z = -1; q.w = (1 + P.elements[10]) / P.elements[14];
    cp.multiplyScalar(2 / cp.dot(q)); P.elements[2] = cp.x; P.elements[6] = cp.y; P.elements[10] = cp.z + 1; P.elements[14] = cp.w; m.projectionMatrixInverse.copy(P).invert();
    const hide = []; scene.traverseVisible((o) => { if (o.userData.floor) hide.push(o); }); hide.forEach((o) => { o.visible = false; });
    const r = this.renderer, sh = r.shadowMap.autoUpdate, tm = r.toneMapping; r.shadowMap.autoUpdate = false; r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(this.mirrorRT); r.clear(); r.render(scene, m); r.setRenderTarget(null); r.toneMapping = tm; r.shadowMap.autoUpdate = sh; hide.forEach((o) => { o.visible = true; });
  }
  render(dt, simDt) {
    this.mirrorT += dt; if (this.preparing && (this.covered || !this.drawn)) return; this.drawn = true;
    this.adapt(dt);   // before drawing: a new size wipes the canvas, and wiping it afterwards showed one black frame
    this.t += dt; time.value = this.t; this.renderer.info.reset(); this.hit *= Math.exp(-dt * 6); this.grade.uniforms.uHit.value = this.hit;
    if (this.room && !(this.room.behind && this.covered && this.warmth)) { const m = this.room; m.update(dt, this); this.pass.scene = m.scene; this.pass.camera = m.camera; this.renderer.toneMappingExposure = m.exposure ?? 1; this.composer.render(dt); m.shown = true; return; }
    this.pass.scene = this.scene; this.pass.camera = this.camera; this.renderer.toneMappingExposure = (this.arena?.exposure ?? 1) * (this.dim ?? 1); this.show = (this.show ?? 0) * Math.exp(-dt * 0.9);
    this.arena?.update?.(this.t); this.beat = this.arena?.beat ?? 0; this.arena?.lamps?.(this.t, this.lampZ ?? null, Math.min(1, this.show)); cushionRest(simDt); this.stepHome(simDt); this.stepRig(dt); this.moveCamera(dt); this.fx.update(simDt, this.camera, this.renderer.domElement.height * 0.5);
    this.warmStep(); this.mirror(); this.composer.render(dt);
  }
  // The sign rises out of the way for a show, the house lights drop, and the pit lamp comes up whenever something is lying in it.
  stepRig(dt) {
    const a = this.act, g = this.arena?.group.userData; if (!g) return; const up = (a && !a.over) || this.mode === 'pit' ? 1 : 0, e = 1 - Math.exp(-dt * 7); this.up = (this.up ?? 0) + (up - (this.up ?? 0)) * e; if (g.mask) g.mask.position.y = this.up * 1.35;
    const dim = 1 - (a && !a.over ? a.dark : 0) - (this.tense ?? 0) * 0.62; this.low = (this.low ?? 1) + (dim - (this.low ?? 1)) * e; this.key.intensity = this.rig.key * this.low; this.hemi.intensity = this.rig.hemi * (0.25 + 0.75 * this.low); this.scene.environmentIntensity = 0.75 * (0.3 + 0.7 * this.low);
    const L = this.showLight; L.intensity += ((a && !a.over ? a.lit * 0.8 : 0) - L.intensity) * e; if (a) L.color.lerp(a.tint, e);
  }
  cushion(x, y, v) { cushionHit(x, y, Math.min(1.2, 0.3 + v * 0.1)); this.shake(0.15 + v * 0.03); }

  // Portraits for the cards: the real models, lit and rendered to a picture.
  portrait(obj, { size = 320, dist = 3.1, y = 0 } = {}) {
    const sc = this.pScene ??= (() => { const s = new THREE.Scene(); const k = new THREE.DirectionalLight('#fff', 3); k.position.set(-2, 3, 3); const b = new THREE.DirectionalLight('#ffd9a8', 1.6); b.position.set(3, 1, -2); s.add(k, b, new THREE.HemisphereLight('#fff', '#8a7a68', 1.4)); const es = envScene([['#fff6e6', 5, 6], ['#ffb27a', 1.6, 3], ['#8fd0d8', 1.4, 3]]); s.environment = this.pmrem.fromScene(es, 0.03).texture; return s; })();
    const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 20); cam.position.set(0, y + 0.35, dist * 1.6); cam.lookAt(0, y, 0);
    const rt = new THREE.WebGLRenderTarget(size, size, { samples: 4, colorSpace: THREE.SRGBColorSpace }); sc.add(obj);
    const r = this.renderer, tm = r.toneMapping, bg = new THREE.Color(), a = r.getClearAlpha(); r.getClearColor(bg); r.setClearColor(0, 0); r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(rt); r.clear(); r.render(sc, cam);
    const px = new Uint8Array(size * size * 4); r.readRenderTargetPixels(rt, 0, 0, size, size, px); r.setRenderTarget(null); r.toneMapping = tm; r.setClearColor(bg, a); sc.remove(obj); rt.dispose();
    const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), im = g.createImageData(size, size);
    for (let row = 0; row < size; row++) for (let i = 0; i < size * 4; i++) im.data[row * size * 4 + i] = px[(size - 1 - row) * size * 4 + i];
    g.putImageData(im, 0, 0); return c;
  }
}
