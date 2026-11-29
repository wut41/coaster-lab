// Unit tests for the owner API's server-side check. Run: node --test hub/tests/unit/
import test from 'node:test';
import assert from 'node:assert/strict';
import { handle } from '../../../netlify/functions/admin-summary.mjs';
import { clearJwksCache } from '../../../netlify/functions/lib/verify-jwt.mjs';

const URL_ = 'https://example-project.supabase.test';
const OWNER = '11111111-1111-4111-8111-111111111111', OTHER = '22222222-2222-4222-8222-222222222222';
const b64u = b => Buffer.from(b).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const now = Date.UTC(2026, 10, 29, 12);

const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const pub = { ...(await crypto.subtle.exportKey('jwk', pair.publicKey)), kid: 'k1', alg: 'ES256' };
const other = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);

async function sign(claims, { key = pair.privateKey, kid = 'k1', alg = 'ES256', hsSecret } = {}) {
  const h = b64u(JSON.stringify({ alg, kid, typ: 'JWT' })), p = b64u(JSON.stringify(claims));
  const data = new TextEncoder().encode(h + '.' + p);
  let sig;
  if (alg === 'HS256') { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(hsSecret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); sig = await crypto.subtle.sign('HMAC', k, data); }
  else sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, data);
  return h + '.' + p + '.' + b64u(new Uint8Array(sig));
}
const claims = (o = {}) => ({ iss: URL_ + '/auth/v1', aud: 'authenticated', role: 'authenticated', sub: OWNER, exp: Math.floor(now / 1000) + 600, ...o });
const ENV = { HUB_SUPABASE_URL: URL_, HUB_ADMIN_USER_IDS: OWNER, HUB_SITE_URL: 'https://hub.example', HUB_SUPABASE_JWT_SECRET: 'test-only-secret' };
let jwksCalls = 0;
const fetchImpl = async u => { jwksCalls++; assert.equal(u, URL_ + '/auth/v1/.well-known/jwks.json'); return new Response(JSON.stringify({ keys: [pub] })); };
const call = async (token, env = ENV, method = 'GET') => {
  clearJwksCache();
  const req = new Request('https://admin.example/.netlify/functions/admin-summary', { method, headers: token ? { authorization: 'Bearer ' + token } : {} });
  const res = await handle(req, { getEnv: k => env[k] || '', fetchImpl, now });
  return { status: res.status, body: await res.json(), headers: res.headers };
};

test('owner with a valid ES256 token gets the summary', async () => {
  const r = await call(await sign(claims()));
  assert.equal(r.status, 200); assert.equal(r.body.ok, true);
  assert.equal(r.body.config.siteUrl, true); assert.equal(r.body.config.archiveOrigin, false);
  assert.equal(r.headers.get('cache-control'), 'no-store');
});
test('the response holds only yes/no config, never secret values', async () => {
  const r = await call(await sign(claims()));
  const text = JSON.stringify(r.body);
  for (const v of Object.values(ENV)) assert.ok(!text.includes(v), 'leaked ' + v);
  for (const v of Object.values(r.body.config)) assert.equal(typeof v, 'boolean');
});
test('a signed-in player who is not on the allowlist is refused', async () => { assert.equal((await call(await sign(claims({ sub: OTHER })))).status, 403); });
test('no token, a malformed header or garbage is refused', async () => {
  assert.equal((await call(null)).status, 401);
  assert.equal((await call('not.a.jwt')).status, 401);
  assert.equal((await call('x')).status, 401);
});
test('a token signed by another key is refused', async () => { assert.equal((await call(await sign(claims(), { key: other.privateKey }))).status, 401); });
test('an unknown key id is refused', async () => { assert.equal((await call(await sign(claims(), { kid: 'nope' }))).status, 401); });
test('expired, wrong issuer, wrong audience and wrong role are refused', async () => {
  assert.equal((await call(await sign(claims({ exp: Math.floor(now / 1000) - 1 })))).status, 401);
  assert.equal((await call(await sign(claims({ iss: 'https://evil.test/auth/v1' })))).status, 401);
  assert.equal((await call(await sign(claims({ aud: 'anon' })))).status, 401);
  assert.equal((await call(await sign(claims({ role: 'service_role' })))).status, 401);
});
test('alg "none" and a tampered payload are refused', async () => {
  const good = await sign(claims({ sub: OTHER }));
  const [h, , s] = good.split('.');
  assert.equal((await call(h + '.' + b64u(JSON.stringify(claims())) + '.' + s)).status, 401);
  const none = b64u(JSON.stringify({ alg: 'none' })) + '.' + b64u(JSON.stringify(claims())) + '.';
  assert.equal((await call(none)).status, 401);
});
test('legacy HS256 works only with the server-side secret', async () => {
  const tok = await sign(claims(), { alg: 'HS256', hsSecret: 'test-only-secret' });
  assert.equal((await call(tok)).status, 200);
  assert.equal((await call(tok, { ...ENV, HUB_SUPABASE_JWT_SECRET: '' })).status, 401);
  assert.equal((await call(await sign(claims(), { alg: 'HS256', hsSecret: 'guess' }))).status, 401);
});
test('missing configuration fails closed', async () => {
  assert.equal((await call(await sign(claims()), { ...ENV, HUB_ADMIN_USER_IDS: '' })).status, 503);
  assert.equal((await call(await sign(claims()), { ...ENV, HUB_SUPABASE_URL: '' })).status, 503);
});
test('only GET is accepted', async () => { assert.equal((await call(await sign(claims()), ENV, 'POST')).status, 405); });
