// ==== 10.12 — easier to start, more reasons to come back =====================================================
// 1. ✨ QUICK START for the Track Builder: one screen with the three easiest ways to get a coaster: "Make one for me"
//    (style + size, uses the 10.0 generator, which only keeps coasters that pass the full ✓ Check), six classic layouts,
//    or draw it in Sketch Studio. Opens by itself the first time someone opens the builder (instead of the old welcome
//    card) and is always one tap away from the builder's top bar.
// 2. 🧭 NEXT-STEP COACH in the builder: three steps (make a track → test ride it → Rush it) with one button for the next
//    one, so a new builder always knows what to do. Goes away when all three are done or with ✕.
// 3. ⚡ RUSH IT in the builder: race your own coaster in Rush mode, straight from the builder (best times per design).
// 4. 🎯 GOAL TRACKER in My Park: the career goal you are on now is always on screen, with what to do in plain words,
//    progress, the cash prize and a "Show me" button that opens the right tool. Replaces the old pop-up tips.
// Nothing here changes the simulation, the builder engine or any save format: new settings live under coasterlab.v1120.*
const V1120 = { qsRun: null, coachHide: false, pgT: 0, pgK: '' };
const LS1120 = (k, d) => { try { const r = localStorage.getItem('coasterlab.v1120.' + k); return r == null ? d : JSON.parse(r) } catch (e) { return d } };
const SS1120 = (k, v_) => { try { localStorage.setItem('coasterlab.v1120.' + k, JSON.stringify(v_)) } catch (e) {} };
const esc1120 = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---- 1. Quick start ---------------------------------------------------------------------------------------------
const QSTY1120 = [['family', '🧸', 'Family', 'Gentle hills and turns'], ['looper', '➰', 'Looper', 'A big drop and a loop'], ['launch', '🚀', 'Launch', 'Rockets out of the station'], ['hyper', '⛰', 'Hyper', 'Tall hills, lots of airtime'], ['twister', '🌀', 'Twister', 'Twists, rolls and helixes'], ['any', '🎲', 'Surprise me', 'Any style']];
const QTPL1120 = ['family', 'looper', 'launch', 'hyper', 'twister', 'inverted', 'mega2'];
function qsTpls1120() { return QTPL1120.map(id => { const i = TEMPLATES.findIndex(t => t.id === id); return i < 0 ? null : [i, TEMPLATES[i]] }).filter(Boolean).slice(0, 6) }
function qsOpen1120() {
  if (!editing || !B8.on) return; if (B8.mode !== 'build') { try { b8Build() } catch (e) {} } SS1120('qs', 1);
  let el = document.getElementById('qs1120'); if (!el) { el = document.createElement('div'); el.id = 'qs1120'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Quick start'); document.body.appendChild(el); el.addEventListener('click', qsClick1120) }
  if (!V1120.qsSty) V1120.qsSty = 'family'; if (!V1120.qsSize) V1120.qsSize = 'm'; qsRender1120(); el.hidden = false; requestAnimationFrame(() => el.classList.add('in'));
}
function qsClose1120() { const el = document.getElementById('qs1120'); if (!el) return; el.classList.remove('in'); el.hidden = true; if (GEN10.run && V1120.qsRun) GEN10.run.stop = true; clearInterval(V1120.qsTick); V1120.qsTick = 0 }
function qsRender1120() {
  const el = document.getElementById('qs1120'); if (!el) return; const R = GEN10.run, mine = V1120.qsRun, res = mine ? GEN10.res : [];
  const sty = QSTY1120.map(q => `<button class="qsT${V1120.qsSty === q[0] ? ' on' : ''}" data-qs="sty" data-v="${q[0]}"><i>${q[1]}</i><b>${q[2]}</b><small>${q[3]}</small></button>`).join('');
  const size = [['s', 'Small'], ['m', 'Medium'], ['l', 'Big']].map(q => `<button class="${V1120.qsSize === q[0] ? 'on' : ''}" data-qs="size" data-v="${q[0]}">${q[1]}</button>`).join('');
  const busy = !!(R && mine), pct = busy ? Math.round(((R.n + R.f) / 8) * 100) : 0;
  const cards = res.map((e, i) => { const s_ = (GSTY10.find(q => q[0] === e.style) || GSTY10[6]); return `<div class="qsR"><i>${s_[1]}</i><div><b>${s_[2]} coaster #${i + 1}</b><small>${fL(e.m.h)} tall · ${fV(e.m.vmax)} · ${e.m.inv ? e.m.inv + ' inversion' + (e.m.inv > 1 ? 's' : '') + ' · ' : ''}${e.m.air.toFixed(1)} s airtime</small></div><button class="btn primary" data-qs="use" data-v="${i}">Use this</button></div>` }).join('');
  const tpl = qsTpls1120().map(([i, t]) => `<button class="qsT tpl" data-qs="tpl" data-v="${i}"><i>${t.ic}</i><b>${esc1120(t.name.replace(/ \(.*\)$/, ''))}</b><small>${esc1120(t.desc)}</small></button>`).join('');
  el.innerHTML = `<div class="qsBox panel"><button class="qsX" data-qs="close" aria-label="Close">✕</button>
<h2>✨ Make a coaster in seconds</h2><p class="qsSub">Pick a starting point. You can change every piece afterwards, and ↶ Undo always takes you back.</p>
<h3>🎲 Make one for me</h3><div class="qsGrid">${sty}</div>
<div class="qsRow"><div class="qsSeg" role="group" aria-label="Size">${size}</div>${busy ? `<button class="btn" data-qs="stop">■ Stop</button>` : `<button class="btn primary qsGo" data-qs="gen">🎲 ${res.length ? 'Make more' : 'Make my coaster'}</button>`}</div>
${busy ? `<div class="qsProg"><i style="width:${pct}%"></i></div><p class="qsNote">Building and safety-checking coasters… ${res.length ? res.length + ' ready' : 'the first takes a few seconds'}</p>` : ''}
${cards ? `<div class="qsRes">${cards}</div>` : (!busy && mine && GEN10.last && !GEN10.last.found && !GEN10.last.stopped ? '<p class="qsNote">None passed the safety check that time. Try again: every try is different.</p>' : '')}
<h3>📐 Start from a classic</h3><div class="qsGrid">${tpl}</div>
<div class="qsMore"><button class="btn" data-qs="draw">✍️ Draw it myself</button><button class="btn" data-qs="scratch">🧱 Piece by piece</button><button class="btn" data-qs="close">Keep my track</button></div></div>`;
}
async function qsClick1120(ev) {
  const b = ev.target.closest('[data-qs]'); if (!b) { if (ev.target.id === 'qs1120') qsClose1120(); return } const a = b.dataset.qs, v_ = b.dataset.v;
  if (a === 'close') return qsClose1120();
  if (a === 'sty') { V1120.qsSty = v_; return qsRender1120() } if (a === 'size') { V1120.qsSize = v_; return qsRender1120() }
  if (a === 'stop') { if (GEN10.run) GEN10.run.stop = true; return }
  if (a === 'gen') { if (GEN10.run) return; GEN10.style = V1120.qsSty; GEN10.size = V1120.qsSize; V1120.qsRun = true; clearInterval(V1120.qsTick); V1120.qsTick = setInterval(qsRender1120, 400); const p = genGo10(); qsRender1120(); try { await p } finally { clearInterval(V1120.qsTick); V1120.qsTick = 0; qsRender1120() } return }
  if (a === 'use') { const i = +v_; if (!GEN10.res[i]) return; qsClose1120(); genPreview10(i); if (B8.pv) b8Apply(true); fitAll(); say('🎢 Your new coaster is ready. Test ride it, or tap any piece to change it'); coachOn1120(); return }
  if (a === 'tpl') { qsClose1120(); await b8BpAct('new', { dataset: { v: v_ } }); coachOn1120(); return }
  if (a === 'draw') { qsClose1120(); const s_ = document.querySelector('#b8Dock [data-b8="sketch85"]'); if (s_) s_.click(); else say('Sketch Studio is in the builder’s bottom bar'); coachOn1120(); return }
  if (a === 'scratch') { qsClose1120(); await b8BpAct('blank', { dataset: {} }); coachOn1120(); return }
}
// the first time the builder opens, show Quick start instead of the old welcome card
{ const f0 = b8Welcome; b8Welcome = function () { if (!LS1120('qs', 0) && B8.on) { try { SS80('bWelcome', 1) } catch (e) {} setTimeout(qsOpen1120, 250); return } return f0.apply(this, arguments) } }
addEventListener('keydown', e => { if (e.key === 'Escape') { const el = document.getElementById('qs1120'); if (el && !el.hidden) { e.preventDefault(); e.stopImmediatePropagation(); qsClose1120() } } }, true);

// ---- 2 + 3. Builder top bar: ✨ Quick start and ⚡ Rush it; the next-step coach -------------------------------------------------
function rushMine1120go() {
  if (typeof rushStart1110 !== 'function') return; if (!B8.on) return;
  if (B8.mode !== 'play') { b8Play(); if (B8.mode !== 'play' || !bTest) return }
  setTimeout(() => { if (B8.mode === 'play' && bTest && cur === CI) rushStart1110(CI) }, 60);
}
{ const f0 = b8TopR; b8TopR = function () { f0.apply(this, arguments); try {
  const t = $('#b8Top'); if (!t) return; const seg = t.querySelector('.b8seg'); if (seg && !seg.querySelector('[data-ru1120]')) seg.insertAdjacentHTML('beforeend', `<button data-ru1120="go" class="ru1120b" title="Race your coaster in Rush mode">⚡ <span>Rush it</span></button>`);
  if (B8.mode === 'build' && !t.querySelector('[data-qs1120]')) { const h = t.querySelector('[data-b8="help"]'); const btn = `<button class="b8i qs1120b" data-qs1120="open" title="Quick start: make a coaster in seconds"><i>✨</i><span>Quick start</span></button>`; if (h) h.insertAdjacentHTML('beforebegin', btn); else t.insertAdjacentHTML('beforeend', btn) }
} catch (e) { console.warn('10.12 builder bar', e) } } }
document.addEventListener('click', e => { const r = e.target.closest('[data-ru1120]'); if (r) { e.preventDefault(); rushMine1120go(); return } const q = e.target.closest('[data-qs1120]'); if (q) { e.preventDefault(); qsOpen1120(); return } const c = e.target.closest('[data-co1120]'); if (c) { e.preventDefault(); coachAct1120(c.dataset.co1120) } });
// coach: three steps, each checked from the builder's own state
function coachOn1120() { if (LS1120('coach', '') === 'x') return; SS1120('coach', 'on'); V1120.coachHide = false; coachDraw1120() }
function coachSteps1120() {
  const c = (() => { try { return b8Counts80() } catch (e) { return { crit: 1 } } })(), ok = typeof D !== 'undefined' && D && D.els && D.els.length >= 4 && !c.crit && BR_ && !BR_.g.bad;
  const h = (() => { try { return dHash80() } catch (e) { return '' } })(), tested = ok && !!B8.tested && B8.tested === h, k = typeof rushHash1120 === 'function' ? 'custom:' + rushHash1120() : '', R = k && typeof RUS !== 'undefined' ? RUS.rides[k] : null;
  return [['Make a track', ok], ['Test ride it', tested], ['Rush it for a ★', !!(R && R.st >= 1)]];
}
function coachDraw1120() {
  let el = document.getElementById('co1120'); const on = LS1120('coach', '') === 'on' && !V1120.coachHide && B8.on && (editing || (B8.mode === 'play' && bTest && cur === CI)) && !(typeof RU !== 'undefined' && RU.on) && !B8.pv && !(document.getElementById('qs1120') && !document.getElementById('qs1120').hidden);
  if (!on) { if (el) el.hidden = true; return }
  const st = coachSteps1120(), n = st.findIndex(x => !x[1]); if (n < 0) { SS1120('coach', 'done'); if (el) el.hidden = true; say('🎉 You built it, rode it and raced it. Nice work!'); try { if (fxOn) confettiSmall() } catch (e) {} return }
  if (!el) { el = document.createElement('div'); el.id = 'co1120'; el.className = 'panel'; el.setAttribute('role', 'status'); document.body.appendChild(el) }
  const btn = n === 0 ? `<button class="btn" data-co1120="qs">✨ Quick start</button>` : n === 1 ? `<button class="btn primary" data-co1120="play">▶ Test ride</button>` : `<button class="btn primary" data-co1120="rush">⚡ Rush it</button>`;
  const tip = n === 0 ? 'Add pieces or use Quick start until it says ✓ Ready to ride.' : n === 1 ? 'Ride your coaster to see how it feels.' : 'Race your coaster: boost, brake before the red gates, beat the times.';
  const h = `<div class="coS">${st.map((x, i) => `<span class="${x[1] ? 'ok' : i === n ? 'now' : ''}"><i>${x[1] ? '✓' : i + 1}</i>${x[0]}</span>`).join('')}</div><div class="coR"><small>${tip}</small>${btn}<button class="coX" data-co1120="x" aria-label="Hide these steps">✕</button></div>`;
  if (el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h } el.hidden = false; el.classList.toggle('play', !editing);
}
function coachAct1120(a) { if (a === 'x') { SS1120('coach', 'x'); coachDraw1120(); return } if (a === 'qs') return qsOpen1120(); if (a === 'play') { b8Play(); coachDraw1120(); return } if (a === 'rush') return rushMine1120go() }
setInterval(() => { try { if (B8.on && (editing || bTest)) coachDraw1120(); else { const el = document.getElementById('co1120'); if (el && !el.hidden) el.hidden = true } } catch (e) {} }, 500);
// someone who opens the builder for the very first time gets the coach too
{ const f0 = openEditor; openEditor = function () { const r = f0.apply(this, arguments); try { if (!LS1120('coach', '') && !LS1120('qs', 0)) SS1120('coach', 'on') } catch (e) {} return r } }

// ---- 4. My Park goal tracker ------------------------------------------------------------------------------------------
// One card for the goal you are on (the same 14 career goals and prizes as the Office's Goals tab), with progress and a
// button that opens the right tool. It never pays anything itself: goals10() still decides when a goal is reached.
const coasterN1120 = () => TY.park.objs.filter(o => o.k[1] === ':' && o.rt && o.rt.linked).length;
function pgGoal1120() {
  const P_ = TY.park; if (!P_ || P_.mode !== 'career' || TY.visit) return null; const g = GOALS10.find(x => !P_.goals[x[0]]); if (!g) return null;
  const [id, name, desc, cash] = g, G = TY.guests.length, out = { id, name, desc, cash, prog: null, line: desc, btn: null };
  const cat = (v_, l) => ({ l, a: 'cat:' + v_ });
  if (id === 'g1') { const r = P_.objs.find(o => o.rt && o.rt.slots), lk = r && P_.objs.some(o => o.rt && o.rt.slots && o.rt.linked); out.prog = [r ? (lk ? 2 : 1) : 0, 2];
    if (!r) { out.line = 'Pick a ride in 🎠 Rides, then tap the ground to place it.'; out.btn = cat('flat', '🎠 Open Rides') } else { out.line = 'Visitors only walk on paths. Drag a path from the entrance to your ride’s entrance.'; out.btn = { l: '🛤 Draw a path', a: 'path:' + r.id } } }
  else if (id === 'g2') { out.prog = [G, 15]; if (P_.open === false) { out.line = 'Your park is closed. Open the gate in the Office so visitors can come in.'; out.btn = { l: '🏢 Office', a: 'hq:home' } } else { out.line = 'Visitors are on their way. Speed up time to fill the park faster.'; out.btn = P_.speed < 2 ? { l: '⏩ Speed up', a: 'sp:2' } : null } }
  else if (id === 'g3') { const n = ['food', 'drink'].filter(k => P_.objs.some(o => CAT10[o.k] && CAT10[o.k].sells === k && o.rt && o.rt.linked)).length; out.prog = [n, 2]; out.line = 'Hungry, thirsty visitors go home. Put a 🍔 food stall and a 🥤 drinks stand next to a path.'; out.btn = cat('shop', '🍔 Open Shops') }
  else if (id === 'g4') { out.line = 'Coasters pull the biggest crowds. Pick one in 🎢 Coasters and connect it with a path.'; out.btn = cat('coaster', '🎢 Open Coasters') }
  else if (id === 'g5') { const L_ = ledSum10(P_.led); out.line = 'Earn more than you spend before the park closes. Today so far: ' + (L_.profit >= 0 ? '+' : '−') + money10(Math.abs(L_.profit)).replace('−', '') + '.'; out.btn = { l: '📊 See the books', a: 'hq:money' } }
  else if (id === 'g6') { out.prog = [G, 60]; out.line = 'More rides and shops bring more visitors, and so does a better rating.'; out.btn = cat('flat', '🎠 Open Rides') }
  else if (id === 'g7' || id === 'g12') { const need = id === 'g7' ? 60 : 80; out.prog = [Math.round(P_.rating), need]; out.line = 'Visitors rate rides, food, clean paths and scenery. The Advisor in the Office says what to fix first.'; out.btn = { l: '🧭 Ask the Advisor', a: 'hq:home' } }
  else if (id === 'g8') { out.prog = [Math.max(0, landCount10(P_) - 8), 2]; out.line = 'Tap a yellow plot next to your park to buy it.'; out.btn = cat('land', '🏞 Buy land') }
  else if (id === 'g9') { out.prog = [coasterN1120(), 3]; out.line = 'Three coasters running, each connected to a path.'; out.btn = cat('coaster', '🎢 Open Coasters') }
  else if (id === 'g10') { const best = P_.hist.reduce((a, h) => Math.max(a, h.inc || 0), 0); out.prog = [Math.round(best), 8000]; out.line = 'Your best day so far: ' + money10(best) + ' earned. Bigger crowds and fair prices get you there.'; out.btn = { l: '📊 See the books', a: 'hq:money' } }
  else if (id === 'g11') { out.prog = [G, 150]; out.line = 'A big park with lots to do keeps visitors coming.'; out.btn = cat('flat', '🎠 Open Rides') }
  else if (id === 'g13') { out.line = 'Build one of the giant coasters: Thunder Comet or Nova Giant.'; out.btn = cat('coaster', '🎢 Open Coasters') }
  else if (id === 'g14') { out.prog = [Math.round(P_.money), 100000]; out.line = 'Save up: keep the park busy and the costs down.'; out.btn = { l: '📊 See the books', a: 'hq:money' } }
  out.n = GOALS10.indexOf(g) + 1; return out;
}
function pgAct1120(a) {
  const [k, v_] = a.split(':'), click = sel => { const b = document.querySelector(sel); if (b) b.click() };
  if (k === 'cat') { if (TY.ui.cat !== v_) click(`#tyBar [data-ty="cat"][data-v="${v_}"]`); return }
  if (k === 'path') { if (TY.ui.cat !== 'path') click('#tyBar [data-ty="cat"][data-v="path"]'); const o = TY.objById.get(+v_); if (o) { const w = o.rt && o.rt.xf || objWorld10(o); camFocus10(w.x, w.z, Math.min(camT10.dist, 60)) } return }
  if (k === 'sp') { click(`#tyTop .tySpd [data-v="${v_}"]`); return }
  if (k === 'hq') { click(v_ === 'home' ? '#tyRate' : v_ === 'money' ? '#tyMoney' : '#tyMenuB'); return }
  if (k === 'goals') { click('#tySide [data-ty="hq:goals"]') }
}
function pgDraw1120() {
  const root = document.getElementById('ty10'); if (!root || !TY.on) return; let el = document.getElementById('pg1120');
  const pk = document.getElementById('pk72'), dayOpen = !document.getElementById('tyDay').hidden, phoneCard = innerWidth < 700 && TY.sel;
  const g = !TY.pov && !dayOpen && !(pk && !pk.hidden) && !phoneCard ? pgGoal1120() : null; document.body.classList.toggle('pg1120on', !!(TY.park && TY.park.mode === 'career' && !TY.visit));
  if (!g) { if (el) el.hidden = true; return }
  if (!el) { el = document.createElement('div'); el.id = 'pg1120'; el.className = 'panel'; el.setAttribute('role', 'status'); root.appendChild(el); el.addEventListener('click', e => { const b = e.target.closest('[data-pg]'); if (!b) return; const a = b.dataset.pg; if (a === 'min') { const m = !LS1120('pgMin', false); SS1120('pgMin', m); V1120.pgK = ''; pgDraw1120(); return } pgAct1120(a) }) }
  const min = LS1120('pgMin', false), pr = g.prog ? Math.max(0, Math.min(1, g.prog[0] / g.prog[1])) : null, cnt = g.prog ? (g.prog[1] >= 1000 ? money10(g.prog[0]) + ' / ' + money10(g.prog[1]) : g.prog[0] + ' / ' + g.prog[1]) : '';
  const h = min ? `<button class="pgMin" data-pg="min" aria-label="Show the goal"><i>🎯</i><b>${esc1120(g.name)}</b>${pr != null ? `<em><s style="width:${(pr * 100).toFixed(0)}%"></s></em>` : ''}</button>`
    : `<div class="pgH"><small>🎯 Goal ${g.n} of ${GOALS10.length}</small><span class="pgCash">🏆 ${money10(g.cash)}</span><button class="pgX" data-pg="min" aria-label="Make smaller">–</button></div><b class="pgN">${esc1120(g.name)}</b><p>${esc1120(g.line)}</p>${pr != null ? `<div class="pgBar"><i style="width:${(pr * 100).toFixed(1)}%"></i><span>${cnt}</span></div>` : ''}<div class="pgB">${g.btn ? `<button class="btn primary" data-pg="${g.btn.a}">${g.btn.l}</button>` : ''}<button class="btn" data-pg="goals:">All goals</button></div>`;
  if (V1120.pgK !== g.id && V1120.pgK) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop') } V1120.pgK = g.id;
  if (el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h } el.classList.toggle('min', !!min); el.hidden = false;
}
setInterval(() => { try { if (typeof TY !== 'undefined' && TY.on) pgDraw1120() } catch (e) { console.warn('10.12 goals', e) } }, 500);

setTimeout(() => { if (window.__coasterDebug) window.__coasterDebug.v1120 = { qsOpen: qsOpen1120, qsClose: qsClose1120, qs: () => { const el = document.getElementById('qs1120'); return { open: !!(el && !el.hidden), run: !!GEN10.run, res: GEN10.res.length, html: el ? el.textContent.slice(0, 200) : '' } }, coach: () => ({ st: coachSteps1120(), vis: !!(document.getElementById('co1120') && !document.getElementById('co1120').hidden), mode: LS1120('coach', '') }), coachOn: coachOn1120, rushMine: rushMine1120go, pg: () => { const g = pgGoal1120(); const el = document.getElementById('pg1120'); return { g: g && { id: g.id, prog: g.prog, btn: g.btn }, vis: !!(el && !el.hidden), text: el ? el.textContent : '' } }, pgAct: pgAct1120 }; }, 0);

// ---- 10.12 low-end: one more smooth-mode step for very weak computers (drawing at 0.7x, no shadows). It only comes
// after every other step has been tried and the game is still under 50 frames a second, so faster devices never see it.
setTimeout(() => { try { if (typeof PTL102 !== 'undefined' && !PTL102.some(x => x.pr === .7)) PTL102.push({ n: 'Sharpness 0.7×, no shadows', glow: 2, fx: .25, sh2: 1, pr: .7, shs: 512, sh0: 1 }) } catch (e) { } }, 0);
