#!/usr/bin/env node
// Coaster Playground Hub — ride data extractor.
//
// Opens a real Coaster Playground build in headless Chromium and asks the game itself for every ride's numbers, using the
// game's own physics trace (the same code that fills the in-game Lab). It also samples the 3D track centre line from
// the scene so the Hub can draw a rotatable preview, and captures one preview picture per ride.
//
//   node hub/tools/extract-rides.mjs [build.html]          (default: builds/coaster_lab_v10_10_1.html)
//
// Writes hub/content/generated/rides.json and hub/src/assets/rides/<key>.webp.
// Needs: cd tests && npm ci   (Playwright + three.js 0.160.0). Set CHROME_PATH to use another Chromium binary.
//
// Honesty rules for the output (the Hub shows these labels):
//  * every number is "simulated": produced by the game's physics model (Earth gravity, front seat) on this machine,
//    not measured on a physical ride or a phone;
//  * the build version and file hash the numbers came from are recorded next to them.
// The tool changes nothing in the build file; it only instruments a copy in memory (it removes the importmap integrity
// entry so a three.js copy with one extra line, which records the scene, can load).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { launch, threeModule, ROOT } from './lib/browser.mjs';

const file = path.resolve(ROOT, process.argv[2] || 'builds/coaster_lab_v10_10_1.html');
const OUT = path.join(ROOT, 'hub/content/generated/rides.json');
const IMG = path.join(ROOT, 'hub/src/assets/rides');
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.mkdirSync(IMG, { recursive: true });

const raw = fs.readFileSync(file);
const src = raw.toString('utf8');
const sha256 = crypto.createHash('sha256').update(raw).digest('hex');
const html = src.replace(/,?"integrity":\{[^}]*\}/, '');
const THREE = threeModule().toString() +
  '\n;{const _a=Object3D.prototype.add;Object3D.prototype.add=function(...o){if(this.isScene)window.__hubScene=this;return _a.apply(this,o)}}\n';

// ---- static metadata read from the build's own ride table (name, type, colour, secret flag)
function metaFor(name) {
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = src.match(new RegExp(`name:\\s*'${esc}',\\s*type:\\s*'([^']*)',\\s*color:\\s*'(#[0-9a-fA-F]{3,8})'([^\\n]{0,600})`));
  if (!m) return {};
  return { type: m[1], color: m[2], secret: /secret:\s*'[a-z]+'/.test(m[3]) };
}
// the four secret rides and how the game itself says to unlock them
const secrets = [];
{
  const i = src.indexOf('const SECRETS7=[');
  if (i >= 0) {
    const block = src.slice(i, src.indexOf('];', i));
    for (const m of block.matchAll(/\{k:'([a-z]+)',ride:'([^']+)',ic:'([^']*)',tease:'([^']*)',how:'([^']*)'\}/g))
      secrets.push({ key: m[1], ride: m[2], icon: m[3], tease: m[4], how: m[5] });
  }
}

const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
await ctx.route('**/*', r => {
  const u = r.request().url();
  if (u.includes('three@0.160.0/build/three.module.js')) return r.fulfill({ status: 200, contentType: 'application/javascript', body: THREE, headers: { 'access-control-allow-origin': '*' } });
  if (u.startsWith('https://game.test/')) return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html });
  if (u.includes('fonts.googleapis.com')) return r.fulfill({ status: 200, contentType: 'text/css', body: '' });
  return r.abort();
});
await ctx.addInitScript(() => {
  window.__coasterTestHarness = true;
  try {
    localStorage.setItem('coasterlab.v10.trailerSeen', '1');
    localStorage.setItem('coasterlab.skipStart', '1');
    localStorage.setItem('coasterlab.v10.streak', '{"auto":false}');
  } catch (e) { /* storage unavailable */ }
});
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.goto('https://game.test/coaster_lab.html');
await page.waitForFunction(() => window.__booted === true && window.__hubScene, null, { timeout: 120000 });
await page.waitForTimeout(1500);

const info = await page.evaluate(() => {
  const d = window.__coasterDebug;
  const v10 = {}; for (const r of d.v80.v10.rides()) v10[r.i] = r;
  const cams = [...document.querySelectorAll('[data-cam]')].map(b => [b.dataset.cam, b.textContent.trim()]).filter(c => c[1]);
  return { version: d.version, names: d.rides.slice(), v10, cams };
});

// resumable: a run that stops part way keeps its rides in rides.json.partial and the next run carries on from there
const PARTIAL = OUT + '.partial';
let rides = [];
if (fs.existsSync(PARTIAL)) {
  try { const p = JSON.parse(fs.readFileSync(PARTIAL, 'utf8')); if (p.sha256 === sha256) rides = p.rides; } catch (e) { rides = []; }
}
const done = new Set(rides.map(r => r.index));
for (let i = 0; i < info.names.length; i++) {
  if (done.has(i)) continue;
  const name = info.names[i];
  await page.evaluate(i => window.__coasterDebug.select(i), i);
  await page.waitForTimeout(1300);
  const r = await page.evaluate(i => {
    const d = window.__coasterDebug;
    const st = d.v80.v10.rideStats(i), rt = d.v80.ratings(i), lab = d.lab();
    // the ride's centre line: the longest tube in the scene whose length matches the ride's own length
    let best = null;
    window.__hubScene.traverse(o => {
      const p = o.geometry && o.geometry.parameters && o.geometry.parameters.path;
      if (!p || !p.getLength) return;
      const L = p.getLength(), err = Math.abs(L - st.len);
      if (!best || err < best.err) best = { p, err, L };
    });
    let pts = [];
    if (best && best.err < Math.max(8, st.len * 0.05)) {
      const N = 220;
      for (let k = 0; k < N; k++) { const v = best.p.getPointAt(k / N); pts.push([+v.x.toFixed(1), +v.y.toFixed(1), +v.z.toFixed(1)]); }
    }
    return { st, rt, els: lab ? lab.els : [], pts };
  }, i);
  // preview picture: the real scene with the game's on-screen controls hidden
  await page.evaluate(() => { const b = document.querySelector('[data-cam="orbit"]'); if (b) b.click(); window.__coasterDebug.v72 && window.__coasterDebug.v72.ff && window.__coasterDebug.v72.ff(10); });
  await page.waitForTimeout(1600);
  await page.addStyleTag({ content: 'body *{visibility:hidden!important} canvas{visibility:visible!important}' }).catch(() => {});
  const key = (info.v10[i] && info.v10[i].key) || name.replace(/[^A-Za-z0-9]+/g, '');
  const png = path.join(IMG, key + '.png');
  await page.screenshot({ path: png, type: 'png' });
  await page.evaluate(() => { for (const s of document.querySelectorAll('style')) if (s.textContent.startsWith('body *{visibility:hidden')) s.remove(); });
  try {
    execFileSync('python3', ['-c', `from PIL import Image\nim=Image.open(${JSON.stringify(png)}).convert('RGB').resize((768,432),Image.LANCZOS)\nim.save(${JSON.stringify(png.replace(/\.png$/, '.webp'))},'WEBP',quality=72,method=6)`]);
    fs.unlinkSync(png);
  } catch (e) { console.warn('could not convert', png, e.message); }
  const m = metaFor(name);
  const v10 = info.v10[i];
  rides.push({
    index: i, key, name,
    type: m.type || null, color: m.color || null,
    secret: !!m.secret || secrets.some(s => s.ride === name),
    tagline: v10 ? v10.tag : null,
    trainStyle: v10 ? v10.style : null,
    era: v10 ? '10.0' : (secrets.some(s => s.ride === name) ? '7.1' : null),
    stats: { lengthM: r.st.len, heightM: r.st.h, topSpeedMs: r.st.v, lapS: r.st.T, inversions: r.st.inv, maxG: r.st.g, minG: r.st.gmin, maxLateralG: r.st.lat, airtimeS: r.st.air, stalls: r.st.stall },
    ratings: { thrill: r.rt.thrill, comfort: r.rt.comfort, smoothness: r.rt.smooth },
    elements: r.els.map(e => e[0]),
    image: `assets/rides/${key}.webp`,
    track: r.pts
  });
  fs.writeFileSync(PARTIAL, JSON.stringify({ sha256, rides }));
  console.log(`${String(i).padStart(2)} ${name.padEnd(20)} ${r.st.len} m  ${r.st.h} m  ${r.st.v} m/s  inv ${r.st.inv}  pts ${r.pts.length}`);
}
await browser.close();

rides.sort((a, b) => a.index - b.index);
const out = {
  generatedBy: 'hub/tools/extract-rides.mjs',
  source: { file: path.relative(ROOT, file), version: info.version, sha256 },
  method: 'Simulated by the game\'s own physics trace (Earth gravity, front seat) in headless Chromium with a software renderer. Not measured on a physical ride or device.',
  units: { length: 'm', height: 'm', speed: 'm/s', time: 's', g: 'g' },
  cameras: info.cams,
  secrets,
  rides,
  pageErrors: errors
};
fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
fs.rmSync(PARTIAL, { force: true });
console.log('wrote', path.relative(ROOT, OUT), rides.length, 'rides;', errors.length, 'page errors');
