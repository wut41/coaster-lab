// Quick pass over every Hub page: loads each route, records console errors, CSP violations and failed requests.
// Usage: node hub/tests/smoke.mjs [--dir hub/dist/hub]
import path from 'node:path';
import { launch, ROOT } from '../tools/lib/browser.mjs';
import { serveSite } from '../tools/lib/serve.mjs';

const dir = path.resolve(process.argv.includes('--dir') ? process.argv[process.argv.indexOf('--dir') + 1] : path.join(ROOT, 'hub/dist/hub'));
const routes = ['', 'time-machine', 'tm-v6-0', 'compare', 'rides', 'ride-Hydra', 'guide', 'guide-builder', 'academy', 'code', 'team', 'secrets', 'changelog', 'roadmap', 'status', 'community', 'nope'];
const browser = await launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const outside = [];
await serveSite(context, { dir, log: outside });
const page = await context.newPage();
const problems = [];
page.on('console', m => { if (m.type() === 'error') problems.push(['console', page.url(), m.text()]); });
page.on('pageerror', e => problems.push(['pageerror', page.url(), e.message]));
await page.goto('https://hub.test/');
await page.waitForFunction(() => window.__hub && window.__hub.data);
for (const r of routes) {
  await page.evaluate(h => { location.hash = h; }, r);
  await page.waitForTimeout(700);
  const h1 = await page.$eval('#view h1', e => e.textContent).catch(() => null);
  console.log((h1 ? '✓' : '✗'), ('#' + r).padEnd(18), h1);
}
console.log(problems.length ? problems.map(p => p.join(' | ')).join('\n') : 'no errors');
if (outside.length) console.log('requests outside the site:', [...new Set(outside)]);
await browser.close();
process.exit(problems.length ? 1 : 0);
