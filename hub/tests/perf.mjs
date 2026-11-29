// Rough performance figures for the Hub in headless Chromium (software rendering, no network latency).
// Numbers compare changes to the Hub with each other; a real phone will differ.
import path from 'node:path';
import { launch, ROOT } from '../tools/lib/browser.mjs';
import { serveSite } from '../tools/lib/serve.mjs';

const dir = path.join(ROOT, 'hub/dist/hub');
const browser = await launch();
for (const [label, viewport, extra] of [['desktop 1440', { width: 1440, height: 900 }, {}], ['phone 390', { width: 390, height: 844 }, { isMobile: true, hasTouch: true, deviceScaleFactor: 3 }]]) {
  const context = await browser.newContext({ viewport, ...extra });
  let bytes = 0; context.on('response', async r => { try { bytes += (await r.body()).length; } catch (e) {} });
  await serveSite(context, { dir });
  const page = await context.newPage();
  const t0 = Date.now();
  await page.goto('https://hub.test/');
  await page.waitForSelector('.hero h1');
  const ready = Date.now() - t0;
  await page.waitForTimeout(1500);
  const fps = await page.evaluate(() => new Promise(res => { let n = 0; const s = performance.now(); const f = () => { n++; if (performance.now() - s < 3000) requestAnimationFrame(f); else res(n / ((performance.now() - s) / 1000)); }; requestAnimationFrame(f); }));
  const lcp = await page.evaluate(() => new Promise(res => { new PerformanceObserver(l => { const e = l.getEntries(); res(Math.round(e[e.length - 1].startTime)); }).observe({ type: 'largest-contentful-paint', buffered: true }); setTimeout(() => res(null), 1000); }));
  const heap = await page.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null);
  const t1 = Date.now(); await page.evaluate(() => { location.hash = 'time-machine'; }); await page.waitForSelector('.tm-node'); const tm = Date.now() - t1;
  console.log(JSON.stringify({ label, homeReadyMs: ready, lcpMs: lcp, homeBytes: bytes, heroFps: Math.round(fps), heapMB: heap, timeMachineMs: tm }));
  await context.close();
}
await browser.close();
