// test harness for v10.9.1: headless chromium + a FAKE Supabase (auth + the cl_* save functions, same rules as the
// prepared SQL: own rows only, revision check in cl_save_put). Nothing here touches the real Supabase project.
import c from '@sparticuz/chromium'; import { chromium } from 'playwright-core'; import fs from 'fs'; import http from 'http';
const THREE_JS = fs.readFileSync('/home/user/t/node_modules/three/build/three.module.js');
let BROWSER = null;
export async function browser() { if (!BROWSER) { const args = c.args.filter(a => !a.startsWith('--headless')).concat(['--no-proxy-server']); BROWSER = await chromium.launch({ executablePath: await c.executablePath(), args, headless: true }) } return BROWSER }
export async function serve(file) { const srv = http.createServer((q, r) => { if (q.url.split('?')[0] !== '/') { r.writeHead(404); r.end(); return } r.writeHead(200, { 'content-type': 'text/html' }); fs.createReadStream(file()).pipe(r) }); await new Promise(r => srv.listen(0, '127.0.0.1', r)); return srv }
const sortKeys = v => Array.isArray(v) ? v.map(sortKeys) : v && typeof v === 'object' ? Object.keys(v).sort().reduce((o, k) => (o[k] = sortKeys(v[k]), o), {}) : v;// like Postgres jsonb
export function fakeCloud() {
  const C = { users: {}, tok: {}, saves: {}, offline: false, dropPutAnswer: 0, waitOnce: null, log: [], n: 0 };
  C.addUser = (email, pw, name) => { const id = 'u' + (++C.n).toString().padStart(3, '0') + '-aaaa-4aaa-8aaa-' + Math.random().toString(16).slice(2, 14).padEnd(12, '0'); C.users[email] = { id, email, pw, name }; return id };
  const sess = u => { const at = 'at' + Math.random().toString(36).slice(2), rt = 'rt' + Math.random().toString(36).slice(2); C.tok[at] = u; C.tok[rt] = u; return { access_token: at, refresh_token: rt, expires_in: 3600, user: { id: u.id, email: u.email, user_metadata: { username: u.name } } } };
  C.handle = (url, method, hdr, body) => {
    const p = new URL(url), path = p.pathname; let b = null; try { b = body ? JSON.parse(body) : null } catch (e) {}
    const who = () => { const a = hdr.authorization || ''; return C.tok[a.replace('Bearer ', '')] || null };
    if (path === '/auth/v1/token') { const g = p.searchParams.get('grant_type'); if (g === 'password') { const u = C.users[b.email]; if (!u || u.pw !== b.password) return [400, { error_code: 'invalid_credentials', msg: 'Invalid login credentials' }]; return [200, sess(u)] } const u = C.tok[b.refresh_token]; return u ? [200, sess(u)] : [400, { error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' }] }
    if (path === '/auth/v1/signup') { if (C.users[b.email]) return [422, { error_code: 'user_already_exists', msg: 'User already registered' }]; C.addUser(b.email, b.password, b.data && b.data.username); return [200, sess(C.users[b.email])] }
    if (path === '/auth/v1/logout') return [204, null];
    if (path === '/auth/v1/user') { const u = who(); return u ? [200, { id: u.id, email: u.email, user_metadata: { username: u.name } }] : [401, { msg: 'bad jwt' }] }
    if (path.startsWith('/rest/v1/rpc/')) {
      const fn = path.slice(13), u = who(); C.log.push(fn + (u ? ':' + u.email : ':anon'));
      const mine = () => { if (!u) return null; return C.saves[u.id] || (C.saves[u.id] = {}) };
      if (fn === 'cl_username_free') return [200, true];
      if (fn === 'cl_me') { if (!u) return [200, null]; const S = mine(); return [200, { id: u.id, username: u.name, saves: Object.values(S).map(s => ({ slot: s.slot, meta: s.meta, rev: s.rev, device: s.device, updated: s.updated })) }] }
      if (fn === 'cl_save_get') { if (!u) return [400, { message: 'sign in first' }]; const s = mine()[b.p_slot]; return [200, s ? { slot: s.slot, data: JSON.parse(s.data), meta: s.meta, rev: s.rev, device: s.device, updated: s.updated } : null] }
      if (fn === 'cl_save_delete') { if (!u) return [400, { message: 'sign in first' }]; const S = mine(); const had = !!S[b.p_slot]; delete S[b.p_slot]; return [200, had] }
      if (fn === 'cl_save_put') { if (!u) return [400, { message: 'sign in first' }]; const S = mine(), cur = S[b.p_slot];
        if (cur && b.p_base_rev !== cur.rev) return [200, { conflict: true, rev: cur.rev, meta: cur.meta, device: cur.device, updated: cur.updated }];
        const rev = cur ? cur.rev + 1 : 1; S[b.p_slot] = { slot: b.p_slot, data: JSON.stringify(sortKeys(b.p_data)), meta: b.p_meta, device: b.p_device, rev, updated: new Date().toISOString() };
        if (C.dropPutAnswer > 0) { C.dropPutAnswer--; return 'DROP' }// saved in the cloud, but the answer never reaches the game
        return [200, { rev, updated: S[b.p_slot].updated }] }
      return [404, { code: 'PGRST202', message: 'not found' }];
    }
    return [404, {}];
  };
  return C;
}
export async function context({ w = 640, h = 400, cloud = null, seed = {} } = {}) {
  seed = Object.assign({ 'coasterlab.v10.streak': JSON.stringify({auto:false}), 'coasterlab.v7.quality': JSON.stringify('low'), 'coasterlab.v7.shadows': 'false' }, seed);
  const b = await browser(); const ctx = await b.newContext({ viewport: { width: w, height: h } });
  await ctx.addInitScript(seed => { window.__coasterTestHarness = true; try { if (!localStorage.getItem('__seeded')) { localStorage.setItem('__seeded', '1');
    localStorage.setItem('coasterlab.tut.v2', '1'); localStorage.setItem('coasterlab.v80.bWelcome', '1'); localStorage.setItem('coasterlab.v108.hi', '1');
    for (const k in seed) localStorage.setItem(k, seed[k]) } } catch (e) {} }, seed);
  await ctx.route('**/*', async rt => { const q = rt.request(), u = q.url(); if (u.startsWith('http://127.0.0.1')) return rt.continue(); if (u.includes('three.module.js')) return rt.fulfill({ status: 200, contentType: 'application/javascript', body: THREE_JS });
    if (cloud && u.includes('.supabase.co/')) { if (cloud.offline) return rt.abort('internetdisconnected'); const r = cloud.handle(u, q.method(), q.headers(), q.postData()); if (cloud.waitOnce && u.includes('/rpc/' + cloud.waitOnce.fn)) { const w = cloud.waitOnce; cloud.waitOnce = null; cloud.log.push('answer held back ' + w.ms + 'ms: ' + w.fn); await new Promise(z => setTimeout(z, w.ms)) } if (r === 'DROP') return rt.abort('connectionreset'); const [st, body] = r; return rt.fulfill({ status: st, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: body == null ? '' : JSON.stringify(body) }) }
    return rt.abort() });
  return ctx;
}
export async function page(ctx, srv) {
  const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push('pageerror: ' + e.message + (process.env.STK ? ' @@ ' + String(e.stack).slice(0, 500) : ''))); pg.on('console', m => { const t = m.text(); if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(t)) errs.push(m.type() + ': ' + t.slice(0, 300)) });
  await pg.goto(`http://127.0.0.1:${srv.address().port}/`, { timeout: 240000 }); await pg.waitForFunction(() => window.__v7ready === true, null, { timeout: 180000 });
  return { pg, errs };
}
export const H = 'window.__coasterDebug.v80.v10';
export const sleep = ms => new Promise(r => setTimeout(r, ms));
// answer the game's yes/no dialog (ask7)
export async function answer(pg, yes, ms = 8000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { const open = await pg.evaluate(() => { const d = document.querySelector('#dlg7'); return d && !d.hidden ? document.querySelector('#dlg7T').textContent : null }); if (open) { await pg.evaluate(y => document.querySelector(y ? '#dlg7Y' : '#dlg7N').click(), yes); return open } await sleep(150) } return null }
