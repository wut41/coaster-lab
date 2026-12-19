// Coaster Lab 10.34 arcade games INSIDE the Vault, in a real (headless) browser: they register, start, take touch / swipe / key
// input, score, end, and cause no errors. Needs a build with the Vault engine plus the games (see tools/port/inject-arcade.mjs):
//   CL_FILE=/path/to/page.html node tests/t35_arcade_browser.js
// Screenshots go to tests/shots/ (git-ignored). Headless desktop Chromium is NOT a phone: nothing here proves iPhone speed or feel.
const path = require('path'), fs = require('fs');
const { open } = require('./harness');
const F = process.env.CL_FILE, SH = path.join(__dirname, 'shots') + '/'; fs.mkdirSync(SH, { recursive: true });
const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
if (!F) { console.log('SKIP set CL_FILE to a built page that has the Vault and the new arcade games'); process.exit(0) }
(async () => {
  const { browser, page, errors } = await open(F, { w: 390, h: 844, mobile: true });
  const X = (f, a) => page.evaluate(f, a), wait = ms => page.waitForTimeout(ms);
  if (!await X(() => !!window.__sv28 && !!window.__arc34)) { console.log('SKIP this page has no Vault / new games'); await browser.close(); process.exit(0) }
  const st = () => X(() => window.__sv28.g());
  // logical 400x600 field -> screen position of the canvas
  const at = async (lx, ly) => X(([a, b]) => { const r = document.querySelector('.g28Cv').getBoundingClientRect(), sc = Math.min(r.width / 400, r.height / 600), ox = (r.width - 400 * sc) / 2, oy = (r.height - 600 * sc) / 2; return [r.left + ox + a * sc, r.top + oy + b * sc] }, [lx, ly]);
  const start = async id => { await X(i => window.__sv28.game(i), id); await wait(400); await page.click('.g28Ui .svGo'); await wait(300); return st() };// the Play button on the game's card, like a player
  await X(() => window.__sv28.open()); await wait(400);
  // ---------- registration
  const games = await X(() => window.__sv28.st().games);
  ok(['c2048', 'connect', 'doodle'].every(g => games.includes(g)) && new Set(games).size === games.length, `the Vault lists ${games.length} games including the three new ones, no duplicate ids`);

  // ---------- Coaster 2048
  {
    let s = await start('c2048'); ok(s.id === 'c2048' && s.st === 'play', 'Coaster 2048 starts when you tap');
    const live = () => X(() => { const S = window.__arc34.live.c2048; return { tiles: S.tiles.length, top: S.top, grid: S.grid.map(r => r.map(t => t ? t.v : 0)) } });
    const l0 = await live(); ok(l0.tiles === 2, 'the board starts with 2 rides');
    await page.screenshot({ path: SH + 'arc_2048_start.png' });
    for (let i = 0; i < 40; i++) { await page.keyboard.press(['ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowUp'][i % 4]); await wait(30) }
    s = await st(); const l1 = await live(); ok(l1.tiles > 2 && s.score > 0, `arrow keys move and merge the rides (score ${s.score}, ${l1.tiles} rides on the board, best ${l1.top})`);
    // a finger swipe on the canvas
    const before = JSON.stringify((await live()).grid); const [x0, y0] = await at(250, 300), [x1, y1] = await at(110, 300);
    await page.mouse.move(x0, y0); await page.mouse.down(); await page.mouse.move((x0 + x1) / 2, y0, { steps: 4 }); await page.mouse.move(x1, y1, { steps: 4 }); await page.mouse.up(); await wait(150);
    ok(JSON.stringify((await live()).grid) !== before || (await st()).st === 'over', 'a finger swipe on the board moves the rides');
    await page.screenshot({ path: SH + 'arc_2048_play.png' });
    for (let i = 0; i < 1500 && (await st()).st === 'play'; i++) { await page.keyboard.press(['ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowUp'][i % 4]); if (i % 25 === 0) await wait(10) }
    s = await st(); ok(s.st === 'over', 'with no moves left the game ends cleanly (' + s.st + ', score ' + s.score + ')');
    await page.screenshot({ path: SH + 'arc_2048_over.png' });
  }

  // ---------- Track Connect
  {
    let s = await start('connect'); ok(s.id === 'connect' && s.st === 'play', 'Track Connect starts when you tap');
    await page.screenshot({ path: SH + 'arc_connect_start.png' });
    const solveOnce = async () => {
      const L = await X(() => { const S = window.__arc34.live.connect; return { W: S.W, H: S.H, s: S.s, ox: S.ox, oy: S.oy, cells: S.cells.map(r => r.map(c => ({ m: c.m, sol: c.sol, path: c.path }))) } });
      for (let y = 0; y < L.H; y++) for (let x = 0; x < L.W; x++) {
        const c = L.cells[y][x]; if (!c.path) continue; let m = c.m, n = 0; const rot = q => ((q << 1) | (q >> 3)) & 15; while (m !== c.sol && n < 4) { m = rot(m); n++ }
        for (let k = 0; k < n; k++) { const [px, py] = await at(L.ox + (x + .5) * L.s, L.oy + (y + .5) * L.s); await page.mouse.click(px, py); await wait(20) }
      }
    };
    for (let lvl = 1; lvl <= 3; lvl++) {
      const sc0 = (await st()).score; await solveOnce(); await wait(200);
      if (lvl === 1) await page.screenshot({ path: SH + 'arc_connect_run.png' });
      await page.waitForFunction(n => window.__arc34.live.connect.lvl > n, lvl, { timeout: 15000 }).catch(() => { });
      const L = await X(() => window.__arc34.live.connect.lvl); s = await st();
      ok(L === lvl + 1 && s.score > sc0, `level ${lvl} solved by tapping the pieces: the train arrives, level ${L} begins, score ${sc0} -> ${s.score}`);
    }
    await page.screenshot({ path: SH + 'arc_connect_lvl4.png' });
    // let it fail on purpose: the timer runs out, the train derails, 3 lives, then game over
    for (let life = 3; life >= 1; life--) {
      await X(() => { const S = window.__arc34.live.connect; S.t = .02 });
      await page.waitForFunction(l => window.__arc34.live.connect.lives < l || window.__sv28.g().st === 'over', life, { timeout: 15000 }).catch(() => { });
      if (life === 3) await page.screenshot({ path: SH + 'arc_connect_crash.png' });
      await page.waitForFunction(() => ['solve', 'over'].includes(window.__sv28.g().st === 'over' ? 'over' : window.__arc34.live.connect.phase), null, { timeout: 15000 }).catch(() => { });
    }
    s = await st(); ok(s.st === 'over', 'running out of time three times derails the train and ends the game (' + s.st + ')');
  }

  // ---------- Track Doodle
  {
    let s = await start('doodle'); ok(s.id === 'doodle' && s.st === 'play', 'Track Doodle starts when you tap');
    await wait(1500); const x1 = await X(() => window.__arc34.live.doodle.w.cart.x); ok(x1 > 150, 'the cart rolls by itself (x ' + Math.round(x1) + ')');
    await page.screenshot({ path: SH + 'arc_doodle_start.png' });
    // wait until the first gap is on screen, then draw a bridge with a finger
    const gap = await X(() => { const g = window.__arc34.live.doodle.w.gaps[0]; return { x1: g.x1, x2: g.x2, y1: g.y1, y2: g.y2 } });
    await page.waitForFunction(g => window.__arc34.live.doodle.w.cart.x > g.x2 - 300 || window.__sv28.g().st === 'over', gap, { timeout: 20000 });
    const inkBefore = await X(() => window.__arc34.live.doodle.w.ink0);
    // one real mouse stroke first (a few pixels in the sky: proves mouse drawing works), then the bridge as pointer events fired
    // in ONE browser tick (the world scrolls at ~160 px/s, a slow mouse drag would measure the test rig, not the game)
    const [sx, sy] = await at(300, 200); await page.mouse.move(sx, sy); await page.mouse.down(); await page.mouse.move(sx + 40, sy + 10, { steps: 4 }); await page.mouse.up();
    ok(await X(() => window.__arc34.live.doodle.w.ink.length) >= 2, 'a real mouse drag draws track');
    await X(g => {
      const cv = document.querySelector('.g28Cv'), r = cv.getBoundingClientRect(), sc = Math.min(r.width / 400, r.height / 600), ox = (r.width - 400 * sc) / 2, oy = (r.height - 600 * sc) / 2, cam = window.__arc34.live.doodle.cam;
      const P = (lx, ly) => ({ clientX: r.left + ox + (lx - cam) * sc, clientY: r.top + oy + ly * sc, pointerId: 7, bubbles: true, pointerType: 'touch', isPrimary: true });
      const pts = []; for (let k = 0; k <= 16; k++) { const t = k / 16; pts.push([g.x1 - 24 + (g.x2 - g.x1 + 48) * t, g.y1 - 6 + (g.y2 - g.y1 + 6) * t]) }
      cv.dispatchEvent(new PointerEvent('pointerdown', P(pts[0][0], pts[0][1]))); for (const p of pts) cv.dispatchEvent(new PointerEvent('pointermove', P(p[0], p[1]))); cv.dispatchEvent(new PointerEvent('pointerup', P(pts[16][0], pts[16][1])));
    }, gap);
    const inkN = await X(() => window.__arc34.live.doodle.w.ink.length); ok(inkN >= 12, 'a finger stroke draws a bridge (' + inkN + ' pieces of track, ink ' + Math.round(inkBefore) + ' -> ' + Math.round(await X(() => window.__arc34.live.doodle.w.ink0)) + ')');
    await page.screenshot({ path: SH + 'arc_doodle_bridge.png' });
    await page.waitForFunction(g => window.__arc34.live.doodle.w.cart.x > g.x2 + 40 || window.__sv28.g().st === 'over', gap, { timeout: 15000 });
    s = await st(); const cx = await X(() => window.__arc34.live.doodle.w.cart.x);
    ok(cx > gap.x2 + 40 && s.st === 'play', `the cart rides the drawn bridge across the gap (x ${Math.round(cx)} > ${Math.round(gap.x2)}), score ${s.score}`);
    await page.screenshot({ path: SH + 'arc_doodle_across.png' });
    // no more drawing: the cart reaches a gap and falls, the run ends
    await page.waitForFunction(() => window.__sv28.g().st === 'over', null, { timeout: 60000 }).catch(() => { });
    s = await st(); ok(s.st === 'over' && s.score > 0, 'without more track the cart eventually falls and the run ends with a score (' + s.score + ')');
    await page.screenshot({ path: SH + 'arc_doodle_over.png' });
  }

  // ---------- the hub and everything else still fine
  await X(() => window.__sv28.close()); await wait(200);
  const real = errors.filter(e => !/Failed to load resource: net::ERR_FAILED/.test(e));
  ok(real.length === 0, 'no page errors' + (real.length ? ': ' + real.slice(0, 3).join(' | ') : ''));
  await browser.close();
})().catch(e => { console.log('FAIL test crashed: ' + e.message.slice(0, 400)); process.exit(1) });
