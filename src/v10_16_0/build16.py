# V10.16.0 build: the owner's 10.15.1 file (its sign-in link fix M1/L3 kept as it was made) + the rest of the 10.15.1 review
# fixes (exact-file CSP, bug report device info off by default, Privacy note, 8-character new passwords) + src/v1160.js
# (My Park graphics: new ride models, eased ride motion, grass, paths and ride plazas; Track Builder 7: coaster
# tutorials, tools and fixes). Usage: python3 build16.py base.html out.html [--selfhost]
import sys, hashlib, pathlib
here = pathlib.Path(__file__).parent
src, out = sys.argv[1], sys.argv[2]
SELF = len(sys.argv) > 3 and sys.argv[3] == '--selfhost'
s = open(src, encoding='utf-8').read()
def rep(a, b, n=1):
    global s
    c = s.count(a)
    if c != n: raise SystemExit(f'expected {n} of {a!r}, found {c}')
    s = s.replace(a, b)
V = '10.16.0'
rep('<b>Coaster Sandbox<em>10.15</em></b>', '<b>Coaster Sandbox<em>10.16</em></b>')
rep("__coasterDebug={version:'10.15.1'", "__coasterDebug={version:'" + V + "'")
rep("const BUG1105={v:'10.15.1'", "const BUG1105={v:'" + V + "'")
rep("const PLAY1106={v:'10.15.1'", "const PLAY1106={v:'" + V + "'")
# ---- 10.15.1 review L1 + L2: only the exact three.js file and the two trailer files may load
TJS = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js'
CF = 'https://d2ol7oe51mr4n9.cloudfront.net/user_3Lz6MFbYPt74PTm03KGYRkETRCQ/'
rep("script-src 'unsafe-inline' https://cdn.jsdelivr.net;", "script-src 'unsafe-inline' 'self';" if SELF else "script-src 'unsafe-inline' " + TJS + ";")
rep("img-src 'self' data: blob: https://d2ol7oe51mr4n9.cloudfront.net;", "img-src 'self' data: blob: " + CF + "048f4cf4-f62f-484b-8e11-6babf4d4a9f7.jpg;")
rep("media-src 'self' data: blob: https://d2ol7oe51mr4n9.cloudfront.net;", "media-src 'self' data: blob: " + CF + "5d8d516e-0159-47c5-80be-996ea42f1e0b.mp4;")
rep("wss://celqksoohozvqbdktapm.supabase.co https://cdn.jsdelivr.net data: blob:;", "wss://celqksoohozvqbdktapm.supabase.co data: blob:;")
if SELF:
    rep('"three":"' + TJS + '"', '"three":"./three-0.160.0.module.js"')
    rep('"integrity":{"' + TJS + '"', '"integrity":{"./three-0.160.0.module.js"')
# ---- new passwords need 8 characters in the field too (the account server rule); old 6-letter passwords still sign in
rep('autocomplete="${ac}" minlength="6"', 'autocomplete="${ac}" minlength="${ac === \'new-password\' ? 8 : 6}"')
# ---- L9: device details in a bug report are off until the player ticks the box (the owner's wording about the random id stays)
rep('<input type="checkbox" id="bug105D" checked><span>Include device info', '<input type="checkbox" id="bug105D"><span>Include device info (helps us fix it)')
rep("<p class=\"bgP\">Please don't write your email, password or other personal details here.</p>",
    "<p class=\"bgP\">Please don't write your email, password or other personal details here. Reports never include your name, email or account.</p>")
# ---- 10.15.1 Privacy note + 10.16 code, inside the 10.x block where My Park and the builder are in scope
parts = []
def rd(f):
    t = (here / f).read_text(encoding='utf-8')
    if '</script' in t.lower(): raise SystemExit('script end tag in ' + f)
    return t
rep('\n// ---- [31_art.js]\n', '\n' + rd('v1151.js') + '\n// ---- [31_art.js]\n')
# 10.16 goes at the very end of the game script, so its wrappers sit outside every earlier one
# (the 10.x code lives in one block; 10.16 goes just before that block closes, after every other 10.x section)
blk = '\n}\n\n// ---- [102_ridetypes.js]'
assert s.count(blk) == 1
j = s.find(blk)
s = s[:j] + '\n// ---- [1160] COASTER SANDBOX 10.16\n' + rd('v1160.js') + '\n' + rd('v1160_tb.js') + s[j:]
css = ''.join('\n/* ---- ' + f + ' */\n' + (here / f).read_text(encoding='utf-8') for f in ['v1151.css', 'v1160.css'])
if '</style' in css.lower(): raise SystemExit('style end tag in css')
i = s.find('</style>'); s = s[:i] + css + '\n' + s[i:]
open(out, 'w', encoding='utf-8').write(s)
print(out, len(s), hashlib.sha256(s.encode()).hexdigest())
