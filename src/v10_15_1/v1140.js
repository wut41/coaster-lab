// ---- COASTER SANDBOX 10.14 — MY PARK BUILDER 2.0
// Building a park should be fun, not fiddly. Ideas from Planet Coaster 2 (heatmaps, the scenery brush, blueprints) and
// Parkitect / RollerCoaster Tycoon Touch, made our own:
//  · 🛤 Connect with a path: a ride or shop with no path gets one button on its card that lays the shortest path to
//    your park's paths (cost shown first, one Undo takes it back).
//  · 🌡 Needs map: colours every path tile by how far it is from food, drinks, restrooms, benches or bins, or by how
//    pretty it is. One line says what is wrong, "Show me" flies to the worst spot and "Build one there" picks the right
//    stall and puts it beside that path.
//  · 🖌 Scenery brush: drag to plant a forest, a flower garden, a tropical patch or rocks in one go (keeps the path edges
//    free for stalls, one Undo per stroke).
//  · 🧩 Quick builds: six ready-made corners (Snack stop, Rest stop, Treat corner, Food court, Garden plaza, Shady rest)
//    placed in one tap, path included. Line their path up with yours.
//  · ⭐ Premium scenery bought with coins in the Coin Shop (new My Park tab): Golden Fountain, Neon Sign, Rainbow Arch,
//    Coaster Trophy and Crystal Tree, so coins earned riding and racing now make your park special too.
//  · My Park quests: build things, welcome visitors, finish park days, place a Quick build.
// Saved: the park keeps its usual save (new things are normal scenery); brush settings and the map layer in
// coasterlab.v1140.*. Nothing goes to a server.

const K1140 = 'coasterlab.v1140.';
function LS1140(k, d) { try { const v = localStorage.getItem(K1140 + k); return v == null ? d : JSON.parse(v) } catch (e) { return d } }
function SS1140(k, v) { try { localStorage.setItem(K1140 + k, JSON.stringify(v)) } catch (e) { } }
const PB1140 = { col: null, colN: '', map: '', mesh: null, mapSig: '', mapT: 0, info: null, worst: -1, brush: { set: 'forest', size: 1, edge: true }, stroke: null, route: { sig: '', r: null }, qbG: null, msg: '' };
{ const b = LS1140('brush', null); if (b && typeof b === 'object') { if (typeof b.set === 'string') PB1140.brush.set = b.set; if (b.size === 0 || b.size === 1 || b.size === 2) PB1140.brush.size = b.size; if (typeof b.edge === 'boolean') PB1140.brush.edge = b.edge } }
const sbx1140 = () => !!(TY.park && TY.park.mode === 'sandbox');
const esc1140 = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const tileH1140 = (i, j) => { try { if (TY.terra && TY.terra.any) return Math.max(tileY10(i, j), inG10(i, j) && TY.hgt[tI10(i, j)] < 0 ? TER10.water : -9) } catch (e) { } return 0 };
const lake1140 = k => { try { return !!(TY.terra && TY.terra.any && TY.hgt[k] < 0) } catch (e) { return false } };
const pathStyle1140 = () => { const s = TY.park && TY.park.look ? TY.park.look.path | 0 : 0; return s >= 0 && s < PATHS10.length ? s : 0 };

// ---------- one Undo for many builds ----------
// While a brush stroke, a Quick build or a path connection runs, every undo step is collected and pushed as ONE step.
{ const u0 = undoPush10; undoPush10 = function (e) { if (PB1140.col && !PB10.undoing) { e.at = performance.now(); const L = PB1140.col[PB1140.col.length - 1]; if (e.t === 'path' && L && L.t === 'path') L.tiles.push(...e.tiles); else PB1140.col.push(e); return } return u0.apply(this, arguments) } }
function colStart1140() { const top = PB10.undo[PB10.undo.length - 1]; if (top && top.t === 'path') top.last = 0; PB1140.col = [] }
function colEnd1140(n) { const list = PB1140.col || []; PB1140.col = null; if (!list.length) return; for (const e of list) if (e.t === 'path') e.last = 0; if (list.length === 1) PB10.undo.push(list[0]); else PB10.undo.push({ t: 'grp1140', list, n, at: performance.now() }); if (PB10.undo.length > 40) PB10.undo.shift(); try { undoBtn10() } catch (e) { } }
{ const u0 = undo10; undo10 = function () {
  const top = PB10.undo[PB10.undo.length - 1]; if (!top || top.t !== 'grp1140' || PB10.mv || !canEdit10()) return u0.apply(this, arguments);
  PB10.undo.pop(); PB10.undo.push(...top.list); for (let q = 0; q < top.list.length; q++) u0.apply(this, arguments);
  try { beauty10(); TY.decoDirty = .01; tyPaths10(); linkAll10(); savePark10() } catch (e) { }
  undoBtn10(); toast10('↶ Took back: ' + top.n, 'undo1140'); tyUi10(); return true;
} }
{ const b0 = undoBtn10; undoBtn10 = function () { const r = b0.apply(this, arguments); try { const b = document.querySelector('#ty10 [data-ty="undo"]'), top = PB10.undo[PB10.undo.length - 1]; if (b && top && !PB10.mv && top.t === 'grp1140') b.title = 'Undo: ' + top.n + (mobile ? '' : ' (Ctrl+Z)') } catch (e) { } return r } }

// ---------- 🛤 Connect with a path ----------
// the shortest route over free land you own from the thing to a path that reaches the entrance (existing path tiles
// cost nothing, so it joins the network where it is closest)
function route1140(o) {
  const inf = objInfo10(o); if (!inf || !o.rt || o.mv10 || inf.t === 'deco') return null;
  const fp = footprint10(o); if (!fp) return null; const cells = inf.t === 'coaster' ? fp.pad : fp.solid; if (!cells || !cells.length) return null;
  const gate = field10('gate', [gateT10()]), N = GW10 * GH10, mine = new Set(fp.solid.map(([i, j]) => tI10(i, j))), dist = new Int32Array(N).fill(-1), prev = new Int32Array(N).fill(-1);
  const pass = k => !mine.has(k) && TY.own[k] && (TY.path[k] || !TY.occ[k]);
  let cur = [], nxt = [], goal = -1;
  const visit = (k, d, from, list) => { if (dist[k] >= 0 && dist[k] <= d) return; dist[k] = d; prev[k] = from; list.push(k) };
  for (const [i, j] of cells) for (const [dx, dz] of NB10) { const a = i + dx, b = j + dz; if (!inG10(a, b)) continue; const k = tI10(a, b); if (!pass(k)) continue; const c = TY.path[k] ? 0 : 1; visit(k, c, -1, c ? nxt : cur) }
  let d = 0;
  while ((cur.length || nxt.length) && goal < 0 && d < 400) {
    if (!cur.length) { cur = nxt; nxt = []; d++; continue }
    for (let h = 0; h < cur.length && goal < 0; h++) {
      const t = cur[h]; if (dist[t] !== d) continue; if (TY.path[t] && gate[t] >= 0) { goal = t; break }
      const i = t % GW10, j = (t - i) / GW10;
      for (const [dx, dz] of NB10) { const a = i + dx, b = j + dz; if (!inG10(a, b)) continue; const k = tI10(a, b); if (!pass(k)) continue; if (TY.path[k]) visit(k, d, t, cur); else visit(k, d + 1, t, nxt) }
    }
    cur = nxt; nxt = []; d++;
  }
  if (goal < 0) return null; const tiles = []; for (let t = goal; t >= 0; t = prev[t]) if (!TY.path[t]) tiles.push(t);
  const st = pathStyle1140(); return { tiles, style: st, cost: tiles.length * PATHS10[st].cost };
}
function routeFor1140(o) { const sig = o.id + ':' + TY.pathVer + ':' + TY.park.objs.length + ':' + (TY.terra ? TY.terra.ver : 0); if (PB1140.route.sig !== sig) PB1140.route = { sig, r: route1140(o) }; return PB1140.route.r }
function connect1140(o) {
  if (!o || !canEdit10()) return 'x'; if (o.rt && o.rt.linked) return ''; const r = route1140(o); if (!r) return 'There is no free way to your paths. Clear a way or buy the land in between.';
  if (!sbx1140() && !canPay10(r.cost)) return 'Not enough money: ' + money10(r.cost) + ' needed';
  colStart1140(); const done = []; let why = '';
  try { for (const k of r.tiles) { const i = k % GW10, j = (k - i) / GW10, w = tyPath10(i, j, true, r.style); if (w) { why = w === 'x' ? 'That path could not be laid' : w; break } done.push(k) } } finally { colEnd1140('path to ' + objName10(o)) }
  if (why && done.length) { try { undo10() } catch (e) { } }
  TY.pathDirty = false; try { tyPaths10() } catch (e) { } linkAll10(); savePark10();
  if (why) return why; try { sfx('chime') } catch (e) { } return '';
}

// ---------- the card: a Connect button when a ride or shop has no path ----------
{ const c0 = cardHTML10; cardHTML10 = function () {
  let h = c0.apply(this, arguments);
  try {
    const S = TY.sel; if (!h || !S || !S.id || !canEdit10() || (TY.ui.cardTab || 'main') !== 'main') return h; const o = TY.objById.get(S.id), inf = o && objInfo10(o);
    if (!inf || inf.t === 'deco' || !o.rt || o.rt.linked || o.mv10) return h; const r = routeFor1140(o);
    const add = r ? `<div class="lk1140"><button class="btn primary" data-ty="link1140">🛤 Connect with a path · ${sbx1140() ? 'free' : money10(r.cost)}</button><small>${r.tiles.length} tile${r.tiles.length === 1 ? '' : 's'} of ${esc1140(PATHS10[r.style].n.toLowerCase())} to your nearest path · ↶ Undo takes it back</small></div>`
      : `<div class="lk1140 no"><small>⚠ No free way to your paths yet. Clear a way or buy the land in between.</small></div>`;
    const m = 'aria-label="Close">✕</button></div>', i = h.indexOf(m); if (i >= 0) h = h.slice(0, i + m.length) + add + h.slice(i + m.length);
  } catch (e) { console.warn('10.14 card', e) }
  return h;
} }

// ---------- 🌡 Needs map ----------
const NM1140 = {
  food: ['🍔', 'Food', c => c.t === 'shop' && (c.sells === 'food' || c.sells === 'treat'), 9, 'burger', 'food stall'],
  drink: ['🥤', 'Drinks', c => c.t === 'shop' && c.sells === 'drink', 9, 'drinks', 'drinks stand'],
  wc: ['🚻', 'Restrooms', c => c.sells === 'wc', 11, 'toilet', 'restroom'],
  bench: ['🪑', 'Benches', c => c.job === 'bench', 6, 'bench', 'bench'],
  bin: ['🗑', 'Bins', c => c.job === 'bin', 5, 'bin', 'bin'],
  beauty: ['🌳', 'Scenery', null, 0, 'flowers', 'flower bed']
};
const NMC1140 = [0x2fd18b, 0xffc233, 0xff8a3d, 0xff4a4a];
function mapGrade1140(layer) {
  const L = NM1140[layer], N = GW10 * GH10, grade = new Int8Array(N).fill(-1); let paths = 0, src = 0;
  for (let k = 0; k < N; k++) if (TY.path[k]) paths++;
  if (!L[2]) { for (let k = 0; k < N; k++) if (TY.path[k]) { const b = TY.beauty[k]; grade[k] = b >= 7 ? 0 : b >= 3.5 ? 1 : b >= 1.2 ? 2 : 3 } return { grade, paths, src: 1 } }
  const dist = new Int16Array(N).fill(-1), q = [];
  for (const o of TY.park.objs) { const c = CAT10[o.k]; if (!c || !L[2](c) || o.mv10) continue; if (c.t !== 'deco' && o.open === false) continue; const fp = footprint10(o); if (!fp) continue; src++;
    if (c.t === 'deco') { for (const [i, j] of fp.solid) for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const a = i + di, b = j + dj; if (!inG10(a, b)) continue; const k = tI10(a, b); if (TY.path[k] && dist[k] < 0) { dist[k] = 0; q.push(k) } } }
    else for (const k of touchTiles10(fp.solid)) if (dist[k] < 0) { dist[k] = 0; q.push(k) } }
  for (let h = 0; h < q.length; h++) { const t = q[h], i = t % GW10, j = (t - i) / GW10; for (const [dx, dz] of NB10) { const a = i + dx, b = j + dz; if (!inG10(a, b)) continue; const k = tI10(a, b); if (TY.path[k] && dist[k] < 0) { dist[k] = dist[t] + 1; q.push(k) } } }
  const g = L[3]; for (let k = 0; k < N; k++) if (TY.path[k]) { const d = dist[k]; grade[k] = d < 0 ? 3 : d <= g * .5 ? 0 : d <= g ? 1 : d <= g * 1.6 ? 2 : 3 }
  return { grade, paths, src };
}
function mapMesh1140() {
  if (!TY.ghostG) return null; let M_ = PB1140.mesh;
  if (!M_) { M_ = new THREE.InstancedMesh(new THREE.PlaneGeometry(TS10 - .5, TS10 - .5).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: .62, depthWrite: false }), GW10 * GH10); M_.count = 0; M_.frustumCulled = false; M_.renderOrder = 3; PB1140.mesh = M_; }
  if (M_.parent !== TY.ghostG) TY.ghostG.add(M_); return M_;
}
function mapDraw1140(force) {
  const M_ = mapMesh1140(); if (!M_) return; if (!PB1140.map || !TY.on || !TY.park) { M_.count = 0; return }
  const sig = PB1140.map + ':' + TY.pathVer + ':' + TY.park.objs.length + ':' + (TY.terra ? TY.terra.ver : 0) + ':' + TY.park.objs.reduce((a, o) => a + (o.open === false ? o.id : 0), 0);
  if (!force && sig === PB1140.mapSig) return; PB1140.mapSig = sig;
  const { grade, paths, src } = mapGrade1140(PB1140.map); let n = 0; const cnt = [0, 0, 0, 0], pos = new THREE.Vector3(), col = new THREE.Color(), mtx = new THREE.Matrix4(), qid = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
  for (let k = 0; k < grade.length; k++) { const gr = grade[k]; if (gr < 0) continue; cnt[gr]++; const i = k % GW10, j = (k - i) / GW10; M_.setMatrixAt(n, mtx.compose(pos.set(tX10(i), tileH1140(i, j) + .3, tZ10(j)), qid, one)); M_.setColorAt(n, col.setHex(NMC1140[gr])); n++ }
  M_.count = n; M_.instanceMatrix.needsUpdate = true; if (M_.instanceColor) M_.instanceColor.needsUpdate = true;
  // the worst spot: the far tile with the most far tiles around it
  let best = -1, bs = -1; for (let k = 0; k < grade.length; k++) { if (grade[k] < 3) continue; const i = k % GW10, j = (k - i) / GW10; let s_ = 0; for (let dj = -3; dj <= 3; dj++) for (let di = -3; di <= 3; di++) { const a = i + di, b = j + dj; if (inG10(a, b) && grade[tI10(a, b)] === 3) s_++ } if (s_ > bs) { bs = s_; best = k } }
  PB1140.worst = best; PB1140.info = { paths, src, cnt };
}
function mapLine1140() {
  const I = PB1140.info, L = NM1140[PB1140.map]; if (!I || !L) return ''; const far = I.cnt[3], mid = I.cnt[2];
  if (!I.paths) return 'Build some paths first: the map colours them.';
  if (PB1140.map === 'beauty') return far ? `${far} path tile${far === 1 ? ' is' : 's are'} bare. Scenery near paths makes visitors happier.` : mid ? `Looking good. ${mid} tile${mid === 1 ? '' : 's'} could use a little more scenery.` : 'Every path is pretty. Visitors love it! 🌷';
  if (!I.src) return `You have no ${L[5]}s yet. Visitors will look for one.`;
  return far ? `${far} path tile${far === 1 ? ' is' : 's are'} a long walk from a ${L[5]}.` : mid ? `Almost: ${mid} tile${mid === 1 ? ' is' : 's are'} a bit far from a ${L[5]}.` : `Every path is close to a ${L[5]}. ✓`;
}
function mapEl1140() {
  let el = document.getElementById('nm1140'); if (el) return el; const root = document.getElementById('ty10'); if (!root) return null;
  el = document.createElement('div'); el.id = 'nm1140'; el.className = 'panel'; el.hidden = true; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Needs map'); root.appendChild(el); return el;
}
function mapPanel1140() {
  const el = mapEl1140(); if (!el) return; const on = !!PB1140.map && TY.on && !TY.pov; el.hidden = !on; document.body.classList.toggle('nm1140on', on); if (!on) return;
  const L = NM1140[PB1140.map], ed = canEdit10(), w = PB1140.worst, canFix = ed && w >= 0 && PB1140.info && PB1140.info.cnt[3] > 0, item = CAT10[L[4]], lock = item && !sbx1140() && level10().lv < item.lv;
  const h = `<div class="nmH"><b>🌡 Needs map</b><small>Green = close · red = a long walk</small><button class="tyX" data-ty="map1140" aria-label="Close the map">✕</button></div>
<div class="nmC">${Object.keys(NM1140).map(k => `<button class="${k === PB1140.map ? 'on' : ''}" data-ty="map1140l" data-v="${k}">${NM1140[k][0]} ${NM1140[k][1]}</button>`).join('')}</div>
<p class="nmL">${esc1140(mapLine1140())}</p>${canFix ? `<div class="nmB"><button class="btn" data-ty="map1140go">📍 Show me</button>${ed ? `<button class="btn primary" data-ty="map1140fix"${lock ? ' disabled' : ''}>${lock ? '🔒 Level ' + item.lv : '＋ ' + esc1140(item.ic + ' ' + item.n) + ' there'}</button>` : ''}</div>` : ''}`;
  if (el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h }
}
function mapSet1140(layer) {
  PB1140.map = layer && NM1140[layer] ? layer : ''; if (PB1140.map) SS1140('layer', PB1140.map); PB1140.mapSig = ''; mapDraw1140(true); mapPanel1140(); const b = document.getElementById('tyMap1140'); if (b) b.classList.toggle('on', !!PB1140.map);
}
// a free tile beside the worst path tile (or near it) where the fix can stand
function fixSpot1140(k) {
  const i0 = k % GW10, j0 = (k - i0) / GW10; let best = null, bd = 1e9;
  for (let r = 1; r <= 4 && !best; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { const a = i0 + di, b = j0 + dj; if (!inG10(a, b)) continue; const q = tI10(a, b); if (!TY.own[q] || TY.occ[q] || TY.path[q] || TY.air[q] || lake1140(q)) continue; if (!NB10.some(([x, z]) => inG10(a + x, b + z) && TY.path[tI10(a + x, b + z)])) continue; const d = Math.abs(di) + Math.abs(dj); if (d < bd) { bd = d; best = [a, b] } }
  return best;
}
function mapBtn1140() {
  const side = document.getElementById('tySide'); if (!side || document.getElementById('tyMap1140')) return;
  const b = document.createElement('button'); b.className = 'tyB'; b.id = 'tyMap1140'; b.type = 'button'; b.dataset.ty = 'map1140'; b.title = 'Needs map: where visitors are far from food, drinks, restrooms…'; b.setAttribute('aria-label', 'Needs map'); b.innerHTML = '<i>🌡</i><span>Needs</span>';
  side.insertBefore(b, side.querySelector('[data-ty="view"]'));
}

// ---------- 🖌 Scenery brush ----------
const BR1140 = {
  forest: ['🌲', 'Forest', ['tree', 'pine', 'tree', 'pine', 'bush']],
  garden: ['🌷', 'Garden', ['flowers', 'flowers', 'bush', 'tree', 'flowers']],
  tropical: ['🌴', 'Tropical', ['palm', 'palm', 'fern', 'bush', 'bamboo']],
  rocky: ['🪨', 'Rocky', ['rock', 'rock', 'pine', 'bush']],
  candy: ['🍭', 'Candy', ['lolly', 'mushroom', 'flowers', 'lolly']]
};
const SZ1140 = [['S', '1 tile'], ['M', '3 wide'], ['L', '5 wide']];
function brushPool1140() { const lv = level10().lv, sb = sbx1140(), want = (BR1140[PB1140.brush.set] || BR1140.forest)[2]; const ok = want.filter(k => CAT10[k] && (sb || lv >= CAT10[k].lv)); return ok.length ? ok : ['tree'] }
function brushAt1140(i, j) {
  if (!canEdit10()) return; const S = PB1140.stroke || (PB1140.stroke = { n: 0, cost: 0, poor: false, t: performance.now() }); if (S.poor) return;
  const R = PB1140.brush.size, pool = brushPool1140(), dens = R === 0 ? 1 : R === 1 ? .75 : .55, e0 = TY.park.tot.exp; let any = false;
  if (S.col) PB1140.col = S.col; else { colStart1140(); S.col = PB1140.col }
  try {
    for (let dj = -R; dj <= R; dj++) for (let di = -R; di <= R; di++) {
      if (di * di + dj * dj > R * R + .6) continue; const a = i + di, b = j + dj; if (!inG10(a, b)) continue; const k = tI10(a, b);
      if (!TY.own[k] || TY.occ[k] || TY.path[k] || lake1140(k) || (a === GATE_I10 && b >= GATE_J10 - 2)) continue;
      if (PB1140.brush.edge && NB10.some(([x, z]) => inG10(a + x, b + z) && TY.path[tI10(a + x, b + z)])) continue;
      if (R && Math.random() > dens) continue;
      const key = pool[Math.floor(Math.random() * pool.length)], res = tyBuild10(key, a, b, Math.floor(Math.random() * 4));
      if (res.ok) { S.n++; any = true } else if (/money/i.test(res.why || '')) { S.poor = true; toast10('⚠ ' + res.why, 'brush1140poor'); break }
    }
  } finally { PB1140.col = null }
  S.cost += Math.max(0, TY.park.tot.exp - e0); if (any) { try { beauty10() } catch (e) { } }
}
function brushGhost1140(i, j) {
  ghostInit10(); const M_ = TY.ghostM, R = PB1140.brush.size, m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), c = new THREE.Color(); let n = 0;
  for (let dj = -R; dj <= R; dj++) for (let di = -R; di <= R; di++) { if (di * di + dj * dj > R * R + .6) continue; const a = i + di, b = j + dj; if (!inG10(a, b)) continue; const k = tI10(a, b), edge = PB1140.brush.edge && NB10.some(([x, z]) => inG10(a + x, b + z) && TY.path[tI10(a + x, b + z)]), ok = TY.own[k] && !TY.occ[k] && !TY.path[k] && !lake1140(k) && !edge;
    M_.setMatrixAt(n, m.compose(p.set(tX10(a), tileH1140(a, b) + .2, tZ10(b)), q, one)); M_.setColorAt(n, c.setHex(ok ? 0x2fe38a : 0xff6a4a)); n++ }
  M_.count = n; M_.instanceMatrix.needsUpdate = true; if (M_.instanceColor) M_.instanceColor.needsUpdate = true; if (TY.ghostLine) TY.ghostLine.visible = false;
}
function brushEnd1140() {
  const S = PB1140.stroke; PB1140.stroke = null; if (!S) return; PB1140.col = S.col || []; colEnd1140(S.n + ' scenery piece' + (S.n === 1 ? '' : 's'));
  if (S.n) { savePark10(); toast10('🌳 Planted ' + S.n + ' piece' + (S.n === 1 ? '' : 's') + (sbx1140() ? '' : ' · ' + money10(S.cost)), 'brush1140'); try { chProgress72('tybuild', S.n) } catch (e) { } }
  else if (!S.poor) toast10('Nothing planted: that ground is taken' + (PB1140.brush.edge ? ' or right next to a path' : ''), 'brush1140none');
}

// ---------- 🧩 Quick builds ----------
// p = path; the letters are things from the catalogue. Rows run away from you (north) when the set is not turned.
const QBK1140 = { B: 'burger', D: 'drinks', I: 'icecream', P: 'pizza', C: 'candy', T: 'toilet', b: 'bench', n: 'bin', L: 'lamp', F: 'flowers', f: 'fountain', t: 'tree', s: 'bush', G: 'gifts' };
const QB1140 = {
  snack: ['🍔', 'Snack stop', 'Burger bar, drinks stand, a bench and a bin', ['BpD', 'npb']],
  rest: ['🚻', 'Rest stop', 'Restrooms, a lamp, a bench and a bin', ['TpL', 'bpn']],
  treat: ['🍦', 'Treat corner', 'Ice cream, cotton candy, flowers and a bin', ['IpC', 'Fpn']],
  court: ['🍕', 'Food court', 'Four stalls, benches, bins, lamps and trees', ['BDpPI', 'bnpnb', 'FLpLF']],
  plaza: ['⛲', 'Garden plaza', 'A fountain on a path cross with benches and flowers', ['tFpFt', 'FbpbF', 'ppfpp', 'FbpbF', 'tFpFt']],
  shady: ['🌳', 'Shady rest', 'Benches under trees with a bin', ['tbt', 'bpn', 'tps']]
};
function qbCells1140(id, r, ci, cj) {
  const Q = QB1140[id]; if (!Q) return []; const rows = Q[3], D = rows.length, W = rows[0].length, out = [];
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const ch = rows[D - 1 - z][x]; if (ch === ' ' || ch === '.') continue; let lx = x - (W - 1) / 2, lz = -(z - (D - 1) / 2);// row 0 of the text is the far side
    for (let q = 0; q < r; q++) { const t = lx; lx = -lz; lz = t }
    out.push({ ch, i: ci + Math.round(lx), j: cj + Math.round(lz) });
  }
  return out;
}
function qbInfo1140(id, r, ci, cj) {
  const cells = qbCells1140(id, r, ci, cj), sb = sbx1140(), lv = level10().lv, st = pathStyle1140(); let cost = 0, why = '', need = 1;
  const pathAt = new Set(cells.filter(c => c.ch === 'p').map(c => c.i + ',' + c.j));
  for (const c of cells) {
    c.ok = inG10(c.i, c.j); const k = c.ok ? tI10(c.i, c.j) : -1;
    if (c.ok) c.ok = !!TY.own[k];
    if (c.ch === 'p') { if (c.ok) c.ok = !TY.occ[k]; if (c.ok && !TY.path[k]) cost += PATHS10[st].cost }
    else { const C = CAT10[QBK1140[c.ch]]; need = Math.max(need, C.lv); if (c.ok) c.ok = !TY.occ[k] && !TY.path[k] && !lake1140(k) && (C.t === 'deco' || !TY.air[k]); cost += C.cost; c.key = QBK1140[c.ch];
      // shops and benches face the set's path
      c.r = 0; for (const [dx, dz, rr] of [[0, 1, 0], [-1, 0, 1], [0, -1, 2], [1, 0, 3]]) if (pathAt.has((c.i + dx) + ',' + (c.j + dz))) { c.r = rr; break } }
    if (!c.ok && !why) why = !inG10(c.i, c.j) ? 'It reaches outside the park grounds' : !TY.own[tI10(c.i, c.j)] ? 'Part of it is on land you do not own yet' : 'Something is in the way';
  }
  if (!why && !sb && lv < need) why = 'Unlocks at park level ' + need; if (!why && !sb && !canPay10(cost)) why = 'Not enough money';
  let join = false; for (const c of cells) if (c.ch === 'p' && inG10(c.i, c.j)) { if (TY.path[tI10(c.i, c.j)]) join = true; for (const [dx, dz] of NB10) { const a = c.i + dx, b = c.j + dz; if (inG10(a, b) && TY.path[tI10(a, b)] && !pathAt.has(a + ',' + b)) join = true } }
  const full = cost + (sb ? 0 : cells.filter(c => c.ch === 'p').length * PATHS10[st].cost);
  return { cells, cost, why, need, join, full };
}
function qbGhost1140(i, j) {
  const T_ = TY.tool; if (!T_ || T_.k !== 'qb1140') return; ghostInit10(); const M_ = TY.ghostM, I = qbInfo1140(T_.key, T_.r, i, j), m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), c = new THREE.Color(); let n = 0;
  for (const C of I.cells) { if (n >= 1200) break; const y = inG10(C.i, C.j) ? tileH1140(C.i, C.j) : 0; M_.setMatrixAt(n, m.compose(p.set(tX10(C.i), y + (C.ch === 'p' ? .16 : .22), tZ10(C.j)), q, one)); M_.setColorAt(n, c.setHex(!C.ok ? 0xff4a4a : C.ch === 'p' ? 0x5ab8ff : 0x2fe38a)); n++ }
  M_.count = n; M_.instanceMatrix.needsUpdate = true; if (M_.instanceColor) M_.instanceColor.needsUpdate = true; if (TY.ghostLine) TY.ghostLine.visible = false;
  PB1140.qbG = { i, j, why: I.why, cost: I.cost, join: I.join, name: QB1140[T_.key][1] }; barDraw1140();
}
function qbBuild1140() {
  const T_ = TY.tool, G_ = PB1140.qbG; if (!T_ || T_.k !== 'qb1140' || !G_) return; const I = qbInfo1140(T_.key, T_.r, G_.i, G_.j); if (I.why) { toast10('⚠ ' + I.why, 'qb1140no'); return }
  const st = pathStyle1140(); let why = '';
  colStart1140();
  try {
    for (const C of I.cells) if (C.ch === 'p' && !TY.path[tI10(C.i, C.j)]) { const w = tyPath10(C.i, C.j, true, st); if (w) { why = w === 'x' ? 'A path could not be laid' : w; break } }
    if (!why) for (const C of I.cells) if (C.ch !== 'p') { const res = tyBuild10(C.key, C.i, C.j, C.r); if (!res.ok) { why = res.why || 'It does not fit there'; break } }
  } finally { colEnd1140(QB1140[T_.key][1]) }
  if (why) { try { undo10() } catch (e) { } toast10('⚠ ' + why, 'qb1140no'); return }
  TY.pathDirty = false; try { tyPaths10() } catch (e) { } linkAll10(); beauty10(); savePark10(); try { sfx('unlock') } catch (e) { } try { confettiSmall() } catch (e) { }
  toast10('🧩 ' + QB1140[T_.key][1] + ' built' + (sbx1140() ? '' : ' · ' + money10(I.cost)) + (I.join ? '' : '. Draw a path to join it to yours.'), 'qb1140ok', true);
  try { chProgress72('tyset'); chProgress72('tybuild', I.cells.filter(c => c.ch !== 'p').length) } catch (e) { } qbGhost1140(G_.i, G_.j);
}

// ---------- the tool bar for the brush and Quick builds ----------
function barEl1140() { let el = document.getElementById('tb1140'); if (el) return el; const root = document.getElementById('ty10'); if (!root) return null; el = document.createElement('div'); el.id = 'tb1140'; el.className = 'panel'; el.hidden = true; root.appendChild(el); return el }
function barDraw1140() {
  const el = barEl1140(); if (!el) return; const T_ = TY.tool, sb = sbx1140(); let h = '';
  if (T_ && T_.k === 'brush1140') {
    const B = PB1140.brush, pool = brushPool1140(), avg = pool.reduce((a, k) => a + CAT10[k].cost, 0) / pool.length;
    h = `<div class="tbH"><b>🖌 Scenery brush</b><small>${mobile ? 'Drag on the ground to plant' : 'Drag on the ground to plant · right-drag turns the view'} · about ${sb ? 'free' : money10(avg) + ' a piece'}</small></div>
<div class="tbR">${Object.keys(BR1140).map(k => { const lockAll = !sb && BR1140[k][2].every(x => !CAT10[x] || level10().lv < CAT10[x].lv); return `<button class="${B.set === k ? 'on' : ''}" data-ty="br1140" data-v="set:${k}"${lockAll ? ' disabled title="Unlocks at a higher park level"' : ''}>${BR1140[k][0]} ${BR1140[k][1]}</button>` }).join('')}</div>
<div class="tbR">${SZ1140.map((s, k) => `<button class="sz${B.size === k ? ' on' : ''}" data-ty="br1140" data-v="size:${k}" title="${s[1]}">${s[0]}</button>`).join('')}<button class="tg${B.edge ? ' on' : ''}" data-ty="br1140" data-v="edge" aria-pressed="${B.edge}">${B.edge ? '✓' : '○'} Keep path edges free</button><button class="btn primary dn" data-ty="tb1140done">✓ Done</button></div>`;
  } else if (T_ && T_.k === 'qb1140' && PB1140.qbG) {
    const G_ = PB1140.qbG, Q = QB1140[T_.key];
    h = `<div class="pMsg${G_.why ? ' bad' : ''}"><b>${Q[0]} ${esc1140(Q[1])} · ${sb ? 'free' : money10(G_.cost)}</b><small>${G_.why ? '⚠ ' + esc1140(G_.why) : (G_.join ? '✓ Its path joins yours. ' : '⚠ Its path (blue) does not touch yours yet. ') + (mobile ? 'Tap to move, then Build' : 'Click to build · R turns it')}</small></div><button class="btn" data-ty="qb1140rot" aria-label="Turn">↻</button><button class="btn primary" data-ty="qb1140build"${G_.why ? ' disabled style="opacity:.5"' : ''}>✓ Build</button><button class="btn" data-ty="tb1140done" aria-label="Cancel">✕</button>`;
  }
  el.hidden = !h; if (h && el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h }
}

// ---------- the build tray: brush + premium scenery in Scenery, Quick builds in Shops ----------
CATS10.sets1140 = ['🧩', 'Quick builds', 'Ready-made corners with their own path. Line the path up with yours.'];
{ const t0 = trayHTML10; trayHTML10 = function () {
  const cat = TY.ui.cat, sb = sbx1140();
  if (cat === 'sets1140') {
    const lv = level10().lv, items = Object.keys(QB1140).map(id => { const Q = QB1140[id], I = qbInfo1140(id, 0, -99, -99), lock = !sb && lv < I.need, on = TY.tool && TY.tool.k === 'qb1140' && TY.tool.key === id;
      return `<button class="tyIt wide qbIt${on ? ' on' : ''}${lock ? ' lock' : ''}" data-ty="qb1140" data-v="${id}"><i>${Q[0]}</i><b>${esc1140(Q[1])}</b><small>${esc1140(Q[2])}</small>${qbMini1140(id)}<em>${lock ? '🔒 Level ' + I.need : sb ? 'Free' : money10(I.full)}</em></button>` }).join('');
    return `<div class="tyTrH"><b>🧩 Quick builds</b><small>${CATS10.sets1140[2]}</small><button class="tyX" data-ty="cat" data-v="shop" aria-label="Back">‹</button></div><div class="tyItems">${items}</div>`;
  }
  let h = t0.apply(this, arguments);
  try {
    if (cat === 'deco') {
      h = h.replace('<div class="tyItems">', `<div class="tyItems"><button class="tyIt brIt" data-ty="brush1140"><i>🖌</i><b>Scenery brush</b><small>Plant a whole forest or garden in one drag</small><em>Tool</em></button>`);
      for (const k in PREM1140) { const own = premOwned1140(k), C = CAT10[k];
        h = h.replace(new RegExp('<button class="tyIt([^"]*)" data-ty="pick" data-v="' + k + '">([\\s\\S]*?)<em>[^<]*</em></button>'), (m, cls, body) => `<button class="tyIt prIt${cls}${own ? '' : ' lock coin'}" data-ty="pick" data-v="${k}">${own ? body.replace('</small>', ' · ⭐ yours</small>') : body}<em>${own ? (sb ? 'Free' : money10(C.cost)) : '🪙 ' + fmt1130(PREM1140[k][1])}</em></button>`) }
    }
    if (cat === 'shop') h = h.replace('<div class="tyItems">', `<div class="tyItems"><button class="tyIt qbGo" data-ty="cat" data-v="sets1140"><i>🧩</i><b>Quick builds</b><small>Snack stop, rest stop, food court… ready-made</small><em>6 sets ›</em></button>`);
  } catch (e) { console.warn('10.14 tray', e) }
  return h;
} }
// a tiny picture of the set (coloured squares)
function qbMini1140(id) { const rows = QB1140[id][3]; return `<span class="qbMini" style="--w:${rows[0].length}">${rows.join('').split('').map(ch => `<s class="${ch === 'p' ? 'p' : 'tfFsbLn'.includes(ch) ? 'd' : 'o'}"></s>`).join('')}</span>` }

// ---------- ⭐ premium scenery (bought with coins in the Coin Shop) ----------
const PREM1140 = {
  neon1140: ['ty:neon', 700, 3, '✨', 'Neon Sign', 'Glows pink at night', 15, 250],
  gfount1140: ['ty:gfount', 900, 2, '⛲', 'Golden Fountain', 'A fountain made of gold', 18, 300],
  rainbow1140: ['ty:rainbow', 1500, 4, '🌈', 'Rainbow Arch', 'Every colour, right in your park', 22, 500],
  trophy1140: ['ty:trophy', 2400, 6, '🏆', 'Coaster Trophy', 'A giant gold trophy', 26, 800],
  crystal1140: ['ty:crystal', 3500, 8, '💎', 'Crystal Tree', 'Glowing crystals for branches', 30, 1000]
};
for (const k in PREM1140) { const [id, coins, need, ic, n, line, beauty, cost] = PREM1140[k]; CAT10[k] = { t: 'deco', n, ic, w: 1, d: 1, cost, beauty, lv: 1, model: 'p1140:' + k, coin: id }; SH1130.push([id, ic, n, 'mypark', line + ' · My Park scenery', coins, need]) }
TABS1130.splice(4, 0, ['mypark', '🏗', 'My Park']);
const premOwned1140 = k => !!(PROG72.unlock && PROG72.unlock[PREM1140[k][0]]);
{ const m0 = decoModel10; decoModel10 = function (g, C) {
  if (!C || typeof C.model !== 'string' || !C.model.startsWith('p1140:')) return m0.apply(this, arguments);
  try { premModel1140(g, C.model.slice(6)) } catch (e) { console.warn('10.14 model', e); SCN.rock(g) }
} }
function premModel1140(g, k) {
  const gold = lmat80(0xffc23a, .32, .45, { e: 0x6a4300, ei: .45 }), M = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; g.add(m); return m };
  if (k === 'gfount1140') {
    Cy80(g, 1.7, 1.9, .55, gold, 0, .28, 0, 24); const w = M(new THREE.CircleGeometry(1.5, 24), new THREE.MeshStandardMaterial({ color: 0x46d2ff, roughness: .1, metalness: .2, emissive: 0x0a3a4a })); w.rotation.x = -PI / 2; w.position.y = .57; w.castShadow = false;
    Cy80(g, .22, .32, 1.5, gold, 0, 1.05, 0, 12); Cy80(g, .75, .5, .2, gold, 0, 1.85, 0, 16); Cy80(g, .12, .18, .7, gold, 0, 2.2, 0, 10); M(new THREE.SphereGeometry(.2, 12, 10), gold, 0, 2.62, 0);
    const jet = new THREE.MeshBasicMaterial({ color: 0xbff4ff, transparent: true, opacity: .6 }); for (let q = 0; q < 6; q++) { const a = q / 6 * PI * 2, s_ = M(new THREE.CylinderGeometry(.04, .07, .9, 6), jet, Math.cos(a) * .55, 2.15, Math.sin(a) * .55); s_.rotation.z = Math.cos(a) * .5; s_.rotation.x = -Math.sin(a) * .5; s_.castShadow = false }
  } else if (k === 'rainbow1140') {
    const cols = [0xff3d3d, 0xff8a1e, 0xffd23f, 0x2fd18b, 0x36a7ff, 0x9b6bff];
    cols.forEach((c, q) => { const a = M(new THREE.TorusGeometry(1.75 - q * .17, .085, 6, 28, PI), new THREE.MeshStandardMaterial({ color: c, roughness: .45, emissive: c, emissiveIntensity: .12 }), 0, .15, 0) });
    const cl = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9 }); for (const s of [-1, 1]) for (let q = 0; q < 3; q++) M(new THREE.SphereGeometry(.34 - q * .06, 10, 8), cl, s * (1.25 + q * .2), .25 + (q === 1 ? .12 : 0), (q - 1) * .25);
  } else if (k === 'trophy1140') {
    B80(g, 1.3, .7, 1.3, lmat80(0x23272e, .4, .3), 0, .35, 0); B80(g, 1.05, .25, 1.05, lmat80(0x3a3f4a, .4, .3), 0, .82, 0);
    Cy80(g, .14, .3, .7, gold, 0, 1.3, 0, 12); Cy80(g, .45, .45, .12, gold, 0, 1.68, 0, 16);
    const cup = M(new THREE.LatheGeometry([new THREE.Vector2(.1, 0), new THREE.Vector2(.45, .15), new THREE.Vector2(.7, .6), new THREE.Vector2(.8, 1.15), new THREE.Vector2(.74, 1.2)], 20), gold, 0, 1.72, 0); cup.material.side = THREE.DoubleSide;
    for (const s of [-1, 1]) { const hd = M(new THREE.TorusGeometry(.3, .07, 6, 14, PI * 1.2), gold, s * .8, 2.45, 0); hd.rotation.z = s > 0 ? -PI * .6 : PI * 1.6 }
    M(new THREE.OctahedronGeometry(.22, 0), lmat80(0xfff2a8, .2, .9, { e: 0xffd23f, ei: .5 }), 0, 3.15, 0);
  } else if (k === 'neon1140') {
    Cy80(g, .08, .1, 2.2, lmat80(0x2b3441, .5, .5), -1.1, 1.1, 0, 8); Cy80(g, .08, .1, 2.2, lmat80(0x2b3441, .5, .5), 1.1, 1.1, 0, 8);
    B80(g, 2.6, 1.2, .18, lmat80(0x161a26, .5, .3), 0, 2.6, 0);
    const pink = new THREE.MeshBasicMaterial({ color: 0xff4fd8 }), cyan = new THREE.MeshBasicMaterial({ color: 0x22e0ff });
    const bar = (w, h, x, y, mat) => { const b = M(new THREE.BoxGeometry(w, h, .05), mat, x, y, .12); b.castShadow = false; return b };
    bar(2.4, .05, 0, 3.12, cyan); bar(2.4, .05, 0, 2.08, cyan); bar(.05, 1.04, -1.18, 2.6, cyan); bar(.05, 1.04, 1.18, 2.6, cyan);
    // a little pink coaster hill with a loop, in neon tubes
    const pts = [[-1, 2.25], [-.6, 2.25], [-.25, 2.85], [.1, 2.3]]; for (let q = 0; q < pts.length - 1; q++) { const [x0, y0] = pts[q], [x1, y1] = pts[q + 1], l = Math.hypot(x1 - x0, y1 - y0), b = bar(l, .07, (x0 + x1) / 2, (y0 + y1) / 2, pink); b.rotation.z = Math.atan2(y1 - y0, x1 - x0) }
    const lp = M(new THREE.TorusGeometry(.28, .035, 6, 20), pink, .5, 2.6, .12); lp.castShadow = false; bar(.5, .07, .9, 2.32, pink);
  } else if (k === 'crystal1140') {
    Cy80(g, .14, .26, 1.6, lmat80(0x5b4a6e, .7, .1), 0, .8, 0, 8);
    const cm = [0x7fe9ff, 0xb07bff, 0x9fffe0].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: .08, metalness: .3, emissive: c, emissiveIntensity: .35, transparent: true, opacity: .9 }));
    const spots = [[0, 2.5, 0, .55], [.6, 2.0, .2, .38], [-.55, 2.1, -.15, .4], [.2, 1.7, -.55, .32], [-.25, 1.75, .55, .3], [.45, 2.8, -.3, .3], [-.4, 2.85, .3, .28]];
    spots.forEach(([x, y, z, s], q) => { const c = M(new THREE.OctahedronGeometry(s, 0), cm[q % 3], x, y, z); c.scale.y = 1.6; c.rotation.y = q })
  } else SCN.rock(g);
}

// ---------- the router: new buttons ----------
{ const a0 = tyAct10; tyAct10 = async function (a, v_) {
  try {
    switch (a) {
      case 'link1140': { const o = TY.sel && TY.sel.id ? TY.objById.get(TY.sel.id) : null; if (!o) return; const w = connect1140(o); if (w) toast10('⚠ ' + w, 'link1140no'); else { toast10('🛤 ' + objName10(o) + ' is connected. Visitors can find it now!', 'link1140ok'); try { chProgress72('tylink') } catch (e) { } } if (TY.sel) TY.sel.drawn = ''; const c = $ty10('tyCard'); if (c) c.dataset.h = ''; tyUi10(); return }
      case 'map1140': mapSet1140(PB1140.map ? '' : (LS1140('layer', 'wc') || 'wc')); return;
      case 'map1140l': mapSet1140(v_); return;
      case 'map1140go': { const k = PB1140.worst; if (k < 0) return; const i = k % GW10, j = (k - i) / GW10; camFocus10(tX10(i), tZ10(j), Math.min(camT10.dist, 58)); return }
      case 'map1140fix': { const k = PB1140.worst; if (k < 0 || !canEdit10()) return; const L = NM1140[PB1140.map], key = L[4], C = CAT10[key]; if (!sbx1140() && level10().lv < C.lv) { toast10('🔒 ' + C.n + ' unlocks at park level ' + C.lv, 'lock'); return }
        const sp = fixSpot1140(k); if (!sp) { toast10('⚠ No free spot right beside that path. Clear some space there first.', 'map1140no'); return }
        TY.ui.cat = C.t === 'deco' ? 'deco' : 'shop'; toolSet10({ k: 'place', key, r: 0 }); ghostSet10(sp[0], sp[1]); camFocus10(tX10(sp[0]), tZ10(sp[1]), Math.min(camT10.dist, 58)); tyUi10(); return }
      case 'brush1140': toolSet10({ k: 'brush1140' }); return;
      case 'br1140': { const B = PB1140.brush, [kk, vv] = String(v_).split(':'); if (kk === 'set' && BR1140[vv]) B.set = vv; else if (kk === 'size') B.size = clamp(+vv | 0, 0, 2); else if (kk === 'edge') B.edge = !B.edge; SS1140('brush', B); barDraw1140(); return }
      case 'tb1140done': toolSet10(null); return;
      case 'qb1140': { const id = v_; if (!QB1140[id]) return; const I = qbInfo1140(id, 0, -99, -99); if (!sbx1140() && level10().lv < I.need) { toast10('🔒 ' + QB1140[id][1] + ' unlocks at park level ' + I.need + ' (you are level ' + level10().lv + ')', 'lock'); return } toolSet10({ k: 'qb1140', key: id, r: 0 }); const f = TY.cam; qbGhost1140(clamp(xT10(f.x), 0, GW10 - 1), clamp(zT10(f.z), 0, GH10 - 1)); return }
      case 'qb1140rot': { const T_ = TY.tool; if (T_ && T_.k === 'qb1140') { T_.r = (T_.r + 1) % 4; if (PB1140.qbG) qbGhost1140(PB1140.qbG.i, PB1140.qbG.j) } return }
      case 'qb1140build': qbBuild1140(); return;
      case 'pick': { const C = CAT10[v_]; if (C && C.coin && !premOwned1140(v_)) { toast10('⭐ ' + C.n + ' is in the Coin Shop (🪙 ' + fmt1130(PREM1140[v_][1]) + '). Earn coins by riding, racing and quests.', 'prem1140'); try { shopOpen1140() } catch (e) { } return } break }
    }
  } catch (e) { console.warn('10.14 act', e) }
  return a0.apply(this, arguments);
} }
function shopOpen1140() { try { shopOpen1130('mypark') } catch (e) { } }

// ---------- input: the brush paints like the path tool; Quick builds follow the mouse ----------
{ const p0 = tyPath10; tyPath10 = function (i, j, on, style) { const T_ = TY.tool; if (T_ && T_.k === 'brush1140' && IN10.paint && !PB10.undoing) { brushAt1140(i, j); return '' } return p0(i, j, on, style) } }
{ const t0 = tyTap10; tyTap10 = function (cx, cy, touch) {
  const T_ = TY.tool; if (!T_ || (T_.k !== 'brush1140' && T_.k !== 'qb1140')) return t0(cx, cy, touch);
  const h = groundAt10(cx, cy, _hit); if (!h) return; const i = xT10(h.x), j = zT10(h.z);
  if (T_.k === 'brush1140') { brushAt1140(i, j); brushGhost1140(i, j); if (!IN10.ptr.size) brushEnd1140(); return }
  const same = PB1140.qbG && PB1140.qbG.i === i && PB1140.qbG.j === j; qbGhost1140(i, j); if (!touch || same) { if (PB1140.qbG && !PB1140.qbG.why) qbBuild1140(); else if (PB1140.qbG) toast10('⚠ ' + PB1140.qbG.why, 'qb1140no') }
} }
function input1140() {
  const el = document.getElementById('tyIn'); if (!el || el.dataset.i1140) return; el.dataset.i1140 = '1';
  el.addEventListener('pointerdown', e => { if (TY.tool && TY.tool.k === 'brush1140' && e.button === 0 && IN10.ptr.size === 1) { IN10.paint = true; PB1140.stroke = null } });
  const end = () => { if (TY.tool && TY.tool.k === 'brush1140' && PB1140.stroke && !IN10.ptr.size) brushEnd1140() };
  el.addEventListener('pointerup', () => setTimeout(end, 0)); el.addEventListener('pointercancel', () => setTimeout(end, 0));
  el.addEventListener('pointermove', e => { if (TY.tool && TY.tool.k === 'brush1140') { const h = groundAt10(e.clientX, e.clientY, _hit); if (h) brushGhost1140(xT10(h.x), zT10(h.z)); return } if (e.pointerType !== 'mouse' || IN10.ptr.size || !TY.tool || TY.tool.k !== 'qb1140') return; const h = groundAt10(e.clientX, e.clientY, _hit); if (!h) return; const i = xT10(h.x), j = zT10(h.z); if (!PB1140.qbG || PB1140.qbG.i !== i || PB1140.qbG.j !== j) qbGhost1140(i, j) });
  addEventListener('keydown', e => { if (!TY.on || isTyping72() || !TY.tool || TY.tool.k !== 'qb1140') return; const k = e.key.toLowerCase(); if (k === 'r') tyAct10('qb1140rot'); else if (k === 'enter') qbBuild1140() });
}

// ---------- tie it into the interface ----------
{ const s0 = toolSet10; toolSet10 = function (t) { if (PB1140.stroke) brushEnd1140(); const r = s0.apply(this, arguments); if (!t || t.k !== 'qb1140') PB1140.qbG = null; if (t && (t.k === 'brush1140' || t.k === 'qb1140')) { TY.gridL.visible = true; $ty10('tyIn').classList.add('build') } barDraw1140(); return r } }
{ const u0 = tyUi10; tyUi10 = function () {
  const r = u0.apply(this, arguments);
  try { if (!TY.on) return r; const T_ = TY.tool, mine = T_ && (T_.k === 'brush1140' || T_.k === 'qb1140'); if (mine) { const tr = $ty10('tyTray'); if (tr) tr.hidden = true } barDraw1140(); mapBtn1140(); mapPanel1140(); document.body.classList.toggle('tray1140', !!($ty10('tyTray') && !$ty10('tyTray').hidden) || mine || !!(T_ && T_.k === 'place')) } catch (e) { console.warn('10.14 ui', e) }
  return r;
} }
{ const x0 = tyExit10; tyExit10 = function () { if (PB1140.stroke) brushEnd1140(); PB1140.map = ''; const r = x0.apply(this, arguments); try { if (PB1140.mesh) PB1140.mesh.count = 0; mapPanel1140(); barDraw1140(); document.body.classList.remove('nm1140on', 'tray1140') } catch (e) { } return r } }
setInterval(() => { try { if (typeof TY === 'undefined' || !TY.on) return; input1140(); mapBtn1140(); if (PB1140.map) { mapDraw1140(false); mapPanel1140() } } catch (e) { console.warn('10.14 tick', e) } }, 600);

// ---------- My Park quests ----------
Object.assign(TPL72, {
  tyBuild: { ic: '🏗', ev: 'tybuild', n: x => `Build ${x} things in My Park`, f: d => typeof d === 'number' && d > 0 ? d : 1 },
  tyGuests: { ic: '🎟', ev: 'tyguest', n: x => `Welcome ${x.toLocaleString()} visitors to My Park`, f: () => 1 },
  tyDays: { ic: '📅', ev: 'tyday', n: x => `Finish ${x} day${x > 1 ? 's' : ''} in My Park`, f: () => 1 },
  tySet: { ic: '🧩', ev: 'tyset', n: () => 'Place a Quick build in My Park', f: () => 1, goal: () => 1 },
  tyLink: { ic: '🛤', ev: 'tylink', n: () => 'Connect a ride to your paths in My Park', f: () => 1, goal: () => 1 }
});
// today's and this week's quests do not change on the day 10.14 arrives: the new ones join from the next day / week
{ const since = LS1140('since', null) || (() => { const o = { d: dayKey72(), w: weekKey72(), nd: DAILY72.length, nw: WEEKLY72.length }; SS1140('since', o); return o })();
  DAILY72.push(['tyBuild', 6], ['tyGuests', 60], ['tyLink', 0]); WEEKLY72.push(['tyBuild', 40], ['tyGuests', 600], ['tyDays', 5], ['tySet', 0]);
  const p0 = pickN72; pickN72 = function (pool, n, seedKey) {
    try {
      const s13 = LS1130('since', null), cut = (nd, d13) => { let m = nd; if (s13 && seedKey === d13 && (pool === DAILY72 ? s13.nd : s13.nw) > 0) m = Math.min(m, pool === DAILY72 ? s13.nd : s13.nw); return m };
      if (pool === DAILY72 && seedKey === 'd' + since.d && since.nd > 0) return p0(pool.slice(0, cut(since.nd, s13 ? 'd' + s13.d : '')), n, seedKey);
      if (pool === WEEKLY72 && seedKey === 'w' + since.w && since.nw > 0) return p0(pool.slice(0, cut(since.nw, s13 ? 'w' + s13.w : '')), n, seedKey);
    } catch (e) { }
    return p0.apply(this, arguments);
  } }
const tyCount1140 = () => !!(TY.park && TY.park.mode !== 'sandbox' && !TY.visit && !PB1140.col);
{ const b0 = tyBuild10; tyBuild10 = function (key, i, j, r, free) { const res = b0.apply(this, arguments); try { if (res && res.ok && !free && tyCount1140() && !PB1140.stroke) chProgress72('tybuild') } catch (e) { } return res } }
{ const e0 = earn10; earn10 = function (cat) { const r = e0.apply(this, arguments); try { if (cat === 'gate' && tyCount1140()) chProgress72('tyguest') } catch (e) { } return r } }
{ const d0 = endDay10; endDay10 = function () { const r = d0.apply(this, arguments); try { if (tyCount1140()) chProgress72('tyday') } catch (e) { } return r } }

// ---------- test hooks (only reachable inside the automated test harness) ----------
setTimeout(() => { if (window.__coasterDebug) window.__coasterDebug.v1140 = {
  route: id => { const o = TY.objById.get(id); const r = o && route1140(o); return r ? { n: r.tiles.length, cost: r.cost } : null }, connect: id => connect1140(TY.objById.get(id)),
  map: l => { mapSet1140(l); mapDraw1140(true); return { info: PB1140.info, worst: PB1140.worst, line: mapLine1140(), n: PB1140.mesh ? PB1140.mesh.count : 0 } },
  brush: (i, j, set, size, edge) => { Object.assign(PB1140.brush, { set: set || 'forest', size: size == null ? 1 : size, edge: edge !== false }); toolSet10({ k: 'brush1140' }); PB1140.stroke = null; IN10.paint = true; tyPath10(i, j, true, 0); IN10.paint = false; const n = PB1140.stroke ? PB1140.stroke.n : 0; brushEnd1140(); return n },
  qb: (id, i, j, r) => { toolSet10({ k: 'qb1140', key: id, r: r || 0 }); qbGhost1140(i, j); const g = { ...PB1140.qbG }; qbBuild1140(); return g },
  qbInfo: (id, i, j, r) => { const I = qbInfo1140(id, r || 0, i, j); return { cost: I.cost, why: I.why, need: I.need, join: I.join } },
  undoTop: () => { const t = PB10.undo[PB10.undo.length - 1]; return t ? { t: t.t, n: t.n, len: t.list ? t.list.length : 0 } : null }, undoN: () => PB10.undo.length,
  prem: () => Object.keys(PREM1140).map(k => ({ k, own: premOwned1140(k) })), state: () => ({ map: PB1140.map, brush: { ...PB1140.brush }, tool: TY.tool ? TY.tool.k : null })
} }, 0);
