#!/usr/bin/env node
// Coaster Lab generator benchmark ("the judge").
//
// Runs the real 🎲 Generate pipeline (genGo10 = style grammar + fit + tuner + full ✓ Check) in a headless browser for
// every style x seed you ask for, then prints one table. Everyone who changes the generator (any AI, any human) must
// paste this table before and after their change. A change that lowers pass rate or pacing score is not an improvement.
//
//   node tools/bench/gen_bench.js --file coaster_lab_v10_1.html --seeds 3
//   node tools/bench/gen_bench.js --file out.html --styles looper,hyper --seeds 5 --json bench-after.json
//   node tools/bench/gen_bench.js --file out.html --hand          (also score the 12 hand-built rides as the "target")
//
// Needs: `cd tests && npm ci` (or install three@0.160.0 there). Browser: the pre-installed Chromium or Playwright's.
// NOTE: the tuner stops on a *time* budget (about 4 s per coaster), so numbers move a little between machines. Compare
// before/after on the SAME machine, with the same --seeds, and run each twice if the difference is small.
// Columns: pass = coasters that passed the full check (of 3 asked) | try = candidates the generator needed
// pace = pacing score 0-100 (06 pacing module; "-" when the build has none) | dup = duplicate share (same length/height/
// inversions/speed fingerprint as another result in the same style) | ms = wall time for one Generate click.
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..');
const { open } = require(path.join(ROOT, 'tests', 'harness'));
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true) };
const FILE = path.resolve(ROOT, arg('file', 'coaster_lab_v10_1.html')), SEEDS = +arg('seeds', 3), SIZE = arg('size', 'm');
const ALL = ['family', 'looper', 'launch', 'hyper', 'twister', 'woodie', 'any'], STYLES = String(arg('styles', ALL.join(','))).split(',').filter(s => ALL.includes(s));
const JSON_OUT = arg('json', null), HAND = !!arg('hand', false), PACE = String(arg('pace', 'on'));// --pace off  = old behaviour (tuner ignores pacing), for before/after on one build
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN, f = (x, d = 1) => isFinite(x) ? x.toFixed(d) : '-';
(async () => {
  const { browser, page, errors: allErrors } = await open(FILE, { w: 1200, h: 800, mobile: false, storage: { 'coasterlab.v80.bWelcome': '1', 'coasterlab.tut.v2': '1' } });
  // the deployed game asks its cloud for the shop status; this offline rig blocks every network call, so that line is not a game error
  const errors = { get length() { return allErrors.filter(e => !/Failed to load resource: net::ERR_FAILED/.test(e)).length }, slice: (a, b) => allErrors.filter(e => !/Failed to load resource: net::ERR_FAILED/.test(e)).slice(a, b) };
  const X = (fn, a) => page.evaluate(fn, a);
  const version = await X(() => window.__coasterDebug.version), hasPace = await X(() => !!window.__coasterDebug.v80.v10.genPace);
  console.log(`# Generator benchmark · ${path.basename(FILE)} (version ${version}) · ${SEEDS} seed(s) per style · size ${SIZE} · pacing module: ${hasPace ? 'yes' : 'no'} · tuner uses pacing: ${hasPace && PACE !== 'off' ? 'ON' : 'off'}`);
  // the builder must be open for the generator to run; the debug hook opens it the same way the tests do
  await X(() => window.__coasterDebug.v80.v86.openBuilder()); await page.waitForTimeout(1200); await X(() => { const t = document.querySelector('#b8Tour'); if (t) t.hidden = true });
  await X(() => window.__coasterDebug.v80.v10.builder.tab('ideas'));
  if (hasPace) await X(on => window.__coasterDebug.v80.v10.paceTune(on), PACE !== 'off');
  const rows = [], all = [];
  for (const style of STYLES) {
    const R = { style, n: 0, found: [], tries: [], ms: [], pace: [], dup: 0, total: 0, crit: 0, m: [] }, sigs = new Set();
    for (let s = 1; s <= SEEDS; s++) {
      await X(([st, sd, sz]) => window.__coasterDebug.v80.v10.genSet({ style: st, seed: 1000 * sd + 17, size: sz }), [style, s, SIZE]);
      const t0 = Date.now(); await X(() => window.__coasterDebug.v80.v10.genGo()); const ms = Date.now() - t0;
      const g = await X(() => window.__coasterDebug.v80.v10.gen()), chk = await X(() => window.__coasterDebug.v80.v10.genCheck());
      const pace = hasPace ? await X(() => window.__coasterDebug.v80.v10.genPace()) : [];
      R.n++; R.found.push(g.res.length); R.ms.push(ms); R.tries.push(g.last ? g.last.tries || NaN : NaN);
      g.res.forEach((e, i) => {
        const m = e.m, sig = [Math.round(m.len / 20), Math.round(m.h / 3), m.inv, Math.round(m.vmax / 2)].join('|');
        R.total++; if (sigs.has(sig)) R.dup++; sigs.add(sig); if (chk[i] && chk[i].crit) R.crit++;
        if (pace[i] && isFinite(pace[i].score)) R.pace.push(pace[i].score);
        R.m.push(m); all.push({ style, seed: s, m, pace: pace[i] || null });
      });
    }
    rows.push(R);
    console.log(`  ${style.padEnd(8)} done: ${R.found.join('/')} found, ${f(avg(R.ms) / 1000)} s per click`);
  }
  console.log('\n| style | pass (of 3) | dup % | pace (avg) | pace (min) | length m | height m | inv | G max | s per click |\n|---|---|---|---|---|---|---|---|---|---|');
  for (const R of rows) console.log(`| ${R.style} | ${f(avg(R.found), 2)} | ${R.total ? f(100 * R.dup / R.total, 0) : '-'} | ${f(avg(R.pace))} | ${f(Math.min(...R.pace))} | ${f(avg(R.m.map(m => m.len)), 0)} | ${f(avg(R.m.map(m => m.h)), 1)} | ${f(avg(R.m.map(m => m.inv)), 1)} | ${f(avg(R.m.map(m => m.gMax)), 2)} | ${f(avg(R.ms) / 1000)} |`);
  const tf = rows.flatMap(r => r.found), tp = rows.flatMap(r => r.pace), td = rows.reduce((a, r) => a + r.dup, 0), tt = rows.reduce((a, r) => a + r.total, 0), tc = rows.reduce((a, r) => a + r.crit, 0);
  console.log(`\nOVERALL pass ${f(avg(tf), 2)}/3 · pace ${f(avg(tp))} · duplicates ${tt ? f(100 * td / tt, 0) : '-'} % · results that fail the full check after generation: ${tc} (must be 0) · page errors: ${errors.length}`);
  let hand = null;
  if (HAND) {
    hand = await X(() => { const v = window.__coasterDebug.v80.v10; return v.handPace ? v.handPace() : null });
    if (hand) { console.log('\nHand-built 10.0 rides (the "target" for pacing):'); hand.forEach(h => console.log(`  ${String(h.score).padStart(5)}  ${h.name}  ${JSON.stringify(h.parts)}`)); console.log(`  average ${f(avg(hand.map(h => h.score)))}`) }
    else console.log('\n(hand-ride pacing needs the pacing module; this build has none)');
  }
  if (JSON_OUT) { fs.writeFileSync(path.resolve(JSON_OUT), JSON.stringify({ file: path.basename(FILE), version, seeds: SEEDS, size: SIZE, rows: rows.map(r => ({ style: r.style, found: r.found, ms: r.ms, pace: r.pace, dup: r.dup, total: r.total })), all, hand }, null, 1)); console.log('wrote ' + JSON_OUT) }
  if (errors.length) console.log('page errors:\n  ' + errors.slice(0, 5).join('\n  '));
  await browser.close();
  process.exit(tc || errors.length ? 1 : 0);
})().catch(e => { console.error('benchmark failed:', e.message); process.exit(2) });
