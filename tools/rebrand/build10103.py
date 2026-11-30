# V10.10.3: V10.10.2 (Coaster Sandbox) with the intro trailer re-branded. The new trailer and its poster live in the
# same Higgsfield media library as the old ones (same CDN host the page's CSP already allows), so index.html stays a
# single file. If the video can't load, the first-visit trailer just gets out of the way, exactly as before.
# usage: python3 -I build10103.py V10_10_2.html OUT.html
import sys, hashlib
src, out = sys.argv[1:3]
s = open(src, encoding='utf-8').read(); orig = s
def rep(old, new, n=1):
    global s
    c = s.count(old)
    if c != n: raise SystemExit('anchor found %d times (want %d): %r' % (c, n, old[:90]))
    s = s.replace(old, new)
rep("src: 'https://d2ol7oe51mr4n9.cloudfront.net/user_3Lz6MFbYPt74PTm03KGYRkETRCQ/7e4ef797-5ce6-4a11-959e-75283e1165db.mp4',",
    "src: 'https://d2ol7oe51mr4n9.cloudfront.net/user_3Lz6MFbYPt74PTm03KGYRkETRCQ/5d8d516e-0159-47c5-80be-996ea42f1e0b.mp4',   // 10.10.3: Coaster Sandbox cut of the trailer")
rep("poster: 'https://d2ol7oe51mr4n9.cloudfront.net/user_3Lz6MFbYPt74PTm03KGYRkETRCQ/c65bf688-d603-4900-bb70-19bc4b324285.jpg',",
    "poster: 'https://d2ol7oe51mr4n9.cloudfront.net/user_3Lz6MFbYPt74PTm03KGYRkETRCQ/048f4cf4-f62f-484b-8e11-6babf4d4a9f7.jpg',")
rep("version:'10.10.2'", "version:'10.10.3'")
for k in ['coasterlab.', 'coasterlab-device', 'coasterlab72', 'coasterlab-daily|', 'supabase', 'trailerSeen']:
    if orig.count(k) != s.count(k): raise SystemExit('protected text changed: ' + k)
open(out, 'w', encoding='utf-8').write(s)
print('ok', out, hashlib.sha256(s.encode()).hexdigest())
