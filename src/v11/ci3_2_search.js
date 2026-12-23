// ---- SEARCH: an optimiser that learns which numbers of this coaster matter -------------------------------------------------
// The 10.25 tuner nudges random sliders and chases stand-in goals. This one scores every try with the Coach score itself (unrounded),
// gives every slider its own step size that grows when it helps and shrinks when it does not, and tries the sliders that paid off
// most often. A little randomness lets it walk out of dead ends. Same limits as the sliders in the builder, same full check.
const CI3W = { nan: 4000, outside: 30, under: 220, tall: 60, cross: 260, near: 60, kink: 900, stall: 900, nolap: 2500, noenergy: 3000, short: 900, long: 6, twist: 80, hot: 12, fast: 30, gpos: 70, gneg: 90, glat: 80 };
function raw3(S) {
  const wf = .42 - .1 * clamp((45 - S.thrill) / 25, 0, 1) * (S.inv === 0 ? 1 : 0);
  return wf * S.fun + (.62 - wf) * S.comfort + .22 * S.variety + .16 * S.pace + .6 - .3 * Math.min(S.warn, 5) - Math.max(0, S.inten * 10 - 88) / 12;
}
// budgets count thinking time only (CI3.tk), not the frames drawn in between, so a slow screen does not mean a worse coaster
function ev3(Dx) { const t = performance.now(); try { return ev3x(Dx) } finally { CI3.ev++; CI3.tk += performance.now() - t } }
function ev3x(Dx) {
  let r, S = null, pen = 0; const hot = new Set(); try { r = inspect(Dx); S = sc25(r, Dx) } catch (e) { return { S: null, r: null, crit: 99, warn: 0, pen: 1e7, hot } }
  for (const i of r.issues) { if (i.sev !== 'crit' && i.sev !== 'warn') continue; (i.secs || []).forEach(k => hot.add(k)); const val = i.code === 'long' ? Math.max(1, (r.g.len - 950) / 6) : isFinite(i.val) ? Math.abs(i.val) : 1; pen += (i.sev === 'crit' ? 1000 : 100) + (CI3W[i.code] != null ? CI3W[i.code] : 100) * Math.min(40, val) }
  return { S, r, crit: crits(r), warn: warns(r), pen: S ? pen : pen + 1e6, hot };
}
// what "better" means for each focus. Always on top of the Coach score, never instead of it.
const FOCUS3 = {
  all: ['🎯', 'Balanced', () => 0], thrill: ['🔥', 'Thrill', S => S.fun * 22], comfort: ['😌', 'Comfort', S => S.comfort * 48 - Math.max(0, S.gMax - 4) * 12], air: ['🪂', 'Airtime', S => Math.min(S.air, 7) * 26],
  family: ['🧸', 'Family', S => S.comfort * 22 - S.inv * 60 - Math.max(0, S.gMax - 3) * 45 - Math.max(0, S.h - 20) * 3], story: ['🎬', 'Pacing', (S, e, Dx) => { const R = read3(e.r, Dx); return R ? R.arcSc * 24 : 0 }]
};
// the cost of a design: must-fix problems first, then the score, with a soft wall in front of forces riders dislike
function cost3(e, Dx, focus, goals) {
  if (!e.S) return e.pen + 1e6; const S = e.S; let c = -100 * raw3(S) + (e.crit ? 4000 + e.pen : 0) + e.warn * 40 + Math.max(0, S.gMax - 4.8) * 60 + Math.max(0, S.lat - 1.4) * 70;
  // the score alone can be pushed up by a wild but rough ride; the search may not buy points that way
  c += Math.max(0, (focus === 'thrill' ? 4.5 : 6.2) - S.comfort) * 45;
  if (focus && FOCUS3[focus]) c -= FOCUS3[focus][2](S, e, Dx); if (goals) for (const g of goals) c += goalGap3(g, S) * 900; return c;
}
// lock(e, key, k) -> true = leave alone, [lo, hi] = stay inside, else free
async function opt3(D0, o) {
  const R = rng10(o.seed || 7), cost = o.cost, start = o.start || ev3(D0); const tk0 = CI3.tk; let cur = clone(D0), ce = start, cc = cost(ce, cur), best = cur, be = ce, bc = cc, slice = CI3.slice || 40, sl = performance.now(), i = 0, since = 0; const vs = [];
  cur.els.forEach((e, k) => { if (!ET[e.t]) return; for (const q of ET[e.t].ps) { if (q.ch || q.bool || !isFinite(+e.p[q.k])) continue; const l = o.lock ? o.lock(e, q.k, k) : false; if (l === true) continue; const lo = Array.isArray(l) ? Math.max(q.mn, l[0]) : q.mn, hi = Array.isArray(l) ? Math.min(q.mx, l[1]) : q.mx; if (hi - lo < q.st * .5) continue; vs.push({ k, q, lo, hi, w: 1, st: .16, sp: Math.min(hi - lo, q.ts || q.mx - q.mn) }) } });
  if (!vs.length) return { D: best, e: be, c: bc, n: 0 }; const ms = o.ms || 3000, T0 = o.heat == null ? 14 : o.heat; let W = vs.length;
  for (;; i++) {
    const used = CI3.tk - tk0, f = o.iters ? i / o.iters : used / ms; if (f >= 1 || used > ms) break; if (o.done && o.done(be, bc)) break; if (o.stop && o.stop()) break;
    const m = R() < .5 ? 1 : R() < .6 ? 2 : 3, C = clone(cur), pick = [];
    for (let j = 0; j < m; j++) {
      let v_ = null; if (ce.hot.size && R() < .4) { const h = vs.filter(x => ce.hot.has(x.k) || ce.hot.has(x.k + 1)); if (h.length) v_ = h[Math.floor(R() * h.length)] }
      if (!v_) { let x = R() * W; for (const y of vs) { x -= y.w; if (x <= 0) { v_ = y; break } } v_ = v_ || vs[vs.length - 1] }
      const a = +C.els[v_.k].p[v_.q.k]; let d = (R() + R() - 1) * 1.6 * v_.st * v_.sp * (ce.crit ? 1.5 : 1); if (v_.dir && R() < .6) d = Math.abs(d) * v_.dir; if (Math.abs(d) < v_.q.st) d = Math.sign(d || 1) * v_.q.st; C.els[v_.k].p[v_.q.k] = clampP(v_.q, clamp(a + d, v_.lo, v_.hi)); pick.push([v_, Math.sign(d)]);
    }
    const e = ev3(C), c = cost(e, C), temp = T0 * (1 - f) * (1 - f), good = c < cc - .02;
    for (const [v_, s_] of pick) { W -= v_.w; if (good) { v_.w = Math.min(8, v_.w * 1.5 + .3); v_.st = Math.min(.5, v_.st * 1.35); v_.dir = s_ } else { v_.w = Math.max(.25, v_.w * .93); v_.st = Math.max(.012, v_.st * .94); if (v_.dir === s_) v_.dir = 0 } W += v_.w }
    if (c <= cc || (temp > 0 && R() < Math.exp((cc - c) / temp))) { cur = C; ce = e; cc = c } if (c < bc - .02) { best = C; be = e; bc = c; since = 0 } else if (++since > 70 + vs.length * 2) { cur = best; ce = be; cc = bc; since = 0; for (const v_ of vs) { v_.st = Math.max(v_.st, .1); v_.dir = 0 } }
    if (performance.now() - sl > slice) { if (o.prog) o.prog(f, be); const w0 = performance.now(); await yield86(); sl = performance.now(); slice = clamp((sl - w0) * 1.6, 40, 130) }
  }
  CI3.slice = slice; return { D: best, e: be, c: bc, n: i };
}
// how far a number may drift from what the builder chose, plus everything in "keep"
function lock3(D0, rf, extra) {
  const orig = {}; D0.els.forEach(e => { orig[e.id] = e.p });
  return (e, key, k) => {
    if (CI3.keep.has(e.id)) return true; if (k === 0 && (key === 'len' || key === 'dir0')) return true; const x = extra && extra(e, key, k); if (x) return x; if (e.t === 'free') return true;
    const p0 = orig[e.id], q = specOf(e.t, key); if (!p0 || !q || !isFinite(+p0[key])) return false; const sp = (q.ts || q.mx - q.mn) * rf * (key === 'sx' || key === 'sz' ? 3 : 1); return [+p0[key] - sp, +p0[key] + sp] };
}
const speedAt3 = (r, k) => { const R = r && r.tr && r.tr.done && r.c && r.c.def.secF; if (!R || k < 1) return k < 1 ? 4 : 14; const f = R[Math.min(k, R.length) - 1]; return f ? r.tr.v[trIdx(r.tr.s, f[1] * r.c.L)] : 14 };
// ---- layout moves: the changes a ride designer would try --------------------------------------------------------------------
function moves3(Dx, e, focus, added) {
  const S = e.S, R = read3(e.r, Dx), E = Dx.els, out = [], n = E.length; if (!S || !R) return out; const wood = S.mat === 'wood', fam = focus === 'family' || (focus === 'all' && S.family && S.h < 18), cnt = S.cnt, fd = Math.max(1, firstDrop25(E) + 1);
  const bigger = E.filter(x => FLIP3.has(x.t)).length < 6, kinds = ['airtime', 'helix'].concat(fam ? ['hill', 'turn'] : ['overbank'], wood || fam ? [] : ['zerog', 'corkscrew', 'loop', 'barrel', 'immelmann', 'diveloop'].filter(t => bigger && speedAt3(e.r, fd) > (t === 'loop' || t === 'immelmann' || t === 'diveloop' ? 15 : 12)));
  const spots = new Set([fd, n]); if (R.dull) { const p = R.ps.findIndex(x => x.s1 >= (R.dull.s0 + R.dull.s1) / 2); if (p > 0 && p < n) spots.add(p + 1) } if (n - fd > 2) spots.add(Math.round((fd + n) / 2)); if (n - fd > 5) { spots.add(Math.round(fd + (n - fd) * .28)); spots.add(Math.round(fd + (n - fd) * .75)) }
  const at = [...spots].filter(p => p >= fd && p <= n), put = (t, p, C) => { const x = newPiece25(t, speedAt3(e.r, p), dirNear25(C.els, p - 1)); C.els.splice(p, 0, x); return x }, w = x => (cnt[x] ? 1 : 0);
  if (n < maxSec81() - 1 && added > 0) for (const t of kinds.sort((a, b) => w(a) - w(b))) for (const p of at) out.push({ cost: w(t) + (t === 'airtime' ? 0 : .3), add: 1, txt: 'Added ' + aN25(nameOf25(t)) + ' after piece ' + p, cat: FLIP3.has(t) ? 'flip' : t === 'airtime' ? 'air' : 'shape', f: C => put(t, p, C) });
  // swap the weakest pieces for something the ride does not have yet
  const weak = R.ps.filter(p => p.graded && p.k > 0 && !CI3.keep.has(E[p.k].id)).sort((a, b) => a.sc - b.sc).slice(0, 2);
  for (const p of weak) for (const t of kinds.filter(t => t !== p.t && !w(t)).slice(0, 4)) out.push({ cost: .8, add: 0, txt: 'Swapped ' + pName3(Dx, p.k) + ' for ' + aN25(nameOf25(t)), cat: 'swap', f: C => { C.els.splice(p.k, 1); put(t, p.k, C) } });
  E.forEach((x, k) => { if (k > fd - 1 && (x.t === 'straight' || (x.t === 'hill' && R.ps[k] && R.ps[k].sc < 5)) && !CI3.keep.has(x.id)) { out.push({ cost: .4, add: 0, txt: 'Took out ' + pName3(Dx, k), cat: 'trim', f: C => { C.els.splice(k, 1) } }); if (x.t === 'straight') out.push({ cost: .2, add: 0, txt: 'Turned ' + pName3(Dx, k) + ' into an airtime hill', cat: 'air', f: C => { C.els.splice(k, 1); put('airtime', k, C) } }) }
    if (x.t === 'turn' && k >= fd) out.push({ cost: 1.2, add: 0, txt: 'Flipped the direction of ' + pName3(Dx, k), cat: 'shape', f: C => { C.els[k].p.dir = x.p.dir === 'L' ? 'R' : 'L' } }) });
  for (const m of out) m.cost -= (CI3.pref[m.cat] || 0) * .15; return out.sort((a, b) => a.cost - b.cost);
}
// what changed between two designs, in words
function diff3(A, B, max = 6) {
  const a = new Map(A.els.map((e, k) => [e.id, [e, k]])), b = new Map(B.els.map((e, k) => [e.id, [e, k]])), out = [], fm = (q, x) => q.ch ? (q.ch.find(c => c[0] === x) || [0, x])[1].replace(/^\S+ /, '').toLowerCase() : q.u === 'm' ? (imp ? Math.round(x * FT) + ' ft' : f1_3(x).replace('.0', '') + ' m') : q.u === 'm/s' ? fV(x) : q.pct ? Math.round(x * 100) + '%' : (Math.round(x * 100) / 100) + q.u;
  B.els.forEach((e, k) => { if (!a.has(e.id)) out.push({ w: 99, t: 'New: ' + pName3(B, k) }) }); A.els.forEach((e, k) => { if (!b.has(e.id)) out.push({ w: 98, t: 'Gone: ' + pName3(A, k) }) });
  B.els.forEach((e, k) => { const x = a.get(e.id); if (!x || !ET[e.t] || x[0].t !== e.t) return; for (const q of ET[e.t].ps) { if (q.adv || q.k === 'sx' || q.k === 'sz') continue; const u = x[0].p[q.k], z = e.p[q.k]; if (u === z || (!q.ch && Math.abs(u - z) < q.st * .9)) continue; const f = q.ch ? 1 : Math.abs(z - u) / (q.ts || q.mx - q.mn); if (f < .02) continue; out.push({ w: f, t: cap3(pName3(B, k)) + ': ' + q.l.toLowerCase() + ' ' + fm(q, u) + ' → ' + fm(q, z) }) } });
  out.sort((p, q) => q.w - p.w); const l = out.slice(0, max).map(x => x.t); if (out.length > max) l.push('and ' + plural80(out.length - max, 'smaller tweak')); return l;
}
// ---- 🚀 Improve it for me -------------------------------------------------------------------------------------------------
const CIB3 = { light: { ms: 9000, add: 1, deep: 1, beam: 1, label: '⚡ Light' }, mid: { ms: 16000, add: 2, deep: 2, beam: 2, label: '🧠 Smart search' }, pro: { ms: 32000, add: 3, deep: 3, beam: 3, label: '🧠 Pro' } };
ciTierWord31 = function (t) { const b = CIB3[t.k] || CIB3.mid; return b.label + ': tests hundreds of versions in about ' + Math.round(b.ms / 1000) + ' s, keeps the winner' };
async function improve3(tierOver, focus) {
  const why = lockedOut25(); if (why) { note3(why); return null } if (B8.pv) b8Apply(true);
  focus = FOCUS3[focus] ? focus : FOCUS3[CI3.focus] ? CI3.focus : 'all'; const S0 = scNow25(); if (!S0) return null; const tier = ciTier31(tierOver), B = CIB3[tier.k] || CIB3.mid, D0 = clone(D), j0 = JSON.stringify(D), t0 = performance.now(), tk0 = CI3.tk, left = () => Math.min(B.ms - (CI3.tk - tk0), B.ms * 2.2 - (performance.now() - t0)); CI3.ev = 0; CI3.opts = null; CC25.res = null; CC25.note = '';
  const run = CC25.run = { stop: false, msg: 'Reading the whole ride…', f: 0 }, gRun = GEN10.run = { stop: false, n: 0, of: 1, f: 0 }; cc25R(); const
    // the number you asked for may never end up lower than it was, and a small coaster without flips stays a small coaster without flips
    fk = S0.crit ? null : { comfort: 'comfort', thrill: 'fun', air: 'air' }[focus], kid = focus === 'all' && S0.inv === 0 && S0.h <= 17, stop = () => run.stop || gRun.stop,
    cost = (e, Dx) => cost3(e, Dx, focus) + (e.S && fk ? Math.max(0, S0[fk] - e.S[fk]) * 400 : 0) + (e.S && kid ? e.S.inv * 500 + Math.max(0, e.S.gMax - 3.5) * 80 + Math.max(0, e.S.h - Math.max(20, S0.h * 1.3)) * 30 : 0), tried = [], say_ = (m, f) => { run.msg = B.label + ' · ' + m + ' (' + CI3.ev + ' versions tested)'; run.f = f; cc25Prog() }, prog = m => (f, e) => say_(m + (e && e.S && !e.crit ? ' Best so far ' + e.S.sc.toFixed(1) : ''), clamp(1 - left() / B.ms, 0, .99));
  let A = null, beam = [], bestL = null; const e0 = ev3(D0), c0 = cost(e0, D0), hold = (e, key) => e.t === 'lift' && key === 'h' && focus !== 'thrill' ? [Math.max(4, e.p.h * .85), e.p.h * 1.15] : 0;
  try {
    // 1. the same layout with better numbers
    A = await opt3(D0, { cost, start: e0, ms: left() * .2, lock: lock3(D0, .3), stop, seed: 11, prog: prog('fine-tuning your layout.') }); A.did = []; A.cat = []; tried.push({ cmd: 'better numbers', sc: A.e.crit ? null : A.e.S.sc }); beam = [A];
    // 2. layout changes, several rounds: a quick look at every move, a longer look at the good ones, the best go on to the next round
    for (let depth = 0; depth < B.deep && !stop() && left() > B.ms * .22; depth++) {
      const round = (left() - B.ms * .2) / (B.deep - depth), tR = CI3.tk, cand = [];
      for (const b of beam) {
        const mv = moves3(b.D, b.e, focus, B.add - (b.added || 0)); for (const m of mv) {
          if (stop() || CI3.tk - tR > round * .4) break; const C = clone(b.D); try { m.f(C) } catch (e) { continue } const e = ev3(C); if (!e.S && !e.r) continue;
          // a new piece shifts the whole layout, so its first score says little: compare after a handful of quick repairs
          const q = await opt3(C, { cost, start: e, iters: 8, ms: 400, heat: 0, lock: lock3(C, .35, hold), seed: 5 + cand.length, stop }); cand.push({ ...q, did: b.did.concat(m.txt), cat: (b.cat || []).concat(m.cat), added: (b.added || 0) + m.add });
        }
        prog('trying ' + plural80(cand.length, 'layout change') + '.')(0, beam[0].e);
      }
      cand.sort((x, y) => x.c - y.c); let pool = cand.slice(0, 8); const per = round * .6 / (pool.length + 5);
      const step = async (x, ms, m) => { const q = await opt3(x.D, { cost, start: x.e, ms, lock: lock3(x.D, .3, hold), stop, seed: 17 + Math.round(x.c) % 97, prog: prog(m) }); return { ...x, ...q } };
      for (let i = 0; i < pool.length && !stop(); i++) pool[i] = await step(pool[i], per, 'looking closer at ' + (i + 1) + ' of ' + pool.length + '.'); pool.sort((x, y) => x.c - y.c); pool = pool.slice(0, 2);
      for (let i = 0; i < pool.length && !stop(); i++) pool[i] = await step(pool[i], per * 2.5, 'polishing the best ideas.');
      for (const x of pool) tried.push({ cmd: x.did[x.did.length - 1], sc: x.e.crit ? null : x.e.S.sc }); const all = beam.concat(pool).sort((x, y) => x.c - y.c), uniq = []; for (const x of all) if (!uniq.some(u => u.did.join() === x.did.join())) uniq.push(x);
      const gain = beam[0].c - uniq[0].c; beam = uniq.slice(0, B.beam); if (gain < 3 && depth) break;
    }
    // 3. the last polish
    for (let i = 0; i < Math.min(2, beam.length) && !stop() && left() > 300; i++) { const x = beam[i], q = await opt3(x.D, { cost, start: x.e, ms: left() * (i ? .9 : .65), heat: 4, lock: lock3(x.D, .25), stop, seed: 91, prog: prog('final polish.') }); beam[i] = { ...x, ...q } }
  } catch (e) { console.warn('11.1 improve', e) } finally { CC25.run = null; if (GEN10.run === gRun) GEN10.run = null }
  if (stop()) { note3('Stopped. Your coaster is just as it was.'); return null } if (JSON.stringify(D) !== j0) { note3('You changed the track while I was working, so I left it as it is.'); return null }
  beam.sort((x, y) => x.c - y.c); const okD = x => x && x.e.S && (S0.crit ? x.e.crit < S0.crit : !x.e.crit && x.e.warn <= S0.warn) && x.c < c0 - 2 && !(fk && x.e.S[fk] < S0[fk] - .05) && (S0.crit || focus !== 'all' || x.e.S.sc > S0.sc + .05), secs = Math.round((performance.now() - t0) / 1000), fin = [], pushO = (x, l, s_) => { if (okD(x) && !fin.some(y => JSON.stringify(y.D.els.map(e => e.p)) === JSON.stringify(x.D.els.map(e => e.p)))) fin.push({ ...x, l, s: s_ }) };
  beam.forEach((x, i) => pushO(x, i ? 'Runner-up' : focus !== 'all' ? 'Best ' + FOCUS3[focus][1].toLowerCase() : 'Best', x.did.length ? x.did.join(', ') : 'Your layout, better numbers')); if (A && !A.did.length) pushO(A, 'Same pieces', 'Your layout, better numbers');
  if (!fin.length) { note3('I tested ' + CI3.ev + ' versions in ' + secs + ' s and none beat your coaster' + (S0.crit ? '. Try ✨ Preview a fix on the Check tab first' : '. Nice building') + '.'); return { none: true, tried, nTry: CI3.ev, combos: 0, tier: tier.k } }
  CI3.opts = fin.slice(0, 3); CI3.optI = 0; CI3.optD0 = D0; CI3.optS0 = S0; const w = fin[0]; commit25(('🧠 ' + (w.did[0] || 'Fine-tuned the numbers')).slice(0, 80), w.D); const S1 = scNow25() || w.e.S, cats = w.cat && w.cat.length ? w.cat : ['numbers'];
  CC25.res = { did: w.did.length ? w.did.slice() : ['Fine-tuned the numbers of your layout'], notes: ['I tested ' + CI3.ev + ' versions in ' + secs + ' s' + (focus !== 'all' ? ', aiming for ' + FOCUS3[focus][1].toLowerCase() : '') + (CI3.keep.size ? ', and left ' + plural80(CI3.keep.size, 'piece') + ' alone' : '') + (kid ? ', and kept it small and flip-free' : '') + '.'], S0, S1, ask: 'improve', tried, diff: diff3(D0, w.D), cats };
  CI3.last = { cmd: 'improve', cats }; push3({ who: 'ai', res: CC25.res, opts: 1 }); try { fm24('coach') } catch (e) { } say('🧠 Coach score ' + S0.sc.toFixed(1) + ' → ' + S1.sc.toFixed(1)); cc25R(); return { ...CC25.res, nTry: CI3.ev, combos: w.did.length, tier: tier.k, cmds: w.did, secs };
}
// pick another of the finished versions
function pickOpt3(i) { const o = CI3.opts && CI3.opts[i]; if (!o || lockedOut25() || i === CI3.optI) return; const at = CI3.opts[CI3.optI]; if (at && JSON.stringify(D.els) !== JSON.stringify(at.D.els)) { note3('You changed the track since then, so I left it as it is. ↶ Undo still works.'); return } CI3.optI = i; commit25('🧠 ' + o.l, o.D); const S1 = scNow25() || o.e.S; if (CC25.res) { CC25.res.S1 = S1; CC25.res.did = o.did.length ? o.did.slice() : ['Fine-tuned the numbers of your layout']; CC25.res.diff = diff3(CI3.optD0, o.D) } say('🧠 ' + o.l + ' · score ' + S1.sc.toFixed(1)); cc25R() }
improve31 = improve3; improve25 = function () { return improve3() };
