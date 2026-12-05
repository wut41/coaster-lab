// 10.15.1 security fixes: sign-in link waits for "Yes" (M1), link error text (L3), bug reporter + privacy (L9), CSP (L1)
// and the self-hosted three.js website copy (L2). Uses the fake cloud from h.mjs; nothing touches the real project.
import { serve, context, page, sleep, fakeCloud, browser } from './h.mjs';
import fs from 'fs'; import http from 'http';
const [file, siteFile, threeFile] = process.argv.slice(2);
const R = { pass: [], fail: [] }; const ok = (c, n, x) => { (c ? R.pass : R.fail).push(n + (x !== undefined ? ' :: ' + JSON.stringify(x).slice(0, 300) : '')) };
const cloud = fakeCloud(); const V = cloud.addUser('victim@example.com', 'pw-victim-1', 'Vicky'); const X = cloud.addUser('attacker@example.com', 'pw-attack-1', 'Mallory');
const bodies = []; const h0 = cloud.handle; cloud.handle = (u, m, hd, b) => { if (u.includes('/rpc/submit_bug_report')) { bodies.push(JSON.parse(b)); return [200, { ok: true }] } if (u.includes('/rpc/cl_ext')) { bodies.push({ cl_ext: hd.authorization || '' }); return [200, null] } if (/atX[13]/.test(hd.authorization || '') && !u.includes('/auth/v1/user')) bodies.push({ linkuse: u + ' ' + m }); return h0(u, m, hd, b) };
const srv = await serve(() => file); const ctx = await context({ w: 1280, h: 800, cloud });
await ctx.addInitScript(() => { window.__cspv = []; document.addEventListener('securitypolicyviolation', e => window.__cspv.push(e.violatedDirective + ' ' + e.blockedURI)) });
const A = await page(ctx, srv), B = await page(ctx, srv); const a = A.pg, b = B.pg;
const st = pg => pg.evaluate(() => { const s = __coasterDebug.v80.v10.acct.state(); let raw = null; try { raw = JSON.parse(localStorage.getItem('coasterlab-device.v10.auth')) } catch (e) {} const pd = __coasterDebug.v1151.pending(); return { uid: pd ? (raw && raw.uid) : s.uid, err: s.err, msg: s.msg, stored: raw && raw.uid, pending: pd, text: (document.getElementById('acct10') || {}).innerText || '' } });
await a.evaluate(() => __coasterDebug.v80.v10.acct.signIn('victim@example.com', 'pw-victim-1')); await sleep(2500);
let s = await st(a); ok(s.uid === V && s.stored === V, 'victim signed in', s);
await sleep(800); ok((await st(b)).uid === V, 'second tab follows the victim sign-in');
// the attacker's own sign-in link
const link = (at, rt) => a.evaluate(h => { history.replaceState(null, '', location.pathname + h); return __coasterDebug.v80.v10.acct.hash() }, `#access_token=${at}&refresh_token=${rt}&expires_in=3600&token_type=bearer&type=magiclink`);
cloud.tok.atX1 = cloud.users['attacker@example.com']; cloud.tok.rtX1 = cloud.users['attacker@example.com'];
await link('atX1', 'rtX1'); await sleep(1500);
s = await st(a); ok(s.uid === V && s.stored === V, 'M1: link does not replace the sign-in before Yes', s);
ok(s.pending && s.pending.uid === X, 'M1: link session waits in memory', s.pending);
ok(/Is this your account\?/.test(s.text) && s.text.includes('attacker@example.com') && s.text.includes('still signed in as victim@example.com'), 'M1: dialog names both accounts', s.text.slice(0, 300));
await sleep(1000); const sb = await st(b); ok(sb.uid === V && !sb.pending, 'M1: other tab sees nothing while the link waits', sb);
ok(!bodies.some(x => (x.cl_ext && x.cl_ext.includes('atX1')) || x.linkuse), 'M1: no account feature called with the link session', bodies.filter(x => x.linkuse));
await a.evaluate(() => document.querySelector('#acct10 [data-ac="linkno"]').click()); await sleep(800);
s = await st(a); ok(s.uid === V && s.stored === V && !s.pending && /still signed in as victim/.test(s.msg), '"Not me" keeps the victim signed in', s);
// a fresh link, then "Yes"
cloud.tok.atX2 = cloud.users['attacker@example.com']; cloud.tok.rtX2 = cloud.users['attacker@example.com'];
await link('atX2', 'rtX2'); await sleep(1500);
await a.evaluate(() => document.querySelector('#acct10 [data-ac="linkyes"]').click()); await sleep(800);
for (let i = 0; i < 20; i++) { const d = await a.evaluate(() => { const d = document.querySelector('#dlg7'); return d && !d.hidden ? document.querySelector('#dlg7T').textContent : null }); if (d) { await a.evaluate(() => document.querySelector('#dlg7N').click()); break } await sleep(200) }
await sleep(2500); s = await st(a); ok(s.uid === X && s.stored === X && !s.pending, '"Yes" signs in to the link account', s);
await sleep(1000); ok((await st(b)).uid === X, 'other tab follows only after Yes');
// signed out + link + "Not me": stays signed out, nothing stored
await a.evaluate(() => __coasterDebug.v80.v10.acct.signOut()); await sleep(2500);
cloud.tok.atX3 = cloud.users['attacker@example.com']; cloud.tok.rtX3 = cloud.users['attacker@example.com'];
await link('atX3', 'rtX3'); await sleep(1500); s = await st(a); ok(!s.uid && !s.stored && s.pending && /Is this your account/.test(s.text), 'signed out: link waits, nothing stored', s);
await a.evaluate(() => document.querySelector('#acct10 [data-ac="linkno"]').click()); await sleep(600); s = await st(a); ok(!s.uid && !s.stored && !s.pending, 'signed out: "Not me" leaves it signed out', s);
// a password-reset link for the same account that is signed in goes straight to the new-password form
await a.evaluate(() => __coasterDebug.v80.v10.acct.signIn('victim@example.com', 'pw-victim-1')); await sleep(2500);
for (let i = 0; i < 20; i++) { const d = await a.evaluate(() => { const d = document.querySelector('#dlg7'); return d && !d.hidden }); if (d) { await a.evaluate(() => document.querySelector('#dlg7N').click()); break } await sleep(200) }
cloud.tok.atV4 = cloud.users['victim@example.com']; cloud.tok.rtV4 = cloud.users['victim@example.com'];
await a.evaluate(h => { history.replaceState(null, '', location.pathname + h); return __coasterDebug.v80.v10.acct.hash() }, '#access_token=atV4&refresh_token=rtV4&expires_in=3600&type=recovery'); await sleep(1500);
s = await st(a); ok(s.uid === V && !s.pending && /Choose a new password/.test(s.text), 'own reset link opens the password form', s.text.slice(0, 120));
// L3: text in the link is never shown
await a.evaluate(() => __coasterDebug.v80.v10.acct.close());
await a.evaluate(h => { history.replaceState(null, '', location.pathname + h); return __coasterDebug.v80.v10.acct.hash() }, '#error=access_denied&error_code=otp_expired&error_description=Your+account+is+locked.+Email+your+password+to+evil%40example.com'); await sleep(600);
s = await st(a); ok(!/locked|evil|Email your password/i.test(s.text) && /run out or was already used/.test(s.err), 'L3: expired link shows our own words', s.err);
await a.evaluate(h => { history.replaceState(null, '', location.pathname + h); return __coasterDebug.v80.v10.acct.hash() }, '#error_description=Call+support+at+555-0100'); await sleep(600);
s = await st(a); ok(!/555|Call support/.test(s.text) && /did not work/.test(s.err), 'L3: unknown error text is not shown', s.err);
await a.evaluate(() => __coasterDebug.v80.v10.acct.close());
// L9: bug reporter
await a.evaluate(() => { localStorage.removeItem('coasterlab.v10105.bugLast'); __coasterDebug.v1105.open() }); await sleep(400);
const ui = await a.evaluate(() => ({ checked: document.getElementById('bug105D').checked, info: document.getElementById('bug105I').textContent, note: document.querySelector('#bug105 .bgP').textContent }));
ok(ui.checked === false && /Only your message, what you were doing and the game version/.test(ui.info), 'L9: device info off by default, wording right', ui);
await a.evaluate(() => { document.getElementById('bug105M').value = 'The train stopped in the loop.'; document.getElementById('bug105Go').click() }); await sleep(1500);
let last = bodies.filter(x => x.p_message).pop(); ok(last && last.p_device_id === null && Object.keys(last.p_device || {}).length === 0, 'L9: unticked sends no device id or device info', last);
await a.evaluate(() => { localStorage.removeItem('coasterlab.v10105.bugLast'); const d = document.getElementById('bug105D'); d.checked = true; d.dispatchEvent(new Event('change')); document.getElementById('bug105M').value = 'Second report with device info.'; document.getElementById('bug105Go').click() }); await sleep(1500);
last = bodies.filter(x => x.p_message).pop(); ok(last && /^[0-9a-f]{32}$/.test(last.p_device_id || '') && last.p_device.device, 'L9: ticked sends device info and id', { id: last && last.p_device_id, dev: last && last.p_device && last.p_device.device });
ok(/random number for this device/.test(await a.evaluate(() => document.getElementById('bug105I').textContent)), 'L9: ticked wording mentions the device number');
await a.evaluate(() => document.getElementById('bug105X').click());
// L9: privacy note and switch in Settings
await a.evaluate(() => openOv7 ? 0 : 0).catch(() => {});
const pv = async () => a.evaluate(() => { const w = document.getElementById('priv1151'); return { has: !!w, text: w ? w.innerText : '', off: localStorage.getItem('coasterlab.v10106.playOff') } });
await a.evaluate(() => { document.getElementById('setBtn').click() }); await sleep(600);
let p = await pv(); if (!p.has) { await a.evaluate(() => { const o = document.getElementById('ov7'); o && 0 }); }
ok(p.has && /Never your name, email or account/.test(p.text), 'L9: privacy note in Settings', p);
await a.evaluate(() => document.querySelector('[data-priv1151="off"]').click()); await sleep(300); p = await pv(); ok(p.off === '1' && /not counted/.test(p.text), 'L9: stop counting works', p);
await a.evaluate(() => document.querySelector('[data-priv1151="on"]').click()); await sleep(300); p = await pv(); ok(p.off === null && /Stop counting/.test(p.text), 'L9: count again works', p);
const csp = await a.evaluate(() => window.__cspv); ok(csp.length === 0, 'L1: no CSP violations (CDN copy)', csp);
ok(A.errs.length === 0 && B.errs.length === 0, 'no page errors', A.errs.concat(B.errs).slice(0, 5));
await ctx.close(); srv.close();
// L2: the website copy loads three.js from its own site, never a CDN
const three = fs.readFileSync(threeFile); const reqs = [];
const srv2 = http.createServer((q, r) => { const u = q.url.split('?')[0]; reqs.push(u); if (u === '/') { r.writeHead(200, { 'content-type': 'text/html' }); fs.createReadStream(siteFile).pipe(r) } else if (u === '/three-0.160.0.module.js') { r.writeHead(200, { 'content-type': 'text/javascript' }); r.end(three) } else { r.writeHead(404); r.end() } });
await new Promise(z => srv2.listen(0, '127.0.0.1', z));
const br = await browser(); const c2 = await br.newContext({ viewport: { width: 1024, height: 700 } }); const ext = [];
await c2.addInitScript(() => { window.__coasterTestHarness = true; window.__cspv = []; document.addEventListener('securitypolicyviolation', e => window.__cspv.push(e.violatedDirective + ' ' + e.blockedURI)); try { localStorage.setItem('coasterlab.tut.v2', '1'); localStorage.setItem('coasterlab.v7.quality', JSON.stringify('low')) } catch (e) {} });
await c2.route('**/*', rt => { const u = rt.request().url(); if (u.startsWith('http://127.0.0.1')) return rt.continue(); ext.push(u); return rt.abort() });
const p2 = await c2.newPage(); const e2 = []; p2.on('pageerror', e => e2.push(e.message));
await p2.goto(`http://127.0.0.1:${srv2.address().port}/`); await p2.waitForFunction(() => window.__v7ready === true, null, { timeout: 180000 }); await sleep(3000);
ok(reqs.includes('/three-0.160.0.module.js'), 'L2: three.js loaded from the same site', reqs);
ok(!ext.some(u => u.includes('jsdelivr')), 'L2: no CDN requests', ext.filter(u => u.includes('jsdelivr')));
const v2 = await p2.evaluate(() => ({ csp: window.__cspv, ver: __coasterDebug.version, three: typeof window.__v7ready }));
ok(v2.csp.length === 0 && v2.ver === '10.15.1', 'L2: website copy starts, no CSP violations', v2);
ok(e2.length === 0, 'website copy: no page errors', e2.slice(0, 5));
await c2.close(); srv2.close();
console.log(JSON.stringify(R, null, 1)); console.log('PASS', R.pass.length, 'FAIL', R.fail.length); process.exit(0);
