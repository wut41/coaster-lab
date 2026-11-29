// The Time Machine: every version of Coaster Playground on one draggable track. Pick a stop to see what it was, look at
// pictures from that day, compare it with the one before, and play it in the sandboxed archive player.
import { html, render, icon, fmtDate, fmtBytes, fmtInt, signed, $, $$, on, store, reduced, toast } from '../lib/dom.js';
import { play } from '../lib/player.js';
import { sliderHTML, wireSliders } from '../lib/slider.js';

const STATUS = {
  'playable': ['ok', 'Playable'],
  'pending-review': ['warn', 'Pending review'],
  'not-imported': ['info', 'Not imported yet'],
  'unavailable': ['bad', 'Unavailable']
};
const ERA_COLORS = ['#7d8796', '#45c8e6', '#4fd18b', '#9b8cff', '#ff8a3d', '#e0559f', '#f2b84b', '#45c8e6', '#ff8a3d', '#4fd18b'];

export async function mount(el, ctx, arg) {
  const { manifest, shots } = ctx.data;
  const all = ctx.versions;
  const eraIx = Object.fromEntries(manifest.eras.map((e, i) => [e.id, i]));
  const f = { era: 'all', cat: 'all', playable: false, side: true };
  let sel = Math.max(0, all.findIndex(v => v.id === arg));
  if (!arg) sel = all.indexOf(ctx.latest);
  const counts = { total: all.length, playable: all.filter(v => ctx.playable(v)).length, files: all.reduce((n, v) => n + v.variants.length, 0) };

  render(el, html`
  <div class="wrap">
    <header class="page-head">
      <p class="eyebrow">Time Machine</p>
      <h1>Ride any day of Coaster Playground's history</h1>
      <p class="lede">${counts.total} versions and ${counts.files} build files, from the first prototype to ${ctx.latest.version}. ${counts.playable} can be played right here, offline and sealed off from the live game. Drag the track, or use the arrow keys.</p>
    </header>
    <div class="tm-filters" role="group" aria-label="Filter versions">
      <div class="tm-eras"><button class="chip" data-era="all" aria-pressed="true">All eras</button>
      ${manifest.eras.map((e, i) => html`<button class="chip" data-era="${e.id}" aria-pressed="false" data-tip="${e.range}"><span class="dot" style="background:${ERA_COLORS[i]}"></span>${e.name}</button>`)}</div>
      <span class="spacer"></span>
      <label class="sr-only" for="tm-cat">Category</label>
      <select id="tm-cat" style="width:auto;min-height:34px;font-size:13px"><option value="all">Every category</option>${manifest.categories.map(c => html`<option value="${c}">${c[0].toUpperCase() + c.slice(1)}</option>`)}</select>
      <label class="switch small"><input type="checkbox" id="tm-play"> Playable only</label>
      <label class="switch small"><input type="checkbox" id="tm-side" checked> Side projects</label>
    </div>
  </div>
  <div class="tm-stage">
    <div class="tm-fade l"></div><div class="tm-fade r"></div>
    <div class="tm-track" tabindex="0" role="listbox" aria-label="Versions. Use left and right arrow keys to move, Enter to open." aria-activedescendant="">
      <div class="tm-rail"></div>
    </div>
  </div>
  <div class="wrap">
    <div class="tm-controls">
      <button class="btn sm" data-act="prev" aria-label="Previous version">${icon('left')}</button>
      <button class="btn sm" data-act="next" aria-label="Next version">${icon('right')}</button>
      <button class="btn sm" data-act="present">${icon('rotate')}Return to present</button>
      <span class="hint">Drag or swipe the track · ← → keys · Home and End jump to the ends</span>
    </div>
    <div id="tm-detail" aria-live="polite"></div>
  </div>`);

  const track = $('.tm-track', el), rail = $('.tm-rail', el);
  let nodes = [], pos = [], tx = 0, W = 0;

  // ---- layout of the track
  const match = v => (f.era === 'all' || v.era === f.era) && (f.cat === 'all' || v.categories.includes(f.cat)) && (!f.playable || ctx.playable(v)) && (f.side || !v.sideBranch);
  function layout() {
    W = track.clientWidth;
    const step = W < 600 ? 104 : 132, H = track.clientHeight, mid = H * 0.56, amp = H * 0.14;
    pos = []; let x = Math.max(80, W * 0.12), prevEra = null;
    all.forEach((v, i) => { if (prevEra && v.era !== prevEra) x += 46; prevEra = v.era; pos.push([x, mid + Math.sin(i * 0.85) * amp * (v.sideBranch ? 0.4 : 1) + (v.sideBranch ? amp * 0.9 : 0)]); x += step; });
    const width = x + W * 0.3;
    // smooth rail through the stops (main line only), plus ties
    const main = all.map((v, i) => [v, pos[i]]).filter(([v]) => !v.sideBranch).map(([, p]) => p);
    const ext = [[main[0][0] - 400, main[0][1]], ...main, [main[main.length - 1][0] + 600, main[main.length - 1][1]]];
    let d = `M${ext[0][0]},${ext[0][1]}`;
    for (let i = 0; i < ext.length - 1; i++) { const p0 = ext[Math.max(0, i - 1)], p1 = ext[i], p2 = ext[i + 1], p3 = ext[Math.min(ext.length - 1, i + 2)]; d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`; }
    const eraStarts = manifest.eras.map((e, i) => { const k = all.findIndex(v => v.era === e.id); return k < 0 ? null : html`<div class="tm-era" style="left:${pos[k][0] - 34}px;color:${ERA_COLORS[i]}">${e.name}</div>`; });
    render(rail, html`
      ${eraStarts}
      <svg class="rail" width="${width}" height="${H}" aria-hidden="true">
        <defs><clipPath id="tm-done"><rect x="-500" y="0" width="0" height="${H}"></rect></clipPath></defs>
        <path d="${d}" fill="none" stroke="var(--line-2)" stroke-width="14" stroke-dasharray="2 10"></path>
        <path d="${d}" fill="none" stroke="var(--ink-4)" stroke-width="2" transform="translate(0,-4)"></path>
        <path d="${d}" fill="none" stroke="var(--ink-4)" stroke-width="2" transform="translate(0,4)"></path>
        <g clip-path="url(#tm-done)"><path d="${d}" fill="none" stroke="var(--accent)" stroke-width="2.4" transform="translate(0,-4)"></path><path d="${d}" fill="none" stroke="var(--accent)" stroke-width="2.4" transform="translate(0,4)"></path></g>
      </svg>
      ${all.map((v, i) => html`<button class="tm-node ${ctx.playable(v) ? 'has-play' : ''} ${v.sideBranch ? 'side' : ''} ${v.milestone ? 'milestone' : ''}" id="tm-n-${v.id}" role="option" data-i="${i}" tabindex="-1" aria-selected="false" style="left:${pos[i][0]}px;top:${pos[i][1]}px" aria-label="${v.version}: ${v.title}${v.date ? ', ' + fmtDate(v.date) : ''}${ctx.playable(v) ? ', playable' : ''}"><span class="lbl">${v.version.replace('Prototype ', 'P')}</span><span class="pin"></span><span class="sub">${v.date ? fmtDate(v.date).replace(/ 2026$/, '') : v.sideBranch ? 'side project' : 'undated'}</span></button>`)}
      <svg class="tm-cart" viewBox="0 0 34 18" aria-hidden="true"><rect x="2" y="2" width="30" height="10" rx="4" fill="var(--accent)"/><rect x="6" y="4" width="8" height="5" rx="2" fill="rgba(0,0,0,.25)"/><rect x="18" y="4" width="8" height="5" rx="2" fill="rgba(0,0,0,.25)"/><circle cx="9" cy="14" r="3" fill="var(--ink)"/><circle cx="25" cy="14" r="3" fill="var(--ink)"/></svg>`);
    rail.style.width = width + 'px';
    nodes = $$('.tm-node', rail);
    applyFilter(); place(sel, false);
  }
  function applyFilter() { nodes.forEach((n, i) => n.classList.toggle('dim', !match(all[i]))); }
  const clampTx = t => Math.min(W * 0.4, Math.max(-(parseFloat(rail.style.width) - W * 0.6), t));
  function setTx(t, smooth) {
    tx = clampTx(t);
    rail.style.transition = smooth && !reduced() ? 'transform 700ms cubic-bezier(.16,1,.3,1)' : 'none';
    rail.style.transform = `translate3d(${tx}px,0,0)`;
  }
  function place(i, smooth = true) {
    sel = i;
    nodes.forEach((n, k) => { n.setAttribute('aria-current', String(k === i)); n.setAttribute('aria-selected', String(k === i)); });
    const [x, y] = pos[i];
    const cart = $('.tm-cart', rail); cart.style.left = x + 'px'; cart.style.top = (y - 26) + 'px';
    const clip = $('#tm-done rect', rail); if (clip) clip.setAttribute('width', x + 500);
    track.setAttribute('aria-activedescendant', nodes[i].id);
    setTx(W / 2 - x, smooth);
  }
  const visible = () => all.map((v, i) => i).filter(i => match(all[i]));
  function select(i, { push = true, smooth = true } = {}) {
    if (i < 0 || i >= all.length) return;
    place(i, smooth);
    detail(all[i]);
    if (push && location.hash !== '#tm-' + all[i].id) history.replaceState(null, '', '#tm-' + all[i].id);
  }
  function step(dir) { const vis = visible(); if (!vis.length) return; let k = vis.findIndex(i => i >= sel); if (dir > 0) k = vis.find(i => i > sel); else k = [...vis].reverse().find(i => i < sel); if (k != null) select(k); }

  // ---- drag with inertia, wheel, keys
  let drag = null, vel = 0, raf = 0;
  track.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    drag = { x: e.clientX, tx, moved: 0, t: performance.now(), last: e.clientX, id: e.pointerId }; vel = 0; cancelAnimationFrame(raf);
  });
  track.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x; drag.moved = Math.max(drag.moved, Math.abs(dx));
    if (drag.moved > 6 && !drag.cap) { track.setPointerCapture(e.pointerId); drag.cap = true; }
    const now = performance.now(); vel = (e.clientX - drag.last) / Math.max(1, now - drag.t) * 16; drag.last = e.clientX; drag.t = now;
    setTx(drag.tx + dx, false);
  });
  const end = e => {
    if (!drag) return;
    const wasDrag = drag.moved > 6; drag = null;
    if (!wasDrag) { const n = e.target.closest && e.target.closest('.tm-node'); if (n) select(+n.dataset.i); return; }
    if (reduced()) return;
    const glide = () => { vel *= 0.94; if (Math.abs(vel) < 0.3) return; setTx(tx + vel, false); raf = requestAnimationFrame(glide); };
    raf = requestAnimationFrame(glide);
  };
  track.addEventListener('pointerup', end); track.addEventListener('pointercancel', () => { drag = null; });
  track.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) { e.preventDefault(); setTx(tx - (e.deltaX || e.deltaY), false); } }, { passive: false });
  track.addEventListener('keydown', e => {
    const k = e.key;
    if (k === 'ArrowRight') { e.preventDefault(); step(1); } else if (k === 'ArrowLeft') { e.preventDefault(); step(-1); }
    else if (k === 'Home') { e.preventDefault(); select(visible()[0]); } else if (k === 'End') { e.preventDefault(); select(visible().pop()); }
    else if (k === 'Enter' || k === ' ') { e.preventDefault(); $('#tm-detail', el).scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' }); }
  });

  // ---- filters and buttons
  on(el, 'click', '[data-era]', (e, b) => { f.era = b.dataset.era; $$('[data-era]', el).forEach(x => x.setAttribute('aria-pressed', String(x === b))); refilter(); });
  $('#tm-cat', el).addEventListener('change', e => { f.cat = e.target.value; refilter(); });
  $('#tm-play', el).addEventListener('change', e => { f.playable = e.target.checked; refilter(); });
  $('#tm-side', el).addEventListener('change', e => { f.side = e.target.checked; refilter(); });
  function refilter() {
    applyFilter();
    const vis = visible();
    if (!vis.length) { toast('No version matches those filters.'); return; }
    if (!vis.includes(sel)) select(vis[vis.length - 1]);
  }
  on(el, 'click', '[data-act]', (e, b) => {
    const a = b.dataset.act;
    if (a === 'prev') step(-1); else if (a === 'next') step(1);
    else if (a === 'present') { f.era = 'all'; f.cat = 'all'; f.playable = false; $$('[data-era]', el).forEach(x => x.setAttribute('aria-pressed', String(x.dataset.era === 'all'))); $('#tm-cat', el).value = 'all'; $('#tm-play', el).checked = false; applyFilter(); select(all.indexOf(ctx.latest)); }
    else if (a === 'play') launch(b.dataset.variant);
    else if (a === 'details') { const d = $('#tm-tech', el); d.open = true; d.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' }); }
    else if (a === 'notes') { ctx.pendingQuery = b.dataset.q; ctx.go('changelog'); }
    else if (a === 'shot') showShot(+b.dataset.k);
  });

  // ---- detail panel
  let gallery = [];
  function mainVariant(v) { return ctx.playable(v) || v.variants.find(x => x.facts) || v.variants[0]; }
  function prevMain(v) { const i = all.indexOf(v); for (let k = i - 1; k >= 0; k--) if (!all[k].sideBranch && mainVariant(all[k]).facts) return all[k]; return null; }
  function detail(v) {
    const mv = mainVariant(v), pv = prevMain(v), pmv = pv && mainVariant(pv);
    const playVar = ctx.playable(v);
    const era = manifest.eras.find(e => e.id === v.era);
    gallery = [];
    for (const x of v.variants) if (x.validation && x.validation.capture && x.status === 'playable') gallery.push({ img: x.validation.capture, cap: `${x.label}: first screen, captured by the archive check`, kind: 'Archive capture' });
    for (const s of (shots.versions[v.id] || [])) gallery.push({ img: s.image, cap: s.caption, kind: 'Development screenshot', src: s.original, before: s.before && s.before.image });
    const newCats = pv ? v.categories.filter(c => !all.slice(0, all.indexOf(v)).some(o => o.categories.includes(c))) : v.categories;
    const facts = mv && mv.facts, pfacts = pmv && pmv.facts;
    render($('#tm-detail', el), html`
    <div class="tm-detail">
      <div>
        <div class="glass" style="padding:6px">
          <div class="shot" id="tm-shot"></div>
        </div>
        ${gallery.length > 1 ? html`<div class="thumbs" role="group" aria-label="Pictures of ${v.version}">${gallery.map((g, k) => html`<button data-act="shot" data-k="${k}" aria-pressed="${k === 0}" aria-label="${g.cap}"><img src="${g.img}" alt="" loading="lazy"></button>`)}</div>` : ''}
        <p class="small muted" id="tm-shot-cap" style="margin-top:8px"></p>
      </div>
      <div class="glass panel">
        <div class="vhead"><span class="num">${v.version}</span><span class="muted">${v.date ? fmtDate(v.date) : 'Date unknown'}</span>${v.latest ? html`<span class="badge ok">Current</span>` : ''}${v.sideBranch ? html`<span class="badge info">Side project</span>` : ''}</div>
        <h2 style="margin-top:8px">${v.title}</h2>
        <p class="ink2" style="margin-top:10px">${v.summary}</p>
        <div class="row" style="margin-top:12px">${era ? html`<span class="badge plain">${era.name} era</span>` : ''}${v.milestone ? html`<span class="badge accent">${v.milestone}</span>` : ''}</div>
        <div class="row" style="margin-top:18px">
          ${playVar ? html`<button class="btn primary" data-act="play" data-variant="${playVar.id}">${icon('play')}Play ${v.version}</button>` : html`<button class="btn primary" aria-disabled="true" disabled data-tip="${mv && mv.statusText || 'Not playable yet'}">${icon('lock')}Not playable yet</button>`}
          <button class="btn" data-act="details">${icon('info')}Details</button>
          ${pv ? html`<a class="btn" href="#cmp-${pv.id}--${v.id}">${icon('compare')}Compare with ${pv.version}</a>` : ''}
          <button class="btn ghost" data-act="notes" data-q="${v.version}">${icon('map')}Patch notes</button>
        </div>
        <p class="small muted" style="margin-top:10px">${v.dateNote || ''}</p>
      </div>
    </div>

    <div class="grid g3 section" style="margin-top:20px">
      <div class="glass panel"><h3>Features</h3><ul class="ticks" style="margin-top:12px">${v.features.map(x => html`<li>${x}</li>`)}</ul></div>
      <div class="glass panel"><h3>Compared with ${pv ? pv.version : 'nothing before it'}</h3>
        ${facts && pfacts ? html`<div class="diff" style="margin-top:12px"><span>File <b>${fmtBytes(facts.bytes)}</b> <span class="${facts.bytes >= pfacts.bytes ? 'up' : 'down'}">${signed(facts.bytes - pfacts.bytes, fmtBytes)}</span></span><span>Lines <b>${fmtInt(facts.lines)}</b> <span class="${facts.lines >= pfacts.lines ? 'up' : 'down'}">${signed(facts.lines - pfacts.lines)}</span></span></div>` : facts ? html`<div class="diff" style="margin-top:12px"><span>File <b>${fmtBytes(facts.bytes)}</b></span><span>Lines <b>${fmtInt(facts.lines)}</b></span></div>` : html`<p class="small muted" style="margin-top:12px">Size and line counts appear once the build file is in this checkout.</p>`}
        ${newCats.length ? html`<p class="small" style="margin-top:12px">First version with: ${newCats.join(', ')}</p>` : ''}
        ${v.limitations.length ? html`<h4 style="margin-top:16px">Limitations</h4><ul class="ticks minus" style="margin-top:8px">${v.limitations.map(x => html`<li>${x}</li>`)}</ul>` : ''}
      </div>
      <div class="glass panel"><h3>Who built it</h3>
        ${v.contributors.length ? v.contributors.map(c => html`<div class="contrib"><span class="avatar" style="background:${c.name === 'Codex' ? '#5b6ee1' : '#d97757'}">${c.name.split(' ').map(w => w[0]).join('')}</span><div><strong>${c.name}</strong><div class="small muted">${c.evidence}</div></div></div>`) : html`<p class="small muted" style="margin-top:10px">No file or commit names who built this version, so the Hub credits no one. The owner directed every version.</p>`}
      </div>
    </div>

    <details class="glass panel section" id="tm-tech" style="margin-top:16px">
      <summary><strong>Build files and checks</strong> <span class="muted small">(${v.variants.length} file${v.variants.length > 1 ? 's' : ''})</span></summary>
      <div style="margin-top:14px">${v.variants.map(x => variantRow(x))}</div>
    </details>`);
    showShot(0);
    wireSliders($('#tm-detail', el));
  }
  function variantRow(x) {
    const [tone, label] = STATUS[x.status];
    const val = x.validation;
    return html`<div class="variant"><div>
        <div class="row"><strong>${x.label}</strong><span class="badge ${tone}">${label}</span></div>
        <div class="meta" style="margin-top:4px">${x.statusText || ''}${x.note ? ' ' + x.note : ''}</div>
        ${x.facts ? html`<div class="meta mono" style="margin-top:6px">${fmtBytes(x.facts.bytes)} · ${fmtInt(x.facts.lines)} lines · sha256 ${x.sourceSha256.slice(0, 12)}… · ${x.sourceCommit ? html`commit ${x.sourceCommit.sha.slice(0, 7)} (${x.sourceCommit.ref})` : x.home}</div>` : html`<div class="meta" style="margin-top:6px">Lives on: ${x.home}</div>`}
        ${val ? html`<div class="meta" style="margin-top:6px">Security check ${val.security === 'passed' ? 'passed' : 'failed'} (${Object.values(val.checks).filter(Boolean).length} of ${Object.keys(val.checks).length}) on ${fmtDate(val.at)}. ${val.perf && val.perf.fps ? `Boot ${(val.perf.loadMs / 1000).toFixed(1)} s, ${val.perf.fps} fps on the software test renderer.` : ''}${val.originalErrors.length ? ` ${val.originalErrors.length} error${val.originalErrors.length > 1 ? 's' : ''} also happen in the original file.` : ''}</div>` : ''}
      </div>
      ${x.status === 'playable' ? html`<button class="btn sm" data-act="play" data-variant="${x.id}">${icon('play')}Play</button>` : html`<span></span>`}</div>`;
  }
  function showShot(k) {
    const box = $('#tm-shot', el), cap = $('#tm-shot-cap', el); if (!box) return;
    const g = gallery[k];
    $$('.thumbs button', el).forEach((b, i) => b.setAttribute('aria-pressed', String(i === k)));
    if (!g) { render(box, html`<div class="empty" style="height:100%;display:grid;place-items:center;border:0">No pictures of this version yet.</div>`); render(cap, ''); return; }
    render(box, g.before ? sliderHTML(g.img, g.before, 'After', 'Before', g.cap) : html`<img src="${g.img}" alt="${g.cap}"><div class="cap"><span class="badge plain">${g.kind}</span></div>`);
    if (g.before) { box.style.aspectRatio = 'auto'; wireSliders(box); } else box.style.aspectRatio = '';
    render(cap, html`${g.cap}${g.src ? html` · original: ${g.src}` : ''}`);
  }
  function launch(id) {
    const x = ctx.variants[id];
    if (!x || x.status !== 'playable') { toast('That build is not playable yet.', 'error'); return; }
    play({ src: x.src, title: `Coaster Playground ${x.ver.version}`, version: x.label, offlineNote: x.validation && x.validation.offlineNote });
  }

  const ro = new ResizeObserver(() => layout()); ro.observe(track);
  layout(); select(sel, { push: false, smooth: false });
  return {
    update(a) { const i = all.findIndex(v => v.id === a); if (i >= 0 && i !== sel) select(i, { push: false }); },
    destroy() { ro.disconnect(); cancelAnimationFrame(raf); }
  };
}
