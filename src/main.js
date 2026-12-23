// The game loop and the flow of a run. Rules live in run.js and score.js, physics in physics.js, pictures in render/ and ui/.
import R from '../vendor/rapier/rapier.mjs';
import * as THREE from 'three';
import { Stage } from './render/stage.js';
import { ShopRoom } from './render/shop.js';
import { BoardRoom } from './render/board.js';
import { Hud, el, num, key, mid, $, heatOf } from './ui/hud.js';
import { Deck, CW, CH, defOf, GLOW, SORT, sizeOf, lessonHtml } from './ui/cards.js';
import * as S from './ui/screens.js';
import { icon } from './ui/icons.js';
import { Rays } from './ui/rays.js';
import { signFor } from './ui/sign.js';
import { Thrower, SLING } from './input.js';
import { initAudio, setVolume, setMood, setRoom, roomTick, snd } from './audio.js';
import { Act } from './render/act.js';
import { Run, STARTERS, TIER_AT, ROUNDS } from './run.js';
import { CALLS, callValue } from './score.js';
import { countSteps } from './ui/count.js';
import { ride } from './ui/ride.js';
import { makeSim, launch, ballRadius, solveAim } from './throwing.js';
import { DT, SWEEP_TIME } from './physics.js';
import { predictPath, spotPos, LANE, defaultEnv } from './lane.js';
import { hashSeed } from './rng.js';
import { BALL } from './data/balls.js';
import { PIN, PINS } from './data/pins.js';
import { CARD } from './data/cards.js';
import { BOSS } from './data/bosses.js';
import { ARENA } from './data/arenas.js';
import { PACK } from './data/packs.js';

const KEY = 'roguelane.v1', clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const profile = { played: 0, wins: 0, runs: 0, bestFrames: 0, bestThrow: 0, starter: 'rental', level: 0, maxLevel: 0, sound: 0.9, music: 0.5, shake: 1, unlockAll: false, seen: {}, save: null };
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(profile)); } catch { /* private window: play without saving */ } };
const mark = (type, id) => { if (!profile.seen[type + id]) { profile.seen[type + id] = 1; store(); } };

let stage, hud, deck, aim, rays, room, run = null, sim = null, ts = null, phase = 'boot';
let slot = 0, acc = 0, seen = 0, ff = false, place = null, moved = false, readyT = 0, pk = null, attractId = 0, skipIntro = false, busy = false;
const geo = { W: 0, H: 0, side: 0, top: 0, cx: 0, wide: true }, waits = [], queue = []; let qT = 0;

// --- time ------------------------------------------------------------------------------------------------------------
// Waits belong to the loop: they pause with the game, speed up while you hold, and vanish when a run is abandoned.
const wait = (s) => new Promise((res) => waits.push({ t: s, res }));
const until = (cond) => new Promise((res) => waits.push({ cond, res }));
function runWaits(dt) { for (const w of waits.slice()) { if (w.t !== undefined) w.t -= dt; if (w.t !== undefined ? w.t <= 0 : w.cond()) { const i = waits.indexOf(w); if (i >= 0) { waits.splice(i, 1); w.res(); } } } }
const reset = () => { waits.length = queue.length = 0; qT = 0; attractId++; stage.act?.end(); stage.tense = nerve.k = 0; };
const nerve = { k: 0, t: 0, beat: 0, pin: null, used: 0 };
// The ball's own celebration, played on the pin deck. It hands the pins and ball back to the physics when it is over.
async function perform(call, id, quiet) { const a = new Act(stage, { def: BALL[id] ?? BALL.house, call, sim, snd }); if (quiet) a.word.g.visible = false; else stage.mode = 'show'; stage.show = 1; await until(() => a.done || a.over); if (!quiet) stage.mode = 'pit'; return a; }
// Your ball rolls along the ball return while the next room is built.
async function curtain(text, build, hold = 0.75) { busy = true; ride.start({ text, ball: run?.bag[slot]?.id ?? run?.bag[0]?.id }); snd.rumble(1.5); hud.shut(); await until(() => hud.cover >= 1); build(); layout(); stage.prepare(); await wait(hold); await until(() => stage.ready); hud.open(); busy = false; await until(() => hud.cover < 0.35); }

const save = (at) => { profile.save = run ? { at, run: run.toJSON() } : null; store(); };
const clearCards = () => { for (const id of [...deck.views.keys()]) deck.remove(id); };

// --- title -----------------------------------------------------------------------------------------------------------
function title(intro = false) {
  reset(); phase = 'title'; run = null; hud.sync(null); aim.disarm(); clearCards(); closePlace(); place = null; pk = null; stage.room = null; stage.aim.visible = false; setMood('title'); setVolume('sound', profile.sound * 0.35);
  for (const id of ['side', 'tray', 'extra', 'store', 'veil', 'packui', 'meter']) $(id).hidden = true; hud.hint(''); stage.dim = intro ? 0 : 1; stage.setArena('regular'); stage.paintSign(signFor(null, false, { id: 'title', name: '' })); stage.mode = 'intro'; stage.cut(); demoRack(true); stage.clearBalls(); attract(attractId, intro); home(intro);
}
function home(intro) {
  const n = S.title({ play: () => { initAudio(); snd.buy(); panelNew(); }, collection: () => { initAudio(); hud.panel(S.collection(profile, () => home())); }, settings: () => { initAudio(); settings(() => home()); } }); hud.panel(n, '', false);
  const bits = [...n.querySelectorAll('.ch')], ball = n.querySelector('.o'), bar = n.querySelector('.menubar'); if (intro) { for (const b of [...bits, ball, bar]) b.style.visibility = 'hidden'; n.reveal = () => slamLogo(bits, ball, bar); } else bar.animate([{ transform: 'translateY(140%)' }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,1.3,.4,1)' });
}
function panelNew(fail) { hud.panel(S.newRun(profile, { fail, start: (starter, level) => newRun({ starter, level }), resume: () => resume(profile.save), daily: () => newRun({ starter: 'rental', seed: `daily-${new Date().toISOString().slice(0, 10)}`, daily: true }), back: () => (phase === 'title' ? home() : title()) })); }
// Letters drop in one after another, then a burning ball rolls in and becomes the o.
function slamLogo(bits, ball, bar) {
  const sp = 'cubic-bezier(.15,1.5,.4,1)'; bits.forEach((b, i) => { b.style.visibility = ''; b.animate([{ transform: 'translateY(-70vh) rotate(-40deg) scale(1.7)', opacity: 0 }, { transform: 'translateY(6%) rotate(5deg) scale(1.12,.84)', opacity: 1, offset: 0.55 }, { transform: 'none' }], { duration: 430, delay: i * 55, fill: 'backwards', easing: 'cubic-bezier(.4,.1,.5,1)' }); setTimeout(() => { snd.clack(4, 0); }, i * 55 + 235); });
  ball.style.visibility = ''; ball.animate([{ transform: 'translateX(-90vw)' }, { transform: 'translateX(9%)', offset: 0.82 }, { transform: 'none' }], { duration: 760, delay: 480, fill: 'backwards', easing: 'cubic-bezier(.3,.2,.5,1)' }); ball.firstChild.animate([{ transform: 'rotate(-1300deg)' }, { transform: 'none' }], { duration: 760, delay: 480, fill: 'backwards', easing: 'cubic-bezier(.3,.2,.5,1)' }); setTimeout(() => { snd.impact(6); stage.shake(0.5); }, 1110);
  bar.style.visibility = ''; bar.animate([{ transform: 'translateY(170%)' }, { transform: 'none' }], { duration: 460, delay: 200, fill: 'backwards', easing: sp });
}
function demoRack(drop) { const d = new Run({ seed: Math.random().toString(36), played: 99 }), t = PINS.slice(1).map((p) => p.id); for (const s of [1, 2, 3, 4, 5, 6, 8, 9]) if (Math.random() < 0.5) d.rack[s] = t[Math.floor(Math.random() * t.length)]; d.newRack(); swapSim(makeSim(R, d, 0, { seed: Math.random() * 1e6 | 0 }), { drop }); }
// Behind the title the alley bowls by itself, a different ball each time.
async function attract(id, intro) {
  const show = ['magma', 'lightning', 'bouncy', 'planet', 'meteor', 'frost', 'big', 'splitter', 'mirror', 'vortex']; let n = 0; setTimeout(() => { if (id === attractId) stage.warm(show.map((k) => BALL[k])); }, intro ? 1600 : 0);
  if (intro) { await wait(0.02); $('title')?.reveal?.(); for (const v of [0.25, 0, 0.5, 0.1, 0.75, 0.3, 1]) { stage.dim = v; if (v) snd.click(); await wait(v ? 0.1 : 0.06); } stage.show = 1; } else await wait(0.9);
  for (;;) {
    if (id !== attractId) return; const b = show[n++ % show.length], env = defaultEnv(), p = { x: (Math.random() - 0.5) * 0.3, power: 0.95, spin: 0 }; p.angle = solveAim(predictPath, p, env, (Math.random() < 0.5 ? 1 : -1) * 0.08, ballRadius(b, env)); launch(sim, { ball: { id: b, stars: 0 } }, p); snd.release();
    await until(() => sim.impactT !== null || sim.done || skipIntro); if (intro && n === 1) { stage.fx.confetti(0, 1.5, -LANE.length + 0.8, 120); stage.show = 1; stage.shake(0.8); }
    await until(() => sim.done); if (!sim.live().length) { await wait(0.25); await perform('strike', b, true); } await wait(1.1); stage.returnBalls(); stage.startSweep(); await wait(SWEEP_TIME - 0.3); demoRack(true); await wait(1.2);
  }
}

// --- menus -----------------------------------------------------------------------------------------------------------
function settings(back) {
  const n = S.sheet('Settings', '<div class="set"><label>Sound <input type="range" min="0" max="1" step=".05" id="s1"></label><label>Music <input type="range" min="0" max="1" step=".05" id="s2"></label><label>Screen shake <input type="range" min="0" max="1.5" step=".1" id="s3"></label><label>Unlock everything <input type="checkbox" id="s4"></label></div>', [['How to play', 'sky', () => hud.panel(S.howTo(() => settings(back)))], ['Your scores', 'mint', () => scores(() => settings(back))], ['Done', 'go', back]]);
  const q = (s) => n.querySelector(s); q('#s1').value = profile.sound; q('#s2').value = profile.music; q('#s3').value = profile.shake; q('#s4').checked = profile.unlockAll;
  q('#s1').oninput = (e) => { profile.sound = +e.target.value; setVolume('sound', profile.sound); snd.tick(3); store(); }; q('#s2').oninput = (e) => { profile.music = +e.target.value; setVolume('music', profile.music); store(); };
  q('#s3').oninput = (e) => { profile.shake = stage.shakeK = +e.target.value; stage.shake(0.5); store(); }; q('#s4').onchange = (e) => { profile.unlockAll = e.target.checked; store(); }; hud.panel(n);
}
function menu() {
  const boards = ['board', 'alley']; if (['title', 'boot', 'paused'].includes(phase) || busy || (!boards.includes(phase) && !$('panel').hidden)) return; const was = phase, live = aim.live; phase = 'paused'; aim.disarm();
  const back = () => { hud.close(); phase = was; if (was === 'board') showBoard(); if (was === 'alley') showAlleys(); if (live) aim.arm(sim.env.wide); };
  const show = () => hud.panel(S.sheet('Paused', '', [['Keep rolling', 'go', back], ['Settings', 'sky', () => settings(show)], ['Leave to title', 'sun', () => title()]])); show();
}

// --- run flow --------------------------------------------------------------------------------------------------------
function newRun({ starter = profile.starter, level = 0, seed, daily = false } = {}) {
  reset(); profile.runs++; run = new Run({ seed: seed || Math.random().toString(36).slice(2, 8).toUpperCase(), starter, daily, level, played: profile.played, unlockAll: profile.unlockAll, lastFinal: daily ? null : profile.lastFinal }); slot = 0; run.bag.forEach((b) => mark('ball', b.id)); Object.values(run.rack).forEach((t) => mark('pin', t)); if (!daily) profile.lastFinal = run.final; return curtain('Lacing up', openAlleys);
}
function resume(s) { reset(); run = Run.from(JSON.parse(JSON.stringify(s.run))); slot = 0; return curtain('Welcome back', () => { if (s.at === 'shop') buildShop(); else if (run.choosing) openAlleys(); else if (s.at === 'board') openBoard(); else startFrame(true); }); }

// Before every round: three doors, one alley each.
function openAlleys() {
  hud.close(); clearCards(); hud.sync(run); setVolume('sound', profile.sound); phase = 'alley'; stage.room = null; stage.dim = 1; $('store').hidden = $('veil').hidden = $('packui').hidden = $('tray').hidden = $('extra').hidden = true; hud.hint(''); for (const o of run.offer) stage.setArena(o.arena); stage.also = run.offer.slice(1).map((o) => o.arena); picked = 0; stage.setArena(run.offer[0].arena); stage.paintSign(signFor(null, null, ARENA[run.offer[0].arena])); stage.fx.clear(); stage.clearBalls(); stage.aim.visible = false; swapSim(freshSim(false, true)); stage.mode = 'board'; stage.cut(); setMood('shop'); hud.frame(run, 'doors'); save('alley'); showAlleys();
}
// Keep a picture of the room as it is and fade it out over whatever comes next.
function dissolve() { const gl = stage.renderer.domElement, c = document.createElement('canvas'); c.width = gl.width; c.height = gl.height; stage.render(0, 0); c.getContext('2d').drawImage(gl, 0, 0); c.className = 'oldview'; gl.after(c); c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: 'ease-out', fill: 'forwards' }); setTimeout(() => c.remove(), 440); }
// Point at a door and the room behind it changes to that alley. The old view fades out over the new one, so nothing jumps.
let picked = 0;
function lookAt(i, d) {
  if (phase !== 'alley' || busy || picked === i) return; picked = i; for (const o of d.parentNode.children) o.classList.toggle('sel', o === d); snd.card(); snd.whoosh(0.3);
  dissolve();
  const a = ARENA[run.offer[i].arena]; stage.setArena(a.id); stage.paintSign(signFor(null, null, a)); setRoom(a.id); stage.fx.clear();
}
function showAlleys() { hud.panel(S.alleys(run, picked, lookAt, () => pickAlley(picked, $('panel').querySelectorAll('.door')[picked])), 'board', false); for (let i = 0; i < 3; i++) { setTimeout(() => snd.card(), 260 + i * 110); setTimeout(() => snd.whoosh(0.25), 640 + i * 130); } }
// The other doors step back, yours gives a nod, and you are on your way.
async function pickAlley(i, d) {
  if (phase !== 'alley' || busy) return; busy = true; snd.buy(); for (const o of d.parentNode.children) if (o !== d) o.animate([{ opacity: 1 }, { opacity: 0.25 }], { duration: 200, easing: 'ease-out', fill: 'forwards' }); d.classList.add('picked'); await wait(0.32); curtain(d.querySelector('.mq b').textContent, () => { run.choose(i); openBoard(); });
}
let lanes = null;
function openBoard(fresh = false, keep = false) {
  hud.close(); if (!keep) clearCards(); hud.sync(run); setVolume('sound', profile.sound); phase = 'board'; stage.room = null; stage.dim = 1; $('store').hidden = $('veil').hidden = $('packui').hidden = $('tray').hidden = $('extra').hidden = true; hud.hint(''); stage.setArena(run.arena.id); stage.fx.clear(); stage.clearBalls(); stage.aim.visible = false; const f = run.f; stage.paintSign(signFor(f.boss ? BOSS[f.boss] : null, f.size, run.arena)); setRoom(run.arena.id); stage.warm(run.bag.map((b) => BALL[b.id])); swapSim(freshSim(false, true)); stage.mode = 'board'; stage.cut(); setMood(f.boss ? 'boss' : 'play'); hud.frame(run); hud.tally(0, 1); save('board');
  const won = fresh && run.frame > 0 && !run.passed.includes(run.frame - 1); lanes ??= new BoardRoom(stage); lanes.set(S.lanes(run), run.frame, run.bag[0].id, won, keep); stage.room = lanes; showBoard(); if (won) smash();
}
// The boss you just beat still stands there: your ball comes down its lane and knocks it to pieces, then the lamp moves on.
async function smash() {
  const i = run.frame - 1, mine = () => phase === 'board' && !busy && run.frame === i + 1; await until(() => hud.cover <= 0.15); await wait(0.3); if (!mine()) return; snd.whoosh(0.4); await lanes.send(i, true); if (!mine()) return; snd.impact?.(3); snd.boom(1.1); snd.crack(); await wait(0.95); if (!mine()) return; pointAt(run.frame); lanes.seat(run.bag[0].id, true);
}
// Point at a lane and the lamp slides over to it.
function pointAt(i) {
  if (phase !== 'board' || busy) return; const n = $('panel').querySelector('.lanes'); if (!n) return; if (lanes.pick !== i) { snd.card(); lanes.point(i); } n.querySelectorAll('.foot').forEach((f, k) => f.classList.toggle('sel', k === i));
}
async function bowl() {
  if (phase !== 'board' || busy) return; busy = true; snd.buy(); hud.close(); lanes.seat(run.bag[0].id); snd.whoosh(0.5); await lanes.send(run.frame); dissolve(); busy = false; startFrame();
}
// Signs, feet and keys follow the lanes wherever the window puts them.
function placeLanes() {
  lanes.frame(geo); const n = $('panel').querySelector('.lanes'); if (!n) return; const { side, W, H, wide } = geo, w = wide ? Math.min(250, (W - side - 20) / 4 - 8) : Math.min(340, W - 24), hits = n.querySelectorAll('.hit'), feet = n.querySelectorAll('.foot'), css = (e, t) => { if (e.dataset.k !== t) { e.dataset.k = t; e.style.cssText = t; } };
  for (let i = 0; i < 4; i++) { const p = lanes.spot(i), x = wide ? clamp(p.foot, side + w / 2 + 8 + i * (w + 8), W - w / 2 - 8 - (3 - i) * (w + 8)) : W / 2; css(hits[i], `left:${Math.round(p.l)}px;top:${Math.round(p.t)}px;width:${Math.round(p.r - p.l)}px;height:${Math.round(H - p.t)}px`); css(feet[i], `left:${Math.round(x - w / 2)}px;width:${Math.round(w)}px`); }
}
// Pass a frame without a boss and take what its sign promises.
async function skipFrame(btn) {
  if (phase !== 'board' || busy) return; const why = run.whyNotSkip(); if (why) { snd.no(); hud.toast(why); return; } busy = true; const at = mid(btn), g = run.skip(); snd.buy(); snd.whoosh(0.4); if (g.kind === 'tokens') hud.coins(g.n, at); else snd.magic(); if (g.kind === 'card' || g.kind === 'ball') mark(g.kind, g.id); if (g.kind === 'card') deck.get({ type: 'card', ...run.cards.at(-1) }).at(at.x, at.y).pop(0.7);
  save('board'); await wait(0.45); busy = false; openBoard(false, true); hud.toast(S.giftText(g), 3.5);
}
function showBoard() { const n = S.board(run, pointAt, bowl, skipFrame); hud.panel(n, 'board', false); n.querySelectorAll('.foot')[lanes.pick]?.classList.add('sel'); placeLanes(); n.querySelector('.foot.now .key').focus({ preventScroll: true }); }

function swapSim(next, opts) { const old = sim; sim = next; seen = 0; acc = 0; stage.attach(sim, opts); if (old && old !== next) old.free(); }
// Pins from earlier throws stay lying in the pit. Pass clear for a new frame.
const freshSim = (flip = false, clear = false) => { if (clear) stage.clearPit(); return makeSim(R, run, slot, { flip, junk: clear ? [] : stage.takeJunk(), seed: hashSeed(`${run.seed}/${run.round}/${run.frame}/${run.f.rackNo}/${run.f.throws}`) }); };

async function startFrame(resumed = false) {
  const f = run.f, a = run.arena; phase = 'intro'; hud.close(); hud.sync(run); setVolume('sound', profile.sound); $('store').hidden = $('veil').hidden = $('packui').hidden = true; stage.room = null; stage.dim = 1; stage.setArena(a.id); stage.fx.clear(); stage.freshOil(); stage.paintSign(signFor(f.boss ? BOSS[f.boss] : null, f.size, a)); setMood(f.boss ? 'boss' : 'play'); stage.clearBalls();
  if (!run.available().includes(f.hand[slot])) slot = f.hand.findIndex((h) => !h.used && !h.resting && !h.out);
  setRoom(a.id); stage.warm(run.bag.map((b) => BALL[b.id])); swapSim(freshSim(false, true), { drop: !resumed }); hud.frame(run); hud.tally(0, 1 + (f.carry || 0)); $('tray').hidden = false; drawBalls(); stage.reveal = 1;
  if (!resumed) { stage.mode = 'fly'; snd.wind?.(1.1); await wait(1.25); stage.mode = 'crash'; if (f.boss) { mark('boss', f.boss); snd.boss(); stage.show = 1; hud.call(BOSS[f.boss].name.replace(/^The /, ''), [BOSS[f.boss].color, '#150a38', '#ffc629', BOSS[f.boss].color], 0.7); await wait(1.5); } else await wait(0.75); }
  toAim();
}

function drawBalls() { hud.balls(run.f.hand, { on: slot, click: pickBall }); }
function pickBall(i) { const h = run.f.hand[i]; if (place?.type === 'ball') return buyAt(place, i); if (phase !== 'aim' || aim.held) return; if (h.used || h.resting || h.out) { snd.no(); hud.toast(h.resting ? 'This slot rests every other frame' : 'You already rolled that ball'); return; } if (i === slot) return; slot = i; snd.click(); if (JSON.stringify(run.env(slot)) !== sim.envKey) armSim(); setBall(); drawBalls(); }
function armSim(opts) { const t = sim?.t ?? 0, n = freshSim(); if (n.moves) n.t = t; n.envKey = JSON.stringify(run.env(slot)); swapSim(n, opts); }
const setBall = () => { aim.sling = !!BALL[run.f.hand[slot]?.id]?.sling; aim.full = run.has('quickdraw'); };

function toAim() {
  const f = run.f; phase = 'aim'; stage.mode = 'aim'; ts = null; if (!run.available().includes(f.hand[slot])) slot = f.hand.findIndex((h) => !h.used && !h.resting && !h.out);
  sim.envKey ??= JSON.stringify(run.env(slot)); const hook = run.cleared > 0 || run.played > 0; aim.canHook = hook; $('hook').style.display = hook ? '' : 'none'; if (!hook) aim.hook = 0;
  readyT = 0; hud.frame(run); drawBalls(); hud.tally(0, 1 + (f.carry || 0)); $('tray').hidden = false; save('frame'); actions();
  if (slot < 0) { stage.clearBalls(); stage.aim.visible = false; aim.disarm(); hud.hint('No balls left. Play a card or give up.'); return; }
  setBall(); aim.arm(sim.env.wide); hintNow();
}
function hintNow() {
  const f = run.f, fresh = run.cleared === 0 && profile.played < 3; if (fresh && f.throws === 0) return hud.hint('Press, pull back, let go'); if (fresh && f.throws === 1 && f.carry) return hud.hint('Pins still up? Your Power stays.');
  if (run.cleared === 1 && run.played <= 1 && !moved) return hud.hint('New: turn the ball to curve it. Use the slider or the right mouse button'); if (run.cards.length > 1 && (profile.orderTip ?? 0) < 3 && f.throws === 0) { profile.orderTip = (profile.orderTip ?? 0) + 1; return hud.hint('Cards pay left to right. Drag them: + first, x last'); } if (f.calm > f.throws) return hud.hint(`No boss trick for ${f.calm - f.throws === 1 ? 'this ball' : `${f.calm - f.throws} balls`}`); const tip = { rival: 'Pull all the way back to beat the red ball', wrecker: 'Let go as the iron ball swings away', popcorn: 'Roll between the heaps', magnetrail: `The magnet pulls to the ${sim?.env.rail?.side > 0 ? 'right' : 'left'}. Aim ${sim?.env.rail?.side > 0 ? 'left' : 'right'}`, turntable: 'Let go as the record slows to a stop', seesaw: 'Let go as the lane levels out', setter: 'Wait for a shape you like, then throw', hand: `It flicks to the ${sim?.env.flick?.side > 0 ? 'right' : 'left'}. Aim ${sim?.env.flick?.side > 0 ? 'left' : 'right'}` }[f.boss]; if (tip && (f.throws === 0 || f.boss === 'hand')) return hud.hint(tip); if (f.boss === 'phantom' && f.throws === 0) return hud.hint('Remember where the pins stand'); if (f.hand[slot]?.id === 'swipe') return hud.hint('Drag sideways while it rolls'); const w = sim?.env.wind; if (w) return hud.hint(`${Math.abs(w) > 0.2 ? 'Strong wind' : Math.abs(w) > 0.15 ? 'Wind' : 'Light wind'} to the ${w > 0 ? 'right' : 'left'}`); hud.hint('');
}
// Keys that only sometimes apply: rewind, and giving up when nothing is left to roll.
function actions() {
  const b = $('extra'); b.innerHTML = ''; if (phase === 'aim') { if (run.canRewind()) b.append(key('sky', `${icon('back')}Rewind`, () => { snd.magic(); run.rewind(); slot = run.f.lastUsed ?? 0; armSim(); toAim(); })); if (slot < 0) b.append(key('sun', 'Give up', () => { snd.click(); aim.disarm(); lose(); })); } b.hidden = !b.children.length;
}

// --- throwing --------------------------------------------------------------------------------------------------------
function sway() { const w = run.sway(slot); return Math.sin(performance.now() / 1000 / w.period * Math.PI * 2) * w.deg * Math.PI / 180; }
function doThrow({ x, angle, power, spin, quick, still }) {
  if (phase !== 'aim' || slot < 0) return; const f = run.f, env = run.env(slot); aim.disarm(); hud.hint(''); $('extra').hidden = $('meter').hidden = true; stage.aim.visible = false; angle += still ? 0 : sway(); const t = sim.t, load = run.loadout(slot);
  if (env.flip) { swapSim(freshSim(true)); snd.whoosh(0.4); } if (env.hidden) stage.reveal = 0; hud.tally(0, 1 + (f.carry || 0));
  ts = run.beginThrow(slot, { power, quick, env }); ts.kept = 1 + ts.ctx.carry; stage.releaseReady(); launch(sim, load, { x, angle, power, spin }); sim.t = t; seen = 0; sim.events.length = 0;
  phase = 'roll'; stage.mode = 'roll'; stage.focus = new THREE.Vector3(x, 0.1, env.extra ?? 0); snd.release(); snd.whoosh(0.35); if (env.wind) snd.wind(1.8); drawBalls(); if (env.toll && hud.shown.tokens > run.tokens) hud.coins(hud.shown.tokens - run.tokens, { x: geo.cx, y: geo.H * 0.7 }, { out: true }); for (const e of ts.entries) queue.push({ e, gap: 0.12 }); ts.shown = ts.entries.length; hud.holdScore = true; finishThrow(env, load.ball.id);
}
async function finishThrow(env, ballId) {
  await until(() => sim.done && seen >= sim.events.length); const my = ts, f = run.f, left = sim.leave(); if (env.flip) left.forEach((p) => { p.x = -p.x; }); my.tally(left); stage.lampZ = null; if (my.stolen) hud.toast(`The Rival took ${my.stolen} ${my.stolen === 1 ? 'pin' : 'pins'}`);
  const word = CALLS[my.call].name;
  if (['strike', 'spare', 'split'].includes(my.call)) { await perform(my.call, ballId); await wait(0.15); } else stage.mode = my.call === 'gutter' ? 'crash' : 'pit';
  await until(() => !queue.length && qT <= 0); hud.burning = true; const live = my.shown, base = my.entries[live - 1]?.P ?? 0; my.shown = my.entries.length;
  const before = run.tokens, streak = run.streak, out = run.endThrow(my, left), at = { x: geo.cx, y: geo.H * 0.42 };
  if (my.call === 'gutter' && !out.points) { hud.note('Nothing'); snd.lose(); await wait(0.6); hud.holdScore = false; } else { await hud.count(countSteps(my.entries, live), { total: out.points, start: base, target: f.target, name: word, level: my.level, at: { x: geo.cx, y: geo.H * 0.37 }, wait, from: (s) => stepFrom(s, my) }); hud.note(`${word}${my.level > 1 ? `, level ${my.level}` : ''}`); if (my.levelled) hud.toast(`${CALLS[my.levelled].name} is now level ${run.levels[my.levelled]}`); }
  if (out.heat) { hud.keep(run.heat, out.heat); if (!profile.kept) { profile.kept = 1; store(); hud.toast(out.heat > 0 ? 'Strikes and spares leave Power with you' : 'You lose Power you kept when pins stay up', 4); } }
  if (out.raised) { $('m-target').textContent = num(out.raised); hud.shown.goal = out.raised; hud.paint(); $('goal').animate([{ transform: 'none' }, { transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 380 }); snd.rise(5); }
  if (Object.keys(out.grown).length) hud.marks(run, out.grown);
  if (run.tokens > before) { const v = deck.views.get(out.paidBy?.[0]); for (const u of out.paidBy ?? []) deck.views.get(u)?.pop(1); hud.coins(run.tokens - before, v ? { x: v.x, y: v.y } : at); } if (my.cursedMiss) hud.toast('Cursed Lane took 3 tokens'); out.notes.forEach((t) => hud.toast(t)); if (run.streak > 1 && run.streak > streak) hud.toast(`${run.streak} strikes in a row`);
  await until(() => Math.abs(hud.shown.score - f.score) < 1); const done = f.score >= f.target, over = !run.available().length; if (out.broke) breakBall(); else if (stage.returnBalls()) snd.whoosh(0.5); if (!done) { await wait(0.3); stage.startSweep(); await wait(SWEEP_TIME - 0.3); }
  if (done) { snd.win(); stage.show = 1; $('m-score').animate([{ transform: 'scale(1.6)' }, { transform: 'scale(1)' }], { duration: 400 }); await wait(0.7); return reward(); } if (over && !rescue()) return lose();
  if (over) slot = -1; else if (!run.available().includes(f.hand[slot])) slot = f.hand.indexOf(run.available()[0]); const keep = slot; if (slot < 0) slot = 0; armSim({ drop: out.reracked }); slot = keep; toAim();
}
// Where on the screen a step of the count flies in from: the card, the pins, the Power you kept, the ball or the boss that caused it.
function stepFrom(s, my) {
  const v = s.uid && deck.views.get(s.uid); if (v) { s.hit = () => v.pop(s.x > 1 ? 1.2 : 0.8); return { x: v.x, y: v.y }; }
  if (s.src === 'carry') return mid(geo.wide ? $('kept') : $('t-m')); if (s.src === 'ball') return mid($('balls').children[run.f.lastUsed] ?? $('balls')); if (s.src === 'call') return { x: geo.cx, y: geo.H * 0.37 + 70 };
  const a = s.at; if (a && a.x !== undefined) { const p = stage.project(a.x, 0.3, a.z); return { x: clamp(p.x, geo.side + 40, geo.W - 40), y: clamp(p.y, geo.top + 60, geo.H - 120) }; } return { x: geo.cx + (s.src === 'boss' ? 0 : geo.H * 0.3), y: geo.H * (s.src === 'boss' ? 0.16 : 0.5) };
}
// A Glass Ball that breaks goes to pieces where it lies.
function breakBall() { for (const [id, v] of stage.ballViews) { if (sim.balls.find((q) => q.id === id)?.rival) continue; const p = v.g.position; stage.fx.shards(p.x, p.y, p.z, 40, '#d6fff8', 1.3); v.g.visible = false; const b = sim.balls.find((q) => q.id === id); if (b) b.gone = true; stage.scene.remove(v.g); stage.ballViews.delete(id); } snd.shatter(); }
const rescue = () => run.canRewind() || run.plays.some((p) => ['extraturn', 'endurance', 'doubleslot', 'tempslot', 'flat', 'turnskip'].includes(p.id) && !run.whyNot(p.id));

// Your own scores, kept on this computer only, so the difficulty can be set to how you really bowl.
const logFrame = (won) => { const f = run.f; (profile.log ??= []).push([run.level ?? 0, run.round, run.frame + 1, f.boss ? `${f.boss} ${f.size}` : '-', run.arena.id, Math.round(f.score), f.target, f.throws, won ? 'won' : 'lost']); profile.log = profile.log.slice(-400); store(); };
function scores(back) {
  const l = profile.log ?? [], n = S.sheet('Your scores', `<p>${l.length ? `${l.length} frames, kept on this computer. Copy them into the chat to help set the difficulty.` : 'Nothing here yet. Finish a frame first.'}</p><textarea class="log" readonly aria-label="Your scores"></textarea>`, [['Copy', 'sky', () => { const t = n.querySelector('textarea'); t.select(); const ok = () => hud.toast('Copied'); (navigator.clipboard?.writeText(t.value) ?? Promise.reject()).then(ok, () => { if (document.execCommand('copy')) ok(); }); }], ['Back', 'go', back]]); n.querySelector('textarea').value = ['level, round, frame, boss, alley, score, needed, balls, result', ...l.map((r) => r.join(', '))].join('\n'); hud.panel(n);
}
// --- after a frame ---------------------------------------------------------------------------------------------------
async function reward() {
  logFrame(true); phase = 'cash'; stage.mode = 'board'; setMood('shop'); $('tray').hidden = $('extra').hidden = true; hud.hint(''); stage.clearBalls(); stage.aim.visible = false; const f = run.f, lines = run.rewards(), sum = lines.reduce((a, l) => a + l.n, 0), tier = run.tier(), last = f.main && run.round === ROUNDS;
  if (f.boss) { stage.fx.confetti(0, 1.4, -LANE.length + 0.4, 110); hud.call(f.main ? 'Beaten!' : 'Down!', [BOSS[f.boss].color, '#fff', '#ffc629', '#150a38'], 0.6); await wait(1.2); }
  const { n, b, items } = S.cash(f.boss ? 'Boss beaten' : 'Frame cleared', lines); hud.panel(n, 'board', true); let quick = false; const pressed = new Promise((r) => { b.onclick = () => { quick = true; r(); }; });
  (async () => { for (const [i, li] of items.entries()) { if (quick) break; await wait(0.2); li.style.opacity = 1; li.animate([{ transform: 'translateX(-20px)' }, { transform: 'none' }], { duration: 170 }); [...li.querySelectorAll('.coin')].forEach((c, k) => c.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 230, delay: k * 45, fill: 'backwards' })); snd.coin(i * 2); await wait(0.12); } })();
  await pressed; const from = [...n.querySelectorAll('.coin')].map(mid); run.clearFrame(lines); hud.coins(sum, from); n.animate([{}, { transform: 'translateY(40px) scale(.9)', opacity: 0 }], { duration: 260, fill: 'forwards' }); profile.played++; profile.bestFrames = Math.max(profile.bestFrames, run.cleared); profile.bestThrow = Math.max(profile.bestThrow, run.best); await wait(1.25); hud.close();
  if (!run.unlockAll && TIER_AT.filter((k) => run.played + run.cleared >= k).length - 1 > tier) { hud.toast('New things can now turn up in the shop', 4); snd.magic(); } const bag = STARTERS.find((s) => s.need && s.need === profile.played); if (bag) hud.toast(`${bag.name} unlocked`, 4);
  if (last) { profile.wins++; profile.maxLevel = Math.max(profile.maxLevel, Math.min(3, (run.level ?? 0) + 1)); store(); return win(); } enterShop();
}
const enterShop = () => curtain('Pro Shop', () => { run.openShop(); if (run.f.main) run.alleyPrize(); buildShop(); });

// --- pro shop --------------------------------------------------------------------------------------------------------
function buildShop() {
  hud.close(); hud.sync(run); setVolume('sound', profile.sound); phase = 'shop'; place = null; stage.fx.clear(); stage.clearBalls(); stage.aim.visible = false; room ??= new ShopRoom(stage); stage.room = room; stage.dim = 1; setMood('shop'); hud.frame(run, 'shop'); $('store').hidden = false; $('tray').hidden = false; $('extra').hidden = true; $('hook').style.display = 'none'; hud.hint(''); shopKeys(); shopBalls(); dealIn(run.shop.items, 0.25); save('shop'); if (run.pack) packShow();
}
function dealIn(items, t0) { items.forEach((it, i) => { const v = deck.get(it); v.at(geo.cx + (i - 2) * 50, -260 - i * 30); v.delay = t0 + i * 0.07; setTimeout(() => snd.card(), t0 * 1000 + 80 + i * 70); }); }
function shopBalls() { const ball = place?.type === 'ball'; hud.balls(run.bag, { shop: true, pick: ball, click: (i) => { if (place?.type === 'ball') buyAt(place, i); } }); }
function shopKeys() {
  const s = $('store'); s.innerHTML = '<div class="keys"></div><div class="corner c-up">Throw upgrades</div>'; const k = s.firstChild, nf = key('go', 'Next frame', leaveShop), rr = key('mint', `${icon('reroll')}<span>Reroll<span class="cost">${run.shop.rolls ? 'free' : `${run.shop.reroll} <i class="coin"></i>`}</span></span>`, reroll); rr.disabled = run.tokens < run.shop.reroll; k.append(nf, rr);
}
async function reroll() {
  if (phase !== 'shop' || busy) return; const old = run.shop.items.filter((i) => !i.keep).map((i) => i.uid), cost = run.shop.reroll; if (!run.reroll()) { snd.no(); return; } busy = true; const btn = $('store').querySelector('.mint'); hud.coins(cost, mid(btn), { out: true }); btn.querySelector('svg').animate([{ transform: 'none' }, { transform: 'rotate(720deg)' }], { duration: 700, easing: 'ease-out' }); btn.disabled = true;
  const b = $('blind'), z = geo.shelf; b.hidden = false; b.style.cssText = `left:${z.x}px;top:${z.y}px;width:${z.w}px;height:${z.h}px`; b.innerHTML = '<i>New stock</i>'; const i = b.firstChild; i.animate([{ transform: 'translateY(-104%)' }, { transform: 'translateY(0)' }], { duration: 260, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' }); snd.whoosh(0.3); await wait(0.28); snd.boom(1.8); stage.shake(0.2);
  old.forEach((u) => deck.remove(u)); for (const it of run.shop.items.filter((q) => !q.keep)) { const v = deck.get(it); v.fresh = true; } await wait(0.42); i.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-104%)' }], { duration: 300, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' }); snd.whoosh(0.3); run.shop.items.forEach((q, n) => { if (!old.includes(q.uid) && !q.keep) { deck.views.get(q.uid)?.pop(0.5); setTimeout(() => snd.card(), n * 60); } }); await wait(0.3); b.hidden = true; busy = false; shopKeys(); save('shop');
}
function leaveShop() {
  if (phase !== 'shop' || busy) return; snd.buy(); const far = run.frame === 3; curtain(far ? `Round ${run.round + 1}` : `Round ${run.round}, frame ${run.frame + 2}`, () => { run.shop = null; place = null; run.advance(); if (far) openAlleys(); else openBoard(true); });
}
function setPlace(item) {
  place = item; shopBalls(); if (item?.type === 'pin') { const p = $('place'); p.innerHTML = ''; p.hidden = false; p.append(S.place(run, PIN[item.id].name, PIN[item.id].where, { pick: (s) => buyAt(place, s), cancel: () => setPlace(null) })); p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140 }); } else closePlace(); hud.hint(item?.type === 'ball' ? 'Click the ball it replaces' : '');
}
const closePlace = () => { $('place').hidden = true; $('place').innerHTML = ''; };
const twinOf = (it) => (it.type === 'ball' ? run.bag.findIndex((b) => b.id === it.id && b.stars < 3) : -1);
function buyClick(v) {
  if (busy) return; const it = v.item, why = run.whyNotBuy(it); if (pk && !pk.open) return; if (why) { v.shake(); snd.no(); hud.toast(why); return; } if (place === it) { setPlace(null); return; } if (it.type === 'pack') return buyPack(v);
  if (it.type === 'card' || twinOf(it) >= 0) return buyAt(it); snd.click(); setPlace(it);
}
function buyAt(it, where) {
  const L = it.type === 'card' && CARD[it.id].kind === 'hit' ? run.lesson(it.id) : null, v = deck.views.get(it.uid), twin = twinOf(it), cost = it.price, from = v ? { x: v.x, y: v.y } : { x: geo.cx, y: geo.H / 2 }; if (!run.buy(it, where)) { v?.shake(); snd.no(); return; } snd.buy(); mark(it.type, it.id); if (cost) hud.coins(cost, from, { out: true });
  if (it.type === 'card' && ['lane', 'play'].includes(CARD[it.id].kind)) { if (v) { v.still = false; v.glow = 0; v.pop(0.7); } deck.setFocus(null); }
  else {
    const spotL = { x: geo.cx, y: geo.H * 0.44 }, t = L ? spotL : it.type === 'ball' ? mid($('balls').children[twin >= 0 ? twin : where] ?? $('balls')) : mid(geo.wide ? $('rackmap') : $('bank')); deck.views.delete(it.uid); deck.setFocus(null); if (v) { v.lift = null; v.to(t.x, t.y, 0, 0.05, 95); v.el.style.pointerEvents = 'none'; deck.burning.push(Object.assign(v, { fly: 0.4, glow: 0 })); }
    if (it.type === 'pin') { const b = $('place').querySelector(`[data-s="${where}"]`); snd.clack(4); if (b) { b.querySelector('img').src = `assets/art/cut-pin-${it.id}.webp`; b.querySelector('img').animate([{ transform: 'translateX(-50%) translateY(-180%) scale(1.5)' }, { transform: 'translateX(-50%) translateY(0) scale(1.15,.85)', offset: 0.6 }, { transform: 'translateX(-50%)' }], { duration: 380 }); const n = $('place'); setTimeout(() => { if (!place && n.contains(b)) closePlace(); }, 750); } }
    if (it.type === 'card') { const c = CARD[it.id]; snd.magic(); if (L) hud.lesson(L, spotL, wait); else hud.toast(`${c.name}: done`); } if (twin >= 0) hud.toast(`${BALL[it.id].name} polished: +15 Pinfall, +2 Power`);
  }
  place = null; hud.hint(''); hud.map(run, true); if (it.type !== 'pin') closePlace(); shopBalls(); if (pk) { pk.label?.(); if (run.pack.picks <= 0 || !run.pack.options.length) setTimeout(() => pk && endPack(), it.type === 'pin' ? 780 : 420); } else shopKeys(); save('shop');
}
function sell(v) { const at = { x: v.x, y: v.y }, got = run.sellCard(v.item.uid); if (!got) return; deck.drop(v.item.uid, '#ffc629', 2.2); snd.burn(); hud.coins(got, at); if (phase === 'shop') { shopKeys(); save('shop'); } }

// --- packs -----------------------------------------------------------------------------------------------------------
function buyPack(v) { const it = v.item, at = { x: v.x, y: v.y }; if (!run.openPack(it)) return; snd.buy(); hud.coins(it.price, at, { out: true }); save('shop'); shopKeys(); packShow(v); }
async function packShow(v) {
  const p = run.pack, D = PACK[p.id], ui = $('packui'), veil = $('veil'); phase = 'pack'; pk = { v: null, open: false, items: p.options }; deck.setFocus(null); veil.hidden = ui.hidden = false; veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240 }); ui.innerHTML = '';
  if (p.sealed) {
    if (!v) { v = deck.get({ type: 'pack', id: p.id, uid: -7, price: 0 }); v.at(geo.cx, -300); } pk.v = v; v.still = true; v.setTag(null); v.act.innerHTML = ''; if (p.id === 'champion') ui.append(el('h2', '', 'Boss prize')); await wait(0.55);
    const go = key('sun big', 'Peel it open'); ui.append(go); go.animate([{ transform: 'scale(0)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,1.6,.4,1)' }); rays.set(v.x, v.y, D.glow, 0.28, 0.6); v.slit = 0.35; v.shiver = 2; // click, or take the corner and pull it across
    let hit, p0 = 0, from = null, ticks = 0; const crackle = (q) => { const m = Math.floor(q * 14); if (m > ticks) snd.peel(m / 14); ticks = Math.max(ticks, m); rays.to = 0.3 + q * 0.85; rays.size = 0.6 + q * 0.4; v.shiver = 1 + q * 3; }; const tapped = new Promise((r) => { hit = r; }); go.onclick = pk.tap = () => hit();
    const down = (e) => { if (v.el.contains(e.target)) from = e.clientX; }, move = (e) => { if (from === null) return; p0 = clamp((e.clientX - from) / (CW * v.s * 0.95), p0, 1); if (p0 > 0.02) { v.setPeel(p0); crackle(p0); } if (p0 > 0.6) hit(); }; addEventListener('pointerdown', down); addEventListener('pointermove', move); await tapped; removeEventListener('pointerdown', down); removeEventListener('pointermove', move); pk.tap = null; go.remove();
    const t0 = stage.t; snd.rip(); for (let q = p0; q < 1;) { await wait(0.001); q = Math.min(1, p0 + (stage.t - t0) / 0.8); v.setPeel(q); crackle(q); }
    v.shiver = 0; v.fling(); snd.total(0.8); snd.boom(0.9); stage.shake(0.7); rays.burst(90, [D.color, D.glow, '#ffffff', '#ffc629']); rays.flash = 0.42; rays.to = 1.3; p.sealed = false; save('shop');
  }
  ui.innerHTML = ''; pk.out = new Set(); pk.show = true; const lay = (it, x, y, s) => { const q = deck.get(it); q.at(x, y).to(x, y, 0, s, 50); q.s = s; q.flip = q.tflip = it.type === 'card' ? 180 : 0; q.still = true; return q; };
  if (v) {   // the pack sinks to make room, then each thing is pulled out of the top and glides to its place
    pk.sink = true; await wait(0.42);
    const far = (it) => Math.abs(p.options.indexOf(it) - (p.options.length - 1) / 2); for (const [i, it] of [...p.options].sort((a, b) => far(b) - far(a)).entries()) {   // the outer ones first, so nothing ever comes up behind a card that is already out
      lay(it, v.x, v.y, v.s * 0.9); pk.up = it.uid; v.vy += 260; snd.card(); snd.rise(i * 2); await wait(0.4); pk.out.add(it.uid); snd.whoosh(0.25); await wait(0.08); }
    pk.v = null; v.to(geo.cx, geo.H + 420, 14, v.ts, 20); v.fly = 0.9; deck.views.delete(v.item.uid); deck.burning.push(v); await wait(0.35);
  } else { rays.set(geo.cx, geo.H * 0.45, D.glow, 0.5, 0.8); p.options.forEach((it, i) => { lay(it, geo.cx, -200, 0.6).delay = i * 0.07; pk.out.add(it.uid); }); snd.card(); await wait(0.7); }
  for (const it of [...p.options]) { const q = deck.views.get(it.uid), rar = defOf(it.type, it.id).rarity; if (!q) continue; if (rar === 'legendary') { q.shiver = 7; for (let i = 0; i < 6; i++) { snd.rise(i + 3); await wait(0.11); } q.shiver = 0; } const turn = q.tflip !== 0; q.tflip = 0; q.glow = rar === 'common' ? 0.35 : 0.95; q.vs += 3; if (turn) snd.card(); else snd.clack(3); await wait(turn ? 0.13 : 0.05); if (rar !== 'common') { rays.x = q.x; rays.y = q.y; rays.burst(rar === 'legendary' ? 70 : 26, [GLOW[rar], '#ffffff'], rar === 'legendary' ? 0.8 : 0.35); snd.magic(); if (rar === 'legendary') { snd.strike(); stage.shake(0.5); } } mark(it.type, it.id); q.still = false; await wait(0.2); }
  rays.set(geo.cx, geo.H * 0.45, D.glow, 0.45, 0.9); pk.open = true; const h = el('h2'); pk.label = () => { h.textContent = `Pick ${Math.max(0, run.pack?.picks ?? 0)}`; }; pk.label(); ui.append(h, key('calm', 'Skip', () => { if (place) return; snd.click(); endPack(); }));
}
function endPack() { if (!pk) return; pk.items.concat(run.pack?.options ?? []).forEach((i) => { const mine = run.cards.concat(run.plays).some((c) => c.uid === i.uid); if (!mine) deck.drop(i.uid, '#b79bff', 2.6); }); pk = null; run.pack = null; rays.to = 0; $('packui').hidden = true; phase = 'shop'; closePlace(); place = null; hud.hint(''); shopKeys(); shopBalls(); save('shop'); setTimeout(() => { if (!pk) $('veil').hidden = true; }, 260); }

// --- endings ---------------------------------------------------------------------------------------------------------
async function lose() {
  logFrame(false); phase = 'over'; aim.disarm(); setMood('title'); snd.lose(); hud.hint(''); stage.mode = 'title'; $('tray').hidden = $('extra').hidden = true; stage.clearBalls(); stage.aim.visible = false; const f = run.f, short = f.target - f.score; profile.save = null; profile.bestFrames = Math.max(profile.bestFrames, run.cleared); profile.bestThrow = Math.max(profile.bestThrow, run.best); store(); await wait(0.5); hud.call('Fail', ['#ff2f55', '#a90c36', '#ff2f55', '#150a38'], 1.1); snd.boom(0.8); stage.shake(0.5); await wait(0.55); if (short <= f.target * 0.15) hud.toast(`So close! ${num(short)} short`, 3); await wait(1.15); panelNew(run);
}
async function win() {
  phase = 'won'; setMood('title'); snd.win(); hud.call('House beaten!', undefined, 1.4); for (let i = 0; i < 5; i++) { stage.show = 1; stage.fx.confetti((Math.random() - 0.5) * 1.2, 1.5, -LANE.length + 0.6, 100); await wait(0.4); }
  hud.panel(S.end('You beat the house', `You beat ${BOSS[run.final].name} and all twelve frames.`, run, profile, [['Bowl overtime', 'go', () => { hud.close(); enterShop(); }], ['New run', 'mint', () => { profile.save = null; store(); panelNew(); }], ['Title', 'sky', () => { profile.save = null; store(); title(); }]]));
}

// --- cards -----------------------------------------------------------------------------------------------------------
function playCard(v) {
  const id = v.item.id, why = phase !== 'aim' || aim.held ? 'Wait until the pins settle' : run.whyNot(id); if (why) { v.shake(); snd.no(); hud.toast(why); return; }
  run.play(v.item.uid); deck.tear(v.item.uid); snd.rip(); snd.magic(); const f = run.f; hud.call(CARD[id].name, ['#6d3bff', '#ffc629', '#ff2f55', '#16d3a0'], 0.25);
  if (f.score >= f.target) { aim.disarm(); phase = 'wait'; hud.hint(''); (async () => { await wait(0.8); snd.win(); await wait(0.4); f.skipped = id === 'turnskip'; reward(); })(); return; }
  if (id === 'sudden') { for (const s of [1, 2, 3]) { const q = spotPos(s, spread()); stage.fx.ring(q.x, q.z, 0.4, '#f3b229'); stage.fx.sparks(q.x, 0.2, q.z, 16); } snd.impact(3); stage.shake(0.3); } if (id === 'cleansweep') { stage.startSweep(); snd.whoosh(0.6); }
  if (slot < 0) slot = f.hand.indexOf(run.available()[0]); if (id === 'tempslot') slot = f.hand.length - 1; if (slot < 0) slot = 0; armSim({ drop: ['doubler', 'royal'].includes(id) }); toAim();
}
const spread = () => run.cards.reduce((a, c) => (c.id === 'tight' ? a * 0.86 : c.id === 'wide' ? a * 1.12 : a), 1);
function dressCard(v) {   // price tags, live values and keys
  const it = v.item, d = v.def, mine = run.cards.some((c) => c.uid === it.uid) ? 'lane' : run.plays.some((c) => c.uid === it.uid) ? 'play' : 'shop', live = mine !== 'shop' && d.live ? d.live(run, it) : ''; const k = mine === 'shop' ? `shop${run.whyNotBuy(it)}${place === it}${it.price}${d.kind === 'hit' ? JSON.stringify(run.lesson(it.id)) : ''}` : `${mine}${live}`; if (k === v.key) return; v.key = k; v.act.innerHTML = ''; v.act.classList.toggle('top', mine !== 'shop'); const btn = (t, c, f) => { const b = key(c, t, (e) => { e.stopPropagation(); f(); }); v.act.append(b); };
  if (mine === 'shop') { const poor = run.tokens < it.price; const word = ''; if (d.kind === 'hit') { const n = v.el.querySelector('.lv'); if (n) n.innerHTML = lessonHtml(run.lesson(it.id)); } v.setTag(it.prize && !word ? null : `${word}${it.prize ? '' : (it.price ? `<span>${it.price} <i class="coin"></i></span>` : '<span>Free</span>')}`, `shelf ${poor ? 'poor' : ''}`); btn(place === it ? 'Cancel' : it.prize ? 'Take' : 'Buy', 'sun', () => buyClick(v)); }
  else { v.setTag(live || (mine === 'play' ? 'Use' : null), live ? 'live' : 'live use'); if (mine === 'play') btn('Play', 'go', () => playCard(v)); btn(`Sell ${Math.max(1, Math.floor(d.price / 2))} <i class="coin"></i>`, 'sun', () => sell(v)); }
}

// --- physics events to pictures and sound ----------------------------------------------------------------------------
const pinView = (id) => stage.pinViews.get(id)?.m.position;
function onEvent(e) {
  const f = stage.fx, y = e.y ?? 0.16;
  switch (e.type) {
    case 'impact': if (phase === 'roll') stage.mode = 'crash'; stage.crashT = 0; stage.hit = Math.min(1, e.v / 9); stage.punch = 1.4; stage.shake(0.25 + e.v * 0.045); snd.impact(e.v); f.dust(e.x, 0.08, e.z, 8); f.ring(e.x, e.z, 0.5, '#fff0cc', 0.35); break;
    case 'clack': snd.clack(e.v, e.x, e.soft); if (e.v > 2.2) f.dust(e.x, e.y, e.z, 1); break;
    case 'hit': f.sparks(e.x, y, e.z, Math.min(10, e.v * 1.2 | 0), 0.5); break;
    case 'remove': { const c = { glass: '#c9fff6', ice: '#bff0ff', shard: '#f7f3ea', plasma: '#f0abfc', toxic: '#a3e635', hole: '#ff9d3c', void: '#7c3aed' }[e.how] ?? '#fff'; if (['glass', 'ice', 'shard'].includes(e.how)) { f.shards(e.x, e.y, e.z, 22, c); snd.glass(); f.sparks(e.x, y, e.z, 8, 0.7, [1.5, 2.4, 2.6]); } else { f.burst(e.x, y, e.z, 26, 1.5, { color: new THREE.Color(c).multiplyScalar(2.2).toArray(), size: 0.035, life: 0.6 }); snd.zap(); } break; }
    case 'shield': f.ring(e.x, e.z, 0.5, '#7fb8ff'); f.shards(e.x, 0.2, e.z, 14, '#9cc9ff'); snd.glass(); hud.pop(e.x, 0.4, e.z, 'Shield broken', '', 0.9, 0.8); break;
    case 'blast': case 'crater': { const r = e.radius ?? 0.8; f.fire(e.x, 0.15, e.z, 40, 3); f.smoke(e.x, 0.2, e.z, 12); f.ring(e.x, e.z, r * 1.6, '#ff9a4a', 0.5); f.flash(e.x, 0.6, e.z, '#ff8a3a', 13); f.shards(e.x, 0.1, e.z, 12, '#5a3a2a', 1.3); stage.shake(0.6); stage.hit = 1; snd.boom(); break; }
    case 'ignite': { const p = pinView(e.pin); if (p) f.fire(p.x, p.y, p.z, 12, 1); break; }
    case 'fire': f.fire(e.x, y, e.z, 34, 2.2); f.ring(e.x, e.z, 0.9, '#ff7a26'); f.flash(e.x, 0.5, e.z, '#ff7a26', 9); snd.boom(1.5); stage.shake(0.3); break;
    case 'ice': f.ring(e.x, e.z, 1.2, '#a5e3ff', 0.6); f.burst(e.x, 0.1, e.z, 26, 1.6, { color: [1, 1.8, 2.4], size: 0.03, life: 0.8 }); snd.glass(); break;
    case 'freeze': { const p = pinView(e.pin); if (p) f.burst(p.x, p.y, p.z, 8, 0.7, { color: [1, 1.8, 2.4], size: 0.03, life: 0.6 }); break; }
    case 'sticky': f.ring(e.x, e.z, 1, '#ff7eb6', 0.5); snd.suck(); break;
    case 'swap': for (const [x, z] of [[e.x0, e.z0], [e.x, e.z]]) { f.burst(x, 0.2, z, 20, 1.2, { color: [1.6, 0.9, 3], size: 0.035, life: 0.6 }); f.ring(x, z, 0.5, '#b794ff'); } snd.magic(); break;
    case 'poison': { const p = pinView(e.pin); if (p) f.burst(p.x, p.y, p.z, 10, 0.5, { color: [0.7, 1.7, 0.2], size: 0.06, life: 0.9 }); break; }
    case 'mystery': f.burst(e.x, y + 0.1, e.z, 24, 1.4, { color: e.roll === 'jackpot' ? [3, 2.2, 0.5] : [2, 1.2, 1.8], size: 0.035, life: 0.8 }); if (e.roll === 'jackpot') { snd.strike(); f.coins(e.x, 0.3, e.z, 30); } else if (e.roll !== 'dud') snd.magic(); break;
    case 'iron': f.sparks(e.x, y, e.z, 22, 1.1); snd.clack(6, e.x); break;
    case 'zap': f.bolt(new THREE.Vector3(e.x0, 0.3, e.z0), new THREE.Vector3(e.x, 0.3, e.z)); f.sparks(e.x, 0.3, e.z, 14, 1, [1, 2.6, 4]); snd.zap(); stage.shake(0.2); break;
    case 'leap': snd.whoosh(0.8); break; case 'vortex': if (phase === 'roll') { stage.mode = 'crash'; stage.crashT = 0; stage.hit = 0.7; } snd.suck(); f.ring(0, -LANE.length - 0.4, 1.2, '#99f6e4', 0.9); break;
    case 'hole': f.hole.visible = true; f.hole.position.set(e.x, 0.35, e.z); f.holeK = 1; snd.suck(); break;
    case 'holeEnd': f.holeK = -1; f.burst(e.x, 0.3, e.z, 40, 2.4, { color: [3, 1.6, 0.6], size: 0.04, life: 0.7 }); f.flash(e.x, 0.5, e.z, '#ff9d3c', 10); snd.boom(0.8); stage.shake(0.6); break;
    case 'split': f.burst(e.x, 0.12, e.z, 26, 1.5, { color: [2.6, 0.7, 1.1], size: 0.03, life: 0.5 }); snd.zap(); break;
    case 'portal': for (const x of [e.x0, e.x]) f.burst(x, 0.15, e.z, 18, 1.2, { color: x === e.x ? [3, 1.4, 0.4] : [0.5, 1.6, 3.2], size: 0.035, life: 0.6 }); snd.magic(); break;
    case 'vent': { const b = sim.balls.find((q) => q.id === e.ball)?.body.translation(); if (b) f.fire(b.x, 0.1, b.z, 26, 2); snd.boom(1.8); break; }
    case 'gate': snd.clang(1.2); snd.boom(1.4); f.sparks(e.x, 0.15, e.z, 26, 1.1); f.ring(e.x, e.z, 0.5, '#ffd25e'); stage.shake(0.5); hud.pop(e.x, 0.5, e.z, 'Blocked', '', 1.2); break;
    case 'pop': stage.tricks.pop(e.i); snd.bumper(e.i); f.sparks(e.x, 0.17, e.z, 18, 1.2, [3, 1.6, 2.2]); f.ring(e.x, e.z, 0.42, '#ff8fc0', 0.4); stage.shake(0.16); break;
    case 'mill': snd.thwack(); f.sparks(e.x, 0.15, e.z, 16, 0.9, [2.6, 1.8, 0.8]); f.dust(e.x, 0.1, e.z, 8); stage.shake(0.4); hud.pop(e.x, 0.45, e.z, 'Swatted', '', 1.2); break;
    case 'train': snd.toot(); f.ring(e.x, e.z, 0.45, '#ffd25e'); f.dust(e.x, 0.1, e.z, 6); stage.shake(0.2); hud.pop(e.x, 0.5, e.z, 'All aboard', '', 1.4); break;
    case 'trap': snd.whoosh(0.7); snd.falling(); f.ring(e.x, e.z, 0.5, '#ff6fd0', 0.5); stage.shake(0.2); hud.pop(e.x, 0.45, e.z, 'Dropped', '', 1.3); break;
    case 'arm': snd.splash(e.x); snd.thwack(0.7); f.burst(e.x, 0.1, e.z, 40, 1.8, { color: [0.7, 1.2, 1.5], size: 0.03, life: 0.6 }); stage.shake(0.5); hud.pop(e.x, 0.45, e.z, 'Caught', '', 1.3); break;
    case 'corn': stage.gadgets.corn?.burst(e.i, e.vx, e.vz); snd.crunch(); f.dust(e.x, 0.1, e.z, 6); stage.shake(0.15); break;
    case 'pull': snd.hum(); break;
    case 'spin': snd.scratch(e.k); break;
    case 'lean': snd.creak(); break;
    case 'setter': if (e.down) { snd.clang(0.8); f.dust(0, 0.05, e.z, 8); stage.shake(0.12); } else snd.whoosh(0.5); break;
    case 'flick': stage.movers.flick(); snd.clang(1.7); snd.whoosh(0.6); f.sparks(e.x, e.y, e.z, 26, 1.3); f.ring(e.x, e.z, 0.5, '#ffd25e', 0.4); stage.shake(0.35); break;
    case 'wreck': snd.clang(0.7); snd.boom(1); f.sparks(e.x, 0.18, e.z, 34, 1.4); f.dust(e.x, 0.05, e.z, 10); f.ring(e.x, e.z, 0.6, '#ffb45e'); stage.shake(0.75); hud.pop(e.x, 0.5, e.z, 'Smashed', '', 1.2); break;
    case 'bash': if (e.what === 'stone') { snd.stone(e.v); f.ring(e.x, e.z, 0.5, '#d6ecff', 0.4); f.sparks(e.x, 0.1, e.z, 16, 0.8); stage.shake(0.3); } else { snd.rubble(e.v / 9 / Math.sqrt(e.n)); f.dust(e.x, e.y, e.z, 9); f.shards(e.x, e.y, e.z, e.n < 3 ? 14 : 5, '#c98d5a', 1.1); stage.shake(e.n < 2 ? 0.55 : 0.15); } break;
    case 'knock': if (e.v > 2) f.dust(e.x, e.y, e.z, 1); snd.knock(e.v, e.x, e.what === 'stone'); break;
    case 'fall': if (e.cause === 'rival') { f.ring(e.x, e.z, 0.34, '#ff3152', 0.5); f.sparks(e.x, 0.2, e.z, 6, 0.6, [3, 0.4, 0.6]); } break;
    case 'skip': stage.ripple(e.x, e.z); f.burst(e.x, 0.05, e.z, 34, 2.1, { color: [0.75, 1.25, 1.5], size: 0.03, life: 0.55 }); f.ring(e.x, e.z, 0.5, '#c8f4ff', 0.5); snd.splash(e.x); snd.rise(e.n * 2); stage.shake(0.12); break;
    case 'sink': stage.ripple(e.x, e.z); f.burst(e.x, 0.05, e.z, 70, 2.6, { color: [0.75, 1.25, 1.5], size: 0.04, life: 0.8 }); f.ring(e.x, e.z, 0.9, '#c8f4ff', 0.8); snd.splash(e.x); snd.gurgle(); stage.shake(0.35); hud.pop(e.x, 0.45, e.z, 'Too slow', '', 1.4); break;
    case 'gust': { const b = sim.balls.find((q) => q.id === e.ball), z = b ? b.body.translation().z : e.z; for (let i = 0; i < 46; i++) { const v = e.dir * (5 + Math.random() * 4); f.spawn(e.x - e.dir * (0.25 + Math.random() * 0.8), 0.04 + Math.random() * 0.34, z + (Math.random() - 0.5) * 0.7, v, (Math.random() - 0.3) * 0.4, (Math.random() - 0.5) * 0.5, { color: [1, 1, 1], alpha: 0.8, size: 0.022 + Math.random() * 0.02, life: 0.4 + Math.random() * 0.25, drag: 1.2 }); } snd.whoosh(0.45 + e.k); snd.wind(0.7); stage.shake(0.1 + e.k * 0.5); break; }
    case 'bank': snd.bank(); f.sparks(e.x, y, e.z, 8, 0.5); break; case 'gutter': snd.gutter(); stage.shake(0.12); break; case 'cushion': stage.cushion(e.x, e.y, e.v); snd.boom(1.3); break;
  }
}
// One scoring line at a time: number, place on the lane, sound, and the card or pin that caused it.
function showEntry({ e }) {
  hud.set(e.P, ts?.kept ?? 1); const a = e.at, y = (a?.y ?? 0.2) + 0.25;
  if (e.src === 'pin' && e.cause && a) { hud.chip(a, e.cause === 'chain'); snd.tick(a.order - 1); hud.pop(a.x, y, a.z, `${e.flat ? `+${num(e.flat)}` : `+${e.dP}`}${e.dM ? ` <em>+${e.dM}</em>` : ''}`); return; }
  if (e.xM !== undefined && e.xM !== 1 && a) { hud.pop(a.x, y + 0.08, a.z, `x${e.xM}`, e.xM > 1 ? 'x' : '', 1.4); snd.mult(Math.round(e.xM * 2)); stage.shake(0.18); hud.note(`${e.label} x${e.xM}`); return; }
  if (a) { hud.pop(a.x, y + 0.08, a.z, `${e.label}${e.dM ? ` <em>+${e.dM}</em>` : ''}`, 'good', 1.3); snd.tick(6); if (e.tokens) { snd.coin(); stage.fx.coins(a.x, 0.3, a.z, 12); } return; }
  const t = [e.dP && `+${num(e.dP)}`, e.dM && `+${+e.dM.toFixed(2)} Power`, e.xM !== undefined && e.xM !== 1 && `x${e.xM}`, e.flat && `+${num(e.flat)} score`, e.tokens && `${e.tokens > 0 ? '+' : ''}${e.tokens} token${Math.abs(e.tokens) === 1 ? '' : 's'}`].filter(Boolean).join(', '); if (!t) return;
  hud.note(`${e.label}: ${t}`); if (e.uid) deck.views.get(e.uid)?.pop(0.9); snd.tick(5); if (e.tokens > 0) snd.coin();
}

// --- where everything sits -------------------------------------------------------------------------------------------
let cssKey = '';
// Outlines in the shop for the permanent cards you still have room for.
let slotKey = '';
function emptySlots(room, used, x, step, w, h, y) {
  const k = [room, used, x, step, w, h, y].map((v) => Math.round(v * 10)).join(); if (k === slotKey) return; slotKey = k; const box = $('slots'); box.innerHTML = '';
  for (let i = used; i < room; i++) { const e = el('i'); e.style.cssText = `left:${x + i * step}px;top:${y - h / 2}px;width:${w}px;height:${h}px`; box.append(e); } box.setAttribute('aria-label', room ? `${used} of ${room} permanent card slots used` : '');
}
function layout() {
  const W = innerWidth, H = innerHeight, wide = W >= 640 && W / H > 0.92, on = !$('side').hidden, side = wide && on ? Math.round(clamp(W * 0.255, 196, 292)) : 0, b = document.body; b.classList.toggle('wide', wide); b.classList.toggle('tall', !wide); const tiny = wide && H < 480; b.classList.toggle('tiny', tiny); $('tray').classList.toggle('need', place?.type === 'ball'); const top = !wide && on ? $('side').offsetHeight : 0;
  Object.assign(geo, { W, H, wide, tiny, side, top, cx: side + (W - side) / 2 }); const ck = `${side},${top}`; if (ck !== cssKey) { cssKey = ck; document.documentElement.style.setProperty('--side', `${side}px`); document.documentElement.style.setProperty('--topbar', `${top}px`); } stage.setInset(side); if (!run) return;
  // your cards hang along the top: lane cards left, play cards right
  const open = ['shop', 'pack'].includes(phase), any = run.cards.length + run.plays.length || open, h = clamp(H * 0.17, 76, wide ? 134 : 100), s = h / CH, w = CW * s, x0 = side + 10, x1 = W - 10, hide = ['cash', 'over', 'won', 'alley'].includes(phase) || !on, y0 = top + 9 + h / 2 - (hide ? h * 1.7 + top : 0), split = run.plays.length ? (run.cards.length || open ? x0 + (x1 - x0) * Math.max(0.4, 1 - (run.plays.length * (w + 8) + 14) / (x1 - x0)) : x0) : x1;
  const zone = (list, a, z, right) => { const n = list.length, room = right ? n : Math.max(n, run.slots), step = Math.min(w + 7, room > 1 ? (z - a - w) / (room - 1) : 0); if (!right) emptySlots(open ? room : 0, n, a, step, w, h, y0); if (!n) return; const left = right ? z - w / 2 - step * (n - 1) : a + w / 2; list.forEach((c, i) => { const v = deck.get({ type: 'card', ...c }), S1 = Math.min(1.06, (H - top - 90) / CH); v.to(left + i * step, y0, (i - (n - 1) / 2) * 0.8, s * (right ? 0.92 : 1), 10 + i); v.lift = { s: S1, y: top + 12 + CH * S1 / 2 - v.ty }; v.lx = clamp(v.tx, side + CW * S1 / 2 + 8, W - CW * S1 / 2 - 8); dressCard(v); }); }; zone(run.cards, x0, split - 6, false); zone(run.plays, split, x1, true);
  const headH = any && !hide ? h + 18 : 8, tray = $('tray').hidden ? 0 : $('tray').offsetHeight; stage.topPx = top; stage.headPx = top + Math.max(headH, geo.H > 520 ? 120 : 8) + (geo.wide || !any ? 0 : clamp((geo.W - 420) * 0.22, 0, 66));   // room for the sign under the cards
  if (geo.head !== top + headH) { geo.head = top + headH; document.documentElement.style.setProperty('--head', `${geo.head}px`); } stage.floorPx = tray + 14; $('extra').style.bottom = `${tray + 22}px`; $('toast').style.bottom = `${phase === 'pack' ? geo.H - top - headH - 46 : phase === 'board' ? Math.round(H * 0.42) : tray + 40}px`; $('hint').style.top = `${top + headH + 10}px`;
  if (lanes && stage.room === lanes) placeLanes();
  if ((phase === 'shop' || phase === 'pack') && run.shop) shopLayout(top + headH, H - tray - 20);
}
function shopLayout(y0, y1) {
  // a phone held sideways has no height to spare, so there the buttons go in the panel at the side
  // one wide shelf on top for the three things that rotate; under it the lessons, the till with the buttons, and the packs. When the shop is narrow the till moves into the base.
  const { W, H, side, wide, tiny } = geo, cx = geo.cx, keys = $('store').querySelector('.keys'), items = run.shop.items, X0 = side + 16, X1 = W - 16, roomW = X1 - X0, foot = roomW < 640, kh = foot && !tiny ? 82 : 0, sign = y1 - y0 > 430 ? clamp((y1 - y0) * 0.13, 50, 92) : 0;
  const tagH = 30, plq = 34, rh = (y1 - y0 - kh - sign - plq) / 2, sc = clamp(Math.min((rh - tagH - 16) / CH, foot ? (roomW / 2 - 12) / (2.32 * CW) : (roomW - 236) / (5.02 * CW)), 0.32, 1.05), w = CW * sc, h = CH * sc, two = w * (foot ? 1.16 : 1.2), colW = foot ? roomW / 2 : w * 2.5, midW = foot ? 0 : clamp(roomW - colW * 2, 180, 320);
  const slack = Math.max(0, y1 - y0 - kh - sign - plq - 2 * (h + tagH + 16)), top = y0 + sign + slack * 0.25, f1 = top + 16 + h + slack * 0.12, f2 = f1 + tagH + plq + 16 + h + slack * 0.12, off = phase === 'pack' ? -H : 0, mx = (X0 + X1) / 2, L = mx - (midW + colW) / 2, Rr = mx + (midW + colW) / 2, xl = L - colW / 2, xr = Rr + colW / 2, s3 = Math.min(w * 1.75, (xr - xl) / 3.1);
  const at = { shelf: [mx - s3, mx, mx + s3], up: [L - two / 2, L + two / 2], pack: [Rr - two / 2, Rr + two / 2] }, feet = { shelf: f1, up: f2, pack: f2 };
  items.forEach((it, i) => { const v = deck.get(it); if (pk?.v === v) return; const k = sizeOf(it); v.to(at[it.zone][it.slot] ?? at[it.zone][0], feet[it.zone] - h / 2 + (it.zone === 'up' ? -h * 0.025 : 0) + off, 0, sc * k * (it.zone === 'up' ? 0.94 : 1), 20 + i); if (v.fresh) { v.fresh = false; v.at(v.tx, v.ty); v.s = v.ts; } const S1 = Math.max(1.02, sc * 1.08); v.lift = { s: S1, y: clamp(v.ty, y0 - 30 + CH * S1 / 2, y1 - CH * S1 / 2 - 46) - v.ty }; v.lx = clamp(v.tx, side + CW * S1 / 2 + 8, W - CW * S1 / 2 - 8); dressCard(v); }); geo.shelf = { x: xl, y: top, w: xr - xl, h: f1 - top };
  if (keys) { const st = tiny ? `left:14px;top:${H - 134}px;width:${side - 32}px;height:118px` : foot ? `left:${xl + 6}px;top:${f2 + tagH + 5}px;width:${xr - xl - 12}px;height:${kh - 8}px` : `left:${mx - midW / 2 + 16}px;top:${f1 + tagH + 12}px;width:${midW - 32}px;height:${Math.min(f2 - f1 - tagH - 24, 230)}px;--f:${(midW * 0.086).toFixed(1)}px`; keys.classList.toggle('foot', foot && !tiny); if (keys.dataset.k !== st) { keys.style.cssText = st; keys.dataset.k = st; } const c = $('store').querySelector('.c-up'), q = `left:${L}px;top:${f1 + tagH + 5}px`; if (c.dataset.k !== q) { c.style.cssText = q; c.dataset.k = q; } c.hidden = phase === 'pack'; }
  { const it = items.find((q) => q.zone === 'shelf' && defOf(q.type, q.id).rarity === 'legendary'), v = it && phase === 'shop' && deck.views.get(it.uid); room.hot = v ? { x: v.x, y: v.y, w: CW * v.s, h: CH * v.s } : null; }   // the best thing on the shelf burns
  const slots = (z) => at[z].map((x, i) => ({ x, y: feet[z], w, h, ...(z === 'shelf' ? { kind: run.shop.mix[i] } : {}) })); room.layout({ W, H, top, tag: tagH, zones: { shelf: slots('shelf'), up: slots('up') }, cols: { l: [xl, L + colW / 2], m: midW ? [mx - midW / 2, mx + midW / 2] : null, r: [Rr - colW / 2, xr] }, shelf: f1, floor: f2, counter: H - Math.max(26, $('tray').offsetHeight * 0.42), sign: sign ? { x: mx, y: top - sign / 2, top: top - sign, w: Math.min(xr - xl, sign * 3.5) } : null });
  if (phase === 'pack' && pk) {
    const cy = y0 + (y1 - y0) * 0.45, ui = $('packui'); if (pk.v) { const sunk = pk.sink, S1 = sunk ? clamp((y1 - y0) * 0.47 / CH, 0.5, 1.2) : clamp((y1 - y0 - 150) / CH, 0.7, 1.5), py = sunk ? y0 + (y1 - y0) * 0.49 + CH * S1 / 2 : cy; pk.v.to(cx, py, sunk ? 0 : Math.sin(stage.t * 2) * 2, S1, 60); rays.x = pk.v.x; rays.y = pk.v.y; ui.style.top = `${cy + CH * S1 / 2 + 16}px`; const h2 = ui.querySelector('h2'); if (h2) h2.style.display = cy - CH * S1 / 2 - y0 > 0 ? '' : 'none'; }
    if (pk.show) { const l = run.pack?.options ?? [], n = Math.max(pk.items.length, 1), rows = roomW < 520 && n > 3 ? 2 : 1, pr = Math.ceil(n / rows), S1 = clamp(Math.min((roomW - 40) / (pr * (CW + 18)), (y1 - y0 - 110) / (rows * (CH + 24))), 0.42, 1.16); l.forEach((it, i) => { const row = Math.floor(i / pr), m = Math.min(pr, l.length - row * pr), k = i % pr - (m - 1) / 2; if (!pk.out.has(it.uid) && it.uid !== pk.up) return; const v = deck.get(it); if (!pk.out.has(it.uid)) { const q = pk.v, s = q.ts * 0.9; v.to(q.x, q.y - CH * (q.s / 2 + s / 2) + 14, i % 2 ? 3 : -3, s, 50); return; } v.to(cx + k * (CW + 18) * S1, cy + (row - (rows - 1) / 2) * (CH + 24) * S1 + Math.abs(k) * 7, k * 3, S1, pk.v ? 30 + i : 62 + i); v.ts *= sizeOf(it); const L = Math.max(1.06, S1 * 1.06); v.lift = { s: L, y: 0 }; v.lx = clamp(v.tx, side + CW * L / 2 + 6, W - CW * L / 2 - 6); dressCard(v); }); ui.style.top = `${cy + rows * (CH + 24) * S1 / 2 + 22}px`; }
  }
}

// --- nerves ------------------------------------------------------------------------------------------------------------
// One or two pins left and rocking: time slows, the lights drop and the camera leans in until they decide. The last ball of a frame gets a heartbeat too.
function nerves(dt) {
  let to = 0; const n = nerve;
  if (phase === 'roll' && sim && !sim.done) {
    const f = run.f, hit = sim.impactT !== null, up = hit ? sim.live() : [];
    if (hit && up.length && up.length <= 2 && sim.t - sim.impactT > 0.4 && n.used < 2.6) {
      const rock = up.map((p) => { const q = p.body.rotation(), w = p.body.angvel(); return { p, k: Math.acos(Math.min(1, 1 - 2 * (q.x * q.x + q.z * q.z))) + Math.hypot(w.x, w.z) * 0.12 }; }).sort((a, b) => b.k - a.k)[0]; if (rock.k > (n.pin ? 0.035 : 0.09)) { n.pin = rock.p; to = 1; n.used += dt; stage.tenseAt = stage.tenseAt?.copy(rock.p.body.translation()) ?? new THREE.Vector3().copy(rock.p.body.translation()); } }
    if (!hit && f.score < f.target && !run.available().length) to = 0.55; if (!hit) { n.used = 0; n.pin = null; }
  } else if (n.pin) { const p = n.pin; n.pin = null; if (phase === 'roll' && sim?.pins.includes(p)) { if (p.standing && p.body) { const t = p.body.translation(); snd.soClose(); hud.pop(t.x, 0.5, t.z, 'So close', 'good', 1.2); } else snd.pop(); } }
  n.k += (to - n.k) * Math.min(1, dt * (to > n.k ? 9 : 6)); if (n.k < 0.01) n.k = 0; stage.tense = n.k; if (to) { n.beat -= dt; if (n.beat <= 0) { n.beat = n.pin ? 0.52 : 0.72; snd.heart(n.pin ? 1 : 0.6); } } else n.beat = 0;
}

// --- loop ------------------------------------------------------------------------------------------------------------
function timeScale() {
  if (!sim.thrown || sim.done || !['roll', 'title'].includes(phase)) return 1; if (nerve.k > 0.5 && nerve.pin) return 0.2; if (sim.impactT === null) return sim.balls.some((b) => b.gutter) ? 1.7 : 1; const a = sim.t - sim.impactT;
  return a < 0.34 ? 0.24 : a < 0.9 ? lerp(0.24, 0.7, (a - 0.34) / 0.56) : a < 1.7 ? lerp(0.7, 1.25, (a - 0.9) / 0.8) : 1.5;
}
let last = 0; loop.n = 0; const simOff = (fast) => (phase === 'title' ? 1 : fast);
function loop(now) { requestAnimationFrame(loop); if (loop.off) return; const dt = clamp((now - last) / 1000, 0.001, 0.05); last = now; try { tick(dt, ff ? 3 : 1); } catch (err) { if (!loop.bad) { loop.bad = true; console.error(err); } } }
function tick(dt, fast) {
  if (phase !== 'paused' || hud.cover > 0) { runWaits(dt * fast); if (qT > 0) qT -= dt * fast; while (queue.length && qT <= 0) { const q = queue.shift(); showEntry(q); qT += q.gap; } }
  aim.update(dt); let simDt = dt;
  if (sim && phase !== 'paused' && !stage.room) {
    simDt = dt * timeScale() * (phase === 'roll' ? fast : 1); if (sim.thrown || sim.moves) { acc = Math.min(acc + simDt, 0.12); while (acc >= DT) { sim.step(); stage.snapshot(); acc -= DT; } }
    for (; seen < sim.events.length; seen++) { const e = sim.events[seen]; onEvent(e); if (ts && phase === 'roll') { ts.event(e); for (; ts.shown < ts.entries.length; ts.shown++) { const n = ts.entries[ts.shown]; queue.push({ e: n, gap: n.xM ? 0.16 : queue.length > 7 ? 0.03 : 0.065 }); } } }
    const b = sim.thrown && sim.balls.find((q) => !q.dead); if (b) { const t = b.body.translation(), v = b.body.linvel(); if (phase === 'roll') stage.focus.set(t.x, t.y, t.z); stage.lampZ = t.z; snd.roll(sim.impactT === null && t.y < b.r * 1.7 ? Math.hypot(v.x, v.z) * Math.min(1, timeScale()) : 0, t.x); } else { snd.roll(0); stage.lampZ = null; } if (sim.done) snd.roll(0);
    stage.crashT = sim.impactT === null ? 0 : (stage.crashT ?? 0) + dt; stage.sync(acc / DT, simDt);
  }
  nerves(dt); if (phase !== 'paused') stage.act?.update(simOff(fast) * dt); roomTick(dt, stage.beat ?? 0);
  const f = stage.fx; if (f.hole.visible && !(stage.act && !stage.act.over)) { const u = f.hole.material.uniforms.uK; u.value = clamp(u.value + (f.holeK > 0 ? simDt * 5 : -simDt * 4), 0, 1); if (f.holeK < 0 && u.value <= 0) f.hole.visible = false; }
  stage.covered = hud.cover >= 1; if (phase === 'aim' && slot >= 0) aimFrame(dt); else $('meter').hidden = true; layout(); deck.update(dt); hud.update(dt); if (!$('veil').hidden) rays.update(dt); stage.render(dt, simDt);
}
function aimFrame(dt) {
  const f = run.f, h = f.hand[slot], env = sim.env, def = BALL[h.id], r = ballRadius(h.id, env), w = run.sway(slot); readyT += dt; stage.aimX = aim.x; if (env.hidden) stage.reveal = clamp(1 - (readyT - (f.throws === 0 ? 1.9 : 1.1)) / 0.8, 0, 1);
  const pull = aim.held ? aim.power : 0, k = aim.sling ? SLING : 1, full = !w.deg; stage.setReady(def, aim.x, r, pull * 0.45 * k, -pull * 1.7);
  stage.setAim(predictPath({ x: aim.x, angle: aim.angle + (aim.held ? sway() : 0), power: aim.held ? Math.max(0.12, aim.power * k) : 0.75, spin: aim.hook }, env, r), { len: full ? 20 : env.noAim ? 1.1 : aim.held ? 4 + pull * 4.5 : 3.4, color: aim.held ? (pull > 0.97 ? '#ff4d6d' : '#ffc629') : '#ffffff', power: pull });
  const m = $('meter'); m.hidden = !aim.held; if (aim.held) { const p = stage.project(aim.x + 0.3, 0.12, env.extra ?? 0); m.style.left = `${Math.min(geo.W - 36, p.x)}px`; m.style.top = `${Math.min(geo.H - 170, p.y - 130)}px`; m.firstElementChild.style.transform = `scaleY(${aim.power})`; }
}

// --- boot ------------------------------------------------------------------------------------------------------------
async function boot(data = {}) {
  try { Object.assign(profile, JSON.parse(localStorage.getItem(KEY) ?? '{}')); } catch { /* no saved profile */ } if (data?.profile) Object.assign(profile, data.profile); profile.seen ??= {}; if (profile.save && (profile.save.at === 'prize' || profile.save.run.level === undefined)) profile.save = null;   // saves from before the pro shop
  await Promise.all([R.init(), ...['40px "Bowlby One"', '40px Shrikhand', '600 16px "Barlow Condensed"', '700 16px "Barlow Condensed"', '600 16px Barlow'].map((f) => document.fonts.load(f))].map((p) => Promise.resolve(p).catch((e) => { console.error(e); })));
  const canvas = $('gl'); stage = new Stage(canvas); stage.shakeK = profile.shake; stage.onDrop = (x) => snd.drop(x); setVolume('sound', profile.sound); setVolume('music', profile.music); hud = new Hud(stage); deck = new Deck($('cards')); rays = new Rays($('rays'));
  deck.onFocus = (v) => { if (v) snd.hover(); }; const goods = (v) => (phase === 'shop' && run.shop?.items.includes(v.item)) || (phase === 'pack' && pk?.open && run.pack?.options.includes(v.item)); const spotAt = (p) => document.elementsFromPoint(p.x, p.y).map((n) => n.closest?.('#place [data-s]')).find(Boolean);
  deck.canDrag = (v) => !busy && ((goods(v) && v.item.type !== 'pack' && !run.whyNotBuy(v.item)) || run?.cards.some((c) => c.uid === v.item.uid));
  deck.onDrag = (v) => { const own = run.cards.findIndex((c) => c.uid === v.item.uid); if (own >= 0) { const xs = run.cards.map((c) => deck.views.get(c.uid)?.tx ?? 0), to = xs.reduce((b, x, i) => (Math.abs(x - deck.p.x) < Math.abs(xs[b] - deck.p.x) ? i : b), 0); if (to !== own) { profile.orderTip = 3; run.moveCard(v.item.uid, to); snd.card(); } } else if (v.item.type === 'pin') { if (place !== v.item) setPlace(v.item); const s = spotAt(deck.p); $('place').querySelectorAll('.hot').forEach((b) => b !== s && b.classList.remove('hot')); s?.classList.add('hot'); } else if (v.item.type === 'ball' && place !== v.item && twinOf(v.item) < 0) setPlace(v.item); };
  deck.onDrop = (v, p) => { if (run.cards.some((c) => c.uid === v.item.uid)) { save(['shop', 'pack'].includes(phase) ? 'shop' : phase === 'board' ? 'board' : 'frame'); return; } const it = v.item; if (it.type === 'pin') { const s = spotAt(p); if (s) buyAt(it, +s.dataset.s); else setPlace(null); } else if (it.type === 'ball') { const b = document.elementsFromPoint(p.x, p.y).map((n) => n.closest?.('.bl')).find(Boolean); if (b) buyAt(it, twinOf(it) >= 0 ? undefined : +b.dataset.i); else setPlace(null); } else if (p.y < geo.top + geo.H * 0.2) buyAt(it); };
  deck.onClick = (v, firstTap) => { if (pk?.tap && v === pk.v) return pk.tap(); if (firstTap || !run) return; if (goods(v)) buyClick(v); else if (run.plays.some((c) => c.uid === v.item.uid)) playCard(v); };
  let sx = null; aim = new Thrower(canvas, stage, {
    throw: doThrow, start: () => { snd.click(); hud.hint(''); }, cancel: () => hintNow(), hook: (v) => { $('h-range').value = v * 100; if (v) moved = true; }, turn: (a, b) => stage.turnBall(a, b),
    tap: (e) => { initAudio(); if (hud.counting) { hud.hurry = true; return; } if (phase === 'roll') { sx = e.clientX; ff = !(ts?.kinds.has('swipe') && sim.impactT === null); } else if (phase !== 'aim') ff = true; },
    drag: (e) => { if (phase === 'roll' && ts?.kinds.has('swipe') && sx !== null && e.buttons) { sim.steer((e.clientX - sx) / innerWidth * 2.2); sx = e.clientX; return true; } return phase !== 'aim'; },
  });
  $('h-range').addEventListener('input', (e) => { aim.setHook(e.target.value / 100); if (phase === 'aim') hintNow(); }); addEventListener('pointerup', () => { ff = false; sx = null; }); addEventListener('blur', () => { ff = false; }); addEventListener('resize', () => stage.resize()); $('b-menu').onclick = () => { initAudio(); snd.click(); menu(); }; addEventListener('pointermove', (e) => room?.point(e.clientX, e.clientY)); addEventListener('pointerdown', () => { if (phase === 'title') { initAudio(); skipIntro = true; } }, true);
  addEventListener('keydown', (e) => { if (phase === 'title') skipIntro = true; if (e.key === 'Escape') { if (place) setPlace(null); else if (phase === 'paused') $('panel').querySelector('.key')?.click(); else menu(); } if (/^[1-7]$/.test(e.key) && phase === 'aim' && run.f.hand[e.key - 1]) pickBall(e.key - 1); if (e.key.toLowerCase() === 'f') ff = true; }); addEventListener('keyup', () => { ff = false; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) snd.roll(0); }); window.claude?.hot?.snapshot?.(() => ({ profile })); ride.ready(); title(true); await stage.prepare(); last = performance.now(); requestAnimationFrame(loop); $('boot').classList.add('off'); setTimeout(() => { $('boot').hidden = true; }, 500);
  if (/(^|\.)localhost$|^127\./.test(location.hostname)) window.game = { get run() { return run; }, get sim() { return sim; }, get phase() { return phase; }, get slot() { return slot; }, get ts() { return ts; }, get pk() { return pk; }, get busy() { return busy; }, stage, hud, deck, aim, rays, geo, loop, profile, tick, newRun, title, home, resume, startFrame, openBoard, doThrow, armSim, toAim, reward, enterShop, buildShop, lose, win, swapSim, playCard, buyClick, buyAt, setPlace, layout, set slot(v) { slot = v; }, set phase(v) { phase = v; }, set ff(v) { ff = v; }, set skipIntro(v) { skipIntro = v; }, async step(sec, d = 1 / 60) { for (let t = 0; t < sec; t += d) { tick(d, ff ? 3 : 1); await null; await null; await null; if (++loop.n % 40 === 0) await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); } }, predictPath, THREE, snd };
}
const start = (d) => boot(d).catch((e) => { console.error(e); $('boot').hidden = false; $('boot').classList.remove('off'); $('boot-t').textContent = /webgl/i.test(e.message) ? 'This browser cannot show 3D. Turn on hardware acceleration or try another browser.' : `The lane could not open: ${e.message}`; });
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data ?? {});
