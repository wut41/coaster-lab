
// ---- [11.1.2] admin account: the security question, after the password (and the authenticator code) ------------------
// The question is only ASKED here. The game server (cl_ext op 'c') knows the answer, checks it, and counts the one try:
// a wrong answer locks the admin tools for an hour. Nothing in this page says what the answer looks like, on purpose.
// Server answers to op 'a': true (open) · 'mfa' (code first) · 'color' (ask) · {locked: seconds} (wait).
const COL1112 = { st: '', until: 0, busy: false, err: '' };
function colSee1112(r) { const l = r && typeof r === 'object' && Number.isFinite(r.locked) ? Math.max(0, Math.min(3600, r.locked)) : 0; COL1112.st = r === 'color' ? 'ask' : l ? 'locked' : ''; COL1112.until = l ? Date.now() + l * 1000 : 0; return r === true || r === 'mfa' || !!COL1112.st }
async function colGo1112() {
  const C = COL1112, uid = AUTH10.s && !AUTH10.link ? AUTH10.s.uid : '', w = String(AUTH10.ui.col12 || '').trim(); if (C.busy || !uid || C.st !== 'ask') return;
  if (!w) { C.err = 'Type your answer first. An empty box does not use up your try.'; acctDraw10(); return }
  C.busy = true; C.err = ''; acctDraw10();
  try {
    const r = await rpc10('cl_ext', { p_op: 'c', p_arg: { w } }, 15e3); if ((AUTH10.s && AUTH10.s.uid) !== uid) return;
    if (r === null) throw new Error('no answer'); colSee1112(r); AUTH10.ui.col12 = '';
    if (r === true) { MFA1161.msg = '✅ That’s right. The admin tools are open.'; XT10.at = 0; await xtCheck10(true) }
    // a check that was already on its way may bring the old state back: wait for it, then ask once more
    for (let i = 0; MFA1161.b && i < 200; i++) await new Promise(f => setTimeout(f, 100)); await mfaCheck1161(true);
  } catch (e) { C.err = 'The game server did not answer. Checking where things stand…'; setTimeout(() => mfaCheck1161(true), 1500) }
  finally { C.busy = false; try { acctDraw10() } catch (e) {} }
}
{ const f0 = mfaHTML1161; mfaHTML1161 = function () { const h = f0.apply(this, arguments), C = COL1112; if (!h || !C.st) return h;
  const left = Math.max(1, Math.ceil((C.until - Date.now()) / 60000));
  const body = C.st === 'locked' ? `<p class="acMsg bad" role="alert">🔒 Wrong answer. The admin tools are locked. Try again in ${left} minute${left === 1 ? '' : 's'}.</p>`
    : `<p class="acFine">What is your favorite color? <b>You get one try.</b> A wrong answer locks the admin tools for an hour.</p><form data-acform="col12" class="acIn mf16f" novalidate><input id="acCol12" data-acf="col12" type="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="40" aria-label="Your favorite color" value="${html10(AUTH10.ui.col12 || '')}"><button class="btn primary" type="submit"${C.busy ? ' disabled' : ''}>${C.busy ? 'Checking…' : 'Answer'}</button></form>`;
  return `<div class="mf16" id="col12"><h3>🎨 Security question (admin)</h3>${body}${C.err ? `<p class="acMsg bad" role="alert">${html10(C.err)}</p>` : ''}</div>` + h } }
{ const f0 = mfaReset1161; mfaReset1161 = function () { COL1112.st = COL1112.err = ''; COL1112.until = 0; try { AUTH10.ui.col12 = '' } catch (e) {} return f0.apply(this, arguments) } }
{ const f0 = acctClose10; acctClose10 = function () { try { AUTH10.ui.col12 = ''; COL1112.err = '' } catch (e) {} return f0.apply(this, arguments) } }
{ const el = $ty10('acct10'); if (el) el.addEventListener('submit', e => { if (e.target && e.target.dataset && e.target.dataset.acform === 'col12') { e.preventDefault(); colGo1112() } }) }
setInterval(() => { try { if (COL1112.st === 'locked' && Date.now() > COL1112.until + 1500 && !MFA1161.b) { COL1112.until = Date.now() + 20000; mfaCheck1161(true) } } catch (e) {} }, 5000);
