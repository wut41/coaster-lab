# 10.16.0 sources (3D rides, park graphics, Track Builder lessons)

`build16.py` turns the owner's 10.15.1 build (sha256 30e18229ad8b71ecc63d7debcf5586aca383a023cdb7b0730996ff8139f3801e)
into 10.16.0:

    python3 build16.py base.html coaster_sandbox_v10_16_0.html             # single file (three.js from jsDelivr, with integrity)
    python3 build16.py base.html index.html --selfhost                     # website copy (three.js from the same site)

- `v1151.js/css`: the Privacy section in Settings (from 10.15.1).
- `v1160.js/css`: new 3D flat-ride models with eased start/stop, paved ride plazas, seamless kerbed paths, lawn stripes.
- `v1160_tb.js`: Track Builder lessons (5 coasters) and piece search.
- `tests/`: Playwright checks used for this build (lessons, builder fuzz, sign-in link, screenshots). They use a fake
  cloud; nothing touches the real project.
- New saved key: `coasterlab.v1160.lessons` (which lessons are finished). Parks and saves are unchanged.
