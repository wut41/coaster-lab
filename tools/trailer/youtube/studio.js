// Studio: opens Coaster Sandbox in headless Chromium on a virtual clock so every frame is exact,
// even when one 1080p software-rendered frame takes a second. Based on tests/harness.js + tools/trailer/capture.js,
// but lets the real Google Fonts through so the game's own UI looks the way players see it.
const { chromium } = require('/home/user/coaster-lab/tests/node_modules/playwright');
const fs = require('fs'), path = require('path');
const THREE_JS = fs.readFileSync('/home/user/coaster-lab/tests/node_modules/three/build/three.module.js');
const GAME = process.env.GAME || path.join(__dirname, '..', 'game.html');

function VCLOCK() {
  const rN = performance.now.bind(performance), rRAF = window.requestAnimationFrame.bind(window), V = { on: false, t: 0, q: [] };
  const rDate = Date.now.bind(Date);
  performance.now = () => V.on ? V.t : rN();
  Date.now = () => V.on ? V.d0 + (V.t - V.t0) : rDate();
  window.requestAnimationFrame = cb => { if (V.on) { V.q.push(cb); return V.q.length } return rRAF(cb) };
  window.__vcStart = () => { if (!V.on) { V.t = rN(); V.t0 = V.t; V.d0 = rDate(); V.on = true } };
  window.__vcOn = () => V.on;
  window.__vcStep = ms => { V.t += ms; const q = V.q; V.q = []; for (const f of q) { try { f(V.t) } catch (e) { console.error(e) } } };
  window.__vcRun = (ms, n) => { for (let k = 0; k < n; k++) window.__vcStep(ms) };
  window.__vcFrame = (ms, n, q) => { for (let k = 0; k < n; k++) window.__vcStep(ms / n); const c = document.querySelector('#scene canvas'); return c.toDataURL('image/jpeg', q) };
  window.__vcGrab = (q) => { const c = document.querySelector('#scene canvas'); return c.toDataURL('image/jpeg', q) };
}

async function open({ w = 1920, h = 1080, mobile = false, skipStart = true, storage = {}, file = GAME, fonts = true, dpr = 1 } = {}) {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: mobile, hasTouch: mobile });
  const errors = [];
  await ctx.route('**/*', route => {
    const u = route.request().url();
    if (u.includes('cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js')) return route.fulfill({ status: 200, contentType: 'application/javascript', body: THREE_JS, headers: { 'access-control-allow-origin': '*' } });
    if (fonts && (u.includes('fonts.googleapis.com') || u.includes('fonts.gstatic.com'))) return route.continue();
    if (u.includes('fonts.googleapis.com')) return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    if (u.includes('fonts.gstatic.com')) return route.fulfill({ status: 204, body: '' });
    if (u.startsWith('https://coaster.test/')) return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: fs.readFileSync(path.resolve(file)) });
    return route.abort();
  });
  await ctx.addInitScript(([st]) => {
    window.__coasterTestHarness = true;
    try { for (const k in st) localStorage.setItem(k, st[k]); } catch (e) {}
  }, [Object.assign({ 'coasterlab.v10.trailerSeen': '1', 'coasterlab.v10.streak': '{"auto":false}' }, skipStart ? { 'coasterlab.skipStart': '1' } : {}, storage)]);
  await ctx.addInitScript(VCLOCK);
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) });
  page.on('pageerror', e => errors.push('PAGEERROR ' + (e.stack || e.message)));
  page.setDefaultTimeout(180000);
  await page.goto('https://coaster.test/game.html');
  await page.waitForFunction(() => window.__booted === true, null, { timeout: 120000 });
  await page.waitForTimeout(1500);
  const X = (f, a) => page.evaluate(f, a);
  const S = {
    browser, ctx, page, errors, X,
    start: () => X(() => window.__vcStart()),
    // run virtual time without grabbing (fps steps per second of sim)
    run: (sec, fps = 30, sub = 2) => X(([n, ms]) => window.__vcRun(ms, n), [Math.round(sec * fps * sub), 1000 / fps / sub]),
    frame: (fps = 30, sub = 2, q = .93) => X(([ms, n, q]) => window.__vcFrame(ms, n, q), [1000 / fps, sub, q]),
    grab: (q = .93) => X(q => window.__vcGrab(q), q),
    save: (url, file) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64')) },
    shot: async (file, opts = {}) => { fs.mkdirSync(path.dirname(file), { recursive: true }); return page.screenshot(Object.assign({ path: file, timeout: 180000 }, opts)) },
    tap: q => X(q => { const e = document.querySelector(q); if (!e) return false; e.click(); return true }, q),
    cam: c => X(c => { const b = document.querySelector('[data-cam="' + c + '"]'); if (b) { b.click(); return true } return false }, c),
    close: () => browser.close(),
  };
  return S;
}
module.exports = { open, GAME };
