// Captures the director at the start of every named element, HUD visible.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const out = process.argv[2], q = process.argv[3] || 'seed=7', scale = +(process.argv[4] || 1);
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 810 }, deviceScaleFactor: scale });
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto('file://' + path.resolve(__dirname, '../heartline.html') + '?' + q + '&dpr=' + scale);
  await page.waitForFunction(() => (window.__hl_frames || 0) > 2, null, { timeout: 90000 });
  await page.evaluate(() => window.HEARTLINE.startRide(false));
  const els = await page.evaluate(() => window.HEARTLINE.design.els.filter((e) => e.kind !== 'straight').map((e) => ({ name: e.name, s0: e.s0, s1: e.s1, kind: e.kind })));
  const pick = process.argv[5] ? process.argv[5].split(',') : null;
  let k = 0;
  for (const e of els) {
    k++;
    if (pick && !pick.includes(String(k))) continue;
    const s = e.s0 + (e.s1 - e.s0) * (e.kind === 'lift' ? 0.9 : 0.42);
    await page.evaluate((s) => window.HEARTLINE.jump(s), s);
    await page.waitForTimeout(3500);
    const shot = await page.evaluate(() => window.HEARTLINE.cam.shot);
    const f = `${out}_${String(k).padStart(2, '0')}_${e.name.replace(/\W+/g, '')}.png`;
    await page.screenshot({ path: f });
    console.log(k, e.name, 'shot=', shot, f);
  }
  console.log(errs.join('\n') || 'no errors');
  await browser.close();
})();
