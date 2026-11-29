// Coaster Playground Hub: app shell. Loads the data, routes between views, and runs the header, the command palette,
// the theme and motion switches and the toasts. Views live in ./views/ and export render(el, ctx, arg).
import { $, $$, html, render, icon, store, toast, on, esc } from './lib/dom.js';

const ROUTES = [
  { id: 'home', label: 'Home', icon: 'track', nav: false, view: () => import('./views/home.js') },
  { id: 'time-machine', label: 'Time Machine', icon: 'clock', view: () => import('./views/timemachine.js'), prefix: 'tm-' },
  { id: 'compare', label: 'Compare', icon: 'compare', view: () => import('./views/compare.js'), prefix: 'cmp-' },
  { id: 'rides', label: 'Rides', icon: 'track', view: () => import('./views/rides.js'), prefix: 'ride-' },
  { id: 'guide', label: 'Guide', icon: 'book', view: () => import('./views/wiki.js'), prefix: 'guide-' },
  { id: 'academy', label: 'Academy', icon: 'cap', view: () => import('./views/academy.js') },
  { id: 'code', sec: true, label: 'Behind the Code', icon: 'code', view: () => import('./views/code.js') },
  { id: 'team', sec: true, label: 'Team', icon: 'team', view: () => import('./views/team.js') },
  { id: 'secrets', sec: true, label: 'Secrets', icon: 'spark', view: () => import('./views/secrets.js') },
  { id: 'changelog', label: 'Changelog', icon: 'map', view: () => import('./views/changelog.js') },
  { id: 'roadmap', sec: true, label: 'Roadmap', icon: 'flag', view: () => import('./views/roadmap.js') },
  { id: 'status', sec: true, label: 'Status', icon: 'pulse', view: () => import('./views/status.js') },
  { id: 'community', sec: true, label: 'Community', icon: 'chat', view: () => import('./views/community.js') }
];

const ctx = { data: {}, go, routes: ROUTES };
window.__hub = ctx; // read-only handle for tests and debugging; holds public data only

async function load() {
  const names = ['manifest', 'rides', 'shots', 'changelog', 'content', 'code', 'config'];
  const got = await Promise.all(names.map(n => fetch(`assets/data/${n}.json`).then(r => { if (!r.ok) throw new Error(n + ' ' + r.status); return r.json(); })));
  names.forEach((n, i) => { ctx.data[n] = got[i]; });
  // convenience indexes
  const m = ctx.data.manifest;
  ctx.versions = m.versions.slice().sort((a, b) => a.sort - b.sort);
  ctx.byId = Object.fromEntries(ctx.versions.map(v => [v.id, v]));
  ctx.variants = Object.fromEntries(ctx.versions.flatMap(v => v.variants.map(x => [x.id, { ...x, ver: v }])));
  ctx.latest = ctx.versions.find(v => v.latest) || ctx.versions[ctx.versions.length - 1];
  ctx.playable = v => v.variants.find(x => x.status === 'playable');
}

// ---------------------------------------------------------------- routing (plain #name hashes only)
function parse() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (!h) return { route: ROUTES.find(r => r.id === (document.documentElement.dataset.start || 'home')), arg: null };
  for (const r of ROUTES) {
    if (h === r.id) return { route: r, arg: null };
    if (r.prefix && h.startsWith(r.prefix)) return { route: r, arg: h.slice(r.prefix.length) };
  }
  return { route: null, arg: h };
}
export function go(hash) { if (location.hash.slice(1) === hash) route(); else location.hash = hash; }
let current = null, cleanup = null;
async function route() {
  const { route: r, arg } = parse();
  const main = $('#view');
  const same = current && r && current.id === r.id;
  if (same && current.update) { current.update(arg); return; }
  if (cleanup) { try { cleanup(); } catch (e) { /* view already gone */ } cleanup = null; }
  $$('.nav a').forEach(a => a.toggleAttribute('aria-current', false));
  if (!r) {
    render(main, html`<div class="wrap page-head view-enter"><p class="eyebrow">404</p><h1>Nothing at this stop</h1><p class="lede">There is no page called “${arg}”. Try the search, or head back home.</p><p style="margin-top:20px"><a class="btn primary" href="#home">${icon('back')}Home</a></p></div>`);
    document.title = 'Not found · Coaster Playground Hub';
    current = null; return;
  }
  const link = $(`.nav a[href="#${r.id}"]`); if (link) link.setAttribute('aria-current', 'page');
  $('#nav').classList.remove('open'); $('#menu-btn').setAttribute('aria-expanded', 'false');
  render(main, html`<div class="loader" role="status"><svg viewBox="0 0 120 40" aria-hidden="true"><path d="M4 30c14 0 18-22 34-22s18 22 32 22 20-18 30-18 10 8 16 8"/></svg><span>Loading ${r.label}…</span></div>`);
  try {
    const mod = await r.view();
    if (parse().route !== r) return; // the user moved on while this loaded
    const el = document.createElement('div'); el.className = 'view view-enter';
    main.replaceChildren(el);
    const res = await mod.mount(el, ctx, arg);
    current = { id: r.id, update: res && res.update };
    cleanup = res && res.destroy;
    document.title = (r.id === 'home' ? 'Coaster Playground Hub' : `${r.label} · Coaster Playground Hub`);
    if (!same) { window.scrollTo({ top: 0, behavior: 'instant' }); const h1 = el.querySelector('h1'); if (h1) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); } }
  } catch (e) {
    console.error(e);
    render(main, html`<div class="wrap page-head"><h1>That page did not load</h1><p class="lede">${e.message}</p><p style="margin-top:20px"><button class="btn primary" id="retry">${icon('rotate')}Try again</button></p></div>`);
    $('#retry').onclick = route;
  }
}

// ---------------------------------------------------------------- shell
function shell() {
  render($('#nav'), html`${ROUTES.filter(r => r.nav !== false).map(r => html`<a href="#${r.id}" class="${r.sec ? 'sec' : ''}">${r.label}</a>`)}`);
  $('#menu-btn').addEventListener('click', () => { const n = $('#nav'); const open = !n.classList.contains('open'); n.classList.toggle('open', open); $('#menu-btn').setAttribute('aria-expanded', String(open)); });
  // theme: system, then the visitor's choice
  const applyTheme = t => { document.documentElement.dataset.theme = t; $('#theme-btn').innerHTML = icon(t === 'dark' ? 'sun' : 'moon').s; $('#theme-btn').setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'); $('#theme-btn').dataset.tip = t === 'dark' ? 'Light mode' : 'Dark mode'; const m = $('meta[name="theme-color"]'); if (m) m.content = t === 'dark' ? '#0b0d12' : '#f6f3ee'; window.dispatchEvent(new CustomEvent('hub:theme', { detail: t })); };
  $('#skip').addEventListener('click', e => { e.preventDefault(); const v = $('#view'); const h = v.querySelector('h1'); (h || v).setAttribute('tabindex', '-1'); (h || v).focus(); });
  applyTheme(store.get('theme') || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'));
  $('#theme-btn').addEventListener('click', () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; store.set('theme', t); applyTheme(t); });
  const applyMotion = m => { if (m) document.documentElement.dataset.motion = m; else delete document.documentElement.dataset.motion; };
  applyMotion(store.get('motion'));
  $('#motion-toggle').checked = document.documentElement.dataset.motion === 'reduce' || (!store.get('motion') && matchMedia('(prefers-reduced-motion: reduce)').matches);
  $('#motion-toggle').addEventListener('change', e => { const m = e.target.checked ? 'reduce' : 'full'; store.set('motion', m); applyMotion(m); toast(e.target.checked ? 'Motion reduced across the Hub.' : 'Full motion on.'); });
  $('#search-btn').addEventListener('click', openPalette);
  const cfg = ctx.data.config;
  const extra = [cfg.gameUrl && html`<a href="${cfg.gameUrl}" rel="noopener">Play Coaster Playground</a>`, cfg.statusUrl && html`<a href="${cfg.statusUrl}">Status site</a>`, cfg.adminUrl && html`<a href="${cfg.adminUrl}" rel="nofollow">Owner sign-in</a>`].filter(Boolean);
  render($('#foot-links'), html`${extra.map(a => html`<span>${a}</span>`)}<span>Hub build ${cfg.commit}</span>`);
}

// ---------------------------------------------------------------- command palette and universal search
let index = null;
function buildIndex() {
  const d = ctx.data, items = [];
  for (const r of ROUTES) items.push({ k: 'Page', t: r.label, s: '', href: '#' + r.id, w: 3 });
  for (const v of ctx.versions) items.push({ k: 'Version', t: `${v.version} · ${v.title}`, s: v.summary + ' ' + v.features.join(' '), href: '#tm-' + v.id, w: 2 });
  for (const r of d.rides.rides || []) if (!r.secret) items.push({ k: 'Ride', t: r.name, s: `${r.type || ''} ${r.tagline || ''} ${r.elements.join(' ')}`, href: '#ride-' + r.key, w: 2 });
  for (const t of d.content.wiki.topics) {
    items.push({ k: 'Guide', t: t.title, s: t.summary, href: '#guide-' + t.id, w: 2 });
    for (const s of t.sections) items.push({ k: 'Guide', t: `${t.title}: ${s.h}`, s: (s.p || s.list || []).join(' '), href: '#guide-' + t.id, w: 1 });
  }
  for (const e of d.changelog.entries) for (const it of e.items) items.push({ k: 'Change', t: `${e.version}: ${it.label || it.text.slice(0, 60)}`, s: it.text, href: '#changelog', w: 0, q: e.version });
  for (const l of d.content.academy.lessons) items.push({ k: 'Lesson', t: l.title, s: l.body.join(' '), href: '#academy', w: 1 });
  items.push({ k: 'Action', t: 'Switch light or dark mode', s: 'theme appearance', act: () => $('#theme-btn').click(), w: 2 });
  items.push({ k: 'Action', t: 'Play the latest version in the Time Machine', s: 'launch play game', href: '#tm-' + ctx.latest.id, w: 2 });
  items.push({ k: 'Action', t: 'Return to present', s: 'time machine latest', href: '#tm-' + ctx.latest.id, w: 1 });
  return items;
}
function search(q) {
  index = index || buildIndex();
  q = q.trim().toLowerCase();
  if (!q) return index.filter(i => i.k === 'Page' || i.k === 'Action').slice(0, 14);
  const words = q.split(/\s+/);
  return index.map(i => {
    const t = i.t.toLowerCase(), s = (i.s || '').toLowerCase();
    let sc = 0;
    for (const w of words) { if (t.startsWith(w)) sc += 6; else if (t.includes(w)) sc += 4; else if (s.includes(w)) sc += 1; else return null; }
    return { i, sc: sc + i.w };
  }).filter(Boolean).sort((a, b) => b.sc - a.sc).slice(0, 30).map(x => x.i);
}
let palSel = 0, palItems = [], palReturn = null;
function openPalette() {
  const back = $('#palette'); palReturn = document.activeElement;
  back.hidden = false;
  const input = $('#pal-in'); input.value = ''; drawPalette(''); input.focus();
}
function closePalette() { $('#palette').hidden = true; if (palReturn && palReturn.focus) palReturn.focus(); }
function drawPalette(q) {
  palItems = search(q); palSel = 0;
  render($('#pal-list'), palItems.length ? html`${palItems.map((it, i) => html`<li role="option" id="pal-${i}" aria-selected="${i === 0}"><a href="${it.href || '#'}" data-i="${i}"><span class="k">${it.k}</span><span><span class="t">${it.t}</span>${it.s && q ? html`<span class="s">${it.s.slice(0, 120)}</span>` : ''}</span></a></li>`)}` : html`<li class="empty">Nothing matches “${q}”.</li>`);
  $('#pal-in').setAttribute('aria-activedescendant', palItems.length ? 'pal-0' : '');
}
function choose(i) {
  const it = palItems[i]; if (!it) return;
  closePalette();
  if (it.act) it.act(); else if (it.href) go(it.href.slice(1));
}
function paletteKeys() {
  $('#pal-in').addEventListener('input', e => drawPalette(e.target.value));
  $('#pal-in').addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); palSel = (palSel + (e.key === 'ArrowDown' ? 1 : -1) + palItems.length) % (palItems.length || 1);
      $$('#pal-list li').forEach((li, i) => li.setAttribute('aria-selected', String(i === palSel)));
      const li = $('#pal-' + palSel); if (li) { li.scrollIntoView({ block: 'nearest' }); $('#pal-in').setAttribute('aria-activedescendant', li.id); }
    } else if (e.key === 'Enter') { e.preventDefault(); choose(palSel); } else if (e.key === 'Escape') { e.preventDefault(); closePalette(); }
  });
  on($('#pal-list'), 'click', 'a', (e, a) => { e.preventDefault(); choose(+a.dataset.i); });
  $('#palette').addEventListener('mousedown', e => { if (e.target.id === 'palette') closePalette(); });
  addEventListener('keydown', e => {
    const typing = e.target.closest && e.target.closest('input,textarea,select,[contenteditable]');
    if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) { e.preventDefault(); $('#palette').hidden ? openPalette() : closePalette(); }
  });
}

// ---------------------------------------------------------------- boot
(async function boot() {
  try { await load(); } catch (e) {
    render($('#view'), html`<div class="wrap page-head"><h1>The Hub could not load its data</h1><p class="lede">${e.message}. Check your connection and reload.</p></div>`);
    return;
  }
  shell(); paletteKeys();
  addEventListener('hashchange', route);
  route();
  // tooltip-less buttons still announce their purpose; data-tip is visual only
  window.addEventListener('error', e => { if (String(e.message).includes('ResizeObserver')) return; console.warn(e.message); });
})();
export { esc };
