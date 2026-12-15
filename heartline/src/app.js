/* HEARTLINE · app.js — the ride: simulation clock, cameras and the auto-director,
   instruments, telemetry, blueprint, intro / end cards and input. */
(function (HL) {
  'use strict';
  const { v3, m4, clamp, smooth, lerp, DEG } = HL;
  const $ = (id) => document.getElementById(id);
  const Q = new URLSearchParams(location.search);

  const ENVS = {
    golden: {
      name: '☀︎ Golden', sunDir: v3.norm([-0.62, 0.2, -0.42]), sunCol: [2.7, 1.72, 0.98],
      zenith: [0.13, 0.24, 0.52], horizon: [1.05, 0.62, 0.42], ground: [0.22, 0.17, 0.14], fog: 0.00013, lamps: 0.25, night: 0, exposure: 0.95, bloom: 0.45,
    },
    night: {
      name: '☾ Night', sunDir: v3.norm([0.45, 0.6, 0.3]), sunCol: [0.085, 0.11, 0.2],
      zenith: [0.006, 0.01, 0.03], horizon: [0.07, 0.05, 0.12], ground: [0.015, 0.015, 0.02], fog: 0.0002, lamps: 1.6, night: 1, exposure: 1.1, bloom: 1.15,
    },
  };

  // ---------------------------------------------------------------- state
  let R, gl, audio, D, W = null, look, env = Q.get('night') ? ENVS.night : ENVS.golden;
  const sim = { s: 0, total: 0, lapStart: 0, dwell: 0, phase: 'dwell', paused: false, warp: 1, time: 0, lapDone: false, mode: 'intro' };
  const cam = { mode: Q.get('cam') || 'director', eye: [0, 50, 0], target: [0, 0, 0], up: [0, 1, 0], fov: 60, shot: null, shotT: 0, lastEl: -1,
    orbit: { yaw: 0.6, pitch: 0.38, dist: 520, target: [0, 20, 0], user: 0 }, side: null, g: [0, 0] };
  const CARS = 6, CAR_GAP = 2.75, STOP_S = 27;
  const build = { f: 1, active: false, doneAt: 0, shown: 0, waitRide: false };
  let lastInput = performance.now();
  let elAt = null, hudTick = 0, frameMs = 16, scale = 1, lastT = 0, fade = 0, endTimer = 0, gTrail = [];

  // ---------------------------------------------------------------- boot
  function boot() {
    const canvas = $('gl');
    R = HL.createRenderer(canvas);
    if (!R) { $('fallback').classList.remove('hidden'); $('intro').classList.add('hidden'); return; }
    gl = R.gl;
    audio = HL.createAudio();
    bindUI();
    const seed = Q.get('seed') ? parseInt(Q.get('seed'), 10) >>> 0 : (Math.random() * 1e9) >>> 0;
    newDesign(seed);
    if (Q.get('autoplay')) startRide(false);
    if (Q.get('hud') === '0') document.body.classList.add('clean');
    window.addEventListener('resize', onResize);
    onResize();
    requestAnimationFrame(frame);
  }

  // ---------------------------------------------------------------- design → world
  function newDesign(seed) {
    const t0 = performance.now();
    D = HL.designer.designValid(seed);
    const pal = HL.scene.PALETTES[D.seed % HL.scene.PALETTES.length];
    document.documentElement.style.setProperty('--accent', pal.spine);
    if (W) for (const k of ['terrain', 'water', 'track', 'supports', 'trees', 'station', 'lead', 'car']) W[k].dispose();
    look = HL.scene.trackLookup(D);
    const terrain = HL.scene.buildTerrain(D, D.seed);
    const sup = HL.scene.buildSupports(D, terrain, pal);
    const trees = HL.scene.buildTrees(D, terrain, D.seed);
    W = {
      pal, terrainData: terrain,
      terrain: R.upload(terrain.mesh), water: R.upload(terrain.water),
      track: R.upload(HL.scene.buildTrack(D, pal)), supports: R.upload(sup.mesh), trees: R.upload(trees.mesh),
      station: R.upload(HL.scene.buildStation(D, pal)),
      lead: R.upload(HL.scene.buildCar(pal, true, D.seed)), car: R.upload(HL.scene.buildCar(pal, false, D.seed + 1)),
      counts: { supports: sup.count, trees: trees.count },
    };
    // element index per sample
    elAt = new Int16Array(D.N).fill(-1);
    D.els.forEach((e, k) => { for (let i = Math.max(0, e.i0); i < Math.min(D.N, e.i1 + 1); i++) elAt[i] = k; });
    // light frustum fitted to the ride
    const b = terrain.bounds;
    W.center = [b.cx, 20, b.cz];
    W.radius = Math.max(b.maxX - b.minX, b.maxZ - b.minZ) / 2 + 80;
    cam.orbit.target = [b.cx, 25, b.cz];
    cam.orbit.dist = W.radius * 1.3;
    updateLight();
    // reset ride
    sim.s = STOP_S; sim.total = STOP_S; sim.lapStart = STOP_S; sim.phase = 'dwell'; sim.dwell = 3.2; sim.lapDone = false; sim.warp = 1;
    cam.shot = null; cam.lastEl = -1; cam.side = null; gTrail = [];
    W.buildMs = performance.now() - t0;
    fillStaticUI();
    fade = 0;
    // the track "builds itself" on screen while the design log streams in
    build.f = Q.get('nobuild') ? 1 : 0; build.active = build.f < 1; build.shown = 0;
    $('tkName').textContent = D.name;
    $('tkLines').innerHTML = '';
    $('tkTitle').textContent = 'DESIGNER · LIVE';
    $('ticker').classList.toggle('hidden', !build.active);
    $('ticker').classList.remove('fade');
  }

  function updateLight() {
    const c = W.center, r = W.radius, s = env.sunDir;
    const eye = v3.addScaled(c, s, 2000);
    const view = m4.lookAt(eye, c, Math.abs(s[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0]);
    W.lightVP = m4.mul(m4.ortho(-r, r, -r, r, 100, 4200), view);
  }

  // ---------------------------------------------------------------- simulation
  const vAt = (s) => look.at(s).v;
  function stepSim(dt) {
    if (sim.paused || build.active) return;
    const h = dt * sim.warp;
    sim.time += h;
    if (sim.phase === 'dwell') {
      sim.dwell -= h;
      if (sim.dwell <= 0) { sim.phase = 'ride'; sim.lapStart = sim.total; }
      return;
    }
    // integrate s with sub-steps against the designed speed profile
    let rem = h;
    while (rem > 0) {
      const d = Math.min(rem, 1 / 120);
      sim.total += vAt(sim.total) * d;
      rem -= d;
    }
    sim.s = ((sim.total % D.length) + D.length) % D.length;
    if (sim.total - sim.lapStart >= D.length) { // back in the station
      sim.total = sim.lapStart + D.length; sim.s = STOP_S;
      sim.phase = 'dwell'; sim.dwell = 4;
      sim.lapDone = true; onLapDone();
    }
  }

  function trainState() {
    const f = look.at(sim.total + 0.35);
    const i = f.i;
    const k = Math.min(D.N - 1, i);
    return { f, i: k, v: sim.phase === 'dwell' ? 0 : f.v, gV: sim.phase === 'dwell' ? 1 : D.GV[k], gL: sim.phase === 'dwell' ? 0 : D.GL[k],
      h: f.p[1] - D.HEART - D.STATION_Y, el: elAt[k] };
  }

  // ---------------------------------------------------------------- cameras
  const UPW = [0, 1, 0];
  const damp = (a, b, k, dt) => v3.lerp(a, b, 1 - Math.exp(-k * dt));
  const horiz = (t) => { const h = [t[0], 0, t[2]]; return v3.len(h) < 1e-3 ? [1, 0, 0] : v3.norm(h); };

  function groundAt(x, z) { return W.terrainData.heightAt(x, z); }
  function safeEye(p, min = 1.8) { const g = groundAt(p[0], p[2]); return [p[0], Math.max(p[1], g + min), p[2]]; }

  // a trackside position for element e, on whichever side is clearer
  function sidePosFor(e, kind) {
    const m = clamp(Math.round((e.i0 + e.i1) / 2), 0, D.N - 1);
    const P = [D.P[m * 3], D.P[m * 3 + 1], D.P[m * 3 + 2]], T = [D.T[m * 3], D.T[m * 3 + 1], D.T[m * 3 + 2]];
    let c = P;
    if (kind === 'loop') { // centre of the loop: average of its samples
      let sx = 0, sy = 0, sz = 0, n = 0;
      for (let i = e.i0; i < e.i1; i += 4) { sx += D.P[i * 3]; sy += D.P[i * 3 + 1]; sz += D.P[i * 3 + 2]; n++; }
      c = [sx / n, sy / n, sz / n];
    }
    const h = horiz(kind === 'loop' ? [D.T[e.i0 * 3], 0, D.T[e.i0 * 3 + 2]] : T);
    const r = [-h[2], 0, h[0]];
    const dist = kind === 'loop' ? 46 : kind === 'lift' ? 55 : kind === 'brakes' || kind === 'station' ? 22 : 40;
    let best = null, bestScore = -1e9;
    for (const sgn of [1, -1]) for (const fwd of [0, 0.4, -0.4]) {
      const dir = v3.norm(v3.add(v3.scale(r, sgn), v3.scale(h, fwd)));
      const p = v3.addScaled(c, dir, dist);
      const g = groundAt(p[0], p[2]);
      p[1] = Math.max(g + 2, kind === 'loop' ? c[1] - 10 : c[1] - 4);
      // prefer low, unobstructed spots
      let score = -Math.abs(p[1] - g) * 0.3;
      for (let i = 0; i < D.N; i += 8) { const d = Math.hypot(D.P[i * 3] - p[0], D.P[i * 3 + 1] - p[1], D.P[i * 3 + 2] - p[2]); if (d < 9) score -= 50; }
      if (score > bestScore) { bestScore = score; best = p; }
    }
    return best;
  }

  const SHOTS = { station: 'crane', lift: 'side', drop: 'pov', hill: 'pov', loop: 'side', turn: 'drone', zerog: 'pov', helix: 'drone', homing: 'chase', brakes: 'side', straight: null };
  function director(ts, dt) {
    const e = D.els[ts.el];
    cam.shotT += dt;
    const kind = sim.phase === 'dwell' ? 'station' : e ? e.kind : 'straight';
    let want = cam.shot;
    if (ts.el !== cam.lastEl && e && e.kind !== 'straight') {
      cam.lastEl = ts.el;
      let s = SHOTS[kind];
      if (kind === 'hill') s = e.name === 'Camelback' ? 'side' : (cam.shot === 'pov' ? 'chase' : 'pov');
      if (s && (cam.shotT > 2.2 || !cam.shot)) { want = s; if (s === 'side') cam.side = sidePosFor(e, kind); }
    }
    // lift: cut to the front seat for the crest
    if (kind === 'lift' && e && ts.f.p[1] > D.stats.lift * 0.8 && cam.shot !== 'pov') want = 'pov';
    if (!want) want = 'chase';
    if (cam.shotT > 11 && kind !== 'drop' && kind !== 'zerog') { want = want === 'pov' ? 'chase' : 'pov'; }
    if (want !== cam.shot) { cam.shot = want; cam.shotT = 0; cam.cut = true; }
    // time-warp through the slow bits, only when directing
    sim.warp = (kind === 'homing' || (kind === 'lift' && ts.f.p[1] < D.stats.lift * 0.75) || (sim.phase === 'dwell' && sim.mode === 'ride')) ? 2.5 : 1;
    return cam.shot;
  }

  function computeCamera(dt) {
    const ts = trainState();
    let mode = cam.mode;
    if (sim.mode === 'intro' || build.active) mode = 'orbit';
    if (mode === 'director') mode = director(ts, dt); else sim.warp = Q.get('warp') ? +Q.get('warp') : 1;
    const cut = cam.cut; cam.cut = false;
    const front = ts.f, mid = look.at(sim.total - CAR_GAP * 2.5), tail = look.at(sim.total - CAR_GAP * (CARS - 1));
    let eye, target, up = UPW, fov = 55;
    // smoothed g for head motion
    cam.g[0] = lerp(cam.g[0], ts.gV, 1 - Math.exp(-dt * 8));
    cam.g[1] = lerp(cam.g[1], ts.gL, 1 - Math.exp(-dt * 8));
    if (mode === 'pov') {
      const f = look.at(sim.total + 0.55);
      eye = v3.add(f.p, v3.add(v3.scale(f.U, 0.5 - (cam.g[0] - 1) * 0.045), v3.scale(f.R, -cam.g[1] * 0.06)));
      const ahead = look.at(sim.total + 16).p;
      const dir = v3.norm(v3.add(v3.scale(f.T, 0.72), v3.scale(v3.norm(v3.sub(ahead, eye)), 0.28)));
      target = v3.add(eye, dir);
      up = f.U; fov = 80;
      cam.eye = eye; cam.target = target; cam.up = up;
    } else {
      if (mode === 'chase') {
        const hb = horiz(tail.T), r = [-hb[2], 0, hb[0]];
        eye = v3.add(tail.p, v3.add(v3.add(v3.scale(hb, -13), v3.scale(r, 3.5)), [0, 6, 0]));
        target = v3.addScaled(mid.p, front.T, 6);
        fov = 62;
        eye = cut ? eye : damp(cam.eye, eye, 3.2, dt);
      } else if (mode === 'drone') {
        const h = horiz(mid.T), r = [-h[2], 0, h[0]];
        eye = v3.add(mid.p, v3.add(v3.add(v3.scale(h, -30), v3.scale(r, 26)), [0, 26, 0]));
        target = mid.p; fov = 58;
        eye = cut ? eye : damp(cam.eye, eye, 1.4, dt);
      } else if (mode === 'side') {
        if (!cam.side || cam.mode === 'side' && cam.sideEl !== ts.el && D.els[ts.el] && D.els[ts.el].kind !== 'straight') {
          const e = D.els[ts.el];
          if (e) { cam.side = sidePosFor(e, e.kind); cam.sideEl = ts.el; }
        }
        eye = cam.side || v3.add(front.p, [30, 10, 30]);
        target = mid.p;
        const dist = v3.dist(eye, target);
        fov = clamp((2 * Math.atan(30 / dist)) / DEG, 18, 62);
      } else if (mode === 'crane') {
        const c = look.at(STOP_S - 8);
        const a = sim.time * 0.12;
        eye = v3.add(c.p, [Math.cos(a) * 9 - 14, 7 + Math.sin(a * 0.7) * 2, 24 + Math.sin(a) * 4]);
        target = v3.add(c.p, [4, 0, 0]); fov = 52;
        eye = cut ? eye : damp(cam.eye, eye, 2, dt);
      } else { // orbit
        const o = cam.orbit;
        if (o.user <= 0) o.yaw += dt * (build.active ? 0.07 : sim.mode === 'intro' ? 0.045 : 0.03); else o.user -= dt;
        const head = build.active ? look.at(build.f * D.length).p : mid.p;
        target = sim.mode === 'intro' || build.active ? v3.lerp(o.target, head, build.active ? 0.3 : 0.12) : o.target;
        o.zoom = lerp(o.zoom ?? 1, build.active ? 0.62 : 1, 1 - Math.exp(-dt * 0.8));
        const dd = o.dist * o.zoom;
        eye = v3.add(target, [Math.cos(o.yaw) * Math.cos(o.pitch) * dd, Math.sin(o.pitch) * dd, Math.sin(o.yaw) * Math.cos(o.pitch) * dd]);
        fov = 42;
      }
      eye = safeEye(eye);
      cam.eye = eye; cam.target = target; cam.up = UPW;
    }
    cam.fov = cut ? fov : lerp(cam.fov, fov, 1 - Math.exp(-dt * 4));
    return { ts, mode };
  }

  // ---------------------------------------------------------------- frame
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - (lastT || now)) / 1000);
    lastT = now;
    frameMs = lerp(frameMs, dt * 1000, 0.05);
    adaptQuality();
    stepSim(dt);
    const { ts, mode } = computeCamera(dt);
    const canvas = gl.canvas, aspect = canvas.width / canvas.height;
    const proj = m4.perspective(cam.fov * DEG, aspect, 0.25, 7000);
    const view = m4.lookAt(cam.eye, cam.target, cam.up);
    const vp = m4.mul(proj, view);
    // train models
    const draws = [
      { mesh: W.terrain, castShadow: true, detail: 1 },
      { mesh: W.water, water: true },
      { mesh: W.track, castShadow: true, spec: 0.9, ranges: build.f < 1 ? W.track.ranges.map(([a, n]) => [a, Math.floor((n * build.f) / 3) * 3]) : null },
      { mesh: W.supports, castShadow: true, spec: 0.3, ranges: build.f < 1 ? [[0, supportsUpTo(build.f)]] : null },
      { mesh: W.station, castShadow: true, spec: 0.2 },
      { mesh: W.trees, castShadow: true },
    ];
    for (let c = 0; c < (build.f < 1 ? 0 : CARS); c++) {
      const f = look.at(sim.total - c * CAR_GAP);
      const o = v3.addScaled(f.p, f.U, -D.HEART);
      draws.push({ mesh: c === 0 ? W.lead : W.car, model: m4.basis(f.T, f.U, f.R, o), castShadow: true, spec: 0.7 });
    }
    fade = Math.min(1, fade + dt * 1.2);
    updateBuild(dt);
    const pov = mode === 'pov';
    const speedBlur = pov ? clamp((ts.v - 18) / 26, 0, 1) : 0;
    const gRed = clamp((cam.g[0] - 3.3) / 1.2, 0, 1);
    R.render({
      vp, invVP: m4.invert(vp), camPos: cam.eye, lightVP: W.lightVP, env, t: sim.time + now / 1000 * 0.2, draws,
      post: { exposure: env.exposure, speedBlur, aberr: pov ? clamp(Math.abs(cam.g[0] - 1) - 1.4, 0, 2) * 0.6 + speedBlur * 0.3 : 0, vignette: 0.75 + (pov ? gRed * 2.2 : 0), fade: smooth(0, 1, fade), bloom: env.bloom },
    });
    // audio
    audio.update({ v: ts.v, gV: ts.gV, kind: D.els[ts.el] ? D.els[ts.el].kind : '', dist: v3.dist(cam.eye, ts.f.p), pov, dt: dt * sim.warp, playing: !sim.paused && sim.phase === 'ride' });
    updateHUD(ts, dt);
    window.__hl_frames = (window.__hl_frames || 0) + 1;
  }

  function supportsUpTo(f) {
    const m = W.supports.marks; let end = 0;
    for (const [frac, idx] of m) { if (frac > f) break; end = idx; }
    return end;
  }
  function updateBuild(dt) {
    if (!build.active) {
      if (build.doneAt && performance.now() - build.doneAt > (sim.mode === 'intro' ? 9000 : 2500)) { $('ticker').classList.add('fade'); build.doneAt = 0; }
      // attract mode: nobody touched anything — start the show by itself
      if (sim.mode === 'intro' && !Q.get('stay') && performance.now() - lastInput > 26000) startRide(false);
      return;
    }
    build.f = Math.min(1, build.f + dt / 7);
    $('tkBar').style.width = `${(build.f * 100).toFixed(1)}%`;
    const lines = D.log, want = Math.min(lines.length, Math.floor(build.f * (lines.length + 1)));
    const ol = $('tkLines');
    while (build.shown < want) {
      const l = lines[build.shown++], li = document.createElement('li');
      li.className = l.kind; li.textContent = l.msg; ol.appendChild(li);
      while (ol.children.length > 10) ol.removeChild(ol.firstChild);
    }
    if (build.f >= 1) {
      build.active = false; build.doneAt = performance.now();
      $('tkTitle').textContent = `DESIGNED & VERIFIED IN ${fmt(W.buildMs)} MS`;
      if (build.waitRide) { build.waitRide = false; startRide(false); }
    }
  }
  function adaptQuality() {
    const t = performance.now();
    if (!adaptQuality.t) adaptQuality.t = t;
    if (t - adaptQuality.t < 1200) return;
    adaptQuality.t = t;
    const before = scale;
    if (frameMs > 24) scale = Math.max(0.5, scale - 0.1); else if (frameMs < 15 && scale < 1) scale = Math.min(1, scale + 0.05);
    if (scale !== before) onResize();
  }
  function onResize() {
    const dpr = Math.min(window.devicePixelRatio || 1, Q.get('dpr') ? +Q.get('dpr') : 2) * scale;
    const c = gl.canvas, w = Math.max(2, Math.floor(innerWidth * dpr)), h = Math.max(2, Math.floor(innerHeight * dpr));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    R.resize(w, h);
    drawTeleBg();
  }

  // ---------------------------------------------------------------- HUD
  const fmt = (x, d = 0) => (Math.abs(x) < 1e-9 ? 0 : x).toFixed(d);
  function fillStaticUI() {
    const s = D.stats;
    $('rideName').textContent = D.name;
    $('rideMeta').textContent = `seed ${D.requestedSeed}${D.seed !== D.requestedSeed ? ` → ${D.seed}` : ''} · ${W.pal.name} · ${fmt(s.length)} m`;
    $('introStats').innerHTML = `${D.name} · ${fmt(s.length)} m · ${fmt(s.lift)} m lift · ${fmt(s.vmax * 3.6)} km/h · ${fmt(s.gmax, 1)} g peak · ${fmt(s.air, 1)} s airtime · ${s.inversions} inversions · designed in ${fmt(W.buildMs)} ms`;
    // stats grid
    const cells = [
      [fmt(s.length), 'TRACK  m'], [fmt(s.lift), 'LIFT  m'], [fmt(s.vmax * 3.6), 'TOP  km/h'],
      [fmt(s.gmax, 2), 'PEAK  g'], [fmt(s.gmin, 2), 'MIN  g'], [fmt(s.air, 1), 'AIRTIME  s'],
      [s.inversions, 'INVERSIONS'], [fmt(s.time), 'RIDE  s'], [fmt(D.verifyDev, 2), 'VERIFY Δg'],
    ];
    $('statGrid').innerHTML = cells.map(([b, l]) => `<div><b>${b}</b><span>${l}</span></div>`).join('');
    $('log').innerHTML = D.log.map((l) => `<li class="${l.kind}">${escapeHTML(l.msg)}</li>`).join('');
    drawTeleBg();
    drawBlueprint();
  }
  const escapeHTML = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  let lastElShown = -2;
  function updateHUD(ts, dt) {
    hudTick += dt;
    gTrail.push([ts.gL, ts.gV]); if (gTrail.length > 150) gTrail.shift();
    if (hudTick < 1 / 20) return;
    hudTick = 0;
    $('vKmh').textContent = fmt(ts.v * 3.6);
    $('vMph').textContent = `${fmt(ts.v * 2.237)} mph · ${fmt(ts.v, 1)} m/s`;
    $('gV').textContent = fmt(ts.gV, 2);
    $('gL').textContent = fmt(ts.gL, 2);
    $('hM').textContent = fmt(ts.h);
    // vertical g bar: −1 … 4 g
    const p = (g) => clamp((g + 1) / 5, 0, 1) * 100;
    const a = p(Math.min(ts.gV, 0)), b = p(Math.max(ts.gV, 0));
    const bar = $('gVBar'); bar.style.left = `${a}%`; bar.style.width = `${b - a}%`;
    bar.style.background = ts.gV < 0.2 ? '#5ad1ff' : ts.gV > 3.3 ? '#ff3b30' : 'var(--accent)';
    $('warp').classList.toggle('hidden', sim.warp === 1);
    $('warp').textContent = `⏩ ${sim.warp}×`;
    drawGBall();
    drawTele();
    if (!$('blueprint').classList.contains('hidden')) drawBlueprint(true);
    // element callout
    const e = D.els[ts.el];
    let back = ts.el;
    while (back > 0 && D.els[back] && D.els[back].kind === 'straight') back--;
    const shown = sim.phase === 'dwell' ? -1 : (e && e.kind !== 'straight' ? ts.el : (D.els[back] && D.els[back].kind !== 'straight' && D.els[back].kind !== 'station' ? back : lastElShown));
    if (shown !== lastElShown) {
      lastElShown = shown;
      const box = $('callout');
      box.classList.add('swap');
      setTimeout(() => {
        const named = D.els.filter((x) => x.kind !== 'straight');
        if (shown === -1) {
          $('calloutKicker').textContent = sim.lapDone ? 'UNLOAD' : 'STATION';
          $('calloutName').textContent = sim.lapDone ? 'Welcome back' : 'Restraints check';
          $('calloutDesc').textContent = sim.lapDone ? 'Magnetic brakes brought you home. No friction, no wear.' : 'Lap bars locked. Hands up for the photo on the drop.';
          $('calloutStats').innerHTML = '';
        } else {
          const ee = D.els[shown], k = named.indexOf(ee) + 1;
          $('calloutKicker').textContent = `ELEMENT ${String(k).padStart(2, '0')} / ${String(named.length).padStart(2, '0')}`;
          $('calloutName').textContent = ee.name;
          $('calloutDesc').textContent = ee.desc;
          const S = ee.stats;
          $('calloutStats').innerHTML = `<span>peak <b>${fmt(S.maxGV, 2)} g</b></span><span>min <b>${fmt(S.minGV, 2)} g</b></span><span>top <b>${fmt(S.maxV * 3.6)} km/h</b></span><span>bank <b>${fmt(ee.maxBank || 0)}°</b></span>`;
        }
        box.classList.remove('swap');
      }, 260);
    }
    const disp = $('dispatch');
    if (sim.phase === 'dwell' && sim.mode === 'ride' && !sim.lapDone) { disp.classList.remove('hidden'); disp.textContent = `DISPATCH IN ${Math.max(0, Math.ceil(sim.dwell / Math.max(sim.warp, 1)))}`; }
    else disp.classList.add('hidden');
  }

  function drawGBall() {
    const c = $('gball'); if (!c.offsetParent) return;
    const x = c.getContext('2d'), w = c.width, h = c.height;
    x.clearRect(0, 0, w, h);
    // axes: lateral −2…2 (x), vertical −1.5…5 (y)
    const X = (gl_) => w / 2 + (gl_ / 2) * (w * 0.42), Y = (gv) => h - 16 - ((gv + 1.5) / 6.5) * (h - 32);
    x.strokeStyle = 'rgba(255,255,255,.08)'; x.lineWidth = 1;
    for (let g = -1; g <= 5; g++) { x.beginPath(); x.moveTo(12, Y(g)); x.lineTo(w - 12, Y(g)); x.stroke(); }
    x.beginPath(); x.moveTo(X(0), 10); x.lineTo(X(0), h - 10); x.stroke();
    // design envelope
    x.strokeStyle = 'rgba(255,255,255,.28)'; x.setLineDash([5, 5]);
    x.strokeRect(X(-1.6), Y(5), X(1.6) - X(-1.6), Y(-1.2) - Y(5));
    x.setLineDash([]);
    x.fillStyle = 'rgba(255,255,255,.45)'; x.font = '18px ui-monospace, monospace';
    x.fillText('+5 g', 16, Y(5) - 6); x.fillText('1 g', 16, Y(1) - 6); x.fillText('0 g', 16, Y(0) - 6); x.fillText('−1.2', 16, Y(-1.2) + 20);
    x.fillStyle = 'rgba(90,209,255,.10)'; x.fillRect(12, Y(0.2), w - 24, Y(-1.5) - Y(0.2));
    // trail
    const acc = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#ff4f2e';
    x.lineWidth = 3; x.lineCap = 'round';
    for (let i = 1; i < gTrail.length; i++) {
      x.strokeStyle = acc; x.globalAlpha = (i / gTrail.length) * 0.8;
      x.beginPath(); x.moveTo(X(gTrail[i - 1][0]), Y(gTrail[i - 1][1])); x.lineTo(X(gTrail[i][0]), Y(gTrail[i][1])); x.stroke();
    }
    x.globalAlpha = 1;
    const l = gTrail[gTrail.length - 1] || [0, 1];
    x.fillStyle = '#fff'; x.beginPath(); x.arc(X(l[0]), Y(l[1]), 8, 0, Math.PI * 2); x.fill();
    x.fillStyle = 'rgba(255,255,255,.5)'; x.fillText('lateral ⟷', w - 128, h - 8);
  }

  // telemetry strip
  let teleBg = null;
  function drawTeleBg() {
    const c = $('tele'); if (!D || !c) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    c.width = Math.max(10, c.clientWidth * dpr); c.height = Math.max(10, c.clientHeight * dpr);
    teleBg = document.createElement('canvas'); teleBg.width = c.width; teleBg.height = c.height;
    const x = teleBg.getContext('2d'), w = c.width, h = c.height, pad = 14 * dpr;
    const vmax = D.stats.vmax, top = 14 * dpr;
    const sx = (i) => (i / (D.N - 1)) * w;
    const yv = (v) => h - (v / vmax) * (h - top - 2);
    const yg = (g) => h - ((g + 1) / 6) * (h - top - 2);
    const acc = W.pal.spine;
    // airtime bands
    x.fillStyle = 'rgba(90,209,255,.16)';
    for (let i = 0; i < D.N; i++) if (D.GV[i] < 0.2) x.fillRect(sx(i), top, Math.max(1, w / D.N + 0.5), h - top);
    // speed area
    const grad = x.createLinearGradient(0, top, 0, h); grad.addColorStop(0, acc + 'cc'); grad.addColorStop(1, acc + '10');
    x.fillStyle = grad; x.beginPath(); x.moveTo(0, h);
    for (let i = 0; i < D.N; i += 2) x.lineTo(sx(i), yv(D.V[i]));
    x.lineTo(w, h); x.closePath(); x.fill();
    // 0 g and 1 g lines
    x.strokeStyle = 'rgba(255,255,255,.14)'; x.lineWidth = 1;
    for (const g of [0, 1]) { x.beginPath(); x.moveTo(0, yg(g)); x.lineTo(w, yg(g)); x.stroke(); }
    // vertical g
    x.strokeStyle = 'rgba(232,240,255,.9)'; x.lineWidth = 1.3 * dpr; x.beginPath();
    for (let i = 0; i < D.N; i += 2) { const X = sx(i), Y = yg(D.GV[i]); i ? x.lineTo(X, Y) : x.moveTo(X, Y); }
    x.stroke();
    // element labels
    x.font = `${9.5 * dpr}px ui-monospace, monospace`; x.textBaseline = 'top';
    for (const e of D.els) {
      if (e.kind === 'straight' || e.kind === 'station') continue;
      const X0 = sx(e.i0);
      x.fillStyle = 'rgba(255,255,255,.22)'; x.fillRect(X0, 0, 1, h);
      x.fillStyle = 'rgba(255,255,255,.7)';
      const label = e.name.replace('Clothoid ', '').replace('Overbanked ', 'Overbank ').replace('Banked ', '');
      if (sx(e.i1) - X0 > x.measureText(label).width * 0.6) x.fillText(label, X0 + 3 * dpr, 1);
    }
    void pad;
  }
  function drawTele() {
    const c = $('tele');
    if (!teleBg || (c.clientWidth > 0 && Math.abs(c.clientWidth * Math.min(devicePixelRatio || 1, 2) - c.width) > 2)) drawTeleBg();
    if (!teleBg) return;
    const x = c.getContext('2d');
    x.clearRect(0, 0, c.width, c.height);
    x.drawImage(teleBg, 0, 0);
    const X = ((sim.total % D.length) / D.length) * c.width;
    x.fillStyle = '#fff'; x.fillRect(X - 1, 0, 2, c.height);
    x.beginPath(); x.arc(X, c.height - 4, 4, 0, Math.PI * 2); x.fill();
  }

  // blueprint: plan view + elevation, coloured by vertical g
  function gColor(g) {
    const stops = [[-0.6, [90, 209, 255]], [0.2, [140, 230, 255]], [1, [240, 240, 240]], [2.5, [255, 180, 60]], [4, [255, 60, 40]]];
    for (let i = 1; i < stops.length; i++) if (g <= stops[i][0]) {
      const [g0, c0] = stops[i - 1], [g1, c1] = stops[i], t = clamp((g - g0) / (g1 - g0), 0, 1);
      return `rgb(${c0.map((c, k) => Math.round(c + (c1[k] - c) * t)).join(',')})`;
    }
    return 'rgb(255,60,40)';
  }
  function drawBlueprint(live) {
    const plan = $('plan'), prof = $('profile');
    if (!plan.clientWidth) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    for (const c of [plan, prof]) { const w = c.clientWidth * dpr, h = c.clientHeight * dpr; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } }
    const b = W.terrainData.bounds;
    let x = plan.getContext('2d'), w = plan.width, h = plan.height;
    x.fillStyle = '#0d1420'; x.fillRect(0, 0, w, h);
    x.strokeStyle = 'rgba(120,170,255,.08)'; x.lineWidth = 1;
    for (let i = 0; i < w; i += 24 * dpr) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); }
    for (let i = 0; i < h; i += 24 * dpr) { x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); }
    const sc = Math.min((w - 30 * dpr) / (b.maxX - b.minX), (h - 30 * dpr) / (b.maxZ - b.minZ));
    const px = (X) => w / 2 + (X - b.cx) * sc, pz = (Z) => h / 2 + (Z - b.cz) * sc;
    x.lineWidth = 2.6 * dpr; x.lineCap = 'round';
    for (let i = 2; i < D.N; i += 2) {
      x.strokeStyle = gColor(D.GV[i]); x.beginPath();
      x.moveTo(px(D.P[(i - 2) * 3]), pz(D.P[(i - 2) * 3 + 2])); x.lineTo(px(D.P[i * 3]), pz(D.P[i * 3 + 2])); x.stroke();
    }
    x.fillStyle = 'rgba(255,255,255,.75)'; x.font = `${10 * dpr}px ui-monospace, monospace`;
    for (const e of D.els) {
      if (e.kind === 'straight') continue;
      const m = Math.round((e.i0 + e.i1) / 2);
      x.fillText(e.name, px(D.P[m * 3]) + 6 * dpr, pz(D.P[m * 3 + 2]) - 6 * dpr);
    }
    const t = look.at(sim.total);
    x.fillStyle = '#fff'; x.beginPath(); x.arc(px(t.p[0]), pz(t.p[2]), 5 * dpr, 0, Math.PI * 2); x.fill();
    x.fillText('N ↑  · plan view coloured by felt g', 10 * dpr, h - 10 * dpr);
    // profile
    x = prof.getContext('2d'); w = prof.width; h = prof.height;
    x.fillStyle = '#0d1420'; x.fillRect(0, 0, w, h);
    let ymin = 1e9, ymax = -1e9;
    for (let i = 0; i < D.N; i++) { ymin = Math.min(ymin, D.P[i * 3 + 1]); ymax = Math.max(ymax, D.P[i * 3 + 1]); }
    const sx = (i) => 8 * dpr + (i / (D.N - 1)) * (w - 16 * dpr), sy = (y) => h - 8 * dpr - ((y - ymin) / (ymax - ymin)) * (h - 22 * dpr);
    x.lineWidth = 2 * dpr;
    for (let i = 2; i < D.N; i += 2) { x.strokeStyle = gColor(D.GV[i]); x.beginPath(); x.moveTo(sx(i - 2), sy(D.P[(i - 2) * 3 + 1])); x.lineTo(sx(i), sy(D.P[i * 3 + 1])); x.stroke(); }
    const ti = clamp(Math.round((sim.total % D.length) / D.ds), 0, D.N - 1);
    x.fillStyle = '#fff'; x.beginPath(); x.arc(sx(ti), sy(D.P[ti * 3 + 1]), 4.5 * dpr, 0, Math.PI * 2); x.fill();
    x.fillStyle = 'rgba(255,255,255,.6)'; x.fillText('elevation, unrolled · blue = airtime · red = > 3.5 g', 10 * dpr, 14 * dpr);
    void live;
  }

  // ---------------------------------------------------------------- flow
  function startRide(withSound) {
    sim.mode = 'ride';
    $('intro').classList.add('out');
    $('hud').classList.remove('hidden');
    $('endcard').classList.add('hidden');
    $('hud').classList.remove('building');
    if (build.active) build.waitRide = true; else $('ticker').classList.add('fade');
    sim.s = STOP_S; sim.total = STOP_S; sim.phase = 'dwell'; sim.dwell = 3.2; sim.lapDone = false; sim.paused = false;
    cam.shot = null; cam.lastEl = -1;
    if (withSound && !audio.on) { audio.enable(); syncSoundBtn(); }
  }
  function onLapDone() {
    if (sim.mode !== 'ride') { sim.lapDone = false; return; }
    const s = D.stats;
    $('endName').textContent = D.name;
    const cells = [[fmt(s.vmax * 3.6), 'TOP km/h'], [fmt(s.gmax, 1), 'PEAK g'], [fmt(s.air, 1), 'AIRTIME s'], [s.inversions, 'INVERSIONS'],
      [fmt(s.length), 'TRACK m'], [fmt(s.lift), 'LIFT m'], [fmt(s.time), 'RIDE s'], [fmt(D.verifyDev, 2), 'VERIFIED Δg']];
    $('endGrid').innerHTML = cells.map(([b, l]) => `<div><b>${b}</b><span>${l}</span></div>`).join('');
    $('endcard').classList.remove('hidden');
    endTimer = 15;
    const tick = () => {
      if ($('endcard').classList.contains('hidden')) return;
      endTimer -= 1;
      $('nextIn').textContent = `· ${endTimer}s`;
      if (endTimer <= 0) { nextDesign(); return; }
      setTimeout(tick, 1000);
    };
    $('nextIn').textContent = `· ${endTimer}s`;
    setTimeout(tick, 1000);
  }
  function nextDesign(seed) {
    $('endcard').classList.add('hidden');
    toast('Designing a new coaster…');
    setTimeout(() => {
      newDesign(seed ?? ((Math.random() * 1e9) >>> 0));
      const re = D.log.filter((l) => l.msg.startsWith('Seed')).length;
      toast(`${D.name} · designed & verified in ${fmt(W.buildMs)} ms${re ? ` · ${re} layout${re > 1 ? 's' : ''} rejected first` : ''}`);
      if (sim.mode === 'ride') { sim.s = STOP_S; sim.phase = 'dwell'; sim.dwell = 3.2; build.waitRide = true; $('hud').classList.add('building'); }
    }, 60);
  }
  let toastT = 0;
  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.classList.remove('hidden');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('hidden'), 3800);
  }
  function syncSoundBtn() { $('btnSound').textContent = audio.on ? '♪ On' : '♪ Off'; $('btnSound').classList.toggle('on', audio.on); }
  function setCam(m) {
    cam.mode = m; cam.cut = true; cam.shot = null; cam.side = null; cam.sideEl = -1;
    document.querySelectorAll('#camSeg button').forEach((b) => b.classList.toggle('on', b.dataset.cam === m));
    if (m !== 'director') sim.warp = 1;
  }
  function togglePanel(id) {
    const p = $(id), open = p.classList.contains('hidden');
    ['blueprint', 'how'].forEach((k) => $(k).classList.add('hidden'));
    if (open) { p.classList.remove('hidden'); if (id === 'blueprint') drawBlueprint(); }
  }
  function toggleTime() {
    env = env === ENVS.golden ? ENVS.night : ENVS.golden;
    $('btnTime').textContent = env.name;
    updateLight();
  }

  function bindUI() {
    $('btnRide').onclick = () => startRide(true);
    $('btnRideNew').onclick = () => { nextDesign(); setTimeout(() => startRide(true), 120); };
    $('btnNew').onclick = () => nextDesign();
    $('btnNext').onclick = () => nextDesign();
    $('btnAgain').onclick = () => startRide(false);
    $('btnSound').onclick = () => { audio.toggle(); syncSoundBtn(); };
    $('btnPause').onclick = () => { sim.paused = !sim.paused; $('btnPause').textContent = sim.paused ? '▶' : '❚❚'; };
    $('btnTime').onclick = toggleTime;
    $('btnTime').textContent = env.name;
    $('btnBlue').onclick = () => togglePanel('blueprint');
    $('btnHow').onclick = () => togglePanel('how');
    document.querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => $(b.dataset.close).classList.add('hidden')));
    document.querySelectorAll('#camSeg button').forEach((b) => (b.onclick = () => setCam(b.dataset.cam)));
    setCam(cam.mode);
    $('tele').addEventListener('click', (ev) => {
      const r = ev.currentTarget.getBoundingClientRect();
      const f = clamp((ev.clientX - r.left) / r.width, 0, 0.995);
      const lapS = f * D.length;
      sim.total = sim.lapStart + (lapS < STOP_S ? lapS + D.length : lapS) - (sim.phase === 'dwell' ? 0 : 0);
      if (sim.total - sim.lapStart >= D.length) sim.total -= D.length;
      sim.phase = 'ride'; sim.lapDone = false; cam.lastEl = -1; cam.cut = true;
    });
    for (const ev of ['pointerdown', 'keydown', 'wheel']) window.addEventListener(ev, () => { lastInput = performance.now(); }, { passive: true });
    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT') return;
      const k = e.key.toLowerCase();
      if (sim.mode === 'intro' && (k === 'enter' || k === ' ')) { startRide(true); e.preventDefault(); return; }
      const cams = { 1: 'director', 2: 'pov', 3: 'chase', 4: 'side', 5: 'orbit' };
      if (cams[k]) setCam(cams[k]);
      else if (k === 'n') nextDesign();
      else if (k === 'b') togglePanel('blueprint');
      else if (k === 'h') togglePanel('how');
      else if (k === 't') toggleTime();
      else if (k === 'm') { audio.toggle(); syncSoundBtn(); }
      else if (k === ' ') { $('btnPause').click(); e.preventDefault(); }
      else if (k === 'escape') { ['blueprint', 'how'].forEach((p) => $(p).classList.add('hidden')); }
      else if (k === 'f') { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); }
    });
    // orbit drag / pinch / wheel
    const ptrs = new Map(); let pinch0 = 0;
    const canvas = gl.canvas;
    canvas.addEventListener('pointerdown', (e) => { ptrs.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointerup', (e) => { ptrs.delete(e.pointerId); pinch0 = 0; });
    canvas.addEventListener('pointercancel', (e) => { ptrs.delete(e.pointerId); pinch0 = 0; });
    canvas.addEventListener('pointermove', (e) => {
      if (!ptrs.has(e.pointerId)) return;
      const prev = ptrs.get(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (cam.mode !== 'orbit' || sim.mode === 'intro') return;
      const o = cam.orbit; o.user = 4;
      if (ptrs.size === 1) { o.yaw += (e.clientX - prev[0]) * 0.006; o.pitch = clamp(o.pitch + (e.clientY - prev[1]) * 0.004, 0.04, 1.45); }
      else if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch0) o.dist = clamp(o.dist * (pinch0 / d), 40, 2500);
        pinch0 = d;
      }
    });
    canvas.addEventListener('wheel', (e) => { if (cam.mode === 'orbit') { cam.orbit.dist = clamp(cam.orbit.dist * Math.exp(e.deltaY * 0.001), 40, 2500); cam.orbit.user = 4; e.preventDefault(); } }, { passive: false });
  }

  // test / automation hooks
  window.HEARTLINE = {
    get design() { return D; }, sim, cam, setCam, startRide, nextDesign, toggleTime,
    jump(s) { sim.total = sim.lapStart + s; sim.phase = 'ride'; cam.cut = true; cam.lastEl = -1; cam.shotT = 99; },
    renderer: () => R && R.info,
  };
  window.addEventListener('DOMContentLoaded', boot);
})(globalThis.HL = globalThis.HL || {});
