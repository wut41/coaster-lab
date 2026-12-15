// Physics & geometry audit: designs many seeds and checks invariants on each.
//   node tools/verify.cjs [count=100] [firstSeed=1]
// Exit code 1 if any design breaks an invariant.
require('./load.cjs')(['math.js', 'designer.js']);
const { designValid } = HL.designer;

const COUNT = +(process.argv[2] || 100), FIRST = +(process.argv[3] || 1);
const LIMITS = {
  closeErr: 2.0,      // m: loop closure correction actually needed
  clearance: 4.0,     // m: closest approach between unrelated track sections
  verifyDev: 0.3,     // g: designed forces vs forces re-measured from the final geometry
  gMax: 5.0,          // g: peak vertical at the heart
  gMin: -1.2,         // g: strongest negative (ejector) vertical
  gLat: 1.6,          // g: peak lateral
  frameErr: 2e-3,     // |T|,|U|,|R| = 1 and mutually orthogonal
  stepErr: 0.05,      // m: sample spacing vs the nominal 0.5 m
  minSpeed: 0.5,      // m/s: the train never stalls on track
  water: -16,         // m: lake level; the heart must stay above it
};

const fails = [], agg = { len: [], vmax: [], gmax: [], gmin: [], glat: [], air: [], dev: [], clr: [], ms: [], inv: [], retries: 0 };
const t0 = Date.now();
for (let seed = FIRST; seed < FIRST + COUNT; seed++) {
  const t = Date.now();
  const D = designValid(seed);
  agg.ms.push(Date.now() - t);
  const bad = [];
  const chk = (ok, msg) => { if (!ok) bad.push(msg); };

  chk(!D.failed, 'designer reported failure');
  chk(D.closeErr <= LIMITS.closeErr, `closure ${D.closeErr.toFixed(2)} m`);
  chk(D.clearance >= LIMITS.clearance, `clearance ${D.clearance.toFixed(2)} m`);
  chk(D.verifyDev <= LIMITS.verifyDev, `verify deviation ${D.verifyDev.toFixed(3)} g`);

  let gMax = -9, gMin = 9, gLat = 0, frame = 0, step = 0, vMin = 1e9, yMin = 1e9;
  const N = D.N, P = D.P, T = D.T, U = D.U, R = D.R;
  const stationEnd = D.els[0].i1;
  for (let i = 0; i < N; i++) {
    const k = i * 3;
    const t3 = [T[k], T[k + 1], T[k + 2]], u3 = [U[k], U[k + 1], U[k + 2]], r3 = [R[k], R[k + 1], R[k + 2]];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    frame = Math.max(frame, Math.abs(dot(t3, t3) - 1), Math.abs(dot(u3, u3) - 1), Math.abs(dot(r3, r3) - 1),
      Math.abs(dot(t3, u3)), Math.abs(dot(t3, r3)), Math.abs(dot(u3, r3)));
    if (i > 0) step = Math.max(step, Math.abs(Math.hypot(P[k] - P[k - 3], P[k + 1] - P[k - 2], P[k + 2] - P[k - 1]) - D.ds));
    gMax = Math.max(gMax, D.GV[i]); gMin = Math.min(gMin, D.GV[i]); gLat = Math.max(gLat, Math.abs(D.GL[i]));
    if (i > stationEnd && i < N - 40) vMin = Math.min(vMin, D.V[i]);
    yMin = Math.min(yMin, P[k + 1]);
  }
  chk(gMax <= LIMITS.gMax, `peak ${gMax.toFixed(2)} g`);
  chk(gMin >= LIMITS.gMin, `min ${gMin.toFixed(2)} g`);
  chk(gLat <= LIMITS.gLat, `lateral ${gLat.toFixed(2)} g`);
  chk(frame <= LIMITS.frameErr, `frame error ${frame.toExponential(1)}`);
  chk(step <= LIMITS.stepErr, `sample spacing error ${step.toFixed(3)} m`);
  chk(vMin >= LIMITS.minSpeed, `stalls (${vMin.toFixed(2)} m/s)`);
  chk(yMin > LIMITS.water, `heart under water (${yMin.toFixed(1)} m)`);
  const gap = Math.hypot(P[0] - P[(N - 1) * 3], P[1] - P[(N - 1) * 3 + 1], P[2] - P[(N - 1) * 3 + 2]);
  chk(gap < 1.5, `circuit gap ${gap.toFixed(2)} m`);

  if (bad.length) fails.push(`seed ${seed} (${D.name}): ${bad.join('; ')}`);
  agg.len.push(D.length); agg.vmax.push(D.stats.vmax * 3.6); agg.gmax.push(gMax); agg.gmin.push(gMin); agg.glat.push(gLat);
  agg.air.push(D.stats.air); agg.dev.push(D.verifyDev); agg.clr.push(D.clearance); agg.inv.push(D.stats.inversions);
  agg.retries += D.log.filter((l) => l.msg.startsWith('Seed')).length;
}

const st = (a, d = 1) => `${Math.min(...a).toFixed(d)} … ${(a.reduce((x, y) => x + y, 0) / a.length).toFixed(d)} … ${Math.max(...a).toFixed(d)}`;
console.log(`HEARTLINE verify · ${COUNT} seeds from ${FIRST} · ${((Date.now() - t0) / 1000).toFixed(1)} s total`);
console.log(`                     min … mean … max`);
console.log(`  track length m     ${st(agg.len, 0)}`);
console.log(`  top speed km/h     ${st(agg.vmax, 0)}`);
console.log(`  peak vertical g    ${st(agg.gmax, 2)}`);
console.log(`  min vertical g     ${st(agg.gmin, 2)}`);
console.log(`  peak lateral g     ${st(agg.glat, 2)}`);
console.log(`  airtime s          ${st(agg.air, 1)}`);
console.log(`  inversions         ${st(agg.inv, 0)}`);
console.log(`  verify Δg          ${st(agg.dev, 3)}`);
console.log(`  clearance m        ${st(agg.clr, 2)}`);
console.log(`  design time ms     ${st(agg.ms, 0)}`);
console.log(`  rejected layouts   ${agg.retries} (re-planned automatically)`);
if (fails.length) { console.log(`\n✗ ${fails.length} design(s) broke an invariant:`); fails.forEach((f) => console.log('  ' + f)); process.exit(1); }
console.log(`\n✓ all ${COUNT} designs pass every invariant`);
