# 10.15.1 security fixes, run by build.py with exec() (rep() and s come from there). Each patch is checked: rep()
# stops the build if the text it replaces is not found exactly once. Review items: M1, L1, L2, L3, L9 (+ password field).
SELF1151 = len(sys.argv) > 3 and sys.argv[3] == '--selfhost'
TJS = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js'
CF = 'https://d2ol7oe51mr4n9.cloudfront.net/user_3Lz6MFbYPt74PTm03KGYRkETRCQ/'

# ---- L1 + L2: the page may only load the exact three.js file and the two trailer files. The website copy loads three.js
# from its own site (same check as before: the import map keeps the file's SHA-384), so no browser fetches code from a CDN.
rep("script-src 'unsafe-inline' https://cdn.jsdelivr.net;",
    "script-src 'unsafe-inline' 'self';" if SELF1151 else "script-src 'unsafe-inline' " + TJS + ";")
rep("img-src 'self' data: blob: https://d2ol7oe51mr4n9.cloudfront.net;", "img-src 'self' data: blob: " + CF + "048f4cf4-f62f-484b-8e11-6babf4d4a9f7.jpg;")
rep("media-src 'self' data: blob: https://d2ol7oe51mr4n9.cloudfront.net;", "media-src 'self' data: blob: " + CF + "5d8d516e-0159-47c5-80be-996ea42f1e0b.mp4;")
rep("wss://celqksoohozvqbdktapm.supabase.co https://cdn.jsdelivr.net data: blob:;", "wss://celqksoohozvqbdktapm.supabase.co data: blob:;")
if SELF1151:
    rep('"three":"' + TJS + '"', '"three":"./three-0.160.0.module.js"')
    rep('"integrity":{"' + TJS + '"', '"integrity":{"./three-0.160.0.module.js"')

# ---- L3: an error in a sign-in link is shown in the game's own words, never the link's own text.
rep("if (!/(^|[#&])(access_token|error_description)=/.test(h)) return false;",
    "if (!/(^|[#&])(access_token|error_description|error_code)=/.test(h)) return false;")
rep("if (q.get('error_description')) { AUTH10.err = 'That link did not work: ' + q.get('error_description') + '.'; acctOpen10(); return true }",
    "if (q.get('error_description') || q.get('error_code')) { AUTH10.err = linkErr1151(q.get('error_code')); acctOpen10(); return true }")

# ---- M1: a sign-in link no longer replaces the current sign-in before the player says it is their account. The link's
# session waits in this tab's memory only (AUTH10.pending): nothing is written to storage (so other tabs see nothing),
# nothing is synced and no account feature is called with it. "Yes" signs in; "Not me" forgets it and keeps the
# sign-in this device had before (or none).
rep("authApi10('user', null, { method: 'GET', token: at }).then(u => { const was = AUTH10.s && AUTH10.s.uid; if (!u || typeof u !== 'object' || !authSet10({ access_token: at, refresh_token: rt, expires_in: cInt10(q.get('expires_in'), 60, 86400 * 30, 3600), user: u })) throw { status: 401 }; if (was && was !== AUTH10.s.uid) { AUTH10.saves = {}; AUTH10.ask = null } AUTH10.recover = rec; AUTH10.link = { email: AUTH10.s.email || '', uid: AUTH10.s.uid }; AUTH10.msg = rec ? 'Choose a new password for your account.' : ''; acctChip10(); acctOpen10() })",
    "authApi10('user', null, { method: 'GET', token: at }).then(u => { if (!u || typeof u !== 'object' || typeof u.id !== 'string' || !u.id) throw { status: 401 }; const j = { access_token: at, refresh_token: rt, expires_at: Math.floor(Date.now() / 1000) + cInt10(q.get('expires_in'), 60, 86400 * 30, 3600), user: u }; AUTH10.err = ''; if (AUTH10.s && AUTH10.s.uid === u.id) { authSet10(j); AUTH10.recover = rec; AUTH10.msg = rec ? 'Choose a new password for your account.' : 'You are signed in.'; acctChip10(); acctOpen10(); return } AUTH10.pending = { j, rec, uid: u.id, email: typeof u.email === 'string' ? u.email.slice(0, 254) : '', name: nameOk10(u.user_metadata && u.user_metadata.username) || '' }; AUTH10.msg = ''; acctOpen10() })")
rep("function acctHash10() {",
    "// 10.15.1: the game's own words for errors in a sign-in link (the link's own text is never shown)\n"
    "function linkErr1151(c) { c = String(c || '').toLowerCase(); return c === 'otp_expired' ? 'That link has run out or was already used. Ask for a new one.' : c === 'over_email_send_rate_limit' || c === 'over_request_rate_limit' ? 'Too many tries. Wait a minute and try again.' : c === 'email_not_confirmed' ? 'Your email is not confirmed yet. Use the newest link we emailed you.' : c === 'user_banned' ? 'This account cannot sign in right now.' : c === 'signup_disabled' || c === 'otp_disabled' ? 'This kind of link is switched off right now. Sign in with your email and password.' : 'That sign-in link did not work. It may have run out. Ask for a new one.' }\n"
    "function acctHash10() {")
rep("  if (!s) {\n    const up = A.mode === 'up';",
    "  if (A.pending) { const p = A.pending; return `<div class=\"acWho\"><i>👤</i><div><b>${html10(p.name || 'Player')}</b><small>${html10(p.email)}</small></div></div><h3>Is this your account?</h3><p class=\"acSub\">You opened a ${p.rec ? 'password reset' : 'sign-in'} link for <b>${html10(p.email || p.name || 'an account')}</b>. Nothing has changed yet${s ? ': you are still signed in as <b>' + html10(s.email || s.name || 'before') + '</b>' : ''}. If you asked for this link, choose “Yes”. If someone else sent it to you, choose “Not me”: this device stays exactly as it is and nothing is sent to that account.</p>${note}<div class=\"acRow\"><button type=\"button\" class=\"btn\" data-ac=\"linkno\"${dis}>Not me</button><button type=\"button\" class=\"btn primary\" data-ac=\"linkyes\"${dis}>Yes, it’s mine</button></div>` }\n"
    "  if (!s) {\n    const up = A.mode === 'up';")
rep("    case 'linkyes': A.link = null; A.err = ''; profEnter10().then(ok => { if (!ok) return; A.msg = 'You are signed in.'; acctDraw10(); syncAll10() }); break;// 10.9.1",
    "    case 'linkyes': { const p = A.pending; A.pending = null; A.err = ''; if (p) { const was = A.s && A.s.uid; if (!authSet10(p.j)) { A.err = 'That link did not work. Ask for a new one.'; acctDraw10(); break } if (was && was !== A.s.uid) { A.saves = {}; A.ask = null } A.recover = p.rec; acctChip10() } A.link = null; profEnter10().then(ok => { if (!ok) return; A.msg = A.recover ? 'Choose a new password for your account.' : 'You are signed in.'; acctDraw10(); syncAll10() }); break }// 10.15.1 (10.9.1)")
rep("    case 'linkno': signOut10(); break;",
    "    case 'linkno': if (A.pending) { A.pending = null; A.err = ''; A.msg = A.s ? 'Okay. Nothing changed: you are still signed in as ' + (A.s.email || A.s.name || 'before') + '.' : 'Okay. Nothing changed, and nothing was sent.'; acctDraw10() } else signOut10(); break;")

# ---- new passwords need 8 characters in the field too (the account server rule); old 6-letter passwords still sign in
rep("autocomplete=\"${ac}\" minlength=\"6\"", "autocomplete=\"${ac}\" minlength=\"${ac === 'new-password' ? 8 : 6}\"")

# ---- L9: the bug reporter says exactly what is sent. Device info is off until the player ticks it, and the random
# device number only goes with device info.
rep('<input type="checkbox" id="bug105D" checked><span>Include device info', '<input type="checkbox" id="bug105D"><span>Include device info (helps us fix it)')
rep("<p class=\"bgP\">Please don't write your email, password or other personal details here.</p>",
    "<p class=\"bgP\">Please don't write your email, password or other personal details here. Reports never include your name, email or account.</p>")
rep("$('#bug105I').textContent=d.checked?bugDevLine1105(bugDev1105()):'Only your message and the game version are sent.';",
    "$('#bug105I').textContent=d.checked?bugDevLine1105(bugDev1105())+' · plus graphics chip, language and a random number for this device':'Only your message, what you were doing and the game version are sent.';")
rep("d:$('#bug105D').checked?bugDev1105():{},id:bugDevId1105(),t:Date.now()}", "d:$('#bug105D').checked?bugDev1105():{},id:$('#bug105D').checked?bugDevId1105():null,t:Date.now()}")
