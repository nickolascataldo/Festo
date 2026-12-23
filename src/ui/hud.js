// The side panel, the ball tray, flying tokens, call-outs and small messages. All motion runs from the game loop or element.animate.
import { PIN } from '../data/pins.js';
import { BALL } from '../data/balls.js';
import { BOSS, SIZES } from '../data/bosses.js';
import { FRAMES, ROUNDS, LEVELS, targetFor } from '../run.js';
import { spotPos, rackPos } from '../lane.js';
import { snd } from '../audio.js';
import { art } from './cards.js';
import { icon } from './icons.js';
import { Flame } from './flames.js';
import { ride } from './ride.js';

// How hard a throw burns: nothing below a third of the target, a full blaze when one throw beats it alone.
export const heatOf = (points, target) => { const x = (points / (target || 1) - 0.33) / 0.72; return x <= 0 ? 0 : Math.min(1, 0.32 + 0.68 * x); };
export const $ = (id) => document.getElementById(id);
export const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
export const num = (n) => Math.round(n).toLocaleString('en-US');
export const key = (cls, html, click) => { const b = el('button', `key ${cls}`, html); b.type = 'button'; if (click) b.onclick = click; return b; };
const mul = (n) => (n >= 100 ? num(n) : String(+n.toFixed(n < 10 ? 2 : 1)));
const EASE = 'cubic-bezier(.2,1.5,.4,1)', mid = (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
export { mid };
// The frame that follows the shop. After the fourth one you pick a new alley first.
const peek = (run) => (run.frame < FRAMES - 1 ? run.info(run.frame + 1) : { boss: null, fresh: true, target: Math.max(targetFor(run.round + 1, 0) * LEVELS[run.level ?? 0].k, run.info(FRAMES - 1).target * 1.12) });
// Where a rack spot sits on a flat picture of the deck, as fractions. Back row on top, as the bowler sees it.
export const deckAt = (s, five, env) => { if (env?.apart) { const p = rackPos(s, env); return [0.5 + p.x / env.apart * 0.3, 0.9 - (p.row + 0.35) / 4 * 0.86]; } const q = spotPos(s), rows = five ? 5 : 4; return [0.5 + q.x / 0.3048 * (five ? 0.19 : 0.23), 0.9 - (q.row + 0.35) / rows * 0.86]; };

export class Hud {
  constructor(stage) { this.stage = stage; this.pops = []; this.shown = { score: 0, goal: 0, tokens: 0, P: 0, M: 1 }; this.vP = this.vM = 0; this.sP = this.sM = 1; this.flying = 0; this.cover = 0; this.coverTo = 0; $('b-menu').innerHTML = icon('menu'); const c = el('canvas', 'flame'); $('calc').append(c); this.fire = new Flame(c, { split: true }); this.big = null; const b = el('canvas', 'flame'); $('round').append(b); this.blaze = new Flame(b); }

  // --- side panel ---------------------------------------------------------------------------------------------
  frame(run, mode = 'lane') {
    const f = run.f, doors = mode === 'doors', shop = mode === 'shop' || doors, next = shop && !doors ? peek(run) : null, F = doors ? { boss: run.final } : next ?? f, b = F.boss && BOSS[F.boss], ar = run.arena, side = $('side'), say = (n, r) => { $('p-name').textContent = n; $('p-name').style.setProperty('--n', Math.max(...n.split(' ').map((w) => w.length))); $('p-rule').innerHTML = r; }; side.hidden = false; side.classList.toggle('shopping', shop); side.classList.toggle('doors', doors);
    if (doors) say(b.name.replace(/^The /, ''), run.round < ROUNDS ? `Your final boss, at the end of round ${ROUNDS}.` : 'Your final boss. It waits in frame 4.'); else if (next?.fresh) say(`Round ${run.round + 1}`, 'You pick the next alley after this.'); else say((b ? b.name : ar.name).replace(/^The /, ''), b ? `${b.text}${b.bad ? ` <em>${b.bad}</em>` : ''}` : ar.text); $('p-size').textContent = doors || !b ? '' : SIZES[F.size]; $('p-size').className = `z${F.size ?? ''}`; $('house').hidden = doors || !b || ar.rule === 'none'; $('house').textContent = `${ar.name}: ${ar.short.charAt(0).toLowerCase()}${ar.short.slice(1)}`; $('plate').style.setProperty('--boss', b ? b.color : '#1f8fe0'); $('p-art').src = b ? art('boss', F.boss) : art('arena', ar.id);
    $('g-lab').textContent = shop ? 'Up next' : 'Score at least'; $('m-target').textContent = num((next ?? f).target);
    this.env = !shop && f.boss === 'separator' ? run.env() : null; $('m-round').textContent = run.round > ROUNDS ? `Overtime ${run.round - ROUNDS}` : `Round ${run.round} of ${ROUNDS}`;
    $('m-lamps').innerHTML = Array.from({ length: FRAMES }, (_, i) => `<i class="${i < run.frame || (shop && !doors && i === run.frame) ? 'done' : i === run.frame ? 'now' : ''} ${i === 3 ? 'main' : ''}">${i + 1}</i>`).join('');
    this.shown.goal = f.target; this.shown.score = f.score; if (!this.flying) this.shown.tokens = run.tokens; this.map(run, shop); this.keep(run.heat); this.paint();
  }
  sync(run) { this.run = run; if (run) this.shown.tokens = run.tokens; }
  paint() { const s = this.shown; $('m-score').textContent = num(s.score); const k = Math.min(1, s.score / (s.goal || 1)); $('m-bar').style.transform = `scaleX(${k})`; $('m-bar').parentNode.classList.toggle('full', k >= 1); $('tokens').textContent = Math.round(s.tokens); }
  update(dt) {
    const s = this.shown, r = this.run, T = this.stage.t; this.fire.to = r && this.burning ? heatOf(s.P * s.M, r.f?.target) : 0; this.fire.draw(dt, T); this.big?.draw(dt, T + 40);
    if (this.tot && this.tot.v !== this.tot.to) { const o = this.tot; o.v = Math.abs(o.to - o.v) < 1 ? o.to : o.v + (o.to - o.v) * Math.min(1, dt * 17); this.fitTotal(); }
    // the frame score burns once it is high enough, and flares while it counts up
    { const k = r && !this.stage.room ? s.score / (s.goal || 1) : 0, up = r && s.score < r.f.score && !this.holdScore, to = k < 0.6 ? (up && k > 0.3 ? 0.3 : 0) : Math.min(1, 0.34 + (k - 0.6) * 0.5 + (up ? 0.3 : 0)); this.blaze.to = to; this.blaze.draw(dt, T + 17); const lit = this.blaze.heat > 0.12; if (lit !== this.ablaze) { this.ablaze = lit; $('round').classList.toggle('lit', lit); if (lit) snd.whoom(0.8); } }
    if (this.fire.to > 0 && !this.lit) { this.lit = true; snd.whoom(); } else if (this.fire.to >= 1 && this.lit !== 2) { this.lit = 2; snd.whoom(1.5); } if (!this.fire.to) this.lit = false;
    if (r) { const d = r.f.score - s.score; let ch = false; if (d && !this.holdScore) { const m = Math.max(Math.abs(d) * 7, (s.goal || 60) * 0.35 + 14) * dt; s.score = Math.abs(d) <= m ? r.f.score : s.score + Math.sign(d) * m; ch = true; } if (!this.flying && s.tokens !== r.tokens) { const n = r.tokens - s.tokens; this.tT = (this.tT ?? 0) + dt; if (this.tT > 0.05) { this.tT = 0; s.tokens += Math.sign(n); this.bump(n > 0); if (n > 0) snd.coin(); } ch = true; } if (ch) this.paint(); }
    for (const [k, v, id] of [['sP', 'vP', 't-p'], ['sM', 'vM', 't-m']]) { this[v] += ((1 - this[k]) * 420 - this[v] * 17) * dt; this[k] += this[v] * dt; const heat = k === 'sM' ? Math.min(1, Math.log10(Math.max(1, s.M)) / 2) : 0, j = heat * 2.4; $(id).style.transform = `translate(${((Math.random() - 0.5) * j).toFixed(1)}px,${((Math.random() - 0.5) * j).toFixed(1)}px) scale(${this[k].toFixed(3)})`; }
    for (const p of this.pops) {
      p.t += dt; p.vy *= Math.exp(-dt * 3.4); p.up += p.vy * dt; const k = p.t / p.life, q = this.stage.project(p.x, p.y, p.z), s0 = p.t < 0.12 ? 0.4 + p.t / 0.12 * 0.85 : 1 + Math.max(0, 0.25 - (p.t - 0.12) * 2);
      p.e.style.transform = `translate(${(q.x + p.dx).toFixed(1)}px,${(q.y - p.up).toFixed(1)}px) translate(-50%,-50%) scale(${(s0 * p.s).toFixed(3)}) rotate(${p.r}deg)`; p.e.style.opacity = k > 0.7 ? String((1 - k) / 0.3) : '1'; if (k >= 1) { p.e.remove(); p.dead = true; }
    }
    this.pops = this.pops.filter((p) => !p.dead);
    // the ride through the ball return
    const c = this.cover; if (c !== this.coverTo) { const coming = this.coverTo > c; this.cover = coming ? Math.min(1, c + dt * 3.6) : Math.max(0, c - dt * 2.6); ride.draw(this.cover); }
  }
  shut() { this.coverTo = 1; }
  open() { this.coverTo = 0; }
  pop(x, y, z, html, cls = '', life = 1.1, s = 1) {
    const e = el('div', `pop ${cls}`, html); $('pops').append(e); const n = this.pops.filter((p) => p.t < 0.25 && Math.hypot(p.x - x, p.z - z) < 0.2).length;
    this.pops.push({ e, x, y, z, t: 0, life, vy: 88, up: n * 24 - 10, dx: (Math.random() - 0.5) * 16, r: (Math.random() - 0.5) * 9, s }); if (this.pops.length > 26) { this.pops[0].e.remove(); this.pops.shift(); }
  }

  // --- tokens ---------------------------------------------------------------------------------------------------
  bump(up = true) { const b = $('bank'); b.querySelector('b').animate([{ transform: `translateY(${up ? -9 : 5}px) scale(${up ? 1.35 : 0.85})` }, { transform: 'none' }], { duration: 190, easing: 'ease-out' }); b.querySelector('.coin').animate([{ transform: 'rotateY(0) scale(1.25)' }, { transform: 'rotateY(360deg) scale(1)' }], { duration: 320 }); }
  plus(t) { const m = $('tokens').getBoundingClientRect(), e = el('span', 'plus', t); e.style.left = `${m.right + 10}px`; e.style.top = `${m.top + 4}px`; $('fly').append(e); e.animate([{ transform: 'scale(.4)' }, { transform: 'translateY(-18px) scale(1.2)', offset: 0.25 }, { transform: 'translateY(-46px) scale(1)', opacity: 0 }], { duration: 950 }); setTimeout(() => e.remove(), 960); }
  // Coins fly one by one. from/to are screen points; the counter moves as each one lands.
  coins(n, from, { out = false } = {}) {
    if (!n) return; const k = Math.min(14, Math.abs(n)), each = Math.abs(n) / k, bank = mid($('bank').querySelector('.coin')); let left = k; this.flying += k; this.plus(`${out ? '-' : '+'}${Math.abs(n)}`);
    for (let i = 0; i < k; i++) {
      const s = from[i % (from.length || 1)] ?? from, a = out ? bank : s, b = out ? s : bank, c = el('i', 'coin'); c.style.opacity = 0; $('fly').append(c); const wx = (a.x + b.x) / 2 + (Math.random() - 0.5) * 150, wy = Math.min(a.y, b.y) - 40 - Math.random() * 110, T = 430 + Math.random() * 130, dl = i * (out ? 38 : 65), o = 15;
      c.animate([0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => { const u = 1 - t, x = u * u * a.x + 2 * u * t * wx + t * t * b.x - o, y = u * u * a.y + 2 * u * t * wy + t * t * b.y - o; return { transform: `translate(${x}px,${y}px) rotateY(${t * 900}deg) scale(${t === 0 ? 0.5 : 1.15 - 0.2 * t})`, opacity: 1 }; }), { duration: T, delay: dl, easing: 'cubic-bezier(.4,.1,.7,1)' });
      const count = () => { this.shown.tokens += (out ? -1 : 1) * each; this.paint(); this.bump(!out); snd.coin(out ? -i * 0.5 : i % 9); };
      if (out) setTimeout(count, dl); setTimeout(() => { c.remove(); this.flying--; left--; if (!out) count(); if (!left && !this.flying && this.run) { this.shown.tokens = this.run.tokens; this.paint(); } }, dl + T);
    }
  }

  // --- the running throw --------------------------------------------------------------------------------------
  tally(P = 0, M = 1) { this.burning = false; $('t-note').textContent = ''; $('strip').innerHTML = ''; this.set(P, M); }
  set(P, M) { const s = this.shown; if (P !== s.P) this.vP += 9; if (M !== s.M) this.vM += Math.min(24, 7 + 5 * Math.log2(Math.max(1, M / (s.M || 1)) + 1)); s.P = P; s.M = M; for (const [id, t] of [['t-p', num(P)], ['t-m', mul(M)]]) { $(id).textContent = t; $(id).style.setProperty('--n', t.length); } }
  note(t) { const n = $('t-note'); n.textContent = t; if (t) n.animate([{ transform: 'translateY(10px) scale(.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 180, easing: EASE }); }
  chip(ev, chain) { $('rackmap').querySelector(`[data-s="${ev.spot}"]`)?.classList.add('down'); const c = el('i', ev.kind !== 'plain' ? 'sp' : chain ? 'chain' : '', String(ev.order)); if (ev.kind !== 'plain') c.style.setProperty('--c', PIN[ev.kind].id === 'glass' ? '#4fa8a0' : PIN[ev.kind].color); $('strip').append(c); c.animate([{ transform: 'translateY(-14px) scale(1.5)' }, { transform: 'none' }], { duration: 220, easing: EASE }); }
  // The count. The Pinfall stands over the lane, then one multiplier after another flies into it and it grows. `from(step)` says where on the screen a step comes from.
  async count(steps, { total, start, target, name, level, at, wait: slow, from }) {
    this.counting = true; this.hurry = false; const wait = (s) => (this.hurry ? null : slow(s)), box = el('div', 'count', `<div class="num"><canvas></canvas><b></b></div><div class="cn"><span>${name}</span>${level > 1 ? `<i>Level ${level}</i>` : ''}</div>`), n = box.firstChild, b = n.querySelector('b'); box.style.left = `${at.x}px`; box.style.top = `${at.y}px`; $('fly').append(box);
    const show = this.tot = { v: start, to: start, el: b, box: n }; this.big = new Flame(n.firstChild); this.big.to = 0; this.fitTotal(); box.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.12)', opacity: 1, offset: 0.6 }, { transform: 'translate(-50%,-50%)' }], { duration: 230 }); snd.pop(); await wait(0.24);
    const all = [...steps.base.map((s) => ({ ...s, to: s.P, txt: `+${num(s.add)}`, c: 'p', P: s.P, M: 1 })), ...steps.power.map((s) => ({ ...s, to: steps.P * s.M, txt: s.x ? `x${s.x}` : `+${+s.add.toFixed(2)}`, c: s.x ? (s.x < 1 ? 'down' : 'x') : 'm', P: steps.P })), ...(steps.flat ? [{ to: total, txt: `+${num(steps.flat)}`, c: 'p', label: 'Bonus score', P: steps.P, M: steps.M }] : [])], np = steps.power.length || 1; let rise = 0;
    for (const [k, s] of all.entries()) {
      if (this.hurry) break; const a = from(s), e = el('div', `shot ${s.c}`, `${s.txt}${s.c === 'm' ? '<small>Power</small>' : ''}`), t = mid(n), dx = (a.x - t.x) * 0.25; $('fly').append(e); this.note(`${s.label} ${s.txt}`);
      const fly = 230, o = (x, y, z, r) => `translate(${x}px,${y}px) translate(-50%,-50%) scale(${z}) rotate(${r}deg)`; e.animate([{ transform: o(a.x, a.y, 0.4, -14) }, { transform: o(a.x, a.y - 16, 1.25, 5), offset: 0.36, easing: 'cubic-bezier(.5,0,1,.5)' }, { transform: o((a.x + t.x) / 2 + dx, Math.min(a.y, t.y) - 30, 1.1, 0), offset: 0.7 }, { transform: o(t.x, t.y, 0.8, 0) }], { duration: fly, fill: 'forwards' }); s.hit?.(); snd.whoosh(0.16);
      await wait(fly / 1000); e.remove(); show.to = s.to; const big = s.x ? Math.min(1, Math.log2(Math.max(1, s.x)) / 1.6) : Math.min(0.5, (s.M / (s.was || 1) - 1) * 0.2); this.set(s.P, s.M); this.big.to = heatOf(s.to, target); n.animate([{ transform: `scale(${1.16 + big * 0.34}) rotate(${(k % 2 ? 1 : -1) * (1 + big * 4)}deg)` }, { transform: 'none' }], { duration: 260, easing: EASE });
      if (s.c === 'down') snd.no(); else if (s.x) snd.mult(1 + rise++); else snd.tick(4 + rise++); this.burst(t, s.c, 5 + big * 12 | 0); this.stage.shake(0.08 + big * 0.3); this.stage.hit = Math.max(this.stage.hit, big * 0.6);
      await wait(s.c === 'p' ? 0.1 : Math.max(0.05, Math.min(0.24, 1.75 / np - 0.23)));
    }
    $('fly').querySelectorAll('.shot').forEach((e) => e.remove()); show.to = show.v = total; this.fitTotal(); this.set(steps.P, steps.M); const heat = heatOf(total, target), huge = heat > 0.55; this.big.to = heat; snd.total(Math.min(1, total / 5000)); this.stage.shake(huge ? 0.75 : 0.3); this.stage.hit = huge ? 1 : 0.4; n.animate([{ transform: 'scale(1.35) rotate(2deg)' }, { transform: 'none' }], { duration: 300, easing: EASE }); this.burst(mid(n), 'x', huge ? 26 : 12); await slow(this.hurry ? 0.3 : huge ? 0.75 : 0.5);
    const p = mid(n), q = mid($('m-score')); box.animate([{ transform: 'translate(-50%,-50%)' }, { transform: `translate(${q.x - p.x}px,${q.y - p.y}px) translate(-50%,-50%) scale(.35)`, opacity: 0.7 }], { duration: 240, easing: 'cubic-bezier(.6,0,1,.6)', fill: 'forwards' });
    await slow(0.24); box.remove(); this.big = this.tot = null; this.counting = this.hurry = this.burning = this.holdScore = false; snd.bank(); $('m-score').animate([{ transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 320, easing: EASE });
  }
  // A lesson learned: the throw's own counter comes up, takes the hit, and its numbers climb.
  async lesson(L, at, wait) {
    const f = (r, v) => (r.kind === 'p' ? num(v) : r.kind === 'plus' ? `+x${+v.toFixed(1)}` : `${+v.toFixed(1)}`), box = el('div', 'lesson', `<b class="ln">${L.name}</b><div class="cells">${L.rows.map((r) => `<div class="${r.kind === 'p' ? 'p' : 'x'}"><b>${f(r, r.was)}</b><small>${r.label}</small></div>`).join('<i>x</i>')}</div>${L.level ? `<span class="lvl">Level ${L.level}</span>` : ''}`), T = 'translate(-50%,-50%)', cells = [...box.querySelectorAll('.cells > div')]; box.style.left = `${at.x}px`; box.style.top = `${at.y}px`; $('fly').append(box); setTimeout(() => box.remove(), 6000);
    box.animate([{ transform: `${T} scale(.5)`, opacity: 0 }, { transform: `${T} scale(1.04)`, opacity: 1, offset: 0.7 }, { transform: T }], { duration: 240 }); snd.pop(); await wait(0.5);
    for (const [i, r] of L.rows.entries()) { const c = cells[i], b = c.firstChild; snd.bank(); this.burst(mid(c), r.kind === 'p' ? 'p' : 'x', 14); c.animate([{ transform: 'scale(1.32) rotate(-3deg)' }, { transform: 'none' }], { duration: 340, easing: EASE }); for (let k = 1; k <= 8; k++) { b.textContent = f(r, r.was + (r.now - r.was) * k / 8); snd.tick(3 + k); await wait(0.035); } b.textContent = f(r, r.now); await wait(0.1); }
    if (L.level) { const v = box.querySelector('.lvl'); v.textContent = `Level ${L.level + 1}`; v.animate([{ transform: 'scale(1.5)' }, { transform: 'none' }], { duration: 300, easing: EASE }); } snd.rise(8); await wait(0.7);
    box.animate([{ transform: T, opacity: 1 }, { transform: `${T} translateY(-24px)`, opacity: 0 }], { duration: 220, fill: 'forwards' }); await wait(0.23); box.remove();
  }
  fitTotal() { const s = this.tot; if (!s) return; const t = num(s.v); s.el.textContent = t; s.box.style.setProperty('--n', t.length); }
  burst(at, c, n) { for (let i = 0; i < n; i++) { const e = el('i', `spk ${c}`), a = Math.random() * 6.283, d = 60 + Math.random() * 110; $('fly').append(e); e.animate([{ transform: `translate(${at.x}px,${at.y}px) rotate(${a}rad) scale(1)` }, { transform: `translate(${at.x + Math.cos(a) * d}px,${at.y + Math.sin(a) * d * 0.6}px) rotate(${a}rad) scale(.2)`, opacity: 0 }], { duration: 300 + Math.random() * 200, easing: 'cubic-bezier(.1,.7,.4,1)', fill: 'forwards' }).onfinish = () => e.remove(); } }
  // Bowling stripes tear across and the word lands on top.
  call(word, colors = ['#ff2f55', '#ffc629', '#16d3a0', '#29b6ff'], hold = 0.9) {
    const c = $('call'); c.innerHTML = ''; const h = Math.min(46, innerHeight * 0.055), top = innerHeight * 0.44 - h * 2;
    colors.forEach((col, i) => { const s = el('div', 'st'); s.style.cssText = `top:${top + i * h}px;height:${h + 1}px;background:${col}`; c.append(s); const L = i % 2 ? 130 : -130, T = 300 + hold * 1000 + 260; s.animate([{ transform: `translateX(${L}%) rotate(-5deg)` }, { transform: 'translateX(0) rotate(-5deg)', offset: 260 / T, easing: 'linear' }, { transform: 'translateX(0) rotate(-5deg)', offset: 1 - 240 / T, easing: 'cubic-bezier(.7,0,1,.5)' }, { transform: `translateX(${-L}%) rotate(-5deg)` }], { duration: T, delay: i * 35, fill: 'both', easing: 'cubic-bezier(.1,.8,.3,1)' }); });
    const w = el('div', 'w', word); w.style.marginTop = '-12vh'; c.append(w); const T = 420 + hold * 1000 + 200;
    w.animate([{ transform: 'rotate(-5deg) scale(3)', opacity: 0 }, { transform: 'rotate(-5deg) scale(.9)', opacity: 1, offset: 200 / T }, { transform: 'rotate(-5deg) scale(1.05)', offset: 290 / T }, { transform: 'rotate(-5deg) scale(1)', offset: 380 / T }, { transform: 'rotate(-5deg) scale(1.03)', opacity: 1, offset: 1 - 160 / T }, { transform: 'rotate(-5deg) scale(1.5)', opacity: 0 }], { duration: T, delay: 90, fill: 'both' }); setTimeout(() => { if (w.isConnected) c.innerHTML = ''; }, T + 100);
  }
  toast(t, sec = 2.4) { const p = el('p'); p.textContent = t; $('toast').append(p); while ($('toast').children.length > 3) $('toast').firstChild.remove(); p.animate([{ transform: 'translateY(18px) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 200, easing: EASE }); setTimeout(() => p.remove(), sec * 1000); }
  hint(t) { $('hint').hidden = !t; if (t && $('hint').textContent !== t) { $('hint').textContent = t; $('hint').animate([{ opacity: 0, transform: 'translateX(-50%) translateY(10px) scale(.9)' }, { opacity: 1, transform: 'translateX(-50%)' }], { duration: 220, easing: EASE }); } }

  // --- ball tray and rack ---------------------------------------------------------------------------------------
  balls(hand, { on = -1, pick = false, click, shop = false } = {}) {
    const k = JSON.stringify([hand.map((h) => [h.id, h.stars, h.used, h.resting, h.out]), on, pick, shop]); if (k === this.ballKey) return; this.ballKey = k; const box = $('balls'); box.innerHTML = '';
    hand.forEach((h, i) => {
      const d = BALL[h.id], off = !shop && (h.used || h.resting || h.out), b = el('button', `bl ${i === on ? 'on' : ''} ${off ? 'off' : ''} ${pick ? 'pick' : ''}`, `<img src="${art('cut-ball', h.id)}" alt="" draggable="false">${h.stars ? `<span class="stars">${'★'.repeat(h.stars)}</span>` : ''}<span class="tip"><b>${d.name}</b>${d.text}${h.stars ? ` Polished: +${h.stars * 15} Pinfall, +${h.stars * 2} Power.` : ''}${h.resting ? '<strong>Resting this frame</strong>' : ''}${pick ? '<strong>Click to replace it</strong>' : ''}</span>`);
      b.setAttribute('aria-label', `${d.name}. ${d.text}${off ? ' Not available.' : ''}`); b.dataset.i = i; b.addEventListener('click', () => click?.(i)); b.addEventListener('pointerenter', () => snd.hover()); box.append(b);
    });
  }
  map(run, all = false) { const five = !!run.rack[13], up = new Map((run.f.pins ?? []).filter((p) => !p.twin).map((p) => [p.spot, p])); $('rackmap').innerHTML = `<div class="deck">${Object.keys(run.rack).map(Number).sort((a, b) => spotPos(b).row - spotPos(a).row).map((s) => { const [x, y] = deckAt(s, five, this.env), p = all ? { type: run.rack[s] } : up.get(s); return `<img data-s="${s}" src="${art('cut-pin', p?.type ?? run.rack[s])}" class="${p ? '' : 'down'}" style="left:${x * 100}%;top:${y * 100 + 12}%" alt="">`; }).join('')}</div>`; this.marks(run); }

  // What every pin has grown to, on a tag under it. `grown` pops the ones that just went up.
  marks(run, grown = {}) {
    const deck = $('rackmap').firstChild, five = !!run.rack[13]; if (!deck) return; let i = 0;
    for (const s of Object.keys(run.rack)) { const v = run.bonus(+s); let e = deck.querySelector(`.w[data-w="${s}"]`); if (!v) { e?.remove(); continue; } if (!e) { e = el('b', 'w'); e.dataset.w = s; const [x, y] = deckAt(+s, five, this.env); e.style.left = `${x * 100}%`; e.style.top = `${y * 100 + 9}%`; deck.append(e); } e.textContent = `+${v}`;
      if (grown[s]) { const d = i++ * 55; e.animate([{ transform: 'translate(-50%,0) scale(.3)' }, { transform: 'translate(-50%,-6px) scale(1.7)', offset: 0.4 }, { transform: 'translate(-50%,0) scale(1)' }], { duration: 420, delay: d, fill: 'backwards' }); deck.querySelector(`img[data-s="${s}"]`)?.animate([{ filter: 'brightness(2.2)' }, { filter: 'none' }], { duration: 420, delay: d }); setTimeout(() => snd.note?.('money', (i + +s) % 7), d); } }
    return i * 0.055;
  }
  // The Power that stays with you, and how it just changed.
  keep(n, d = 0) {
    $('t-k').textContent = n; $('kept').classList.toggle('cold', !n); if (!d) return; const b = $('kept').querySelector('b');
    b.animate(d > 0 ? [{ transform: 'scale(1)' }, { transform: 'scale(1.7) rotate(-6deg)', offset: 0.35 }, { transform: 'none' }] : [{ transform: 'none' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' }, { transform: 'none', opacity: 0.5 }, { opacity: 1 }], { duration: 440 }); if (d > 0) snd.whoom(1.2); else snd.fizzle();
    const r = $('kept').getBoundingClientRect(), e = el('span', 'plus', `${d > 0 ? '+' : ''}${d}`); e.style.left = `${r.right - 74}px`; e.style.top = `${r.top - 4}px`; $('fly').append(e); e.animate([{ transform: 'scale(.4)' }, { transform: 'translateY(-14px) scale(1.25)', offset: 0.25 }, { transform: 'translateY(-40px) scale(1)', opacity: 0 }], { duration: 1100 }); setTimeout(() => e.remove(), 1110);
  }

  // --- panels -------------------------------------------------------------------------------------------------
  panel(node, cls = 'dim', move = true) { const p = $('panel'); p.innerHTML = ''; p.hidden = false; p.className = cls; p.append(node); if (move) node.animate([{ transform: 'translateY(60px) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.2,1.35,.4,1)' }); return node; }
  close() { $('panel').hidden = true; $('panel').innerHTML = ''; }
}
