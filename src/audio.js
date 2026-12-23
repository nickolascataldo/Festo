// All sound is synthesised. Pins are struck wood: a click plus a few fast-decaying resonances.
let ctx, master, sfx, music, noise, rollN, rollG, rollF, musG, started = false;
const set = { sound: 1, music: 0.55 };
const pan = (x) => { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, x)); return p; };

export function initAudio() {
  if (started) { ctx.resume?.(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  started = true;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.connect(ctx.destination);
  master = ctx.createGain(); master.connect(comp);
  sfx = ctx.createGain(); sfx.gain.value = set.sound; sfx.connect(master); music = ctx.createGain(); music.gain.value = set.music * 0.5; music.connect(master);
  // short room for the alley
  const len = ctx.sampleRate * 1.3, ir = ctx.createBuffer(2, len, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2; }
  const rev = ctx.createConvolver(); rev.buffer = ir; const rg = ctx.createGain(); rg.gain.value = 0.16; sfx.connect(rev).connect(rg).connect(master);
  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  rollN = ctx.createBufferSource(); rollN.buffer = noise; rollN.loop = true; rollF = ctx.createBiquadFilter(); rollF.type = 'lowpass'; rollF.frequency.value = 180; rollF.Q.value = 3; rollG = ctx.createGain(); rollG.gain.value = 0; rollN.connect(rollF).connect(rollG).connect(sfx); rollN.start();
  startMusic();
}
export function setVolume(k, v) { set[k] = v; if (!started) return; (k === 'sound' ? sfx : music).gain.setTargetAtTime(k === 'sound' ? v : v * 0.5, ctx.currentTime, 0.05); }
const ok = () => started && ctx.state === 'running';

function tone(f, { t = 0, d = 0.2, g = 0.2, type = 'sine', to, out = sfx, a = 0.002, x = 0 } = {}) {
  if (!ok()) return; const o = ctx.createOscillator(), e = ctx.createGain(), T = ctx.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, T); if (to) o.frequency.exponentialRampToValueAtTime(to, T + d);
  e.gain.setValueAtTime(0.0001, T); e.gain.exponentialRampToValueAtTime(g, T + a); e.gain.exponentialRampToValueAtTime(0.0001, T + d); let n = o.connect(e); if (x) n = n.connect(pan(x)); n.connect(out); o.start(T); o.stop(T + d + 0.02);
}
function hiss({ t = 0, d = 0.1, g = 0.2, f = 2000, q = 1, type = 'bandpass', to, out = sfx, x = 0 } = {}) {
  if (!ok()) return; const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), e = ctx.createGain(), T = ctx.currentTime + t; s.buffer = noise; b.type = type; b.frequency.setValueAtTime(f, T); if (to) b.frequency.exponentialRampToValueAtTime(to, T + d); b.Q.value = q;
  e.gain.setValueAtTime(g, T); e.gain.exponentialRampToValueAtTime(0.0001, T + d); let n = s.connect(b).connect(e); if (x) n = n.connect(pan(x)); n.connect(out); s.start(T, Math.random()); s.stop(T + d + 0.02);
}

let lastClack = 0;
export const snd = {
  roll(speed, x = 0) { if (!ok()) return; rollG.gain.setTargetAtTime(Math.min(0.5, speed * 0.05), ctx.currentTime, 0.06); rollF.frequency.setTargetAtTime(90 + speed * 26, ctx.currentTime, 0.08); },
  release() { tone(95, { d: 0.22, g: 0.5, to: 48 }); hiss({ d: 0.08, g: 0.16, f: 420 }); },
  clack(v, x = 0, soft) {
    if (!ok()) return; const now = ctx.currentTime; if (now - lastClack < 0.012) return; lastClack = now; const g = Math.min(0.5, 0.05 + v * 0.075), p = 0.92 + Math.random() * 0.2;
    if (soft) { tone(170 * p, { d: 0.08, g: g * 0.5, x }); hiss({ d: 0.03, g: g * 0.25, f: 900, x }); return; }
    for (const [f, k, d] of [[1080, 1, 0.085], [1730, 0.6, 0.06], [2660, 0.34, 0.04], [560, 0.6, 0.1]]) tone(f * p, { d, g: g * k * 0.55, x }); hiss({ d: 0.018, g: g * 0.6, f: 4200, q: 0.7, x });
  },
  impact(v) { tone(120, { d: 0.32, g: 0.7, to: 42 }); hiss({ d: 0.22, g: 0.34, f: 1500, to: 300, q: 0.6 }); for (let i = 0; i < 5; i++) setTimeout(() => snd.clack(v * 0.8, Math.random() - 0.5), i * 14 + Math.random() * 20); },
  gutter() { tone(74, { d: 0.5, g: 0.55, to: 40 }); hiss({ d: 0.4, g: 0.12, f: 240 }); },
  crunch() { for (let i = 0; i < 9; i++) hiss({ t: i * 0.018 + Math.random() * 0.02, d: 0.035, g: 0.3 - i * 0.02, f: 1500 + Math.random() * 2600, q: 2.5 }); for (let i = 0; i < 5; i++) tone(700 + Math.random() * 700, { t: 0.06 + i * 0.05, d: 0.04, g: 0.07, to: 300, type: 'triangle' }); },
  hum() { tone(95, { d: 0.8, g: 0.2, to: 150, type: 'triangle', a: 0.2 }); tone(190, { d: 0.7, g: 0.07, to: 310, a: 0.2 }); },
  scratch(k = 1) { hiss({ d: 0.16, g: 0.14 + 0.2 * k, f: 700, to: 2600, q: 3 }); hiss({ t: 0.17, d: 0.13, g: 0.12 + 0.16 * k, f: 2400, to: 800, q: 3 }); },
  creak() { tone(190, { d: 0.5, g: 0.06, to: 130, type: 'sawtooth', a: 0.08 }); hiss({ d: 0.45, g: 0.12, f: 420, to: 260, q: 6 }); },
  thwack(k = 1) { hiss({ d: 0.07, g: 0.55, f: 900 * k, to: 300, q: 0.9 }); tone(150 * k, { d: 0.2, g: 0.55, to: 52 }); hiss({ t: 0.03, d: 0.2, g: 0.16, f: 2400, to: 500, q: 0.5 }); },
  toot() { for (const t of [0, 0.2]) for (const m of [1, 1.26, 1.5]) tone(620 * m, { t, d: t ? 0.38 : 0.13, g: 0.1, type: 'triangle' }); for (let i = 0; i < 5; i++) hiss({ t: 0.5 + i * 0.13, d: 0.07, g: 0.16, f: 700, q: 0.8 }); },
  falling() { tone(620, { d: 0.75, g: 0.16, to: 90, type: 'triangle' }); hiss({ t: 0.62, d: 0.2, g: 0.3, f: 240, to: 90, q: 0.7 }); },
  bumper(i = 0) { tone(520 * 2 ** (i / 5), { d: 0.22, g: 0.24, to: 780 * 2 ** (i / 5), type: 'square' }); tone(1560 * 2 ** (i / 5), { d: 0.35, g: 0.1 }); hiss({ d: 0.03, g: 0.4, f: 2600, q: 0.8 }); tone(110, { d: 0.12, g: 0.4, to: 60 }); },
  stone(v = 6) { const g = Math.min(1, v / 9); tone(180, { d: 0.2, g: 0.6 * g, to: 70 }); tone(940, { d: 0.09, g: 0.25 * g }); tone(1430, { d: 0.06, g: 0.16 * g }); hiss({ d: 0.05, g: 0.5 * g, f: 1900, q: 1.2 }); hiss({ t: 0.05, d: 0.9, g: 0.12 * g, f: 700, to: 380, q: 0.7 }); },
  rubble(k = 1) { for (let i = 0; i < 7; i++) hiss({ t: i * 0.03 + Math.random() * 0.04, d: 0.05 + Math.random() * 0.09, g: (0.2 + 0.35 * Math.random()) * k, f: 380 + Math.random() * 900, q: 1.1 }); tone(95, { d: 0.35, g: 0.6 * k, to: 36 }); },
  knock(v, x = 0, hard) { const n = performance.now(); if (n - (this.knockT ?? 0) < 28) return; this.knockT = n; const g = Math.min(0.35, v * 0.05); hiss({ d: 0.05, g, f: (hard ? 1500 : 620) + Math.random() * 300, q: 1.6 }); tone(hard ? 420 : 170, { d: 0.05, g: g * 0.6, to: 90 }); },
  bank() { tone(220, { d: 0.16, g: 0.3, to: 330, type: 'triangle' }); },
  // Every scored pin climbs a pentatonic ladder.
  tick(n) { const s = [0, 2, 4, 7, 9], f = 392 * 2 ** ((s[n % 5] + 12 * Math.floor(n / 5)) / 12); tone(Math.min(f, 4200), { d: 0.16, g: 0.13, type: 'triangle' }); tone(Math.min(f * 2, 6000), { d: 0.08, g: 0.05 }); },
  mult(n = 0) { const b = 330 * 2 ** (Math.min(n, 8) / 12); [1, 1.26, 1.5, 2].forEach((k, i) => tone(b * k, { t: i * 0.028, d: 0.34, g: 0.12, type: 'sawtooth' })); tone(b / 2, { d: 0.3, g: 0.25, type: 'square' }); },
  total(k) { tone(82, { d: 0.6, g: 0.75, to: 40 }); [1, 1.25, 1.5, 2].forEach((m, i) => tone(262 * m, { t: 0.02 * i, d: 0.7 + k * 0.3, g: 0.12, type: 'triangle' })); hiss({ d: 0.4, g: 0.12, f: 5000, to: 1200 }); },
  strike() { [[0, 392], [0.09, 523], [0.18, 659], [0.27, 784], [0.42, 1047]].forEach(([t, f]) => { tone(f, { t, d: 0.34, g: 0.13, type: 'sawtooth' }); tone(f / 2, { t, d: 0.34, g: 0.12, type: 'square' }); }); hiss({ t: 0.4, d: 0.8, g: 0.13, f: 7000, q: 0.4 }); },
  spare() { [[0, 440], [0.09, 554], [0.18, 880]].forEach(([t, f]) => tone(f, { t, d: 0.36, g: 0.14, type: 'sawtooth' })); },
  card() { hiss({ d: 0.06, g: 0.14, f: 2600, to: 5200, q: 0.8 }); tone(300, { d: 0.05, g: 0.06, type: 'triangle' }); },
  hover() { hiss({ d: 0.025, g: 0.045, f: 5200 }); },
  buy() { [784, 1175].forEach((f, i) => tone(f, { t: i * 0.07, d: 0.3, g: 0.14, type: 'triangle' })); hiss({ d: 0.05, g: 0.1, f: 6000 }); },
  coin(i = 0) { tone(1568 * (1 + i * 0.04), { d: 0.09, g: 0.09, type: 'square' }); tone(2093 * (1 + i * 0.04), { t: 0.055, d: 0.22, g: 0.09, type: 'square' }); },
  no() { tone(150, { d: 0.14, g: 0.24, type: 'square', to: 110 }); },
  fizzle() { hiss({ d: 0.5, g: 0.16, f: 3200, to: 500, q: 0.6 }); tone(320, { d: 0.35, g: 0.08, to: 120 }); },
  burn() { hiss({ d: 0.55, g: 0.2, f: 900, to: 3800, q: 0.5 }); },
  glass() { for (let i = 0; i < 7; i++) tone(2200 + Math.random() * 3600, { t: Math.random() * 0.09, d: 0.12 + Math.random() * 0.16, g: 0.06 }); hiss({ d: 0.12, g: 0.24, f: 6400, q: 0.5 }); },
  boom(k = 1) { tone(90 * k, { d: 0.6, g: 0.8, to: 28 }); hiss({ d: 0.5, g: 0.42, f: 900, to: 120, q: 0.4, type: 'lowpass' }); },
  zap() { for (let i = 0; i < 3; i++) hiss({ t: i * 0.035, d: 0.06, g: 0.3, f: 3000 + Math.random() * 3000, q: 4 }); tone(1800, { d: 0.18, g: 0.14, type: 'sawtooth', to: 120 }); },
  whoosh(d = 0.5) { hiss({ d, g: 0.24, f: 300, to: 2400, q: 1.2 }); },
  suck() { hiss({ d: 1.1, g: 0.28, f: 2600, to: 90, q: 2 }); tone(200, { d: 1.1, g: 0.28, to: 32 }); },
  magic() { [988, 1319, 1661, 1976].forEach((f, i) => tone(f, { t: i * 0.045, d: 0.3, g: 0.07 })); },
  boss() { [110, 104, 110, 73].forEach((f, i) => { tone(f, { t: i * 0.16, d: 0.42, g: 0.24, type: 'sawtooth' }); tone(f * 1.5, { t: i * 0.16, d: 0.4, g: 0.1, type: 'square' }); }); },
  lose() { [392, 370, 349, 262].forEach((f, i) => tone(f, { t: i * 0.2, d: 0.5, g: 0.16, type: 'triangle' })); },
  win() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, { t: i * 0.12, d: 0.45, g: 0.14, type: 'sawtooth' })); },
  drop(x) { snd.clack(1.1, x, true); },
  rise(i) { tone(260 * 2 ** (i / 7), { d: 0.12, g: 0.12, type: 'triangle' }); tone(520 * 2 ** (i / 7), { d: 0.09, g: 0.05, type: 'sawtooth' }); },
  peel(k) { hiss({ d: 0.05, g: 0.16, f: 1500 + k * 3200, q: 1.6 }); hiss({ t: 0.012, d: 0.02, g: 0.1, f: 5200, q: 2 }); },
  rip() { hiss({ d: 0.34, g: 0.5, f: 1600, to: 6400, q: 0.7 }); hiss({ t: 0.03, d: 0.26, g: 0.3, f: 4200, to: 900, q: 1.4 }); },
  click() { tone(520, { d: 0.05, g: 0.1, type: 'triangle' }); },
  // --- the shows: every ball has its own instrument and scale ---
  note(id, i) {
    const [kind, root, scale] = VOICE[id] ?? VOICE.house, f = hz(root + scale[i % scale.length] + 12 * Math.floor(i / scale.length)), n = INSTR[kind]; n(f, 0.15); n(f / 2, 0.08); if (i >= 5) { n(f * 1.26, 0.08); n(f * 1.5, 0.08); hiss({ d: 0.6, g: 0.07, f: 7000, q: 0.4 }); }
  },
  chime(i) { INSTR.glass(hz(76 + [0, 4, 7, 11, 12, 16, 19, 23, 24, 28][i % 10]), 0.12); },
  stretch() { tone(90, { d: 0.75, g: 0.16, to: 260, type: 'sawtooth' }); hiss({ d: 0.75, g: 0.08, f: 500, to: 2400, q: 6 }); },
  twang(k = 1) { for (const [m, g] of [[1, 0.4], [2.02, 0.2], [3.1, 0.1]]) tone(150 * m, { d: 0.45, g: g * k, to: 92 * m, type: 'triangle' }); hiss({ d: 0.05, g: 0.3 * k, f: 3000 }); },
  clang(k = 1) { for (const [m, g, d] of [[1, 0.34, 0.9], [2.76, 0.2, 0.7], [5.4, 0.12, 0.45], [8.9, 0.07, 0.3]]) tone(210 * k * m, { d, g }); hiss({ d: 0.04, g: 0.4, f: 3800, q: 0.6 }); tone(70, { d: 0.25, g: 0.5, to: 40 }); },
  inflate(d = 1) { tone(110, { d, g: 0.2, to: 420, type: 'triangle' }); hiss({ d, g: 0.12, f: 700, to: 2600, q: 5 }); },
  pop() { tone(640, { d: 0.09, g: 0.32, to: 150 }); hiss({ d: 0.05, g: 0.34, f: 2400, q: 0.7 }); },
  boing(k = 1) { tone(190 * k, { d: 0.12, g: 0.34, to: 420 * k, type: 'triangle' }); tone(420 * k, { t: 0.1, d: 0.2, g: 0.16, to: 250 * k, type: 'triangle' }); },
  marbles(d = 1) { for (let i = 0; i < d * 34; i++) tone(1500 + Math.random() * 2300, { t: Math.random() * d, d: 0.05, g: 0.035 + Math.random() * 0.04, x: Math.random() * 1.6 - 0.8 }); },
  swish(k = 1) { hiss({ d: 0.26, g: 0.36, f: 900 * k, to: 5200 * k, q: 1.4 }); hiss({ t: 0.05, d: 0.2, g: 0.16, f: 3600 * k, to: 1200, q: 0.8 }); },
  rumble(d = 1.5) { hiss({ d, g: 0.62, f: 90, to: 46, q: 0.8, type: 'lowpass' }); tone(46, { d, g: 0.4, to: 30, a: 0.08 }); for (let i = 0; i < d * 7; i++) tone(60 + Math.random() * 70, { t: Math.random() * d, d: 0.16, g: 0.14, to: 40 }); },
  crack() { for (let i = 0; i < 9; i++) hiss({ t: i * 0.018 + Math.random() * 0.03, d: 0.02 + Math.random() * 0.03, g: 0.4 * Math.random() + 0.1, f: 1400 + Math.random() * 4200, q: 1.5 }); tone(130, { d: 0.18, g: 0.35, to: 60 }); },
  freeze() { for (let i = 0; i < 16; i++) tone(1800 + i * 190 + Math.random() * 200, { t: i * 0.028, d: 0.22, g: 0.035 }); hiss({ d: 0.6, g: 0.16, f: 2600, to: 9000, q: 1.6 }); },
  shatter() { for (let i = 0; i < 22; i++) tone(1700 + Math.random() * 5200, { t: Math.random() ** 2 * 0.5, d: 0.1 + Math.random() * 0.3, g: 0.055, x: Math.random() * 1.6 - 0.8 }); hiss({ d: 0.3, g: 0.45, f: 5200, q: 0.4 }); hiss({ t: 0.1, d: 0.6, g: 0.1, f: 7600, q: 0.5 }); },
  fallstar(d = 0.8) { tone(1500, { d, g: 0.13, to: 120, type: 'sawtooth' }); hiss({ d, g: 0.3, f: 3200, to: 260, q: 0.8 }); },
  bubble(i = 0) { const f = 260 * 2 ** ((i % 9) / 9); tone(f, { d: 0.09, g: 0.2, to: f * 2.4 }); tone(f * 1.4, { t: 0.06, d: 0.08, g: 0.1, to: f * 3 }); },
  snap() { hiss({ d: 0.03, g: 0.6, f: 2600, q: 0.8 }); tone(880, { d: 0.12, g: 0.2, to: 1760, type: 'square' }); tone(220, { d: 0.14, g: 0.3, to: 90 }); },
  wind(d = 2) { hiss({ d, g: 0.34, f: 260, to: 1500, q: 2.4 }); hiss({ t: d * 0.2, d: d * 0.8, g: 0.2, f: 1700, to: 420, q: 4 }); },
  charge(d = 1.2) { tone(70, { d, g: 0.22, to: 620, type: 'sawtooth', a: d * 0.7 }); tone(140, { d, g: 0.1, to: 1250, type: 'square', a: d * 0.8 }); hiss({ d, g: 0.1, f: 1200, to: 7000, q: 3 }); },
  ghost(k = 1) { for (const m of [1, 1.5]) { tone(330 * k * m, { d: 0.55, g: 0.1, to: 520 * k * m, a: 0.2 }); tone(520 * k * m, { t: 0.5, d: 0.8, g: 0.1, to: 260 * k * m, a: 0.1 }); } hiss({ d: 1.1, g: 0.07, f: 900, to: 500, q: 8 }); },
  disco(n = 4) { for (let i = 0; i < n; i++) { const t = i * 0.413; tone(130, { t, d: 0.2, g: 0.6, to: 44 }); hiss({ t: t + 0.206, d: 0.09, g: 0.16, f: 8200, type: 'highpass' }); [0, 1].forEach((k) => tone(hz(33 + [0, 0, 3, 5, 7][i % 5] + k * 12), { t: t + k * 0.206, d: 0.17, g: 0.22, type: 'sawtooth' })); for (const m of [57, 60, 64]) tone(hz(m + [0, 0, 3, 5, 7][i % 5]), { t: t + 0.206, d: 0.15, g: 0.05, type: 'sawtooth' }); } },
  orbit() { for (const [i, m] of [48, 55, 60, 64, 71].entries()) tone(hz(m), { t: i * 0.12, d: 1.9, g: 0.07, type: 'triangle', a: 0.4 }); },
  pocket() { tone(150, { d: 0.16, g: 0.45, to: 80 }); for (let i = 0; i < 4; i++) tone(420 - i * 40, { t: 0.08 + i * 0.05, d: 0.05, g: 0.1 }); },
  whoom(k = 1) { hiss({ d: 0.7, g: 0.3 * k, f: 240, to: 1700, q: 0.7 }); tone(70, { d: 0.5, g: 0.3 * k, to: 120 }); },
  // --- nerves ---
  heart(k = 1) { tone(62, { d: 0.16, g: 0.8 * k, to: 40, a: 0.008 }); tone(54, { t: 0.17, d: 0.2, g: 0.6 * k, to: 34, a: 0.008 }); },
  teeter() { tone(740, { d: 0.5, g: 0.05, to: 700, a: 0.1 }); hiss({ d: 0.12, g: 0.05, f: 1100, q: 6 }); },
  soClose() { [[0, 392], [0.16, 370], [0.32, 330]].forEach(([t, f]) => tone(f, { t, d: 0.42, g: 0.1, type: 'triangle', to: f * 0.93 })); },
  splash(x = 0) { hiss({ d: 0.5, g: 0.16, f: 900, to: 260, q: 0.9, x }); },
  gurgle() { for (let i = 0; i < 3; i++) { const f = 70 + Math.random() * 90; tone(f, { t: i * 0.09 + Math.random() * 0.05, d: 0.14, g: 0.22, to: f * 1.9 }); } },
};
const INSTR = {
  brass: (f, g) => { tone(f, { d: 0.36, g: g * 0.8, type: 'sawtooth', a: 0.02 }); tone(f * 1.005, { d: 0.36, g: g * 0.5, type: 'sawtooth', a: 0.02 }); }, glass: (f, g) => { tone(f, { d: 0.9, g }); tone(f * 2.76, { d: 0.4, g: g * 0.35 }); tone(f * 5.4, { d: 0.2, g: g * 0.15 }); }, wood: (f, g) => { tone(f, { d: 0.22, g: g * 1.4 }); tone(f * 3.9, { d: 0.06, g: g * 0.6 }); },
  metal: (f, g) => { for (const [m, k, d] of [[1, 1, 0.8], [2.4, 0.6, 0.6], [4.5, 0.35, 0.35]]) tone(f * m, { d, g: g * k }); }, chip: (f, g) => tone(f, { d: 0.2, g: g * 0.8, type: 'square' }), organ: (f, g) => { for (const m of [1, 2, 3]) tone(f * m, { d: 0.55, g: g * 0.5 / m, a: 0.03 }); }, saw: (f, g) => { tone(f, { d: 0.42, g: g * 0.8, type: 'sawtooth', to: f * 1.01 }); tone(f * 0.5, { d: 0.42, g: g * 0.7, type: 'square' }); },
  soft: (f, g) => { tone(f, { d: 0.8, g, a: 0.07 }); tone(f * 1.5, { d: 0.8, g: g * 0.3, a: 0.1 }); }, pluck: (f, g) => { tone(f, { d: 0.3, g: g * 1.3, type: 'triangle' }); hiss({ d: 0.015, g: g * 0.8, f: 3400 }); }, wet: (f, g) => tone(f * 0.7, { d: 0.2, g: g * 1.3, to: f * 1.5 }),
};
const P5 = [0, 2, 4, 7, 9], MIN = [0, 3, 5, 7, 10], LYD = [0, 4, 6, 7, 11], HAR = [0, 1, 4, 7, 8], FOUR = [0, 5, 10, 15, 20], WHO = [0, 2, 4, 6, 8];
const VOICE = { house: ['brass', 60, [0, 4, 7, 12, 16]], slingshot: ['pluck', 62, P5], heavy: ['metal', 45, MIN], big: ['brass', 48, [0, 4, 7, 12, 16]], bouncy: ['wood', 67, P5], shrunken: ['chip', 74, P5], money: ['chip', 72, [0, 4, 7, 12, 16]], magic: ['glass', 69, LYD], swipe: ['pluck', 64, FOUR], magma: ['saw', 45, MIN], lightning: ['saw', 57, [0, 7, 12, 15, 19]], frost: ['glass', 76, [0, 2, 7, 9, 14]], meteor: ['brass', 43, [0, 7, 12, 14, 19]], toxic: ['wet', 58, HAR], splitter: ['chip', 64, [0, 4, 7, 11, 14]], vortex: ['soft', 62, WHO], plasma: ['saw', 62, LYD], ghost: ['soft', 64, HAR], mirror: ['brass', 57, MIN], glass: ['glass', 72, [0, 4, 7, 11, 14]], blackhole: ['organ', 41, [0, 7, 12, 19, 24]], void: ['organ', 50, WHO], planet: ['organ', 48, [0, 7, 14, 16, 21]], eight: ['wood', 57, [0, 3, 7, 10, 12]] };

// --- the room you are bowling in: a quiet bed of sound per arena ---------------------------------------------------------
let room = null, roomT = 0, bed = null, bedT = 0;
// [filter, Hz, Q, loudness, seconds per swell, how deep the swell is]
const BED = {
  regular: ['bandpass', 420, 0.5, 0.05], volcano: ['lowpass', 95, 1.2, 0.5], space: ['bandpass', 130, 5, 0.16], aquarium: ['lowpass', 210, 1.4, 0.3], casino: ['bandpass', 620, 0.6, 0.05],
  christmas: ['bandpass', 520, 1.2, 0.04, 9, 0.8], halloween: ['bandpass', 330, 4, 0.08, 7, 0.9], july: ['bandpass', 800, 0.4, 0.022], thanksgiving: ['bandpass', 1900, 0.5, 0.016, 11, 0.9], easter: ['bandpass', 2300, 0.5, 0.012, 10, 0.8],
  presidents: ['lowpass', 170, 1, 0.12], desert: ['bandpass', 380, 1.6, 0.09, 8, 0.9], ocean: ['lowpass', 520, 0.7, 0.2, 6, 0.8], ship: ['lowpass', 430, 0.8, 0.19, 5, 0.7], beach: ['bandpass', 900, 0.5, 0.12, 7, 0.95],
  icecave: ['bandpass', 700, 6, 0.06, 12, 0.8], dinosaurs: ['bandpass', 1500, 0.5, 0.025, 9, 0.6], flowers: ['bandpass', 2400, 0.5, 0.012, 10, 0.8], grid: ['lowpass', 120, 4, 0.2], backrooms: ['bandpass', 120, 14, 0.4],
  newyear: ['bandpass', 720, 0.4, 0.03], valentine: ['bandpass', 500, 0.4, 0.02], stpatrick: ['bandpass', 2100, 0.5, 0.014, 9, 0.8],
};
// Now and then something happens in the room. Each returns the seconds until the next one.
const rnd = Math.random, some = (...l) => l[rnd() * l.length | 0];
const bird = (x, g = 0.014) => { const f = 2500 + rnd() * 1500; for (let i = 0; i < 2 + rnd() * 4; i++) tone(f * (1 + (i % 2) * 0.12), { t: i * 0.11, d: 0.08, g, to: f * 1.25, a: 0.01, x }); };
const gull = (x) => { for (let i = 0; i < 2 + rnd() * 3; i++) tone(1250 + rnd() * 120, { t: i * 0.3, d: 0.26, g: 0.014, type: 'triangle', to: 860, a: 0.04, x }); };
const creak = (x) => { const f = 70 + rnd() * 40; tone(f, { d: 0.8, g: 0.03, type: 'sawtooth', to: f * 1.35, a: 0.2, x }); tone(f * 4.1, { d: 0.7, g: 0.008, to: f * 5.2, a: 0.2, x }); };
const rocket = (x) => { tone(700, { d: 0.8, g: 0.009, to: 2200, a: 0.1, x }); tone(88, { t: 0.95, d: 0.7, g: 0.15, to: 38, x }); hiss({ t: 0.95, d: 0.5, g: 0.05, f: 900, to: 300, x }); for (let i = 0; i < 14; i++) hiss({ t: 1.15 + rnd() * 0.8, d: 0.03, g: 0.025, f: 4200 + rnd() * 2500, q: 2, x }); };
const chime = (x, notes, gap, g, type) => notes.forEach((n, i) => tone(hz(n), { t: i * gap, d: 1.1, g, type, a: 0.006, x }));
const AMB = {
  regular: (x) => { tone(80, { d: 0.3, g: 0.05, to: 40, x }); for (let i = 0; i < 6; i++) tone(700 + rnd() * 1300, { t: 0.02 + rnd() * 0.22, d: 0.05, g: 0.014, x }); return 3 + rnd() * 6; },
  volcano: (x) => { if (rnd() < 0.75) { const f = 55 + rnd() * 80; tone(f, { d: 0.2, g: 0.13, to: f * 1.8, x }); } else hiss({ d: 0.5, g: 0.05, f: 2400, to: 700, x }); return 0.35 + rnd() * 1.1; },
  aquarium: (x) => { if (rnd() < 0.86) for (let i = 0; i < 3 + rnd() * 4; i++) { const f = 380 + rnd() * 700; tone(f, { t: i * 0.07, d: 0.07, g: 0.028, to: f * 1.8, x }); } else { const f = 150 + rnd() * 90; tone(f, { d: 1.6, g: 0.05, to: f * 1.6, a: 0.5, x }); } return 0.5 + rnd() * 2.2; },
  space: (x) => { const f = hz(48 + some(0, 7, 12, 14, 19)); tone(f, { d: 3.2, g: 0.035, a: 1.2, x }); tone(f * 1.503, { d: 3, g: 0.02, a: 1.4, x: -x }); return 2.5 + rnd() * 4; },
  casino: (x) => { const f = hz(76 + some(0, 4, 7, 12)); for (let i = 0; i < 3; i++) tone(f * [1, 1.26, 1.5][i], { t: i * 0.08, d: 0.16, g: 0.011, type: 'square', x }); return 0.7 + rnd() * 2.4; },
  christmas: (x) => { if (rnd() < 0.6) for (let i = 0; i < 6; i++) for (const f of [3100, 4150, 5300]) tone(f, { t: i * 0.19 + (i % 2) * 0.03, d: 0.07, g: 0.006, x }); else chime(x, some([79, 76, 72], [72, 76, 79, 84], [84, 83, 79]), 0.28, 0.016); return 2.5 + rnd() * 4; },
  halloween: (x) => { if (rnd() < 0.5) [0, 0.36, 0.56].forEach((t, i) => tone(i ? 350 : 330, { t, d: i ? 0.2 : 0.3, g: 0.04, to: 310, a: 0.05, x })); else creak(x); return 3 + rnd() * 5; },
  july: (x) => { rocket(x); return 3 + rnd() * 4; }, newyear: (x) => { if (rnd() < 0.7) rocket(x); else tone(330, { d: 0.7, g: 0.012, type: 'sawtooth', to: 392, a: 0.05, x }); return 2.4 + rnd() * 3.5; },
  thanksgiving: (x) => { if (rnd() < 0.5) for (let i = 0; i < 8; i++) tone(i % 2 ? 640 : 470, { t: i * 0.055, d: 0.06, g: 0.016, type: 'triangle', a: 0.008, x }); else bird(x, 0.01); return 3 + rnd() * 4; },
  easter: (x) => { bird(x); return 1.2 + rnd() * 3; }, flowers: (x) => { if (rnd() < 0.25) tone(190, { d: 1.4, g: 0.012, type: 'sawtooth', to: 215, a: 0.5, x }); else bird(x); return 1 + rnd() * 2.6; },
  stpatrick: (x) => { if (rnd() < 0.3) for (let i = 0; i < 7; i++) tone(330 - i * 5, { t: i * 0.08, d: 0.07, g: 0.014, type: 'sawtooth', a: 0.01, x }); else bird(x); return 1.8 + rnd() * 3.4; },
  presidents: (x) => { tone(1500, { d: 0.02, g: 0.014, x: 0.4 }); tone(1150, { t: 1, d: 0.02, g: 0.014, x: 0.4 }); if (rnd() < 0.12) for (let i = 0; i < 4; i++) tone(120, { t: 0.2 + i * 0.52, d: 0.08, g: 0.04, to: 70, x }); return 2; },
  desert: (x) => { if (rnd() < 0.5) for (let i = 0; i < 16; i++) hiss({ t: i * 0.045, d: 0.03, g: 0.014 + Math.sin(i / 5) * 0.012, f: 5600, q: 2, x }); else tone(2500, { d: 0.8, g: 0.009, to: 1650, a: 0.06, x }); return 4 + rnd() * 6; },
  ocean: (x) => { if (rnd() < 0.6) gull(x); else hiss({ d: 0.9, g: 0.05, f: 600, to: 250, q: 0.7, x }); return 2.5 + rnd() * 5; }, beach: (x) => { gull(x); return 3 + rnd() * 6; },
  ship: (x) => { const k = rnd(); if (k < 0.6) creak(x); else if (k < 0.85) gull(x); else for (const t of [0, 0.42]) for (const [m, g] of [[1, 0.03], [2.4, 0.016], [4.5, 0.008]]) tone(880 * m, { t, d: 1.2 / m + 0.2, g, x: 0.5 }); return 2 + rnd() * 3.5; },
  icecave: (x) => { if (rnd() < 0.8) for (let i = 0; i < 3; i++) tone(1300, { t: i * 0.22, d: 0.09, g: 0.03 / (1 + i * 2), to: 2500, x: i % 2 ? -x : x }); else { hiss({ d: 0.05, g: 0.06, f: 2600, x }); tone(140, { d: 0.5, g: 0.04, to: 60, x }); } return 1.4 + rnd() * 3; },
  dinosaurs: (x) => { const k = rnd(); if (k < 0.35) { tone(118, { d: 1.5, g: 0.05, type: 'sawtooth', to: 58, a: 0.25, x }); hiss({ d: 1.3, g: 0.05, f: 420, to: 180, q: 1.2, x }); } else if (k < 0.6) for (const t of [0, 0.7, 1.4]) tone(52, { t, d: 0.3, g: 0.13, to: 30, x }); else bird(x, 0.01); return 2.5 + rnd() * 4; },
  grid: (x) => { const r0 = some(45, 48, 50, 52); [0, 7, 12, 19, 24].forEach((n, i) => tone(hz(r0 + n), { t: i * 0.12, d: 0.24, g: 0.012, type: 'square', x: i % 2 ? x : -x })); return 1.6 + rnd() * 2.4; },
  backrooms: (x) => { tone(120, { d: 4.6, g: 0.03, a: 1.2 }); tone(240, { d: 4.6, g: 0.01, a: 1.2 }); if (rnd() < 0.3) for (let i = 0; i < 5; i++) hiss({ t: i * 0.06, d: 0.02, g: 0.02, f: 3000, x }); return 3; },
  valentine: (x) => { const r0 = some(60, 65, 67); chime(x, [0, 4, 7, 12, 16, 19].map((n) => r0 + n), 0.09, 0.016, 'triangle'); return 3.5 + rnd() * 4.5; },
};
export function setRoom(id) {
  if (id === room && (bed || !started)) return; room = id; if (!started) return; if (bed) { const b = bed; b.g.gain.setTargetAtTime(0, ctx.currentTime, 0.4); setTimeout(() => { try { b.s.stop(); } catch { /* already stopped */ } }, 2000); bed = null; }
  const o = BED[id]; if (!o) return; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; f.type = o[0]; f.frequency.value = o[1]; f.Q.value = o[2]; g.gain.value = 0; g.gain.setTargetAtTime(o[3], ctx.currentTime, 0.8); s.connect(f).connect(g).connect(sfx); s.start(); bed = { s, g, f, k: o[3], hz: o[1], per: o[4], deep: o[5] };
}
// Called every frame. `beat` is the lava's heartbeat, 0 to 1, so the rumble swells with the glow.
export function roomTick(dt, beat = 0) {
  if (!ok() || !room) return; if (!bed) setRoom(room); if (!bed) return; if (room === 'volcano') { bed.g.gain.setTargetAtTime(bed.k * (0.5 + beat), ctx.currentTime, 0.05); bed.f.frequency.setTargetAtTime(bed.hz * (0.8 + beat * 0.9), ctx.currentTime, 0.05); }
  if (bed.per) { bedT += dt; const w = 0.5 + 0.5 * Math.sin(bedT * 6.283 / bed.per); bed.g.gain.setTargetAtTime(bed.k * (1 - bed.deep * w), ctx.currentTime, 0.12); bed.f.frequency.setTargetAtTime(bed.hz * (1.2 - 0.45 * w), ctx.currentTime, 0.12); }
  roomT -= dt; if (roomT <= 0) roomT = (AMB[room] ?? AMB.regular)(rnd() * 1.6 - 0.8);
}

// --- music: a small lounge-funk band that tightens up for bosses --------------------------------------------------
let mood = 'title', step = 0, nextT = 0;
export const setMood = (m) => { mood = m; };
const CH = { title: [[57, 60, 64, 67], [62, 65, 69, 72], [55, 59, 62, 65], [60, 64, 67, 71]], play: [[57, 60, 64, 67], [57, 60, 64, 67], [62, 65, 69, 72], [64, 68, 71, 74]], boss: [[52, 55, 59, 62], [52, 55, 58, 62], [50, 53, 57, 60], [51, 54, 59, 61]], shop: [[60, 64, 67, 71], [57, 60, 64, 67], [62, 65, 69, 72], [55, 59, 62, 65]] };
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
function startMusic() {
  musG = ctx.createBiquadFilter(); musG.type = 'lowpass'; musG.frequency.value = 4200; musG.connect(music); nextT = ctx.currentTime + 0.1;
  setInterval(() => { if (!ok()) { nextT = ctx ? ctx.currentTime + 0.05 : 0; return; } if (nextT < ctx.currentTime - 0.3) nextT = ctx.currentTime + 0.05; while (nextT < ctx.currentTime + 0.18) { beat(step++, nextT - ctx.currentTime); const bpm = mood === 'boss' ? 112 : mood === 'title' ? 88 : 100, s = 60 / bpm / 4; nextT += step % 2 ? s * 1.16 : s * 0.84; } }, 40);
}
function beat(i, t) {
  t = Math.max(0, t); const bar = Math.floor(i / 16) % 4, s = i % 16, ch = CH[mood][bar], o = musG, root = ch[0] - 24;
  if (s === 0 || (s === 10 && mood !== 'title')) for (const n of ch) { tone(hz(n), { t, d: s ? 0.35 : 1.15, g: 0.055, type: 'triangle', out: o, a: 0.012 }); tone(hz(n) * 2, { t, d: 0.4, g: 0.014, out: o }); }
  const bass = { title: { 0: 0, 7: 12, 10: 7 }, play: { 0: 0, 3: 0, 6: 12, 8: 7, 11: 10, 14: 12 }, shop: { 0: 0, 6: 7, 8: 12, 14: 7 }, boss: { 0: 0, 2: 0, 4: 12, 6: 0, 8: 0, 10: 3, 12: 5, 14: 6 } }[mood][s];
  if (bass !== undefined) tone(hz(root + bass), { t, d: 0.24, g: 0.2, type: 'sawtooth', out: o });
  if (s === 0 || s === 8 || (mood === 'boss' && s === 6)) tone(120, { t, d: 0.18, g: 0.32, to: 45, out: o });
  if (s === 4 || s === 12) hiss({ t, d: 0.13, g: 0.1, f: 1900, q: 0.7, out: o });
  if (mood !== 'title' ? s % 2 === 0 : s % 4 === 2) hiss({ t, d: s % 4 === 2 ? 0.07 : 0.03, g: 0.04, f: 8200, type: 'highpass', out: o });
  if (mood === 'shop' && [2, 5, 11].includes(s)) tone(hz(ch[(s + bar) % 4] + 12), { t, d: 0.18, g: 0.035, type: 'square', out: o });
}
