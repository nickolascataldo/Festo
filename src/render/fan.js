// The wind machine: a big caged fan beside the lane with ribbons on its rim. How fast it turns and how straight the ribbons stand tells you how hard it blows.
import * as THREE from 'three';
import { time } from './materials.js';

const COL = ['#ff2f55', '#ffc629', '#16d3a0', '#29b6ff', '#ffffff'];
export class Fan {
  // dir: the way it blows, 1 = to the right. d: metres down the lane. far: how far beside the lane it stands.
  constructor(dir, d = 4.6, far = 1.46) {
    const g = this.g = new THREE.Group(), steel = new THREE.MeshPhysicalMaterial({ color: '#dfe7f3', metalness: 0.9, roughness: 0.22 }), body = new THREE.MeshPhysicalMaterial({ color: '#ff4a2f', roughness: 0.3, clearcoat: 1 }), blade = new THREE.MeshPhysicalMaterial({ color: '#ffc629', roughness: 0.32, clearcoat: 1, side: THREE.DoubleSide });
    this.dir = dir; this.k = 0; this.spin = 0; this.d = d; g.position.set(-dir * far, 0, -d); const add = (geo, m, x, y, z, o = g) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = true; o.add(q); return q; };
    const R = 0.46, H = 0.62, head = this.head = new THREE.Group(); head.position.y = H; head.rotation.y = dir * Math.PI / 2; g.add(head);   // the head looks along +z, turned towards the lane
    add(new THREE.CylinderGeometry(0.24, 0.3, 0.07, 36), body, 0, 0.035, 0); add(new THREE.CylinderGeometry(0.035, 0.045, H - R + 0.1, 18), steel, 0, (H - R) / 2 + 0.05, 0);
    for (const z of [-0.07, 0.1]) { add(new THREE.TorusGeometry(R, 0.022, 12, 64), z > 0 ? body : steel, 0, 0, z, head); for (const r of [0.15, 0.27, 0.37]) add(new THREE.TorusGeometry(r, 0.0045, 6, 48), steel, 0, 0, z + (z > 0 ? 0.02 : -0.02) * (1 - r), head); }
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, s = add(new THREE.CylinderGeometry(0.0045, 0.0045, R, 6), steel, Math.cos(a) * R / 2, Math.sin(a) * R / 2, 0.112, head); s.rotation.z = a - Math.PI / 2; const b = add(new THREE.CylinderGeometry(0.005, 0.005, 0.17, 6), steel, Math.cos(a) * R, Math.sin(a) * R, 0.015, head); b.rotation.x = Math.PI / 2; }
    add(new THREE.CylinderGeometry(0.1, 0.12, 0.2, 28), body, 0, 0, -0.14, head).rotation.x = Math.PI / 2; const cap = add(new THREE.SphereGeometry(0.06, 24, 14), body, 0, 0, 0.1, head); cap.scale.z = 0.5;
    const rot = this.rotor = new THREE.Group(); head.add(rot); const sh = new THREE.Shape(); sh.moveTo(0.03, 0.05); sh.bezierCurveTo(0.16, 0.1, 0.12, 0.36, 0.06, 0.41); sh.bezierCurveTo(-0.08, 0.43, -0.15, 0.3, -0.06, 0.05); const bg = new THREE.ShapeGeometry(sh, 18);
    for (let i = 0; i < 4; i++) { const p = new THREE.Group(); p.rotation.z = i * Math.PI / 2; const b = new THREE.Mesh(bg, blade); b.rotation.y = 0.5; b.castShadow = true; p.add(b); rot.add(p); }
    // ribbons tied to the rim
    this.uK = { value: 0 }; const rg = new THREE.PlaneGeometry(1, 0.05, 30, 1); rg.translate(0.5, 0, 0);
    this.ribbons = COL.map((c, i) => { const a = -0.5 + i * (Math.PI + 1) / 4, m = new THREE.Mesh(rg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uT: time, uK: this.uK, uC: { value: new THREE.Color(c) }, uP: { value: i * 1.7 } },
      vertexShader: 'uniform float uT,uK,uP; varying float w; void main(){ float x=position.x, s=.35+.65*uK, L=x*(.55+.55*uK); float a=uT*(5.+9.*uK)+uP-x*(8.+3.*uK); w=cos(a); vec3 p=vec3(L*s, position.y+sin(a*.7)*.03*x-(1.-uK)*(1.-uK)*x*x*.55-x*.06, sin(a)*.075*x); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
      fragmentShader: 'uniform vec3 uC; varying float w; void main(){ gl_FragColor=vec4(uC*(.72+.34*w),1.); }' })); m.position.set(dir * 0.13, H + Math.sin(a) * R, Math.cos(a) * R); m.scale.x = dir; m.frustumCulled = false; g.add(m); return m; });
  }
  // wind: how hard it blows now. Dust and scraps of paper cross the lane with it.
  update(dt, wind, fx) {
    const to = Math.min(1, Math.abs(wind) / 0.23); this.k += (to - this.k) * Math.min(1, dt * 2.5); const k = this.k; this.uK.value = k; this.spin += dt * (5 + 26 * k); this.rotor.rotation.z = -this.spin;
    this.debt = (this.debt ?? 0) + dt * (22 + 90 * k); const v = 1.6 + 3.4 * k;
    for (; this.debt > 1; this.debt--) { const z = -this.d + (Math.random() - 0.5) * 6.5, y = 0.03 + Math.random() ** 2 * 0.55, paper = Math.random() < 0.4, c = paper ? new THREE.Color(COL[Math.random() * 5 | 0]) : null; fx.spawn(-this.dir * (0.95 + Math.random() * 0.3), y, z, this.dir * v * (0.8 + Math.random() * 0.4), (Math.random() - 0.35) * 0.25, (Math.random() - 0.5) * 0.3, paper ? { color: [c.r, c.g, c.b], size: 0.03, life: 1, drag: 0.4, solid: true } : { color: [1, 1, 1], alpha: 0.6, size: 0.026, life: 0.75, drag: 0.4 }); }
  }
}
