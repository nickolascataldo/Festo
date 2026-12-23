// Fire for big scores. One small WebGL canvas draws every flame and copies it to wherever it is needed.
let gl, src, U; const VS = 'attribute vec2 p; varying vec2 u; void main(){ u=p*.5+.5; gl_Position=vec4(p,0.,1.); }';
const FS = `precision highp float; varying vec2 u; uniform float t,h,n; uniform vec2 r; uniform vec3 a0,a1,b0,b1;
float H(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float N(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y); }
float F(vec2 p){ return N(p)*.55+N(p*2.1+3.)*.3+N(p*4.3+7.)*.15; }
void main(){ vec2 q=u*r/60.; float x=n>1.5?fract(u.x*2.):u.x; float e=smoothstep(0.,.13,x)*smoothstep(1.,.87,x);
  q.x+=(N(vec2(q.y*1.3-t*1.7,3.))-.5)*.5*u.y; float f=F(vec2(q.x*1.7,q.y*1.15-t*2.3)); float top=(.25+.75*h)*(.55+.75*F(vec2(q.x*1.1,t*.9)))*e;
  float v=f*.8+.42-u.y/max(top,.001)*.86; v*=smoothstep(0.,.02,h); float w=.035;
  vec3 c0=n>1.5&&u.x<.5?b0:a0,c1=n>1.5&&u.x<.5?b1:a1; vec3 c=mix(c1*.72,c1,smoothstep(.3,.3+w,v)); c=mix(c,c0,smoothstep(.5,.5+w,v)); c=mix(c,vec3(1.,.97,.84),smoothstep(.76,.76+w,v)); float al=smoothstep(.16,.16+w,v)*smoothstep(0.,.16,u.y+f*.06); gl_FragColor=vec4(c*al,al); }`;
function setup() {
  src = document.createElement('canvas'); src.width = 512; src.height = 256; gl = src.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true }); if (!gl) return false;
  const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const q = gl.createShader(k); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(q)); return false; } gl.attachShader(p, q); } gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'p'), 2, gl.FLOAT, false, 0, 0); U = Object.fromEntries(['t', 'h', 'n', 'r', 'a0', 'a1', 'b0', 'b1'].map((k) => [k, gl.getUniformLocation(p, k)])); return true;
}
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
export const HOT = ['#ffd23a', '#ff4a1c'], COOL = ['#ff8ae0', '#a01cff'];
// split = two fires side by side (Pinfall and Power), each in its own colour.
export class Flame {
  constructor(canvas, { split = false } = {}) { this.c = canvas; this.g = canvas.getContext('2d'); this.split = split; this.heat = this.to = 0; this.on = false; }
  draw(dt, t) {
    this.heat += (this.to - this.heat) * Math.min(1, dt * (this.to > this.heat ? 7 : 3.2)); const show = this.heat > 0.02; if (!show) { if (this.on) { this.on = false; this.g.clearRect(0, 0, this.c.width, this.c.height); } return; } this.on = true;
    if (gl === undefined && !setup()) gl = null; if (!gl) return; const w = this.c.clientWidth, h = this.c.clientHeight; if (!w || !h) return; const k = Math.min(devicePixelRatio || 1, 2); if (this.c.width !== Math.round(w * k)) this.c.width = Math.round(w * k); if (this.c.height !== Math.round(h * k)) this.c.height = Math.round(h * k);
    gl.viewport(0, 0, src.width, src.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(U.t, t % 600); gl.uniform1f(U.h, Math.min(1, this.heat)); gl.uniform1f(U.n, this.split ? 2 : 1); gl.uniform2f(U.r, w, h); gl.uniform3fv(U.a0, rgb(HOT[0])); gl.uniform3fv(U.a1, rgb(HOT[1])); gl.uniform3fv(U.b0, rgb(COOL[0])); gl.uniform3fv(U.b1, rgb(COOL[1])); gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.g.clearRect(0, 0, this.c.width, this.c.height); this.g.drawImage(src, 0, 0, this.c.width, this.c.height);
  }
}
