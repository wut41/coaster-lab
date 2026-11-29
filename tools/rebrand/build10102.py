# V10.10.2 "Coaster Sandbox" build: V10.10.1 with every player-visible "Coaster Lab" name changed to "Coaster Sandbox".
# Saves, sign-in and file formats are NOT renamed: localStorage keys (coasterlab.*, coasterlab-device.*), the photo
# database (coasterlab72), the daily-challenge seed (coasterlab-daily|), Supabase names, and the app:'Coaster Lab'
# tag inside exported files all stay, so old saves, backups, park files and track codes keep working.
# usage: python3 -I build10102.py V10_10_1.html OUT.html
import sys, re, hashlib
src, out = sys.argv[1:3]
s = open(src, encoding='utf-8').read()
orig = s
def rep(old, new, n=1):
    global s
    c = s.count(old)
    if c != n: raise SystemExit('anchor found %d times (want %d): %r' % (c, n, old[:90]))
    s = s.replace(old, new)
# 1. imports accept files tagged by either name (exports keep writing the old tag so older builds can still read them)
rep("if(!o||o.app!=='Coaster Lab'){", "if(!o||(o.app!=='Coaster Lab'&&o.app!=='Coaster Sandbox')){")
rep("if(!o||o.app!=='Coaster Lab'||!obj72(o.data))", "if(!o||(o.app!=='Coaster Lab'&&o.app!=='Coaster Sandbox')||!obj72(o.data))")
rep("if (!o || typeof o !== 'object' || o.app !== 'Coaster Lab')", "if (!o || typeof o !== 'object' || (o.app !== 'Coaster Lab' && o.app !== 'Coaster Sandbox'))")
# 2. protect the file-format tags, rename everything else, put the tags back
TAG = '\u0000APPTAG\u0000'
s, ntag = re.subn(r"(app\s*(?:!==|:)\s*)'Coaster Lab'", lambda m: m.group(1) + TAG, s)
if ntag != 14: raise SystemExit('app tags: %d' % ntag)
# developer console messages keep the old prefix: the repo's test harness spots caught failures by it
CON = '\u0000CONTAG\u0000'
s, ncon = re.subn(r"(console\.(?:warn|error|log|info)\(\s*)'Coaster Lab", lambda m: m.group(1) + CON, s)
if ncon != 6: raise SystemExit('console prefixes: %d' % ncon)
s = s.replace('Coaster Lab', 'Coaster Sandbox').replace('COASTER LAB', 'COASTER SANDBOX')
s = s.replace(CON, "'Coaster Lab")
s = s.replace('coaster-lab-', 'coaster-sandbox-')
s = s.replace(TAG, "'Coaster Lab'")
rep('<h1>Coaster<span>Lab</span></h1>', '<h1>Coaster<span>Sandbox</span></h1>')
# 3. the neon art logo image still reads "Coaster Lab": show the text logo (now "Coaster Sandbox") instead.
#    Flip ART_LOGO_ON10 back to true once there is new art that says Coaster Sandbox.
rep("const st = document.querySelector('#start .stLogo'); if (!st || !ART10_DATA.logo) return;",
    "const ART_LOGO_ON10 = false; // 10.10.2: the neon art has the old name on it, so the title screen uses the text logo\n    const st = document.querySelector('#start .stLogo'); if (!st || !ART10_DATA.logo || !ART_LOGO_ON10) return;")
# 4. version
rep("version:'10.10.1'", "version:'10.10.2'")
# checks: nothing that saves depend on may change
for k in ['coasterlab.', 'coasterlab-device', 'coasterlab72', 'coasterlab-daily|', 'supabase']:
    if orig.count(k) != s.count(k): raise SystemExit('protected text changed: ' + k)
left = re.findall(r"(?i)coaster[ _-]?lab", re.sub(r"console\.(?:warn|error|log|info)\(\s*'Coaster Lab", '', s.replace("'Coaster Lab'", '')))
left = [x for x in left if x.lower() != 'coasterlab']
if left: raise SystemExit('names left: %r' % left)
open(out, 'w', encoding='utf-8').write(s)
print('ok', out, hashlib.sha256(s.encode()).hexdigest(), 'app tags kept:', ntag, 'console prefixes kept:', ncon)
