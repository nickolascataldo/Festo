// One tiling texture that rock, lava, plaster and metal all read. r: distance to a cell edge, g: soft cloud, b: fine grain, a: a value per cell.
import * as THREE from 'three';
let tex = null;
export function grain() {
  if (tex) return tex; const N = 512, C = 8, d = new Uint8Array(N * N * 4), h = (x, y, s) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const pts = Array.from({ length: C * C }, (_, i) => [h(i, 1, 7), h(i, 2, 7), h(i, 3, 7)]), octave = (P, s) => { const g = Float32Array.from({ length: P * P }, (_, i) => h(i % P, i / P | 0, s)), o = new Float32Array(N * N), k = P / N; for (let y = 0; y < N; y++) { const v = y * k, j = v | 0, q = (v - j) ** 2 * (3 - 2 * (v - j)), a = j * P, b = ((j + 1) % P) * P; for (let x = 0; x < N; x++) { const u = x * k, i = u | 0, p = (u - i) ** 2 * (3 - 2 * (u - i)), n = (i + 1) % P, A = g[a + i], B = g[b + i], t = A + (g[a + n] - A) * p; o[y * N + x] = t + (B + (g[b + n] - B) * p - t) * q; } } return o; };
  const O = [6, 12, 24, 48, 96].map((P, i) => octave(P, 11 + i)), F = octave(170, 40), fine = octave(80, 41);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = y * N + x, u = (x / N) * C + (O[2][k] - 0.5) * 0.35, v = (y / N) * C + (O[2][(k + 7777) % (N * N)] - 0.5) * 0.35, ci = Math.floor(u), cj = Math.floor(v); let a = 9, b = 9, id = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const p = pts[((cj + j + C) % C) * C + ((ci + i + C) % C)], q = Math.hypot(ci + i + p[0] - u, cj + j + p[1] - v); if (q < a) { b = a; a = q; id = p[2]; } else if (q < b) b = q; }
    let c = 0, w = 0.5; for (const o of O) { c += o[k] * w; w *= 0.5; } c = (c / 0.97 - 0.5) * 1.35 + 0.5; d[k * 4] = Math.min(255, (b - a) * 255); d[k * 4 + 1] = Math.max(0, Math.min(255, c * 255)); d[k * 4 + 2] = (F[k] * 0.5 + fine[k] * 0.5) * 255; d[k * 4 + 3] = id * 255;
  }
  tex = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 8; tex.needsUpdate = true; return tex;
}

// Icosahedra come as loose triangles; weld them so they shade smooth.
export const round = (d) => { const g = new THREE.IcosahedronGeometry(1, d), p = g.attributes.position, seen = new Map(), P = [], I = []; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(4)).join(); if (!seen.has(k)) { seen.set(k, P.length / 3); P.push(p.getX(i), p.getY(i), p.getZ(i)); } I.push(seen.get(k)); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setIndex(I); return o; };

// Gives any standard material real surface detail. In `paint`, c is the colour, gH the height that light catches, A/B/C coarse to fine grain, vW the world position.
// `lit` adds light of its own to e. With `obj` the pattern sticks to things that move.
export function relief(m, { uT, scale = 1, bump = 0.05, obj = false, paint = '', lit = '', far = 26, key = '' }) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = uT; s.uniforms.tN = { value: grain() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vG;').replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
${obj ? 'vW=transformed+instanceMatrix[3].xyz*0.; vG=objectNormal;' : 'vW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz; vG=mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal;'}
#else
${obj ? 'vW=transformed; vG=objectNormal;' : 'vW=(modelMatrix*vec4(transformed,1.)).xyz; vG=mat3(modelMatrix)*objectNormal;'}
#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW,vG; uniform float uT; uniform sampler2D tN; float gH; vec4 tri(vec3 p){ vec3 w=pow(abs(normalize(vG)),vec3(5.)); w/=w.x+w.y+w.z; return texture2D(tN,p.zy)*w.x+texture2D(tN,p.xz)*w.y+texture2D(tN,p.xy)*w.z; } float rnd(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 p=vW*${scale.toFixed(3)}; vec4 A=tri(p*.15), B=tri(p*.62+.31), C=tri(p*2.3); vec3 c=diffuseColor.rgb; gH=A.g*.5+B.g*.3+C.g*.2; ${paint} diffuseColor.rgb=c; }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 q=-vViewPosition, dx=dFdx(q), dy=dFdy(q), a=cross(dy,normal), b=cross(normal,dx); float d=dot(dx,a); vec3 g=sign(d)*(dFdx(gH)*a+dFdy(gH)*b); normal=normalize(abs(d)*normal-${bump.toFixed(4)}*g*smoothstep(${far.toFixed(1)},${(far * 0.2).toFixed(1)},length(q))); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{ vec3 c=diffuseColor.rgb, e=vec3(0.); ${lit} totalEmissiveRadiance+=e; }`);
  };
  m.customProgramCacheKey = () => `relief${scale}${bump}${obj}${far}${key}`; return m;
}
