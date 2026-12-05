// ---- COASTER SANDBOX 10.13 — HOME, QUESTS AND THE COIN SHOP
// The home screen gets a player panel (level, XP, coins, today's quests with Claim buttons, a daily bonus chest and a
// quest streak) and a proper 🛍 Coin Shop with daily deals and new things worth saving up for: premium train skins,
// Rush ghost colours and titles. It builds on the 7.2 economy (PROG72 coins and XP, challenges72, SHOP72), so every
// coin already earned still counts and nothing old is renamed. Coins live on this device and only buy looks, so they
// can't be traded or cashed out; a shared, server-checked wallet would need a database change first.
// Saved under coasterlab.v1130.* (q: bonus chest and quest streak, ghostSkin, seen).

const K1130 = 'coasterlab.v1130.';
function LS1130(k, d) { try { const v = localStorage.getItem(K1130 + k); return v == null ? d : JSON.parse(v) } catch (e) { return d } }
function SS1130(k, v) { try { localStorage.setItem(K1130 + k, JSON.stringify(v)) } catch (e) { } }
const fmt1130 = n => Math.max(0, Math.round(+n || 0)).toLocaleString('en-US');

// ---------- new things to buy ----------
// need = the level needed before it can be bought (it is never free at that level, unlike the 7.2 "lvl" rule)
const SKINS1130 = {
  candy: { n: 'Candy Pop', ic: '🍬', body: '#ff8fc8', accent: '#7ff0d0', seat: '#ffffff', restraint: '#ffd6ec', wheel: '#3a2a40', light: '#fff0f8', paint: 'gloss', seatFin: 'fabric', trim: 'stripes', nose: 'standard', glow: 'steady', trail: 'none', style: 'ride', price: 450, need: 2 },
  woodie: { n: 'Retro Woodie', ic: '🪵', body: '#7a4a24', accent: '#f1e2c2', seat: '#2b1a0e', restraint: '#c9a46a', wheel: '#1d140c', light: '#ffe2a8', paint: 'matte', seatFin: 'fabric', trim: 'clean', nose: 'standard', glow: 'off', trail: 'none', style: 'ride', price: 800, need: 3 },
  emerald: { n: 'Emerald Express', ic: '💚', body: '#0b6b45', accent: '#e8c45a', seat: '#062e1e', restraint: '#e8c45a', wheel: '#14231b', light: '#fff2c4', paint: 'metallic', seatFin: 'leather', trim: 'stripes', nose: 'spoiler', glow: 'off', trail: 'none', style: 'ride', price: 1200, need: 4 },
  chrome: { n: 'Chrome Phantom', ic: '🪞', body: '#d9dee6', accent: '#0d0f14', seat: '#0d0f14', restraint: '#9aa4b3', wheel: '#0d0f14', light: '#bfe8ff', paint: 'metallic', seatFin: 'carbon', trim: 'racing', nose: 'fins', glow: 'steady', trail: 'none', style: 'ride', price: 1800, need: 5 },
  aurora: { n: 'Midnight Aurora', ic: '🌌', body: '#0b1236', accent: '#3cf2c8', seat: '#090d24', restraint: '#a77bff', wheel: '#070a1a', light: '#3cf2c8', paint: 'pearl', seatFin: 'leather', trim: 'stripes', nose: 'fins', glow: 'rainbow', trail: 'none', style: 'ride', price: 2600, need: 6 },
  lava: { n: 'Lava Core', ic: '🌋', body: '#16100e', accent: '#ff5a14', seat: '#1d0c06', restraint: '#ffb020', wheel: '#0c0705', light: '#ff8a2a', paint: 'matte', seatFin: 'carbon', trim: 'stripes', nose: 'spoiler', glow: 'pulse', trail: 'sparkle', style: 'ride', price: 3600, need: 8 },
  glacier: { n: 'Ice Crystal', ic: '🧊', body: '#eef8ff', accent: '#5cc8ff', seat: '#1b3a55', restraint: '#bde8ff', wheel: '#21384d', light: '#dff6ff', paint: 'pearl', seatFin: 'leather', trim: 'clean', nose: 'fins', glow: 'steady', trail: 'streak', style: 'ride', price: 4800, need: 9 },
  diamond: { n: 'Diamond Elite', ic: '💎', body: '#f7fbff', accent: '#36d8ff', seat: '#101728', restraint: '#e3c87a', wheel: '#101728', light: '#ffffff', paint: 'pearl', seatFin: 'leather', trim: 'racing', nose: 'fins', glow: 'rainbow', trail: 'streak', style: 'ride', price: 7500, need: 12 }
};
const GHOSTS1130 = {
  cyan: { n: 'Classic ghost', ic: '👻', c: 0x7fe9ff, l: 0xbff6ff, price: 0 },
  gold: { n: 'Golden ghost', ic: '🏆', c: 0xffc233, l: 0xffe6a0, price: 600, need: 3 },
  ember: { n: 'Ember ghost', ic: '🔥', c: 0xff5a2a, l: 0xffb08a, price: 900, need: 4 },
  violet: { n: 'Violet ghost', ic: '🔮', c: 0xb07bff, l: 0xe1ccff, price: 1200, need: 5 }
};
const TITLES1130 = {
  saver: { n: 'Coin Collector', price: 1000, need: 3 },
  roller: { n: 'High Roller', price: 3000, need: 6 },
  royal: { n: 'Coaster Royalty', price: 9000, need: 10 }
};
// shop rows: [id, icon, name, tab, one line, price, need]
const SH1130 = [];
(function setup1130() {
  for (const k in SKINS1130) {
    const s = SKINS1130[k]; const { price, need, ...look } = s;
    SKIN72[k] = Object.assign({}, look, { lock: 'skin:' + k });
    LOCKS72['skin:' + k] = { coins: price, need };
    SH1130.push(['skin:' + k, s.ic, s.n + ' train', 'trains', 'A full train look for every ride', price, need]);
  }
  const old = { 'skin:neon': 'trains', 'skin:luxury': 'trains', 'skin:gold': 'trains', 'fx:sparkle': 'fx', 'fx:rainbow': 'fx', 'fx:streak': 'fx', 'pal:pastel': 'fx', 'pal:sunset': 'fx', 'pal:galaxy': 'fx', 'deco:balloons': 'park', 'deco:topiary': 'park', 'deco:statue': 'park', 'deco:neon': 'park' };
  const blurb = { trains: 'A full train look for every ride', fx: 'Use it in 🎨 Train Studio', park: 'Shows around your plaza' };
  SHOP72.forEach(([id, ic, n]) => { const L = LOCKS72[id]; if (!L || !L.coins) return; SH1130.push([id, ic, n, old[id] || 'fx', L.secret ? 'Or find its secret ride' : blurb[old[id] || 'fx'], L.coins, 0]) });
  for (const k in GHOSTS1130) { const g = GHOSTS1130[k]; if (!g.price) continue; LOCKS72['ghost:' + k] = { coins: g.price, need: g.need }; SH1130.push(['ghost:' + k, g.ic, g.n, 'rush', 'Your Rush ghost in this colour', g.price, g.need]) }
  for (const k in TITLES1130) {
    const t = TITLES1130[k]; LOCKS72['title:' + k] = { coins: t.price, need: t.need };
    TITLES72[k] = { n: t.n, ok: () => !!PROG72.unlock['title:' + k], how: 'Buy it in the 🛍 Coin Shop' };
    SH1130.push(['title:' + k, '🏷', '“' + t.n + '” title', 'titles', 'Shown under your level', t.price, t.need]);
  }
})();
if (TITLES1130[PROG72.title] && !PROG72.unlock['title:' + PROG72.title]) PROG72.title = 'rookie'; // a bought title only shows if it was bought
const TABS1130 = [['deals', '🔥', 'Deals'], ['trains', '🚃', 'Trains'], ['fx', '✨', 'Effects'], ['park', '🏞', 'Park'], ['rush', '👻', 'Rush'], ['titles', '🏷', 'Titles']];
const owned1130 = id => !!PROG72.unlock[id] || (id.startsWith('skin:') || id.startsWith('fx:') || id.startsWith('pal:') || id.startsWith('deco:') ? isUnlocked72(id) : false);
const lvl1130 = () => level72().lvl;

// daily deals: 3 things you don't own yet, 30% off, the same for everyone on the same day
function deals1130() { // picked once per day from things you don't own yet (and can buy at your level), then kept for the day
  const dk = dayKey72(); let o = LS1130('deals', null);
  if (!o || o.d !== dk || !Array.isArray(o.ids)) o = { d: dk, ids: [] };
  o.ids = o.ids.filter(id => typeof id === 'string' && SH1130.some(r => r[0] === id)).slice(0, 3);
  if (o.ids.length < 3) { // top up (a new player levels up during the day), without moving the deals already shown
    const lv = lvl1130(), pool = SH1130.filter(r => !o.ids.includes(r[0]) && !owned1130(r[0]) && r[5] >= 200 && lv >= (r[6] || 0) && !(LOCKS72[r[0]] || {}).lvl), rnd = seeded72('deals1130' + dk + o.ids.length), n0 = o.ids.length;
    const a = pool.slice(); while (o.ids.length < 3 && a.length) o.ids.push(a.splice(Math.floor(rnd() * a.length), 1)[0][0]);
    if (o.ids.length !== n0 || !LS1130('deals', null)) SS1130('deals', o);
  }
  return o.ids.map(id => SH1130.find(r => r[0] === id)).filter(Boolean).map(r => ({ row: r, price: Math.round(r[5] * .7 / 10) * 10 }));
}
function price1130(id) { const d = deals1130().find(x => x.row[0] === id); const r = SH1130.find(x => x[0] === id); return d ? d.price : r ? r[5] : 0 }

function buy1130(id) {
  const r = SH1130.find(x => x[0] === id); if (!r || owned1130(id)) return false;
  const need = r[6] || 0, price = price1130(id);
  if (lvl1130() < need) { say('🔒 Reach level ' + need + ' to buy this'); return false }
  if (PROG72.coins < price) { say('You need 🪙 ' + fmt1130(price - PROG72.coins) + ' more'); return false }
  PROG72.coins -= price; PROG72.unlock[id] = Date.now(); saveProg72(true);
  try { sfx('unlock') } catch (e) { } try { if (fxOn) confettiSmall() } catch (e) { }
  if (/^deco:/.test(id)) { try { rebuildPark72() } catch (e) { } }
  say('🎉 You got ' + r[2] + '!'); return true;
}
// "Use it" puts the thing on right away
function use1130(id) {
  if (id.startsWith('skin:')) {
    const ref = id; TRN72.all = ref; delete TRN72.assign[rideKey72(cur)]; saveTrains72();
    try { applyTrain72(designRef72(assignedRef72(cur))) } catch (e) { }
    say('🚃 ' + (SKIN72[id.slice(5)] || {}).n + ' look on every ride'); return true;
  }
  if (id.startsWith('ghost:')) { SS1130('ghostSkin', id.slice(6)); ghostTint1130(); say('👻 Ghost colour set'); return true }
  if (id.startsWith('title:')) { PROG72.title = id.slice(6); saveProg72(true); say('🏷 Title: ' + TITLES1130[id.slice(6)].n); return true }
  return false;
}
function inUse1130(id) {
  if (id.startsWith('skin:')) return TRN72.all === id;
  if (id.startsWith('ghost:')) return (LS1130('ghostSkin', 'cyan') || 'cyan') === id.slice(6);
  if (id.startsWith('title:')) return PROG72.title === id.slice(6);
  return false;
}
function ghostTint1130() {
  try {
    let k = LS1130('ghostSkin', 'cyan'); if (!GHOSTS1130[k] || (k !== 'cyan' && !PROG72.unlock['ghost:' + k])) k = 'cyan';
    const g = GHOSTS1130[k]; if (typeof GH1120 !== 'undefined' && GH1120.mats) { GH1120.mats[0].color.setHex(g.c); GH1120.mats[1].color.setHex(g.l) }
  } catch (e) { }
}

// ---------- quests: more of them, a daily bonus chest and a quest streak ----------
Object.assign(TPL72, {
  rushRuns: { ic: '⚡', ev: 'rush', n: x => `Finish ${x} Rush run${x > 1 ? 's' : ''}`, f: d => d.mine ? 0 : 1 },
  rushStars: { ic: '⭐', ev: 'rush', n: x => `Earn ${x} stars in Rush runs`, f: d => d.mine ? 0 : d.st },
  rush3: { ic: '🌟', ev: 'rush', n: () => `Get ★★★ on any Rush ride`, f: d => !d.mine && d.st >= 3 ? { max: 1 } : 0, goal: () => 1 },
  ghostBeat: { ic: '👻', ev: 'rush', n: () => `Beat your own ghost in Rush`, f: d => !d.mine && d.beat ? { max: 1 } : 0, goal: () => 1 },
  rushMine: { ic: '🏗', ev: 'rush', n: () => `Rush a coaster you built`, f: d => d.mine ? { max: 1 } : 0, goal: () => 1 }
});
DAILY72.push(['rushRuns', 3], ['rushStars', 4], ['ghostBeat', 0]);
WEEKLY72.push(['rushStars', 20], ['rush3', 0], ['rushRuns', 15], ['rushMine', 0]);

function qState1130() { const o = LS1130('q', null); const r = { day: '', streak: 0, last: '', got: 0 }; if (o && typeof o === 'object') { const dk = x => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x); if (dk(o.day)) r.day = o.day; if (dk(o.last)) r.last = o.last; r.streak = Math.max(0, Math.min(365, Math.round(+o.streak) || 0)); r.got = Math.max(0, Math.min(1e6, Math.round(+o.got) || 0)) } return r }
function yesterday1130() { const d = new Date(); d.setDate(d.getDate() - 1); return dayKey72(d) }
function dailies1130() { return challenges72().filter(c => c.cat === 'd') }
function chest1130() { // the chest opens once all three of today's quests are claimed
  const q = qState1130(), today = dayKey72(), ds = dailies1130(), claimed = ds.filter(c => chState72(c).claimed).length;
  const streakNow = q.last === today ? q.streak : (q.last === yesterday1130() ? q.streak : 0);
  return { ready: claimed >= ds.length && ds.length > 0 && q.day !== today, opened: q.day === today, claimed, n: ds.length, streak: streakNow, coins: 75 + Math.min(6, streakNow) * 25 };
}
function openChest1130() {
  const c = chest1130(); if (!c.ready) return false;
  const q = qState1130(), today = dayKey72(); const s = q.last === yesterday1130() ? q.streak + 1 : 1; const coins = 75 + Math.min(6, s - 1) * 25;
  q.day = today; q.last = today; q.streak = s; q.got += coins; SS1130('q', q);
  award72(120, coins, 'Daily quest chest'); try { sfx('unlock') } catch (e) { } try { if (fxOn) confettiSmall() } catch (e) { }
  say('🎁 Chest: 🪙 ' + coins + ' and 120 XP' + (s > 1 ? ' · 🔥 ' + s + '-day quest streak' : '')); return true;
}
function untilText1130(ms) { const m = Math.max(1, Math.round(ms / 60000)); if (m < 60) return m + 'm'; const h = Math.floor(m / 60); if (h < 24) return h + 'h ' + (m % 60) + 'm'; return Math.floor(h / 24) + 'd ' + (h % 24) + 'h' }
function resetIn1130(week) { const n = new Date(), t = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1); if (week) { const dn = (n.getDay() + 6) % 7; t.setDate(n.getDate() + (7 - dn)) } return untilText1130(t - n) }

// ---------- the player panel on the home screen ----------
function panelHTML1130() {
  const L = level72(), t = TITLES72[PROG72.title] || TITLES72.rookie, ds = dailies1130(), ws = challenges72().filter(c => c.cat === 'w');
  const ch = chest1130(), pct = Math.round(L.into / L.need * 100);
  const toClaim = challenges72().filter(c => { const s = chState72(c); return s.done && !s.claimed }).length;
  const next = SH1130.filter(r => !owned1130(r[0]) && lvl1130() >= (r[6] || 0)).sort((a, b) => a[5] - b[5]).find(r => r[5] > PROG72.coins);
  const afford = SH1130.some(r => !owned1130(r[0]) && lvl1130() >= (r[6] || 0) && price1130(r[0]) <= PROG72.coins);
  const q = c => { const s = chState72(c), p = Math.min(c.goal, s.p), done = !!s.done, cl = !!s.claimed;
    return `<div class="hpQ${cl ? ' cl' : done ? ' dn' : ''}"><i>${c.ic}</i><div><b>${esc(c.n)}</b><span class="hpBar"><em style="width:${Math.round(p / c.goal * 100)}%"></em></span></div>${cl ? '<s>✓</s>' : done ? `<button class="hpClaim" data-hp="claim" data-v="${esc(c.id)}">Claim 🪙${c.rew.coins}</button>` : `<small>${fmt1130(p)}/${fmt1130(c.goal)}</small>`}</div>` };
  const wDone = ws.filter(c => chState72(c).claimed).length;
  return `<div class="hpCard hpMe">
   <div class="hpLv" style="--p:${pct}"><b>${L.lvl}</b><small>LEVEL</small></div>
   <div class="hpWho"><b>${esc(t.n)}</b><span class="hpXp"><em style="width:${pct}%"></em></span><small>${fmt1130(L.into)} / ${fmt1130(L.need)} XP to level ${L.lvl + 1}</small></div>
   <div class="hpCoins"><b>🪙 ${fmt1130(PROG72.coins)}</b><small>coins</small></div></div>
  <button class="hpShop${afford ? ' can' : ''}" data-hp="shop"><span>🛍</span><div><b>Coin Shop</b><small>${afford ? 'You can afford something new!' : next ? 'Next: ' + esc(next[2]) + ' · 🪙 ' + fmt1130(next[5] - PROG72.coins) + ' to go' : 'Daily deals, trains, ghosts and titles'}</small></div><i>›</i></button>
  <div class="hpCard hpQs"><div class="hpH" data-hp="fold"><b>📋 Today's quests</b><small>${ds.filter(c => chState72(c).claimed).length}/${ds.length}${toClaim ? ' · <em>' + toClaim + ' to claim</em>' : ''}${ch.ready ? ' · <em>🎁 chest ready</em>' : ''} · new in ${resetIn1130(false)}</small><i class="hpFold">▾</i></div>
   <div class="hpQL">${ds.map(q).join('')}
   <div class="hpChest${ch.ready ? ' ready' : ch.opened ? ' open' : ''}"><i>${ch.opened ? '✅' : '🎁'}</i><div><b>${ch.opened ? 'Chest opened today' : 'Bonus chest'}</b><small>${ch.opened ? 'Come back tomorrow' + (ch.streak > 0 ? ' to keep your 🔥 ' + ch.streak + '-day streak' : '') : 'Claim all 3 quests: 🪙 ' + ch.coins + (ch.streak > 0 ? ' · 🔥 ' + ch.streak + '-day streak' : '')}</small></div>${ch.ready ? '<button class="hpClaim" data-hp="chest">Open</button>' : ''}</div>
   <button class="hpAll" data-hp="all">📅 This week ${wDone}/${ws.length} · resets in ${resetIn1130(true)} · all quests ›</button></div></div>`;
}
function panelEl1130() {
  let el = document.getElementById('hp1130'); if (el) return el;
  const st = document.getElementById('start'), tag = st && st.querySelector('.stTag'); if (!tag) return null;
  el = document.createElement('div'); el.id = 'hp1130'; el.setAttribute('aria-label', 'Your level, coins and quests'); tag.insertAdjacentElement('afterend', el); place1130();
  if (LS1130('fold', !wide1130.matches)) el.classList.add('fold'); // phones start folded so Ride now stays near the top
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-hp]'); if (!b) return; const a = b.dataset.hp;
    if (a === 'claim') { if (claim72(b.dataset.v)) { try { sfx('chime') } catch (er) { } } panelDraw1130(true) }
    else if (a === 'chest') { openChest1130(); panelDraw1130(true) }
    else if (a === 'shop') shopOpen1130();
    else if (a === 'all') { try { closeStart() } catch (er) { } openOv7('ch72') }
    else if (a === 'fold') { el.classList.toggle('fold'); SS1130('fold', el.classList.contains('fold')) }
  });
  return el;
}
// on wide screens the panel moves to the right-hand side of the home screen; on phones it sits under the tagline
const wide1130 = matchMedia('(min-width:1040px)');
function place1130() {
  const el = document.getElementById('hp1130'), st = document.getElementById('start'); if (!el || !st) return;
  const inn = st.querySelector('.stIn'), tag = st.querySelector('.stTag');
  if (wide1130.matches) { if (el.parentElement !== st) st.appendChild(el); st.classList.add('hp1130wide') }
  else { st.classList.remove('hp1130wide'); if (tag && el.previousElementSibling !== tag) tag.insertAdjacentElement('afterend', el) }
}
try { wide1130.addEventListener('change', place1130) } catch (e) { try { wide1130.addListener(place1130) } catch (e2) { } }
function panelDraw1130(force) {
  if (typeof startOpen === 'undefined' || !startOpen) return; const el = panelEl1130(); if (!el) return;
  const h = panelHTML1130(); if (force || el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h }
}
setInterval(() => { try { panelDraw1130() } catch (e) { console.warn('10.13 panel', e) } }, 1000);

// ---------- the Coin Shop ----------
const SHOP1130 = { tab: 'deals', confirm: null };
function shopEl1130() {
  let el = document.getElementById('shop1130'); if (el) return el;
  el = document.createElement('div'); el.id = 'shop1130'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Coin Shop'); document.body.appendChild(el);
  el.addEventListener('click', e => {
    if (e.target === el) { shopClose1130(); return }
    const b = e.target.closest('[data-sh]'); if (!b) return; const a = b.dataset.sh, v = b.dataset.v;
    if (a === 'x') shopClose1130();
    else if (a === 'tab') { SHOP1130.tab = v; SHOP1130.confirm = null; shopDraw1130(); el.querySelector('.shGrid') && (el.querySelector('.shGrid').scrollTop = 0) }
    else if (a === 'buy') { SHOP1130.confirm = v; shopDraw1130() }
    else if (a === 'no') { SHOP1130.confirm = null; shopDraw1130() }
    else if (a === 'yes') { if (buy1130(v)) { SHOP1130.confirm = null; SHOP1130.got = v } shopDraw1130(); panelDraw1130(true) }
    else if (a === 'use') { use1130(v); shopDraw1130(); panelDraw1130(true) }
    else if (a === 'earn') { shopClose1130(); try { closeStart() } catch (er) { } openOv7('ch72') }
  });
  return el;
}
function swatch1130(id) {
  if (id.startsWith('skin:')) { const s = SKIN72[id.slice(5)]; if (s) return `<span class="shSw tr" style="--b:${s.body};--a:${s.accent};--l:${s.light}"><i></i><i></i><i></i></span>` }
  if (id.startsWith('ghost:')) { const g = GHOSTS1130[id.slice(6)]; if (g) return `<span class="shSw gh" style="--g:#${g.c.toString(16).padStart(6, '0')}"><i></i><i></i><i></i></span>` }
  return '';
}
function card1130(r, deal) {
  const [id, ic, n, , line, base, need] = r, own = owned1130(id), price = deal ? deal.price : price1130(id), lock = lvl1130() < (need || 0), can = !own && !lock && PROG72.coins >= price;
  const usable = own && (id.startsWith('skin:') || id.startsWith('ghost:') || id.startsWith('title:')), using = usable && inUse1130(id);
  const conf = SHOP1130.confirm === id, got = SHOP1130.got === id;
  let act;
  if (own) act = usable ? (using ? '<span class="shTag on">✓ Using</span>' : `<button class="btn primary" data-sh="use" data-v="${esc(id)}">Use it</button>`) : '<span class="shTag on">✓ Owned</span>';
  else if (lock) act = `<span class="shTag lk">🔒 Level ${need}</span>`;
  else if (conf) act = `<button class="btn primary" data-sh="yes" data-v="${esc(id)}">Buy for 🪙 ${fmt1130(price)}</button><button class="btn" data-sh="no">Cancel</button>`;
  else act = `<button class="btn${can ? ' primary' : ''}" data-sh="buy" data-v="${esc(id)}"${can ? '' : ' disabled'}>🪙 ${fmt1130(price)}</button>`;
  const short = !own && !lock && !can ? `<small class="shNeed">🪙 ${fmt1130(price - PROG72.coins)} to go</small>` : '';
  if (own) deal = null;
  return `<div class="shC${own ? ' own' : ''}${lock ? ' lock' : ''}${deal ? ' deal' : ''}${got ? ' got' : ''}">${deal ? `<span class="shOff">−30%</span>` : ''}<div class="shTop"><i class="shIc">${ic}</i>${swatch1130(id)}</div><b>${esc(n)}</b><small>${esc(line)}</small>${deal && !own ? `<small class="shWas">was 🪙 ${fmt1130(base)}</small>` : ''}${short}<div class="shAct">${act}</div></div>`;
}
function shopDraw1130() {
  const el = shopEl1130(), t = SHOP1130.tab, L = level72();
  let grid;
  if (t === 'deals') { const ds = deals1130(); grid = ds.length ? ds.map(d => card1130(d.row, d)).join('') : '<p class="shEmpty">' + (SH1130.every(r => owned1130(r[0])) ? 'You own everything in the shop. Legend! 🏆' : 'No deals today. Level up for more to unlock! ⭐') + '</p>' }
  else { const dl = deals1130(); grid = SH1130.filter(r => r[3] === t).sort((a, b) => a[5] - b[5]).map(r => card1130(r, dl.find(d => d.row[0] === r[0]))).join('') }
  const own = SH1130.filter(r => owned1130(r[0])).length;
  el.innerHTML = `<div class="shIn"><div class="shHead"><div><b>🛍 Coin Shop</b><small>Level ${L.lvl} · you own ${own} of ${SH1130.length}</small></div><div class="shBal">🪙 ${fmt1130(PROG72.coins)}</div><button class="shX" data-sh="x" aria-label="Close">✕</button></div>
   <div class="shTabs">${TABS1130.map(([k, ic, n]) => `<button class="${k === t ? 'on' : ''}" data-sh="tab" data-v="${k}">${ic} ${n}</button>`).join('')}</div>
   ${t === 'deals' ? `<p class="shNote">🔥 Today's deals are 30% off. New deals in ${resetIn1130(false)}.</p>` : ''}
   <div class="shGrid">${grid}</div>
   <div class="shFoot"><span>Earn coins: laps 🪙10–35 · Rush runs · track coins 🪙20 · quests 🪙40–300 · daily chest 🪙75+ · park days</span><button class="btn" data-sh="earn">📋 Quests</button></div></div>`;
}
function shopOpen1130(tab) { const el = shopEl1130(); SHOP1130.tab = tab || SHOP1130.tab || 'deals'; SHOP1130.confirm = null; SHOP1130.got = null; shopDraw1130(); el.hidden = false; document.body.classList.add('sh1130on') }
function shopClose1130() { const el = document.getElementById('shop1130'); if (el) el.hidden = true; document.body.classList.remove('sh1130on'); SHOP1130.confirm = null; panelDraw1130(true) }
addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('sh1130on')) { e.stopPropagation(); shopClose1130() } }, true);

// a shop button in the ⭐ Challenges overlay too
{ const f0 = renderOv7; renderOv7 = function () { const r = f0.apply(this, arguments); try { const o = document.getElementById('ov7'); if (o && o.dataset.k === 'ch72' && !o.querySelector('[data-shop1130]')) { const b = document.getElementById('ov7B'); if (b) b.insertAdjacentHTML('afterbegin', '<button class="btn primary sh1130go" data-shop1130="1">🛍 Open the Coin Shop · 🪙 ' + fmt1130(PROG72.coins) + '</button>') } } catch (e) { } return r } }
document.addEventListener('click', e => { const b = e.target.closest('[data-shop1130]'); if (!b) return; try { closeOv7() } catch (er) { } shopOpen1130() });

// My Park and other code can reach these (Rush is outside this block)
window.__ty1130 = () => typeof TY !== 'undefined' && !!TY.on;
setTimeout(() => { ghostTint1130(); if (window.__coasterDebug) window.__coasterDebug.v1130 = { shopOpen: shopOpen1130, shopClose: shopClose1130, buy: buy1130, use: use1130, deals: deals1130, rows: () => SH1130.map(r => r[0]), chest: chest1130, openChest: openChest1130, panel: () => { const el = document.getElementById('hp1130'); return el ? el.textContent : null }, give: (n, xp) => { PROG72.coins += n; if (xp) PROG72.xp += xp; saveProg72(true) }, finishDailies: () => { dailies1130().forEach(c => { const st = chState72(c); st.p = c.goal; st.done = Date.now() }); saveProg72(true) }, quests: () => challenges72().filter(c => c.cat !== 'l').map(c => c.cat + ' ' + c.t + ' ' + chState72(c).p + '/' + c.goal), state: () => ({ coins: PROG72.coins, xp: PROG72.xp, lvl: level72().lvl, title: PROG72.title, all: TRN72.all, unlock: Object.keys(PROG72.unlock), q: qState1130(), dailies: dailies1130().map(c => c.t + ':' + JSON.stringify(chState72(c))) }), ghostTint: ghostTint1130 } }, 0);

// ---------- keep today's quests the same on update day ----------
// adding Rush quests to the pools would re-roll the daily and weekly picks on the day 10.13 arrives, and players
// would lose progress on quests they had started, so the new pool only counts from the next day / week
{
  const since = LS1130('since', null) || (() => { const o = { d: dayKey72(), w: weekKey72(), nd: DAILY72.length - 3, nw: WEEKLY72.length - 4 }; SS1130('since', o); return o })();
  const p0 = pickN72;
  pickN72 = function (pool, n, seedKey) {
    try {
      if (pool === DAILY72 && seedKey === 'd' + since.d && since.nd > 0) return p0(pool.slice(0, since.nd), n, seedKey);
      if (pool === WEEKLY72 && seedKey === 'w' + since.w && since.nw > 0) return p0(pool.slice(0, since.nw), n, seedKey);
    } catch (e) { }
    return p0(pool, n, seedKey);
  };
}
// Train Studio's own buy button follows the same level rule and today's deal price
{
  const b0 = buy72; buy72 = function (id) { if (SH1130.some(r => r[0] === id)) return buy1130(id); return b0(id) };
  const l0 = lockText72; lockText72 = function (id) { const L = LOCKS72[id] || {}; if (L.need && L.coins) return 'Unlock: reach level ' + L.need + ', then buy for 🪙 ' + fmt1130(price1130(id)) + ' in the 🛍 Coin Shop'; return l0(id) };
}
window.__dz1130 = () => typeof DZ86 !== 'undefined' && !!DZ86.on;
// bug fix: the "Watch a cinematic replay" quest had a goal of 0, so it showed "0 / 0" with a broken progress bar
try { if (TPL72.replay && !TPL72.replay.goal) TPL72.replay.goal = () => 1 } catch (e) { }
// bug fix: the demo ride behind the home screen finished laps on its own, which paid lap and track-coin rewards and
// moved quests while nobody was playing (a free coin farm once there is a shop), and its "Lap complete" card showed
// through behind the menu. Rewards and quests now only count while you are actually riding.
{
  const idle = () => typeof startOpen !== 'undefined' && startOpen;
  const a0 = award72; award72 = function (xp, coins, why) { if (idle() && /^(Lap|Coin|Photo|Achievement)$/.test(why || '')) return; return a0.apply(this, arguments) };
  const c0 = chProgress72; chProgress72 = function (ev) { if (idle() && (ev === 'lap' || ev === 'coin' || ev === 'photo')) return; return c0.apply(this, arguments) };
  setInterval(() => { try { if (idle()) { const s = document.getElementById('sum7'); if (s && !s.hidden) s.hidden = true } } catch (e) { } }, 400);
}
