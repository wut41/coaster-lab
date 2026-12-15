/* HEARTLINE · designer.js — the force-first track designer.

   Most coaster editors ask you to draw a curve and then tell you what it feels like.
   This one works the other way round, the way modern ride engineers do:
   every element is specified as the force the rider should FEEL (in g),
   and the geometry is integrated from that.

     felt vertical  gV = v²·κp / g + U·ŷ      →  κp = g·(gV − U·ŷ) / v²
     felt lateral   gL = v²·κy / g + R·ŷ      →  κy = g·(gL − R·ŷ) / v²

   κp / κy are the pitch / yaw curvatures of the path in the rider's own frame
   (T forward, U up, R right). The path integrated here is the rider's HEART,
   and the rails hang 1.1 m below it, so every roll is a true heartline roll.

   Speed comes from energy: gravity, rolling resistance (μ·N) and air drag (k·v²).
   Each element is test-run in a sandbox first; if it breaks a limit
   (stall, > 5 g, < −1.2 g, too tall, collides) its parameters are re-solved,
   or the element is dropped, and the decision goes into the design log.     */
(function (HL) {
  'use strict';
  const { v3, clamp, smooth, rng, DEG } = HL;
  const G = 9.81;            // m/s²
  const HEART = 1.1;         // heart height above rail centre (m)
  const DS = 0.25;           // integration step (m)
  const REC = 2;             // record every REC steps → 0.5 m samples
  const MU = 0.015;          // effective rolling-resistance coefficient (assumed)
  const DRAG = 2.4e-4;       // ½ρCdA/m per metre (assumed: ρ=1.2, CdA≈2.2 m², m≈5.5 t)
  const STATION_Y = 0.6;     // rail height in the station
  const UP = [0, 1, 0];
  const TAU = Math.PI * 2;
  const wrap = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };

  // ------------------------------------------------------------------ state
  function newState() {
    return {
      p: [0, STATION_Y + HEART, 0], T: [1, 0, 0], U: [0, 1, 0], R: [0, 0, 1],
      v: 2.2, s: 0, gk: 0, lk: 0, rr: 0, rollAcc: 0, pitchAcc: 0, yawAcc: 0,
      fail: null, stats: null, n: 0,
    };
  }
  const cloneState = (st) => ({ ...st, p: [...st.p], T: [...st.T], U: [...st.U], R: [...st.R], stats: st.stats && { ...st.stats } });
  const resetStats = (st) => { st.stats = { minV: 1e9, maxV: 0, maxGV: -9, minGV: 9, maxGL: 0, maxY: -1e9, minY: 1e9, len: 0, air: 0 }; };
  const pitchOf = (T) => Math.asin(clamp(T[1], -1, 1));
  const headingOf = (T) => Math.atan2(T[2], T[0]);

  // ------------------------------------------------------------------ one integration step
  // c = { kp, ky, kr, mode:'free'|'chain'|'drive'|'brake', vSet, decel, exactRoll, jerkV, jerkL }
  function step(st, c, rec) {
    const v = Math.max(st.v, 0.6), dt = DS / v;
    // jerk limiting on the curvature part of the felt force (g/s)
    const JV = c.jerkV || 5.5, JL = c.jerkL || 4;
    let gkT = (v * v * (c.kp || 0)) / G, lkT = (v * v * (c.ky || 0)) / G;
    st.gk += clamp(gkT - st.gk, -JV * dt, JV * dt);
    st.lk += clamp(lkT - st.lk, -JL * dt, JL * dt);
    const kp = (st.gk * G) / (v * v), ky = (st.lk * G) / (v * v);
    let kr;
    if (c.exactRoll) { kr = c.kr; st.rr = kr * v; }
    else {
      const rrT = (c.kr || 0) * v, RA = 3.2; // roll acceleration limit rad/s²
      st.rr += clamp(rrT - st.rr, -RA * dt, RA * dt);
      kr = st.rr / v;
    }
    const T = st.T, U = st.U, R = st.R, a = kp * DS, b = ky * DS, r = kr * DS;
    let nT = [T[0] + U[0] * a + R[0] * b, T[1] + U[1] * a + R[1] * b, T[2] + U[2] * a + R[2] * b];
    let nU = [U[0] - T[0] * a + R[0] * r, U[1] - T[1] * a + R[1] * r, U[2] - T[2] * a + R[2] * r];
    nT = v3.norm(nT);
    let nR = v3.norm(v3.cross(nT, nU));
    nU = v3.cross(nR, nT);
    const Tm = v3.norm(v3.add(T, nT));
    const h0 = headingOf(T), h1 = headingOf(nT);
    if (Math.abs(T[1]) < 0.97 && Math.abs(nT[1]) < 0.97) st.yawAcc += wrap(h1 - h0);
    st.p = v3.addScaled(st.p, Tm, DS);
    st.T = nT; st.U = nU; st.R = nR;
    st.pitchAcc += a; st.rollAcc += r;

    // energy: gravity, rolling resistance on the normal force, aero drag
    const gV = st.gk + U[1], gL = st.lk + R[1];
    const nTot = Math.hypot(gV, gL);
    let v2 = v * v + 2 * DS * (-G * Tm[1] - MU * G * nTot - DRAG * v * v);
    const mode = c.mode || 'free';
    if (mode === 'chain' || mode === 'drive') v2 = c.vSet * c.vSet;
    else if (mode === 'brake') v2 = Math.max(c.vSet * c.vSet, v2 - 2 * c.decel * DS); // brakes, then drive tyres hold vSet
    else if (mode === 'trim' && v2 > c.vSet * c.vSet) v2 = Math.max(c.vSet * c.vSet, v2 - 2 * c.decel * DS);
    if (c.vMin && v2 < c.vMin * c.vMin) { v2 = c.vMin * c.vMin; st.boost = true; } // booster tyres
    if (v2 < 0.36) { st.fail = 'stall'; v2 = 0.36; }
    const vNew = Math.sqrt(v2);
    const gT = ((vNew - v) / dt) / G + Tm[1];
    st.v = vNew; st.s += DS; st.n++;

    const S = st.stats;
    if (S) {
      S.minV = Math.min(S.minV, vNew); S.maxV = Math.max(S.maxV, vNew);
      S.maxGV = Math.max(S.maxGV, gV); S.minGV = Math.min(S.minGV, gV);
      S.maxGL = Math.max(S.maxGL, Math.abs(gL));
      S.maxY = Math.max(S.maxY, st.p[1]); S.minY = Math.min(S.minY, st.p[1]); S.len += DS;
      if (gV < 0.2) S.air += dt;
    }
    if (rec && st.n % REC === 0) rec.push(st, gV, gL, gT);
  }

  // ------------------------------------------------------------------ controllers
  // Path controller: wanted horizontal curvature kh (+ = right) and pitch target.
  // Bank is chosen automatically so the felt force points straight down the
  // rider's spine (zero lateral g) — banking emerges from physics, not art.
  function pathCtrl(st, kh, thetaT, o = {}) {
    const T = st.T, U = st.U, R = st.R, v = Math.max(st.v, 1);
    let L = v3.sub(UP, v3.scale(T, T[1]));
    L = v3.len(L) < 0.05 ? U : v3.norm(L);
    const Rl = v3.norm(v3.cross(T, L));
    const pitch = pitchOf(T);
    const gv = o.gv || 0.9;
    const kmax = (gv * G) / (v * v);
    const kv = clamp((thetaT - pitch) / Math.max(o.pitchLen || 14, v * (o.pitchTime || 1.1)), -kmax, kmax);
    // coordinated turn: only turn as tightly as the current bank supports,
    // so the rider is never thrown sideways while the train is still rolling in
    const phi0 = Math.atan2(v3.dot(U, Rl), v3.dot(U, L));
    const bankOk = Math.sign(kh) === Math.sign(phi0) ? Math.min(Math.abs(phi0) + 0.22, 1.45) : 0.22;
    const khMax = (G * Math.tan(bankOk)) / (v * v * Math.max(Math.cos(pitch), 0.3));
    const khWant = kh;
    if (!o.uncoordinated) kh = clamp(kh, -khMax, khMax);
    const c = v3.add(v3.scale(Rl, kh * Math.cos(pitch)), v3.scale(L, kv));
    const kp = v3.dot(c, U), ky = v3.dot(c, R);
    // bank target comes from the turn we WANT, so the roll leads the turn
    const cw = v3.add(v3.scale(Rl, khWant * Math.cos(pitch)), v3.scale(L, kv));
    const f = v3.add(v3.scale(cw, v * v), [0, G, 0]);
    const Ut = v3.norm(v3.sub(f, v3.scale(T, v3.dot(f, T))));
    const phiT = Math.atan2(v3.dot(Ut, Rl), v3.dot(Ut, L));
    const phi = Math.atan2(v3.dot(U, Rl), v3.dot(U, L));
    const d = wrap(phiT - phi);
    const maxRR = o.maxRR || 1.3;
    const rr = clamp(d * 2.6, -maxRR, maxRR);
    return { kp, ky, kr: rr / v, mode: o.mode, vSet: o.vSet, decel: o.decel };
  }
  // Force controller: wanted felt vertical / lateral g.
  function forceCtrl(st, gV, gL = 0, kr = 0, extra = {}) {
    const v = Math.max(st.v, 0.8);
    return Object.assign({ kp: (G * (gV - st.U[1])) / (v * v), ky: (G * (gL - st.R[1])) / (v * v), kr }, extra);
  }
  const holdCtrl = (extra = {}) => Object.assign({ kp: 0, ky: 0, kr: 0 }, extra);

  // ------------------------------------------------------------------ elements
  // An element is { name, kind, ctrl(st) → control | null when finished }.
  // Factories take a params object so the solver can re-run them with new values.

  function elStation(len) {
    let s0 = null;
    return { name: 'Station', kind: 'station', desc: 'Load, check restraints, dispatch.',
      ctrl(st) { if (s0 === null) s0 = st.s; if (st.s - s0 >= len) return null;
        return holdCtrl({ mode: 'drive', vSet: 2.2 }); } };
  }

  function elLift(P) {
    let phase = 0;
    return { name: 'Lift Hill', kind: 'lift',
      desc: `Chain lift at ${P.angle.toFixed(0)}° · ${(P.vChain * 3.6).toFixed(0)} km/h · climbing to ${P.height.toFixed(0)} m`,
      ctrl(st) {
        const th = P.angle * DEG;
        if (phase === 0) { // ramp up onto the lift
          if (pitchOf(st.T) > th - 0.4 * DEG) phase = 1;
          return Object.assign(pathCtrl(st, 0, th, { gv: 0.35, pitchLen: 10 }), { mode: 'chain', vSet: P.vChain });
        }
        if (st.p[1] >= P.height) return null;
        return Object.assign(pathCtrl(st, 0, th, { gv: 0.3 }), { mode: 'chain', vSet: P.vChain });
      } };
  }

  // Crest + drop: floater push-over, straight fall of length Ld, then pull-out.
  function elDrop(P) {
    let phase = 0, s1 = 0;
    return { name: 'First Drop', kind: 'drop',
      desc: `${P.angle.toFixed(0)}° drop into the ravine · pull-out at ${P.gPull.toFixed(1)} g`,
      ctrl(st) {
        const pitch = pitchOf(st.T);
        if (phase === 0) { // push-over at the crest (chain lets go once we tip)
          if (pitch <= -P.angle * DEG + 0.003) { phase = 1; s1 = st.s; }
          else {
            // floater push-over: felt force eases from gCrest toward 0 as the
            // drop steepens; a pitch servo guarantees we actually reach the angle
            const v = Math.max(st.v, 1), Uy = st.U[1];
            const kF = (G * (P.gCrest * Math.max(Uy, 0) - Uy)) / (v * v);
            const kP = (-P.angle * DEG - pitch) / Math.max(9, v * 0.9);
            const kMin = (G * (-0.15 - Uy)) / (v * v);
            const kp = Math.max(Math.min(kF, kP), kMin);
            return Object.assign({ kp, ky: 0, kr: 0 }, pitch > 2 * DEG ? { mode: 'chain', vSet: P.vChain } : {});
          }
        }
        if (phase === 1) {
          if (st.s - s1 >= P.Ld) phase = 2;
          else return holdCtrl();
        }
        if (pitch >= -0.2 * DEG && phase === 2) return null;
        return forceCtrl(st, P.gPull, 0, 0, { jerkV: 7 });
      } };
  }

  // Generic hill: pull up to θ, hold, crest at gAir until −θ, pull out to level.
  // predicted height lost by a pull-out from pitch θ (<0) at felt gOut
  const pulloutLoss = (v, th, gOut) => { const r = (v * v) / (G * Math.max(gOut - 0.6, 0.5)); return r * (1 - Math.cos(th)) + v * 0.35 * Math.abs(Math.sin(th)); };
  function elHill(P, name = 'Airtime Hill') {
    let phase = 0, s1 = 0, y0 = null;
    return { name, kind: 'hill',
      desc: `${P.gAir < 0 ? 'Ejector' : 'Floater'} airtime · ${P.gAir.toFixed(2)} g at the crest`,
      ctrl(st) {
        const pitch = pitchOf(st.T);
        if (y0 === null) y0 = (P.endY ?? st.p[1]);
        if (phase === 0) { if (pitch >= P.angle * DEG) { phase = 1; s1 = st.s; } else return forceCtrl(st, P.gUp); }
        if (phase === 1) { if (st.s - s1 >= P.hold) phase = 2; else return holdCtrl(); }
        if (phase === 2) { if (pitch <= -P.angle * DEG) { phase = 3; s1 = st.s; } else return forceCtrl(st, P.gAir, 0, 0, { jerkV: 4.5 }); }
        if (phase === 3) {
          if (st.p[1] - pulloutLoss(st.v, pitch, P.gOut) <= y0 || st.s - s1 > 400) phase = 4; else return holdCtrl();
        }
        if (pitch >= -0.2 * DEG) return null;
        return forceCtrl(st, P.gOut);
      } };
  }

  // Clothoid-style vertical loop. The force profile is specified by the pitch
  // angle α already turned: gPeak at the bottom, gTop at the top, ramped in and
  // out. Integrating it produces the familiar tear-drop (curvature grows as the
  // train climbs and slows). A small yaw program offsets the exit by a track width.
  function elLoop(P) {
    let s0 = null, A = 0, tab = [], ti = -1;
    return { name: 'Clothoid Loop', kind: 'loop', inversion: 1,
      desc: `Force-specified loop · ${P.gPeak.toFixed(1)} g in, ${P.gTop.toFixed(2)} g over the top`,
      ctrl(st) {
        if (s0 === null) {
          s0 = st.s; st.pitchAcc = 0; tab = []; ti = -1;
          // yaw program ky = A·sin(α) shifts the exit sideways by ≈ offset metres
          const Lest = 1.95 * (st.v * st.v) / (G * 2.4);
          A = (TAU * P.offset) / (Lest * Lest);
        }
        const a = st.pitchAcc;
        if (a >= TAU - 0.004) return null;
        if (a > Math.PI && ti < 0) ti = tab.length / 2;
        const v = Math.max(st.v, 1);
        const prof = P.gTop + (P.gPeak - P.gTop) * Math.pow(0.5 + 0.5 * Math.cos(a), 1.15);
        const eIn = smooth(0, v * 0.75, st.s - s0);
        const eOut = 1 - smooth(TAU - 1.0, TAU - 0.02, a);
        const gV = 1 + (prof - 1) * eIn * eOut;
        const kyProg = P.side * A * Math.sin(a);
        let kp;
        if (a <= Math.PI) {
          // way up: curvature follows from the wanted force; remember it by angle
          kp = (G * (gV - st.U[1])) / (v * v);
          tab.push(a, kp);
        } else {
          // way down: mirror the climb so the loop is geometrically symmetric,
          // like a real loop; the faster train simply feels a bit more on exit
          const m = TAU - a;
          while (ti > 0 && tab[ti * 2 - 2] > m) ti--;
          const i = Math.max(0, ti - 1), a0 = tab[i * 2], a1 = tab[i * 2 + 2] ?? a0;
          const k0 = tab[i * 2 + 1], k1 = tab[i * 2 + 3] ?? k0;
          kp = a1 > a0 ? k0 + (k1 - k0) * clamp((m - a0) / (a1 - a0), 0, 1) : k0;
          kp = Math.max(kp, 0.002);
        }
        return { kp, ky: kyProg, kr: 0, jerkV: 60, jerkL: 60 };
      } };
  }

  // Zero-g roll: the heart flies a ballistic parabola (felt force = 0) while the
  // track rolls 360° around it. Roll is scheduled on tan(pitch), which is linear
  // in time on a parabola, so the roll rate is constant in time.
  function elZeroG(P) {
    let phase = 0, t0 = 0, r0 = 0;
    return { name: 'Zero-G Roll', kind: 'zerog', inversion: 1,
      desc: `Heartline roll on a ballistic arc · ${P.angle.toFixed(0)}° launch · 0.0 g`,
      ctrl(st) {
        const pitch = pitchOf(st.T);
        if (phase === 0) { if (pitch >= P.angle * DEG) { phase = 1; t0 = Math.tan(pitch); r0 = st.rollAcc; } else return forceCtrl(st, P.gUp); }
        if (phase === 1) {
          if (pitch <= -P.angle * DEG) { phase = 2; }
          else {
            const v = Math.max(st.v, 1);
            // on a parabola tan(pitch) falls linearly with time: d(tan)/dt = −g / vx
            const vx = v * Math.cos(pitch);
            const tNext = Math.tan(pitch) - (G / vx) * (DS / v);
            const fr = clamp((t0 - tNext) / (2 * t0), 0, 1);
            const ease = (x) => x * x * (3 - 2 * x);
            const target = r0 + P.dir * TAU * ease(fr);
            const kr = (target - st.rollAcc) / DS;
            return { kp: (G * (0 - st.U[1])) / (v * v), ky: (G * (0 - st.R[1])) / (v * v), kr, exactRoll: true, jerkV: 9, jerkL: 9 };
          }
        }
        // finish any residual roll, then pull out
        const resid = (r0 + P.dir * TAU) - st.rollAcc;
        if (pitch >= -0.2 * DEG && Math.abs(resid) < 0.01) return null;
        return Object.assign(forceCtrl(st, P.gOut), { kr: clamp(resid / 6, -0.1, 0.1), exactRoll: true });
      } };
  }

  // Banked helix: radius solved every step from the wanted sustained g.
  function elHelix(P) {
    let y0 = null;
    return { name: 'Banked Helix', kind: 'helix',
      desc: `${P.turns * 360}° helix held at ${P.G.toFixed(1)} g · radius tightens as it slows`,
      ctrl(st) {
        if (y0 === null) { y0 = st.yawAcc; }
        if (Math.abs(st.yawAcc - y0) >= P.turns * TAU - 0.03) return null;
        const v = Math.max(st.v, 1);
        const kh = P.dir * Math.min((G * Math.sqrt(P.G * P.G - 1)) / (v * v), 1 / 14);
        const left = P.turns * TAU - Math.abs(st.yawAcc - y0);
        const fade = 0.3 + 0.7 * smooth(0, 1.1, left);
        const floorTheta = Math.atan2(P.floor - st.p[1], 45);
        return pathCtrl(st, kh * fade, Math.max(P.climb * DEG, floorTheta), { gv: 0.6 });
      } };
  }

  // Overbanked turnaround: climb while turning, then dive. The downward curvature
  // over the crest tips the felt-force vector past vertical, so the auto-bank
  // rolls beyond 90° by itself.
  function elTurnaround(P) {
    let y0 = null, s0 = 0;
    return { name: 'Overbanked Turn', kind: 'turn',
      desc: `180° turnaround · banks past vertical because physics says so`,
      ctrl(st) {
        if (y0 === null) { y0 = st.yawAcc; s0 = st.s; }
        const done = Math.abs(st.yawAcc - y0);
        if (done >= Math.PI - 0.01) return null;
        const f = done / Math.PI;
        const theta = (f < 0.4 ? P.climb : -P.climb) * DEG;
        const kh = P.dir * P.k * (0.05 + 0.95 * smooth(0, 30, st.s - s0)) * (1 - 0.6 * smooth(0.85, 1, f));
        return pathCtrl(st, kh, theta, { gv: 1.45, pitchTime: 0.55, maxRR: 1.7 });
      } };
  }

  function elStraight(len, theta, name = 'Transition', o = {}) {
    let s0 = null;
    return { name, kind: 'straight', desc: o.desc || '', ctrl(st) {
      if (s0 === null) s0 = st.s;
      const ran = st.s - s0;
      if (ran >= len) {
        const settled = o.cruise === undefined || (Math.abs(st.p[1] - o.cruise) < 2 && Math.abs(pitchOf(st.T)) < 1.5 * DEG);
        if (settled || ran >= len + 220) return null;
      }
      const th = typeof theta === 'function' ? theta(st) : theta;
      return pathCtrl(st, 0, th, o);
    } };
  }

  // Homing: vector-field guidance onto the station approach line (z = 0, heading +x),
  // with trim brakes capping speed; then the final brake run and the station.
  function elHoming(P) {
    let phase = 0;
    return { name: 'Return', kind: 'homing', desc: 'Vector-field guidance back to the station line',
      ctrl(st) {
        const v = Math.max(st.v, 1);
        const p = st.p;
        const yT = STATION_Y + HEART;
        if (phase === 0) { // run out until well behind the station
          if (p[0] < P.xRun) phase = 1;
          else {
            const th = clamp(Math.atan2(P.cruise - p[1], 70), -14 * DEG, 10 * DEG);
            return Object.assign(pathCtrl(st, 0, th), { mode: 'trim', vSet: P.vMax, decel: 3, vMin: 8 });
          }
        }
        const psi = headingOf(st.T);
        const z = p[2];
        const psiD = -(Math.PI / 2) * (2 / Math.PI) * Math.atan(z / 16);
        const e = wrap(psiD - psi);
        const kmax = Math.min((G * Math.sqrt(3.2 * 3.2 - 1)) / (v * v), 1 / 24);
        const kh = clamp(e * 0.085, -kmax, kmax);
        const th = clamp(Math.atan2(yT - p[1], 60), -12 * DEG, 8 * DEG);
        if (Math.abs(z) < 0.8 && Math.abs(psi) < 2 * DEG && Math.abs(p[1] - yT) < 1.5 && Math.abs(pitchOf(st.T)) < 1 * DEG) return null;
        if (p[0] > P.xLimit) { st.fail = 'overshoot'; return null; }
        return Object.assign(pathCtrl(st, kh, th, { gv: 0.5 }), { mode: 'trim', vSet: P.vMax, decel: 3, vMin: 8 });
      } };
  }

  function elBrakes(P) {
    return { name: 'Final Brakes', kind: 'brakes', desc: 'Magnetic brakes · eddy currents, no friction, no wear',
      ctrl(st) {
        if (st.p[0] >= P.xEnd) return null;
        const yT = STATION_Y + HEART;
        const th = clamp(Math.atan2(yT - st.p[1], 40), -4 * DEG, 4 * DEG);
        const kh = clamp(-st.p[2] * 0.004 - headingOf(st.T) * 0.04, -0.01, 0.01);
        const mode = st.p[0] < P.xDrive ? { mode: 'brake', vSet: 2.6, decel: 4.5 } : { mode: 'drive', vSet: 2.6 };
        return Object.assign(pathCtrl(st, kh, th, { gv: 0.2 }), mode);
      } };
  }

  // ------------------------------------------------------------------ recorder
  function makeRecorder() {
    const a = { p: [], T: [], U: [], R: [], v: [], s: [], gV: [], gL: [], gT: [], el: [] };
    let cur = 0;
    return {
      a, setEl(i) { cur = i; },
      push(st, gV, gL, gT) {
        a.p.push(st.p); a.T.push(st.T); a.U.push(st.U); a.R.push(st.R);
        a.v.push(st.v); a.s.push(st.s); a.gV.push(gV); a.gL.push(gL); a.gT.push(gT); a.el.push(cur);
      },
    };
  }

  function runElement(st, el, rec, maxLen = 2600) {
    resetStats(st);
    const maxN = maxLen / DS;
    for (let i = 0; i < maxN; i++) {
      const c = el.ctrl(st);
      if (!c) return st;
      step(st, c, rec);
      if (st.fail) return st;
    }
    st.fail = 'runaway';
    return st;
  }
  const trial = (st, el) => runElement(cloneState(st), el, null);

  // bisection on a scalar parameter so that metric(param) hits a target
  function solve(lo, hi, f, target, iters = 22) {
    let flo = f(lo) - target;
    for (let i = 0; i < iters; i++) {
      const mid = (lo + hi) / 2, fm = f(mid) - target;
      if ((fm > 0) === (flo > 0)) { lo = mid; flo = fm; } else hi = mid;
    }
    return (lo + hi) / 2;
  }

  // ------------------------------------------------------------------ names
  const NAME_A = ['Solar', 'Velvet', 'Iron', 'Copper', 'Midnight', 'Crimson', 'Silver', 'Ember', 'Cobalt', 'Golden', 'Feral', 'Hollow', 'Electric', 'Paper', 'Quiet'];
  const NAME_B = ['Heartline', 'Comet', 'Falcon', 'Meridian', 'Tempest', 'Kestrel', 'Parabola', 'Vertigo', 'Clothoid', 'Zenith', 'Lantern', 'Riptide', 'Halcyon', 'Aurora', 'Monsoon'];

  // ------------------------------------------------------------------ the designer
  function design(seed, opts = {}) {
    const R = rng(seed);
    const log = [];
    const L = (kind, msg) => log.push({ kind, msg });
    const st = newState();
    const rec = makeRecorder();
    const els = [];
    const name = `${R.pick(NAME_A)} ${R.pick(NAME_B)}`;
    L('info', `Design “${name}” · seed ${seed}`);
    L('info', `Model: point-mass heart path, Δs = ${DS} m, μ = ${MU}, drag k = ${DRAG.toExponential(1)} /m (assumed)`);

    const commit = (el, extra = {}) => {
      const i = els.length;
      rec.setEl(i);
      const s0 = st.s;
      runElement(st, el, rec);
      const S = st.stats;
      els.push(Object.assign({ name: el.name, kind: el.kind, desc: el.desc, inversion: el.inversion || 0, s0, s1: st.s, stats: S }, extra));
      return S;
    };
    const ok = (S, lim = {}) => !S.fail && S.minV >= (lim.minV ?? 5.5) && S.maxGV <= (lim.maxG ?? 5.0) && S.minGV >= (lim.minG ?? -1.2) && S.maxGL <= (lim.maxGL ?? 1.6);
    const tst = (el) => { const t = trial(st, el); return Object.assign({ fail: t.fail, end: t }, t.stats); };

    // 1 · station
    commit(elStation(34), { quiet: true });

    // 2 · lift
    const lift = { angle: R.range(38, 46), vChain: R.range(4.4, 5.2), height: R.range(80, 94) };
    commit(elLift(lift));
    L('ok', `Lift: ${lift.angle.toFixed(1)}° chain at ${lift.vChain.toFixed(1)} m/s to ${lift.height.toFixed(1)} m`);

    // 3 · first drop — solve the straight length so the pull-out bottoms in the ravine
    const drop = { angle: R.range(68, 80), gCrest: R.range(0.25, 0.55), gPull: R.range(3.3, 3.9), vChain: lift.vChain, Ld: 20 };
    const bottomY = -7 + HEART;
    const bottomOf = (P) => tst(elDrop(P)).end.p[1];
    if (bottomOf({ ...drop, Ld: 0 }) < bottomY) {
      // even an immediate pull-out is too deep: solve a shallower drop angle instead
      drop.Ld = 0;
      drop.angle = solve(40, drop.angle, (a) => bottomOf({ ...drop, angle: a }), bottomY);
    } else drop.Ld = solve(0, 120, (Ld) => -bottomOf({ ...drop, Ld }), -bottomY);
    const dS = commit(elDrop(drop));
    L('ok', `Drop: ${drop.angle.toFixed(1)}° — solved straight section ${drop.Ld.toFixed(1)} m so the pull-out bottoms at ${(dS.minY - HEART).toFixed(1)} m · ${(st.v * 3.6).toFixed(0)} km/h`);

    const CRUISE = 4.5;
    const transition = (len, name = 'Transition') => commit(elStraight(len, (s) => clamp(Math.atan2(CRUISE - s.p[1], 45), -10 * DEG, 12 * DEG), 'Transition', { cruise: CRUISE }), { quiet: true, name });

    commit(elStraight(R.range(12, 22), 0), { quiet: true, name: 'Transition' });

    // 4 · camelback: solve the hold length so the crest reaches ~60 % of the lift
    {
      const P = { angle: R.range(38, 48), gUp: 2.3, gAir: R.range(-0.45, -0.1), gOut: 3.0, hold: 10 };
      const target = lift.height * R.range(0.56, 0.68);
      const crest = (Q) => tst(elHill(Q, 'Camelback')).maxY;
      if (crest({ ...P, hold: 0 }) > target) { P.hold = 0; P.angle = solve(12, P.angle, (a) => crest({ ...P, angle: a }), target); }
      else P.hold = solve(0, 80, (h) => crest({ ...P, hold: h }), target);
      const S = tst(elHill(P, 'Camelback'));
      if (ok(S)) { commit(elHill(P, 'Camelback')); L('ok', `Camelback: crest ${S.maxY.toFixed(1)} m, ${P.gAir.toFixed(2)} g ejector airtime, ${S.air.toFixed(2)} s below 0.2 g`); }
      else L('warn', `Camelback rejected (${S.fail || 'limits'}) — skipped`);
    }
    transition(R.range(14, 24));

    // 5 · loop: solve gTop so the loop is a target height; reject if energy is short
    {
      const side = R.chance(0.5) ? 1 : -1;
      const P = { gPeak: R.range(3.6, 4.3), gTop: 1, offset: 5.2, side };
      const want = R.range(40, 50);
      const height = (P2) => { const S = tst(elLoop(P2)); return S.fail ? 0 : S.maxY - S.minY; };
      P.gTop = solve(-0.1, 2.6, (gt) => -height({ ...P, gTop: gt }), -want);
      const lateral = (Q) => { const t = trial(st, elLoop(Q)); return Math.abs(v3.dot(v3.sub(t.p, st.p), st.R)); };
      P.offset = solve(0.5, 20, (o) => lateral({ ...P, offset: o }), 6.4, 16);
      const S = tst(elLoop(P));
      if (ok(S, { minV: 6 }) && S.minGV > -0.3) {
        commit(elLoop(P));
        L('ok', `Loop: solved top force ${P.gTop.toFixed(2)} g → ${(S.maxY - S.minY).toFixed(1)} m tall, ${S.minV.toFixed(1)} m/s over the top`);
      } else L('warn', `Loop rejected: ${S.fail || `minV ${S.minV.toFixed(1)} m/s / top ${S.minGV.toFixed(2)} g`} — insufficient energy`);
    }
    transition(R.range(10, 18));

    // 6 · overbanked turnaround
    const dir = R.chance(0.5) ? 1 : -1;
    {
      let P = { dir, k: 1 / R.range(36, 46), climb: R.range(20, 28) };
      let S = tst(elTurnaround(P));
      let tries = 0;
      while (!ok(S, { maxGL: 1.0, minV: 7 }) && tries++ < 8) { P = { ...P, climb: P.climb * 0.8, k: P.k * 0.96 }; S = tst(elTurnaround(P)); }
      commit(elTurnaround(P));
      L(ok(S) ? 'ok' : 'warn', `Turnaround: radius ${(1 / P.k).toFixed(0)} m, crest ${S.maxY.toFixed(1)} m, lateral ≤ ${S.maxGL.toFixed(2)} g`);
    }
    transition(R.range(16, 26));

    // 7 · back leg: shuffle zero-g roll, helix and a run of hops
    const pool = ['zerog', 'helix', 'hops'];
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    for (const k of pool) {
      if (k === 'zerog') {
        const P = { angle: R.range(24, 32), gUp: 2.2, gOut: 2.4, dir: R.chance(0.5) ? 1 : -1 };
        let S = tst(elZeroG(P));
        while (!ok(S, { minV: 7 }) && P.angle > 14) { P.angle -= 3; S = tst(elZeroG(P)); }
        if (ok(S, { minV: 7 })) { commit(elZeroG(P)); L('ok', `Zero-G roll: ${P.angle.toFixed(0)}° arc, ${S.air.toFixed(2)} s weightless, crest ${S.maxY.toFixed(1)} m`); }
        else L('warn', 'Zero-G roll rejected: not enough speed for a safe arc');
      } else if (k === 'helix') {
        // climb first so a descending helix has room to clear its own entry
        commit(elStraight(70, (s) => clamp(Math.atan2(26 - s.p[1], 30), -8 * DEG, 14 * DEG), 'Transition'), { quiet: true });
        const P = { G: R.range(2.6, 3.2), turns: 1, dir: -dir, climb: R.range(-8.5, -7), floor: 7 };
        const S = tst(elHelix(P));
        if (ok(S, { minV: 7 })) { commit(elHelix(P)); L('ok', `Helix: ${P.G.toFixed(1)} g sustained, ${S.maxGL.toFixed(2)} g lateral peak`); }
        else L('warn', `Helix rejected (${S.fail || 'limits'})`);
      } else {
        const n = 2 + Math.floor(R() * 2);
        for (let h = 0; h < n; h++) {
          const P = { angle: R.range(18, 26) - h * 2, gUp: 2.0, gAir: R.range(-0.35, 0.05), gOut: 2.4, hold: R.range(0, 6) };
          const S = tst(elHill(P, 'Bunny Hop'));
          if (ok(S, { minV: 7 })) { commit(elHill(P, 'Bunny Hop')); L('ok', `Bunny hop ${h + 1}: ${P.gAir.toFixed(2)} g, ${S.air.toFixed(2)} s of airtime`); }
          else { L('warn', `Bunny hop ${h + 1} rejected (${S.fail || 'limits'})`); break; }
          transition(R.range(6, 12));
        }
      }
      transition(R.range(14, 22));
    }

    // 8 · return to the station
    commit(elHoming({ xRun: -150, xLimit: -30, cruise: 6, vMax: 15 }), { name: 'Return' });
    if (st.fail) L('warn', `Return guidance failed: ${st.fail}`);
    else L('ok', `Return: guided onto the station line at x = ${st.p[0].toFixed(0)} m`);
    commit(elBrakes({ xEnd: -0.25, xDrive: -14 }));
    if (st.fail) L('warn', `Brake run: ${st.fail}`);

    return finish({ seed, name, rec: rec.a, els, log, st, lift });
  }

  // ------------------------------------------------------------------ post-processing
  function finish(D) {
    const a = D.rec, n = a.p.length;
    // close the loop: spread the small residual between the end and the station start
    const p0 = [0, STATION_Y + HEART, 0], pe = a.p[n - 1];
    const err = v3.sub(p0, pe);
    const fadeLen = 80;
    const sEnd = a.s[n - 1];
    for (let i = 0; i < n; i++) {
      const w = smooth(sEnd - fadeLen, sEnd, a.s[i]);
      if (w > 0) a.p[i] = v3.addScaled(a.p[i], err, w);
    }
    const closeErr = v3.len(err);
    // pack into typed arrays
    const N = n;
    const P = new Float32Array(N * 3), T = new Float32Array(N * 3), U = new Float32Array(N * 3), Rr = new Float32Array(N * 3);
    const V = new Float32Array(N), S = new Float32Array(N), GV = new Float32Array(N), GL = new Float32Array(N), GT = new Float32Array(N), EL = new Uint16Array(N);
    for (let i = 0; i < N; i++) {
      for (let k = 0; k < 3; k++) { P[i * 3 + k] = a.p[i][k]; T[i * 3 + k] = a.T[i][k]; U[i * 3 + k] = a.U[i][k]; Rr[i * 3 + k] = a.R[i][k]; }
      V[i] = a.v[i]; S[i] = a.s[i] - a.s[0]; GV[i] = a.gV[i]; GL[i] = a.gL[i]; GT[i] = a.gT[i]; EL[i] = a.el[i];
    }
    const length = S[N - 1];
    const ds = length / (N - 1);

    // independent check: recompute felt forces by finite differences of the
    // recorded geometry and speed, and compare to what the designer intended
    const meas = verify(P, U, Rr, V, ds);
    let dev = 0;
    for (let i = 10; i < N - 10; i++) dev = Math.max(dev, Math.abs(meas.gV[i] - GV[i]));

    // clearance: non-adjacent parts of the heart path must stay ≥ 4.0 m apart
    const clear = clearance(P, N, ds);

    // headline statistics
    let vmax = 0, gmax = -9, gmin = 9, glmax = 0, ymax = -1e9, ymin = 1e9, air = 0, t = 0;
    for (let i = 0; i < N; i++) {
      vmax = Math.max(vmax, V[i]); gmax = Math.max(gmax, GV[i]); gmin = Math.min(gmin, GV[i]); glmax = Math.max(glmax, Math.abs(GL[i]));
      ymax = Math.max(ymax, P[i * 3 + 1]); ymin = Math.min(ymin, P[i * 3 + 1]);
      const dt = ds / Math.max(V[i], 0.5); t += dt; if (GV[i] < 0.2) air += dt;
    }
    const els = D.els.filter((e) => e.s1 - e.s0 > 0.4).map((e) => ({ ...e, i0: Math.round((e.s0 - a.s[0]) / ds), i1: Math.round((e.s1 - a.s[0]) / ds) }));
    // measure the real bank angle of every element (relative to the level frame)
    for (const e of els) {
      let mb = 0;
      for (let i = e.i0; i < Math.min(e.i1, N); i++) {
        const t = [T[i * 3], T[i * 3 + 1], T[i * 3 + 2]], u = [U[i * 3], U[i * 3 + 1], U[i * 3 + 2]];
        if (Math.abs(t[1]) > 0.9) continue;
        const Lv = v3.norm(v3.sub([0, 1, 0], v3.scale(t, t[1]))), Rl = v3.norm(v3.cross(t, Lv));
        mb = Math.max(mb, Math.abs(Math.atan2(v3.dot(u, Rl), v3.dot(u, Lv))));
      }
      e.maxBank = mb / DEG;
      if (e.kind === 'turn') {
        e.name = e.maxBank > 91 ? 'Overbanked Turn' : 'Banked Turnaround';
        e.desc = e.maxBank > 91 ? `180° turnaround · tips to ${e.maxBank.toFixed(0)}° because the crest unloads the rider`
          : `180° turnaround · auto-banked to ${e.maxBank.toFixed(0)}° for zero lateral g`;
      }
    }
    const inversions = els.reduce((k, e) => k + (e.inversion || 0), 0);
    D.log.push({ kind: dev < 0.15 ? 'ok' : 'warn', msg: `Verification: finite-difference forces match the design within ${dev.toFixed(3)} g` });
    D.log.push({ kind: clear.min >= 4.0 ? 'ok' : 'warn', msg: `Clearance: closest pass between separate track sections ${clear.min.toFixed(1)} m` });
    D.log.push({ kind: closeErr < 8 ? 'ok' : 'warn', msg: `Circuit closed with a ${closeErr.toFixed(2)} m correction blended over the last ${fadeLen} m` });
    return {
      seed: D.seed, name: D.name, N, ds, length, P, T, U, R: Rr, V, S, GV, GL, GT, EL, els, log: D.log,
      meas, verifyDev: dev, clearance: clear.min, closeErr, failed: !!D.st.fail,
      stats: { vmax, gmax, gmin, glmax, height: ymax - HEART, depth: ymin - HEART, lift: D.lift.height - HEART, air, time: t, inversions, length },
      HEART, STATION_Y,
    };
  }

  function verify(P, U, R, V, ds) {
    const N = V.length, gV = new Float32Array(N), gL = new Float32Array(N);
    const k = 2; // central difference over ±1 m
    for (let i = k; i < N - k; i++) {
      const a = [], b = [];
      for (let j = 0; j < 3; j++) { a.push(P[(i - k) * 3 + j]); b.push(P[(i + k) * 3 + j]); }
      const c = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
      // curvature vector by second difference
      const h = k * ds;
      const curv = [(a[0] - 2 * c[0] + b[0]) / (h * h), (a[1] - 2 * c[1] + b[1]) / (h * h), (a[2] - 2 * c[2] + b[2]) / (h * h)];
      const v = V[i];
      const f = [curv[0] * v * v, curv[1] * v * v + G, curv[2] * v * v];
      gV[i] = (f[0] * U[i * 3] + f[1] * U[i * 3 + 1] + f[2] * U[i * 3 + 2]) / G;
      gL[i] = (f[0] * R[i * 3] + f[1] * R[i * 3 + 1] + f[2] * R[i * 3 + 2]) / G;
    }
    return { gV, gL };
  }

  function clearance(P, N, ds) {
    const cell = 6, grid = new Map(), key = (x, y, z) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
    const stepI = Math.max(1, Math.round(1 / ds));
    for (let i = 0; i < N; i += stepI) {
      const k = key(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(i);
    }
    const sep = Math.round(40 / ds);
    let min = 1e9, at = -1;
    for (let i = 0; i < N; i += stepI) {
      const cx = Math.floor(P[i * 3] / cell), cy = Math.floor(P[i * 3 + 1] / cell), cz = Math.floor(P[i * 3 + 2] / cell);
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
        const list = grid.get(`${cx + dx},${cy + dy},${cz + dz}`);
        if (!list) continue;
        for (const j of list) {
          const di = Math.abs(i - j);
          if (di < sep || N - di < sep) continue;
          const d = Math.hypot(P[i * 3] - P[j * 3], P[i * 3 + 1] - P[j * 3 + 1], P[i * 3 + 2] - P[j * 3 + 2]);
          if (d < min) { min = d; at = i; }
        }
      }
    }
    return { min: min === 1e9 ? 99 : min, at };
  }

  // Try the seed; if a design fails a hard check, re-plan with a derived seed.
  function designValid(seed) {
    let s = seed >>> 0, d, tries = 0;
    const notes = [];
    for (;;) {
      d = design(s);
      const bad = d.failed || d.clearance < 4.0 || d.closeErr > 12;
      if (!bad || tries >= 12) break;
      notes.push(`Seed ${s} rejected (${d.failed ? 'guidance failure' : d.clearance < 4.0 ? `clearance ${d.clearance.toFixed(1)} m` : `closure ${d.closeErr.toFixed(1)} m`}) → re-planning`);
      s = (Math.imul(s ^ 0x5bd1e995, 2654435761) + 12345) >>> 0;
      tries++;
    }
    d.log = notes.map((m) => ({ kind: 'warn', msg: m })).concat(d.log);
    d.requestedSeed = seed;
    return d;
  }

  HL.designer = { design, designValid, G, HEART, STATION_Y };
})(globalThis.HL = globalThis.HL || {});
