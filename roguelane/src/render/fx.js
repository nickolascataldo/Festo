// Particles, shards, shockwaves, lightning and flashes. All pooled: nothing is allocated per hit.
import * as THREE from 'three';
import { time } from './materials.js';
import { NOISE } from './glsl.js';

const N = 2600, SH = 260;
const R = () => Math.random(), S = (k = 1) => (Math.random() * 2 - 1) * k;

export class Fx {
  constructor(scene) {
    this.scene = scene;
    // soft particles
    const g = this.pg = new THREE.BufferGeometry();
    this.p = { pos: new Float32Array(N * 3), col: new Float32Array(N * 4), size: new Float32Array(N) };
    g.setAttribute('position', new THREE.BufferAttribute(this.p.pos, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(this.p.col, 4)); g.setAttribute('aSize', new THREE.BufferAttribute(this.p.size, 1));
    this.pts = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { uH: { value: 800 } },
      vertexShader: 'attribute vec4 aCol; attribute float aSize; varying vec4 vC; uniform float uH; void main(){ vC=aCol; vec4 m=modelViewMatrix*vec4(position,1.); gl_PointSize=clamp(aSize*uH*projectionMatrix[1][1]/-m.z,0.,220.); gl_Position=projectionMatrix*m; }',
      // colour.a >= 1 means solid, below 1 fades toward additive light
      fragmentShader: 'varying vec4 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float s=smoothstep(1.,.0,d); s*=s; if(s<.004) discard; float solid=step(2.,vC.a); float a=vC.a-solid*2.; gl_FragColor=vec4(vC.rgb*s*a, s*a*solid); }',
    }));
    this.pts.frustumCulled = false; this.pts.renderOrder = 20; scene.add(this.pts);
    this.life = new Float32Array(N); this.max = new Float32Array(N).fill(1); this.vel = new Float32Array(N * 3); this.base = new Float32Array(N * 4); this.s0 = new Float32Array(N); this.grav = new Float32Array(N); this.drag = new Float32Array(N); this.i = 0;
    // solid shards
    this.shardG = new THREE.TetrahedronGeometry(1, 0);
    this.sh = new THREE.InstancedMesh(this.shardG, new THREE.MeshPhysicalMaterial({ roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.92, envMapIntensity: 1.6 }), SH);
    this.sh.frustumCulled = false; this.sh.castShadow = true; this.sh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(SH * 3), 3); scene.add(this.sh);
    this.sd = Array.from({ length: SH }, () => ({ p: new THREE.Vector3(0, -50, 0), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3(), s: 0, life: 0 })); this.si = 0;
    // shockwave rings
    this.rings = Array.from({ length: 7 }, () => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 1 }, uC: { value: new THREE.Color() } }, vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform float uK; uniform vec3 uC; void main(){ float d=length(u); float w=.16*(1.-uK)+.02; float a=smoothstep(w,0.,abs(d-uK*.95))*(1.-uK)+smoothstep(uK,0.,d)*.12*(1.-uK); gl_FragColor=vec4(uC*a*2.4,1.); }' }));
      m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = 10; m.userData.floor = true; scene.add(m); return { m, t: 1, d: 1, r: 1 };
    }); this.ri = 0;
    // lightning
    this.bolts = Array.from({ length: 8 }, () => {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(24 * 2 * 3), 3)); const idx = []; for (let i = 0; i < 23; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); geo.setIndex(idx);
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 5, 7), side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); m.frustumCulled = false; m.visible = false; scene.add(m); return { m, t: 0, a: new THREE.Vector3(), b: new THREE.Vector3() };
    }); this.bi = 0;
    this.lights = Array.from({ length: 3 }, () => { const l = new THREE.PointLight('#fff', 0, 5, 1.8); scene.add(l); return { l, k: 0 }; }); this.li = 0;
    // black hole
    this.hole = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: time, uK: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 u; uniform float uT,uK; ${NOISE} void main(){ float r=length(u),a=atan(u.y,u.x); float sw=vn(vec3(cos(a+2./(r+.12)-uT*6.)*2.,sin(a+2./(r+.12)-uT*6.)*2.,r*6.)); float disc=smoothstep(.98,.34,r)*smoothstep(.25,.36,r)*pow(max(sw,0.),2.4)*2.4; float rim=smoothstep(.022,.0,abs(r-.29)); vec3 c=mix(vec3(1.5,.55,.08),vec3(.75,.12,1.1),smoothstep(.32,.85,r))*disc+vec3(1.9,1.25,.6)*rim; float core=smoothstep(.3,.27,r); gl_FragColor=vec4(c*uK,max(core,min(1.,disc*.75+rim))*uK*smoothstep(1.,.9,r)); }` }));
    this.hole.visible = false; this.hole.renderOrder = 15; scene.add(this.hole);
    this.motes = null;
  }

  spawn(x, y, z, vx, vy, vz, { color = [1, 1, 1], alpha = 1, size = 0.03, life = 0.6, grav = 0, drag = 1.5, solid = false } = {}) {
    const i = this.i = (this.i + 1) % N, j = i * 3, k = i * 4;
    this.p.pos[j] = x; this.p.pos[j + 1] = y; this.p.pos[j + 2] = z; this.vel[j] = vx; this.vel[j + 1] = vy; this.vel[j + 2] = vz;
    this.base[k] = color[0]; this.base[k + 1] = color[1]; this.base[k + 2] = color[2]; this.base[k + 3] = solid ? 2 + alpha * 0.99 : alpha;
    this.life[i] = this.max[i] = life; this.s0[i] = size; this.grav[i] = grav; this.drag[i] = drag;
  }
  burst(x, y, z, n, speed, o, up = 0.6) { for (let i = 0; i < n; i++) { const a = R() * 6.283, e = S(), s = speed * (0.35 + R() * 0.8), c = Math.sqrt(1 - e * e); this.spawn(x, y, z, Math.cos(a) * c * s, (e * 0.7 + up) * s, Math.sin(a) * c * s, { ...o, size: o.size * (0.6 + R() * 0.8), life: o.life * (0.6 + R() * 0.7) }); } }
  sparks(x, y, z, n, k = 1, color = [3.2, 2.1, 0.9]) { this.burst(x, y, z, n, 2.6 * k, { color, size: 0.016, life: 0.42, grav: -6, drag: 1.2 }, 0.4); }
  dust(x, y, z, n, color = [0.9, 0.82, 0.7]) { this.burst(x, y, z, n, 0.9, { color, alpha: 0.22, size: 0.16, life: 0.9, grav: 0.2, drag: 3, solid: true }, 0.3); }
  fire(x, y, z, n, k = 1) { for (let i = 0; i < n; i++) this.spawn(x + S(0.05) * k, y + S(0.08), z + S(0.05) * k, S(0.35) * k, 0.7 + R() * 1.4 * k, S(0.35) * k, { color: R() < 0.5 ? [3, 0.8, 0.12] : [3.4, 1.7, 0.4], alpha: 0.26, size: 0.1 + R() * 0.09 * k, life: 0.22 + R() * 0.3, drag: 1.4 }); }
  smoke(x, y, z, n) { for (let i = 0; i < n; i++) this.spawn(x + S(0.1), y, z + S(0.1), S(0.3), 0.5 + R() * 0.6, S(0.3), { color: [0.13, 0.11, 0.1], alpha: 0.3, size: 0.22, life: 1.3, drag: 1.6, solid: true }); }
  confetti(x, y, z, n) { const cols = [[0.89, 0.25, 0.17], [0.95, 0.7, 0.16], [0.97, 0.92, 0.83], [0.08, 0.45, 0.47]]; for (let i = 0; i < n; i++) this.spawn(x + S(1.1), y + R() * 0.4, z + S(0.5), S(1.8), 1.6 + R() * 2.4, S(1.4), { color: cols[i % 4], size: 0.03 + R() * 0.02, life: 1.7 + R(), grav: -2.4, drag: 1.5, solid: true }); }
  coins(x, y, z, n) { for (let i = 0; i < n; i++) this.spawn(x, y, z, S(0.8), 2 + R() * 1.4, S(0.8), { color: [2.6, 1.7, 0.35], size: 0.04, life: 0.9, grav: -6, drag: 0.4 }); }
  shards(x, y, z, n, color, k = 1) {
    const c = new THREE.Color(color);
    for (let i = 0; i < n; i++) { const j = this.si = (this.si + 1) % SH, d = this.sd[j]; d.p.set(x + S(0.04), y + S(0.14), z + S(0.04)); d.v.set(S(1.9) * k, 0.8 + R() * 2.3 * k, S(1.7) * k - 0.7); d.r.set(R() * 6, R() * 6, R() * 6); d.w.set(S(14), S(14), S(14)); d.s = 0.012 + R() * 0.026; d.life = 1.5 + R() * 1.2; this.sh.setColorAt(j, c); }
    this.sh.instanceColor.needsUpdate = true;
  }
  ring(x, z, r, color = '#ffd9a0', d = 0.5) { const q = this.rings[this.ri = (this.ri + 1) % 7]; q.t = 0; q.d = d; q.r = r; q.m.position.set(x, 0.012, z); q.m.material.uniforms.uC.value.set(color); q.m.visible = true; }
  bolt(a, b) { const q = this.bolts[this.bi = (this.bi + 1) % 8]; q.a.copy(a); q.b.copy(b); q.t = 0.32; q.m.visible = true; this.flash(b.x, 0.5, b.z, '#8fdcff', 6); }
  flash(x, y, z, color, k) { const q = this.lights[this.li = (this.li + 1) % 3]; q.l.color.set(color); q.l.position.set(x, y, z); q.k = k; }

  setMotes(kind) { this.motes = kind; }
  update(dt, camera, h) {
    this.pts.material.uniforms.uH.value = h;
    const { pos, col, size } = this.p;
    if (this.motes && dt > 0) {
      const k = { embers: 0.5, bubbles: 0.35, dust: 0.12 }[this.motes];
      if (R() < k) {
        const x = S(4.5), z = 1 - R() * 18;
        if (this.motes === 'embers') this.spawn(x, -1.2, z, S(0.3), 0.7 + R(), S(0.3), { color: [3, 0.9, 0.2], alpha: 0.9, size: 0.018, life: 4, drag: 0.1 });
        else if (this.motes === 'bubbles') this.spawn((x < 0 ? -1 : 1) * (1 + Math.abs(x)), -1.3, z, S(0.1), 0.55 + R() * 0.5, S(0.1), { color: [0.7, 1.4, 1.4], alpha: 0.35, size: 0.045, life: 5, drag: 0 });
        else this.spawn(x, R() * 3, z, S(0.06), S(0.05), S(0.06), { color: [0.9, 0.85, 0.7], alpha: 0.22, size: 0.014, life: 5, drag: 0 });
      }
    }
    for (let i = 0; i < N; i++) {
      const j = i * 3, k = i * 4;
      if (this.life[i] <= 0) { size[i] = 0; continue; }
      this.life[i] -= dt; const u = Math.max(0, this.life[i] / this.max[i]), d = Math.exp(-this.drag[i] * dt);
      this.vel[j] *= d; this.vel[j + 1] = this.vel[j + 1] * d + this.grav[i] * dt; this.vel[j + 2] *= d;
      pos[j] += this.vel[j] * dt; pos[j + 1] += this.vel[j + 1] * dt; pos[j + 2] += this.vel[j + 2] * dt;
      if (this.grav[i] < -1 && pos[j + 1] < 0.01 && Math.abs(pos[j]) < 0.8) { pos[j + 1] = 0.01; this.vel[j + 1] *= -0.4; }
      const a = this.base[k + 3], solid = a >= 2 ? 2 : 0, fade = Math.min(1, u * 1.8) * Math.min(1, (1 - u) * 12 + 0.2);
      col[k] = this.base[k]; col[k + 1] = this.base[k + 1]; col[k + 2] = this.base[k + 2]; col[k + 3] = solid + (a - solid) * fade; size[i] = this.s0[i] * (0.55 + 0.45 * u + (solid && this.grav[i] >= 0 ? (1 - u) * 1.4 : 0));
    }
    this.pg.attributes.position.needsUpdate = this.pg.attributes.aCol.needsUpdate = this.pg.attributes.aSize.needsUpdate = true;
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3();
    this.sd.forEach((d, i) => {
      if (d.life > 0) { d.life -= dt; d.v.y -= 9.8 * dt; d.p.addScaledVector(d.v, dt); if (d.p.y < 0.012 && Math.abs(d.p.x) < 0.8) { d.p.y = 0.012; d.v.y *= -0.35; d.v.x *= 0.75; d.v.z *= 0.75; d.w.multiplyScalar(0.7); } d.r.x += d.w.x * dt; d.r.y += d.w.y * dt; d.r.z += d.w.z * dt; }
      M.compose(d.p, Q.setFromEuler(d.r), V.setScalar(d.life > 0 ? d.s * Math.min(1, d.life * 3) : 0)); this.sh.setMatrixAt(i, M);
    }); this.sh.instanceMatrix.needsUpdate = true;
    for (const q of this.rings) if (q.m.visible) { q.t += dt / q.d; if (q.t >= 1) { q.m.visible = false; continue; } const e = 1 - (1 - q.t) ** 3; q.m.material.uniforms.uK.value = e; q.m.scale.setScalar(q.r); }
    for (const q of this.bolts) if (q.m.visible) {
      q.t -= dt; if (q.t <= 0) { q.m.visible = false; continue; }
      const p = q.m.geometry.attributes.position, dir = q.b.clone().sub(q.a), side = dir.clone().cross(camera.position.clone().sub(q.a)).normalize();
      for (let i = 0; i < 24; i++) { const u = i / 23, w = 0.014 * (q.t / 0.32) * (1 - Math.abs(u - 0.5)), o = Math.sin(u * 3.14); const c = q.a.clone().addScaledVector(dir, u); c.y += o * 0.35 + S(0.07) * o; c.x += S(0.07) * o; c.z += S(0.05) * o; p.setXYZ(i * 2, c.x + side.x * w, c.y + side.y * w, c.z + side.z * w); p.setXYZ(i * 2 + 1, c.x - side.x * w, c.y - side.y * w, c.z - side.z * w); }
      p.needsUpdate = true;
    }
    for (const q of this.lights) { q.k *= Math.exp(-dt * 7); q.l.intensity = q.k; }
    if (this.hole.visible) { this.hole.quaternion.copy(camera.quaternion); }
  }
  clear() { this.life.fill(0); this.sd.forEach((d) => { d.life = 0; }); this.hole.visible = false; }
}
