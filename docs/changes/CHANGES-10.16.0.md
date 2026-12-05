# Coaster Sandbox 10.16.0: real 3D rides, nicer park, Track Builder lessons

Built on the owner's coaster_sandbox_v10_15_1.html. Keeps all 10.15.1 security fixes. Old saves load as before;
the admin tools are unchanged byte for byte.

## My Park graphics
- **New 3D models** for the carousel (horses that bob, mirrored centre, light bulbs), teacups (spinning cups on a
  spinning floor around a big teapot), bumper cars (cars with poles and a ceiling grid), ferris wheel (spokes, gondolas
  that stay level), swing ride (tilting top, chairs flying out), pirate ship (hull, mast, sail, loading deck) and drop
  tower (gondola that rises, pauses and drops).
- **Smooth animations.** Rides speed up and slow down gently when they start and stop instead of snapping.
- **Paved plazas** under every flat ride (ring pavers on round rides, brick on the others) with a coloured trim.
- **Paths** are one smooth paved surface now (no seams between tiles), with a raised white kerb next to grass and wooden
  rails on bridges. Each path style has a sharper texture.
- **Lawns** have mowing stripes, small clover clumps and the odd flower.
- Park Lands rides use the new models too.

## Track Builder
- **🎓 Lessons**: 5 step-by-step tutorials (family coaster, looper, hyper, launch, twister). Each step glows the right
  piece in the library and says why it goes there; "Show me" finds it, "Do it for me" places it, then you test-ride it.
  Progress is saved. Open from the top bar or from Quick start.
- **Piece search** at the top of the piece library (loop, helix, brake…).
- The lesson panel sits above the piece bar, and the old next-step coach steps aside while a lesson runs.

## Performance
- High: about 1.45M triangles (was 1.38M), more detail where you look.
- Low: 27% fewer draw calls than 10.15.1 (96 vs 131) using simpler models; about 9k more triangles in a busy view.

## Checks run
- Old saves and broken saved data, desktop 1366×768 High and phone 390×844 Low: no errors.
- 48-piece builder fuzz, all 5 lessons start to ride, piece search, park coach, Park Lands, moving and removing rides:
  no errors.
- Sign-in link (no session swap, nothing stored or used before "Yes"), link error text, bug reporter, privacy switch,
  CSP (no violations), website copy loads three.js only from its own site: pass.
- Secret scan of every new file: clean. New text in the page is fixed or escaped. Test hooks only exist in the test
  harness.
