// Screenshots of every Hub page at desktop, tablet and phone sizes, in dark and light.
// Usage: node hub/tests/screens.mjs [--out dir] [--sizes 1440x900,390x844] [--routes home,rides] [--theme dark|light] [--full]
import fs from 'node:fs';
import path from 'node:path';
import { launch, ROOT } from '../tools/lib/browser.mjs';
import { serveSite } from '../tools/lib/serve.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const dir = path.join(ROOT, 'hub/dist/hub');
const out = path.resolve(arg('out', path.join(ROOT, 'hub/qa/screens')));
const sizes = arg('sizes', '1440x900,820x1180,390x844,320x568').split(',').map(s => s.split('x').map(Number));
const routes = arg('routes', 'home,time-machine,compare,rides,guide,academy,code,team,secrets,changelog,roadmap,status,community').split(',');
const theme = arg('theme', 'dark'), full = process.argv.includes('--full');
const browser = await launch();
for (const [w, h] of sizes) {
  const mobile = w < 900;
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile });
  await context.addInitScript(t => { try { localStorage.setItem('clhub.theme', JSON.stringify(t)); } catch (e) {} }, theme);
  await serveSite(context, { dir });
  const page = await context.newPage();
  await page.goto('https://hub.test/');
  await page.waitForFunction(() => window.__hub && window.__hub.data);
  fs.mkdirSync(path.join(out, `${w}x${h}`), { recursive: true });
  for (const r of routes) {
    await page.evaluate(x => { location.hash = x; }, r);
    await page.waitForTimeout(1200);
    const f = path.join(out, `${w}x${h}`, `${r}-${theme}.png`);
    await page.screenshot({ path: f, fullPage: full });
    console.log(f);
  }
  await context.close();
}
await browser.close();
