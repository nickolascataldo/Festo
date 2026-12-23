// Every full-screen panel: title, new run, frame board, cash-out, endings, collection, settings. Each returns a node; the flow lives in main.js.
import { BALLS, BALL } from '../data/balls.js';
import { PINS } from '../data/pins.js';
import { CARDS, CARD } from '../data/cards.js';
import { BOSSES, BOSS, SIZES } from '../data/bosses.js';
import { CALLS } from '../score.js';
import { ARENA, HARD, PRIZES } from '../data/arenas.js';
import { STARTERS, LEVELS, ROUNDS, ladder } from '../run.js';
import { el, key, num, deckAt } from './hud.js';
import { art, faceHtml, cardClass } from './cards.js';
import { icon } from './icons.js';
import { LOOK } from './sign.js';
import { snd } from '../audio.js';

const coins = (n) => '<i class="coin"></i>'.repeat(Math.min(12, Math.max(0, n))), click = (f) => () => { snd.click(); f(); };
const BAG = { rental: 'Four plain balls and a Glass Pin.', firebug: 'A Magma Ball and a Fire Pin. Only 1 token.', highroller: 'A Money Ball, Interest Rate and 8 tokens.', minimal: 'Seven pins, two of them iron.', pocket: 'Five balls. Room for only 4 permanent cards, and frames pay 1 token less.', trio: 'Never more than 3 balls. Every throw pays x1.75 Power.', nopacks: 'No packs in the shop. A ball and a card stand there instead, and everything costs 1 less.', collector: 'Room for 6 permanent cards, but never more than 4 balls.' };
const LESSON = (g) => CARD[g.id].name.replace(' Lesson', '').toLowerCase();
// The same gift in a few words, for the Skip key and the message after it.
export const giftWords = (g) => ({ tokens: () => `${g.n} tokens`, card: () => CARD[g.id].name, ball: () => BALL[g.id].name, calm: () => 'no boss trick', shop: () => 'a free shop', rolls: () => `${g.n} free rerolls`, lesson: () => `${g.n} ${LESSON(g)} lessons` })[g.kind]();
export const giftText = (g) => ({ tokens: () => `You got ${g.n} tokens`, card: () => `${CARD[g.id].name} is yours`, ball: () => `A ${BALL[g.id].name} joins you against the next boss`, calm: () => 'The next boss has lost its trick', shop: () => 'Everything in your next shop is free', rolls: () => `Your next shop has ${g.n} free rerolls`, lesson: () => `Your ${LESSON(g)} pay went up ${g.n} levels` })[g.kind]();

export function logo() { const ch = (t) => [...t].map((c) => `<span class="ch">${c}</span>`).join(''); const n = el('h1', 'logo', `<div class="ln l1">${ch('R')}<span class="o"><img src="assets/art/cut-ball-magma.webp" alt=""></span>${ch('gue')}</div><div class="ln l2">${ch('Lane')}</div>`); n.setAttribute('aria-label', 'Rogue Lane'); return n; }

export function title({ play, collection, settings }) {
  const n = el('div'); n.id = 'title'; const bar = el('div', 'menubar'); n.append(logo(), bar); bar.append(key('sky', `${icon('gear')}Settings`, click(settings)), key('go big', 'Play', play), key('mint', `${icon('cards')}Collection`, click(collection))); return n;
}

// `fail` is what the last run came to, shown on top when the player has just lost.
export function newRun(profile, { start, resume, daily, back, fail }) {
  const n = el('div', 'sheet newrun'); let tab = profile.save ? 'cont' : 'new', bag = Math.max(0, STARTERS.findIndex((s) => s.id === profile.starter)), lvl = Math.min(profile.level ?? 0, 3);
  const open = (s) => profile.unlockAll || profile.played >= s.need, lvOpen = (i) => profile.unlockAll || i <= (profile.maxLevel ?? 0);
  const draw = (dir = 0) => {
    n.innerHTML = `${fail ? failStrip(fail, profile) : ''}<div class="tabs" role="tablist"></div><div class="body"></div>`; const tabs = n.querySelector('.tabs'), body = n.lastChild; for (const [id, t] of [['new', 'New run'], ['cont', 'Continue'], ['day', "Today's lane"]]) { const b = el('button', '', t); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', tab === id); b.disabled = id === 'cont' && !profile.save; b.onclick = click(() => { tab = id; draw(); }); tabs.append(b); }
    const go = el('div', 'go');
    if (tab === 'new') {
      const s = STARTERS[bag], ok = open(s), L = LEVELS[lvl], c = el('div', 'carousel'), mid = el('div', `bagcard ${ok ? '' : 'locked'}`, `<img src="${art('bag', s.id)}" alt="">${ok ? '' : `<div class="pad">${icon('lock')}</div>`}<div><h3>${s.name}</h3><p>${ok ? BAG[s.id] : `Clear ${s.need} frames to unlock. ${profile.played} so far.`}</p>${ok ? `<p class="home">Home alley: ${ARENA[s.home].name}</p>` : ''}</div>`);
      const turn = (d) => click(() => { bag = (bag + d + STARTERS.length) % STARTERS.length; draw(d); }), p = key('go', icon('left'), turn(-1)), q = key('go', icon('right'), turn(1)); p.setAttribute('aria-label', 'Previous bag'); q.setAttribute('aria-label', 'Next bag'); c.append(p, mid, q); body.append(c, el('div', 'dots', STARTERS.map((_, i) => `<i class="${i === bag ? 'on' : ''}"></i>`).join('')));
      const lo = lvOpen(lvl), lv = el('div', 'level'), a = key('sun sq', icon('left'), click(() => { lvl--; draw(); })), z = key('sun sq', icon('right'), click(() => { lvl++; draw(); })); a.disabled = lvl === 0; z.disabled = lvl === LEVELS.length - 1; a.setAttribute('aria-label', 'Easier'); z.setAttribute('aria-label', 'Harder'); lv.append(a, el('div', '', `<b>${L.name}</b><span>${lo ? L.text : `Beat ${LEVELS[lvl - 1].name} to unlock`}</span>`), z); body.append(lv);
      const b = key('go big', 'Play', click(() => { profile.starter = s.id; profile.level = lvl; start(s.id, lvl); })); b.disabled = !ok || !lo; go.append(b); if (dir) mid.animate([{ transform: `translateX(${dir * 70}px) rotate(${dir * 4}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.2,1.4,.4,1)' });
    } else if (tab === 'cont') { const r = profile.save.run, i = r.f; body.append(el('div', 'bagcard', `<img src="${i.boss ? art('boss', i.boss) : art('bag', r.starter)}" alt=""><div><h3>Round ${r.round}, frame ${r.frame + 1}</h3><p>${r.tokens} tokens, ${r.cards.length} permanent card${r.cards.length === 1 ? '' : 's'}, ${r.cleared} frame${r.cleared === 1 ? '' : 's'} cleared.</p></div>`)); go.append(key('go big', 'Continue', click(resume))); }
    else { body.append(el('div', 'bagcard', `<img src="${art('arena', 'casino')}" alt=""><div><h3>${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}</h3><p>Everyone gets the same bosses and the same shop today.</p></div>`)); go.append(key('go big', 'Play', click(daily))); }
    n.append(go, key('sun back', 'Back', click(back)));
  }; draw(); return n;
}

const failStrip = (r, profile) => `<div class="fail"><div><b>Failed</b><span>${r.round > ROUNDS ? `Overtime ${r.round - ROUNDS}` : `Round ${r.round}`}, frame ${r.frame + 1}</span></div><div><b>${num(r.f.score)}</b><span>You needed ${num(r.f.target)}</span></div><div><b>${r.cleared}</b><span>${r.cleared && r.cleared >= profile.bestFrames ? 'Frames beaten, your best yet' : `Frames beaten, record ${profile.bestFrames}`}</span></div></div>`;

// Three doors: the alley you bowl this round in. Each shows the room, its one rule and who waits in the four frames.
export function alleys(run, sel, look, go) {
  const sizes = ladder(run.round), n = el('div', 'alleys', '<h2>Pick an alley</h2><div class="doors"></div>'), box = n.lastChild; run.offer.forEach((o, i) => {
    const a = ARENA[o.arena], [c1, c2, t] = LOOK[a.id], top = BOSS[o.bosses[3]], z = PRIZES[a.prize], pay = `<span class="extra h${a.hard}">${HARD[a.hard]}</span>`, d = el('button', 'door', `<span class="ph"><img src="${art('arena', a.id)}" alt=""><i class="sh"></i>${pay}</span><span class="mq"><b style="--n:${a.name.length}">${a.name}</b></span><span class="ru">${[a.lane, a.plus].filter(Boolean).map((x) => `<span>${x}</span>`).join('')}</span><span class="pz">${z.tokens ? '<i class="coin"></i>' : `<img src="${art('pack', z.pack === 'champion' ? 'lucky' : z.pack)}" alt="">`}<span><small>Prize for all four frames</small>${z.name}</span></span><span class="fr">${o.bosses.map((b, k) => (b ? `<i class="z${sizes[k]}" title="Frame ${k + 1}: ${BOSS[b].name}, ${SIZES[sizes[k]].toLowerCase()}" style="--boss:${BOSS[b].color}"><img src="${art('boss', b)}" alt=""></i>` : `<i class="none" title="Frame ${k + 1}: no boss"></i>`)).join('')}</span><span class="wh"><small>${SIZES[sizes[3]]}</small>${top.name.replace(/^The /, '')}</span>`);
    d.type = 'button'; d.style.cssText = `--a:${c1};--b:${c2};--t:${t}`; d.setAttribute('aria-label', `${a.name}. ${a.text} Last frame: ${top.name}. ${HARD[a.hard]}. Prize: ${z.name}.`); if (i === sel) d.classList.add('sel'); d.onclick = () => (d.classList.contains('sel') && d.dataset.seen ? go() : look(i, d), d.dataset.seen = 1); d.onpointerenter = () => snd.hover(); box.append(d);
    d.animate([{ transform: 'translateY(-115vh) rotate(4deg)' }, { transform: 'translateY(10px) rotate(-1.5deg)', offset: 0.7 }, { transform: 'none' }], { duration: 560, delay: i * 110, fill: 'backwards', easing: 'cubic-bezier(.2,.9,.4,1)' }); d.querySelector('.sh').animate([{ transform: 'none' }, { transform: 'translateY(-101%)' }], { duration: 420, delay: 620 + i * 130, fill: 'both', easing: 'cubic-bezier(.5,0,.3,1)' });
  }); n.append(key('go big', 'Bowl here', go)); return n;
}

// What a frame without a boss gives you if you pass it.
export const giftHtml = (g) => ({ tokens: () => `<i class="coin"></i><b>${g.n} tokens</b>`, card: () => `<img src="${art('card', g.id)}" alt=""><b>${CARD[g.id].name}</b>`, ball: () => `<img src="${art('cut-ball', g.id)}" alt=""><b>${BALL[g.id].name}<small>for the next boss</small></b>`, calm: () => `${icon('shield')}<b>No boss trick<small>for the whole next boss</small></b>`, shop: () => `${icon('tag')}<b>Free shop<small>everything in the next one</small></b>`, rolls: () => `${icon('reroll')}<b>${g.n} free rerolls<small>in the next shop</small></b>`, lesson: () => `<img src="${art('card', g.id)}" alt=""><b>${CARD[g.id].name}<small>${g.n} levels at once</small></b>` })[g.kind]();
// What stands on each lane of the frame screen (see render/board.js).
export const lanes = (run) => [0, 1, 2, 3].map((i) => { const f = run.info(i), b = f.boss && BOSS[f.boss], passed = run.passed.includes(i), done = i < run.frame; return { name: b ? b.name.replace(/^The /, '') : 'No boss', small: passed ? 'Skipped' : done ? 'Beaten' : b ? SIZES[f.size] : `Frame ${i + 1}`, score: num(f.target), color: b ? b.color : '#3b7be0', boss: f.boss || null, size: f.size, done, passed, rack: { ...run.rack } }; });
// Its page layer: a place to point at on every lane, a few words in front of the one you point at, and the keys on the lane you are about to play.
export function board(run, point, bowl, skip) {
  const n = el('div', 'lanes'); lanes(run).forEach((l, i) => {
    const f = run.info(i), b = f.boss && BOSS[f.boss], g = !b && i >= run.frame && run.gifts[i], hit = el('button', 'hit'), foot = el('div', `foot ${i === run.frame ? 'now' : ''}`); hit.setAttribute('aria-label', `${l.small}, ${l.name}, score at least ${l.score}`); hit.onpointerenter = hit.onfocus = () => point(i); hit.onclick = () => point(i); n.append(hit);
    if (!l.done) foot.innerHTML = `<div class="say">${b ? `<p>${b.text}${b.bad ? ` <em>${b.bad}</em>` : ''}</p>` : g ? `<span class="gift"><small>Skip it and get</small><span>${giftHtml(g)}</span></span>` : ''}<div class="pays">Pays <b>${f.pay}</b> <i class="coin"></i></div></div>`;
    if (i === run.frame) { const k = el('div', 'keys'); k.append(key('go', 'Bowl', bowl)); if (g) { const q = key('sky skip', `Skip<small>get ${giftWords(g)}</small>`, () => skip(q)); k.append(q); } foot.append(k); } n.append(foot);
  }); return n;
}

export function cash(head, lines) {
  const sum = lines.reduce((a, l) => a + l.n, 0), n = el('div', 'sheet', `<h2>${head}</h2><ul class="pay">${lines.map((l) => `<li style="opacity:0"><span>${l.label}</span><span class="cs">${l.n > 12 ? `${l.n} <i class="coin"></i>` : coins(l.n)}</span></li>`).join('')}</ul><div class="row"></div>`);
  const b = key('sun big', `Cash out ${sum} <i class="coin"></i>`); n.querySelector('.row').append(b); return { n, b, items: [...n.querySelectorAll('li')] };
}

export function end(head, line, run, profile, keys) {
  const s = (a, b) => `<div><b>${a}</b>${b}</div>`, n = el('div', 'sheet', `<h2>${head}</h2><p>${line}</p><div class="stats">${s(num(run.best), `best throw${run.bestCall ? `, a ${CALLS[run.bestCall].name.toLowerCase()}` : ''}`)}${s(run.cleared, `frame${run.cleared === 1 ? '' : 's'} beaten, record ${profile.bestFrames}`)}${s(num(run.total), 'points in all')}${s(`${run.round}-${Math.min(4, run.frame + 1)}`, 'round and frame reached')}</div><div class="row"></div>`); for (const [t, c, f] of keys) n.querySelector('.row').append(key(c, t, click(f))); return n;
}

export function sheet(head, body, keys) { const n = el('div', 'sheet', `<h2>${head}</h2>${body}<div class="row"></div>`); for (const [t, c, f] of keys) n.querySelector('.row').append(key(c, t, click(f))); return n; }
export const howTo = (back) => { const c = (i, t) => `<div><img src="assets/art/${i}.webp" alt="">${t}</div>`; return sheet('How to play', `<div class="how">${c('card-precision', 'Slide to place your ball. Pull back, aim, and let go.')}${c('card-combo', 'Your score is Pinfall times Power. Pins that hit pins add Power.')}${c('pin-gold', 'Special pins multiply your Power when they fall. The last to fall counts most.')}${c('pack-lucky', 'Beat the score, get tokens, and spend them in the Pro Shop.')}</div>`, [['Got it', 'go', back]]); };

export function collection(profile, back) {
  const n = el('div', 'sheet collect', '<div class="tabs"></div><div class="grid"></div>'), grid = n.lastChild, all = { Cards: CARDS.map((d) => ['card', d]), Balls: BALLS.map((d) => ['ball', d]), Pins: PINS.map((d) => ['pin', d]), Bosses: BOSSES.map((d) => ['boss', d]) }, seen = profile.seen ?? {}, has = (t, d) => profile.unlockAll || seen[t + d.id];
  const show = (tab) => { n.firstChild.innerHTML = ''; for (const t of Object.keys(all)) { const b = el('button', '', `${t} ${all[t].filter(([k, d]) => has(k, d)).length}/${all[t].length}`); b.setAttribute('aria-selected', t === tab); b.onclick = click(() => show(t)); n.firstChild.append(b); }
    grid.innerHTML = ''; grid.scrollTop = 0; for (const [t, d] of all[tab]) { const ok = has(t, d), c = el('div', `${cardClass(t, d)} ${ok ? '' : 'unk'}`); c.tabIndex = 0; c.innerHTML = `<div class="inner"><div class="face">${!ok ? `<img class="pic" src="${art(t, d.id)}" alt=""><div class="fx"><b>?</b><i>Not found yet</i></div>` : t === 'boss' ? `<img class="pic" src="${art('boss', d.id)}" alt=""><div class="nm">${d.name.replace(/^The /, '')}</div><div class="fx"><i>${d.text}</i></div><div class="tx">${{ small: 'Small boss, also met in a tiny version.', big: 'Big boss.', final: 'Final boss.' }[d.kind]} ${d.bad ?? ''}</div>` : faceHtml(t, d.id)}</div></div>`; grid.append(c); } };
  show('Cards'); n.append(key('sun', 'Back', click(back))); return n;
}

// Choose which spot a pin goes on. Nothing covers the rack here: it is the whole screen.
export function place(run, name, hint, { pick, cancel }) {
  const five = !!run.rack[13], last = run.lastOrder ?? [], n = document.createDocumentFragment(), deck = el('div', 'deck'); n.append(el('h2', '', `Put your ${name} on a spot`), el('p', '', hint ?? ''), deck, key('calm', 'Cancel', click(cancel)));
  for (const s of Object.keys(run.rack).map(Number)) { const [x, y] = deckAt(s, five), b = el('button', '', `<img src="${art('cut-pin', run.rack[s])}" alt="">${last.includes(s) ? `<span class="ord">${last.indexOf(s) + 1}</span>` : ''}`); b.style.left = `${x * 100}%`; b.style.top = `${y * 100 - 4}%`; b.style.zIndex = Math.round(y * 100); b.dataset.s = s; b.setAttribute('aria-label', `Spot ${s}, now ${run.rack[s]}`); b.onclick = () => pick(s); deck.append(b); }
  return n;
}
