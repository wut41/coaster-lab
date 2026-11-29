// Status: what the Hub can honestly report. Live services that are not connected say so; nothing is estimated.
import { html, render, icon, fmtDate, $ } from '../lib/dom.js';

const BADGE = { playable: ['ok', 'Playable'], 'pending-review': ['warn', 'Pending review'], unavailable: ['bad', 'Unavailable'], 'not-imported': ['plain', 'Not imported'] };
export async function mount(el, ctx) {
  const M = ctx.data.manifest, C = ctx.data.config || {};
  const vars = Object.values(ctx.variants);
  const count = s => vars.filter(v => v.status === s).length;
  const checked = vars.filter(v => v.validation);
  const lastCheck = checked.map(v => v.validation.at).sort().pop();
  const live = [
    ['Game servers', 'No uptime monitor is connected to the Hub yet.'],
    ['Accounts and cloud saves', 'The Hub has no read access to the account service, by design.'],
    ['Players online', 'Not measured. The game has no analytics, so the Hub will not guess.'],
    ['Error reports', 'No error-reporting service is connected.']
  ];
  render(el, html`
  <div class="wrap">
    <header class="page-head">
      <p class="eyebrow">Status</p>
      <h1>What we can see right now</h1>
      <p class="lede">Facts come from this site's own build. Live services show “Not connected” until a real monitor is wired in, so a number here always means a measurement.</p>
    </header>
    <div class="grid g2">
      <section class="glass panel"><h3>${icon('pulse')}Live services</h3>
        ${live.map(([n, t]) => html`<div class="status-row"><div><b>${n}</b><p class="small muted">${t}</p></div><span class="badge plain">Not connected</span></div>`)}
      </section>
      <section class="glass panel"><h3>${icon('clock')}Archive health</h3>
        <div class="statgrid" style="margin-top:14px">
          <div class="stat"><b>${count('playable')}</b><span>Playable builds</span></div>
          <div class="stat"><b>${count('pending-review')}</b><span>Pending review</span></div>
          <div class="stat"><b>${count('unavailable')}</b><span>Unavailable</span></div>
          <div class="stat"><b>${count('not-imported')}</b><span>Not imported</span></div>
        </div>
        <p class="small muted" style="margin-top:14px">${lastCheck ? `Last checked ${fmtDate(lastCheck)} in ${checked[0].validation.environment}. A build is playable only when its file matches the copy that passed every isolation check.` : 'No build has been checked yet.'}</p>
        <a class="btn ghost sm" href="#time-machine" style="margin-top:10px">${icon('clock')}Open the Time Machine</a>
      </section>
    </div>
    <section class="section"><div class="section-head"><h2>Every archived build</h2><p class="small muted">Speed figures come from a software renderer in a test machine, so they compare builds with each other and say nothing about your device.</p></div>
      <div class="glass panel" style="overflow-x:auto"><table class="cmp-table"><thead><tr><th scope="col">Version</th><th scope="col">Build</th><th scope="col">Status</th><th scope="col">Security checks</th><th scope="col">Boot</th></tr></thead><tbody>
      ${ctx.versions.slice().reverse().flatMap(ver => ver.variants.map(v => { const b = BADGE[v.status] || BADGE['not-imported'], val = v.validation; const ch = val ? Object.values(val.checks || {}) : [];
        return html`<tr><td><a href="#tm-${ver.id}">${ver.version}</a></td><td>${v.label}</td><td><span class="badge ${b[0]}" data-tip="${v.statusText || ''}">${b[1]}</span></td><td>${val ? `${ch.filter(Boolean).length} of ${ch.length} passed` : '—'}</td><td>${val && val.perf && val.perf.loadMs != null ? Math.round(val.perf.loadMs) + ' ms' : '—'}</td></tr>`; }))}
      </tbody></table></div>
    </section>
    <section class="section"><div class="section-head"><h2>This site</h2></div>
      <div class="glass panel"><dl class="kv">
        <dt>Built from</dt><dd class="mono">${C.commit || 'unknown'}</dd>
        <dt>Built at</dt><dd>${C.builtAt ? fmtDate(C.builtAt) : 'unknown'}</dd>
        <dt>Site address</dt><dd>${C.siteUrl || 'Not set yet. The domain is not chosen.'}</dd>
        <dt>Archive origin</dt><dd>${C.archiveOrigin || 'Same site, sandboxed. A separate archive address can be set later.'}</dd>
        <dt>Game link</dt><dd>${C.gameUrl || 'Not set. Launch buttons open the archived copy instead.'}</dd>
      </dl></div>
    </section>
  </div>`);
  return {};
}
