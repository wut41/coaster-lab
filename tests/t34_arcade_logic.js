// Coaster Lab 10.34 arcade games: the RULES of Track Doodle, Track Connect and Coaster 2048, checked in Node with thousands of
// random seeds (no browser needed), plus a smoke run of every game's step()/draw() on a fake canvas.
// The browser side (the games inside the Vault) is tests/t35_arcade_browser.js.
const fs = require('fs'), path = require('path');
const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'arcade', '34_arcade_games.js'), 'utf8');
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
// a fake canvas: every method exists and does nothing (so a typo in a draw call shows up as a thrown error)
const ctx = new Proxy({}, { get: (_, p) => p === 'measureText' ? () => ({ width: 10 }) : (...a) => ctx, set: () => true });
const defs = {}, G28 = { score: 0, lastHit: null, t: 0 }, pops = [];
const A = { add: n => { G28.score += n }, set: n => { G28.score = n }, end: m => { A.ended = m }, boom() { }, beep() { }, ended: null };
const noop = () => { };
const ARC = new Function('g28Def', 'g28Sky', 'g28Txt', 'g28RR', 'g28Emo', 'g28Pop', 'g31Glow', 'g31NoGlow', 'G28', 'window', src + '\n;return ARC34;')(
  (id, name, ic, tag, col, help, make) => { defs[id] = { id, name, ic, tag, col, help, make } }, noop, noop, noop, noop, (...a) => pops.push(a), noop, noop, G28, {});

// ---------------------------------------------------------------- registration
ok(['c2048', 'connect', 'doodle'].every(id => defs[id] && defs[id].make && defs[id].help.length > 30 && /^#[0-9a-f]{6}$/i.test(defs[id].col)), 'the three games register with an id, a name, a colour, a help text and a make()');

// ---------------------------------------------------------------- Coaster 2048
{
  const T = ARC.t2048; let id = 100; const nid = () => id++;
  const mk = rows => rows.map((r, y) => r.map((v, x) => v ? { id: id++, v, x, y } : null));
  const vals = g => g.map(r => r.map(t => t ? t.v : 0));
  const sum = g => g.flat().reduce((a, t) => a + (t ? t.v : 0), 0);
  let r = T.move(mk([[2, 2, 4, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]), 'L', nid);
  ok(JSON.stringify(vals(r.grid)[0]) === '[4,4,0,0]' && r.gained === 4 && r.moved, '2 2 4 slides left to 4 4 (a fresh merge never merges again in the same move)');
  r = T.move(mk([[2, 2, 2, 2], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]), 'L', nid); ok(JSON.stringify(vals(r.grid)[0]) === '[4,4,0,0]' && r.gained === 8, '2 2 2 2 becomes 4 4');
  r = T.move(mk([[2, 2, 2, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]), 'R', nid); ok(JSON.stringify(vals(r.grid)[0]) === '[0,0,2,4]', '2 2 2 swiped right gives the merge to the edge side: 0 0 2 4');
  r = T.move(mk([[0, 0, 0, 0], [4, 0, 0, 0], [4, 0, 0, 0], [0, 0, 0, 0]]), 'U', nid); ok(r.grid[0][0] && r.grid[0][0].v === 8 && !r.grid[1][0] && !r.grid[2][0], 'swiping up merges a column');
  r = T.move(mk([[2, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]), 'L', nid); ok(!r.moved, 'a swipe that changes nothing does not count as a move');
  ok(!T.canMove(mk([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]])) && T.canMove(mk([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 4]])), 'game over is detected only when the board is full and nothing can merge');
  // fuzz: the total value never changes in a move, no two tiles share a cell, every tile knows its own cell
  let bad = 0, moves = 0, over = 0;
  for (let seed = 1; seed <= 300; seed++) {
    const rnd = mulberry(seed), g0 = { grid: T.makeGrid() }; let grid = g0.grid; T.spawn(grid, rnd, nid); T.spawn(grid, rnd, nid);
    for (let n = 0; n < 400; n++) {
      const dir = 'LRUD'[Math.floor(rnd() * 4)], before = sum(grid), res = T.move(grid, dir, nid); if (!res.moved) { if (!T.canMove(grid)) { over++; break } continue }
      moves++; grid = res.grid; if (sum(grid) !== before) bad++;
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const t = grid[y][x]; if (t && (t.x !== x || t.y !== y)) bad++ }
      T.spawn(grid, rnd, nid); if (!T.canMove(grid)) { over++; break }
    }
  }
  ok(bad === 0 && moves > 3000 && over > 100, `300 random games (${moves} moves): value is conserved, cells stay consistent, and ${over} of them end by running out of moves`);
  ok(ARC.rideOf(2)[1] === 'Carousel' && ARC.rideOf(2048)[1] === 'Coaster King' && ARC.rideOf(4096)[1] === 'Coaster King', 'ride names run from the Carousel (2) to the Coaster King (2048)');
}

// ---------------------------------------------------------------- Track Connect
{
  const K = ARC.connect; let bad = [], count = 0, longest = 0;
  for (let lvl = 1; lvl <= 12; lvl++) for (let seed = 1; seed <= 150; seed++) {
    const L = K.gen(lvl, mulberry(lvl * 1000 + seed)); count++; const scr = L.cells.map(r => r.map(c => c.m));
    const twoOpen = L.cells.every(r => r.every(c => K.open(c.m).length === 2 && K.open(c.sol).length === 2));
    if (!twoOpen) bad.push('masks ' + lvl + '/' + seed);
    if (K.trace(L.cells, L.W, L.H, L.r0, L.r1).ok) bad.push('already solved ' + lvl + '/' + seed);
    for (const row of L.cells) for (const c of row) c.m = c.sol;
    const t = K.trace(L.cells, L.W, L.H, L.r0, L.r1); if (!t.ok) bad.push('unsolvable ' + lvl + '/' + seed);
    if (t.ok && t.cells.length !== L.pathLen) bad.push('path length ' + lvl + '/' + seed + ' ' + t.cells.length + ' vs ' + L.pathLen);
    longest = Math.max(longest, L.pathLen);
    const geo = { ox: 30, oy: 120, s: 60 }, tp = K.trainPath(geo, t, L.W, L.r0, L.r1);
    if (!(tp.len > 0) || tp.pts[0][0] >= geo.ox || tp.cum.some((v, i) => i && v < tp.cum[i - 1])) bad.push('train path ' + lvl + '/' + seed);
    if (t.ok && Math.abs(tp.pts[tp.pts.length - 1][0] - (geo.ox + L.W * geo.s + 24)) > 1e-6) bad.push('train end ' + lvl + '/' + seed);
    L.cells.forEach((row, y) => row.forEach((c, x) => { c.m = scr[y][x] }));
  }
  ok(bad.length === 0, `${count} generated levels (levels 1-12): every one is solvable, starts unsolved, has only 2-sided pieces and a valid train path` + (bad.length ? ' | ' + bad.slice(0, 4).join(', ') : ''));
  ok(K.rot(K.rot(K.rot(K.rot(3)))) === 3 && K.rot(1) === 2 && K.rot(8) === 1, 'turning a piece four times brings it back (north -> east, west -> north)');
  const fakeCells = (W, H, rows) => rows;
  const brk = K.trace([[{ m: 10 }, { m: 5 }, { m: 10 }, { m: 10 }]], 4, 1, 0, 0);
  ok(!brk.ok && brk.fail.kind === 'entry' && brk.fail.x === 1 && brk.cells.length === 1, 'a broken piece stops the train in front of it and says where');
  const off = K.trace([[{ m: 10 }, { m: 10 }, { m: 10 }, { m: 10 }], [{ m: 0 }, { m: 0 }, { m: 0 }, { m: 0 }]], 4, 2, 0, 1);
  ok(!off.ok && off.fail.kind === 'edge', 'running off the board edge into the wrong row is a failure, not a win');
  ok(K.trace([[{ m: 10 }, { m: 10 }, { m: 10 }, { m: 10 }]], 4, 1, 0, 0).ok, 'a straight east-west row from station to finish wins');
  ok((() => { const rr = K.trace([[{ m: 10 }, { m: 12 }], [{ m: 0 }, { m: 3 }]], 2, 2, 0, 1); return rr.cells.length >= 1 && rr.cells.length <= 6 })(), 'a bad loop of pieces cannot run forever');
}

// ---------------------------------------------------------------- Track Doodle
{
  const D = ARC.doodle; let fails = [];
  const run = (w, secs, hook) => { for (let t = 0; t < secs * 60 && !w.dead; t++) { D.step(w, 1 / 60); if (hook) hook(w) } return w };
  let tested = 0, bridgedOk = 0, unbridgedFell = 0, wide = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const g = D.makeWorld(mulberry(seed)).gaps[0]; if (!g) continue;
    // without help the cart rolls on the flat start and falls into a gap
    const w0 = D.makeWorld(mulberry(seed)); let maxX0 = 0; run(w0, 40, w => { maxX0 = Math.max(maxX0, w.cart.x) });
    if (maxX0 < D.START_X + 100) fails.push('cart did not roll ' + seed);
    if (g.x2 - g.x1 >= 110) {
      wide++; tested++; if (w0.dead && maxX0 < g.x2 + 14) unbridgedFell++; else fails.push('wide gap crossed without a bridge ' + seed);
      const w1 = D.makeWorld(mulberry(seed)); w1.ink.push(D.seg(g.x1 - 40, D.snapY(w1, g.x1 - 40, g.y1 - 7), g.x2 + 40, g.y2, true)); let maxX1 = 0; run(w1, 14, w => { maxX1 = Math.max(maxX1, w.cart.x) });
      if (maxX1 > g.x2 + 60) bridgedOk++; else fails.push('bridge did not carry the cart ' + seed + ' (x ' + Math.round(maxX1) + ' gap ' + Math.round(g.x1) + '-' + Math.round(g.x2) + ')');
    }
  }
  ok(wide >= 25 && unbridgedFell === wide, `${wide} worlds with a wide first gap: the cart falls in without a bridge (${unbridgedFell}/${wide})`);
  ok(bridgedOk === wide, `...and a drawn bridge carries it across (${bridgedOk}/${wide})` + (fails.length ? ' | ' + fails.slice(0, 3).join('; ') : ''));
  { const w = D.makeWorld(mulberry(2)), g = w.ground[3]; ok(Math.abs(D.snapY(w, g.x1 + 10, g.y1 - 9) - (g.y1 + (g.y2 - g.y1) * 10 / (g.x2 - g.x1))) < 1e-6 && D.snapY(w, g.x1 + 10, g.y1 - 60) === g.y1 - 60, 'a stroke starting a little above the ground snaps onto it, but one far above stays where you put it') }
  const w = D.makeWorld(mulberry(5)); const got = D.drawSeg(w, 0, 0, 100, 0); ok(Math.abs(got - 100) < 1e-6 && Math.abs(w.ink0 - (D.INK_MAX - 50)) < 1e-6, 'a 100 px line costs 50 ink');
  const got2 = D.drawSeg(w, 0, 10, 400, 10); const left = (D.INK_MAX - 50) / .5; ok(Math.abs(got2 - left) < 1e-3 && w.ink0 < 1e-3 && w.ink.length === 2, 'with too little ink only the part you can afford is drawn (' + got2.toFixed(0) + ' of 400 px)');
  const w2 = D.makeWorld(mulberry(9)); w2.ink0 = 0; D.step(w2, 1); ok(Math.abs(w2.ink0 - 16) < 1e-6, 'ink refills by itself (16 per second)');
  const w3 = D.makeWorld(mulberry(3)); run(w3, 8); const n0 = w3.ground.length + w3.stars.length; ok(w3.ground.length < 80 && w3.ink.length < 400, 'old ground is thrown away behind the cart, so memory stays flat (' + w3.ground.length + ' ground pieces)');
  const w4 = D.makeWorld(mulberry(11)); w4.stars.push({ x: w4.cart.x + 2, y: w4.cart.y - 2, got: false }); ok(D.step(w4, 1 / 60) === 1 && w4.got === 1, 'touching a star collects it once');
}

// ---------------------------------------------------------------- smoke: every game ticks, takes input and draws without throwing
{
  let err = '';
  for (const id of ['c2048', 'connect', 'doodle']) {
    try {
      G28.score = 0; A.ended = null; const g = defs[id].make(A);
      g.start && g.start();
      for (let i = 0; i < 240; i++) {
        if (i % 20 === 0) { g.down && g.down(100 + i, 300); g.move && g.move(120 + i, 280, true); g.up && g.up(150, 280); g.swipe && g.swipe('LRUD'[i % 4]); g.key && g.key('ARDLU'[i % 5]) }
        g.step(1 / 60, {}); g.draw(ctx, 1 / 60); if (A.ended) break;
      }
    } catch (e) { err += id + ': ' + e.message + ' ' }
  }
  ok(!err, 'all three games run 240 frames with taps, swipes, keys and drawing, with no exceptions' + (err ? ': ' + err : ''));
}
