// ---- 11.1 COASTER INTELLIGENCE 3 ------------------------------------------------------------------------------------
// Three layers on top of the 10.25 Coach and the 10.31 analysis. Nothing in the ride physics, the ✓ Check, the Coach score or the
// saved designs changes; this only reads the simulated lap and proposes designs that pass the same check.
//  1. READ   every piece gets its own numbers and a grade, the lap gets a story (excitement over time), all three seats are
//            compared, five kinds of riders review it, and it is matched to the family of coasters it belongs to.
//  2. TALK   questions ("why is it rough?", "which seat is best?", "what if I add a loop?"), changes to one exact piece ("make
//            piece 5 taller", "swap the second turn for a helix"), number goals ("comfort above 8, under 4 G"), things to leave
//            alone ("keep the loop"), and follow-ups ("a bit more", "undo that", "go back to the best one").
//  3. SEARCH a new optimiser that learns, while it runs, which numbers of THIS coaster matter, plus a search over the layout
//            itself. It ends with up to three finished versions to pick from.
// These are rules and simulation, not an AI model. Everything runs on this device and nothing is sent anywhere.
const CI3 = { tab: 'chat', log: [], focus: 'all', keep: new Set(), last: null, lastKs: [], whatif: null, opts: null, optI: -1, rd: new WeakMap(), pref: {}, ev: 0, tk: 0 };
try { const p = JSON.parse(localStorage.getItem('cs.ci3.pref') || '{}'); for (const k of Object.keys(p || {}).slice(0, 40)) if (/^[a-z]{2,12}$/.test(k) && isFinite(p[k])) CI3.pref[k] = clamp(+p[k], -3, 3) } catch (e) { }
const FLIP3 = new Set(['loop', 'corkscrew', 'zerog', 'barrel', 'immelmann', 'diveloop']);
const f1_3 = x => (Math.round(x * 10) / 10).toFixed(1);
const cap3 = t => t.charAt(0).toUpperCase() + t.slice(1);
const pName3 = (Dx, k) => 'piece ' + (k + 1) + ' (' + secName(Dx, k).toLowerCase() + ')';
// ---- the deep read: one pass over the simulated lap ------------------------------------------------------------------
function read3(r, Dx) {
  if (!r || !r.g || r.g.bad || !r.c || !r.tr || !r.tr.done || !r.c.def || !r.c.def.secF) return null;
  const hit = CI3.rd.get(r); if (hit) return hit;
  const c = r.c, tr = r.tr, n = tr.n, L_ = c.L, g = seatG(c, tr, 0), st = statsOf(c, tr, 0), sF = c.def.secF, nE = Dx.els.length, nS = Math.min(sF.length, nE + 2);
  // how exciting each moment is, 0 to about 1.2
  const ex = new Float32Array(n), sBr = L_ - c.BR;
  for (let k = 0; k < n; k++) {
    const v_ = tr.v[k], air = clamp(.6 - g.v[k], 0, 1.2), press = clamp(g.v[k] - 1.6, 0, 3.4), dive = Math.max(0, -Math.sin(tr.slope[k] / 57.3)) * v_ / 25;
    ex[k] = tr.s[k] > sBr ? .05 : clamp(.28 * Math.pow(v_ / 32, 1.2) + .9 * air + .16 * press + (tr.up[k] < 0 ? .35 : 0) + .25 * dive, 0, 1.3);
  }
  const w = 12, sm = new Float32Array(n); { let sum = 0, a = 0, b = 0; for (let k = 0; k < n; k++) { while (b < n && b <= k + w) sum += ex[b++]; while (a < k - w) sum -= ex[a++]; sm[k] = sum / (b - a) } }
  // every piece on its own
  const ps = []; for (let k = 0; k < nS; k++) ps.push({ k, t: k < nE ? Dx.els[k].t : k === nE ? 'ret' : 'end', name: secName(Dx, k), s0: sF[k][0] * L_, s1: sF[k][1] * L_, T: 0, v0: null, v1: 0, vMax: 0, vMin: 1e9, gMax: -9, gMaxS: 0, gMin: 9, gMinS: 0, lat: 0, latS: 0, air: 0, bank: 0, ex: 0, exPk: 0, m: 0 });
  let q = 0;
  for (let i = 1; i < n; i++) {
    const s_ = tr.s[i], f = s_ / L_; while (q < nS - 1 && f >= sF[q][1]) q++;
    const p = ps[q], dt = tr.t[i] - tr.t[i - 1], v_ = tr.v[i]; if (p.v0 == null) p.v0 = v_; p.v1 = v_; p.T += dt; p.vMax = Math.max(p.vMax, v_); p.vMin = Math.min(p.vMin, v_);
    if (g.v[i] > p.gMax) { p.gMax = g.v[i]; p.gMaxS = s_ } if (g.v[i] < p.gMin) { p.gMin = g.v[i]; p.gMinS = s_ } const la = Math.abs(g.l[i]); if (la > p.lat) { p.lat = la; p.latS = s_ }
    if (g.v[i] < 0) p.air += dt; if (isFinite(tr.bank[i])) p.bank = Math.max(p.bank, Math.abs(tr.bank[i])); p.ex += sm[i]; p.exPk = Math.max(p.exPk, ex[i]); p.m++;
  }
  for (const p of ps) {
    if (!p.m) { p.gMax = p.gMin = 1; p.vMin = 0; p.v0 = 0 } p.ex /= Math.max(1, p.m); p.rough = Math.max(0, p.gMax - 4.6) * 2.2 + Math.max(0, p.lat - 1) * 3.2 + Math.max(0, -p.gMin - 1.2) * 3;
    p.iss = r.issues.filter(i => (i.sev === 'crit' || i.sev === 'warn') && (i.secs || []).includes(p.k)); p.graded = !['station', 'lift', 'brakes', 'ret', 'end'].includes(p.t) && p.m > 0;
    p.sc = clamp(clamp(p.exPk * 6 + p.ex * 5, 0, 10) * .75 + 2.5 - p.rough - (p.iss.some(i => i.sev === 'crit') ? 4 : p.iss.length ? 1.5 : 0), 0, 10); p.gr = p.sc >= 8 ? 'A' : p.sc >= 6.5 ? 'B' : p.sc >= 5 ? 'C' : p.sc >= 3.5 ? 'D' : 'F'; p.why = pieceWhy3(p);
  }
  // the story of the lap: opening, middle and finale (time after the top of the lift, or after the launch, until the brakes)
  const hasLift = Dx.els.some(e => e.t === 'lift'), k0 = hasLift ? trIdx(tr.s, Math.min(c.sCrest, sBr)) : trIdx(tr.s, (sF[1] ? sF[1][0] : 0) * L_), k1 = Math.max(k0 + 3, trIdx(tr.s, sBr)), t0 = tr.t[k0], t1 = tr.t[k1], act = [[], [], []]; let dull = null, a = null, best = k0;
  for (let k = k0; k <= k1; k++) {
    const u = (tr.t[k] - t0) / Math.max(.1, t1 - t0); act[Math.min(2, Math.floor(u * 3))].push(sm[k]); if (sm[k] > sm[best]) best = k;
    if (sm[k] < .3) { if (a == null) a = k } if ((sm[k] >= .3 || k === k1) && a != null) { const d = tr.t[k] - tr.t[a]; if (d > 3.5 && (!dull || d > dull.T)) dull = { s0: tr.s[a], s1: tr.s[k], T: d }; a = null }
  }
  const top = x => { if (!x.length) return 0; const y = Float32Array.from(x).sort(), m = Math.max(1, Math.floor(y.length * .35)); let z = 0; for (let i = y.length - m; i < y.length; i++) z += y[i]; return z / m }, acts = act.map(top), hi = Math.max(...acts, .01);
  const arcSc = clamp(10 * (.4 * Math.min(1, acts[0] / .7) + .25 * Math.min(1, acts[1] / .55) + .35 * Math.min(1, acts[2] / .6)) - (dull ? Math.min(3, (dull.T - 3.5) * .5) : 0), 0, 10);
  const pts = []; for (let i = 0; i <= 80; i++) { const k = trIdx(tr.t, i / 80 * tr.T); pts.push(+sm[k].toFixed(3)) }
  const seats = SEATS.map(x => { const z = statsOf(c, tr, x.off); return { n: x.n, air: z.air, flo: z.flo, gMax: z.gMax, gMin: z.gMin, lat: z.lat, comfort: z.comfort / 10, thrill: z.thrill / 10 } });
  const y0 = Math.min(...Array.from(tr.y)), vb = tr.v[trIdx(tr.s, sBr)], ok = ps.filter(p => p.graded), by = (f, l) => l.length ? l.reduce((m, p) => f(p) > f(m) ? p : m) : null;
  const o = { ps, st, acts, arcSc, dull, pts, bestS: tr.s[best], bestT: tr.t[best], pBest: by(p => p.sc, ok), pWorst: by(p => -p.sc, ok), pRough: by(p => p.rough * 10 + p.gMax / 5 + p.lat, ok), pFast: by(p => p.vMax, ps), pAir: by(p => p.air * 10 - p.gMin, ok), seats, vBrake: vb, spare: vb * vb / (2 * 9.81), y0, T: tr.T, hi };
  CI3.rd.set(r, o); return o;
}
function pieceWhy3(p) {
  if (p.iss.some(i => i.sev === 'crit')) return p.iss.find(i => i.sev === 'crit').title;
  const bad = [[(p.gMax - 4.6) * 2.2, 'squeezes hard: ' + fG(p.gMax)], [(p.lat - 1) * 3.2, 'throws riders sideways: ' + f1_3(p.lat) + ' G'], [(-p.gMin - 1.2) * 3, 'pulls riders up hard: ' + fG(p.gMin)]].sort((a, b) => b[0] - a[0])[0];
  if (bad[0] > .5) return cap3(bad[1]);
  if (p.t === 'station') return 'Riders board here'; if (p.t === 'lift') return 'Winds up the energy for the lap'; if (p.t === 'ret') return 'The way back to the station'; if (p.t === 'end' || p.t === 'brakes') return 'Slows the train down';
  if (p.air > .3) return f1_3(p.air) + ' s of airtime'; if (FLIP3.has(p.t)) return 'Upside down at ' + fV(p.vMin); if (p.vMax > 25) return 'Fast: ' + fV(p.vMax);
  if (p.ex < .28) return 'Riders just coast here, ' + fG(p.gMax) + ' at most'; return fV(p.vMax) + ', up to ' + fG(p.gMax);
}
// ---- what kind of coaster is it? ------------------------------------------------------------------------------------
// each family: typical numbers and how far from them still counts. [height m, speed m/s, inversions, airtime s, wood, launch, comfort 0–10]
const FAM3 = [
  ['hyper', '🏔', 'Hyper coaster', [52, 32, 0, 5, 0, 0, 7], 'Tall, fast, no flips, hill after hill of airtime.'], ['invert', '🔁', 'Inversion machine', [33, 24, 5, .8, 0, 0, 4], 'Flip after flip.'],
  ['launched', '🚀', 'Launched coaster', [24, 27, 2, 1.8, 0, 1, 5.5], 'Skips the slow climb and fires you out.'], ['wood', '🪵', 'Wooden airtime coaster', [28, 23, 0, 3, 1, 0, 5.5], 'Rattling hills and lots of time out of your seat.'],
  ['family', '🧸', 'Family coaster', [12, 13, 0, .3, 0, 0, 9], 'Small, smooth and friendly.'], ['looper', '➰', 'Classic looper', [28, 23, 2, .8, 0, 0, 5.5], 'A drop, a loop, a corkscrew: the crowd pleaser.'], ['mega', '🎢', 'Airtime coaster', [32, 25, 0, 3, 0, 0, 7], 'Mid-sized and made of hills.']];
function dna3(S) {
  const x = [S.h, S.vmax, S.inv, S.air, S.mat === 'wood' ? 1 : 0, S.cnt.launch ? 1 : 0, S.comfort], w = [16, 8, 1.8, 2, .7, .6, 4];
  return FAM3.map(([k, ic, n, m, d]) => { let z = 0; for (let i = 0; i < 7; i++) z += ((x[i] - m[i]) / w[i]) ** 2; return { k, ic, n, d, p: Math.round(100 * Math.exp(-z / 9)) } }).sort((a, b) => b.p - a.p);
}
// ---- five riders with different tastes ---------------------------------------------------------------------------------
function riders3(S, R) {
  if (S.crit) return []; const c10 = x => clamp(x, 0, 10), f = [], hard = Math.max(0, S.gMax - 4.8) * 1.5, add = (ic, n, sc, up, dn) => f.push({ ic, n, sc: c10(sc), q: c10(sc) >= 6.5 ? up : dn });
  const flips = S.inv ? plural80(S.inv, 'flip') : 'no flips', bestP = R.pBest ? secName3(R.pBest) : 'ride';
  add('🔥', 'Thrill seeker', 1.2 + S.fun * .85 + Math.min(1.5, S.inv * .35) - hard * .5, fV(S.vmax) + ' and ' + flips + '? Again!', S.vmax < 22 ? 'Only ' + fV(S.vmax) + '. I nearly fell asleep.' : 'Good start, but I want it wilder.');
  add('🪂', 'Airtime fan', 1.5 + S.air * 1.9 + Math.min(2, R.seats[2].air * .4) - Math.max(0, S.lat - 1.3) * 2, f1_3(S.air) + ' s out of my seat. Heaven.', S.air < .5 ? 'My seat and I never parted.' : 'Only ' + f1_3(S.air) + ' s of floating. More hills, please.');
  add('🧸', 'Family with kids', 2 + S.comfort * .75 - S.inv * 1.6 - Math.max(0, S.gMax - 3) * 1.6 - Math.max(0, S.h - 22) * .09, 'The kids want to go straight back round!', S.inv ? 'It goes upside down! The little ones waited outside.' : S.gMax > 3.4 ? fG(S.gMax) + ' is a lot for small riders.' : 'A bit too tall for us.');
  add('😮', 'First-timer', 1.6 + S.comfort * .8 - Math.max(0, S.h - 32) * .08 - Math.max(0, S.inv - 2) * .8 - hard, 'I was scared, and then I was laughing.', S.comfort < 5 ? 'My neck! It threw me about.' : 'Too much for my first coaster.');
  add('🔬', 'Coaster nerd', .8 + R.arcSc * .42 + S.variety * .38 + S.comfort * .12 - hard * .5, 'Great pacing, and that ' + bestP + ' is the highlight.', R.dull ? 'It loses the plot for ' + Math.round(R.dull.T) + ' s.' : S.variety < 5 ? 'It repeats itself. I want more kinds of pieces.' : 'Nice parts, but the ending needs work.');
  return f;
}
const secName3 = p => (p.t === 'ret' ? 'way home' : p.name.toLowerCase());
const now3 = () => { try { return BR_ && read3(BR_, D) } catch (e) { console.warn('11.1 read', e); return null } };
// what holds the score back, most expensive first (points out of 10 it could win)
function costs3(S) {
  const wf = .42 - .1 * clamp((45 - S.thrill) / 25, 0, 1) * (S.inv === 0 ? 1 : 0);
  return [['comfort', (.62 - wf) * (10 - S.comfort), 'rough forces'], ['thrill', wf * (10 - S.fun), 'not enough thrill'], ['variety', .22 * (10 - S.variety), 'too few kinds of pieces'], ['length', .16 * (10 - S.pace), S.T > 120 ? 'a very long lap' : 'a short lap'], ['warnings', .3 * Math.min(S.warn, 5), 'warnings in the check'], ['force', Math.max(0, S.inten * 10 - 88) / 12, 'forces that are too strong']].filter(x => x[1] > .15).sort((a, b) => b[1] - a[1]);
}
// two more findings for the 🧠 box on ✓ Check, from the deep read
{ const f0 = ciAnalyze31; ciAnalyze31 = function (r, Dx) {
  const A = f0.apply(this, arguments); if (!A) return A;
  try {
    const DD = Dx || D, R = read3(r, DD); if (!R) return A; A.R3 = R; const add = f => A.finds.push(f);
    const w = R.pWorst; if (w && w.sc < 4.5 && !A.finds.some(f => f.sev > 1 && f.s >= w.s0 && f.s <= w.s1)) add({ k: 'weak', ic: '🧱', sev: 1, head: 'Weakest piece: ' + w.name.toLowerCase() + ' (' + w.gr + ')', why: 'Piece ' + (w.k + 1) + '. ' + w.why + '.', s: (w.s0 + w.s1) / 2, cmd: w.rough > 1 ? 'make piece ' + (w.k + 1) + ' smoother' : (w.t === 'straight' || w.t === 'hill') ? 'swap piece ' + (w.k + 1) + ' for an airtime hill' : 'swap piece ' + (w.k + 1) + ' for something better' });
    const E = DD.els; for (let k = 2; k < E.length; k++) if (E[k].t === E[k - 1].t && E[k].t === E[k - 2].t && E[k].t !== 'turn') { const nm = ET[E[k].t].n.toLowerCase(); add({ k: 'repeat', ic: '🔄', sev: 1, head: 'Three in a row: ' + nm, why: 'Pieces ' + (k - 1) + ' to ' + (k + 1) + ' are all the same. A change of pace keeps riders guessing.', s: R.ps[k - 1].s0, cmd: 'swap piece ' + k + ' for something different' }); break }
    A.finds.sort((a, b) => b.sev - a.sev);
  } catch (e) { console.warn('11.1 findings', e) } return A } }
