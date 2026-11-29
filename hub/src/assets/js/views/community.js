// Community: the shape of what is coming, with every form switched off. Submissions open only after the backend
// that stores them has passed a security review.
import { html, render, icon, on, toast } from '../lib/dom.js';

const PLANNED = [
  ['Share a coaster', 'Upload a Track Builder design with a name and a short note.', 'track'],
  ['Report a bug', 'Tell us what broke, on which device, and how to make it happen again.', 'warn'],
  ['Suggest a feature', 'Ideas for rides, tools or the park, voted on by players.', 'spark'],
  ['Photo mode gallery', 'Screenshots from your best rides, reviewed before they show up.', 'camera']
];
export async function mount(el) {
  render(el, html`
  <div class="wrap">
    <header class="page-head">
      <p class="eyebrow">Community</p>
      <h1>Coming once it is safe</h1>
      <p class="lede">These are the spaces we plan to open. Nothing is accepted yet: every form below is switched off until the service behind it has passed a security review, so nothing you type here is sent anywhere.</p>
    </header>
    <div class="grid g2">
      ${PLANNED.map(([t, d, i]) => html`<form class="glass panel" data-off aria-label="${t} (not open yet)">
        <div class="row"><h3>${icon(i)}${t}</h3><span class="spacer"></span><span class="badge warn">Not open yet</span></div>
        <p class="small ink2" style="margin-top:6px">${d}</p>
        <fieldset disabled style="border:0;padding:0;margin:14px 0 0;display:grid;gap:10px">
          <label class="field">Title<input type="text" placeholder="Opens after the security review"></label>
          <label class="field">Details<textarea rows="2" placeholder="Opens after the security review"></textarea></label>
          <button class="btn" type="submit">Send</button>
        </fieldset>
      </form>`)}
    </div>
    <div class="glass panel" style="margin-top:18px"><h3>${icon('shield')}What has to happen first</h3>
      <ul class="small ink2" style="margin-top:8px;padding-left:18px">
        <li>A storage backend with per-user rules, rate limits and moderation, reviewed by the security team.</li>
        <li>Clear rules on what players can post, and a way to report a post.</li>
        <li>The owner's go-ahead.</li>
      </ul></div>
  </div>`);
  on(el, 'submit', 'form[data-off]', e => { e.preventDefault(); toast('Not open yet. Nothing was sent.'); });
  return {};
}
