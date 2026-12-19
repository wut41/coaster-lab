// ---- 10.2 PACING SCORE: "is this coaster fun to ride?", not just "does it pass the check?"
// The ✓ Check only says a coaster is safe-to-simulate (no stall, no kinks, G inside limits). That makes a coaster legal,
// not good. This module reads the numbers the inspector already computed (the simulated lap's speed trace and the list
// of ride elements) and scores the *shape of the ride*. It is read-only: it never builds a track or changes a design.
//
//   pace10(r)  → { score 0-100, pen, parts }   r = the result of inspect(design)
//   paceOf10(D) → the same, for a design
//
// What a good ride looks like (all measured between the top of the lift and the start of the brake run):
//   · it keeps moving       (little time spent crawling)             → parts.slow
//   · something happens often (no long empty stretch)                 → parts.gap   (seconds of the longest quiet stretch)
//   · it ends with a bang   (an element in the last third)            → parts.finale
//   · it is not one trick   (different kinds of elements, no 3-in-a-row of the same) → parts.variety, parts.repeat
//   · the last third still has speed (it does not coast home)         → parts.late
//   · it is a real ride     (at least 5 elements; anti-gaming)         → parts.w
// These are SIMULATED, game-design estimates. They are tuned against the 12 hand-built 10.0 rides, not against any real ride.
const PACE10 = { slowFrac: .30, slowMin: 3, slowAllow: .04, gapMin: 8, gapShare: .16, lateV: .38 };
function paceKind10(name) { return String(name || '').replace(/\s*\(.*\)\s*$/, '').replace(/\s+\d+$/, '').toLowerCase() }
// weight of an element for pacing (0 = not an "event": station, lift, brake run, tunnel)
function paceW10(e) {
  const n = String(e.name || ''), l = n.toLowerCase();
  if (/station|lift hill|top-hat climb|brake run|tunnel/.test(l) || /\((brake run|before lift)\)/.test(l)) return 0;
  if (/flat turn/.test(l)) return .5;
  if (/speed hill/.test(l)) return .7;
  return 1;
}
function pace10(r, goal) {
  if (!r || !r.c || !r.tr) return { score: 0, pen: 500, parts: { none: 1 } };
  const c = r.c, tr = r.tr, P = Object.assign({}, PACE10, goal && goal.paceCfg), parts = {};
  const kc = trIdx(tr.s, c.sCrest), kb = trIdx(tr.s, c.L - c.BR), t0 = tr.t[kc], t1 = tr.t[kb], span = t1 - t0;
  if (!(span > 8) || !(kb > kc + 3)) return { score: 0, pen: 500, parts: { short: 1 } };
  let pen = 0;
  // 1. crawling: time spent far below top speed after the crest
  const vref = Math.max(P.slowMin, P.slowFrac * tr.vmax); let slow = 0;
  for (let k = kc + 1; k <= kb; k++) if (tr.v[k] < vref) slow += tr.t[k] - tr.t[k - 1];
  parts.slow = +(slow / span).toFixed(3); pen += Math.max(0, parts.slow - P.slowAllow) * 500;
  // 2. the events of the ride, placed on the clock
  const EL = elementsOf(c, tr).E || [], ev = [];
  for (const e of EL) { const w = paceW10(e); if (!w) continue; const t = tr.t[trIdx(tr.s, e.s)]; if (t >= t0 - 1 && t <= t1) ev.push({ t: Math.max(t0, t), w, kind: paceKind10(e.name) }) }
  ev.sort((a, b) => a.t - b.t); parts.events = ev.length; parts.span = +span.toFixed(1); parts.w = +ev.reduce((a, e) => a + e.w, 0).toFixed(1);
  // 2b. not a trivial ride: fewer than 5 real elements is penalised hard (stops a search from "winning" by shrinking the ride; the smallest hand-built ride has 5)
  pen += Math.max(0, 5 - parts.w) * 70;
  // 3. longest quiet stretch
  const ts = [t0, ...ev.map(e => e.t), t1]; let gap = 0; for (let i = 1; i < ts.length; i++) gap = Math.max(gap, ts[i] - ts[i - 1]);
  const allow = Math.max(P.gapMin, P.gapShare * span); parts.gap = +gap.toFixed(1); pen += Math.max(0, gap - allow) * 16;
  // 4. a finale: something in the last third of the ride
  const fin = ev.filter(e => e.t >= t0 + .67 * span).reduce((a, e) => a + e.w, 0); parts.finale = +fin.toFixed(1); if (fin < .5) pen += 130;
  // 5. variety and repeats
  const kinds = new Set(ev.map(e => e.kind)), need = Math.min(4, Math.ceil(ev.length * .6)); parts.variety = kinds.size; pen += Math.max(0, need - kinds.size) * 55;
  let run = 1, rep = 0; for (let i = 1; i < ev.length; i++) { if (ev[i].kind === ev[i - 1].kind) { run++; if (run >= 3) rep++ } else run = 1 } parts.repeat = rep; pen += rep * 60;
  // 6. still moving in the last third
  const kl = trIdx(tr.s, tr.s[kc] + .67 * (tr.s[kb] - tr.s[kc])), vl = tr.v[kl] / Math.max(1, tr.vmax); parts.late = +vl.toFixed(2); pen += Math.max(0, P.lateV - vl) * 300;
  pen = Math.round(pen);
  return { score: Math.round(Math.max(0, Math.min(100, 100 - pen / 4))), pen, parts };
}
function paceOf10(D_) { return pace10(inspect(D_)) }
// Generate tunes for pacing too (goal.pace). The switch lets the benchmark compare "off" and "on" inside ONE build, on one machine.
for (const k in GGOAL10) GGOAL10[k].pace = 1;
Object.assign(DBG10, {
  paceTune: on => { for (const k in GGOAL10) GGOAL10[k].pace = on ? 1 : 0; return !!on },
  paceOf: (els, name) => paceOf10(mkD(name || 'Pace', els)),
  genPace: () => GEN10.res.map(e => paceOf10(clone(e.D))),
  handPace: () => DBG10.rides().filter(r => DBG10.design(r.key)).map(r => { const o = paceOf10(mkD(r.name, DBG10.design(r.key))); return { name: r.name, style: r.style, score: o.score, pen: o.pen, parts: o.parts } })
});
