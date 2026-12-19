// ---- 10.34 THREE NEW ARCADE GAMES for the Vault: 🎢 Track Doodle, 🔧 Track Connect, 🔢 Coaster 2048
// They are plain canvas games on the Vault's mini game engine (400 x 600 play field; the host owns the clock, score, combo,
// input, pause and replay), registered with g28Def exactly like the other arcade games. Nothing here touches the network.
// The rules of each game are written as small pure functions (ARC34.t2048, ARC34.connect, ARC34.doodle) so tests/t34_arcade_logic.js
// can check them with thousands of random seeds without a browser.
const ARC34 = { live: {} };

// =====================================================================================================================
// 🔢 COASTER 2048: slide the rides; two of the same kind merge into the next bigger ride
// =====================================================================================================================
ARC34.t2048 = (() => {
  const N = 4;
  const makeGrid = () => Array.from({ length: N }, () => new Array(N).fill(null));
  // k = how far from the edge the swipe is heading to (0 = nearest the edge); a = which row or column
  const pos = (a, k, dir) => dir === 'L' ? [k, a] : dir === 'R' ? [N - 1 - k, a] : dir === 'U' ? [a, k] : [a, N - 1 - k];
  function move(grid, dir, nextId) {
    const out = makeGrid(), moves = [], merged = []; let moved = false, gained = 0;
    for (let a = 0; a < N; a++) {
      const src = [];
      for (let k = 0; k < N; k++) { const [x, y] = pos(a, k, dir), t = grid[y][x]; if (t) src.push(t) }
      let j = 0;
      for (let i = 0; i < src.length; j++) {
        const [tx, ty] = pos(a, j, dir);
        if (i + 1 < src.length && src[i].v === src[i + 1].v) {
          const m = { id: nextId(), v: src[i].v * 2, x: tx, y: ty }; out[ty][tx] = m; merged.push(m); gained += m.v; moved = true;
          moves.push({ tile: src[i], tx, ty, into: m }, { tile: src[i + 1], tx, ty, into: m }); i += 2;
        } else {
          const t = src[i]; if (t.x !== tx || t.y !== ty) moved = true;
          moves.push({ tile: t, tx, ty, into: null }); out[ty][tx] = t; i++;
        }
      }
    }
    if (moved) for (const m of moves) if (!m.into) { m.tile.x = m.tx; m.tile.y = m.ty }// only a real move changes the tiles themselves
    return { grid: moved ? out : grid, moved, gained, moves, merged };
  }
  const empties = grid => { const e = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!grid[y][x]) e.push([x, y]); return e };
  function canMove(grid) {
    if (empties(grid).length) return true;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = grid[y][x].v; if ((x + 1 < N && grid[y][x + 1].v === v) || (y + 1 < N && grid[y + 1][x].v === v)) return true }
    return false;
  }
  function spawn(grid, rnd, nextId) {
    const e = empties(grid); if (!e.length) return null;
    const [x, y] = e[Math.min(e.length - 1, Math.floor(rnd() * e.length))], t = { id: nextId(), v: rnd() < .9 ? 2 : 4, x, y }; grid[y][x] = t; return t;
  }
  return { N, makeGrid, move, canMove, spawn, empties };
})();
// 2 = the first ride, 4 = the second ... 2048 = Coaster King
ARC34.rides = [null, ['🎠', 'Carousel'], ['🚂', 'Mine Train'], ['🪵', 'Woodie'], ['➰', 'Looper'], ['🚀', 'Launcher'], ['🌀', 'Twister'], ['⛰️', 'Hyper'], ['🦅', 'Giga'], ['👑', 'Strata'], ['🌟', 'Legend'], ['🏆', 'Coaster King']];
ARC34.rideOf = v => ARC34.rides[Math.max(1, Math.min(11, Math.round(Math.log2(v))))];

g28Def('c2048', 'Coaster 2048', '🔢', 'Merge puzzle', '#ff9d3c', 'Swipe (or use the arrow keys) to slide every ride. Two rides of the same kind merge into a bigger one. Climb from the Carousel all the way to the Coaster King. The game ends when nothing can move.', A => {
  const T = ARC34.t2048, CELL = 84, GAP = 8, OX = 12, OY = 150, S = { grid: T.makeGrid(), tiles: [], dying: [], id: 1, top: 2, king: false, hint: 0 };
  const nextId = () => S.id++, cx = x => OX + GAP + x * (CELL + GAP), cy = y => OY + GAP + y * (CELL + GAP);
  const add = t => { t.px = t.x; t.py = t.y; t.sc = .3; S.tiles.push(t); return t };
  add(T.spawn(S.grid, Math.random, nextId)); add(T.spawn(S.grid, Math.random, nextId));
  ARC34.live.c2048 = S;
  const hue = v => (24 + Math.round(Math.log2(v)) * 33) % 360;
  return {
    arrowSwipe: true,
    swipe(k) {
      const r = T.move(S.grid, k, nextId); if (!r.moved) { A.beep(170, .05, 'square', .02); return }
      S.grid = r.grid;
      for (const m of r.moves) if (m.into) { S.tiles = S.tiles.filter(t => t !== m.tile); m.tile.tx = m.tx; m.tile.ty = m.ty; S.dying.push(m.tile) }
      let big = null; for (const m of r.merged) { add(m); if (!big || m.v > big.v) big = m; S.top = Math.max(S.top, m.v) }
      if (big) {
        A.boom(cx(big.x) + CELL / 2, cy(big.y) + CELL / 2, 'hsl(' + hue(big.v) + ',90%,60%)', 10, 130); A.add(r.gained); A.beep(440 + Math.round(Math.log2(big.v)) * 70, .09, 'triangle', .04);
        if (big.v >= 2048 && !S.king) { S.king = true; g28Pop('🏆 Coaster King!', 200, 120, '#ffd23f', 30); A.add(500) }
        else if (big.v >= 64 && big.v === S.top) g28Pop(ARC34.rideOf(big.v)[1] + '!', 200, 120, '#fff', 24);
      } else A.beep(300, .03, 'triangle', .02);
      add(T.spawn(S.grid, Math.random, nextId));
      if (!T.canMove(S.grid)) A.end('No moves left! Best ride: ' + ARC34.rideOf(S.top)[1]);
    },
    step(dt) {
      const k = Math.min(1, dt * 18);
      for (const t of S.tiles) { t.px += (t.x - t.px) * k; t.py += (t.y - t.py) * k; t.sc += (1 - t.sc) * Math.min(1, dt * 12) }
      for (const t of S.dying) { t.px += (t.tx - t.px) * k; t.py += (t.ty - t.py) * k }
      S.dying = S.dying.filter(t => Math.abs(t.tx - t.px) + Math.abs(t.ty - t.py) > .06);
    },
    draw(c) {
      g28Sky(c, '#1a1030', '#07040f');
      const best = ARC34.rideOf(S.top);
      g28Txt(c, 'COASTER 2048', 200, 40, 26, '#ffb066', 'center', 900);
      g28Txt(c, 'Best ride: ' + best[0] + ' ' + best[1], 200, 82, 17, '#fff', 'center', 700);
      const goal = Math.min(1, Math.log2(S.top) / 11); g28RR(c, 60, 106, 280, 10, 5); c.fillStyle = 'rgba(255,255,255,.12)'; c.fill();
      g28RR(c, 60, 106, Math.max(10, 280 * goal), 10, 5); c.fillStyle = '#ff9d3c'; c.fill(); g28Txt(c, '🏆', 354, 111, 16, '#fff', 'center', 700);
      g28RR(c, OX, OY, 4 * CELL + 5 * GAP, 4 * CELL + 5 * GAP, 14); c.fillStyle = '#2a2040'; c.fill();
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g28RR(c, cx(x), cy(y), CELL, CELL, 10); c.fillStyle = '#3a2d57'; c.fill() }
      const drawTile = t => {
        const s = t.sc || 1, x = cx(t.px) + CELL / 2, y = cy(t.py) + CELL / 2, h = CELL * s;
        g28RR(c, x - h / 2, y - h / 2, h, h, 10); const g = c.createLinearGradient(0, y - h / 2, 0, y + h / 2); g.addColorStop(0, 'hsl(' + hue(t.v) + ',85%,62%)'); g.addColorStop(1, 'hsl(' + hue(t.v) + ',80%,42%)'); c.fillStyle = g; c.fill();
        c.globalAlpha = 1; g28Emo(c, ARC34.rideOf(t.v)[0], x, y - 8 * s, 34 * s); g28Txt(c, String(t.v), x, y + 27 * s, (t.v > 999 ? 15 : 18) * s, '#fff', 'center', 900);
      };
      for (const t of S.dying) drawTile(t); for (const t of S.tiles) drawTile(t);
      g28Txt(c, 'Swipe to slide · same rides merge', 200, 560, 15, 'rgba(255,255,255,.55)', 'center', 700);
    }
  };
});

// =====================================================================================================================
// 🔧 TRACK CONNECT: turn the track pieces so the train can run from the station 🚉 to the finish 🏁
// =====================================================================================================================
ARC34.connect = (() => {
  // sides: 0 = north, 1 = east, 2 = south, 3 = west. A piece is a 4-bit mask of its open sides.
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0], bit = s => 1 << s, rot = m => ((m << 1) | (m >> 3)) & 15;
  const STRAIGHT = [5, 10], CURVE = [3, 6, 12, 9], open = m => [0, 1, 2, 3].filter(s => m & bit(s));
  const size = lvl => lvl <= 2 ? [4, 5] : lvl <= 4 ? [5, 6] : [6, 7];
  function findPath(W, H, r0, r1, rnd, bias) {
    const seen = new Set(), path = [], key = (x, y) => y * W + x; let budget = 5000;
    const dfs = (x, y) => {
      if (budget-- <= 0) return false;
      seen.add(key(x, y)); path.push([x, y]); if (x === W - 1 && y === r1) return true;
      const nb = [];
      for (let d = 0; d < 4; d++) { const nx = x + DX[d], ny = y + DY[d]; if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen.has(key(nx, ny))) continue; nb.push([rnd() + bias * (Math.abs(W - 1 - nx) + Math.abs(r1 - ny)) * .35, nx, ny]) }
      nb.sort((a, b) => a[0] - b[0]);
      for (const n of nb) if (dfs(n[1], n[2])) return true;
      seen.delete(key(x, y)); path.pop(); return false;
    };
    return dfs(0, r0) ? path : null;
  }
  function trace(cells, W, H, r0, r1) {
    let x = 0, y = r0, entry = 3; const out = [];
    for (let n = 0; n < W * H + 2; n++) {
      const m = cells[y][x].m;
      if (!(m & bit(entry))) return { ok: false, cells: out, fail: { x, y, side: entry, kind: 'entry' } };
      const rest = m & ~bit(entry), exit = rest ? open(rest)[0] : -1;
      if (exit < 0) return { ok: false, cells: out, fail: { x, y, side: entry, kind: 'entry' } };
      out.push({ x, y, entry, exit });
      if (exit === 1 && x === W - 1 && y === r1) return { ok: true, cells: out, fail: null };
      const nx = x + DX[exit], ny = y + DY[exit];
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) return { ok: false, cells: out, fail: { x, y, side: exit, kind: 'edge' } };
      x = nx; y = ny; entry = (exit + 2) % 4;
    }
    return { ok: false, cells: out, fail: { x, y, side: entry, kind: 'loop' } };
  }
  // a whole level: {W,H,r0,r1,cells[y][x]={m,sol,path}, pathLen}. cells are scrambled; each cell's `sol` is its solved shape.
  function gen(lvl, rnd) {
    const [W, H] = size(lvl), r0 = Math.floor(rnd() * H), r1 = Math.floor(rnd() * H), bias = lvl <= 2 ? 1 : lvl <= 5 ? .4 : 0, want = Math.min(Math.floor(W * H * .6), W + 1 + lvl * 2);
    let best = null; for (let tr = 0; tr < 8; tr++) { const p = findPath(W, H, r0, r1, rnd, bias); if (p && (!best || p.length > best.length)) best = p; if (best && best.length >= want) break }
    if (!best) { best = []; for (let x = 0; x < W; x++) best.push([x, r0]); const dy = Math.sign(r1 - r0); for (let y = r0 + dy; dy && y !== r1 + dy; y += dy) best.push([W - 1, y]) }
    const cells = Array.from({ length: H }, () => Array.from({ length: W }, () => { const r = rnd(); return { m: r < .55 ? STRAIGHT[rnd() < .5 ? 0 : 1] : CURVE[Math.floor(rnd() * 4)], path: false } }));
    best.forEach(([x, y], i) => {
      const inSide = i === 0 ? 3 : (DX.findIndex((_, d) => best[i - 1][0] + DX[d] === x && best[i - 1][1] + DY[d] === y) + 2) % 4;
      const outSide = i === best.length - 1 ? 1 : DX.findIndex((_, d) => x + DX[d] === best[i + 1][0] && y + DY[d] === best[i + 1][1]);
      cells[y][x].m = bit(inSide) | bit(outSide); cells[y][x].path = true;
    });
    for (const row of cells) for (const c of row) c.sol = c.m;
    const scramble = () => { for (const row of cells) for (const c of row) { c.m = c.sol; if (c.path) for (let k = Math.floor(rnd() * 4); k > 0; k--) c.m = rot(c.m) } };
    scramble(); for (let t = 0; t < 30 && trace(cells, W, H, r0, r1).ok; t++) scramble();
    if (trace(cells, W, H, r0, r1).ok) { const c = cells[r0][0]; c.m = rot(c.m); if (trace(cells, W, H, r0, r1).ok) c.m = rot(c.m) }
    return { W, H, r0, r1, cells, pathLen: best.length };
  }
  // pixel helpers (geo = {ox, oy, s}); points of the train's way along a traced route
  const mid = (geo, x, y, side) => { const L = geo.ox + x * geo.s, T = geo.oy + y * geo.s, s = geo.s; return [[L + s / 2, T], [L + s, T + s / 2], [L + s / 2, T + s], [L, T + s / 2]][side] };
  const corner = (geo, x, y, a, b) => { const ns = (a === 0 || a === 2) ? a : b, ew = (a === 1 || a === 3) ? a : b, p = mid(geo, x, y, ns), q = mid(geo, x, y, ew); return [q[0], p[1]] };
  function cellPts(geo, x, y, entry, exit) {
    const p0 = mid(geo, x, y, entry), p1 = mid(geo, x, y, exit); if ((entry + 2) % 4 === exit) return [p0, p1];
    const c = corner(geo, x, y, entry, exit), pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8, u = 1 - t; pts.push([u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]]) } return pts;
  }
  function trainPath(geo, tr, W, r0, r1) {
    const pts = [[geo.ox - 22, geo.oy + (r0 + .5) * geo.s]];
    for (const c of tr.cells) for (const p of cellPts(geo, c.x, c.y, c.entry, c.exit)) pts.push(p);
    if (tr.ok) pts.push([geo.ox + W * geo.s + 24, geo.oy + (r1 + .5) * geo.s]);
    else if (tr.fail && tr.fail.kind === 'entry') pts.push(mid(geo, tr.fail.x, tr.fail.y, tr.fail.side));
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { pts, cum, len: cum[cum.length - 1] };
  }
  return { DX, DY, bit, rot, open, size, trace, gen, mid, corner, cellPts, trainPath, findPath };
})();

g28Def('connect', 'Track Connect', '🔧', 'Pipe puzzle', '#3fd0ff', 'Tap a piece to turn it. Connect the track from the station 🚉 to the finish 🏁 before the timer runs out. The green track shows how far the train would get. 3 lives.', A => {
  const K = ARC34.connect, S = { lvl: 1, lives: 3, phase: 'solve', t: 0, tmax: 1, pt: 0, cur: { x: 0, y: 0, on: false }, flash: 0, msg: '' };
  ARC34.live.connect = S;
  function level() {
    const L = K.gen(S.lvl, Math.random), s = Math.floor(Math.min(340 / L.W, 430 / L.H));
    Object.assign(S, L, { s, ox: Math.round((400 - L.W * s) / 2), oy: Math.round(120 + (440 - L.H * s) / 2), phase: 'solve', pt: 0, train: null });
    S.tmax = S.t = Math.max(14, Math.min(50, Math.round(9 + L.pathLen * 2 - S.lvl * .6))); S.cur.x = Math.min(S.cur.x, L.W - 1); S.cur.y = Math.min(S.cur.y, L.H - 1);
    for (const row of S.cells) for (const c of row) c.spin = 0; S.tr = K.trace(S.cells, S.W, S.H, S.r0, S.r1);
  }
  const geo = () => ({ ox: S.ox, oy: S.oy, s: S.s });
  function dispatch() {
    if (S.phase !== 'solve') return; S.phase = 'run'; S.tr = K.trace(S.cells, S.W, S.H, S.r0, S.r1); S.train = Object.assign(K.trainPath(geo(), S.tr, S.W, S.r0, S.r1), { d: 0, speed: 250 });
    A.beep(330, .1, 'sawtooth', .03);
  }
  function turn(x, y) {
    if (S.phase !== 'solve' || x < 0 || y < 0 || x >= S.W || y >= S.H) return; const c = S.cells[y][x]; if (!c.m) return;
    c.m = K.rot(c.m); c.spin = Math.PI / 2; A.beep(520, .03, 'square', .02); S.tr = K.trace(S.cells, S.W, S.H, S.r0, S.r1); if (S.tr.ok) dispatch();
  }
  level();
  return {
    down(x, y) { turn(Math.floor((x - S.ox) / S.s), Math.floor((y - S.oy) / S.s)) },
    key(k) { const c = S.cur; c.on = true; if (k === 'L') c.x = Math.max(0, c.x - 1); else if (k === 'R') c.x = Math.min(S.W - 1, c.x + 1); else if (k === 'U') c.y = Math.max(0, c.y - 1); else if (k === 'D') c.y = Math.min(S.H - 1, c.y + 1); else if (k === 'A') turn(c.x, c.y) },
    step(dt) {
      for (const row of S.cells) for (const c of row) if (c.spin > 0) c.spin = Math.max(0, c.spin - dt * 10);
      S.flash += dt;
      if (S.phase === 'solve') { S.t -= dt; if (S.t <= 0) { S.t = 0; dispatch() } }
      else if (S.phase === 'run') {
        const T = S.train; T.d = Math.min(T.len, T.d + T.speed * dt);
        if (T.d >= T.len) {
          S.pt = 0; const p = T.pts[T.pts.length - 1];
          if (S.tr.ok) { S.phase = 'clear'; A.boom(p[0], p[1], '#7dffb0', 16, 200); A.add(30 + S.lvl * 10 + Math.floor(S.t) * 3); A.beep(880, .12, 'triangle', .05); setTimeout(() => A.beep(1175, .2, 'triangle', .05), 110); S.msg = 'Level ' + S.lvl + ' clear!' }
          else { S.phase = 'crash'; S.lives--; A.boom(p[0], p[1], '#ff5a6a', 20, 220); A.beep(140, .4, 'sawtooth', .06, -60); S.msg = S.lives > 0 ? 'Derailed! ' + S.lives + (S.lives === 1 ? ' life' : ' lives') + ' left' : 'Derailed!' }
        }
      } else { S.pt += dt; if (S.pt > 1.15) { if (S.phase === 'clear') { S.lvl++; level() } else if (S.lives <= 0) A.end('Derailed! Reached level ' + S.lvl); else level() } }
    },
    draw(c) {
      g28Sky(c, '#06202e', '#04101a');
      g28Txt(c, 'Level ' + S.lvl, 16, 30, 22, '#fff', 'left', 900); g28Txt(c, '❤'.repeat(Math.max(0, S.lives)) + '·'.repeat(Math.max(0, 3 - S.lives)), 384, 30, 22, '#ff5a6a', 'right', 900);
      g28RR(c, 16, 52, 368, 12, 6); c.fillStyle = 'rgba(255,255,255,.12)'; c.fill(); const f = S.phase === 'solve' ? S.t / S.tmax : 0; if (f > 0) { g28RR(c, 16, 52, Math.max(12, 368 * f), 12, 6); c.fillStyle = f < .25 ? '#ff5a6a' : '#3fd0ff'; c.fill() }
      g28Txt(c, S.phase === 'solve' ? '🚉 → 🏁 turn the pieces!' : S.phase === 'run' ? '🚂 here it comes…' : '', 200, 86, 17, 'rgba(255,255,255,.75)', 'center', 700);
      const lit = new Set(S.tr ? S.tr.cells.map(q => q.y * S.W + q.x) : []), s = S.s;
      g28RR(c, S.ox - 6, S.oy - 6, S.W * s + 12, S.H * s + 12, 12); c.fillStyle = '#0a2a3a'; c.fill();
      for (let y = 0; y < S.H; y++) for (let x = 0; x < S.W; x++) {
        const cell = S.cells[y][x], L = S.ox + x * s, T = S.oy + y * s; g28RR(c, L + 2, T + 2, s - 4, s - 4, 8); c.fillStyle = (x + y) % 2 ? '#123a4e' : '#0f3346'; c.fill();
        if (!cell.m) continue; c.save(); c.translate(L + s / 2, T + s / 2); c.rotate(-cell.spin); c.translate(-(L + s / 2), -(T + s / 2));
        const trace = (w, col) => { c.beginPath(); const sd = K.open(cell.m), g = geo(); if (sd.length === 2 && (sd[1] - sd[0]) !== 2) { const p0 = K.mid(g, x, y, sd[0]), p1 = K.mid(g, x, y, sd[1]), cr = K.corner(g, x, y, sd[0], sd[1]); c.moveTo(p0[0], p0[1]); c.quadraticCurveTo(cr[0], cr[1], p1[0], p1[1]) } else for (const q of sd) { const p = K.mid(g, x, y, q); c.moveTo(L + s / 2, T + s / 2); c.lineTo(p[0], p[1]) } c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'butt'; c.stroke() };
        const on = lit.has(y * S.W + x); trace(s * .3, '#4a3a2a'); trace(s * .18, on ? '#7dffb0' : '#c7d2e0'); trace(s * .08, on ? '#0b3a22' : '#26384a'); c.restore();
      }
      const a = K.mid(geo(), 0, S.r0, 3), z = K.mid(geo(), S.W - 1, S.r1, 1); g28Emo(c, '🚉', a[0] - 12, a[1], 22); g28Emo(c, '🏁', z[0] + 12, z[1], 22);
      if (S.phase === 'solve' && S.tr && !S.tr.ok && S.tr.fail) { const p = K.mid(geo(), S.tr.fail.x, S.tr.fail.y, S.tr.fail.side), r = 5 + Math.sin(S.flash * 8) * 2; c.fillStyle = '#ff5a6a'; c.beginPath(); c.arc(p[0], p[1], r, 0, 6.3); c.fill() }
      if (S.cur.on && S.phase === 'solve') { c.strokeStyle = '#ffd23f'; c.lineWidth = 3; g28RR(c, S.ox + S.cur.x * s + 2, S.oy + S.cur.y * s + 2, s - 4, s - 4, 8); c.stroke() }
      if (S.train && (S.phase === 'run' || S.phase === 'clear' || S.phase === 'crash')) {
        const T = S.train; let i = 1; while (i < T.cum.length - 1 && T.cum[i] < T.d) i++;
        const a0 = T.pts[i - 1], a1 = T.pts[i], seg = (T.cum[i] - T.cum[i - 1]) || 1, u = Math.max(0, Math.min(1, (T.d - T.cum[i - 1]) / seg)), px = a0[0] + (a1[0] - a0[0]) * u, py = a0[1] + (a1[1] - a0[1]) * u, ang = Math.atan2(a1[1] - a0[1], a1[0] - a0[0]);
        c.save(); c.translate(px, py); c.rotate(ang); for (let k = 0; k < 3; k++) { g28RR(c, -s * .22 - k * s * .3, -s * .13, s * .26, s * .26, 4); c.fillStyle = k ? '#ffd23f' : '#ff5a6a'; c.fill() } c.restore();
      }
      if (S.phase === 'clear' || S.phase === 'crash') g28Txt(c, S.msg, 200, 566, 22, S.phase === 'clear' ? '#7dffb0' : '#ff8a96', 'center', 900); else g28Txt(c, 'Tap to turn · keys: arrows + Space', 200, 566, 14, 'rgba(255,255,255,.45)', 'center', 700);
    }
  };
});

// =====================================================================================================================
// 🎢 TRACK DOODLE: draw track with your finger so the cart can roll over the gaps. Collect the stars.
// =====================================================================================================================
ARC34.doodle = (() => {
  const R = 11, GRAV = 760, START_X = 60, INK_MAX = 120, INK_COST = .5, INK_REGEN = 16;
  const seg = (x1, y1, x2, y2, ink) => ({ x1, y1, x2, y2, minx: Math.min(x1, x2), maxx: Math.max(x1, x2), ink: !!ink });
  function genTo(w, X) {
    const rnd = w.rnd;
    while (w.gx < X) {
      const m = Math.max(0, (w.gx - START_X) / 10), gapChance = Math.min(.6, .4 + m / 900);
      if (w.gx > 520 && w.lastGap > 2 && rnd() < gapChance) {
        const gw = Math.round(110 + Math.min(45, m * .15) + rnd() * 25),// 110-180 px: too wide to jump, and a full tank of ink (240 px of line) bridges it with room to spare
           ny = Math.max(330, Math.min(500, w.gy + (rnd() - .5) * 70));
        w.gaps.push({ x1: w.gx, x2: w.gx + gw, y1: w.gy, y2: ny }); w.stars.push({ x: w.gx + gw / 2, y: Math.min(w.gy, ny) - 62 - rnd() * 24, got: false });
        w.gx += gw; w.gy = ny; w.lastGap = 0;
        w.ground.push(seg(w.gx, ny, w.gx, ny + 400));// the far cliff face: a cart that falls short hits the wall, it never slides through the ground
      } else {
        const amp = 8 + Math.min(14, m / 45), n = 3 + Math.floor(rnd() * 4); w.lastGap++;
        for (let i = 0; i < n; i++) { const ny = w.gx < 560 ? w.gy : Math.max(330, Math.min(500, w.gy + (rnd() - .5) * amp * 2)); w.ground.push(seg(w.gx, w.gy, w.gx + 36, ny)); w.gx += 36; w.gy = ny }
        if (rnd() < .6) w.stars.push({ x: w.gx - 54, y: w.gy - 46 - rnd() * 50, got: false });
      }
    }
  }
  function makeWorld(rnd) {
    const w = { rnd, ground: [], ink: [], stars: [], gaps: [], gx: -200, gy: 430, lastGap: 3, cart: { x: START_X, y: 400, vx: 100, vy: 0, a: 0, ground: false }, ink0: INK_MAX, got: 0, stuck: 0, dead: false };
    genTo(w, 1100); return w;
  }
  const driveV = w => 140 + Math.min(130, Math.max(0, (w.cart.x - START_X) / 10) * .4);
  function collide(c, s) {
    if (s.maxx < c.x - R - 1 || s.minx > c.x + R + 1) return;
    const ex = s.x2 - s.x1, ey = s.y2 - s.y1, l2 = ex * ex + ey * ey || 1, t = Math.max(0, Math.min(1, ((c.x - s.x1) * ex + (c.y - s.y1) * ey) / l2)), qx = s.x1 + ex * t, qy = s.y1 + ey * t, dx = c.x - qx, dy = c.y - qy, d2 = dx * dx + dy * dy;
    if (d2 >= R * R) return; const d = Math.sqrt(d2); let nx, ny;
    if (d > 1e-6) { nx = dx / d; ny = dy / d } else { const l = Math.sqrt(l2); nx = ey / l; ny = -ex / l; if (ny > 0) { nx = -nx; ny = -ny } }
    c.x += nx * (R - d); c.y += ny * (R - d);
    if ((t === 0 || t === 1) && ny > -.6 && ny < .2 && c.vx > -40) c.vy = Math.min(c.vy, -170);// bumped the end of a line or a cliff corner from the side: hop on (a ledge of a few pixels never stops the cart)
    const vn = c.vx * nx + c.vy * ny; if (vn < 0) { c.vx -= vn * nx * 1.05; c.vy -= vn * ny * 1.05 }
    if (ny < -.35) c.ground = true;
  }
  function step(w, dt) {
    const c = w.cart, n = 5, h = dt / n;
    for (let i = 0; i < n; i++) {
      if (c.vx < driveV(w) && c.ground) c.vx += 420 * h; c.vy += GRAV * h; c.vx = Math.min(c.vx, 430); c.vy = Math.max(-700, Math.min(700, c.vy)); c.x += c.vx * h; c.y += c.vy * h; c.ground = false;
      for (const s of w.ground) collide(c, s); for (const s of w.ink) collide(c, s);
    }
    const target = c.ground ? Math.atan2(c.vy, Math.max(30, c.vx)) : Math.atan2(c.vy, Math.max(30, c.vx)) * .6; c.a += (target - c.a) * Math.min(1, dt * 8);
    w.ink0 = Math.min(INK_MAX, w.ink0 + INK_REGEN * dt); w.stuck = c.vx < 14 ? w.stuck + dt : 0;
    let nw = 0; for (const s of w.stars) if (!s.got && Math.hypot(s.x - c.x, s.y - c.y) < R + 16) { s.got = true; w.got++; nw++ }
    genTo(w, c.x + 900); const cut = c.x - 420; w.ground = w.ground.filter(s => s.maxx > cut); w.ink = w.ink.filter(s => s.maxx > cut); w.stars = w.stars.filter(s => s.x > cut);
    if (c.y > 700) w.dead = true; return nw;
  }
  // a stroke that starts a little above the ground sits on it (no tiny ledge for the cart to bump into)
  function snapY(w, x, y) {
    let best = null; for (const g of w.ground) { if (g.x2 === g.x1 || x < g.minx || x > g.maxx) continue; const gy = g.y1 + (g.y2 - g.y1) * (x - g.x1) / (g.x2 - g.x1); if (gy >= y - 1 && gy - y < 20 && (best === null || gy < best)) best = gy }
    return best === null ? y : best;
  }
  // add one piece of drawn track from (x1,y1) to (x2,y2); costs ink. returns the length really drawn
  function drawSeg(w, x1, y1, x2, y2) {
    const len = Math.hypot(x2 - x1, y2 - y1); if (len < 1) return 0; let k = 1; const cost = len * INK_COST;
    if (w.ink0 < cost) k = w.ink0 / cost; if (k < .05) return 0;
    w.ink.push(seg(x1, y1, x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, true)); if (w.ink.length > 400) w.ink.shift(); w.ink0 -= len * k * INK_COST; return len * k;
  }
  return { R, START_X, INK_MAX, makeWorld, step, drawSeg, snapY, genTo, seg };
})();

g28Def('doodle', 'Track Doodle', '🎢', 'Draw and ride', '#ff7ac8', 'Draw track with your finger so the cart can roll across the gaps. Drawing uses ink and ink slowly refills. Collect stars ⭐ and ride as far as you can. Don\'t fall in a gap!', A => {
  const D = ARC34.doodle, w = D.makeWorld(Math.random), S = { w, stroke: null, cam: 0, m: 0, stars: 0, t: 0 };
  ARC34.live.doodle = S;
  const skyStars = Array.from({ length: 40 }, () => [Math.random() * 400, Math.random() * 360, Math.random() * 1.6 + .4]);
  const addPt = (x, y) => {
    const st = S.stroke; if (!st || st.dead) return; let dx = x + S.cam - st.lx, dy = y - st.ly, dist = Math.hypot(dx, dy); if (dist < 7) return;
    if (dist > 90) { dx *= 90 / dist; dy *= 90 / dist; dist = 90 }// a very fast swipe is drawn in pieces
    const got = D.drawSeg(w, st.lx, st.ly, st.lx + dx, st.ly + dy); if (got > 0) { st.lx += dx * (got / dist); st.ly += dy * (got / dist) } if (got < dist - .5) st.dead = true;// out of ink: lift the finger and press again
  };
  return {
    down(x, y) { S.stroke = { lx: x + S.cam, ly: D.snapY(w, x + S.cam, y), dead: false } },
    move(x, y, pressed) { if (!pressed) { S.stroke = null; return } if (!S.stroke) S.stroke = { lx: x + S.cam, ly: D.snapY(w, x + S.cam, y), dead: false }; if (!S.stroke.dead) addPt(x, y) },
    up() { S.stroke = null },
    step(dt) {
      const nw = D.step(w, dt), c = w.cart; S.t += dt;
      for (let i = 0; i < nw; i++) { S.stars++; A.boom(c.x - S.cam, c.y, '#ffd23f', 10, 140); A.add(15); A.beep(1040 + S.stars * 20, .07, 'triangle', .04) }
      const m = Math.max(0, Math.floor((c.x - D.START_X) / 10)); if (m > S.m) { A.set(G28.score + (m - S.m)); S.m = m }
      S.cam += ((c.x - 90) - S.cam) * Math.min(1, dt * 6);// the cart sits near the left edge: more road (310 px) is visible ahead, so there is time to draw
      if (w.dead) A.end('Fell! ' + S.m + ' m · ' + S.stars + ' ⭐'); else if (w.stuck > 2.4) A.end('Stuck! ' + S.m + ' m · ' + S.stars + ' ⭐');
    },
    draw(c) {
      g28Sky(c, '#0b1030', '#3a1650'); const cam = S.cam;
      for (const s of skyStars) { c.globalAlpha = .5 + .4 * Math.sin(S.t * 2 + s[0]); c.fillStyle = '#fff'; c.fillRect(((s[0] - cam * .08) % 400 + 400) % 400, s[1], s[2], s[2]) } c.globalAlpha = 1;
      c.fillStyle = '#1a1038'; c.beginPath(); c.moveTo(0, 600); for (let x = 0; x <= 400; x += 20) c.lineTo(x, 400 + Math.sin((x + cam * .25) / 55) * 34 + Math.sin((x + cam * .25) / 23) * 12); c.lineTo(400, 600); c.closePath(); c.fill();
      c.save(); c.translate(-cam, 0);
      c.fillStyle = '#241848'; c.strokeStyle = '#7dffb0'; c.lineWidth = 3;
      for (const s of w.ground) { if (s.maxx < cam - 40 || s.minx > cam + 440) continue; c.beginPath(); c.moveTo(s.x1, s.y1); c.lineTo(s.x2, s.y2); c.lineTo(s.x2, 640); c.lineTo(s.x1, 640); c.closePath(); c.fill(); c.beginPath(); c.moveTo(s.x1, s.y1); c.lineTo(s.x2, s.y2); c.stroke() }
      g31Glow(c, '#ff9d3c', 10); c.strokeStyle = '#ffb066'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); for (const s of w.ink) { if (s.maxx < cam - 20 || s.minx > cam + 420) continue; c.moveTo(s.x1, s.y1); c.lineTo(s.x2, s.y2) } c.stroke(); g31NoGlow(c); c.lineCap = 'butt';
      for (const s of w.stars) { if (s.got || s.x < cam - 20 || s.x > cam + 420) continue; const pu = 1 + Math.sin(S.t * 5 + s.x) * .12; g28Emo(c, '⭐', s.x, s.y, 26 * pu) }
      const k = w.cart; c.save(); c.translate(k.x, k.y); c.rotate(k.a);
      g28RR(c, -17, -15, 34, 16, 5); c.fillStyle = '#ff5a6a'; c.fill(); g28RR(c, -13, -20, 14, 8, 3); c.fillStyle = '#ffd23f'; c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(-9, 0, 5.5, 0, 6.3); c.arc(9, 0, 5.5, 0, 6.3); c.fill(); c.fillStyle = '#222'; c.beginPath(); c.arc(-9, 0, 2, 0, 6.3); c.arc(9, 0, 2, 0, 6.3); c.fill(); c.restore();
      c.restore();
      g28Txt(c, S.m + ' m', 16, 30, 22, '#fff', 'left', 900); g28Txt(c, '⭐ ' + S.stars, 384, 30, 20, '#ffd23f', 'right', 900);
      const f = w.ink0 / D.INK_MAX; g28RR(c, 16, 566, 368, 14, 7); c.fillStyle = 'rgba(255,255,255,.14)'; c.fill(); if (f > .01) { g28RR(c, 16, 566, Math.max(14, 368 * f), 14, 7); c.fillStyle = f < .2 ? '#ff5a6a' : '#ffb066'; c.fill() }
      g28Txt(c, 'INK', 200, 573, 11, '#2a1a00', 'center', 900);
      if (S.m < 40) g28Txt(c, 'Draw a bridge over the gaps!', 200, 120, 18, 'rgba(255,255,255,.85)', 'center', 800);
    }
  };
});
if (window.__coasterTestHarness === true) window.__arc34 = ARC34;
