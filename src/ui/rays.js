// The light that pours out of a pack: turning beams, sparks and torn foil on one canvas.
const R = Math.random;
export class Rays {
  constructor(canvas) { this.c = canvas; this.g = canvas.getContext('2d'); this.bits = []; this.t = 0; this.k = 0; this.to = 0; this.flash = 0; this.color = '#fff'; this.x = this.y = 0; this.size = 1; }
  set(x, y, color, to, size = 1) { this.x = x; this.y = y; if (color) this.color = color; this.to = to; this.size = size; }
  burst(n, colors, power = 1) { this.flash = Math.max(this.flash, 0.9 * power); for (let i = 0; i < n; i++) { const a = R() * 6.283, v = (180 + R() * 760) * power; this.bits.push({ x: this.x, y: this.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 160, r: 3 + R() * 7, a: R() * 6, va: (R() - 0.5) * 16, c: colors[i % colors.length], t: 0, life: 0.9 + R() * 0.9, sq: R() < 0.6 }); } }
  update(dt) {
    const { c, g } = this, d = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight; if (!w) return; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    this.t += dt; this.k += (this.to - this.k) * Math.min(1, dt * 7); this.flash *= Math.exp(-dt * 3.6); const b = c.getBoundingClientRect(), x = this.x - b.left, y = this.y - b.top; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); g.globalCompositeOperation = 'lighter'; const k = this.k + this.flash, L = Math.hypot(w, h);
    if (k > 0.01) {
      g.save(); g.translate(x, y); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283 + this.t * (i % 2 ? 0.34 : -0.22), wd = 0.055 + 0.045 * Math.sin(this.t * 1.7 + i * 2.1), len = L * (0.35 + 0.4 * k) * this.size, q = g.createRadialGradient(0, 0, 10, 0, 0, len); q.addColorStop(0, i % 3 ? this.color : '#ffffff'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = Math.min(0.62, k * 0.4); g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, len, a - wd, a + wd); g.closePath(); g.fill(); }
      const q = g.createRadialGradient(0, 0, 0, 0, 0, 330 * this.size * (0.6 + k * 0.5)); q.addColorStop(0, '#fff'); q.addColorStop(0.25, this.color); q.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = Math.min(0.85, k * 0.6); g.fillStyle = q; g.fillRect(-L, -L, L * 2, L * 2); g.restore();
    }
    if (this.flash > 0.03) { g.globalAlpha = Math.min(1, this.flash * 0.8); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); }
    g.globalCompositeOperation = 'source-over'; for (const p of this.bits) { p.t += dt; p.vy += 900 * dt; p.vx *= Math.exp(-dt * 1.3); p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; g.globalAlpha = Math.max(0, 1 - p.t / p.life); g.fillStyle = p.c; g.save(); g.translate(p.x - b.left, p.y - b.top); g.rotate(p.a); if (p.sq) g.fillRect(-p.r, -p.r * 0.55, p.r * 2, p.r * 1.1 * Math.abs(Math.cos(p.a * 1.7))); else { g.beginPath(); g.arc(0, 0, p.r * 0.5, 0, 7); g.fill(); } g.restore(); } this.bits = this.bits.filter((p) => p.t < p.life); g.globalAlpha = 1;
  }
}
