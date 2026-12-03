// Films real Coaster Sandbox 10.10.2 gameplay for the trailer, frame-exact on a virtual clock (canvas only, no UI).
//   node shoot.js [shot ...]     env W H OUT
const fs = require('fs'), path = require('path');
const { open } = require('./studio');
const W = +process.env.W || 1920, H = +process.env.H || 1080, OUT = process.env.OUT || path.join(__dirname, 'frames');
// mode tip: start `lead` seconds before the first big drop; mode ff: fast-forward `ff` seconds
const SHOTS = {
  lift:     { ride: 0,  cam: 'front', lead: 3.6, sec: 3.0 },
  hyper:    { ride: 17, cam: 'ride',  lead: 3.9, sec: 7.6 },
  loop:     { ride: 0,  cam: 'side',  lead: 0.2, sec: 2.2 },
  talon:    { ride: 20, cam: 'front', lead: 0.4, sec: 2.2 },
  comet:    { ride: 16, cam: 'chase', lead: -0.6, sec: 1.1 },
  manta:    { ride: 23, cam: 'front', lead: -1.2, sec: 1.1 },
  night7:   { ride: 22, cam: 'side',  lead: -0.8, sec: 1.1 },
  wolf:     { ride: 25, cam: 'ride',  lead: -0.2, sec: 1.1 },
  w_rainbow:{ ride: 13, cam: 'chase', lead: -0.8, sec: 0.8 },
  w_nebula: { ride: 7,  cam: 'chase', lead: -0.8, sec: 0.8 },
  w_glacier:{ ride: 5,  cam: 'chase', lead: -0.8, sec: 0.8 },
  w_inferno:{ ride: 4,  cam: 'chase', lead: -0.8, sec: 0.8 },
  w_canyon: { ride: 1,  cam: 'chase', lead: -0.8, sec: 0.8 },
  w_tidal:  { ride: 11, cam: 'chase', lead: -0.8, sec: 0.8 },
  w_golden: { ride: 12, cam: 'chase', lead: -0.8, sec: 0.8 },
  w_hydra:  { ride: 26, cam: 'side',  lead: -0.8, sec: 0.8 },
  sunset:   { ride: 2,  cam: 'chase', lead: -0.3, sec: 4.0, pre: { tod: 'sunset' } },
  storm:    { ride: 8,  cam: 'chase', lead: -0.4, sec: 2.1, pre: { cond: 'storm' } },
  citynight:{ ride: 16, cam: 'chase', lead: -0.6, sec: 2.1, pre: { tod: 'night' } },
  moon:     { ride: 14, cam: 'side',  lead: 0.3, sec: 2.1, pre: { grav: 'moon' } },
  holiday:  { ride: 0,  cam: 'chase', lead: -0.2, sec: 4.9, pre: { hol: 'on' } },
  bg:       { ride: 13, cam: 'orbit', lead: 1.0, sec: 5.0 },
  crash:    { special: 'crash', sec: 3.6 },
  park:     { special: 'park', sec: 7.6 },
  builder:  { special: 'builder' },
};

async function record(S, name, sec) {
  const dir = path.join(OUT, name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  await S.start(); await S.frame();
  const n = Math.round(sec * 30), t0 = Date.now();
  for (let k = 0; k < n; k++) {
    if (k % 10 === 0) await S.X(() => { try { window.__coasterDebug.v80.v10.gfx.auto(0) } catch (e) {} });
    S.save(await S.frame(30, 1, .94), path.join(dir, String(k).padStart(4, '0') + '.jpg'));
  }
  console.log(`${name}: ${n} frames, ${((Date.now() - t0) / n).toFixed(0)} ms/frame`);
}

async function shoot(name) {
  const C = SHOTS[name]; const S = await open({ w: W, h: H }); const X = S.X; const D = 'window.__coasterDebug';
  try {
    if (C.special === 'builder') {
      await X(() => window.__coasterDebug.v80.v86.openBuilder()); await S.page.waitForTimeout(4000);
      await S.start(); await X(() => window.__vcRun(33, 3));
      fs.mkdirSync(path.join(OUT, 'builder'), { recursive: true });
      await S.shot(path.join(OUT, 'builder', '0000.jpg'), { type: 'jpeg', quality: 92 }); console.log('builder still'); return;
    }
    if (C.special === 'park') {
      const L = require('/home/user/coaster-lab/tests/tools/park_lib');
      await X(() => window.__coasterDebug.v80.v10.ty.fresh('sandbox')); await S.page.waitForTimeout(800);
      await X(() => window.__coasterDebug.v80.v10.ty.path(24, 45, 24, 30));
      for (const q of [['c:Mine Mountain', 30, 34, 12], ['burger', 25, 40, 3], ['drinks', 23, 38, 3], ['carousel', 19, 40, 4], ['teacups', 19, 34, 4], ['bench', 25, 36, 2], ['tree', 28, 44, 3], ['tree', 20, 45, 3]]) { const b = await X(L.place, q); if (b && b.ok && b.id != null) await X(L.connect, [b.id]) }
      await X(() => { const T = window.__coasterDebug.v80.v10.ty; T.time(14 * 60); T.spawn(40); T.ff(40); T.spawn(30); T.ff(15); T.cam(26, 36, 34, .42, .9); T.speed(1) });
      await S.page.waitForTimeout(1500);
      return await record(S, name, C.sec);
    }
    if (C.special === 'crash') {
      await X(() => window.__coasterDebug.v80.v86.setDz(true)); await X(() => window.__coasterDebug.select(0)); await S.page.waitForTimeout(3300);
      const pr = await X(() => window.__coasterDebug.v80.v86.pred()); console.log('crash prediction', JSON.stringify(pr));
      await X(ps => { const d = window.__coasterDebug; for (let i = 0; i < 3000; i++) { const z = d.v80.v86.dz(); if (z.phase !== '' || z.s >= ps - 2.2 * Math.max(z.v, 6)) break; d.v72.ff(.05) } }, (pr && pr.s) || 1e9);
      await S.cam('chase');
      return await record(S, name, C.sec);
    }
    const p = C.pre || {};
    if (p.tod) await X(t => window.__coasterDebug.setPref('tod', t), p.tod);
    if (p.cond) await X(c => window.__coasterDebug.v72.setCond(c), p.cond);
    if (p.grav) await X(g => window.__coasterDebug.v80.v86.setGrav(g), p.grav);
    if (p.hol) { await X(m => window.__coasterDebug.v80.v10.hol.set(m), p.hol); await S.page.waitForTimeout(1500) }
    await X(i => window.__coasterDebug.select(i), C.ride); await S.page.waitForTimeout(3300);
    const tip = await X(() => { const d = window.__coasterDebug; let t = 0, lift = 0; for (let k = 0; k < 900; k++) { d.v72.ff(.1); t += .1; const v = d.v80.v86.dz().v; if (t > 2 && t < 4) lift = Math.max(lift, v); if (t > 4 && v > lift + 1.2) return t } return 8 });
    await X(i => window.__coasterDebug.select(i), C.ride); await S.page.waitForTimeout(p.hol ? 4500 : 3300);
    if (p.tod) await X(t => window.__coasterDebug.v72.tod(t), p.tod);
    await S.cam(C.cam);
    await X(n => { if (n > 0) window.__coasterDebug.v72.ff(n) }, Math.max(0, tip - C.lead));
    await S.page.waitForTimeout(600);
    return await record(S, name, C.sec);
  } finally { if (S.errors.length) console.log(name, 'page errors:', S.errors.slice(0, 2).join(' | ').slice(0, 300)); await S.close() }
}
(async () => {
  const want = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SHOTS);
  for (const n of want) { try { await shoot(n) } catch (e) { console.log('FAILED', n, String(e).slice(0, 300)) } }
})();
