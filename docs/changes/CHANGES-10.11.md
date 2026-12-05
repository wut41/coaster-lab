# Coaster Sandbox 10.11.0 (Dec 4, 2026)

Built on 10.10.9 (the version waiting for its Netlify drag), so it also carries everything in 10.10.8 and 10.10.9.
Old saves keep working: nothing that was saved before is renamed or rewritten. New data lives under `coasterlab.v1110.*`.

## New: ⚡ Rush mode
You drive the coaster. Hold **⚡ Boost** (right button, Space, ↑ or W) to speed up, **🛑 Brake** (left button, ↓ or S) to slow down.
Lift hills, launches, block brakes and the station stay automatic (the pads dim there).
- Every ride gets glowing **orange and red gates** where it turns hard. Go into one too fast and the G-force meter fills;
  when it is full you **wipe out**: the train is slowed and 1.5 s is added.
- A speed bar with a **white safe-speed line** that moves along the track, and a "TOO FAST, BRAKE!" warning.
- **3 stars per ride.** ★ finish, ★★ beat a target time, ★★★ beat a tighter time with no wipeouts.
  Targets come from simulating every ride twice with the game's own physics (normal lap and perfect driver),
  so ★★★ is reachable on all 26 rides (checked).
- **Best time per ride** with split deltas every few seconds (green = ahead of your best, red = behind).
- 3-2-1 countdown, retry with R, next-ride button, result card with animated stars.
- **Rewards:** coins and XP for each new star (30/60/120 coins), a small bonus for a new best, **Daily Rush**
  (a different ride each day pays 2× and +100 coins for ★★), and star milestones at 10/25/50/all stars:
  coins, a ⚡ **Lightning** train skin (25 stars), a "Rush Legend" title (50) and a badge (10).
- Ride picker with every ride's stars and best time, total stars and milestone progress.
- Ways in: the new ⚡ Rush card on the title screen, a ⚡ Rush button next to 🎢 Rides, and Park & tools.
- Rush turns itself off cleanly if you open the builder, My Park, the title screen or another ride.
- Works with keyboard, mouse and touch (hold buttons, multi-touch safe). Space no longer pauses during a run.

## Simpler title screen
The title screen had 15 big buttons. Now: **My Park**, **Ride now**, **⚡ Rush**, then Daily reward, All rides, Build,
Sketch it, and a **More ▾** button with everything else (Park HQ, stats, lands, map, photo studio, watch, credits,
bug report, trailer). It remembers if you opened More.

## Bug fixes
- The **daily reward popup** opened about 6 seconds into a new player's first ride, over the moving train. It now
  waits until the train is back in the station or the ride is paused, and never opens during Rush.
- **Phones and Low quality never got the light riders** that were made for them (each rider was ~36k triangles).
  The first train now uses lighter riders on phones, Low quality and weak computers on Medium.
- The version badge said **10.8**. It now says 10.11.

## Faster on Chromebooks and phones
- Low quality: visible triangles **468k → 280k**; rider meshes **261k → 77k**. Draw calls unchanged or lower.
- Rush's new gates are a few cheap glowing meshes per ride, removed when you leave.

## Not changed
No database, server, Supabase, payment or admin code changed. The admin loader in the page is byte-for-byte the same
as 10.10.9, and no admin words were added to the page.

---

## What other coaster games do to keep people playing (Dec 4, 2026)

| Game | What keeps people coming back | What we took |
|---|---|---|
| RollerCoaster Tycoon Touch | Short sessions, daily rewards, weekly goals, seasonal events, collecting; the team said live events and goals grew engagement about 4x | Daily Rush ride (a new reason to open the game each day), star milestones to collect |
| Rollercoaster Rush / 3D Rollercoaster Rush | You control the speed: tap to go faster, slow down for turns or you derail; many short levels with stars | **Rush mode**: boost and brake, wipeouts in hard turns, 3 stars per ride |
| Theme Park Tycoon 2 (Roblox) | Very easy building, ratings, social play | Kept building out of the way: My Park, Build and Sketch it stay on the front screen, the rest goes under More |
| Planet Coaster | Creativity, sharing, career scenarios with goals | Clear goals (star targets) on every ride already in the game |

**Why Rush first.** Jake's point was that riding gets boring because you only watch. Rush turns every one of the 26 rides
into a short skill level with a goal, a best time to beat and a reason to replay, with no new rides or server work.
It also reuses the game's own physics, so it feels like the same coasters.

**Ideas for later** (not built, need decisions): weekly Rush leaderboard (needs a new database table, so it needs
Jake's yes), ghost train of your best run, Rush on your own built coasters, seasonal events.

Sources:
- https://www.slideshare.net/slideshow/case-study-introducing-liveops-and-f2p-to-traditional-game-mechanics-in-roller-coaster-tycoon-touch-sylvain-constantin/79828544
- https://www.netflix.com/tudum/articles/rollercoaster-tycoon-touch-mobile-game-guide
- https://www.pocketgamer.com/rollercoaster-rush/review/
- https://www.crazygames.com/dk/game/roller-coaster-rush
- https://www.sportskeeda.com/roblox-news/theme-park-tycoon-2-a-beginner-s-guide
- https://www.pcgamer.com/planet-coaster-review/

---

## 10.11.0 test results (Dec 4, 2026)

Run in a headless Chromium with software rendering (SwiftShader, about 1-2 fps, slower than any real device),
network blocked except a local copy of three.js, and a fake cloud. Scripts are in `tests/`, pictures in `tests/screenshots/`.

**Passed**
- Both page scripts parse; the admin loader is byte-identical to 10.10.9; no admin words added (10.10.9's own checks).
- Rush profile on **all 26 rides**: each finishes a lap, a normal-speed lap never wipes out, a perfect driver never wipes
  out and is faster than normal on every ride, and holding Boost the whole lap wipes out 3 to 18 times (so the gates matter).
  ★★★ target is always slower than the perfect driver and faster than normal.
- Live run, desktop 1366×768 Low: a test driver using real key presses finished Looping Adventure in 17.47 s with
  3 stars, 0 wipeouts, +210 coins / +270 XP, best time and splits saved.
- Live run, phone 390×844 Low: holding Boost the whole way → 3 wipeouts, 22.72 s, 1 star, +30 coins.
- Space during a run boosts instead of pausing (this was a real bug found in testing and fixed).
- Chromebook-like 1366×768 Medium and phone 390×844 Low: no console errors; light riders used (8 built, 0 full);
  the daily reward popup never opened while the train was out on the track.
- Old saves: a 10.0 streak save and 7.x progress load; a broken 10.11 Rush save (bad stars, negative time, junk keys)
  is cleaned on load without errors.
- Title screen on desktop and phone: the three main cards, four everyday cards and More ▾.

**Not tested**
- A real iPhone, iPad or Chromebook (no device here). Please try Rush on your Chromebook and phone after publishing.
- Frame rate on real hardware (the test browser has no GPU).
- The daily reward popup appearing at the station after a full lap (the test browser was too slow to finish a lap in time).
