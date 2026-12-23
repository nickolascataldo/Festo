import * as THREE from 'three';
import { NOISE } from './glsl.js';
import { PIN_PROFILE, PIN_COM } from '../lane.js';
import { PIN } from '../data/pins.js';

export const time = { value: 0 };

// --- bowling balls: one lacquered material, twenty procedural patterns ----------------------------------------
const PATTERNS = {
  marble: `float v=fbm(p*2.2+fbm(p*3.)*2.2); c=mix(uB,uA,smoothstep(.25,.6,v)); c=mix(c,uC,smoothstep(.62,.72,v)*.55);`,
  swirl: `float a=atan(p.z,p.x),v=sin(a*3.+p.y*6.+fbm(p*2.+uT*.05)*6.); c=mix(uB,uA,smoothstep(-.6,.5,v)); c=mix(c,uC,smoothstep(.75,.98,v)); g=smoothstep(.75,1.,v);`,
  brushed: `float v=vn(vec3(p.y*70.,atan(p.z,p.x)*3.,1.))*.5+fbm(p*3.)*.5; c=mix(uB,uA,v+.15); float r=smoothstep(.03,.0,abs(abs(p.y)-.42)-.03); c=mix(c,uC,r*.8);`,
  dots: `vec3 k=cell(p*3.2); c=mix(uA,uB,smoothstep(.36,.33,k.x)); c=mix(c,uC,smoothstep(.17,.14,k.x));`,
  stars: `float v=fbm(p*2.); c=mix(uB,uA,v); vec3 k=cell(p*9.); float s=smoothstep(.13,.02,k.x)*step(.45,k.z); c=mix(c,uC,s); g=s;`,
  coins: `vec3 k=cell(p*3.6); float r=smoothstep(.03,.0,abs(k.x-.3)-.02); c=mix(uB,uA,smoothstep(.45,.2,k.x)); c=mix(c,uC,r);`,
  stripes: `float v=sin(p.x*14.+sin(p.y*5.)*1.2); c=mix(uB,uA,smoothstep(-.1,.1,v)); c=mix(c,uC,smoothstep(.93,.98,v));`,
  cracks: `vec3 k=cell(p*3.+fbm(p*4.)*.5); float e=k.y-k.x; float hot=smoothstep(.16,.0,e); float pu=.75+.25*sin(uT*3.+p.y*6.); c=mix(uA*(.7+.6*vn(p*20.)),uB,hot); g=hot*pu; gc=mix(uB,uC,smoothstep(.05,.0,e));`,
  bolts: `float w=abs(fbm(p*2.6+vec3(0.,uT*.35,0.))-.5); float w2=abs(fbm(p*4.+vec3(uT*.5,3.,0.))-.5); float e=smoothstep(.035,.0,w)+.6*smoothstep(.02,.0,w2); c=mix(uA,uB,fbm(p*3.)*.5); c=mix(c,uC,min(1.,e)); g=min(1.3,e); gc=mix(uB,uC,smoothstep(.5,1.,e));`,
  crystal: `vec3 k=cell(p*4.2); c=mix(uB,uA,k.z*.8+.2); c=mix(c,uC,smoothstep(.09,.0,k.y-k.x)); g=smoothstep(.06,.0,k.y-k.x)*.6; gc=uC;`,
  craters: `vec3 k=cell(p*2.8); float r=smoothstep(.34,.30,k.x); c=mix(uC,uA,vn(p*9.)); c=mix(c,uA*.55,r); float e=smoothstep(.12,.0,k.y-k.x); g=e*(.6+.4*sin(uT*4.)); gc=uB; c=mix(c,uB,e*.7);`,
  blobs: `float v=fbm(p*3.+vec3(0.,uT*.12,0.)); float e=smoothstep(.5,.56,v); c=mix(uA,uB,e); c=mix(c,uC,smoothstep(.62,.66,v)); g=e*.8; gc=uB;`,
  wedges: `float a=atan(p.z,p.x)/6.2832*6.; float v=step(.5,fract(a)); c=mix(uA,uC,v); float e=smoothstep(.05,.0,abs(fract(a*2.)-.5)-.44); c=mix(c,uB,1.-step(.06,min(fract(a*2.),1.-fract(a*2.))));`,
  spiral: `float a=atan(p.z,p.x),v=sin(a*2.+p.y*11.-uT*1.6); c=mix(uA,uB,smoothstep(.0,.6,v)); c=mix(c,uC,smoothstep(.9,1.,v)); g=smoothstep(.8,1.,v); gc=uB;`,
  tiles: `float la=asin(clamp(p.y,-1.,1.))*7.; float rw=max(3.,floor(cos((floor(la)+.5)/7.)*22.)); float lo=atan(p.z,p.x)/6.2832*rw; vec2 f=vec2(fract(la),fract(lo)); float rn=h31(vec3(floor(la),floor(lo),2.)); float gr=step(.08,f.x)*step(.08,f.y); c=mix(uB*.25,mix(uB,uC,rn),gr);`,
  plain: `c=mix(uA,uC,fbm(p*2.)*.3);`,
  hole: `float d=abs(p.y+.12*sin(atan(p.z,p.x)*2.+uT)); float r=smoothstep(.34,.05,d)*(.55+.45*fbm(vec3(atan(p.z,p.x)*3.-uT*1.5,d*8.,0.))*1.6); c=uA; g=r; gc=mix(uC,uB,smoothstep(.25,.05,d));`,
  bands: `float v=fbm(vec3(p.y*5.+fbm(p*2.5)*.8,.2*p.x,1.)); c=mix(uB,uA,smoothstep(.3,.6,v)); c=mix(c,uC,smoothstep(.58,.7,v)*.8); vec3 q=p-normalize(vec3(.5,-.25,.8)); float s=length(q*vec3(1.,1.7,1.)); c=mix(c,uB*.8,smoothstep(.24,.18,s));`,
  eight: `c=uA; float s=0.; for(int i=-1;i<=1;i+=2){ vec3 n=vec3(0.,0.,float(i)); float d=acos(clamp(dot(p,n),-1.,1.)); vec2 q=vec2(p.x*float(i),p.y); float w=smoothstep(.52,.505,d); float e=smoothstep(.045,.03,abs(length(q-vec2(0.,.115))-.1))+smoothstep(.045,.03,abs(length(q+vec2(0.,.11))-.125)); c=mix(c,mix(uC,uA,min(1.,e)),w); }`,
};

// flat = the same stuff cut into letters: the pattern runs through the block and there are no finger holes.
export function ballMaterial(def, flat = false) {
  const L = def.look, m = new THREE.MeshPhysicalMaterial({
    roughness: L.rough ?? 0.22, metalness: L.metal ?? 0, clearcoat: L.metal ? 0.4 : 1, clearcoatRoughness: 0.04,
    transparent: !!L.alpha, opacity: L.alpha ? Math.max(L.alpha, flat ? 0.75 : 0) : 1, envMapIntensity: L.metal ? 1.5 : 1.1,
  });
  const u = { uA: { value: new THREE.Color(L.a) }, uB: { value: new THREE.Color(L.b) }, uC: { value: new THREE.Color(L.c) }, uGlow: { value: L.glow ?? 0 }, uT: time, uHeat: { value: 0 } };
  m.userData.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vO; uniform vec3 uA,uB,uC; uniform float uGlow,uT,uHeat;
${NOISE}
vec3 gGlow=vec3(0.); float gHole=0.;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 p=${flat ? 'vO*3.1+vec3(.05,.02,.4)' : 'normalize(vO)'}; vec3 c=uA; float g=0.; vec3 gc=uC;
${PATTERNS[L.p]}
${flat ? 'c=mix(c,uC,.22+.25*smoothstep(-.2,.2,vO.y)); gGlow=gc*g*min(uGlow,.7)*.9+c*.06; diffuseColor.rgb=c*.72; }' : `
  // finger holes
  float a1=acos(dot(p,normalize(vec3(-.14,1.,.12)))), a2=acos(dot(p,normalize(vec3(.14,1.,.12)))), a3=acos(dot(p,normalize(vec3(0.,1.,-.3))));
  float ho=min(min(a1,a2),a3-.012); gHole=smoothstep(.105,.09,ho); float rim=smoothstep(.02,.0,abs(ho-.108));
  c=mix(c,c*1.35+.08,rim*.6); c=mix(c,vec3(.006),gHole);
  float fl=fbm(p*4.+vec3(0.,-uT*1.5,0.)); gGlow=gc*g*uGlow*(1.-gHole)*2.2 + vec3(1.,.32,.06)*uHeat*smoothstep(.35,.75,fl)*4.;
  diffuseColor.rgb=c; ${L.alpha ? 'float fr=pow(saturate(1.-abs(normalize(vViewPosition).z)),2.); diffuseColor.a=mix(diffuseColor.a,1.,gHole*.8);' : ''} }`}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,1.,gHole);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance+=gGlow;${L.alpha ? ' { float f=pow(1.-saturate(dot(normalize(normal),normalize(vViewPosition))),2.5); totalEmissiveRadiance+=uC*f*.55; diffuseColor.a=max(diffuseColor.a,f*.9); }' : ''}`);
  };
  m.customProgramCacheKey = () => `ball-${L.p}-${!!L.alpha}-${flat}`;
  return m;
}
const ballGeo = new THREE.SphereGeometry(1, 72, 52);
const ringGeo = new THREE.RingGeometry(1.35, 1.95, 72);
const ballMats = {};
export function makeBall(def) {
  ballMats[def.id] ??= ballMaterial(def);
  const g = new THREE.Group(), mesh = new THREE.Mesh(ballGeo, ballMats[def.id]);
  mesh.castShadow = true; g.add(mesh); g.userData.ball = mesh;
  if (def.look.ring) {
    const r = new THREE.Mesh(ringGeo, new THREE.MeshStandardMaterial({ color: '#f0cf9b', side: THREE.DoubleSide, transparent: true, opacity: 0.75, roughness: 0.6 }));
    r.rotation.set(1.25, 0.25, 0); r.scale.setScalar(0.78); r.userData.free = true; g.add(r); g.userData.ring = r;
  }
  return g;
}
export const heatBall = (def, v) => { if (ballMats[def.id]) ballMats[def.id].userData.u.uHeat.value = v; };

// --- pins --------------------------------------------------------------------------------------------------------
function pinGeometry() {
  const curve = new THREE.CatmullRomCurve3(PIN_PROFILE.map(([y, r]) => new THREE.Vector3(r, y - PIN_COM, 0)), false, 'centripetal');
  const pts = curve.getPoints(72).map((v) => new THREE.Vector2(Math.max(0, v.x), v.y));
  pts.unshift(new THREE.Vector2(0, -PIN_COM));
  const g = new THREE.LatheGeometry(pts, 40);
  const pos = g.attributes.position, uv = g.attributes.uv;       // v follows real height so stripes land on the neck
  for (let i = 0; i < pos.count; i++) uv.setY(i, (pos.getY(i) + PIN_COM) / 0.381);
  g.computeVertexNormals();
  return g;
}
export const pinGeo = pinGeometry();

function pinTexture(type) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d'), P = PIN[type] ?? { color: '#fff8ec', band: '#ff8ac2' }, Y = (h) => 512 * (1 - h);
  const band = (a, b, col) => { g.fillStyle = col; g.fillRect(0, Y(b), 512, Y(a) - Y(b)); };
  g.fillStyle = P.color; g.fillRect(0, 0, 512, 512);
  if (type === 'plain') { band(0.655, 0.685, P.band); band(0.715, 0.745, P.band); }
  else if (type === 'iron') { band(0.62, 0.77, P.band); band(0.24, 0.3, P.band); g.fillStyle = '#c3ccd8'; for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(16 + i * 32, Y(0.27), 7, 0, 7); g.fill(); } }
  else if (type === 'switch') { for (let i = 0; i < 8; i++) for (let j = 0; j < 10; j++) if ((i + j) % 2) { g.fillStyle = P.band; g.beginPath(); const x = i * 64, y = j * 51.2; g.moveTo(x + 32, y); g.lineTo(x + 64, y + 25.6); g.lineTo(x + 32, y + 51.2); g.lineTo(x, y + 25.6); g.fill(); } }
  else if (type === 'sticky') { g.fillStyle = P.band; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, Y(0.62)); for (let i = 0; i <= 32; i++) g.lineTo(i * 16, Y(0.6 - 0.16 * Math.abs(Math.sin(i * 0.98)) * (i % 3 ? 0.5 : 1.3))); g.lineTo(512, 0); g.fill(); }
  else if (type === 'piggy') { g.fillStyle = '#ffc2da'; g.fillRect(0, Y(0.5), 512, Y(0.06) - Y(0.5)); for (const x of [128, 384]) { g.fillStyle = '#d98a10'; g.beginPath(); g.ellipse(x, Y(0.29), 62, 46, 0, 0, 7); g.fill(); g.fillStyle = '#ffd23a'; g.beginPath(); g.ellipse(x, Y(0.29), 54, 39, 0, 0, 7); g.fill(); g.fillStyle = '#c07408'; for (const [a, b] of [[-16, -9], [16, -9], [0, 12]]) { g.beginPath(); g.ellipse(x + a, Y(0.29) + b, 9, 7, 0, 0, 7); g.fill(); } } band(0.62, 0.66, P.band); }
  else if (type === 'egg') { const C = ['#ff8ac2', '#ffd84d', '#6fdcff', '#9df08a', '#c49bff']; const zig = (y, h, c, n = 12) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, Y(y)); for (let i = 0; i <= n; i++) g.lineTo(i * 512 / n, Y(y + (i % 2 ? h : 0))); for (let i = n; i >= 0; i--) g.lineTo(i * 512 / n, Y(y - h + (i % 2 ? h : 0))); g.fill(); }, dots = (y, c) => { g.fillStyle = c; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(28 + i * 57, Y(y), 15, 11, 0, 0, 7); g.fill(); } }; band(0.04, 0.12, C[2]); zig(0.2, 0.045, C[0]); dots(0.3, C[1]); band(0.355, 0.375, C[4]); zig(0.43, 0.04, C[3]); dots(0.52, C[0]); band(0.6, 0.64, C[2]); band(0.655, 0.675, C[1]); dots(0.86, C[4]); }
  else if (type === 'mystery') { g.fillStyle = P.band; g.font = '900 120px "Bowlby One", Impact, sans-serif'; g.textAlign = 'center'; g.save(); g.scale(1, 0.62); for (let i = 0; i < 4; i++) g.fillText('?', 64 + i * 128, Y(0.29) / 0.62 + 30); g.restore(); band(0.655, 0.685, P.band); band(0.715, 0.745, P.band); }
  else if (type === 'cutter') { g.fillStyle = P.band; for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(i * 32, Y(0.36)); g.lineTo(i * 32 + 32, Y(0.36)); g.lineTo(i * 32 + 32, Y(0.44)); g.fill(); g.fillRect(i * 32, Y(0.68), 18, 16); g.fillRect(i * 32, Y(0.75), 18, 16); } g.fillRect(0, Y(0.36), 512, 8); }
  else { band(0.655, 0.685, P.band); band(0.715, 0.745, P.band); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

const rimPatch = (m, color, k, extra = '') => {
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = time;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; uniform float uT;\n${NOISE}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ float f=pow(1.-saturate(abs(dot(normalize(normal),normalize(vViewPosition)))),2.); vec3 rc=vec3(${color}); totalEmissiveRadiance+=rc*f*${k}; ${extra} }`);
  };
  m.customProgramCacheKey = () => `rim-${color}-${k}-${extra.length}`;
  return m;
};
const pinMats = {};
export function pinMaterial(type, state = '') {
  const key = type + state;
  if (pinMats[key]) return pinMats[key];
  const base = { map: pinTexture(type), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.9 };
  let m;
  if (state === 'frozen') m = rimPatch(new THREE.MeshPhysicalMaterial({ color: '#bfeaff', roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.88, envMapIntensity: 1.6 }), '.55,.85,1.', '1.1');
  else if (state === 'burning') m = rimPatch(new THREE.MeshPhysicalMaterial({ ...base, color: '#7a4a38' }), '1.,.35,.05', '1.2', 'float e=fbm(vO*22.+vec3(0.,-uT*2.2,0.)); totalEmissiveRadiance+=vec3(1.,.33,.05)*smoothstep(.42,.72,e)*3.2;');
  else if (state === 'toxic') m = rimPatch(new THREE.MeshPhysicalMaterial({ ...base, color: '#b7dd6a' }), '.55,1.,.1', '1.3', 'float e=fbm(vO*26.+vec3(0.,uT*.8,0.)); totalEmissiveRadiance+=vec3(.4,.9,.05)*smoothstep(.52,.62,e)*1.2;');
  else if (type === 'glass') m = rimPatch(new THREE.MeshPhysicalMaterial({ color: '#d6fff8', roughness: 0.03, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.3, envMapIntensity: 2.4, side: THREE.DoubleSide, depthWrite: false }), '.62,1.,.93', '.9', 'diffuseColor.a=max(diffuseColor.a,f*.85);');
  else if (type === 'ice') m = rimPatch(new THREE.MeshPhysicalMaterial({ color: '#8fd4ff', roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.72, envMapIntensity: 1.8 }), '.6,.88,1.', '.8', 'float e=cell(vO*20.).y-cell(vO*20.).x; diffuseColor.a=max(diffuseColor.a,smoothstep(.12,.0,e)); totalEmissiveRadiance+=vec3(.5,.8,1.)*smoothstep(.1,.0,e)*.35;');
  else if (type === 'gold') m = new THREE.MeshPhysicalMaterial({ ...base, color: '#ffe9a8', metalness: 0.72, roughness: 0.24, envMapIntensity: 2, emissive: '#7a4a00', emissiveIntensity: 0.55 });
  else if (type === 'iron') m = new THREE.MeshPhysicalMaterial({ ...base, metalness: 0.9, roughness: 0.38, clearcoat: 0.3, envMapIntensity: 1.4 });
  else if (type === 'fire') m = rimPatch(new THREE.MeshPhysicalMaterial({ color: '#2a1712', roughness: 0.65, clearcoat: 0.3 }), '1.,.4,.08', '.7', 'vec3 k=cell(vO*17.+fbm(vO*20.)*.6); float e=smoothstep(.2,.0,k.y-k.x); float pu=.7+.3*sin(uT*3.+vO.y*30.); totalEmissiveRadiance+=mix(vec3(1.,.25,.03),vec3(1.,.75,.25),e*e)*e*pu*2.6;');
  else m = new THREE.MeshPhysicalMaterial(base);
  if (state === 'egg') m = new THREE.MeshPhysicalMaterial({ ...base, map: pinTexture('egg') });
  if (state === 'marble') m = rimPatch(new THREE.MeshPhysicalMaterial({ color: '#f1ece2', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.1 }), '1.,.95,.85', '.12', 'float w=fbm(vO*14.); float e=abs(fbm(vO*9.+w*1.7)-.5); diffuseColor.rgb=mix(vec3(.42,.42,.47),diffuseColor.rgb*(.86+.2*w),smoothstep(.0,.075,e)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.55,.30),smoothstep(.02,.0,abs(fbm(vO*6.+3.)-.52))*.6);');
  if (state === 'armor') { m = new THREE.MeshPhysicalMaterial({ ...base, map: pinTexture('iron'), color: '#9aa3ad', metalness: 0.75, roughness: 0.45, clearcoat: 0.2 }); }
  return (pinMats[key] = m);
}
let pigMats;
export function makePin(type) {
  const m = new THREE.Mesh(pinGeo, pinMaterial(type)); m.castShadow = true; m.receiveShadow = true;
  if (type === 'glass' || type === 'ice') m.castShadow = type === 'ice';
  if (type === 'piggy') {   // ears, snout and eyes on the head
    const M = pigMats ??= [new THREE.MeshPhysicalMaterial({ color: '#ff6fa3', roughness: 0.3, clearcoat: 1 }), new THREE.MeshBasicMaterial({ color: '#2a1230' })], add = (g, k, x, y, z, rx = 0, rz = 0, s = 1) => { const o = new THREE.Mesh(g, M[k]); o.position.set(x, y - PIN_COM, z); o.rotation.set(rx, 0, rz); o.scale.setScalar(s); m.add(o); };
    const snout = new THREE.CylinderGeometry(0.0135, 0.015, 0.014, 20), ear = new THREE.ConeGeometry(0.012, 0.024, 4), dot = new THREE.SphereGeometry(0.0042, 10, 8); add(snout, 0, 0, 0.336, 0.034, Math.PI / 2); for (const s of [-1, 1]) { add(ear, 0, s * 0.019, 0.374, 0.004, 0.15, -s * 0.45); add(dot, 1, s * 0.012, 0.35, 0.0285); add(dot, 1, s * 0.0052, 0.336, 0.0405, 0, 0, 0.7); }
  }
  return m;
}

// --- lane surface: painted boards + planar reflection + oil sheen -----------------------------------------------
export function boardsTexture(style, { w = 512, h = 4096, boards = 39, marks = true, length = 18.4, start = 0 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), bw = w / boards, Y = (d) => h * (1 - (d - start) / length);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < boards; i++) {
    let y = -rnd() * h * 0.2;
    while (y < h) {
      const len = h * (0.12 + rnd() * 0.22), col = new THREE.Color(style.boards[Math.floor(rnd() * style.boards.length)]);
      col.offsetHSL(0, 0, (rnd() - 0.5) * 0.035);
      g.fillStyle = `#${col.getHexString()}`; g.fillRect(i * bw, y, bw + 1, len);
      g.globalAlpha = 0.1; g.strokeStyle = style.grain; g.lineWidth = 1;
      for (let k = 0; k < 5; k++) { const x = i * bw + rnd() * bw; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + rnd() * 4 - 2, y + len * 0.3, x + rnd() * 4 - 2, y + len * 0.7, x + rnd() * 3 - 1.5, y + len); g.stroke(); }
      g.globalAlpha = 0.35; g.fillStyle = style.seam; g.fillRect(i * bw, y, bw, 1.5); g.globalAlpha = 1;
      y += len;
    }
    g.globalAlpha = 0.3; g.fillStyle = style.seam; g.fillRect(i * bw, 0, 1, h); g.globalAlpha = 1;
  }
  if (marks) {
    g.fillStyle = style.mark;
    const px = w / 1.066, py = h / length;
    for (let i = -3; i <= 3; i++) {                                    // arrows
      const x = w / 2 + i * bw * 5, y = Y(4.7 - Math.abs(i) * 0.24);
      g.beginPath(); g.moveTo(x, y - 0.17 * py); g.lineTo(x + 0.024 * px, y); g.lineTo(x, y - 0.03 * py); g.lineTo(x - 0.024 * px, y); g.fill();
    }
    for (const i of [-4, -3, -2, 2, 3, 4]) { g.beginPath(); g.ellipse(w / 2 + i * bw * 4, Y(2.1), 0.009 * px, 0.009 * py, 0, 0, 7); g.fill(); }
    if (style.inlay) { g.fillStyle = style.inlay; for (const s of [2.5, boards - 3.5]) g.fillRect(s * bw, 0, bw, h); }
    style.paint?.(g, { w, h, px, py, Y });
    g.fillStyle = style.foul ?? '#14212b'; g.fillRect(0, Y(0.04), w, 0.07 * py);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  return t;
}

export const reflect = { tex: { value: null }, mat: { value: new THREE.Matrix4() }, on: { value: 1 } };
export const oil = { tex: { value: null }, sheen: { value: 1 }, end: { value: 10 } };
// Any flat surface at y = 0 can use this: it samples the shared mirror image, blurred with distance.
export function glossy(params, { gloss = 0.5, oily = false, blur = 1, caustics = 0 } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0, envMapIntensity: 0.25, ...params });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tRef: reflect.tex, mRef: reflect.mat, uRef: reflect.on, uT: time, tOil: oil.tex, uSheen: oil.sheen, uOilEnd: oil.end });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 mRef; varying vec4 vRef; varying vec3 vW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wp=modelMatrix*vec4(transformed,1.); vW=wp.xyz; vRef=mRef*wp;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tRef,tOil; uniform float uRef,uT,uSheen,uOilEnd; varying vec4 vRef; varying vec3 vW;
${NOISE}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
${params.map ? 'float gx=vW.x*430.; float gf=1.-smoothstep(.35,1.1,fwidth(gx)); float gr=vn(vec3(gx,vW.z*7.,1.))*.6+vn(vec3(gx*.37,vW.z*3.1,5.))*.4; diffuseColor.rgb*=1.+(gr-.5)*.2*gf;' : ''}`)
      .replace('#include <opaque_fragment>', `
{ vec3 V=normalize(cameraPosition-vW); float ndv=saturate(V.y); float fr=.06+.94*pow(1.-ndv,3.2);
  vec2 uv=vRef.xy/vRef.w; float b=.0016*float(${blur.toFixed(2)}); vec3 r=vec3(0.);
  uv.x+=(vn(vec3(vW.x*36.6,vW.z*.6,0.))-.5)*.004;
  for(int i=-3;i<=3;i++){ float k=float(i); r+=min(texture2D(tRef,uv+vec2(k*b*.35,k*b)).rgb,vec3(6.)); } r/=7.;
  r*=mix(.16,1.,smoothstep(3.5,13.,-vW.z));   // the mirror image fades toward the bowler, so nothing ends in a hard line
  outgoingLight=mix(outgoingLight,outgoingLight*.72+r,fr*${gloss.toFixed(2)}*uRef);
  ${oily ? `float d=-vW.z; float o=smoothstep(uOilEnd+.9,uOilEnd-.9,d)*smoothstep(-.1,.4,d)*smoothstep(.533,.44,abs(vW.x));
  vec4 tr=texture2D(tOil,vec2(vW.x/1.066+.5,d/18.4)); o*=1.-tr.r*.9;
  float th=vn(vec3(vW.x*5.,vW.z*.9,uT*.03))*1.3+ndv*3.4; vec3 film=.5+.5*cos(6.2832*(th+vec3(0.,.33,.67)));
  film=mix(vec3(dot(film,vec3(.333))),film,.5); outgoingLight+=film*o*uSheen*(.008+.05*pow(1.-ndv,2.))*(.3+length(r));` : ''}
  ${caustics ? `float k1=1.-abs(vn(vec3(vW.xz*3.2,uT*.55))*2.-1.), k2=1.-abs(vn(vec3(vW.xz*4.7+9.,uT*.7))*2.-1.); outgoingLight+=vec3(.55,1.,.95)*pow(max(k1*k2,0.),5.)*${caustics.toFixed(2)};` : ''}
}
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `gloss-${!!params.map}-${gloss}-${oily}-${blur}-${caustics}`;
  return m;
}
