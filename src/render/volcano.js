// The volcano: a lane across a lava lake inside a cavern. One slow heartbeat drives the magma, the light, the fountains and the rumble.
import * as THREE from 'three';
import { LANE } from '../lane.js';
import { time } from './materials.js';
import { NOISE } from './glsl.js';
import { grain } from './grain.js';

const { sin, cos, PI, max, min, abs } = Math, END = LANE.length + LANE.deck, RATE = 1.75, beat = { value: 0 }, dust = new THREE.Color();
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), K = new THREE.Vector3(), E = new THREE.Euler();
// The pulse travels: it starts under the pins and rolls out through the lake.
const PULSE = `float pulse(vec3 w){ float a=.5+.5*sin(uT*${RATE.toFixed(2)}-length(w.xz-vec2(0.,-16.))*.30); return a*a*(3.-2.*a); }`;
const HEAT = 'vec3 heat(float x){ x=clamp(x,0.,1.); return mix(mix(vec3(.10,.006,.002),vec3(.95,.10,.008),smoothstep(0.,.4,x)),mix(vec3(1.25,.25,.015),vec3(1.9,.74,.10),smoothstep(.70,1.,x)),smoothstep(.34,.8,x)); }';

// Rock with real relief. Cracks near the lava glow and breathe; `low`..`high` is the height where the glow fades out.
function rock({ color = '#54433f', scale = 1, low = -1.8, high = 0.6, glow = 1, bump = 0.05, key = '' } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = time; s.uniforms.tN = { value: grain() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vG;').replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
vW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz; vG=mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal;
#else
vW=(modelMatrix*vec4(transformed,1.)).xyz; vG=mat3(modelMatrix)*objectNormal;
#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW,vG; uniform float uT; uniform sampler2D tN; float gH,gC; vec4 tri(vec3 p){ vec3 w=pow(abs(normalize(vG)),vec3(5.)); w/=w.x+w.y+w.z; return texture2D(tN,p.zy)*w.x+texture2D(tN,p.xz)*w.y+texture2D(tN,p.xy)*w.z; } ${PULSE} ${HEAT}`).replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 p=vW*${scale.toFixed(2)}; vec4 A=tri(p*.15), B=tri(p*.62+.31), C=tri(p*2.3); float n=A.g*.7+B.g*.3; gC=A.r+(B.g-.5)*.10; float pit=smoothstep(.60,.72,C.b); gH=n*1.0+B.g*.35+C.g*.16+smoothstep(.0,.16,gC)*.40-smoothstep(.10,.0,B.r)*.10-pit*.06; diffuseColor.rgb*=(.30+1.15*n)*(.62+.76*C.g)*(.38+.62*smoothstep(.0,.14,gC))*(.78+.22*smoothstep(.0,.10,B.r)); diffuseColor.rgb*=mix(vec3(1.),vec3(1.45,.95,.74),smoothstep(.45,.75,A.a)); diffuseColor.rgb+=vec3(.10,.09,.085)*smoothstep(.55,.8,B.g); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 q=-vViewPosition, dx=dFdx(q), dy=dFdy(q), a=cross(dy,normal), b=cross(normal,dx); float d=dot(dx,a); vec3 g=sign(d)*(dFdx(gH)*a+dFdy(gH)*b); normal=normalize(abs(d)*normal-${bump.toFixed(3)}*g*smoothstep(26.,6.,length(q))); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ float h=smoothstep(${high.toFixed(2)},${low.toFixed(2)},vW.y), b=pulse(vW); float c=smoothstep(.10+.05*b,.0,gC); totalEmissiveRadiance+=heat(c*(.48+.52*b)*h*1.25)*step(.02,c*h)*${glow.toFixed(2)}+vec3(.55,.09,.012)*h*h*(.18+.42*b)*${glow.toFixed(2)}; }`);
  };
  m.customProgramCacheKey = () => `rock${scale}${low}${high}${glow}${bump}${key}`; return m;
}
const flat = (frag, o = {}) => new THREE.ShaderMaterial({ uniforms: { uT: time, uB: beat, tN: { value: grain() } }, vertexShader: 'varying vec3 vW; varying vec2 vUv; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `uniform float uT,uB; uniform sampler2D tN; varying vec3 vW; varying vec2 vUv; ${NOISE} ${PULSE} ${HEAT} ${frag}`, ...o });
// Molten rock seen from above: dark plates drifting on something very bright. The cracks open as the pulse passes.
const LAVA = `vec3 lava(vec2 g,float b){ float t=uT; vec2 w=texture2D(tN,g*.050+vec2(0.,t*.0035)).ga-.5; vec2 p=g*.115+w*vec2(.20,.10)+vec2(0.,t*.006); vec4 A=texture2D(tN,p), B=texture2D(tN,p*3.1+w*.12+vec2(t*.004,0.)), C=texture2D(tN,p*9.+vec2(0.,-t*.01)); float e=A.r, fine=B.g*.65+C.g*.35, pool=smoothstep(.52,.70,texture2D(tN,g*.042+.4).g);
  float open=mix(.07,.27,b)+pool*.32; float x=smoothstep(open,.0,e-(fine-.5)*.22); float vein=smoothstep(.07+.09*b,.0,B.r)*.44*b; float swirl=.70+.30*sin(fine*30.+t*.9);
  vec3 plate=vec3(.060,.036,.034)*(.15+2.6*fine*fine)+vec3(.05,.035,.03)*smoothstep(.55,.8,C.b); vec3 c=plate+heat(vein)*step(.01,vein)+vec3(1.,.13,.01)*exp(-max(0.,e-open)*7.)*(.08+.40*b); c=mix(c,heat((.42+.30*b+.14*pool)*swirl+x*.22),smoothstep(.02,.5,x)); return c; }`;

export function volcano(g, sign, kit) {
  const { laneKit, box, glow, shader, dome, rr } = kit;
  const gutter = flat(`${LAVA} void main(){ float b=pulse(vW); vec3 c=lava(vec2(vW.x*4.6+sign(vW.x)*uT*.02,vW.z*2.1+uT*.35),b*.6); float d=smoothstep(.02,-.075,vW.y); gl_FragColor=vec4(mix(vec3(.055,.028,.024),c*.62,d),1.); }`, { side: THREE.DoubleSide });
  laneKit(g, { wood: { boards: ['#5c352a', '#6b3d2d', '#4d2c24', '#754430'], grain: '#1d0f0c', seam: '#120806', mark: '#ffa040', foul: '#ff6a1f', inlay: '#a8401a' }, gutterMat: gutter, capMat: rock({ color: '#6b5148', scale: 3.4, low: -0.35, high: 0.12, glow: 0.8, bump: 0.014, key: 'cap' }), innerMat: rock({ color: '#4d4148', scale: 1.7, low: -0.6, high: 0.9, glow: 0.5, bump: 0.03, key: 'in' }), strip: '#ff5a1a', bulbs: ['#ff7a26', '#ffd25e', '#ff5a1a'], house: '#4c3632', houseOut: '#3a2c30', curtain: ['#0d0a14', '#4a3a52'], belt: ['#17111a', '#4c3a4a'], trim: '#ff7a26', deckLight: '#ffe4c8', backLight: '#ffb98a', deckK: 5.4, gloss: 0.72 }, sign);

  g.add(dome(`void main(){ vec3 d=normalize(vP); float h=d.y; vec3 c=mix(vec3(1.05,.34,.08),vec3(.40,.07,.08),smoothstep(-.02,.24,h)); c=mix(c,vec3(.07,.025,.06),smoothstep(.15,.6,h)); float s=fbm(d*vec3(3.,7.,3.)+vec3(uT*.02,-uT*.015,0.)), s2=fbm(d*vec3(9.,18.,9.)+s*2.); c=mix(c,c*.28,smoothstep(.42,.66,s*.7+s2*.3)*smoothstep(.0,.2,h)); gl_FragColor=vec4(c,1.); }`));
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), flat(`${LAVA} void main(){ float b=pulse(vW); vec3 c=lava(vW.xz*vec2(1.,.72),b); float f=smoothstep(16.,58.,length(vW.xz-vec2(0.,-8.))); gl_FragColor=vec4(mix(c,vec3(.72,.16,.045),f),1.); }`)); lake.rotation.x = -PI / 2; lake.position.set(0, -1.55, -14); lake.userData.floor = true; g.add(lake);

  // the cavern: walls that lean in, a broken roof with teeth, open sky and the cone at the far end
  const wallM = rock({ color: '#5a4640', scale: 0.75, low: -1.6, high: 2.2, glow: 0.95, bump: 0.16, key: 'wall' });
  const skin = (w, h, a, b, f) => { const q = new THREE.PlaneGeometry(w, h, a, b), p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, f(p.getX(i), p.getY(i))); q.computeVertexNormals(); return q; };
  const crag = (x, y) => 0.8 * sin(x * 0.55) * cos(y * 0.5) + 0.45 * sin(x * 1.7 + y * 1.1) + 0.25 * abs(sin(x * 3.1 - y * 2.3)) + 0.12 * sin(x * 7.3 + y * 5.1);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(skin(36, 11, 130, 44, (x, y) => crag(x + s * 9, y) + 0.055 * (y + 3) ** 2 - (y < -2.4 ? (-2.4 - y) * -0.7 : 0)), wallM); w.rotation.y = -s * PI / 2; w.position.set(s * 6.6, 3.0, -8); w.receiveShadow = true; g.add(w); }
  const roof = new THREE.Mesh(skin(17, 28, 60, 90, (x, y) => crag(x * 1.2, y) - 0.02 * x * x), wallM); roof.rotation.x = PI / 2; roof.position.set(0, 7.4, -3); g.add(roof);
  const tooth = new THREE.ConeGeometry(0.5, 1, 9, 6); tooth.rotateX(PI); { const p = tooth.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.16 * sin(a * 3 + p.getY(i) * 7) + 0.1 * sin(a * 5 - p.getY(i) * 13); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } tooth.computeVertexNormals(); }
  const T = 64, teeth = new THREE.InstancedMesh(tooth, wallM, T); for (let i = 0; i < T; i++) { const s = i % 2 ? 1 : -1, x = s * rr(0.6, 6.2), h = rr(0.7, 2.6) * (0.55 + abs(x) / 9); teeth.setMatrixAt(i, M.compose(V.set(x, 7.1 - h / 2, rr(4, -16)), Q.setFromEuler(E.set(rr(-0.08, 0.08), rr(0, 6), rr(-0.08, 0.08))), K.set(rr(0.5, 1.3), h, rr(0.5, 1.3)))); } roof.userData.floor = teeth.userData.floor = true; g.add(teeth);

  // basalt columns, chipped along the top, glowing where they stand in the lake
  const colM = rock({ color: '#6a5650', scale: 1.5, low: -1.6, high: -0.5, glow: 1, bump: 0.05, key: 'col' }), hex = new THREE.CylinderGeometry(0.47, 0.52, 1, 6, 1); { const top = new THREE.CylinderGeometry(0.38, 0.47, 0.06, 6, 1); top.translate(0, 0.53, 0); const P = [], N = []; for (const q of [hex.toNonIndexed(), top.toNonIndexed()]) { P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); } hex.deleteAttribute('uv'); hex.setIndex(null); hex.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); hex.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); hex.computeVertexNormals(); }
  const n = 250, col = new THREE.InstancedMesh(hex, colM, n); for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, wing = i > 169, z = wing ? rr(-17.4, -29) : rr(3, -24), near = max(0, 1 - abs(z + 16) / 12), x = wing ? s * rr(1.75, 5.5) : s * (rr(2.5, 6.4) + 0.4), h = wing ? rr(1.0, 2.4) + (abs(x) - 1.7) * 0.35 : rr(0.5, 1.7) + (abs(x) - 2) * 0.42 + near * 0.6; col.setMatrixAt(i, M.compose(V.set(x, -1.8 + h / 2, z), Q.setFromEuler(E.set(rr(-0.03, 0.03), rr(0, 1), rr(-0.03, 0.03))), K.set(rr(0.7, 1.35), h, rr(0.7, 1.35)))); } col.castShadow = col.receiveShadow = true; g.add(col);
  const pierM = rock({ color: '#6a5048', scale: 1.9, low: -1.6, high: 0, glow: 1.1, bump: 0.035, key: 'pier' }), pier = box(1.78, 1.5, END + 7, pierM, 0, -0.99, -END / 2 + 3.4); g.add(pier);
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) g.add(box(0.26, 1.5, 0.5, pierM, s * 0.94, -1.0, 1.4 - i * 2.1));

  // lava falls down the cavern walls
  const fallM = flat(`void main(){ vec2 u=vUv; float b=pulse(vW); float t=uT*(.55+.0*b); float a=texture2D(tN,vec2(u.x*.45,u.y*.24+t*.13)).g, n=texture2D(tN,vec2(u.x*.8+a*.15,u.y*.34+t*.2)).g, s=texture2D(tN,vec2(u.x*3.2,u.y*.16+t*.27)).g; float w=.40+.08*sin(u.y*9.+t*2.)+.06*n; float edge=smoothstep(w,w-.12,abs(u.x-.5)); vec3 c=heat(.12+n*.62+s*.20+b*.20+(1.-u.y)*.06); c=mix(c,vec3(.10,.03,.02),smoothstep(.58,.70,texture2D(tN,vec2(u.x*.7+.3,u.y*.42+t*.18)).g)*.75); gl_FragColor=vec4(c,edge*smoothstep(1.,.96,u.y)); }`, { transparent: true, side: THREE.DoubleSide });
  const FALLS = [[-1, -5.2, 1.5, 5.6], [1, -9.4, 1.9, 6.4], [-1, -14.6, 2.2, 6.8], [1, -2.2, 1.2, 5.0], [1, -17.5, 1.6, 6.4]]; for (const [s, z, w, h] of FALLS) { const q = new THREE.PlaneGeometry(w, h, 10, 40), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h + 0.5; p.setZ(i, 0.55 * (1 - y) ** 2 + 0.22 * cos(p.getX(i) / w * PI) + 0.06 * sin(p.getX(i) * 6 + y * 5)); } q.computeVertexNormals(); const f = new THREE.Mesh(q, fallM); f.rotation.y = -s * PI / 2; f.position.set(s * 5.35, -1.55 + h / 2, z); g.add(f); }

  // the cone outside, with its plume
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 6.4, 5.4, 64, 14, true), rock({ color: '#4a3230', scale: 0.8, low: 0.5, high: 4.2, glow: 0.9, bump: 0.1, key: 'cone' })); { const p = cone.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.1 * sin(a * 9 + p.getY(i)) + 0.05 * sin(a * 23); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } cone.geometry.computeVertexNormals(); } cone.position.set(-4.3, 0.9, -46); g.add(cone);
  const plume = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 8.5), flat('void main(){ vec2 u=vUv-.5; float n=fbm(vec3(u.x*5.,u.y*4.-uT*.5,uT*.1)); float w=.1+.3*vUv.y; float a=smoothstep(w,w*.2,abs(u.x+(n-.5)*.3*vUv.y))*smoothstep(1.,.5,vUv.y); vec3 c=mix(vec3(3.2,1.1,.2)*(.7+.6*uB),vec3(.42,.12,.09),smoothstep(.0,.5,vUv.y+n*.3)); gl_FragColor=vec4(c,a*(.35+n*.8)); }', { side: THREE.DoubleSide, transparent: true, depthWrite: false })); plume.position.set(-4.3, 7.2, -45.8); g.add(plume);

  // fountains that throw up a burst with every beat
  const JET = [[-2.0, -4.2], [2.05, -7.6], [-2.1, -11.4], [2.0, -14.2]], DN = 44, drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: true }), JET.length * DN), dd = Array.from({ length: JET.length * DN }, () => ({ x: rr(-0.55, 0.55), z: rr(-0.55, 0.55), v: rr(1.9, 4.1), s: rr(0.01, 0.036), d: rr(0, 0.5) })); drops.frustumCulled = false; drops.userData.floor = true; g.add(drops);
  const heat = [-1, 1].map((s) => { const l = new THREE.PointLight('#ff5e1e', 26, 12, 1.7); l.position.set(s * 2.4, -0.5, -7); g.add(l); return l; }), crater = new THREE.PointLight('#ff5a1a', 260, 40, 1.6); crater.position.set(-4.3, 5.4, -45.4); g.add(crater);
  const rig = { beat: 0, bg: '#3a1210', fog: ['#6a2214', 18, 62], key: ['#ffd8b0', 1.75, [-3, 7, 1]], hemi: ['#ffc8a4', '#a8330e', 1.35], env: [['#ff9a4c', 4, 5], ['#ff3c0c', 3, 6], ['#5a1a20', 1, 2]], exposure: 1.02, motes: 'embers' };
  rig.update = (t) => {
    const a = 0.5 + 0.5 * sin(t * RATE - 1.2), b = a * a * (3 - 2 * a); rig.beat = beat.value = b; heat.forEach((l, i) => { l.intensity = 20 + 22 * b + sin(t * 5 + i * 2) * 1.5; }); crater.intensity = 170 + 190 * b;
    const P = PI * 2 / RATE; dd.forEach((d, i) => { const [x, z] = JET[Math.floor(i / DN)], j = Math.floor(i / DN), u = ((t + j * P * 0.5 + 100 * P) % (P * 2)) - d.d, h = d.v * u - 3.6 * u * u, on = u > 0 && h > -0.05; drops.setMatrixAt(i, M.compose(V.set(x + d.x * u, -1.5 + max(0, h), z + d.z * u), Q.identity(), K.setScalar(on ? d.s * (1.2 - 0.35 * u) : 0))); const c = max(0, 1 - u * 0.55); drops.setColorAt(i, dust.setRGB(1.15 * (0.3 + 0.7 * c), 0.30 * c * c + 0.02, 0.02 * c * c)); }); drops.instanceMatrix.needsUpdate = true; drops.instanceColor.needsUpdate = true;
  };
  return rig;
}
