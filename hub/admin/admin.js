// Owner dashboard (shell). Signs in with the game's account service using only its publishable key, then asks the
// server-side function, which checks the token and the owner allowlist, for a summary. This page decides nothing
// itself: if the function says no, nothing is shown. No service-role key is ever sent to or kept in the browser.
const app = document.getElementById('app');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = 'clhub.admin.session';
const session = { get() { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { return null; } }, set(v) { try { v ? sessionStorage.setItem(KEY, JSON.stringify(v)) : sessionStorage.removeItem(KEY); } catch (e) { /* private mode */ } } };
const head = '<p class="eyebrow">Coaster Playground Hub</p><h1>Owner dashboard</h1>';

async function main() {
  let cfg = {};
  try { cfg = await (await fetch('config.json', { cache: 'no-store' })).json(); } catch (e) { /* shown below */ }
  if (!cfg.supabaseUrl || !cfg.publishableKey) {
    app.innerHTML = head + '<p class="muted">Not configured yet. Set HUB_SUPABASE_URL, HUB_SUPABASE_PUBLISHABLE_KEY and HUB_ADMIN_USER_IDS on the admin site, then rebuild. See docs/hub/DEPLOYMENT.md.</p>';
    return;
  }
  const s = session.get();
  if (s && s.access_token && s.expires_at * 1000 > Date.now() + 30000) return dashboard(cfg, s);
  signIn(cfg);
}

function signIn(cfg, msg = '') {
  app.innerHTML = head + `<p class="muted">Sign in with the owner's Coaster Playground account. Other accounts are turned away by the server.</p>
    <form id="f"><label>Email<input type="email" id="e" autocomplete="username" required></label><label>Password<input type="password" id="p" autocomplete="current-password" required></label>
    <button type="submit">Sign in</button></form><p class="err small" role="alert">${esc(msg)}</p>`;
  document.getElementById('f').addEventListener('submit', async ev => {
    ev.preventDefault();
    const email = document.getElementById('e').value.trim(), password = document.getElementById('p').value;
    try {
      const r = await fetch(`${cfg.supabaseUrl}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: cfg.publishableKey, 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) });
      const body = await r.json().catch(() => ({}));
      if (!r.ok || !body.access_token) return signIn(cfg, 'That did not work. Check the email and password.');
      const s = { access_token: body.access_token, expires_at: body.expires_at || Math.floor(Date.now() / 1000) + 3000 };
      session.set(s); dashboard(cfg, s);
    } catch (e) { signIn(cfg, 'Could not reach the account service.'); }
  });
}

async function dashboard(cfg, s) {
  app.innerHTML = head + '<p class="muted">Checking with the server…</p>';
  let r, body;
  try { r = await fetch('/.netlify/functions/admin-summary', { headers: { authorization: 'Bearer ' + s.access_token }, cache: 'no-store' }); body = await r.json(); }
  catch (e) { app.innerHTML = head + '<p class="err">The dashboard service is not reachable.</p>'; return; }
  if (r.status === 401) { session.set(null); return signIn(cfg, 'Please sign in again.'); }
  if (!r.ok) { session.set(null); app.innerHTML = head + `<p class="err">${r.status === 403 ? 'This account is not an owner account.' : 'The dashboard is not set up yet.'}</p><button class="ghost" id="out">Sign out</button>`; document.getElementById('out').onclick = () => signIn(cfg); return; }
  const yn = v => v ? '<span class="yes">Set</span>' : '<span class="no">Not set</span>';
  const c = body.config;
  app.innerHTML = head + `<p class="muted small">Checked ${esc(new Date(body.checkedAt).toLocaleString())}${body.commit ? ` · build ${esc(body.commit)}` : ''}</p>
    <h2>Hub settings</h2>
    <div class="row"><span>Site address</span>${yn(c.siteUrl)}</div><div class="row"><span>Separate archive origin</span>${yn(c.archiveOrigin)}</div>
    <div class="row"><span>Status page address</span>${yn(c.statusUrl)}</div><div class="row"><span>Live game link</span>${yn(c.gameUrl)}</div>
    <h2>Not connected yet</h2>
    <div class="row"><span>Community submissions</span><span class="no">Off until reviewed</span></div><div class="row"><span>Analytics</span><span class="no">None</span></div>
    <p class="muted small" style="margin-top:16px">This is the first version of the dashboard. It shows configuration only; it cannot change anything.</p>
    <button class="ghost" id="out">Sign out</button>`;
  document.getElementById('out').onclick = () => { session.set(null); signIn(cfg); };
}
main();
