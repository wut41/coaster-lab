// 11.1.2: the admin security question, in a real browser with a pretend server (the real answer is not in this repository).
// COASTER_DIR=<build> node tests/t29_admin_color.js
const { open } = require('./harness'), mk = require('./tools/cloud_mock'), fs = require('fs'), path = require('path');
const F = path.join(process.env.COASTER_DIR, 'index.html'), PW = 'correct-horse-9', RIGHT = 'pretend answer', SH = process.env.SHOTS; let fails = 0;
const ok = (c, n) => { if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + n) };
async function run(kind, w, h) {
  const { cloud } = mk(), sent = []; let st = kind === 'admin' ? 'color' : null, down = false;
  const c2 = (p, b, x) => { if (p !== 'cl_ext') return cloud(p, b, x); if (b.p_op === 'c') { sent.push(b.p_arg.w); if (down) return { status: 500, json: { message: 'x' } }; if (st === 'color') st = b.p_arg.w === RIGHT ? true : { locked: 3600 }; return { json: st } } return { json: b.p_op === 'a' ? st : null } };
  const A = await open(F, { w, h, mobile: w < 1000, cloud: c2 }), X = (f, a) => A.page.evaluate(f, a);
  await X(p => window.__coasterDebug.v80.v10.acct.signUp('sam@example.test', p, 'Sam'), PW); await X(() => window.__coasterDebug.v80.v10.acct.open('in')); await A.page.waitForTimeout(3500);
  return { A, X, sent, set: v => { st = v }, down: v => { down = v }, text: () => X(() => (document.querySelector('#col12') || {}).textContent || ''), shot: async n => { if (SH) { await X(() => { const e = document.querySelector('#col12'); if (e) e.scrollIntoView({ block: 'center' }) }); await A.page.screenshot({ path: path.join(SH, n) }) } } };
}
const right = async () => {
  const r = await run('admin', 390, 844); ok(/favorite color/.test(await r.text()) && /one try/.test(await r.text()), 'the admin account is asked, and told there is one try');
  const a = await r.X(() => { const i = document.querySelector('#acCol12'), b = i.getBoundingClientRect(); return { cap: i.autocapitalize, sp: i.spellcheck, ac: i.autocomplete, fits: b.left >= 0 && b.right <= innerWidth, fs: parseFloat(getComputedStyle(i).fontSize) } });
  ok(a.cap === 'none' && !a.sp && a.ac === 'off' && a.fits, 'the phone may not change the capitals or correct the word; the box fits ' + JSON.stringify(a)); await r.shot('ask.png');
  await r.A.page.press('#acCol12', 'Enter'); await r.A.page.waitForTimeout(300); ok(r.sent.length === 0 && /does not use up/.test(await r.text()), 'an empty box is not sent');
  await r.A.page.fill('#acCol12', RIGHT + ' '); await r.A.page.press('#acCol12', 'Enter'); await r.A.page.waitForFunction(() => /admin tools are open/.test(document.querySelector('#acB').textContent) && !document.querySelector('#col12'), null, { timeout: 15000 }).catch(() => 0); await r.A.page.waitForTimeout(2500);
  ok(r.sent.length === 1 && r.sent[0] === RIGHT && await r.text() === '' && await r.X(() => /admin tools are open/.test(document.querySelector('#acB').textContent)), 'the right answer (a space after it does no harm) closes the question'); ok(!r.A.errors.some(e => /PAGEERROR/.test(e)), 'no errors'); await r.A.browser.close() };
const late = async () => { // an older check whose reply ("not answered yet") only arrives after the right answer
  const r = await run('admin', 390, 844); await r.X(() => { const f0 = window.fetch; let n = 0; window.fetch = async (u, o) => { const res = await f0(u, o); if (/cl_ext/.test(String(u && u.url || u)) && /"p_op":"a"/.test(o && o.body || '') && n++ === 0) await new Promise(f => setTimeout(f, 4000)); return res }; const a = window.__coasterDebug.v80.v10.acct; a.close(); a.open('in') });
  await r.A.page.waitForTimeout(700); await r.A.page.fill('#acCol12', RIGHT); await r.A.page.press('#acCol12', 'Enter'); await r.A.page.waitForTimeout(8000); ok(r.sent.length === 1 && await r.text() === '', 'a late reply from before the answer does not bring the question back'); await r.A.browser.close() };
const wrong = async () => {
  const r = await run('admin', 320, 568); await r.A.page.fill('#acCol12', 'nope'); await r.A.page.press('#acCol12', 'Enter'); await r.A.page.waitForTimeout(1200); let t = await r.text();
  ok(/locked/.test(t) && /60 minutes/.test(t) && !await r.X(() => document.querySelector('#acCol12')), 'one wrong answer: locked for 60 minutes, the box is gone'); await r.shot('locked.png');
  ok(!await r.X(() => JSON.stringify({ ...localStorage }).includes('nope')), 'the typed answer is not saved on the device');
  r.set({ locked: 2 }); await r.X(() => { window.__coasterDebug.v80.v10.acct.close(); window.__coasterDebug.v80.v10.acct.open('in') }); await r.A.page.waitForTimeout(800); r.set('color'); await r.A.page.waitForTimeout(10500); ok(/favorite color/.test(await r.text()), 'when the time is up the question comes back by itself');
  r.down(true); await r.A.page.fill('#acCol12', 'nope'); await r.A.page.press('#acCol12', 'Enter'); await r.A.page.waitForTimeout(700); ok(/did not answer/.test(await r.text()), 'a server hiccup is not shown as a wrong answer'); await r.A.browser.close() };
const player = async () => { const r = await run('player', 390, 844); ok(await r.text() === '' && !await r.X(() => document.querySelector('#mf16')), 'an ordinary player never sees the question'); await r.A.browser.close();
  ok(!/one try[^`]{0,400}\b(capital|uppercase)/i.test(fs.readFileSync(F, 'utf8')), 'the page gives no hint about the answer') };
Promise.all([right(), late(), wrong(), player()]).then(() => { console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0) }).catch(e => { console.log('FAIL crashed ' + e.stack); process.exit(1) });
