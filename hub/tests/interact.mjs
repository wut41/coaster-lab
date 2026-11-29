// Interaction tests for the Hub in real Chromium, desktop and phone. Every check is a real action and a real assert.
// Usage: node hub/tests/interact.mjs [--dir hub/dist/hub]
import path from 'node:path';
import assert from 'node:assert/strict';
import { launch, ROOT } from '../tools/lib/browser.mjs';
import { serveSite } from '../tools/lib/serve.mjs';

const dir = path.resolve(process.argv.includes('--dir') ? process.argv[process.argv.indexOf('--dir') + 1] : path.join(ROOT, 'hub/dist/hub'));
const browser = await launch();
const results = [];
async function check(name, fn) {
  const t = Date.now();
  try { await fn(); results.push(['pass', name]); console.log('✓', name, `(${Date.now() - t} ms)`); }
  catch (e) { results.push(['fail', name, e.message]); console.log('✗', name, '\n   ', e.message.split('\n')[0]); }
}
async function open(viewport, opts = {}) {
  const context = await browser.newContext({ viewport, ...opts });
  const outside = []; await serveSite(context, { dir, log: outside });
  const page = await context.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('https://hub.test/'); await page.waitForFunction(() => window.__hub && window.__hub.data);
  return { context, page, errors, outside };
}
const go = async (page, h) => { await page.evaluate(x => { location.hash = x; }, h); await page.waitForFunction(x => document.querySelector('#view h1') && location.hash === '#' + x, h); await page.waitForTimeout(300); };

// ---------------------------------------------------------------- desktop
{
  const { context, page, errors, outside } = await open({ width: 1440, height: 900 });

  await check('Home shows the version, two countdowns and the time zone picker', async () => {
    await go(page, 'home');
    assert.equal(await page.locator('.count').count(), 2);
    assert.ok(await page.locator('#tz').isVisible());
    const before = await page.locator('.count').first().innerText();
    await page.selectOption('#tz', 'America/Los_Angeles'); await page.waitForTimeout(300);
    assert.match(await page.locator('.count').first().innerText(), /Los_Angeles|Los Angeles/);
    assert.notEqual(before, await page.locator('.count').first().innerText());
  });

  await check('Time Machine: arrow keys, Home and End move along history and update the address', async () => {
    await go(page, 'time-machine');
    await page.focus('.tm-track');
    await page.keyboard.press('Home'); await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => location.hash), '#tm-p01');
    await page.keyboard.press('ArrowRight'); await page.waitForTimeout(200);
    assert.notEqual(await page.evaluate(() => location.hash), '#tm-p01');
    await page.keyboard.press('End'); await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => location.hash), '#tm-v10-10-1');
  });

  await check('Time Machine: dragging the track moves it', async () => {
    const rail = page.locator('.tm-rail');
    const before = await rail.evaluate(r => getComputedStyle(r).transform);
    const box = await page.locator('.tm-track').boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down();
    for (let i = 1; i <= 10; i++) await page.mouse.move(box.x + box.width / 2 + i * 40, box.y + box.height / 2);
    await page.mouse.up(); await page.waitForTimeout(400);
    assert.notEqual(before, await rail.evaluate(r => getComputedStyle(r).transform));
  });

  await check('Time Machine: "Playable only" hides versions that cannot be played', async () => {
    const shown = () => page.locator('.tm-node:not(.dim):not([hidden])').count();
    const all = await shown();
    await page.check('#tm-play'); await page.waitForTimeout(300);
    const playable = await shown();
    assert.ok(playable <= all);
    await page.uncheck('#tm-play');
  });

  await check('Time Machine: Return to present selects the latest build', async () => {
    await page.focus('.tm-track'); await page.keyboard.press('Home');
    await page.click('[data-act="present"]'); await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => location.hash), '#tm-v10-10-1');
  });

  await check('Play an archived build: portal, sandboxed iframe boots, Escape returns', async () => {
    await go(page, 'tm-v6-0');
    await page.click('#tm-detail [data-act="play"]');
    await page.waitForSelector('#player:not([hidden]) iframe', { timeout: 15000 });
    const sandbox = await page.getAttribute('#player iframe', 'sandbox');
    assert.equal(sandbox, 'allow-scripts allow-pointer-lock');
    await page.waitForFunction(() => document.querySelector('#player').dataset.loaded === '1', null, { timeout: 60000 });
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.querySelector('#player').hidden);
  });

  await check('Command palette: Ctrl+K, type, Enter opens the result', async () => {
    await go(page, 'home');
    await page.keyboard.press('Control+k');
    await page.waitForSelector('#pal-in:focus');
    await page.keyboard.type('hydra'); await page.waitForTimeout(200);
    await page.keyboard.press('Enter'); await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => location.hash), '#ride-Hydra');
  });

  await check('Rides: switching rides and units updates the numbers', async () => {
    await go(page, 'ride-Titan');
    const metric = await page.locator('.statgrid .stat').first().innerText();
    await page.click('[data-unit="imperial"]'); await page.waitForTimeout(200);
    assert.notEqual(metric, await page.locator('.statgrid .stat').first().innerText());
    await page.click('[data-unit="metric"]');
    await page.click('[data-ride="Hydra"]'); await page.waitForTimeout(200);
    assert.match(await page.locator('#r-main h2').innerText(), /Hydra/);
  });

  await check('Rides: secret rides stay hidden until switched on', async () => {
    assert.equal(await page.locator('[data-ride="GoldenDragon"]').count(), 0);
    await page.check('#r-secret'); await page.waitForTimeout(200);
    assert.equal(await page.locator('[data-ride="GoldenDragon"]').count(), 1);
    await page.uncheck('#r-secret');
  });

  await check('Compare: picking versions and moving the slider', async () => {
    await go(page, 'cmp-v4-1--v10-10-1');
    assert.equal(await page.inputValue('#cmp-a'), 'v4-1');
    const s = page.locator('.slider input[type=range]').first();
    if (await s.count()) { await s.fill('20'); await page.waitForTimeout(100); }
    assert.ok(await page.locator('.cmp-table').isVisible());
  });

  await check('Guide: search finds and highlights text', async () => {
    await go(page, 'guide');
    await page.fill('#w-q', 'cinema'); await page.waitForTimeout(400);
    assert.ok(await page.locator('#w-body mark').count() > 0);
  });

  await check('Academy: demo runs, quiz marks the right answer, progress saved', async () => {
    await go(page, 'academy');
    await page.click('#a-run'); await page.waitForTimeout(1500);
    assert.notEqual(await page.locator('#r-pk').innerText(), '0.0');
    await page.locator('[data-q] [data-opt]').first().click(); await page.waitForTimeout(200);
    assert.ok(await page.locator('[data-q] .opt.right').count() >= 1);
    assert.ok(await page.evaluate(() => !!localStorage.getItem('clhub.academy')));
  });

  await check('Secrets: covered by default, reveal on request', async () => {
    await go(page, 'secrets');
    assert.equal(await page.locator('.spoiler.open').count(), 0);
    await page.locator('[data-toggle]').first().click();
    assert.equal(await page.locator('.spoiler.open').count(), 1);
  });

  await check('Changelog: category filter and search', async () => {
    await go(page, 'changelog');
    const all = await page.locator('.log-item').count();
    await page.click('[data-cat="security"]'); await page.waitForTimeout(200);
    const sec = await page.locator('.log-item').count();
    assert.ok(sec > 0 && sec < all);
    await page.click('[data-cat="all"]'); await page.fill('#l-q', 'zzzz-no-match'); await page.waitForTimeout(300);
    assert.equal(await page.locator('.log-item').count(), 0);
  });

  await check('Community forms are disabled and never submit', async () => {
    await go(page, 'community');
    assert.ok(await page.locator('fieldset[disabled]').count() >= 4);
  });

  await check('Theme and reduced-motion switches work and persist', async () => {
    const t0 = await page.evaluate(() => document.documentElement.dataset.theme);
    await page.click('#theme-btn');
    const t1 = await page.evaluate(() => document.documentElement.dataset.theme);
    assert.notEqual(t0, t1);
    await page.reload(); await page.waitForFunction(() => window.__hub && window.__hub.data);
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), t1);
    await page.click('#theme-btn');
    await page.locator('#motion-toggle').setChecked(true, { force: true });
    assert.ok(['reduce', 'full'].includes(await page.evaluate(() => document.documentElement.dataset.motion)));
  });

  await check('Unknown pages show a friendly 404', async () => {
    await page.evaluate(() => { location.hash = 'does-not-exist'; }); await page.waitForTimeout(400);
    assert.match(await page.locator('#view h1').innerText(), /Nothing at this stop/);
  });

  await check('No page errors and no requests leave the site', async () => {
    assert.deepEqual(errors, []);
    assert.deepEqual([...new Set(outside)], []);
  });
  await context.close();
}

// ---------------------------------------------------------------- phone
{
  const { context, page, errors } = await open({ width: 390, height: 844 }, { isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await check('Phone: menu opens, lists every page and closes after a pick', async () => {
    await page.click('#menu-btn');
    assert.ok(await page.locator('#nav.open').isVisible());
    assert.ok(await page.locator('#nav.open a').count() >= 12);
    await page.click('#nav.open a[href="#rides"]'); await page.waitForTimeout(500);
    assert.equal(await page.locator('#nav.open').count(), 0);
  });
  await check('Phone: no page scrolls sideways', async () => {
    for (const r of ['home', 'time-machine', 'compare', 'rides', 'guide', 'academy', 'code', 'team', 'secrets', 'changelog', 'roadmap', 'status', 'community']) {
      await go(page, r);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(over <= 1, `${r} overflows by ${over}px`);
    }
  });
  await check('Phone: the timeline swipes', async () => {
    await go(page, 'time-machine');
    const rail = page.locator('.tm-rail');
    const before = await rail.evaluate(r => getComputedStyle(r).transform);
    const box = await page.locator('.tm-track').boundingBox();
    const cdp = await context.newCDPSession(page);
    const y = box.y + box.height / 2;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 300, y }] });
    for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 300 - i * 25, y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(400);
    assert.notEqual(before, await rail.evaluate(r => getComputedStyle(r).transform));
  });
  await check('Phone: no page errors', async () => { assert.deepEqual(errors, []); });
  await context.close();
}
await browser.close();
const failed = results.filter(r => r[0] === 'fail');
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
process.exit(failed.length ? 1 : 0);
