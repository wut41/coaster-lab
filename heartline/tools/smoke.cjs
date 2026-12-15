// Headless smoke test: boots the single file, checks for errors, takes screenshots.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const out = process.argv[2] || '/tmp/hl';
  const q = process.argv[3] || 'seed=7&autoplay=1';
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const errs = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(`[${m.type()}] ${m.text()}`); });
  page.on('pageerror', (e) => errs.push(`[pageerror] ${e.message}`));
  const url = 'file://' + path.resolve(__dirname, '../heartline.html') + '?' + q + '&dpr=1';
  await page.goto(url);
  await page.waitForFunction(() => (window.__hl_frames || 0) > 3, null, { timeout: 60000 }).catch((e) => errs.push('no frames: ' + e.message));
  const info = await page.evaluate(() => ({ r: window.HEARTLINE.renderer(), name: window.HEARTLINE.design.name, len: window.HEARTLINE.design.length, frames: window.__hl_frames }));
  console.log(JSON.stringify(info));
  const shots = (process.argv[4] || '0').split(',').map(Number);
  for (const s of shots) {
    await page.evaluate((s) => window.HEARTLINE.jump(s), s);
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${out}_${s}.png` });
  }
  console.log(errs.slice(0, 20).join('\n') || 'no console errors');
  await browser.close();
})();
