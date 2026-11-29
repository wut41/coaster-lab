// Owner dashboard API. Every request must carry a Supabase access token for a user id listed in HUB_ADMIN_USER_IDS.
// The decision is made here on the server; the dashboard page only shows what this returns. It returns facts about
// the Hub's own configuration (yes/no values), never secrets, keys or other people's data.
import { verifySupabaseJwt } from './lib/verify-jwt.mjs';

const env = k => (process.env[k] || '').trim();
const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });

export async function handle(req, { getEnv = env, fetchImpl = fetch, now = Date.now() } = {}) {
  if (req.method !== 'GET') return reply(405, { error: 'method not allowed' });
  const supabaseUrl = getEnv('HUB_SUPABASE_URL').replace(/\/+$/, '');
  const allow = getEnv('HUB_ADMIN_USER_IDS').split(',').map(s => s.trim()).filter(Boolean);
  if (!supabaseUrl || !allow.length) return reply(503, { error: 'not configured' });
  const auth = req.headers.get('authorization') || '';
  const m = /^Bearer\s+(\S+)$/.exec(auth);
  if (!m) return reply(401, { error: 'sign in first' });
  let claims;
  try { claims = await verifySupabaseJwt(m[1], { supabaseUrl, hsSecret: getEnv('HUB_SUPABASE_JWT_SECRET') || null, fetchImpl, now }); }
  catch (e) { return reply(401, { error: 'sign in again' }); }
  if (!allow.includes(claims.sub)) return reply(403, { error: 'not an owner account' });
  return reply(200, {
    ok: true,
    checkedAt: new Date(now).toISOString(),
    config: {
      siteUrl: !!getEnv('HUB_SITE_URL'), archiveOrigin: !!getEnv('HUB_ARCHIVE_ORIGIN'), statusUrl: !!getEnv('HUB_STATUS_URL'),
      gameUrl: !!getEnv('HUB_GAME_URL'), communityBackend: false, analytics: false
    },
    commit: getEnv('COMMIT_REF').slice(0, 12) || null,
    context: getEnv('CONTEXT') || null
  });
}
export default req => handle(req);
