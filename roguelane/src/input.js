// Throwing: move to place the ball, turn it (right button, the slider, or A and D) for hook, press and pull back for power and direction, let go to throw.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const MAX_ANGLE = 0.085, SLING = 1.25;   // SLING: how much further the Slingshot Ball can be pulled

export class Thrower {
  constructor(canvas, stage, on) {
    Object.assign(this, { canvas, stage, on, x: 0, angle: 0, power: 0, hook: 0, held: false, live: false, keys: new Set(), t0: 0 });
    canvas.addEventListener('pointermove', (e) => this.move(e));
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button === 2 && this.live && !this.held) { this.turning = { id: e.pointerId, x: e.clientX, y: e.clientY }; this.hk = this.hook; canvas.setPointerCapture?.(e.pointerId); canvas.classList.add('held'); return; }
      if (e.button) return; this.on.tap?.(e); if (!this.live) return; e.preventDefault(); canvas.setPointerCapture?.(e.pointerId);
      this.place(e.clientX); this.held = true; this.t0 = performance.now(); this.px = e.clientX; this.py = e.clientY; this.angle = this.power = 0; canvas.classList.add('held'); this.on.start?.();
      this.range = clamp(innerHeight - e.clientY - 16, 90, Math.min(230, innerHeight * 0.3)); this.id = e.pointerId;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    const up = (e) => { if (this.turning?.id === e.pointerId) { this.turning = null; canvas.classList.remove('held'); return; } if (!this.held || e.pointerId !== this.id) return; this.release(e.type === 'pointerup'); };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', (e) => { if (this.live) { e.preventDefault(); this.setHook(this.hook + (e.deltaY > 0 ? 0.05 : -0.05)); } }, { passive: false });
    addEventListener('keydown', (e) => {
      if (e.target.matches?.('input,select') || !this.live) return; const k = e.key.toLowerCase();
      if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'a', 'd', ' '].includes(k)) { if (k === ' ' && (e.repeat || e.target.matches?.('button,.card'))) return; if (!this.keys.has(k) && (k === 'a' || k === 'd')) this.setHook(this.hook + (k === 'd' ? 0.05 : -0.05)); this.keys.add(k); e.preventDefault(); if (k === ' ' && !this.held) { this.held = true; this.kb = true; this.t0 = performance.now(); this.power = 0; this.on.start?.(); } }
    });
    addEventListener('keyup', (e) => { const k = e.key.toLowerCase(); this.keys.delete(k); if (k === ' ' && this.kb && this.held) this.release(true); });
    addEventListener('blur', () => { this.keys.clear(); if (this.held) this.release(false); });
  }
  arm(wide = 0) { this.wide = wide; this.x = clamp(this.x, -0.42 - wide, 0.42 + wide); this.live = true; this.held = this.kb = false; this.power = this.angle = 0; }
  disarm() { this.live = false; this.held = this.kb = false; this.canvas.classList.remove('held'); }
  setHook(v) { if (!this.canHook) return; const was = this.hook; this.hook = clamp(Math.round(v * 20) / 20, -1, 1); this.on.hook?.(this.hook); if (this.hook !== was) this.on.turn?.((this.hook - was) * 1.9, 0); }
  // Screen x to lane x at the foul line.
  place(px) { const Z = this.stage.extra ?? 0, m = 0.42 + (this.wide ?? 0), a = this.stage.project(-0.3, 0.1, Z), b = this.stage.project(0.3, 0.1, Z); this.x = clamp(-0.3 + (px - a.x) / (b.x - a.x) * 0.6, -m, m); }
  move(e) {
    if (this.on.drag?.(e)) return; if (!this.live) return;
    if (this.turning) { const q = this.turning, dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY; this.on.turn?.(0, dy * 0.012); this.hk = clamp(this.hk + dx / 240, -1, 1); this.setHook(this.hk); return; }
    if (!this.held) { if (e.pointerType === 'mouse') this.place(e.clientX); return; }
    if (this.kb || e.pointerId !== this.id) return;
    this.power = this.full && e.clientY - this.py > 14 ? 1 : clamp((e.clientY - this.py) / this.range, 0, 1);
    this.angle = clamp(-(e.clientX - this.px) / (this.range * 1.5) * MAX_ANGLE, -MAX_ANGLE, MAX_ANGLE);
  }
  update(dt) {
    if (!this.live) return; const k = this.keys, h = (k.has('arrowright') ? 1 : 0) - (k.has('arrowleft') ? 1 : 0);
    if (h) { if (this.held) this.angle = clamp(this.angle + h * dt * 0.05, -MAX_ANGLE, MAX_ANGLE); else this.x = clamp(this.x + h * dt * 0.4, -0.42 - (this.wide ?? 0), 0.42 + (this.wide ?? 0)); }
    const s = (k.has('d') ? 1 : 0) - (k.has('a') ? 1 : 0); if (s) { this.hk = (this.hk ?? this.hook) + s * dt * 0.9; this.setHook(this.hk); } else this.hk = undefined;
    if (this.kb && this.held) this.power = this.full ? 1 : 0.5 - 0.5 * Math.cos(Math.min(Math.PI * 9, (performance.now() - this.t0) / 1000 * 2.1));
  }
  release(ok) {
    this.held = false; const kb = this.kb; this.kb = false; this.canvas.classList.remove('held');
    if (!ok || this.power < 0.1) { this.power = this.angle = 0; this.on.cancel?.(); return; }
    this.on.throw({ x: this.x, angle: this.angle, power: this.power * (this.sling ? SLING : 1), spin: this.hook, quick: performance.now() - this.t0 < 1000, kb });
  }
}
