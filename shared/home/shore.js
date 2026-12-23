/* ==========================================================================
   FESTO SHORE · the sea on the Summer home screen, seen from above and drawn live by the graphics card at the screen's own resolution.
   FestoShore.mount(canvas, function () { return shorelineInPx; }) → { ripple(x, y) }
   Pauses off screen and in hidden tabs, draws one still frame for reduced motion, and leaves the CSS colours in place without WebGL.
   ========================================================================== */
(function (global) {
  'use strict';
  var FS = 'precision highp float;uniform vec2 R;uniform float T,S,K;uniform vec3 P[8];' +
    'vec2 h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.xx+p.yx)*p.xy);}' +
    'float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h2(vec2(i,7.)).x,h2(vec2(i+1.,7.)).x,f);}' +
    'float web(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),o=h2(i+g);o=.5+.42*sin(T*.55+6.283*o);float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}' +
    'void main(){vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/K;float k=clamp(R.x/K/1300.,.55,1.);vec2 q=p;float ring=0.;' +
    'for(int i=0;i<8;i++){float a=T-P[i].z;if(P[i].z<0.||a>2.4)continue;vec2 d=p-P[i].xy;float l=length(d),w=exp(-pow((l-a*120.)/16.,2.))*(1.-a/2.4);q+=normalize(d+.01)*w*16.;ring=max(ring,smoothstep(.45,.8,w));}' +
    'float wash=sin(T*.5)*13.*k,x=q.x/k;float edge=S+wash+(sin(x*.006+1.)*20.+sin(x*.017+T*.22)*8.+n1(x*.03+T*.12)*13.)*k;' +
    'float d=(edge-q.y)/k;float px=1.2/K;' +
    'vec2 u=q/k/92.;u+=.16*vec2(sin(u.y*2.3+T*.3),cos(u.x*2.1-T*.25))+.075*vec2(sin(u.y*7.+T*.7),cos(u.x*6.4-T*.6));float e=web(u),e2=web(u*.62+9.);' +
    'float deep=clamp(d/460.,0.,1.);vec3 sea=mix(vec3(.36,.87,.87),vec3(.10,.70,.76),smoothstep(0.,1.,deep));' +
    'sea=mix(sea,sea*.93,1.-smoothstep(.05,.09,e2));sea=mix(sea,mix(sea,vec3(1.),.42),1.-smoothstep(.045+.05*n1(u.x*1.7+u.y*2.3),.075+.05*n1(u.x*1.7+u.y*2.3),e));sea=mix(sea,vec3(1.),ring*.75);' +
    'vec3 sand=vec3(1.,.902,.639);float wetEdge=S+(34.+sin(x*.006+1.)*22.+n1(x*.03+4.)*16.)*k;float wet=1.-smoothstep(-2.,2.,q.y-wetEdge);sand=mix(sand,vec3(.945,.79,.49),wet*.85);' +
    'vec2 c=floor(p/9.);vec2 o=h2(c);float dot_=step(.93,o.x)*(1.-smoothstep(1.,1.8,length(p-(c+.5)*9.-(o-.5)*4.)));sand=mix(sand,vec3(.85,.66,.36),dot_*.7);' +
    'float f1=smoothstep(-px,px,d)*(1.-smoothstep(9.+4.*sin(x*.05+T),10.5+4.*sin(x*.05+T),d));float l2=30.+7.*sin(x*.021-T*.4)+6.*n1(x*.05+T*.2);float f2=smoothstep(l2,l2+1.5,d)*(1.-smoothstep(l2+4.,l2+5.5,d))*step(.32,n1(x*.02+T*.1));' +
    'vec3 col=mix(sand,sea,smoothstep(-px,px,d));col=mix(col,vec3(1.),max(f1,f2*.85));gl_FragColor=vec4(col,1.);}';
  function mount(cv, shore) {
    var gl = cv.getContext('webgl', { antialias: false, alpha: false }), none = { ripple: function () {} }; if (!gl) return none;
    function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) { console.warn('Festo shore', gl.getShaderInfoLog(x)); return null; } return x; }
    var v = sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'), f = sh(gl.FRAGMENT_SHADER, FS); if (!v || !f) return none;
    var pr = gl.createProgram(); gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return none; gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
    var U = {}; ['R', 'T', 'S', 'K', 'P'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    var still = global.Festo.motion.reduced(), t0 = performance.now(), seen = true, last = 0, pts = new Float32Array(24).fill(-1), pi = 0, raf = 0, S = 0, K = 1;
    function now() { return (performance.now() - t0) / 1000 + 3; }
    function size() { K = Math.min(2, global.devicePixelRatio || 1); cv.width = Math.round(cv.clientWidth * K); cv.height = Math.round(cv.clientHeight * K); S = shore(); gl.viewport(0, 0, cv.width, cv.height); draw(); }
    function draw() { gl.uniform2f(U.R, cv.width, cv.height); gl.uniform1f(U.T, still ? 3 : now()); gl.uniform1f(U.S, S); gl.uniform1f(U.K, K); gl.uniform3fv(U.P, pts); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    function loop(t) { raf = 0; if (!seen || document.hidden || still) return; if (t - last > 30) { last = t; draw(); } raf = requestAnimationFrame(loop); }
    function go() { if (!raf && !still) raf = requestAnimationFrame(loop); }
    new ResizeObserver(size).observe(cv); new IntersectionObserver(function (x) { seen = x[0].isIntersecting; go(); }).observe(cv); document.addEventListener('visibilitychange', go);
    cv.addEventListener('webglcontextlost', function () { seen = false; cv.style.visibility = 'hidden'; });
    size(); go();
    return { ripple: function (x, y) { if (still) return; pts[pi * 3] = x; pts[pi * 3 + 1] = y; pts[pi * 3 + 2] = now(); pi = (pi + 1) % 8; } };
  }
  global.FestoShore = { mount: mount };
})(window);
