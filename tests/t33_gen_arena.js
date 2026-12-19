// Coaster Lab 10.2 work: the generator's plug-in sockets (04_genx.js), the pacing score (32_pace.js) and the Generate tab using them.
// Everything here must keep passing while other AIs add their own plug-ins (docs/ai-team/README.md).
const { open } = require('./harness');
const ROOT = require('path').join(__dirname, '..') + '/', F = process.env.CL_FILE || ROOT + 'coaster_lab_v10_1.html';// CL_FILE=/path/page.html runs the same checks on another build (e.g. the 10.33 line after tools/port/inject.mjs)
const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
(async () => {
  const { browser, page, errors } = await open(F, { w: 1200, h: 800, mobile: false, storage: { 'coasterlab.v80.bWelcome': '1', 'coasterlab.tut.v2': '1' } });
  const X = (f, a) => page.evaluate(f, a), V = 'window.__coasterDebug.v80.v10';
  await X(() => window.__coasterDebug.v80.v86.openBuilder()); await page.waitForTimeout(1200); await X(() => { const t = document.querySelector('#b8Tour'); if (t) t.hidden = true });
  // ---------- A. sockets exist and are empty by default (so a build without plug-ins behaves like 10.1)
  const gx = await X(() => window.__coasterDebug.v80.v10.genx());
  ok(gx.grammar.length === 0 && gx.terms === 0 && gx.mutators === 0 && gx.mutP === 0 && gx.rank === 0 && gx.html === 0 && gx.userGoal === null && gx.anyStyles === null, 'all generator sockets are empty and off by default');
  // ---------- B. the pacing score
  const hand = await X(() => window.__coasterDebug.v80.v10.handPace());
  ok(hand.length === 12 && hand.every(h => h.score >= 0 && h.score <= 100 && isFinite(h.pen)), 'pacing score is a number 0-100 for all 12 hand-built rides');
  const avg = hand.reduce((a, h) => a + h.score, 0) / hand.length; ok(avg >= 55 && avg <= 90, 'hand-built rides average ' + avg.toFixed(1) + ' (calibration range 55-90)');
  const bad = await X(() => window.__coasterDebug.v80.v10.paceOf([['station', {}], ['lift', { h: 8, a: 30, chain: 1 }], ['drop', { h: 7, a: 40 }]], 'Bare'));
  const good = hand.find(h => h.name === 'Aurora Wing');
  ok(bad.score < good.score && bad.score < 65, `a bare lift-and-drop (${bad.score}) scores below Aurora Wing (${good.score}) and below 65 (a search cannot win by shrinking the ride)`);
  ok(await X(() => { const a = window.__coasterDebug.v80.v10.paceOf([['station', {}], ['lift', { h: 8, a: 30, chain: 1 }], ['drop', { h: 7, a: 40 }]]); const b = window.__coasterDebug.v80.v10.paceOf([['station', {}], ['lift', { h: 8, a: 30, chain: 1 }], ['drop', { h: 7, a: 40 }]]); return JSON.stringify(a) === JSON.stringify(b) }), 'the score is deterministic (same design twice, same answer)');
  // ---------- C. a style plug-in, a score term, a mutator, a ranker and a userGoal all work and a bad plug-in cannot break Generate
  const r = await X(async () => {
    const v = window.__coasterDebug.v80.v10, G = v.GENX, out = {};
    G.grammar.testy = (R, k) => [['station', { len: 14, brake: 16, sx: -50, sz: 0, dir0: 0, ret: .8 }], ['lift', { h: 9, a: 30, chain: 1 }], ['drop', { h: 8, a: 45 }], ['turn', { dir: 'L', ang: 180, r: 12 }], ['airtime', { h: 2, len: 28 }]];
    out.els = v.genEls('testy', 5, 1).map(e => e[0]).join(',');
    let termCalls = 0, mutCalls = 0, rankCalls = 0; G.terms.push(() => { termCalls++; return 0 }); G.mutators.push(() => { mutCalls++; return null }); G.mutP = 1; G.rank.push(res => { rankCalls++; return res });
    G.html.push(() => '<p id="arenaProbe">probe</p>'); G.userGoal = { gMax: 2.5 };
    v.tune(v.design('Dipper'), { iters: 6, seed: 3, goal: { inv: 3, noArea: true } });// an unmet wish keeps the tuner working (a perfect design would stop at once)
    out.termCalls = termCalls; out.mutCalls = mutCalls;
    G.mutP = 0; G.mutators.length = 0; G.terms.length = 0;
    v.genSet({ style: 'family', seed: 11, size: 's' }); out.found = await v.genGo(); out.rankCalls = rankCalls; out.chk = v.genCheck(); out.res = v.gen().res;
    G.rank.length = 0; G.html.length = 0; G.userGoal = null; delete G.grammar.testy; return out;
  });
  ok(r.els === 'station,lift,drop,turn,airtime', 'a plug-in grammar style is used by genEls10');
  ok(r.termCalls > 0, 'plug-in score terms are called by the tuner (' + r.termCalls + ' calls)');
  ok(r.mutCalls > 0, 'plug-in mutators are tried when mutP > 0 (' + r.mutCalls + ' calls) and returning null falls back to the normal nudge');
  ok(r.rankCalls === 1, 'the rank plug-in runs once at the end of Generate');
  ok(r.found >= 1 && r.chk.every(c => c.crit === 0 && c.san), 'Generate with plug-ins still returns coasters that pass the full check (' + r.found + ')');
  ok(r.res.every(e => e.m.pace == null || (e.m.pace >= 0 && e.m.pace <= 100)) && r.res.some(e => e.m.pace != null), 'each Generate result carries a pacing score');
  // ---------- D. the Generate tab shows pacing and the plug-in html
  await X(() => { const v = window.__coasterDebug.v80.v10; v.GENX.html.push(() => '<p id="arenaProbe">probe</p>'); v.builder.tab('ideas') });
  await X(() => document.querySelector('#b8Lib [data-b8lib="gen10"]').click()); await page.waitForTimeout(300);
  ok(await X(() => !!document.querySelector('#b8Lib #arenaProbe')), 'plug-in html appears in the Generate tab');
  ok(await X(() => /pacing \d+\/100/.test(document.querySelector('#b8Lib').textContent)), 'the Generate tab prints "pacing N/100" on each result');
  // (the deployed 10.33 line asks its cloud for the shop status; this offline rig blocks every network call, so that one line is not a game error)
  const real = errors.filter(e => !/Failed to load resource: net::ERR_FAILED/.test(e));
  ok(real.length === 0, 'no page errors' + (real.length ? ': ' + real.slice(0, 3).join(' | ') : ''));
  await browser.close();
})();
