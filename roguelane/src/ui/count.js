// How a throw is counted up, step by step: first everything that adds Pinfall, then every change of Power. Bonuses from the same card or from the pins go in together, as long as nothing multiplied in between.
const names = (l) => { const s = [...new Set(l)]; return s.length > 2 ? 'Bonuses' : s.join(' and '); };
export function countSteps(entries, from, { max = 7 } = {}) {
  const base = [], ops = []; let P = 0, M = 1;
  entries.forEach((e, i) => {
    P = e.P; if (i >= from && e.dP) base.push({ add: e.dP, P: e.P, label: e.label, src: e.src, uid: e.uid, at: e.at });
    const x = e.xM !== undefined && e.xM !== 1 ? e.xM : 0, o = { src: e.src, uid: e.uid, at: e.at }; if (!x && !e.dM) return;
    if (e.dM) { let same = null; for (let k = ops.length - 1; k >= 0 && !ops[k].x; k--) if (ops[k].src === e.src && ops[k].uid === e.uid) { same = ops[k]; break; } if (same) { same.add += e.dM; same.at = e.at ?? same.at; } else ops.push({ ...o, add: e.dM, label: e.src === 'pin' && !x ? 'Chained pins' : e.label }); }
    if (x) ops.push({ ...o, x, label: e.label });
  });
  const steps = ops.map((o) => { const was = M; M = o.x ? M * o.x : M + o.add; return { ...o, was, M, all: [o.label] }; });
  // too many to follow: neighbours that change the least are thrown in together
  while (steps.length > max) { let k = 0, best = Infinity; for (let i = 0; i < steps.length - 1; i++) { const r = Math.abs(Math.log((steps[i + 1].M || 1) / (steps[i].was || 1))); if (r < best) { best = r; k = i; } } const [a, b] = steps.slice(k, k + 2); steps.splice(k, 2, { ...b, was: a.was, all: [...a.all, ...b.all], ...(!a.x && !b.x ? { add: a.add + b.add } : { add: undefined, x: b.M / (a.was || 1) }) }); }
  for (const s of steps) { s.label = names(s.all); if (s.x) s.x = +s.x.toFixed(2); }
  while (base.length > 4) { const b = base.pop(), a = base.pop(); base.push({ ...b, add: a.add + b.add, label: names([a.label, b.label]) }); }
  return { base, power: steps, P, M: entries.at(-1)?.M ?? 1, flat: entries.reduce((s, e) => s + (e.flat ?? 0), 0) };
}
