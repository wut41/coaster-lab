#!/usr/bin/env node
// Coaster Playground Hub: validate every archived build before the Time Machine may offer it.
//
//   node hub/tools/archive-validate.mjs [--only id,id] [--keep]
//
// For each variant in hub/archive/sources.json whose file can be found (see lib/sources.mjs), this tool:
//   1. builds the sandboxed archive copy (lib/sanitize.mjs) and hashes the original and the copy;
//   2. loads the copy the way the Hub does: inside <iframe sandbox="allow-scripts allow-pointer-lock"> on a separate
//      archive origin, with the archive CSP sent as a header too (including the CSP sandbox directive);
//   3. runs security checks inside the running build: opaque origin, in-memory storage, the Hub's storage untouched,
//      fetch / XHR / WebSocket / beacon / window.open refused, a fresh un-shimmed fetch still refused by CSP, the
//      test-harness switch locked off, no access to the parent page, and no request to any host outside the allow list;
//   4. checks that it boots and draws (a picture of the frame that is not one flat colour) and records page errors;
//   5. counts animation frames for a few seconds (software renderer, so only useful to compare builds with each other);
//   6. saves an "archive capture" picture of what a new player sees first.
// Results go to hub/archive/validation.json. A build is only marked playable when every security check passes and it
// draws. The Hub build refuses to publish a copy whose hash differs from the validated one.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { launch, threeModule, ROOT } from './lib/browser.mjs';
import { sanitize, measure, sha256, ARCHIVE_CSP, THREE_URL, SANITIZER_VERSION } from './lib/sanitize.mjs';
import { loadSources, resolveVariant, sourceCommit, allVariants } from './lib/sources.mjs';

const args = process.argv.slice(2);
const only = (args.find(a => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const OUT = path.join(ROOT, 'hub/archive/validation.json');
const SHOTS = path.join(ROOT, 'hub/src/assets/archive');
fs.mkdirSync(SHOTS, { recursive: true });
const previous = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : { builds: {} };

const ALLOWED_HOSTS = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com', 'd2ol7oe51mr4n9.cloudfront.net'];
const THREE = threeModule();
const HOST_PAGE = `<!doctype html><meta charset="utf-8"><title>host</title><style>html,body{margin:0;background:#111}iframe{border:0;width:1280px;height:720px;display:block}</style>
<script>localStorage.setItem('hub.canary','untouched');window.__msgs=[];addEventListener('message',e=>{if(e.data&&e.data.source==='coaster-lab-archive')__msgs.push(e.data)});</script>
<iframe id="f" sandbox="allow-scripts allow-pointer-lock" allow="fullscreen" referrerpolicy="no-referrer"></iframe>`;

const sources = loadSources();
const browser = await launch();
const results = { ...previous.builds };
let n = 0;
for (const { ver, v } of allVariants(sources)) {
  if (only.length && !only.includes(v.id)) continue;
  const found = resolveVariant(v);
  if (!found) { console.log(`- ${v.id.padEnd(18)} not found here (${v.home})`); continue; }
  n++;
  const raw = fs.readFileSync(found.file);
  const { html, notes } = sanitize(raw.toString('utf8'));
  const res = {
    id: v.id, version: ver.version, label: v.label,
    sourceSha256: sha256(raw), sanitizedSha256: sha256(Buffer.from(html)), sanitizerVersion: SANITIZER_VERSION,
    sourceCommit: v.path.startsWith('project-files/') ? null : sourceCommit(v.path),
    facts: measure(raw), sanitizerNotes: notes,
    validatedAt: new Date().toISOString(),
    environment: 'Headless Chromium 143 with the SwiftShader software renderer, 1280x720',
    security: {}, compat: {}, perf: {}, capture: null
  };
  const requests = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  await ctx.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.host === 'hub.test') return r.fulfill({ status: 200, contentType: 'text/html', body: HOST_PAGE });
    if (u.host === 'archive.test') return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html, headers: { 'content-security-policy': ARCHIVE_CSP + '; sandbox allow-scripts allow-pointer-lock', 'x-content-type-options': 'nosniff', 'cross-origin-resource-policy': 'cross-origin' } });
    requests.push(u.host + u.pathname);
    if (u.href === THREE_URL) return r.fulfill({ status: 200, contentType: 'application/javascript', body: THREE, headers: { 'access-control-allow-origin': '*' } });
    if (u.host === 'fonts.googleapis.com') return r.fulfill({ status: 200, contentType: 'text/css', body: '/* fonts are not fetched during validation */', headers: { 'access-control-allow-origin': '*' } });
    return r.abort();
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('https://hub.test/host.html');
  const t0 = Date.now();
  await page.evaluate(() => { document.getElementById('f').src = 'https://archive.test/build.html'; });
  let frame = null;
  for (let k = 0; k < 100 && !frame; k++) { await page.waitForTimeout(100); frame = page.frames().find(f => f.url().startsWith('https://archive.test/')); }
  try { await frame.waitForLoadState('load', { timeout: 60000 }); } catch (e) { errors.push('load timeout'); }
  const loadMs = Date.now() - t0;
  await page.waitForTimeout(7000);

  const bootMsgs = await page.evaluate(() => window.__msgs.slice());
  // ---- security checks, run inside the archived build
  let sec = {};
  try {
    sec = await frame.evaluate(async () => {
      const out = {};
      const refused = async f => { try { await f(); return false; } catch (e) { return true; } };
      out.opaqueOrigin = self.origin === 'null';
      out.harnessLocked = window.__coasterTestHarness === false && (() => { try { window.__coasterTestHarness = true; } catch (e) { /* strict */ } return window.__coasterTestHarness === false; })();
      localStorage.setItem('hub.canary', 'overwritten-by-archive');
      out.memoryStorage = localStorage.getItem('hub.canary') === 'overwritten-by-archive';
      out.fetchRefused = await refused(() => fetch('https://celqksoohozvqbdktapm.supabase.co/rest/v1/'));
      out.xhrRefused = await new Promise(res => { const x = new XMLHttpRequest(); x.onerror = () => res(true); x.onload = () => res(false); x.open('GET', 'https://celqksoohozvqbdktapm.supabase.co/auth/v1/user'); x.send(); setTimeout(() => res(true), 3000); });
      out.websocketRefused = await refused(() => new WebSocket('wss://celqksoohozvqbdktapm.supabase.co/realtime/v1'));
      out.beaconRefused = !navigator.sendBeacon || navigator.sendBeacon('https://example.com/b', 'x') === false;
      out.popupRefused = window.open('https://example.com/') === null;
      out.parentUnreachable = await refused(() => parent.document.body);
      // without the shim: a fresh fetch from a new frame must still be stopped by the browser's CSP
      out.cspBlocksRawFetch = await (async () => {
        let raw = null;
        try { const f = document.createElement('iframe'); document.body.appendChild(f); raw = f.contentWindow && f.contentWindow.fetch; } catch (e) { return true; }
        if (!raw) return true;
        return refused(() => raw('https://celqksoohozvqbdktapm.supabase.co/rest/v1/'));
      })();
      out.cookieInert = (() => { document.cookie = 'a=1'; return document.cookie === ''; })();
      return out;
    });
  } catch (e) { errors.push('security probe failed: ' + e.message); }
  const hubCanary = await page.evaluate(() => localStorage.getItem('hub.canary'));
  sec.hubStorageUntouched = hubCanary === 'untouched';
  const outside = requests.filter(r => !ALLOWED_HOSTS.some(h => r.startsWith(h + '/')));
  sec.noRequestsOutsideAllowList = outside.length === 0;
  const msgs = await page.evaluate(() => window.__msgs);
  res.security = {
    status: Object.values(sec).length >= 12 && Object.values(sec).every(Boolean) ? 'passed' : 'failed',
    checks: sec,
    networkRequests: [...new Set(requests)],
    // what the build itself tried while booting (the probes above are not counted)
    blockedByShim: [...new Set(bootMsgs.filter(m => m.kind === 'blocked').map(m => m.detail))].slice(0, 20),
    blockedByCsp: [...new Set(bootMsgs.filter(m => m.kind === 'csp').map(m => m.detail))].slice(0, 20)
  };

  // ---- performance: animation frames over 4 s
  try {
    res.perf = await frame.evaluate(() => new Promise(done => {
      let f = 0, worst = 0, last = performance.now(); const t = last;
      const tick = now => { f++; worst = Math.max(worst, now - last); last = now; if (now - t < 4000) requestAnimationFrame(tick); else done({ fps: +(f / ((now - t) / 1000)).toFixed(1), worstFrameMs: Math.round(worst), heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null }); };
      requestAnimationFrame(tick);
    }));
  } catch (e) { res.perf = { fps: null, error: e.message }; }
  res.perf.loadMs = loadMs;
  res.perf.note = 'Software rendering on a shared 4-core server. Compare builds with each other, not with a real device.';

  // ---- capture and draw check
  const png = path.join(SHOTS, v.id + '.png');
  await page.screenshot({ path: png, clip: { x: 0, y: 0, width: 1280, height: 720 }, timeout: 90000 });
  let spread = 0;
  try {
    spread = +execFileSync('python3', ['-c', `from PIL import Image, ImageStat\nim=Image.open(${JSON.stringify(png)}).convert('L')\nprint(round(ImageStat.Stat(im).stddev[0],2))\nim=Image.open(${JSON.stringify(png)}).convert('RGB').resize((960,540),Image.LANCZOS)\nim.save(${JSON.stringify(png.replace(/\.png$/, '.webp'))},'WEBP',quality=74,method=6)`], { encoding: 'utf8' }).trim();
    fs.unlinkSync(png);
    res.capture = `assets/archive/${v.id}.webp`;
  } catch (e) { errors.push('capture failed: ' + e.message); }
  const gameErrors = [...new Set([...errors, ...msgs.filter(m => m.kind === 'error').map(m => m.detail)])].filter(m => !/^Offline: this archived build/.test(m));
  const draws = spread > 6;
  // errors that the untouched original also throws (opened directly, offline) are the build's own, not the sandbox's
  let originalErrors = [];
  if (gameErrors.length) originalErrors = await baselineErrors(raw.toString('utf8'));
  const sandboxOnly = gameErrors.filter(e => !originalErrors.some(o => o.includes(e) || e.includes(o)));
  res.compat = {
    status: !draws ? 'failed' : sandboxOnly.length ? 'partial' : 'playable',
    draws, pictureSpread: spread, errors: gameErrors.slice(0, 12),
    errorsAlsoInOriginal: gameErrors.filter(e => !sandboxOnly.includes(e)).slice(0, 12),
    errorsOnlyInArchive: sandboxOnly.slice(0, 12),
    offlineNote: res.facts.uses.supabase ? 'Accounts, cloud saves and park sharing are switched off in the archive.' : null
  };
  results[v.id] = res;
  await ctx.close();
  console.log(`${res.security.status === 'passed' ? '✓' : '✗'} ${v.id.padEnd(18)} security ${res.security.status.padEnd(6)} compat ${res.compat.status.padEnd(8)} fps ${String(res.perf.fps).padEnd(5)} load ${loadMs} ms  errors ${gameErrors.length}`);
  if (res.security.status !== 'passed') console.log('   failed checks:', Object.entries(sec).filter(([, ok]) => !ok).map(([k]) => k).join(', '), outside.length ? 'outside: ' + outside.join(' ') : '');
  fs.writeFileSync(OUT, JSON.stringify({ generatedBy: 'hub/tools/archive-validate.mjs', builds: results }, null, 1) + '\n');
}
await browser.close();

async function baselineErrors(original) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await ctx.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith('https://original.test/')) return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: original });
    if (u === THREE_URL) return r.fulfill({ status: 200, contentType: 'application/javascript', body: THREE, headers: { 'access-control-allow-origin': '*' } });
    return r.abort();
  });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  try { await p.goto('https://original.test/build.html', { timeout: 60000 }); } catch (e) { /* recorded below */ }
  await p.waitForTimeout(7000);
  await ctx.close();
  return errs;
}
console.log(`validated ${n} builds -> ${path.relative(ROOT, OUT)}`);
