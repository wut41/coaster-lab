// Coaster Sandbox 10.15.1: the security hotfix on top of 10.15.0. It only watches the game; it never changes it.
// Where a line says "(10.15.0, for comparison)" the same steps run against builds/coaster_sandbox_v10_15_0.html, to show
// the problem was real there: those lines PASS when 10.15.0 still behaves the old way.
//   A. the build is 10.15.1, starts cleanly, and its security fence (Content Security Policy) is unchanged
//   B. a sign-in link (one tab): until the player answers "Is this your account?", the sign-in this device already had
//      stays stored, nothing goes out as the link's account, and "Not me" keeps the player signed in as themselves
//   C. a sign-in link (two tabs): another tab does not switch to the link's account before the answer;
//      "Yes" then signs this device in to it, as before, and the other tab follows
//   D. a password-reset link: the new password is saved, and the player is still asked before this device is signed in
//   E. error links: the words in the sign-in window come from the game, never from the link
//   F. the bug reporter says exactly what a report sends
//   G. hostile content still lands as plain text: a park link, a hostile cloud, "__proto__" keys, a zip bomb, and
//      code from the server that is not the pinned admin script
//   node t27_v10_15_1.js        every section        T27=BC node t27_v10_15_1.js   some sections only
//   CL_F=<other build> node t27_v10_15_1.js
const { open, tab } = require('./harness'), makeCloud = require('./tools/cloud_mock');
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const ROOT = path.join(__dirname, '..') + '/', F = process.env.CL_F || ROOT + 'builds/coaster_sandbox_v10_15_1.html', OLD = ROOT + 'builds/coaster_sandbox_v10_15_0.html', SH = __dirname + '/shots/';
const WANT = process.env.CL_VERSION || '10.15.1', ONLY = process.env.T27 || 'ABCDEFG';
fs.mkdirSync(SH, { recursive: true });
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m) };
const until = async (pg, f, a, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await pg.evaluate(f, a)) return true; await pg.waitForTimeout(150) } return false };
const idle = pg => until(pg, () => { const s = window.__coasterDebug.v80.v10.acct.state(); return !s.busy && !s.syncing });
const quiet = e => e.filter(x => !/WebSocket|ERR_FAILED|net::|Failed to load resource|Content Security Policy|Refused to/.test(x));
const PW = 'correct-horse-9', AUTHK = 'coasterlab-device.v10.auth';
const stored = pg => pg.evaluate(k => { try { const a = JSON.parse(localStorage.getItem(k) || 'null'); return a && a.uid || null } catch (e) { return null } }, AUTHK);
const st = pg => pg.evaluate(() => { const s = window.__coasterDebug.v80.v10.acct.state(); return { in: s.in, uid: s.uid, email: s.email, open: s.open, msg: s.msg || '', err: s.err || '', recover: s.recover, text: (document.querySelector('#acB') || { textContent: '' }).textContent } });
const linkHash = (s, type = 'magiclink') => '#access_token=' + s.access_token + '&expires_in=3600&refresh_token=' + s.refresh_token + '&token_type=bearer&type=' + type;
const asking = pg => until(pg, () => { const s = window.__coasterDebug.v80.v10.acct.state(), b = document.querySelector('#acB'); return s.open && b && /Is this your account|Choose a new password/.test(b.textContent) }, null, 10000);
// a cloud stand-in with the player "Vic" signed in on this device, and "Mallory", whose sign-in link Vic is sent
async function signedIn(file) {
  const { cloud, db } = makeCloud(), A = await open(file, { w: 390, h: 844, cloud });
  await A.page.evaluate(([p]) => window.__coasterDebug.v80.v10.acct.signUp('vic@example.test', p, 'Vic'), [PW]); await idle(A.page);
  cloud('auth/signup', { email: 'mallory@example.test', password: PW, data: { username: 'Mallory' } }, { query: {} });
  const mal = () => cloud('auth/token', { email: 'mallory@example.test', password: PW }, { query: { grant_type: 'password' } }).json;
  const uid = e => (db.users.find(u => u.email === e) || {}).id;
  return { cloud, db, A, mal, vic: uid('vic@example.test'), mallory: uid('mallory@example.test') };
}

// ---- hostile content, from the 10.15.0 review (section G)
const X = id => `"'><img data-xss="${id}" src=x onerror="window.__pw=${id}"><a data-xss="${id}a" href="javascript:window.__pw=${id}">x</a>`;
const b64u = s => Buffer.from(s, 'utf8').toString('base64url');
// written by hand so that "__proto__" stays an own key of the JSON
const evilPark = () => `{"__proto__":{"polluted":"park"},"constructor":{"prototype":{"polluted2":"park"}},
"mode":"career","id":"abc123def","name":${JSON.stringify(X(1))},"money":5000,"day":3,"min":600,"fee":12,"land":${JSON.stringify(X(16))},
"paths":{"__proto__":{"polluted3":1},"5":${JSON.stringify(X(15))},"6":1},
"custom":{"evil":{"name":${JSON.stringify(X(7))},"els":[{"t":"station","p":{}},{"t":"lift","p":{"h":30}},{"t":"drop","p":{"h":28}},{"t":"hill","p":{}}],"style":{"rail":${JSON.stringify(X(8))},"train":${JSON.stringify(X(9))}}},"__proto__":{"name":"x","els":[{"t":"station"}]}},
"objs":[{"id":1,"k":"burger","x":20,"z":20,"r":0,"name":${JSON.stringify(X(2))},"price":2,"col":{"rail":${JSON.stringify(X(3))},"train":${JSON.stringify(X(31))}}},
 {"id":2,"k":"carousel","x":30,"z":20,"r":1,"name":${JSON.stringify(X(4))}},{"id":3,"k":"u:evil","x":40,"z":30,"r":0,"name":${JSON.stringify(X(5))}},
 {"id":4,"k":${JSON.stringify('c:' + X(6))},"x":50,"z":30},{"id":5,"k":"__proto__","x":10,"z":10},{"id":6,"k":"toString","x":12,"z":12},{"id":7,"k":"constructor","x":14,"z":14}],
"hist":[{"day":${JSON.stringify(X(10))},"wx":${JSON.stringify(X(11))},"inc":"1e9"},{"day":2,"wx":"__proto__"}],"wx":{"k":${JSON.stringify(X(12))}},
"perks":{"__proto__":{"polluted4":1},"x":1},"goals":{"constructor":1},"seen":{"cloud":${JSON.stringify(X(13))},"__proto__":true},
"look":{"gate":${JSON.stringify(X(14))},"path":"9"},"staff":{"jan":"999"},"led":{"inc":{"__proto__":{"p5":1}}},"tot":{"guests":"1e99"},"scn":${JSON.stringify(X(17))}}`;
const evilRow = i => ({ code: 'K7Q2XM', name: X(20 + i), author: X(30 + i), stats: { rating: X(40), mode: X(41), coasters: '<b>' }, visits: X(42), stars: '9', votes: { a: 1 }, member: 'yes', updated: X(43) });
const hostileCloud = (log, ext) => (fn, body, info) => {
  log.push(fn);
  switch (fn) {
    case 'cl_list_parks': return { json: [evilRow(0), evilRow(1), { code: X(50), name: 'bad code' }] };
    case 'cl_my_parks': return { json: [{ code: 'K7Q2XM', name: X(51), visits: 3, member: true }] };
    case 'cl_get_park': return { json: Object.assign(evilRow(2), { data: JSON.parse(evilPark()) }) };
    case 'cl_me': return { json: { username: X(60), saves: [{ slot: 'career', rev: 2, meta: { name: X(61), day: X(62), money: X(63) }, device: X(64), updated: X(65) }] } };
    case 'cl_save_get': return { json: { rev: 2, data: JSON.parse(evilPark()), meta: { name: X(66) }, device: X(67), updated: X(68) } };
    case 'cl_ext': return { json: ext === undefined ? 'window.__extRan=1' : ext };
    case 'cl_rate_park': return { json: { stars: X(70), votes: X(71) } };
    case 'cl_username_free': return { json: true };
    case 'submit_bug_report': case 'play_start': case 'play_ping': return { json: null };
    default: return { status: 404, json: { code: 'PGRST202', message: 'not found' } };
  }
};
const cspWatch = () => { window.__csp = []; document.addEventListener('securitypolicyviolation', e => window.__csp.push(e.violatedDirective + ' ' + (e.blockedURI || ''))) };
const probe = pg => pg.evaluate(() => {
  const o = {};
  return { marks: [...document.querySelectorAll('[data-xss]')].map(e => e.getAttribute('data-xss')), js: document.querySelectorAll('a[href^="javascript:" i]').length, ran: window.__pw || 0, ext: window.__extRan || 0,
    polluted: ['polluted', 'polluted2', 'polluted3', 'polluted4', 'p5'].filter(k => o[k] !== undefined || Object.prototype[k] !== undefined), csp: (window.__csp || []).filter(v => !/img-src|connect-src|font|style/.test(v)) };
});
const clean = p => p.marks.length === 0 && !p.js && !p.ran && p.polluted.length === 0 && p.csp.length === 0;
const officeTabs = pg => pg.evaluate(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms)), seen = [];
  try { window.__coasterDebug.v80.v10.ty.act('hq') } catch (e) {} await sleep(800);
  for (const t of [...document.querySelectorAll('#pkTabs [data-pktab]')].map(b => b.dataset.pktab)) { const b = document.querySelector(`#pkTabs [data-pktab="${t}"]`); if (b) { b.click(); seen.push(t); await sleep(450) } }
  const sh = document.querySelector('#pkTabs [data-pktab="share"]'); if (sh) { sh.click(); await sleep(1400); sh.click(); await sleep(700) }
  return seen;
});

(async () => {
  // ---------- A. version, a clean start, and the same security fence as 10.15.0
  if (ONLY.includes('A')) {
    const csp = f => (fs.readFileSync(f, 'utf8').match(/<meta[^>]+http-equiv=["']Content-Security-Policy["'][^>]*>/i) || [''])[0];
    ok(csp(F) && csp(F) === csp(OLD), 'the Content Security Policy is exactly the one 10.15.0 shipped with');
    for (const [w, h, mobile] of [[320, 568, true], [1280, 800, false]]) {
      const { browser, page, errors } = await open(F, { w, h, mobile });
      const v = await page.evaluate(() => window.__coasterDebug && window.__coasterDebug.version), e = quiet(errors);
      ok(v === WANT, `${w}×${h}: the build says it is ${WANT} (it says ${v})`);
      ok(e.length === 0, `${w}×${h}: starts with no errors` + (e.length ? ': ' + e.join(' | ').slice(0, 300) : ''));
      await browser.close();
    }
  }

  // ---------- B. a sign-in link, one tab
  if (ONLY.includes('B')) {
    const run = async file => {
      const S = await signedIn(file), sess = S.mal(), before = await stored(S.A.page); await S.A.page.close();
      const L = await tab(S.A.ctx, file, linkHash(sess)), X_ = f => L.page.evaluate(f), puts = S.db.saves.length;
      const asked = await asking(L.page); await L.page.waitForTimeout(600);
      const q = await st(L.page), during = await stored(L.page), tk = await X_(() => window.__coasterDebug.v80.v10.acct.token());// (the hook says only whether a token was given: true / false)
      await X_(() => window.__coasterDebug.v80.v10.acct.sync()); await L.page.waitForTimeout(800);
      const sentAs = S.db.saves.filter(s => s.uid === S.mallory).length;
      if (file === F) await L.page.screenshot({ path: SH + 'v10151_link_question_390x844.png' });
      await L.page.click('#acB [data-ac="linkno"]'); await idle(L.page); await L.page.waitForTimeout(500);
      const after = await st(L.page), kept = await stored(L.page), linkLive = !!S.db.sessions[sess.access_token], e = quiet(L.errors);
      await S.A.browser.close();
      return { S, before, asked, q, during, tk, sentAs, puts, after, kept, linkLive, e };
    };
    const o = await run(OLD), n = await run(F);
    ok(o.asked && o.before === o.S.vic && o.during === o.S.mallory && !o.after.in && o.kept === null, '(10.15.0, for comparison) opening someone else’s sign-in link replaces this device’s stored sign-in before the player answers, and “Not me” then leaves them signed out of their own account');
    ok(n.asked && n.q.in && n.q.uid === n.S.mallory && /Is this your account/.test(n.q.text) && /mallory@example\.test/.test(n.q.text), '10.15.1: the link still opens “Is this your account?” with the link’s email');
    ok(n.before === n.S.vic && n.during === n.S.vic, '10.15.1: while the question is open, the sign-in stored on this device is still the player’s own (' + n.during + ')');
    ok(n.tk === false && n.sentAs === 0, '10.15.1: before the answer nothing goes out as the link’s account (no session token is handed out, nothing is saved to it)' + (n.tk === false && n.sentAs === 0 ? '' : ' — token: ' + JSON.stringify(n.tk) + ', saves to it: ' + n.sentAs));
    ok(o.tk === true, '(10.15.0, for comparison) there, a session token for the link’s account is handed out before the answer');
    ok(n.after.in && n.after.uid === n.S.vic && n.kept === n.S.vic && /still signed in as Vic/.test(n.after.msg), '10.15.1: “Not me” keeps the player signed in as themselves: “' + n.after.msg + '”');
    ok(!n.linkLive, '10.15.1: “Not me” ends the link’s own session at the account server');
    ok(n.e.length === 0, '10.15.1: no errors' + (n.e.length ? ': ' + n.e.slice(0, 3).join(' | ') : ''));
  }

  // ---------- C. a sign-in link, two tabs; then "Yes"
  // (Pages of one site share a renderer process here, and two 3D tabs starting at once under software rendering can
  // stall the starting tab for longer than the game waits for the account server (15 s), in 10.15.0 too. So the link
  // tab starts alone, and the second tab is opened while the question is waiting: it reads the stored sign-in as it
  // starts, and hears every later change through the storage event, like any open tab.)
  if (ONLY.includes('C')) {
    const run = async file => {
      const S = await signedIn(file), sess = S.mal(); await S.A.page.close();
      const B = await tab(S.A.ctx, file, linkHash(sess)), asked = await asking(B.page);
      const T = await tab(S.A.ctx, file); await T.page.waitForTimeout(2500);// the second tab, opened and left running while the question waits
      const t = await st(T.page), r = { S, asked, tUid: t.uid, tAsked: /Is this your account/.test(t.text) };
      if (file === F) {
        await B.page.click('#acB [data-ac="linkyes"]'); await idle(B.page); await B.page.waitForTimeout(400);
        r.yes = await st(B.page); r.yesStored = await stored(B.page);
        r.tFollows = await until(T.page, u => window.__coasterDebug.v80.v10.acct.state().uid === u, S.mallory, 10000);
        r.e = quiet([...B.errors, ...T.errors]);
      }
      await S.A.browser.close(); return r;
    };
    const o = await run(OLD), n = await run(F);
    ok(o.asked && o.tUid === o.S.mallory && !o.tAsked, '(10.15.0, for comparison) the other tab is signed in to the link’s account while the question is still waiting, and is never asked');
    ok(n.asked && n.tUid === n.S.vic, '10.15.1: the other tab stays signed in as the player (' + n.tUid + ') while the question is waiting');
    ok(n.yes && n.yes.in && n.yes.uid === n.S.mallory && n.yesStored === n.S.mallory && /signed in/i.test(n.yes.msg), '10.15.1: “Yes, keep me signed in” signs this device in to the link’s account, as before');
    ok(n.tFollows, '10.15.1: after “Yes” the other tab follows the new sign-in');
    ok(n.e && n.e.length === 0, '10.15.1: no errors' + (n.e && n.e.length ? ': ' + n.e.slice(0, 3).join(' | ') : ''));
  }

  // ---------- D. a password-reset link
  if (ONLY.includes('D')) {
    const run = async file => {
      const S = await signedIn(file), sess = S.mal(); await S.A.page.close();
      const R = await tab(S.A.ctx, file, linkHash(sess, 'recovery')); const asked = await asking(R.page);
      const q = await st(R.page);
      await R.page.fill('#acPw2', 'my-new-password-7'); await R.page.click('#acB .acGo'); await idle(R.page); await R.page.waitForTimeout(300);
      const after = await st(R.page), keptPw = (S.db.users.find(u => u.id === S.mallory) || {}).password, during = await stored(R.page);
      if (file === F) { await R.page.click('#acB [data-ac="linkno"]'); await idle(R.page); await R.page.waitForTimeout(300) }
      const end = await st(R.page), e = quiet(R.errors); await S.A.browser.close();
      return { S, asked, q, after, keptPw, during, end, e };
    };
    const o = await run(OLD), n = await run(F);
    ok(o.asked && o.during === o.S.mallory, '(10.15.0, for comparison) a password-reset link for another account replaces this device’s stored sign-in at once');
    ok(n.asked && n.q.recover && /Choose a new password/.test(n.q.text), '10.15.1: a reset link still asks for a new password');
    ok(n.keptPw === 'my-new-password-7' && !n.after.recover && /changed/.test(n.after.msg), '10.15.1: the new password is saved: “' + n.after.msg + '”');
    ok(/Is this your account/.test(n.after.text) && n.during === n.S.vic, '10.15.1: then it still asks “Is this your account?”, and until then the stored sign-in is the player’s own');
    ok(n.end.in && n.end.uid === n.S.vic, '10.15.1: “Not me” there keeps the player signed in as themselves');
    ok(n.e.length === 0, '10.15.1: no errors' + (n.e.length ? ': ' + n.e.slice(0, 3).join(' | ') : ''));
  }

  // ---------- E. error links: the game's own words
  if (ONLY.includes('E')) {
    const lie = 'Your account is locked. Email your password to help@evil.test';
    const shown = async (file, code) => {
      const { browser, page, errors } = await open(file, { w: 390, h: 844, init: cspWatch, hash: '#error=access_denied' + (code ? '&error_code=' + code : '') + '&error_description=' + encodeURIComponent(X(90) + ' ' + lie) });
      await page.waitForTimeout(800); const s = await st(page), p = await probe(page), url = await page.evaluate(() => location.href); await browser.close(); return { s, p, url, e: quiet(errors) };
    };
    const o = await shown(OLD, 'otp_expired'), n = await shown(F, 'otp_expired'), u = await shown(F, 'made_up_code'), pr = await shown(F, '__proto__'), none = await shown(F, '');
    ok(o.s.err.includes('Email your password'), '(10.15.0, for comparison) a link can put its own sentence into the sign-in window: “' + o.s.err.slice(0, 80) + '…”');
    ok(n.s.open && /run out or was used already/.test(n.s.err) && !/Email your password|evil/.test(n.s.text), '10.15.1: a known error code shows the game’s own words: “' + n.s.err + '”');
    ok([u, pr, none].every(r => /did not work/.test(r.s.err) && !/Email your password|evil|object/.test(r.s.text)), '10.15.1: an unknown code (also “__proto__”), or none, shows a plain message and never the link’s text');
    ok([n, u, pr, none].every(r => clean(r.p) && !/error_description/.test(r.url) && r.e.length === 0), '10.15.1: nothing from the link becomes page content, the link’s text leaves the address bar, no errors');
  }

  // ---------- F. the bug reporter says exactly what it sends
  if (ONLY.includes('F')) {
    const sent = [], { cloud } = makeCloud(), c2 = (fn, a, info) => fn === 'submit_bug_report' ? (sent.push(a), { json: null }) : cloud(fn, a, info);
    const { browser, page, errors } = await open(F, { w: 390, h: 844, cloud: c2 });
    await page.evaluate(() => window.__coasterDebug.v1105.open()); await page.waitForTimeout(300);
    const on = await page.evaluate(() => document.querySelector('#bug105I').textContent);
    await page.evaluate(() => document.querySelector('#bug105D').click()); const off = await page.evaluate(() => document.querySelector('#bug105I').textContent);
    await page.fill('#bug105M', 'The train stopped on the lift hill.'); await page.click('#bug105Go'); await until(page, () => /sent|saved/i.test(document.querySelector('#bug105S').textContent), null, 6000);
    const r = sent[0] || {};
    ok(/random id/.test(on) && /one report an hour/.test(on), 'with device info on, it also says a random id for this device is sent: “…' + on.slice(-80) + '”');
    ok(/No device details/.test(off) && /message/.test(off) && /what you were doing/.test(off) && /game version/.test(off) && /random id/.test(off) && !/^Only your message/.test(off), 'with device info off, it lists everything that is still sent: “' + off + '”');
    ok(r.p_message && r.p_version === WANT && JSON.stringify(r.p_device) === '{}' && /^[0-9a-f]{32}$/.test(r.p_device_id || '') && typeof r.p_activity === 'string', 'and what is sent matches those words (message, activity, version, random id; device details empty)');
    ok(quiet(errors).length === 0, 'no errors' + (quiet(errors).length ? ': ' + quiet(errors).slice(0, 3).join(' | ') : ''));
    await browser.close();
  }

  // ---------- G. hostile content still lands as plain text
  if (ONLY.includes('G')) {
    { // a park link that opens by itself, carrying markup in every field and "__proto__" keys
      const log = [], T = await open(F, { w: 1280, h: 800, mobile: false, init: cspWatch, cloud: hostileCloud(log), hash: '#pc=CL10J' + b64u(evilPark()) });
      await T.page.waitForTimeout(3500); const tabs = await officeTabs(T.page), p = await probe(T.page);
      ok(clean(p), `a hostile park link: every office tab (${tabs.length}) shows its text as text, nothing runs, no prototype is changed, no CSP violation` + (clean(p) ? '' : ' ' + JSON.stringify(p).slice(0, 300)));
      ok(!T.errors.some(e => /PAGEERROR/.test(e)), 'a hostile park link: the game keeps running'); await T.browser.close();
    }
    { // the same park as the player's own save, with a hostile cloud answering every list
      const log = [], T = await open(F, { w: 1280, h: 800, mobile: false, init: cspWatch, cloud: hostileCloud(log), storage: { 'coasterlab.v10.park.career': evilPark() } });
      await T.page.evaluate(() => window.__coasterDebug.v80.v10.ty.open('career')); await T.page.waitForTimeout(2500); await officeTabs(T.page);
      await T.page.evaluate(async () => { for (const id of [1, 2, 3, 4]) { try { window.__coasterDebug.v80.v10.ty.sel(id) } catch (e) {} await new Promise(r => setTimeout(r, 350)) } });
      await T.page.evaluate(() => window.__coasterDebug.v80.v10.ty.cloudCheck()); await T.page.waitForTimeout(500); await T.page.evaluate(() => window.__coasterDebug.v80.v10.ty.act('hq', 'share')); await T.page.waitForTimeout(1500);
      const p = await probe(T.page), lists = ['cl_list_parks', 'cl_my_parks'].filter(f => log.includes(f));
      ok(clean(p) && lists.length > 0, 'a hostile saved park and a hostile cloud (' + (lists.join(', ') || 'no list was asked for') + '): nothing becomes markup' + (clean(p) ? '' : ' ' + JSON.stringify(p).slice(0, 300))); await T.browser.close();
    }
    { // code from the server that is not the pinned admin script is never run
      const log = [], vic = { at: 'V_AT', rt: 'V_RT', exp: Date.now() + 3e6, uid: 'victim-uid-0003', email: 'v@example.test', name: 'Vic' };
      const T = await open(F, { w: 1280, h: 800, mobile: false, init: cspWatch, cloud: hostileCloud(log, 'window.__extRan=1'), storage: { [AUTHK]: JSON.stringify(vic) } });
      await T.page.waitForTimeout(4500); const p = await probe(T.page);
      ok(!p.ext && p.csp.length === 0, 'code from the server that does not match the pinned fingerprint is not run (asked ' + log.filter(f => f === 'cl_ext').length + '×)'); await T.browser.close();
    }
    { // a zip bomb park code (60 MB once unpacked) is turned down quickly
      const bomb = zlib.deflateRawSync(Buffer.alloc(60e6, 0x20), { level: 9 }), T = await open(F, { w: 1280, h: 800, mobile: false, cloud: hostileCloud([]) });
      const t0 = Date.now(), r = await T.page.evaluate(c => window.__coasterDebug.v80.v10.ty.visitCode(c), 'CL10Z' + bomb.toString('base64url')).catch(e => String(e)), dt = Date.now() - t0;
      ok(dt < 8000 && /could not be read/.test(String(r)), `a zip bomb park code is turned down in ${dt} ms: “${String(r).slice(0, 80)}”`); await T.browser.close();
    }
  }
  console.log(fails ? `\n${fails} FAILED` : '\nall passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL suite crashed: ' + (e.stack || e.message).slice(0, 600)); process.exit(1) });
