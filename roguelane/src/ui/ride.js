// Between rooms: a still picture of the ball return, your ball rolling along its rails, and the name of where you are going. It fades in and out; nothing rushes at you.
// The ball moves with plain transform animations, so it stays smooth while the next room is being built.
import { $, el } from './hud.js';
let ready = false;
export const ride = {
  ready() { if (ready) return; ready = true; $('ride').innerHTML = '<div class="set"><img class="bk" src="assets/art/ride-rail.webp" alt=""><div class="rb"><i></i><img alt=""><u></u></div></div><b></b>'; },
  start({ text, ball = 'house' }) {
    this.ready(); const n = $('ride'), rb = n.querySelector('.rb'), im = rb.querySelector('img'); n.lastChild.textContent = text; im.onerror = () => { im.onerror = null; im.src = 'assets/art/roll-ball-house.webp'; }; im.src = `assets/art/roll-ball-${ball}.webp`; n.hidden = false; n.style.opacity = 0; for (const a of this.on ?? []) a.cancel();
    const d = rb.offsetWidth, W = innerWidth, way = W + d * 2, T = 2900, x = (v) => ({ transform: `translateX(${v}px)` });
    this.on = [rb.animate([x(-d), x(W + d)], { duration: T, iterations: Infinity, delay: -T * 0.12 }), im.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], { duration: T * (Math.PI * d) / way, iterations: Infinity })];
  },
  // c: 0 = gone, 1 = covering the room
  draw(c) { const n = $('ride'); n.hidden = c <= 0; n.style.opacity = c * c * (3 - 2 * c); if (c <= 0) { for (const a of this.on ?? []) a.cancel(); this.on = []; } },
};
