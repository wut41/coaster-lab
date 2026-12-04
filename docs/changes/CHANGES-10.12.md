# Coaster Sandbox 10.12.0 (Dec 4, 2026)

Built on 10.11.0 (Rush mode). Theme: easier to get into, more reasons to replay. Old saves load as before; new data is
stored under `coasterlab.v1120.*`.

## Track builder: easier
- **✨ Quick start** (new button in the builder's top bar, and shown the first time you open the builder):
  - **🎲 Make one for me**: pick a style (Family, Looper, Launch, Hyper, Twister, Surprise me) and a size, and the game
    builds and safety-checks a few coasters (about 12 s on a laptop), then you pick one.
  - **📐 Start from a classic**: Family Coaster, Classic Looper, Launch Rocket, Hyper Hills and more.
  - Or ✍️ Draw it myself, 🧱 Piece by piece, or keep the current track. Undo always goes back.
- **Builder coach**: a small card with three steps (Make a track → Test ride it → Rush it for a ★) and one button for
  the next step. It can be closed, and it never comes back once closed.
- **⚡ Rush it** button in the builder's top bar.

## Rush: more replay
- **Rush your own coaster**: stars and best times for the coasters you build (no coins or XP, so it can't be farmed).
  Changing the track makes it count as a new coaster. "🏗 Back to building" on the result card.
- **👻 Ghost**: your best run is saved and races you as a see-through train, with a live ahead/behind timer. Works on
  every Rush ride. The 👻 button turns it off.

## My Park: easier
- **Goal tracker**: the current career goal is always on screen ("Goal 3 of 14"), with a plain-words hint, a progress
  bar, the prize and a **Show me** button that opens the right menu or flies to the right ride. It can be minimised,
  and it hides during ride POV, the day summary and the Office.

## Low-end devices
- Low quality now turns off edge smoothing (multisampling), which weak graphics chips pay the most for (takes full
  effect from the next start after picking Low).
- Smooth mode has one more last step (drawing at 0.7×, no shadows) for very weak computers. It only runs after every
  other step and only below 50 frames a second, so High and faster devices look the same as before.

## Fixes found while testing
- Rush ghost now loads on Retry, not only when you open a ride.
- Quick start "classics" list showed only four classics; it now also offers Twister (and the inverted coaster when it is available).
- Coach card moved to the left on computers so achievement pop-ups don't cover it.
