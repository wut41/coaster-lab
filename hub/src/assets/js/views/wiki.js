// Player guide: verified features only, each section tagged with the version it arrived in and where that is written down.
import { html, raw, esc, render, icon, $, $$, on } from '../lib/dom.js';

function mark(text, q) {
  if (!q) return esc(text);
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return esc(text);
  return esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + q.length)) + '</mark>' + esc(text.slice(i + q.length));
}
const textOf = s => [s.h, ...(s.p || []), ...(s.list || [])].join(' ').toLowerCase();

export async function mount(el, ctx, arg) {
  const W = ctx.data.content.wiki, topics = W.topics;
  let cur = topics.find(t => t.id === arg) || topics[0], q = '';
  render(el, html`
  <div class="wrap">
    <header class="page-head">
      <p class="eyebrow">Player guide</p>
      <h1>How Coaster Playground works</h1>
      <p class="lede">Written from Coaster Playground ${W.basedOn}. Every section says which version it arrived in and where that is recorded, so nothing here is a plan or a guess.</p>
      <div style="margin-top:16px;max-width:520px"><input type="search" id="w-q" placeholder="Search the guide" aria-label="Search the guide"></div>
    </header>
    <div class="wiki">
      <nav class="glass" aria-label="Guide topics" id="w-nav"></nav>
      <article class="glass panel article" id="w-body" tabindex="-1"></article>
    </div>
  </div>`);

  function nav() {
    const hits = q ? topics.filter(t => t.sections.some(s => textOf(s).includes(q.toLowerCase())) || t.title.toLowerCase().includes(q.toLowerCase())) : topics;
    render($('#w-nav', el), html`${hits.map(t => html`<a href="#guide-${t.id}" aria-current="${t === cur && !q}">${t.title}</a>`)}${hits.length ? '' : html`<p class="small muted" style="padding:8px 12px">No topic matches.</p>`}`);
  }
  function section(s, t) {
    return html`<section id="g-${t.id}-${s.h.toLowerCase().replace(/[^a-z0-9]+/g, '-')}">
      <h3>${raw(mark(s.h, q))}</h3>
      ${(s.p || []).map(p => html`<p>${raw(mark(p, q))}</p>`)}
      ${s.list ? html`<ul>${s.list.map(li => { const k = li.indexOf(': '); return k > 0 && k < 28 ? html`<li><b>${raw(mark(li.slice(0, k), q))}</b>: ${raw(mark(li.slice(k + 2), q))}</li>` : html`<li>${raw(mark(li, q))}</li>`; })}</ul>` : ''}
      <p class="src">Since ${s.since} · ${s.source}</p>
    </section>`;
  }
  function body() {
    if (q) {
      const ql = q.toLowerCase();
      const res = topics.flatMap(t => t.sections.filter(s => textOf(s).includes(ql)).map(s => ({ t, s })));
      render($('#w-body', el), html`<h2>Results for “${q}”</h2><p class="small muted">${res.length} section${res.length === 1 ? '' : 's'}</p>
        ${res.length ? res.map(({ t, s }) => html`<p class="eyebrow" style="margin-top:26px">${t.title}</p>${section(s, t)}`) : html`<div class="empty" style="margin-top:18px">Nothing in the guide mentions that yet.</div>`}`);
      return;
    }
    const i = topics.indexOf(cur), prev = topics[i - 1], next = topics[i + 1];
    render($('#w-body', el), html`
      <div class="row"><span class="badge plain">${icon(cur.icon || 'book')}${cur.title}</span></div>
      <h2 style="margin-top:12px">${cur.title}</h2><p class="lede" style="margin-top:4px">${cur.summary}</p>
      ${cur.sections.map(s => section(s, cur))}
      <div class="row" style="margin-top:30px;border-top:1px solid var(--line);padding-top:18px">
        ${prev ? html`<a class="btn ghost" href="#guide-${prev.id}">${icon('left')}${prev.title}</a>` : ''}<span class="spacer"></span>
        ${next ? html`<a class="btn ghost" href="#guide-${next.id}">${next.title}${icon('right')}</a>` : ''}
      </div>`);
  }
  let t0;
  $('#w-q', el).addEventListener('input', e => { clearTimeout(t0); t0 = setTimeout(() => { q = e.target.value.trim(); nav(); body(); }, 120); });
  nav(); body();
  return {
    update(a) { const t = topics.find(x => x.id === a); if (t) { cur = t; q = ''; $('#w-q', el).value = ''; nav(); body(); $('#w-body', el).focus({ preventScroll: true }); window.scrollTo({ top: 0 }); } }
  };
}
