// Cards as physical objects. Every card runs on its own springs; nothing is tweened.
import { CARD } from '../data/cards.js';
import { BALL } from '../data/balls.js';
import { PIN } from '../data/pins.js';
import { PACK } from '../data/packs.js';

export const CW = 156, CH = 226;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const defOf = (type, id) => ({ card: CARD, ball: BALL, pin: PIN, pack: PACK })[type][id];
export const art = (kind, id) => `assets/art/${kind}-${kind === 'pack' && id === 'champion' ? 'lucky' : id}.webp`;
const UNIT = { m: ' Power', x: ' Power', p: ' Pinfall', s: ' score' };
// The big value and its few words.
export function fxHtml([v, k, w]) { const n = /^[+x-][\d.]+$/.test(v); return `<div class="fx f-${k} " style="--n:${v.length}"><b>${v}${k === 'c' ? ' <span class="coin"></span>' : n && UNIT[k] ? `<small>${UNIT[k]}</small>` : ''}</b><i>${w}</i></div>`; }
// What a thing is, in words you need no manual for.
export const SORT = (type, id) => (type === 'card' ? { lane: 'Permanent', play: 'Use once', hit: 'Upgrade' }[CARD[id].kind] : { pin: 'Pin', ball: 'Ball', pack: 'Pack' }[type]);
const HOW = { lane: 'Works on every throw.', play: 'Click it to use it, then it is gone.', hit: 'Works at once, for the whole run.', rack: 'Changes your rack for good.' };
// One-use cards are small paper tickets, wherever they lie.
export const sizeOf = (it) => (it.type === 'card' && CARD[it.id].kind === 'play' ? 0.86 : 1);
// What a lesson changes, chalked on its board: the counters as they are, then as they will be.
const say = (r, v) => (r.kind === 'plus' ? `+x${v}` : v);
export const lessonHtml = (L) => { const two = L.rows.length > 1; return `<div class="was">${L.rows.map((r) => `<span>${say(r, r.was)}</span>`).join('<i>x</i>')}</div><div class="now">${L.rows.map((r) => `<span class="${r.kind === 'p' ? 'p' : 'x'}"><b>${say(r, r.now)}</b><small>${r.label}</small></span>`).join('<i>x</i>')}</div>${two ? `<div class="lvl">Level ${L.level + 1}</div>` : ''}`; };
const SL = 12, SLW = CW / SL;   // the strip of a pack peels off in slices one tooth wide
// Ten dots in rack order with one lit, for cards that belong to one spot.
const spotDots = (n) => `<svg class="spots" viewBox="0 0 44 40">${[[22, 35], [16, 25], [28, 25], [10, 15], [22, 15], [34, 15], [4, 5], [16, 5], [28, 5], [40, 5]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i + 1 === n ? 4 : 2.6}" ${i + 1 === n ? 'class="on"' : ''}/>`).join('')}</svg>`;
export function faceHtml(type, id, item = {}) {
  const d = defOf(type, id);
  if (type === 'pack') return `<div class="foilbag"><div class="nm" style="--l:${d.name.length}">${d.name}</div><img class="pic" src="${art('pack', id)}" alt="" draggable="false"><div class="pk">Pick ${d.pick} of ${d.show} ${d.what}</div></div><div class="slit"></div><div class="tx">${d.text}</div>`;
  if (type !== 'card') return `<div class="med" style="--mc:${d.color ?? '#7a56ff'}"></div><img class="pic" src="${art(`stand-${type}`, id)}" alt="" draggable="false">${fxHtml(d.fx)}<div class="nm">${d.name}</div><div class="tx">${d.text}${d.where ? `<div class="wh">${d.where}</div>` : ''}</div>`;
  if (d.kind === 'hit') return `<div class="nm">${d.name.replace(' Lesson', '')}</div><img class="pic" src="${art(type, id)}" alt="" draggable="false"><div class="lv">${fxHtml(d.fx)}</div><div class="tx">${d.text}<div class="wh">${HOW.hit}</div></div>`;
  return `<img class="pic" src="${art(type, id)}" alt="" draggable="false">${item.spot ? spotDots(item.spot) : ''}<div class="nm">${d.name}</div>${fxHtml(d.fx)}<div class="tx">${d.text}<div class="wh">${HOW[d.kind]}</div></div><div class="foil"></div><div class="glare"></div>`;
}
export const cardClass = (type, d) => `card t-${type} ${type === 'card' ? `k-${d.kind}` : ''} ${type === 'pack' ? `p-${d.id}` : ''} r-${d.rarity ?? 'common'}`;
export const GLOW = { common: '#4db8ff', rare: '#ffb81f', legendary: '#ff5ad2' };

export class CardView {
  constructor(item, layer) {
    this.item = item; const { type, id } = item, d = this.def = defOf(type, id), el = this.el = document.createElement('div');
    el.className = cardClass(type, d); el.setAttribute('role', 'button'); el.tabIndex = 0; el.setAttribute('aria-label', `${d.name}. ${SORT(type, id)}. ${d.text}`);
    if (type === 'pack') { el.style.setProperty('--pc', d.color); el.style.setProperty('--pg', d.glow); }
    el.innerHTML = `<div class="aura"></div><div class="shade"></div><div class="inner"><div class="face">${faceHtml(type, id, item)}</div>${type === 'pack' ? '' : '<div class="back"><img src="assets/art/cut-pin-gold.webp" alt="" draggable="false"></div>'}</div><div class="tag"></div><div class="act"></div>`;
    const q = (s) => el.querySelector(s); this.inner = q('.inner'); this.tag = q('.tag'); this.act = q('.act'); this.shade = q('.shade'); this.aura = q('.aura'); this.aura.style.setProperty('--aura', GLOW[d.rarity] ?? '#9fdcff'); layer.append(el);
    Object.assign(this, { x: innerWidth / 2, y: -200, r: 0, s: 0.6, rx: 0, ry: 0, vx: 0, vy: 0, vr: 0, vs: 0, vrx: 0, vry: 0, tx: 0, ty: 0, tr: 0, ts: 0.6, z: 1, px: 0, py: 0, hover: false, drag: false, seed: Math.random() * 9, delay: 0, dead: 0, flip: 0, tflip: 0, vflip: 0, glow: 0, shiver: 0 });
  }
  to(x, y, r = 0, s = 1, z = 1) { this.tx = x; this.ty = y; this.tr = r; this.ts = s; this.z = z; return this; }
  at(x, y) { this.x = x; this.y = y; return this; }
  // A kick: the card pays, lands, or is refused.
  pop(k = 1) { this.vs += 5.5 * k; this.vr += (Math.random() < 0.5 ? -1 : 1) * 260 * k; this.vy -= 340 * k; this.flash = 1; }
  shake() { this.vr += 420; this.vx += 500; }
  // The crimped strip along the top of a pack, as a chain of slices that curl away from left to right.
  strip() { if (this.sl) return; this.sl = []; const root = this.peeled = document.createElement('div'); root.className = 'peel'; let at = root; for (let i = SL - 1; i >= 0; i--) { const s = document.createElement('div'); s.className = 'sl'; s.innerHTML = `<i style="--bx:${-i * SLW}px"></i><u></u>`; at.append(s); at = s; this.sl[i] = s; } this.inner.append(root); this.el.classList.add('torn'); }
  setPeel(p) { this.strip(); const f = p * (SL + 2.5); this.sl.forEach((s, i) => { const k = clamp((f - i) / 2.5, 0, 1); s.style.transform = `rotateY(${(k * 27).toFixed(1)}deg) rotateZ(${(k * 3.4).toFixed(1)}deg)`; }); this.el.style.setProperty('--sp', clamp(f / SL, 0, 1).toFixed(3)); this.slit = 0.35 + p * 0.65; }
  fling() { const n = this.peeled; if (!n) return; n.animate([{ transform: 'translateZ(1px)' }, { transform: 'translate3d(70px,-150px,120px) rotateZ(110deg)', offset: 0.45 }, { transform: 'translate3d(230px,-60px,60px) rotateZ(330deg) scale(.5)', opacity: 0 }], { duration: 900, easing: 'cubic-bezier(.2,.6,.6,1)', fill: 'forwards' }).onfinish = () => n.remove(); }
  setTag(t, cls = '') { this.tag.innerHTML = t ?? ''; this.tag.className = `tag ${t !== null && t !== undefined ? 'on' : ''} ${cls}`; }

  update(dt, t, pointer, focus) {
    if (this.delay > 0) { this.delay -= dt; this.draw(); return; }
    const hov = focus && !this.dead && !this.still && Math.abs(this.flip) < 60, lift = this.lift ?? { y: 0, s: 1 };
    const gx = this.drag ? pointer.x : hov ? this.lx ?? this.tx : this.tx, gy = this.drag ? pointer.y : this.ty + (hov ? lift.y : 0);
    const gs = this.drag ? this.ts * 1.08 : hov ? lift.s : this.ts, n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
    let trx = 0, try_ = 0;
    if (hov || this.drag) { const w = CW * this.s, ht = CH * this.s; this.px = clamp((pointer.x - this.x) / (w / 2), -1, 1); this.py = clamp((pointer.y - this.y) / (ht / 2), -1, 1); if (!this.drag) { trx = -this.py * 13; try_ = this.px * 15; } }
    else { this.px *= 0.9; this.py *= 0.9; trx = Math.sin(t * 0.9 + this.seed) * 2.4; try_ = Math.cos(t * 0.75 + this.seed * 2) * 3; }
    const k = this.drag ? 520 : 190, c = this.drag ? 34 : 19;
    for (let i = 0; i < n; i++) {
      this.vx += ((gx - this.x) * k - this.vx * c) * h; this.vy += ((gy - this.y) * k - this.vy * c) * h;
      const gr = (hov ? 0 : this.tr) + clamp(this.vx * 0.016, -24, 24);
      this.vr += ((gr - this.r) * 210 - this.vr * 15) * h; this.vs += ((gs - this.s) * 300 - this.vs * 20) * h;
      this.vrx += ((trx - clamp(this.vy * 0.012, -22, 22) - this.rx) * 190 - this.vrx * 16) * h; this.vry += ((try_ + clamp(this.vx * 0.02, -30, 30) - this.ry) * 190 - this.vry * 16) * h;
      this.x += this.vx * h; this.y += this.vy * h; this.r += this.vr * h; this.s += this.vs * h; this.rx += this.vrx * h; this.ry += this.vry * h;
    }
    if (this.flip !== this.tflip) { for (let i = 0; i < n; i++) { this.vflip += ((this.tflip - this.flip) * 120 - this.vflip * 15) * h; this.flip += this.vflip * h; } if (Math.abs(this.flip - this.tflip) < 0.3 && Math.abs(this.vflip) < 3) { this.flip = this.tflip; this.vflip = 0; } }
    if (this.flash) this.flash = Math.max(0, this.flash - dt * 2.6);
    if (this.fly !== undefined) { this.fly -= dt; if (this.fly <= 0) { this.el.remove(); this.gone = true; return; } }
    if (this.dead) { this.dead += dt * this.rate; if (this.dead >= 2) { this.el.remove(); this.gone = true; return; } }
    this.focused = hov; this.draw(hov);
  }
  draw(hov) {
    const e = this.el.style, up = hov || this.drag ? 1 : 0;
    const j = this.shiver, jx = j ? (Math.random() - 0.5) * j : 0, jy = j ? (Math.random() - 0.5) * j : 0; e.transform = `translate3d(${(this.x + jx - CW / 2).toFixed(2)}px,${(this.y + jy - CH / 2).toFixed(2)}px,0) rotate(${(this.r + jx * 0.25).toFixed(2)}deg) scale(${Math.max(0, this.s).toFixed(4)})`;
    this.tag.style.visibility = Math.abs(this.flip) > 80 ? 'hidden' : ''; this.aura.style.opacity = this.glow; if (this.item.type === 'pack') e.setProperty('--g', this.slit ?? 0); e.zIndex = this.drag ? 90 : hov ? 80 : this.z; e.visibility = this.delay > 0 ? 'hidden' : 'visible';
    this.inner.style.transform = `rotateX(${this.rx.toFixed(2)}deg) rotateY(${(this.ry + this.flip).toFixed(2)}deg)`;
    this.shade.style.transform = `translate(${(-this.ry * 0.5).toFixed(1)}px,${(8 + up * 18 + this.rx * 0.3).toFixed(1)}px) scale(${1 - up * 0.02})`; this.shade.style.opacity = up ? 0.3 : 0.42;
    const f = this.inner.firstChild.style; f.setProperty('--gx', `${(50 + this.ry * 2.6).toFixed(1)}%`); f.setProperty('--gy', `${(50 - this.rx * 2.6).toFixed(1)}%`); f.setProperty('--fl', (this.flash ?? 0).toFixed(2));
    if (this.dead) f.setProperty('--burn', (this.dead - 1).toFixed(3));
    this.el.classList.toggle('mini', this.s < 0.7 && !up && this.item.type !== 'pack'); this.el.classList.toggle('shut', !!this.still); this.el.classList.toggle('up', !!up);
  }
  // Burn away from one corner. Colour tells you why: used, sold or spent.
  // A used ticket rips along its perforation: the stub drops, the rest flutters off.
  tear() {
    this.dead = 1; this.rate = 0.9; this.el.classList.add('ripped'); this.el.style.pointerEvents = 'none'; const f = this.inner.firstChild, half = (clip, frames) => { const n = f.cloneNode(true); n.style.clipPath = clip; this.inner.append(n); n.animate(frames, { duration: 900, easing: 'cubic-bezier(.3,.2,.6,1)', fill: 'forwards' }); };
    half('polygon(0 0,100% 0,100% 57%,92% 58.5%,84% 56.5%,75% 58.5%,66% 56.8%,57% 58.6%,48% 56.6%,39% 58.4%,30% 56.6%,20% 58.6%,10% 56.8%,0 58%)', [{ transform: 'none' }, { transform: 'translate(-10px,-26px) rotate(-7deg)', offset: 0.25 }, { transform: 'translate(-46px,-120px) rotate(-26deg)', opacity: 0 }]);
    half('polygon(0 58%,10% 56.8%,20% 58.6%,30% 56.6%,39% 58.4%,48% 56.6%,57% 58.6%,66% 56.8%,75% 58.5%,84% 56.5%,92% 58.5%,100% 57%,100% 100%,0 100%)', [{ transform: 'none' }, { transform: 'translate(8px,14px) rotate(8deg)', offset: 0.25 }, { transform: 'translate(60px,420px) rotate(70deg)', opacity: 0 }]); f.style.visibility = 'hidden';
  }
  burn(color = '#ff7a26', rate = 1.7) { this.dead = 1; this.rate = rate; this.el.classList.add('burn'); this.el.style.setProperty('--ember', color); this.el.style.pointerEvents = 'none'; }
}

export class Deck {
  constructor(layer) {
    this.layer = layer; this.views = new Map(); this.p = { x: -999, y: -999 }; this.focus = null; this.t = 0; this.burning = [];
    // Mouse focus follows each card's resting place, so an enlarged card never blocks its neighbours.
    addEventListener('pointermove', (e) => {
      this.p.x = e.clientX; this.p.y = e.clientY; if (this.drag) return this.dragMove(); if (e.pointerType !== 'mouse' || this.press) return;
      if (!e.target.closest?.('#cards')) return this.setFocus(null); if (e.target.closest('button')) return;
      let best = null; for (const v of this.views.values()) { if (v.dead) continue; const w = CW * v.ts / 2, h = CH * v.ts / 2; if (Math.abs(this.p.x - v.tx) < w && Math.abs(this.p.y - v.ty) < h && (!best || v.z > best.z)) best = v; }
      this.setFocus(best ?? this.of(e.target));
    });
    addEventListener('pointerup', (e) => this.up(e)); addEventListener('pointercancel', () => this.up(null));

    layer.addEventListener('focusin', (e) => { const v = this.of(e.target); if (v && e.target.matches(':focus-visible')) this.setFocus(v); });
    layer.addEventListener('pointerdown', (e) => {
      const v = this.of(e.target); if (!v || e.target.closest('button')) return; e.preventDefault(); this.p.x = e.clientX; this.p.y = e.clientY;
      this.press = { v, x: e.clientX, y: e.clientY, was: this.focus === v, touch: e.pointerType !== 'mouse' }; this.setFocus(v);
    });
    layer.addEventListener('keydown', (e) => { const v = this.of(e.target); if (v && (e.key === 'Enter' || e.key === ' ') && !e.target.closest('button')) { e.preventDefault(); this.onClick?.(v); } });
    document.addEventListener('pointerdown', (e) => { if (this.focus && !this.of(e.target)) this.setFocus(null); });
  }
  of(n) { const el = n?.closest?.('.card'); return el ? [...this.views.values()].find((v) => v.el === el && !v.dead) ?? null : null; }
  setFocus(v) { if (v === this.focus) return; this.focus = v; this.onFocus?.(v); }
  dragMove() { this.onDrag?.(this.drag); }
  up(e) {
    const p = this.press; this.press = null;
    if (this.drag) { const v = this.drag; v.drag = false; this.drag = null; v.el.classList.remove('dragging'); this.onDrop?.(v, this.p); return; }
    if (p && e) this.onClick?.(p.v, p.touch && !p.was);
  }
  get(item) {
    let v = this.views.get(item.uid);
    if (!v) { v = new CardView(item, this.layer); this.views.set(item.uid, v); this.onNew?.(v); }
    v.item = item; return v;
  }
  drop(uid, color, rate) { const v = this.views.get(uid); if (!v) return; if (this.focus === v) this.setFocus(null); this.views.delete(uid); v.burn(color, rate); this.burning.push(v); }
  tear(uid) { const v = this.views.get(uid); if (!v) return; if (this.focus === v) this.setFocus(null); this.views.delete(uid); v.tear(); this.burning.push(v); }
  remove(uid) { const v = this.views.get(uid); if (!v) return; if (this.focus === v) this.setFocus(null); v.el.remove(); this.views.delete(uid); }
  update(dt) {
    this.t += dt;
    const pr = this.press; if (pr && !this.drag && Math.hypot(this.p.x - pr.x, this.p.y - pr.y) > 9 && this.canDrag?.(pr.v)) { this.drag = pr.v; pr.v.drag = true; pr.v.el.classList.add('dragging'); }
    for (const v of this.views.values()) v.update(dt, this.t, this.p, v === this.focus);
    for (const v of this.burning) v.update(dt, this.t, this.p, false); this.burning = this.burning.filter((v) => !v.gone);
  }
}
