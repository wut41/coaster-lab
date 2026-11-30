# V10.10.4: V10.10.3 + new-account confirm emails come back to the page the player signed up on
# (coastersandbox.com in production), the same way password-reset links already do. Supabase only honours an
# address on its Redirect URLs list; anything else falls back to the project's Site URL.
# usage: python3 -I build10104.py V10_10_3.html OUT.html
import sys, hashlib
src, out = sys.argv[1:3]
s = open(src, encoding='utf-8').read(); orig = s
def rep(old, new, n=1):
    global s
    c = s.count(old)
    if c != n: raise SystemExit('anchor found %d times (want %d): %r' % (c, n, old[:90]))
    s = s.replace(old, new)
rep("const j = await authApi10('signup', { email, password: pw, data: { username: name } });",
    "const j = await authApi10('signup?redirect_to=' + encodeURIComponent(location.origin + location.pathname), { email, password: pw, data: { username: name } });")
rep("version:'10.10.3'", "version:'10.10.4'")
for k in ['coasterlab.', 'coasterlab-device', 'coasterlab72', 'coasterlab-daily|', 'supabase', 'trailerSeen', '5d8d516e']:
    if orig.count(k) != s.count(k): raise SystemExit('count changed for ' + k)
open(out, 'w', encoding='utf-8').write(s)
print('ok', out, hashlib.sha256(s.encode()).hexdigest())
