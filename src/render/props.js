// Things the balls conjure up when they clear the deck: lava columns, twisters, ice, rifts, glass, coins.
import * as THREE from 'three';
import { time } from './materials.js';
import { NOISE } from './glsl.js';
import { LANE } from '../lane.js';
import { canvasTex, pinPath } from './arenas.js';

const C = (c, k = 1) => new THREE.Color(c).multiplyScalar(k);
const VERT = `varying vec2 u; varying vec3 vP,vN,vV,vW; void main(){ u=uv; vP=position; vec4 q=vec4(position,1.); vec3 n=normal;
#ifdef USE_INSTANCING
q=instanceMatrix*q; n=mat3(instanceMatrix)*n;
#endif
vec4 m=modelViewMatrix*q; vW=(modelMatrix*q).xyz; vN=normalize(normalMatrix*n); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }`;
const HEAD = `varying vec2 u; varying vec3 vP,vN,vV,vW; uniform float uT,uK,uS; uniform vec3 uA,uB,uC; ${NOISE}
float line(float d,float w){ return smoothstep(w,0.,abs(d)); }
void out4(vec3 c,float a){ gl_FragColor=vec4(c*a,a*uS); }`;      // uS: 0 = pure light, 1 = solid
const FRAG = {
  column: `void main(){ float e=pow(abs(dot(vN,vV)),1.3); float a=u.x*6.2832; vec3 q=vec3(cos(a)*1.4,u.y*3.2-uT*2.6,sin(a)*1.4); float n=fbm(q*1.5+fbm(q*2.3)*.7); float top=smoothstep(uK,uK-.3,u.y+(n-.5)*.42); vec3 c=mix(uC,uB,smoothstep(.28,.5,n)); c=mix(c,uA,smoothstep(.45,.7,n*(.55+e*.6))); out4(c,min(1.,e*top*(.3+1.1*smoothstep(.2,.6,n))*smoothstep(0.,.04,uK))); }`,
  twister: `void main(){ float e=.25+.75*pow(abs(dot(vN,vV)),.8); float a=u.x*6.2832+u.y*7.-uT*8.5; float n=fbm(vec3(cos(a)*2.,u.y*4.2,sin(a)*2.)); float n2=vn(vec3(cos(a+u.y*3.)*5.,u.y*16.,sin(a+u.y*3.)*5.)); float s=smoothstep(.36,.66,n*.75+n2*.3); vec3 c=mix(uC,uB,n2); c=mix(c,uA,smoothstep(.62,.8,n+n2*.15)); out4(c,s*e*smoothstep(uK,uK-.25,u.y)*smoothstep(0.,.08,u.y)*.85); }`,
  sigil: `void main(){ vec2 p=u*2.-1.; float r=length(p),a=atan(p.y,p.x); float w=.012+fwidth(r); float l=line(r-.95,w)+line(r-.8,w*.7)+line(r-.36,w*.8); l+=line(r-.875,.035)*step(.55,fract(a*28./6.2832+uT*.3)); float t=uT*.55; for(int i=0;i<5;i++){ float q=t+float(i)*1.2566; l+=line(dot(p,vec2(cos(q),sin(q)))-.247,w*.8)*step(r,.8); } for(int i=0;i<3;i++){ float q=-t*1.6+float(i)*2.0944; l+=line(dot(p,vec2(cos(q),sin(q)))-.18,w*.7)*step(r,.36); } float ap=smoothstep(uK*6.5,uK*6.5-.5,a+3.1416+.3); out4(mix(uB,uA,l*.5),min(1.,l)*ap+smoothstep(1.,.2,r)*.10*uK); }`,
  portal: `void main(){ vec2 p=u*2.-1.; float r=length(p)/max(uK,.001),a=atan(p.y,p.x); float n=fbm(vec3(cos(a+r*3.-uT*3.)*1.6,sin(a+r*3.-uT*3.)*1.6,r*3.)); float rim=smoothstep(.2,.0,abs(r-.86-(n-.5)*.16)); float hole=smoothstep(.9,.8,r); vec3 c=mix(uC*.35,uB,n*hole*(.2+r*.7)); c+=uA*rim*1.3; float al=max(hole,rim)*step(r,1.); gl_FragColor=vec4(c*al,al); }`,
  snow: `void main(){ vec2 p=u*2.-1.; float r=length(p),a=atan(p.y,p.x)+uT*.12; float s=1.0472; a=abs(mod(a+s*.5,s)-s*.5); vec2 q=r*vec2(cos(a),sin(a)); float w=.017+fwidth(r); float l=line(q.y,w*1.4)*step(q.x,.93); for(int i=0;i<4;i++){ float x=.26+float(i)*.19; float len=.26-float(i)*.045; vec2 d=q-vec2(x,0.); vec2 n=vec2(.5,.866); float t=dot(d,n); l+=line(dot(d,vec2(-n.y,n.x)),w)*step(0.,t)*step(t,len); } l+=line(q.x*.866+q.y*.5-.17,w); l=min(1.,l)*smoothstep(uK,uK-.15,r); out4(mix(uB,uA,l),l+exp(-r*3.)*.22*uK); }`,
  whirl: `void main(){ vec2 p=u*2.-1.; float r=length(p),a=atan(p.y,p.x); float q=a*1.+5./(r+.22)-uT*4.5; float n=fbm(vec3(cos(q)*2.2,sin(q)*2.2,r*4.)); float s=smoothstep(.34,.72,n); vec3 c=mix(uC,uB,s); c=mix(c,uA,smoothstep(.62,.78,n)); float al=smoothstep(uK,uK-.25,r)*(.55+.45*s); c*=smoothstep(.02,.3,r); gl_FragColor=vec4(c*al,al); }`,
  rays: `void main(){ vec2 p=u*2.-1.; float r=length(p),a=atan(p.y,p.x); float k=14.; float f=fract(a*k/6.2832+uT*.07); float w=fwidth(a)*k/6.2832+.01; float s=smoothstep(.25-w,.25,f)*smoothstep(.75+w,.75,f); float al=smoothstep(uK,uK-.2,r)*smoothstep(.1,.3,r)*(1.-r*.55); out4(mix(uB,uA,s),al*(.35+.65*s)); }`,
  rift: `void main(){ vec2 p=(u*2.-1.); float y=p.y; float n=fbm(vec3(y*3.1,1.7,uT*.1))-.45, j=fbm(vec3(y*11.,4.,0.))-.5; float w=uK*(.52+j*.35)*pow(max(0.,1.-y*y),.6); float d=abs(p.x-n*.3)-w; float in1=smoothstep(.012,-.012,d); vec3 q=vec3(p.x*1.6+uT*.015,p.y*1.2,1.); float m=fbm(q*2.2+fbm(q*3.)); vec3 k1=cell(q*13.); vec3 sp=mix(vec3(.01,.004,.04),uC,smoothstep(.35,.8,m)); sp=mix(sp,uB,smoothstep(.55,.9,m)*.8); sp+=vec3(1.)*smoothstep(.1,.0,k1.x)*step(.55,k1.z)*2.; float ed=exp(-abs(d)*26.)*smoothstep(0.,.05,uK); float al=max(in1,min(1.,ed)); gl_FragColor=vec4(sp*in1+uA*ed*1.6,al*in1+ed*.3*(1.-in1)); }`,
  crack: `void main(){ vec2 p=vP.xy; float n=fbm(vec3(p.y*3.,1.,0.))-.47,j=fbm(vec3(p.y*13.,7.,0.))-.5; float d=abs(p.x-n*.34)-uK*(.075+j*.09)*smoothstep(.66,.45,abs(p.y)); vec3 k=cell(vec3(p*5.2,1.)); float br=smoothstep(.055,.0,k.y-k.x)*smoothstep(uK*.62,.0,abs(p.x-n*.34)); float in1=smoothstep(.01,-.01,d); float m=fbm(vec3(p*6.,uT*.7)); vec3 c=mix(uB,uA,smoothstep(.4,.7,m)); float dark=smoothstep(.06,.0,d); float al=max(max(in1,br),dark*.8)*step(.01,uK); gl_FragColor=vec4(c*max(in1,br*.9)*1.4,al); }`,
  streak: `void main(){ float br=.55+.45*vn(vec3(u.x*5.,u.y*19.,uS*3.)); float ed=smoothstep(0.,.16,u.y+(vn(vec3(u.x*26.,1.,0.))-.5)*.14)*smoothstep(1.,.84,u.y+(vn(vec3(u.x*22.,5.,0.))-.5)*.14); float head=smoothstep(uK,uK-.03,u.x+(vn(vec3(u.y*9.,2.,1.))-.5)*.08), tail=smoothstep(uK-.95,uK-.45,u.x); vec3 c=mix(uB,uA,smoothstep(.35,.75,u.y+(br-.7)*.6)); float al=ed*head*tail*smoothstep(.42,.6,br); gl_FragColor=vec4(c*al,al); }`,
  globe: `void main(){ float f=1.-abs(dot(vN,vV)); vec3 p=normalize(vP); float w=abs(fbm(p*2.3+vec3(0.,uT*.8,0.))-.5), w2=abs(fbm(p*4.4+vec3(uT*.9,2.,0.))-.5); float e=smoothstep(.045,.0,w)+.6*smoothstep(.03,.0,w2); out4(mix(uB,uA,e),min(1.,e*.95+pow(f,2.4)*.9+.05)*uK); }`,
  shell: `void main(){ float f=pow(1.-abs(dot(vN,vV)),2.2); out4(mix(uB,uA,f),f*(1.-uK)*1.5); }`,
  bubble: `void main(){ float d=abs(dot(vN,vV)),f=pow(1.-d,2.6); vec3 film=.5+.5*cos(6.2832*(d*1.4+vP.y*2.+vec3(0.,.33,.67))); float hi=smoothstep(.93,.98,dot(vN,normalize(vec3(-.45,.6,.7)))); gl_FragColor=vec4(mix(uB,uA,f)*f*1.1+film*f*.35+hi*1.3+uB*.05,f*.35+hi+.05); }`,
  beam: `void main(){ float f=pow(abs(dot(vN,vV)),1.6); out4(uA,f*pow(1.-u.y,1.4)*uK*.75); }`,
  bar: `void main(){ float f=pow(abs(dot(vN,vV)),1.5); float n=vn(vec3(vP.y*7.-uT*9.,u.x*5.,0.)); out4(mix(uB,uA,f),f*(.7+.5*n)*uK); }`,
};
// These melt away just before the side walls instead of being cut off by them.
const SOFT = new Set(['streak', 'globe', 'twister', 'column', 'bubble', 'whirl', 'sigil', 'snow', 'portal', 'bar', 'crack']);
const mat = (kind, { a = '#fff', b = '#fff', c = '#000', k = 0, s = 0, gain = 1.6, side = THREE.DoubleSide } = {}) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uT: time, uK: { value: k }, uS: { value: s }, uA: { value: C(a, gain) }, uB: { value: C(b, gain * 0.8) }, uC: { value: C(c, gain * 0.6) } }, vertexShader: VERT, fragmentShader: HEAD + (SOFT.has(kind) ? FRAG[kind].replace('void main()', 'void body()') + ' void main(){ body(); if(vW.z<-14.5) gl_FragColor*=smoothstep(.815,.66,abs(vW.x)); }' : FRAG[kind]) });
const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.renderOrder = 12; o.frustumCulled = false; return o; };
const flare = (r0, r1, h, p = 1) => { const pts = []; for (let i = 0; i <= 24; i++) { const y = i / 24; pts.push(new THREE.Vector2(r0 + (r1 - r0) * y ** p, y * h)); } return new THREE.LatheGeometry(pts, 48); };
const cache = {}, once = (k, f) => (cache[k] ??= f());

export const column = (o, r = 0.22, h = 1.6) => mesh(once(`c${r},${h}`, () => flare(r, r * 1.7, h, 2.4)), mat('column', o));
export const twister = (o, r = 0.6, h = 1.5) => mesh(once(`t${r},${h}`, () => flare(r * 0.12, r, h, 1.5)), mat('twister', o));
export const disc = (kind, r, o) => mesh(once(`d${r}`, () => new THREE.PlaneGeometry(r * 2, r * 2)), mat(kind, o));
export const plane = (kind, w, h, o) => mesh(once(`p${w},${h}`, () => new THREE.PlaneGeometry(w, h)), mat(kind, o));
export const globe = (o, kind = 'globe') => mesh(once('g', () => new THREE.SphereGeometry(1, 48, 32)), mat(kind, o));
export const torus = (color, r = 0.5, w = 0.02, k = 2.4) => mesh(once(`o${r},${w}`, () => new THREE.TorusGeometry(r, w, 12, 72)), new THREE.MeshBasicMaterial({ color: C(color, k), toneMapped: false, transparent: true }));
export const bar = (o, r = 0.05) => { const m = mesh(once(`b${r}`, () => new THREE.CylinderGeometry(r, r, 1, 20, 1, true)), mat('bar', o)), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(); m.span = (a, b) => { d.subVectors(b, a); m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(1, d.length(), 1); m.quaternion.setFromUnitVectors(up, d.normalize()); }; return m; };
// A paint stroke through a list of points; uK runs the brush along it.
export function streak(pts, o, w = 0.16) {
  const cv = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), N = 90, P = [], U = [], I = [];
  for (let i = 0; i <= N; i++) { const p = cv.getPoint(i / N), t = cv.getTangent(i / N), l = Math.hypot(t.x, t.y) || 1, q = w * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, 0.12 + i / N * 0.95))); for (const s of [-1, 1]) { P.push(p.x - t.y / l * q * s, p.y + t.x / l * q * s, p.z); U.push(i / N, s * 0.5 + 0.5); } if (i < N) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); const m = mesh(g, mat('streak', { s: Math.random(), gain: 1.2, ...o })); m.path = cv; m.own = true; return m;
}
// A sheet of glass that is already broken: uC draws the cracks, uK throws the pieces.
export function pane(w = 2.1, h = 1.6, { cx = 0, cy = 0, split = false } = {}) {
  const g = once(`pane${w},${h},${split}`, () => {
    const P = [], A = [], V = [], E = [], R = 8, T = 18, R0 = () => Math.random() - 0.5, pt = Array.from({ length: R + 1 }, (_, r) => Array.from({ length: T }, (_, t) => { const a = (t + (r % 2) * 0.3) / T * 6.2832 + R0() * 0.18, q = r === 0 ? 0 : (r / R) ** 1.5 * Math.hypot(w, h) * 0.52 * (1 + R0() * 0.14); return [Math.max(-w / 2, Math.min(w / 2, Math.cos(a) * q)), Math.max(-h / 2, Math.min(h / 2, Math.sin(a) * q))]; }));
    for (let r = 0; r < R; r++) for (let t = 0; t < T; t++) { const q = [pt[r][t], pt[r][(t + 1) % T], pt[r + 1][(t + 1) % T], pt[r + 1][t]], c = [0, 1].map((k) => q.reduce((a, p) => a + p[k], 0) / 4), v = split ? [Math.sign(c[0] || 1) * (1.1 + Math.random() * 0.5), R0() * 0.3, 0.2 + Math.random() * 0.5] : [c[0] * (0.7 + Math.random()), c[1] * 0.6 + 0.5 + Math.random() * 0.7, 0.7 + Math.random() * 2.1], s = [R0() * 9, R0() * 9, R0() * 6, Math.hypot(...c)]; for (let k = 0; k < 4; k++) { const a = q[k], b = q[(k + 1) % 4]; for (const [p, e] of [[c, 1], [a, 0], [b, 0]]) { P.push(p[0], p[1], 0); A.push(c[0], c[1], s[3], e); V.push(...v); E.push(s[0], s[1], s[2]); } } }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('aA', new THREE.Float32BufferAttribute(A, 4)); b.setAttribute('aV', new THREE.Float32BufferAttribute(V, 3)); b.setAttribute('aE', new THREE.Float32BufferAttribute(E, 3)); return b;
  });
  return mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uK: { value: 0 }, uC: { value: 0 }, uA: { value: 1 } },
    vertexShader: 'attribute vec4 aA; attribute vec3 aV,aE; uniform float uK; varying vec3 vN,vV; varying float vE,vR; varying vec2 vQ; mat3 rot(vec3 e){ vec3 s=sin(e),c=cos(e); return mat3(c.y*c.z,c.y*s.z,-s.y,s.x*s.y*c.z-c.x*s.z,s.x*s.y*s.z+c.x*c.z,s.x*c.y,c.x*s.y*c.z+s.x*s.z,c.x*s.y*s.z-s.x*c.z,c.x*c.y); } void main(){ float t=uK; vec3 c=vec3(aA.xy,0.); mat3 r=rot(aE*t); vec3 p=c+r*(position-c)+aV*t+vec3(0.,-1.1*t*t,0.); vec4 m=modelViewMatrix*vec4(p,1.); vN=normalize(normalMatrix*(r*vec3(0.,0.,1.))); vV=normalize(-m.xyz); vE=aA.w; vR=aA.z; vQ=position.xy; gl_Position=projectionMatrix*m; }',
    fragmentShader: 'varying vec3 vN,vV; varying float vE,vR; varying vec2 vQ; uniform float uC,uA; void main(){ float d=abs(dot(vN,vV)),f=pow(1.-d,2.); float cr=smoothstep(.09,.0,vE)*smoothstep(uC,uC-.15,vR); float sh=smoothstep(.06,.0,abs(fract((vQ.x+vQ.y*.6)*.8+.2)-.5)-.09)*.10; float hi=pow(max(0.,dot(vN,normalize(vec3(-.4,.55,.73)))),40.)*.5; vec3 c=vec3(.75,1.,.97)*(f*.7+cr*1.1+sh+hi+.035); gl_FragColor=vec4(c*uA,(f*.4+cr*.5+.05)*uA); }' }));
}

// --- crowds of small solid things, each placed by a function of (index, seconds) ---------------------------------------
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), K = new THREE.Vector3();
// Loose pieces bounce off the side walls and the cushion like everything else.
const foldX = (x, r) => { const w = LANE.kickback - r, a = Math.abs(x); return a <= w ? x : Math.sign(x) * Math.max(-w, 2 * w - a); }, BACK = -(LANE.length + LANE.deck + LANE.pitLength), HALL = -LANE.length + 0.4;
export function swarm(geo, material, n, fn, colors) {
  const m = new THREE.InstancedMesh(geo, material, n); m.frustumCulled = false; m.castShadow = !material.transparent; m.step = (t) => { for (let i = 0; i < n; i++) { const [x, y, z, rx = 0, ry = 0, rz = 0, s = 1, sy = 1] = fn(i, t), into = z < HALL && y > -0.5 && y < 1.7; m.setMatrixAt(i, M.compose(V.set(into ? foldX(x, 0.05 * s) : x, y, into && z < BACK + 0.06 ? 2 * BACK + 0.12 - z : z), Q.setFromEuler(E.set(rx, ry, rz)), K.set(s, s * sy, s))); } m.instanceMatrix.needsUpdate = true; }; if (colors) for (let i = 0; i < n; i++) m.setColorAt(i, new THREE.Color(colors[i % colors.length])); m.step(0); return m;
}
const solid = (o) => new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 1, ...o });
export const geos = {
  get coin() { return once('coin', () => new THREE.CylinderGeometry(0.062, 0.062, 0.013, 28)); },
  get rock() { return once('rock', () => { const g = new THREE.IcosahedronGeometry(0.06, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.28 * Math.sin(x * 90 + y * 60) * Math.cos(z * 80); p.setXYZ(i, x * k, y * k * 0.8, z * k); } g.computeVertexNormals(); return g; }); },
  get crystal() { return once('crystal', () => { const g = new THREE.CylinderGeometry(0.045, 0.06, 0.34, 6, 1), t = new THREE.ConeGeometry(0.045, 0.13, 6); g.translate(0, 0.17, 0); t.translate(0, 0.405, 0); return join(g, t); }); },
  get ball() { return once('ball', () => new THREE.SphereGeometry(1, 28, 20)); },
  get star() { return once('star', () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? 0.022 : 0.052; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1 }); }); },
  get half() { return once('half', () => { const g = new THREE.SphereGeometry(1, 40, 28, 0, Math.PI), c = new THREE.CircleGeometry(1, 40); c.rotateY(Math.PI); return { dome: g, cut: c }; }); },
};
function join(a, b) { a = a.toNonIndexed(); b = b.toNonIndexed(); const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) { const x = a.attributes[k], y = b.attributes[k], t = new Float32Array(x.array.length + y.array.length); t.set(x.array); t.set(y.array, x.array.length); g.setAttribute(k, new THREE.BufferAttribute(t, x.itemSize)); } g.computeVertexNormals(); return g; }
export const mats = {
  get gold() { return once('gold', () => { const face = canvasTex(128, 128, (c) => { c.fillStyle = '#f2b21c'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#fff0a8'; c.lineWidth = 7; c.beginPath(); c.arc(64, 64, 54, 0, 7); c.stroke(); c.translate(64, 66); c.fillStyle = '#a86a00'; pinPath(c, 82); c.fill(); }), o = { metalness: 0.85, roughness: 0.24, clearcoat: 0.5, emissive: '#7a4a00', emissiveIntensity: 0.5 }; return [solid({ ...o, color: '#ffcf4a' }), solid({ ...o, map: face }), solid({ ...o, map: face })]; }); },
  get rock() { return once('rockm', () => new THREE.MeshStandardMaterial({ color: '#3a2a26', roughness: 0.95, flatShading: true, emissive: '#ff4a10', emissiveIntensity: 0.55 })); },
  get stone() { return once('stonem', () => new THREE.MeshStandardMaterial({ color: '#8d86a8', roughness: 0.95, flatShading: true })); },
  get ice() { return once('icem', () => solid({ color: '#a9e4ff', roughness: 0.06, transparent: true, opacity: 0.78, envMapIntensity: 2.2, flatShading: true, emissive: '#2a86c8', emissiveIntensity: 0.35 })); },
  get gloss() { return once('glossm', () => solid({ color: '#ffffff', roughness: 0.18 })); },
  get star() { return once('starm', () => solid({ color: '#ffd64a', emissive: '#ffb300', emissiveIntensity: 0.9 })); },
  get steel() { return once('steelm', () => solid({ color: '#b9c2cf', metalness: 0.95, roughness: 0.28, clearcoat: 0.3 })); },
  get ghost() { return once('ghostm', () => mat('bubble', { a: '#e8fbff', b: '#8fd8ff', gain: 1.5 })); },
  get bubble() { return once('bubm', () => mat('bubble', { a: '#d9ff8a', b: '#8fe02a', gain: 1.3 })); },
  get rubber() { return once('rubm', () => solid({ color: '#ff3b5c', roughness: 0.45 })); },
};
// Rubber band from post to post through the pouch.
export function band(x = 0.7, y = 0.42, z = -15.35) {
  const g = new THREE.Group(), cyl = once('cyl', () => new THREE.CylinderGeometry(0.02, 0.02, 1, 12)), a = new THREE.Mesh(cyl, mats.rubber), b = new THREE.Mesh(cyl, mats.rubber), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), e = [new THREE.Vector3(-x, y, z), new THREE.Vector3(x, y, z)];
  for (const p of e) { const post = new THREE.Mesh(once(`post${y}`, () => new THREE.CapsuleGeometry(0.035, y, 6, 16)), mats.steel); post.position.set(p.x, y / 2, z); post.castShadow = true; g.add(post); } g.add(a, b);
  g.pull = (px, py, pz) => { [a, b].forEach((m, i) => { d.set(px, py, pz).sub(e[i]); const l = d.length(); m.position.copy(e[i]).addScaledVector(d, 0.5); m.scale.set(1.25 - Math.min(0.7, l * 0.35), l, 1.25 - Math.min(0.7, l * 0.35)); m.quaternion.setFromUnitVectors(up, d.divideScalar(l || 1)); }); }; g.pull(0, y, z); return g;
}
// One of each, so every shader is compiled while the title is up and nothing hitches mid-game.
export function sampler() {
  const g = new THREE.Group(); for (const k of Object.keys(FRAG)) g.add(plane(k, 0.01, 0.01, {})); g.add(pane(0.02, 0.02)); for (const m of ['gold', 'rock', 'stone', 'ice', 'gloss', 'star', 'steel', 'ghost', 'bubble', 'rubber']) g.add(swarm(geos.ball, m === 'gold' ? mats.gold[1] : mats[m], 1, () => [0, -9, 0]), new THREE.Mesh(geos.ball, m === 'gold' ? mats.gold[0] : mats[m])); return g;
}
export const paint = (m, o) => { const u = m.material.uniforms; for (const [k, v] of Object.entries(o)) u[k].value = v; };
