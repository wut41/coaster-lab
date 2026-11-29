// Roadmap: what is done, what is open now and what is scheduled. Only dated, committed items appear; branch work
// that is not in any build is listed separately so nobody mistakes it for a feature.
import { html, render, icon } from '../lib/dom.js';

export async function mount(el, ctx) {
  const S = ctx.data.content.site;
  const mark = { done: '✓', now: '●', next: '' };
  render(el, html`
  <div class="wrap">
    <header class="page-head">
      <p class="eyebrow">Roadmap</p>
      <h1>Where Coaster Playground is heading</h1>
      <p class="lede">Only work that is finished, open right now or on the calendar. Ideas without a date stay off this page.</p>
    </header>
    <div class="grid split" style="align-items:start" id="rm-grid">
      <div class="glass panel"><div class="roadmap">
        ${S.roadmap.map(r => html`<div class="step ${r.state}"><span class="dot" aria-hidden="true">${mark[r.state]}</span><div>
          <p class="small muted">${r.state === 'done' ? 'Done' : r.state === 'now' ? 'In progress' : 'Scheduled'} · ${r.when}</p>
          <h3 style="margin-top:2px">${r.title}</h3><p class="small ink2" style="margin-top:4px">${r.text}</p></div></div>`)}
      </div></div>
      <aside class="glass panel"><h3>${icon('build')}On a branch, not in a build</h3><p class="small muted" style="margin-top:6px">${S.branches.intro}</p>
        ${S.branches.items.map(b => html`<div class="status-row"><div><b>${b.title}</b><p class="small ink2" style="margin-top:4px">${b.text}</p></div><span class="badge plain">Not released</span></div>`)}
        <p class="small muted" style="margin-top:10px">Source: ${S.branches.source}</p>
        <a class="btn ghost sm" href="#changelog" style="margin-top:12px">${icon('book')}Read the changelog</a></aside>
    </div>
  </div>`);
  return {};
}
