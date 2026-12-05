# V10.15.1 build: 10.15 + security fixes (src/sec1151.py patches, src/v1151.js). Add --selfhost for the website copy,
# which loads three.js from the same site (three-0.160.0.module.js next to index.html) instead of the CDN.
# V10.14.0 build (10.14: My Park builder 2.0, auto path, needs map, scenery brush, quick builds, premium scenery,
# My Park quests; src/v1140.js inside the 10.x block right after 10.13).
# V10.13.0 build (10.13: home player panel, quests, bonus chest, Coin Shop; src/v1130.js inside the 10.x block):
# V10.12.0 build: V10.10.9 + src/v1110*.js (10.11: Rush mode, light riders) + src/v1120.js (10.12: quick start, coach,
# Rush your coaster, ghost, My Park goal tracker), inserted before the final requestAnimationFrame(animate), + the CSS files
import sys, hashlib, pathlib
here = pathlib.Path(__file__).parent
src, out = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()
def rep(a, b, n=1):
    global s
    c = s.count(a)
    if c != n: raise SystemExit(f'expected {n} of {a!r}, found {c}')
    s = s.replace(a, b)
rep('<b>Coaster Sandbox<em>10.8</em></b>', '<b>Coaster Sandbox<em>10.15</em></b>')
rep("__coasterDebug={version:'10.10.9'", "__coasterDebug={version:'10.15.1'")
rep("const BUG1105={v:'10.10.9'", "const BUG1105={v:'10.15.1'")
rep("const PLAY1106={v:'10.10.9'", "const PLAY1106={v:'10.15.1'")
# 10.12 low-end: Low quality turns off edge smoothing (multisampling), which costs weak graphics chips the most. It is
# chosen when the renderer is made, so a switch to Low takes full effect on the next start. High is unchanged.
rep("let renderer;try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'})}", "let renderer;const aa1120=(()=>{try{return JSON.parse(localStorage.getItem('coasterlab.v7.quality'))!=='low'}catch(e){return true}})();try{renderer=new THREE.WebGLRenderer({antialias:aa1120,powerPreference:'high-performance'})}")
# 10.11 bug fix: the daily-reward popup opened ~6 s into a new player's first ride, over the moving train.
# Now it waits until the train is back in the station (or the ride is paused), and never shows during Rush.
rep("if (document.visibilityState === 'hidden') return 'hidden';", "if (document.visibilityState === 'hidden') return 'hidden';\n    if (b.contains('ru1110') || (document.getElementById('ru1110M') && !document.getElementById('ru1110M').hidden)) return 'rush';\n    if (typeof startOpen !== 'undefined' && !startOpen && typeof playing !== 'undefined' && playing && !editing && !(typeof TY !== 'undefined' && TY.on) && s > 8 && s < L - BR) return 'riding';")
js = (here / 'v1110.js').read_text(encoding='utf-8')
css = (here / 'v1110.css').read_text(encoding='utf-8')
if '</script' in js.lower(): raise SystemExit('script end tag in js')
rush = (here / 'v1110_rush.js').read_text(encoding='utf-8')
if '</script' in rush.lower(): raise SystemExit('script end tag in rush js')
j12 = (here / 'v1120.js').read_text(encoding='utf-8')
if '</script' in j12.lower(): raise SystemExit('script end tag in 10.12 js')
css12 = (here / 'v1120.css').read_text(encoding='utf-8')
j13 = (here / 'v1130.js').read_text(encoding='utf-8')
if '</script' in j13.lower(): raise SystemExit('script end tag in 10.13 js')
css13 = (here / 'v1130.css').read_text(encoding='utf-8')
j14 = (here / 'v1140.js').read_text(encoding='utf-8')
if '</script' in j14.lower(): raise SystemExit('script end tag in 10.14 js')
css14 = (here / 'v1140.css').read_text(encoding='utf-8')
j15 = (here / 'v1150.js').read_text(encoding='utf-8')
if '</script' in j15.lower(): raise SystemExit('script end tag in 10.15 js')
css15 = (here / 'v1150.css').read_text(encoding='utf-8')
early = (here / 'v1110_early.js').read_text(encoding='utf-8')
if '</script' in early.lower(): raise SystemExit('script end tag in early js')
rep('\nbuildMenu();selectRide(0);window.__v7ready=true;', '\n' + early + '\nbuildMenu();selectRide(0);window.__v7ready=true;')
anchor = '// ---- [end 107_pov.js]\nrequestAnimationFrame(animate);\n'
rep(anchor, '// ---- [end 107_pov.js]\n' + js + '\n' + rush + '\nrequestAnimationFrame(animate);\n')
# 10.12 goes inside the 10.x block (right after 30_gen.js), where My Park, the generator and the builder are all in scope
j151 = (here / 'v1151.js').read_text(encoding='utf-8')
if '</script' in j151.lower(): raise SystemExit('script end tag in 10.15.1 js')
rep('\n// ---- [31_art.js]\n', '\n' + j12 + '\n' + j13 + '\n' + j14 + '\n' + j15 + '\n' + j151 + '\n// ---- [31_art.js]\n')
exec((here / 'sec1151.py').read_text(encoding='utf-8'))
i = s.find('</style>')
s = s[:i] + '\n/* ---- V10.11.0 */\n' + css + '\n/* ---- V10.12.0 */\n' + css12 + '\n/* ---- V10.13.0 */\n' + css13 + '\n/* ---- V10.14.0 */\n' + css14 + '\n/* ---- V10.15.0 */\n' + css15 + '\n/* ---- V10.15.1 */\n' + (here / 'v1151.css').read_text(encoding='utf-8') + '\n' + s[i:]
open(out, 'w', encoding='utf-8').write(s)
print(out, len(s), hashlib.sha256(s.encode()).hexdigest())
