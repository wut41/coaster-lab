// =====================================================================================================================
// ---- COASTER SANDBOX 10.16 — TRACK BUILDER: LESSONS AND PIECE SEARCH
// 🎓 Lessons: five guided builds (Family, Looper, Hyper, Launch, Twister). Each step names one real piece, shows you
// where it is in the piece library (it glows), and checks your track after you place it. "Do it for me" places it with
// the lesson's own settings. The last step is a test ride. Finished lessons get a ✓.
// 🔎 Piece search: type in the piece library to find any piece by name ("loop", "brake", "helix").
// All text here is written by the game; nothing from a player or a save is put into the page without escaping.
// =====================================================================================================================
const LS1160K = 'coasterlab.v1160.lessons';
const lsGet1160 = () => { try { const v = JSON.parse(localStorage.getItem(LS1160K) || '{}'); return v && typeof v === 'object' ? v : {} } catch (e) { return {} } };
const lsPut1160 = v => { try { localStorage.setItem(LS1160K, JSON.stringify(v)) } catch (e) { } };
// why each kind of piece is there, in plain words
const WHY1160 = {
  lift: 'The chain lift drags the train up. Every bit of speed on the ride comes from this height, so it goes first.',
  launch: 'Instead of a lift, motors fire the train out of the station. Faster launch = bigger hills later.',
  drop: 'The first drop turns height into speed. Steeper = more stomach-flip.',
  turn: 'Turns bring the track back towards the station. The game banks them for you so riders lean in nicely.',
  hill: 'A gentle hill keeps the ride fun without being scary. Good for the little ones.',
  airtime: 'An airtime hill is pointy on top, so riders float out of their seats for a second.',
  loop: 'A loop flips riders upside down. It needs plenty of speed, which is why it comes right after the big drop.',
  zerog: 'A zero-G roll twists riders upside down slowly while they float. Smooth and weird in the best way.',
  corkscrew: 'A corkscrew rolls riders a full 360° while the track keeps moving forwards.',
  helix: 'A helix spirals around and around. Riders get pushed into their seats, and it uses up the last of the speed.'
};
const LESSONS1160 = [
  { id: 'family', ic: '🧸', n: 'Family coaster', d: 'Lift, drop, two turns and a bunny hill. The best first build.', lv: 'Easy' },
  { id: 'looper', ic: '➰', n: 'Classic looper', d: 'A big drop into a vertical loop, then airtime.', lv: 'Easy' },
  { id: 'hyper', ic: '🎢', n: 'Hyper coaster', d: 'A huge lift and giant airtime hills. No loops, all float.', lv: 'Medium' },
  { id: 'launch', ic: '🚀', n: 'Launch coaster', d: 'No lift hill: motors fire you up a steep top hat.', lv: 'Medium' },
  { id: 'twister', ic: '🔁', n: 'Twister', d: 'Zero-G roll, corkscrew and a helix finale.', lv: 'Hard' }
];
const L1160 = { on: null, step: 0, base: 0, shown: false, hl: null };
function lessonTpl1160(id) { const t = TEMPLATES.find(x => x.id === id); return t ? t.els : null }
function lessonSteps1160(id) {
  const els = lessonTpl1160(id); if (!els) return [];
  const out = els.slice(1).map(([t, p]) => ({ t, p, name: pieceName1160(t, p) }));
  out.push({ t: '_ride', name: 'Test ride' }); return out;
}
function pieceName1160(t, p) {
  if (t === 'turn') return (p.ang >= 170 ? 'U-turn' : p.dir === 'L' ? 'Left turn' : 'Right turn') + (p.ang >= 170 ? (p.dir === 'L' ? ' (left)' : ' (right)') : '');
  if (t === 'lift') return p.chain === 0 ? 'Top hat (no chain)' : 'Chain lift hill';
  if (t === 'drop') return 'Drop';
  return { hill: 'Rounded hill', airtime: 'Airtime hill', loop: 'Vertical loop', zerog: 'Zero-G roll', corkscrew: 'Corkscrew', helix: 'Helix', launch: 'Launch' }[t] || t;
}
// where a piece type lives in the library: [category, index] (the first plain piece of that type)
function libFind1160(t, p) {
  let best = null;
  for (const c of LIB80) { if (!c[3]) continue; c[3].forEach((it, i) => { const tt = it.t || (it.els && it.els.length === 1 ? it.els[0][0] : null); if (tt !== t || best && best.score >= 2) return; let sc = 1; const o = it.o || (it.els ? it.els[0][1] : {}) || {};
    if (t === 'turn') { const u = (p.ang || 90) >= 170; if (u === ((o.ang || 90) >= 170)) sc++; if (!u && o.dir === p.dir) sc++ ; if (o.bank === 'set') sc -= 1 } else if (!it.o) sc++;
    if (!best || sc > best.score) best = { cat: c[0], i, score: sc } }) }
  return best;
}
const lessonNow1160 = () => { if (!L1160.on) return null; const s = lessonSteps1160(L1160.on); return s[L1160.step] ? { s, st: s[L1160.step] } : null };
// is step k done? piece steps look at the piece in the right place; the last step needs a test ride of this exact track
function stepDone1160(k) {
  const s = lessonSteps1160(L1160.on), st = s[k]; if (!st || typeof D === 'undefined' || !D || !D.els) return false;
  if (st.t === '_ride') { const c = (() => { try { return b8Counts80() } catch (e) { return { crit: 1 } } })(); return !c.crit && BR_ && BR_.g && !BR_.g.bad && !!B8.tested && B8.tested === dHash80() }
  const e = D.els[k + 1]; return !!e && e.t === st.t;
}
function lessonSync1160() {
  if (!L1160.on) return; const s = lessonSteps1160(L1160.on); let k = 0; while (k < s.length && stepDone1160(k)) k++;
  if (k >= s.length) { lessonFinish1160(); return }
  if (k !== L1160.step) { L1160.step = k; hlClear1160() }
}
async function lessonStart1160(id) {
  const els = lessonTpl1160(id); if (!els) return; lessonListClose1160();
  if (!B8.on) { say('Open the Track Builder first'); return }
  if (B8.mode === 'play') b8Build();
  const tp = TEMPLATES.find(x => x.id === 'blank'); if (!tp) return;
  try { await b8BpAct('blank', { dataset: {} }) } catch (e) { console.warn('10.16 lesson start', e) }
  if (!D || !D.els || D.els.length !== 1 || D.els[0].t !== 'station') { say('Lesson cancelled: your coaster was kept'); return }
  // the lesson's station stands where the finished coaster fits (same spot as the template)
  try { const sp = els[0][1] || {}; if (Object.keys(sp).length) { b8Begin('Placed the station', () => { D.els[0] = mkEl('station', JSON.parse(JSON.stringify(sp))) }, 0, 1); b8Apply(true) } } catch (e) { console.warn('10.16 lesson station', e) }
  L1160.on = id; L1160.step = 0; L1160.shown = true; try { if (typeof fitAll === 'function') fitAll() } catch (e) { }
  try { if (typeof V1120 !== 'undefined') V1120.coachHide = true } catch (e) { }
  say('🎓 ' + (LESSONS1160.find(l => l.id === id) || {}).n + ': follow the steps at the bottom'); lessonDraw1160();
}
function lessonStop1160(msg) { L1160.on = null; hlClear1160(); lessonDraw1160(); if (msg) say(msg) }
function lessonFinish1160() {
  const id = L1160.on, l = LESSONS1160.find(x => x.id === id); const v = lsGet1160(); v[id] = 1; lsPut1160(v);
  L1160.on = null; hlClear1160(); lessonDraw1160(); say('🎉 Lesson done: ' + (l ? l.n : '') + '! Change anything you like, it is your coaster now');
  try { if (fxOn) confettiSmall() } catch (e) { }
}
// the glow on the piece in the library
function hlClear1160() { document.querySelectorAll('.ls1160hl').forEach(e => e.classList.remove('ls1160hl')); L1160.hl = null }
function lessonShow1160() {
  const n = lessonNow1160(); if (!n) return; const st = n.st;
  if (st.t === '_ride') { b8Play(); return }
  const f = libFind1160(st.t, st.p); if (!f) { lessonDo1160(); return }
  if (!catVis10(f.cat)) { say('That piece comes with Intermediate mode, so I placed it for you'); lessonDo1160(); return }
  if (B8.pv) b8Apply(true); try { bSel = -1; B8.selB = -1 } catch (e) { }
  B8.lib = f.cat; B8.pick10 = tabOf10(f.cat); B8.lastLib10 = f.cat; B8.libOpen = true; b8Render(true);
  setTimeout(() => { const b = document.querySelector(`#b8Lib [data-cat10="${f.cat}"][data-b8it="${f.i}"]`) || document.querySelector(`#b8Lib [data-b8it="${f.i}"]`); if (!b) return; hlClear1160(); b.classList.add('ls1160hl'); L1160.hl = b; try { b.scrollIntoView({ block: 'center', behavior: 'smooth' }) } catch (e) { } }, 60);
}
// place the step's piece at the end of the track with the lesson's own settings
function lessonDo1160() {
  const n = lessonNow1160(); if (!n) return; const st = n.st; if (st.t === '_ride') { b8Play(); return }
  if (bPv) { say('Finish the repair preview first'); return } if (B8.pv) b8Apply(true); if (bPend) confirmPend();
  // anything after where this piece should go was not part of the lesson: keep the track up to this step
  const at = L1160.step + 1;
  const ok = b8Begin('Added ' + st.name.toLowerCase(), () => { if (D.els.length > at && D.els[at].t !== st.t) D.els.splice(at); if (D.els.length > at) D.els[at] = mkEl(st.t, JSON.parse(JSON.stringify(st.p))); else D.els.push(mkEl(st.t, JSON.parse(JSON.stringify(st.p)))) }, at, 1);
  if (ok !== false) b8Apply(true); hlClear1160(); setTimeout(lessonDraw1160, 30);
}
// a placed piece of the right type with different settings can be set back to the lesson's settings
function lessonReset1160() {
  const n = lessonNow1160(); if (!n) return; const s = n.s; if (B8.pv) b8Apply(true);
  b8Begin('Used the lesson settings', () => { for (let k = 0; k < s.length; k++) { const st = s[k]; if (st.t === '_ride') break; if (D.els[k + 1] && D.els[k + 1].t === st.t) D.els[k + 1] = mkEl(st.t, JSON.parse(JSON.stringify(st.p))) } }, 1, Math.max(1, D.els.length - 1));
  b8Apply(true); setTimeout(lessonDraw1160, 30);
}
function lessonDraw1160() {
  let el = document.getElementById('ls1160');
  if (L1160.on) lessonSync1160();
  const vis = !!L1160.on && B8.on && (typeof editing === 'undefined' || editing || (B8.mode === 'play' && bTest)) && !(document.getElementById('qs1120') && !document.getElementById('qs1120').hidden);
  document.body.classList.toggle('ls1160on', vis);
  if (!vis) { if (el) el.hidden = true; return }
  const n = lessonNow1160(); if (!n) { if (el) el.hidden = true; return }
  const l = LESSONS1160.find(x => x.id === L1160.on), st = n.st, k = L1160.step, tot = n.s.length;
  if (!el) { el = document.createElement('div'); el.id = 'ls1160'; el.className = 'panel'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el);
    el.addEventListener('click', e => { const b = e.target.closest('[data-ls1160]'); if (!b) return; e.preventDefault(); const a = b.dataset.ls1160; if (a === 'show') lessonShow1160(); else if (a === 'do') lessonDo1160(); else if (a === 'x') lessonStop1160('Lesson closed. Your track stays as it is'); else if (a === 'reset') lessonReset1160(); else if (a === 'build') { b8Build() } }) }
  let txt, btns;
  const c = (() => { try { return b8Counts80() } catch (e) { return { crit: 0 } } })();
  if (st.t === '_ride') {
    const bad = c.crit || !BR_ || !BR_.g || BR_.g.bad, play = B8.mode === 'play';
    txt = bad ? 'Something on the track needs fixing before it can run. The lesson settings are tested and always work.' : play ? 'Enjoy the ride! When the train is back in the station, the lesson is done.' : 'The track is finished: it goes back to the station by itself. Now ride it!';
    btns = bad ? `<button class="btn primary" data-ls1160="reset">🔧 Use lesson settings</button>` : play ? '' : `<button class="btn primary" data-ls1160="show">▶ Test ride</button>`;
  } else {
    const placed = D.els[k + 1], wrong = placed && placed.t !== st.t;
    txt = `<b>Add: ${esc(st.name)}.</b> ${esc(WHY1160[st.t] || '')}` + (wrong ? ' <em>That spot has a different piece now: Do it for me swaps it.</em>' : '');
    btns = `<button class="btn" data-ls1160="show">👀 Show me</button><button class="btn primary" data-ls1160="do">✨ Do it for me</button>`;
  }
  const dots = n.s.map((x, i) => `<i class="${i < k ? 'ok' : i === k ? 'now' : ''}" title="${esc(x.name)}"></i>`).join('');
  const h = `<div class="lsH"><span class="lsT">${l.ic} ${esc(l.n)} · step ${k + 1} of ${tot}</span><span class="lsD">${dots}</span><button class="coX" data-ls1160="x" aria-label="Close the lesson">✕</button></div><p class="lsP">${txt}</p><div class="lsB">${btns}</div>`;
  if (el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h } el.dataset.step = st.t; el.hidden = false; el.classList.toggle('play', B8.mode === 'play');
}
setInterval(() => { try { if (L1160.on || (document.getElementById('ls1160') && !document.getElementById('ls1160').hidden)) lessonDraw1160() } catch (e) { } }, 400);
// the 10.12 next-step coach steps aside while a lesson runs
{ const f0 = coachDraw1120; coachDraw1120 = function () { if (L1160.on) { const el = document.getElementById('co1120'); if (el) el.hidden = true; return } return f0.apply(this, arguments) } }
// when a piece from the library is placed, the glow moves on
{ const f0 = b8Apply; b8Apply = function () { const r = f0.apply(this, arguments); if (L1160.on) { hlClear1160(); setTimeout(lessonDraw1160, 20) } return r } }

// ---- the lesson list
function lessonListOpen1160() {
  let el = document.getElementById('lsL1160'); const done = lsGet1160();
  if (!el) { el = document.createElement('div'); el.id = 'lsL1160'; el.className = 'panel'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Coaster lessons'); document.body.appendChild(el);
    el.addEventListener('click', e => { const b = e.target.closest('[data-lsl1160]'); if (!b) { if (e.target === el) lessonListClose1160(); return } e.preventDefault(); const a = b.dataset.lsl1160; if (a === 'x') lessonListClose1160(); else lessonStart1160(a) }) }
  el.innerHTML = `<div class="lsLc"><div class="lsLh"><b>🎓 Learn to build</b><button class="coX" data-lsl1160="x" aria-label="Close">✕</button></div><p class="lsLn">Pick a coaster. I show you each piece, you place it (or tap Do it for me), then you ride it. If your current coaster has changes, you get to keep it first.</p>
  <div class="lsLg">${LESSONS1160.map(l => { const s = lessonSteps1160(l.id); return `<button class="lsLi${done[l.id] ? ' done' : ''}" data-lsl1160="${l.id}"><span class="lsLic">${l.ic}</span><b>${esc(l.n)}${done[l.id] ? ' <em>✓</em>' : ''}</b><small>${esc(l.d)}</small><span class="lsLm">${esc(l.lv)} · ${s.length} steps</span></button>` }).join('')}</div></div>`;
  el.hidden = false; const f = el.querySelector('[data-lsl1160]:not([data-lsl1160="x"])'); if (f) try { f.focus() } catch (e) { }
}
function lessonListClose1160() { const el = document.getElementById('lsL1160'); if (el) el.hidden = true }
addEventListener('keydown', e => { if (e.key !== 'Escape') return; const el = document.getElementById('lsL1160'); if (el && !el.hidden) { e.preventDefault(); e.stopImmediatePropagation(); lessonListClose1160() } }, true);
// top bar button, beside Quick start
{ const f0 = b8TopR; b8TopR = function () { f0.apply(this, arguments); try {
  const t = $('#b8Top'); if (!t || B8.mode !== 'build' || t.querySelector('[data-lsb1160]')) return;
  const q = t.querySelector('[data-qs1120]') || t.querySelector('[data-b8="help"]'); const btn = `<button class="b8i ls1160b" data-lsb1160="1" title="Lessons: build a coaster step by step"><i>🎓</i><span>Lessons</span></button>`;
  if (q) q.insertAdjacentHTML('afterend', btn); else t.insertAdjacentHTML('beforeend', btn);
} catch (e) { console.warn('10.16 lessons button', e) } } }
document.addEventListener('click', e => { const b = e.target.closest('[data-lsb1160]'); if (b) { e.preventDefault(); lessonListOpen1160() } });
// Quick start gets a "learn" card too
{ const f0 = typeof qsOpen1120 === 'function' ? qsOpen1120 : null; if (f0) qsOpen1120 = function () { const r = f0.apply(this, arguments); try { const el = document.getElementById('qs1120'); if (el && !el.querySelector('[data-lsb1160]')) { const host = el.querySelector('.qsC,.panel,div') || el; host.insertAdjacentHTML('beforeend', `<button class="btn ls1160qs" data-lsb1160="1">🎓 New here? Learn to build a coaster step by step</button>`) } } catch (e) { } return r } }

// ---- piece search in the library
const SR1160 = { q: '' };
function srHits1160(q) {
  q = q.trim().toLowerCase(); if (!q) return []; const out = [];
  for (const c of LIB80) { if (!c[3] || !catVis10(c[0])) continue; c[3].forEach((it, i) => { const hay = (it.n + ' ' + (it.d || '') + ' ' + (it.t || '') + ' ' + c[2]).toLowerCase(); if (hay.includes(q)) out.push([c[0], i, it.n.toLowerCase().startsWith(q) ? 0 : it.n.toLowerCase().includes(q) ? 1 : 2]) }) }
  return out.sort((a, b) => a[2] - b[2]).slice(0, 24);
}
function srDraw1160() {
  const L_ = $('#b8Lib'), body = L_ && L_.querySelector('.lbB8'); if (!body) return;
  let box = body.querySelector('.sr1160'); if (!box) { body.insertAdjacentHTML('afterbegin', `<div class="sr1160"><input type="search" maxlength="40" placeholder="🔎 Find a piece: loop, helix, brake…" aria-label="Find a track piece" autocomplete="off" spellcheck="false"><div class="sr1160r"></div></div>`); box = body.querySelector('.sr1160'); const inp = box.querySelector('input'); inp.value = SR1160.q; inp.addEventListener('input', () => { SR1160.q = inp.value.slice(0, 40); srRes1160(box) }); inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { inp.value = ''; SR1160.q = ''; srRes1160(box) } }) }
  srRes1160(box);
}
function srRes1160(box) {
  const r = box.querySelector('.sr1160r'), q = SR1160.q.trim(); box.parentNode.classList.toggle('sr1160on', !!q);
  if (!q) { r.innerHTML = ''; return } const h = srHits1160(q);
  r.innerHTML = h.length ? `<div class="lbG8">${h.map(([c, i]) => item10(c, i)).join('')}</div>` : `<p class="lbW8">No piece called “${esc(q)}”. Try loop, turn, hill, launch or brake.</p>`;
}
{ const f0 = b8LibR; b8LibR = function () { const r = f0.apply(this, arguments); try { if (B8.lib !== 'blue' && B8.lib !== 'quick') srDraw1160(); if (L1160.hl && L1160.on) { const n = lessonNow1160(); if (n) { const f = libFind1160(n.st.t, n.st.p); const b = f && document.querySelector(`#b8Lib [data-cat10="${f.cat}"][data-b8it="${f.i}"]`); if (b) { b.classList.add('ls1160hl'); L1160.hl = b } } } } catch (e) { console.warn('10.16 search', e) } return r } }

// ---- test hooks (test harness only)
if (window.__coasterTestHarness === true) DBG10.lessons = {
  list: () => LESSONS1160.map(l => ({ id: l.id, steps: lessonSteps1160(l.id).map(s => s.t) })),
  start: id => lessonStart1160(id), state: () => ({ on: L1160.on, step: L1160.step, els: D && D.els ? D.els.map(e => e.t) : [], panel: !!(document.getElementById('ls1160') && !document.getElementById('ls1160').hidden), hl: !!document.querySelector('.ls1160hl') }),
  show: () => lessonShow1160(), do: () => lessonDo1160(), stop: () => lessonStop1160(), done: () => lsGet1160(), find: (t, p) => libFind1160(t, p || {}), search: q => srHits1160(q).map(([c, i]) => LIBK80[c][3][i].n)
};
