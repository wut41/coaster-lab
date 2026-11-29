// AI team: who works on Coaster Playground. Specific work is credited only where a commit, changelog or file says so.
import { html, render, icon } from '../lib/dom.js';

export async function mount(el, ctx) {
  const T = ctx.data.content.team;
  render(el, html`
  <div class="wrap">
    <header class="page-head">
      <p class="eyebrow">The team</p>
      <h1>Who builds Coaster Playground</h1>
      <p class="lede">${T.intro}</p>
    </header>
    <div class="grid g2">
      ${T.members.map(m => html`<article class="glass panel member">
        <div class="avatar" style="background:${m.color}22;color:${m.color};border:1px solid ${m.color}55;display:grid;place-items:center;font-weight:700">${m.initials}</div>
        <div>
          <h3>${m.name}</h3><p class="small muted">${m.role}</p>
          <p class="small ink2" style="margin-top:8px">${m.about}</p>
          ${m.work.length ? html`<ul>${m.work.map(w => html`<li>${w.what}<div class="ev">Evidence: ${w.evidence}</div></li>`)}</ul>`
            : html`<p class="small muted" style="margin-top:10px">No specific work is credited yet, because no commit, changelog or file in the repository names this collaborator for a change.</p>`}
        </div>
      </article>`)}
    </div>
    <div class="glass panel" style="margin-top:18px"><h3>${icon('info')}A note on credit</h3><p class="small ink2" style="margin-top:6px">${T.unattributed}</p><p class="small muted" style="margin-top:8px">Roles come from ${T.source}. If a credit is missing or wrong, the fix is a pull request to hub/content/team.json with the evidence.</p></div>
  </div>`);
  return {};
}
