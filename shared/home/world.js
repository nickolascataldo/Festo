/* ==========================================================================
   FESTO WORLD · the living picture behind each season's home screen.
   FestoWorld.mount(box, season) puts the season's artwork in the box, then a WebGL layer over it that
     flickers whatever glows (candles, bulbs, fire), moves smoke, steam and water, lets snow fall outside the
     Christmas window, sends light through the spring glass, and shifts near and far apart as you move.
   mount returns the camera: look(x, y, zoom) moves to a spot, wide() pulls back, dive(done) rushes in, scene(name) cuts to another picture, level(v) feeds it the music.
   The pointer plays with each scene: a lantern in the greenhouse, ripples on the sea, petals that scatter, bulbs that brighten.
   Without WebGL2, or for visitors who ask for less motion, the still picture stays. Art lives in shared/img/world/.
   ========================================================================== */
(function (global) {
  'use strict';
  /* tall = the part of the wide picture that the phone version shows: [left edge, width] */
  var ART = {
    spring: { ratio: 2560 / 1430, tall: [.18, .359], mode: 0, focus: .56 },
    summer: { ratio: 2560 / 1398, tall: [.52, .351], mode: 1, focus: .62 },
    halloween: { ratio: 2560 / 1398, tall: [.34, .351], mode: 2, focus: .5 },
    christmas: { ratio: 2560 / 1430, tall: [.33, .359], mode: 3, focus: .56 }
  };
  var VERT = '#version 300 es\nin vec2 p;out vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  var FRAG = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform sampler2D tex; uniform vec2 scale, off, look, tall, res, ptr; uniform vec3 spot; uniform float hold, beat, snow; uniform float t; uniform int mode;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p=p*2.03+7.1; a*=.5; } return s; }
float box(vec2 p, vec4 r, float e){ vec2 a=smoothstep(r.xy-e,r.xy+e,p)*(1.-smoothstep(r.zw-e,r.zw+e,p)); return a.x*a.y; }
void main(){
  vec2 uv=v*scale+off;
  vec2 w=vec2(tall.x+uv.x*tall.y, uv.y);                       /* where this pixel sits in the full picture */
  float near=max(smoothstep(.5,1.,w.y), smoothstep(.22,.5,abs(w.x-.5)));
  uv+=look*(near-.35)*vec2(.016/tall.y,.012);
  uv=(uv-.5)*(1.-.012*near*(.5+.5*sin(t*.22)))+.5;
  if(mode==2){ float m=box(w,vec4(.565,.26,.7,.55),.035); uv+=m*(vec2(fbm(w*vec2(20.,12.)+vec2(0.,t*.55)),fbm(w*vec2(16.,14.)+vec2(5.,t*.7)))-.47)*vec2(.03/tall.y,.05); }
  if(mode==3){ float m=box(w,vec4(.565,.53,.64,.69),.015); uv+=m*(vec2(fbm(w*vec2(40.,20.)+vec2(0.,t*.5)),fbm(w*vec2(30.,24.)+vec2(3.,t*.6)))-.47)*vec2(.014/tall.y,.02); }
  float asp=res.x/res.y; vec2 dp=(v-ptr)*vec2(asp,1.); float pd=length(dp);
  if(mode==0){ float m=smoothstep(.55,.0,w.y)*smoothstep(.1,.5,abs(w.x-.48)); uv.x+=m*sin(t*.8+w.y*9.+w.x*6.)*.0016/tall.y; }
  vec3 c=texture(tex,uv).rgb;
  if(mode==1){
    float sea=box(w,vec4(-.1,.5,1.1,.74),.012)*smoothstep(-.02,.12,c.b-c.r*.62)*smoothstep(.54,.6,w.x);
    vec2 r=uv; r.x+=sea*(sin(w.y*260.-t*1.7)+sin(w.y*140.+t*1.1))*.0011/tall.y; r.y+=sea*sin(w.x*46.+t*1.3)*.0016; r+=sea*hold*normalize(dp+1e-4)*sin(pd*70.-t*7.)*exp(-pd*9.)*.006; vec3 wet=texture(tex,r).rgb; c=mix(c,wet,smoothstep(-.02,.12,wet.b-wet.r*.62));   /* never drag a post or a board into the water */
    float path=exp(-pow((w.x-.685)/(.03+(w.y-.49)*.34),2.))*box(w,vec4(-.1,.495,1.1,.72),.01);
    c+=path*smoothstep(.74,.95,noise(vec2(w.x*170.,w.y*420.-t*1.6)))*vec3(1.,.82,.55)*.6;
    float d=distance(vec2(w.x*1.8,w.y),vec2(.685*1.8,.465)); c+=vec3(1.,.6,.28)*exp(-d*5.)*(.1+.05*sin(t*.6)+.14*beat);
  }
  float lum=dot(c,vec3(.3,.59,.11)), warm=smoothstep(.16,.5,c.r-c.b)*smoothstep(.42,.85,lum);
  float fl=.5+.5*noise(vec2(t*3.2+w.x*7.,w.y*5.));
  vec3 halo=textureLod(tex,uv,5.5).rgb; float hw=smoothstep(.06,.4,halo.r-halo.b);
  float fire=mode==0?0.:mode==1?.7*(1.-smoothstep(.24,.3,w.y)):1.;
  float pulse=1.+.5*beat;                                       /* the season radio makes everything that glows breathe */
  c+=c*warm*(fl-.72)*.75*fire + halo*halo*hw*(fl-.35+beat*.5)*.55*fire*pulse;
  if(mode==2){
    vec3 h2=textureLod(tex,uv,6.).rgb; float vio=smoothstep(.03,.2,h2.b-h2.g)*box(w,vec4(.24,.4,.58,.85),.06);
    c+=vec3(.42,.12,.75)*vio*(.16+.14*sin(t*1.1)+.3*beat);
    float f=fbm(vec2(w.x*3.4-t*.05,w.y*4.6+t*.012))*smoothstep(.5,1.02,w.y); c=mix(c,vec3(.32,.36,.5),f*.42);
    float d=distance(vec2(w.x*1.83,w.y),vec2(.402*1.83,.2)); c+=vec3(.7,.72,.8)*exp(-d*5.5)*(.09+.03*sin(t*.4));
  }
  if(mode==2){ c*=mix(.84,1.,1.-hold); c+=c*vec3(1.6,1.05,.55)*exp(-pd*pd*16.)*hold*(.95+.1*noise(vec2(t*5.,3.))); }
  if(mode==3){
    c+=c*warm*exp(-pd*pd*14.)*hold*.9;
    float pane=max(box(w,vec4(.392,.075,.485,.61),.003),box(w,vec4(.512,.075,.604,.61),.003))*step(.015,c.b-c.r+.03);
    for(int i=0;i<4;i++){ float k=float(i),z=70.+k*34.; vec2 q=vec2(w.x*1.79,w.y)*z; q.y-=t*(5.5-k*.7); q.x+=sin(t*.5+k*2.+q.y*.12)*.8; vec2 id=floor(q); float n=hash(id+k*17.); vec2 g=fract(q)-.5-(vec2(n,fract(n*9.7))-.5)*.6;
      c+=pane*step(snow,n)*smoothstep(.3,.02,length(g))*(.75-k*.12)*vec3(.9,.95,1.); }
  }
  if(mode==0){
    float a=w.x*1.6+w.y*.95, s=fbm(vec2(a*5.-t*.035,2.))*fbm(vec2(a*13.+t*.05,7.));
    c+=vec3(1.,.86,.66)*smoothstep(.16,.5,s)*smoothstep(1.,.05,w.y)*(.34+.3*beat);
  }
  if(mode==0||mode==2){                                        /* petals fall, embers rise; the near ones are large and out of focus */
    for(int i=0;i<4;i++){ float k=float(i), z=k<1.?3.:4.+k*3.5, dir=mode==0?-1.:1.; vec2 q=v*vec2(asp,1.);
      q+=(mode==0?1.:.4)*hold*normalize(dp+1e-4)*exp(-pd*7.)*-.09; q*=z; q.y+=dir*t*(mode==0?.34:.42)*(1.+k*.12); q.x+=sin(t*.35+k*1.9+q.y*.7)*.35-(mode==0?t*.12:0.);
      vec2 id=floor(q); float n=hash(id+k*23.7), n2=fract(n*17.3); vec2 g=fract(q)-.5-(vec2(n2,fract(n*41.))-.5)*.5;
      float on=step(mode==0?.72:.7,n), blur=k<1.?.09:.02;
      if(mode==0){ float a=t*(.6+n2)+n*30.; g=mat2(cos(a),-sin(a),sin(a),cos(a))*g; g.y/=.35+.35*abs(sin(t*.9+n*20.)); g.x+=g.y*g.y*2.2; float d=length(g*vec2(1.,1.25));
        float m=on*smoothstep(.1+blur,.1-blur,d); vec3 pc=mix(vec3(1.,.74,.82),vec3(1.,.93,.95),n2)*(.86+.9*(g.x+.08)); c=mix(c,pc,m*(k<1.?.5:.88)); }
      else { float d=length(g); c+=on*vec3(1.,.5,.14)*(exp(-d*(k<1.?14.:30.))*(.4+.6*noise(vec2(t*3.+n*50.,k)))*smoothstep(.1,.8,v.y)*(k<1.?.35:1.1)); }
    }
  }
  /* the picked object is lit and the rest falls back, so the camera can stay where the picture is sharp */
  vec2 sd=(uv-spot.xy)/scale*vec2(asp,1.); float lit=exp(-dot(sd,sd)*9.); float lum=dot(c,vec3(.3,.59,.11)); c*=mix(1.,mix(mode==0?.86:.7,1.+.26*(1.-smoothstep(.45,.85,lum)),lit),spot.z);
  c+=(hash(v*res+fract(t)*91.)-.5)*mix(.028,.04,spot.z);
  o=vec4(c,1.);
}`;

  function cover(W, H, ratio, focus) {           /* like object-fit: cover, in fractions of the picture */
    var box = W / H, sx = 1, sy = 1; if (box > ratio) sy = ratio / box; else sx = box / ratio;
    return { sx: sx, sy: sy, ox: Math.max(0, Math.min(1 - sx, focus - sx / 2)), oy: (1 - sy) * .55 };
  }

  function mount(box, season, onFit) {
    var art = ART[season], phone = global.matchMedia('(max-width: 760px)'), root = global.Festo.rootUrl + 'shared/img/world/' + season;
    var img = new Image(), cv = document.createElement('canvas'), cut = document.createElement('div'), gl, prog, U = {}, ready = false, on = true, raf = 0, last = 0, reduced = global.Festo.motion.reduced(), flat = reduced;
    var fit, cam, goal, aimAt = null, speed = 2.6, look = [0, 0], aim = [0, 0], ptr = [.5, .5], ptrTo = [.5, .5], hold = 0, holdTo = 0, lit = 0, litAt = [.5, .5], beat = 0, beatTo = 0, snow = .86, sharp = 1, slow = 0, tick = 0;
    img.alt = ''; if ('fetchPriority' in img) img.fetchPriority = 'high'; cv.setAttribute('aria-hidden', 'true'); cut.className = 'cut'; box.appendChild(img); box.appendChild(cv); box.appendChild(cut);
    function ratio() { return phone.matches ? art.ratio * art.tall[1] : art.ratio; }
    /* the camera is a rectangle of the picture: the whole cover crop, or a closer one with the spot beside the menu */
    function frame() {
      if (!aimAt) return { sx: fit.sx, sy: fit.sy, ox: fit.ox, oy: fit.oy };
      var z = aimAt[2] === 4 ? (phone.matches ? 1.8 : 2.2) : phone.matches ? 1.15 : 1.3, u = phone.matches ? (aimAt[0] - art.tall[0]) / art.tall[1] : aimAt[0], sx = fit.sx / z, sy = fit.sy / z;
      return { sx: sx, sy: sy, ox: Math.max(0, Math.min(1 - sx, u - sx * (phone.matches ? .5 : .62))), oy: Math.max(0, Math.min(1 - sy, aimAt[1] - sy * (phone.matches ? .4 : .47))) };
    }
    function tell() { if (onFit) onFit(function (x, y) { var u = phone.matches ? (x - art.tall[0]) / art.tall[1] : x; return [(u - cam.ox) / cam.sx * box.clientWidth, (y - cam.oy) / cam.sy * box.clientHeight]; }); }
    function layout() {
      var W = box.clientWidth, H = box.clientHeight; if (!W || !H) return;
      fit = cover(W, H, ratio(), phone.matches ? .5 : art.focus); goal = frame(); cam = frame();
      img.style.objectPosition = (fit.sx < 1 ? fit.ox / (1 - fit.sx) * 100 : 50) + '% 55%';
      var d = Math.min(global.devicePixelRatio || 1, phone.matches ? 2 : 1.75) * sharp; if (Math.abs(cv.width - Math.round(W * d)) > 1 || Math.abs(cv.height - Math.round(H * d)) > 80) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
      tell();
    }
    function go(at, s) {
      aimAt = at; speed = s || 2.6; if (at) litAt = [phone.matches ? (at[0] - art.tall[0]) / art.tall[1] : at[0], at[1]]; if (!fit || reduced) return; goal = frame();
      if (flat) { var z = fit.sx / goal.sx; cam = goal; img.style.transform = 'translate(' + (fit.ox - goal.ox) / goal.sx * 100 + '%,' + (fit.oy - goal.oy) / goal.sy * 100 + '%) scale(' + z + ')'; tell(); }
    }
    function source() { ready = false; cv.style.opacity = 0; img.src = root + (phone.matches ? '-tall' : '') + '.avif'; layout(); }
    function shader(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
    function start() {
      if (flat) return;
      try {
        if (!gl) {
          gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!gl) { flat = true; return; }
          prog = gl.createProgram(); gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG)); gl.bindAttribLocation(prog, 0, 'p'); gl.linkProgram(prog); gl.useProgram(prog);
          gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
          ['scale', 'off', 'look', 'tall', 'res', 't', 'mode', 'ptr', 'hold', 'spot', 'beat', 'snow'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
          gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        }
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);   /* throws from file://, where the still picture is enough */
        ready = true; wake();
      } catch (e) { flat = true; cv.remove(); if (global.console) console.warn('Festo scene: still picture only.', e.message); }
    }
    function wake() { if (!raf && ready && on && !document.hidden) raf = requestAnimationFrame(draw); }
    function draw(ms) {
      raf = 0; if (!ready || !on || document.hidden) return; raf = requestAnimationFrame(draw);
      /* a phone that cannot keep up gets a slightly smaller canvas instead of a stutter */
      if (tick && ms - tick > 40 && ms - tick < 200) slow++; else if (slow) slow -= .5; tick = ms; if (slow > 45 && sharp > .5) { sharp *= .7; slow = 0; cv.width = Math.round(cv.width * .7); cv.height = Math.round(cv.height * .7); }
      var gap = Math.abs(goal.ox - cam.ox) + Math.abs(goal.oy - cam.oy) + Math.abs(goal.sx - cam.sx), moving = gap > .0006;
      if (ms - last < (moving ? 12 : 30)) return; var dt = Math.min(.05, (ms - last) / 1000); last = ms;   /* full speed while the camera moves, 30 frames a second at rest */
      var e = 1 - Math.exp(-dt * speed); ['sx', 'sy', 'ox', 'oy'].forEach(function (k) { cam[k] += (goal[k] - cam[k]) * e; }); if (moving) tell();
      var f = 1 - Math.exp(-dt * 5); [0, 1].forEach(function (i) { look[i] += (aim[i] - look[i]) * f * .5; ptr[i] += (ptrTo[i] - ptr[i]) * f; }); hold += (holdTo - hold) * f; lit += ((aimAt ? 1 : 0) - lit) * f * .7; beat += (beatTo - beat) * (beatTo > beat ? f : f * .35);
      gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U.scale, cam.sx, cam.sy); gl.uniform2f(U.off, cam.ox, cam.oy); gl.uniform2f(U.look, look[0], look[1]); gl.uniform2f(U.ptr, ptr[0], ptr[1]); gl.uniform1f(U.hold, hold); gl.uniform3f(U.spot, litAt[0], litAt[1], lit); gl.uniform1f(U.beat, beat); gl.uniform1f(U.snow, snow);
      gl.uniform2f(U.tall, phone.matches ? art.tall[0] : 0, phone.matches ? art.tall[1] : 1); gl.uniform2f(U.res, cv.width, cv.height); gl.uniform1f(U.t, ms / 1000 % 3600); gl.uniform1i(U.mode, art.mode);
      gl.drawArrays(gl.TRIANGLES, 0, 3); cv.style.opacity = 1;   /* only shown once it holds a frame */
    }
    img.addEventListener('load', function () { start(); setTimeout(function () { box.dispatchEvent(new Event('festo:ready')); }, 1200); });
    img.addEventListener('error', function () {      /* no AVIF, or the file is missing: a plain picture, no camera */
      if (box.classList.contains('is-plain')) return; box.classList.add('is-plain'); flat = reduced = true; ready = false; cv.style.opacity = 0; aimAt = null; img.style.transform = ''; img.src = root + (phone.matches ? '-wall1' : '-desk1') + '.jpg'; });
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); ready = false; gl = null; cv.style.opacity = 0; });
    cv.addEventListener('webglcontextrestored', start);
    var host = box.parentNode;
    host.addEventListener('pointermove', function (e) { var r = box.getBoundingClientRect(); ptrTo = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; holdTo = 1; if (e.pointerType === 'mouse') aim = [ptrTo[0] * 2 - 1, ptrTo[1] * 2 - 1]; }, { passive: true });
    ['pointerleave', 'pointercancel'].forEach(function (n) { host.addEventListener(n, function () { holdTo = 0; }); });
    document.addEventListener('visibilitychange', wake); global.addEventListener('resize', layout);
    if ('IntersectionObserver' in global) new IntersectionObserver(function (e) { on = e[0].isIntersecting; wake(); }).observe(box);
    if (phone.addEventListener) phone.addEventListener('change', source);
    source();
    var cuts = {}, want = '';
    function cutUrl(n) { return root + '-' + (phone.matches ? 'wall' + n[1] : 'desk' + n[0]) + '.avif'; }
    return {
      look: function (x, y, z) { go([x, y, z]); },
      wide: function () { go(null); },
      dive: function (done) { if (reduced) return done(); if (aimAt) go([aimAt[0], aimAt[1], 4], 4.5); box.classList.add('is-diving'); setTimeout(done, 560); },
      back: function () { box.classList.remove('is-diving'); go(null, 9); },
      scene: function (name, at) {                /* cut to another picture of the same season once it has arrived; no name returns to the main one */
        want = name ? cutUrl(name) : ''; if (!name) { cut.classList.remove('on'); return; }
        var url = want, pic = cuts[url] || (cuts[url] = new Image()); if (!pic.src) { pic.alt = ''; pic.src = url; }
        pic.decode().then(function () { if (want !== url) return; cut.textContent = ''; pic.style.transformOrigin = at || '50% 50%'; cut.appendChild(pic); cut.classList.remove('on'); void cut.offsetWidth; cut.classList.add('on'); }, function () { delete cuts[url]; });
      },
      preload: function (names) { names.forEach(function (n) { var u = cutUrl(n); if (!cuts[u]) { cuts[u] = new Image(); cuts[u].alt = ''; cuts[u].src = u; } }); },
      level: function (v) { beatTo = Math.max(0, Math.min(1, v)); },
      snow: function (code) { snow = code === null ? .86 : code ? .76 : .92; }
    };
  }
  global.FestoWorld = { mount: mount };
})(window);
