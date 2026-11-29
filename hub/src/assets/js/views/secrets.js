// Secrets: the hidden rides and easter eggs players can find, behind spoiler covers. Nothing about owner tools,
// accounts, debug commands or bugs appears here.
import { html, render, icon, $, $$, on, store } from '../lib/dom.js';

export async function mount(el, ctx) {
  const R = ctx.data.rides, S = R.secrets || [], tips = ctx.data.content.site.tips || [];
  const seen = store.get('spoilers', {});
  render(el, html`
  <div class="wrap">
    <header class="page-head">
      <p class="eyebrow">Secrets</p>
      <h1>Hidden in the park</h1>
      <p class="lede">Coaster Playground hides ${S.length} secret rides. Each card is covered until you choose to look. Spoilers are only for things players can find in the game itself.</p>
      <div class="row" style="margin-top:14px"><button class="btn ghost sm" data-act="all">Reveal all</button><button class="btn ghost sm" data-act="none">Cover all</button></div>
    </header>
    <div class="grid g2">
      ${S.map(s => { const r = R.rides.find(x => x.name === s.ride); return html`<article class="glass panel spoiler ${seen[s.key] ? 'open' : ''}" data-key="${s.key}">
        <div class="row"><span class="icon" aria-hidden="true">${s.icon}</span><div><h3>${seen[s.key] ? s.ride : 'Secret ride'}</h3><p class="small muted">${s.tease}</p></div></div>
        <div class="reveal" aria-hidden="${!seen[s.key]}">
          <p class="small"><b>${s.ride}</b>${r ? ` · ${r.type}` : ''}</p><p class="small ink2" style="margin-top:6px">${s.how}</p>
          ${r ? html`<a class="btn sm" style="margin-top:10px" href="#ride-${r.key}" data-ride>${icon('track')}See the track</a>` : ''}
        </div>
        <button class="btn sm ${seen[s.key] ? 'ghost' : 'primary'}" style="margin-top:12px" data-toggle aria-expanded="${!!seen[s.key]}">${seen[s.key] ? 'Cover it again' : 'Reveal the secret'}</button>
      </article>`; })}
    </div>
    <section class="section"><div class="section-head"><h2>Small tricks</h2><p class="small muted">Not secrets exactly, but easy to miss.</p></div>
      <div class="grid g2">${tips.map(t => html`<div class="glass panel"><p class="small ink2">${icon('spark')} ${t}</p></div>`)}</div>
    </section>
  </div>`);
  const set = (key, v) => { seen[key] = v; store.set('spoilers', seen); };
  function paint(card) {
    const k = card.dataset.key, open = !!seen[k], s = S.find(x => x.key === k);
    card.classList.toggle('open', open);
    $('h3', card).textContent = open ? s.ride : 'Secret ride';
    $('.reveal', card).setAttribute('aria-hidden', String(!open));
    const b = $('[data-toggle]', card); b.textContent = open ? 'Cover it again' : 'Reveal the secret'; b.setAttribute('aria-expanded', String(open)); b.classList.toggle('primary', !open); b.classList.toggle('ghost', open);
  }
  on(el, 'click', '[data-toggle]', (e, b) => { const c = b.closest('[data-key]'); set(c.dataset.key, !seen[c.dataset.key]); paint(c); });
  on(el, 'click', '[data-ride]', () => store.set('showSecretRides', true));
  on(el, 'click', '[data-act]', (e, b) => { $$('[data-key]', el).forEach(c => { set(c.dataset.key, b.dataset.act === 'all'); paint(c); }); });
  return {};
}
