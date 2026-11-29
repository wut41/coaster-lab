// Changelog: every entry from CHANGELOG.md, searchable and filterable. Security items are listed as the public
// changelog words them; vulnerability details are not added here.
import { html, raw, esc, render, icon, $, $$, on } from '../lib/dom.js';

const CATS = [['all', 'Everything'], ['feature', 'Features'], ['fix', 'Fixes'], ['performance', 'Speed'], ['design', 'Design'], ['security', 'Security']];
export async function mount(el, ctx) {
  const L = ctx.data.changelog.entries || [];
  let q = ctx.pendingQuery || '', cat = 'all'; ctx.pendingQuery = null;
  render(el, html`
  <div class="wrap">
    <header class="page-head">
      <p class="eyebrow">Changelog</p>
      <h1>Every change, in order</h1>
      <p class="lede">Taken straight from the repository's CHANGELOG.md, newest first.</p>
      <div class="row" style="margin-top:16px;gap:12px"><input type="search" id="l-q" placeholder="Search changes" aria-label="Search changes" style="max-width:360px" value="${q}">
        <div class="seg lesson-tabs" role="group" aria-label="Category">${CATS.map(([k, n]) => html`<button data-cat="${k}" aria-pressed="${k === cat}">${n}</button>`)}</div></div>
      <p class="small muted" id="l-n" style="margin-top:10px" aria-live="polite"></p>
    </header>
    <div id="l-list"></div>
  </div>`);
  const hl = (t, ql) => { if (!ql) return esc(t); const i = t.toLowerCase().indexOf(ql); return i < 0 ? esc(t) : esc(t.slice(0, i)) + '<mark>' + esc(t.slice(i, i + ql.length)) + '</mark>' + esc(t.slice(i + ql.length)); };
  function draw() {
    const ql = q.toLowerCase();
    let n = 0;
    const out = L.map(e => {
      const verHit = ql && (e.version.toLowerCase().includes(ql) || (e.title || '').toLowerCase().includes(ql));
      const items = e.items.filter(i => (cat === 'all' || i.category === cat) && (!ql || verHit || i.text.toLowerCase().includes(ql)));
      n += items.length; return { e, items };
    }).filter(x => x.items.length);
    $('#l-n', el).textContent = `${n} change${n === 1 ? '' : 's'} in ${out.length} release${out.length === 1 ? '' : 's'}`;
    render($('#l-list', el), out.length ? html`${out.map(({ e, items }) => { const v = ctx.versions.find(x => x.version === e.version); return html`<section class="log-entry">
      <div class="v">${e.version}${e.title ? html`<small>${e.title}</small>` : ''}${v ? html`<small><a href="#tm-${v.id}">Open in the Time Machine</a></small>` : ''}</div>
      <div>${e.intro ? html`<p class="ink2" style="margin-bottom:8px">${e.intro}</p>` : ''}${items.map(i => html`<div class="log-item"><span class="cat ${i.category}">${i.category === 'performance' ? 'speed' : i.category}</span><span>${i.label ? html`<b>${i.label}</b> ` : ''}${raw(hl(i.text, ql))}</span></div>`)}</div>
    </section>`; })}` : html`<div class="empty">No change matches. Try a version number like 10.6, or a word like “camera”.</div>`);
  }
  let t0;
  $('#l-q', el).addEventListener('input', e => { clearTimeout(t0); t0 = setTimeout(() => { q = e.target.value.trim(); draw(); }, 120); });
  on(el, 'click', '[data-cat]', (e, b) => { cat = b.dataset.cat; $$('[data-cat]', el).forEach(x => x.setAttribute('aria-pressed', String(x === b))); draw(); });
  draw();
  return { update() { if (ctx.pendingQuery) { q = ctx.pendingQuery; ctx.pendingQuery = null; $('#l-q', el).value = q; draw(); } } };
}
