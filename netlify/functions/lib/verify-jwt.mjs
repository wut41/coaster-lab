// Verifies a Supabase access token on the server with Web Crypto only (no dependencies).
// Asymmetric tokens (ES256 / RS256) are checked against the project's public JWKS; legacy HS256 tokens are checked
// with HUB_SUPABASE_JWT_SECRET, which lives only in the function's environment. Nothing here ever runs in a browser.

const b64url = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
const json = bytes => JSON.parse(new TextDecoder().decode(bytes));

let jwksCache = { url: null, at: 0, keys: [] };
async function jwks(url, fetchImpl) {
  if (jwksCache.url === url && Date.now() - jwksCache.at < 10 * 60 * 1000) return jwksCache.keys;
  const res = await fetchImpl(url, { headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error('jwks unavailable');
  const body = await res.json();
  jwksCache = { url, at: Date.now(), keys: Array.isArray(body.keys) ? body.keys : [] };
  return jwksCache.keys;
}
export function clearJwksCache() { jwksCache = { url: null, at: 0, keys: [] }; }

export async function verifySupabaseJwt(token, { supabaseUrl, hsSecret = null, fetchImpl = fetch, now = Date.now() } = {}) {
  if (typeof token !== 'string' || token.length > 8192) throw new Error('malformed');
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('malformed');
  const header = json(b64url(parts[0])), payload = json(b64url(parts[1])), sig = b64url(parts[2]);
  const data = new TextEncoder().encode(parts[0] + '.' + parts[1]);
  let ok = false;
  if (header.alg === 'HS256') {
    if (!hsSecret) throw new Error('hs256 not configured');
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(hsSecret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
    ok = await crypto.subtle.verify('HMAC', key, sig, data);
  } else if (header.alg === 'ES256' || header.alg === 'RS256') {
    const keys = await jwks(`${supabaseUrl}/auth/v1/.well-known/jwks.json`, fetchImpl);
    const jwk = keys.find(k => k.kid === header.kid && (k.alg === header.alg || !k.alg));
    if (!jwk) throw new Error('unknown key');
    const algo = header.alg === 'ES256' ? { name: 'ECDSA', namedCurve: 'P-256' } : { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
    const { kty, crv, x, y, n, e } = jwk;
    const key = await crypto.subtle.importKey('jwk', { kty, crv, x, y, n, e, ext: true }, algo, false, ['verify']);
    ok = await crypto.subtle.verify(header.alg === 'ES256' ? { name: 'ECDSA', hash: 'SHA-256' } : algo, key, sig, data);
  } else throw new Error('alg not allowed');
  if (!ok) throw new Error('bad signature');
  const t = Math.floor(now / 1000);
  if (typeof payload.exp !== 'number' || payload.exp <= t) throw new Error('expired');
  if (typeof payload.nbf === 'number' && payload.nbf > t + 30) throw new Error('not yet valid');
  if (payload.iss !== `${supabaseUrl}/auth/v1`) throw new Error('wrong issuer');
  const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!aud.includes('authenticated')) throw new Error('wrong audience');
  if (payload.role !== 'authenticated') throw new Error('wrong role');
  if (typeof payload.sub !== 'string' || !payload.sub) throw new Error('no subject');
  return payload;
}
