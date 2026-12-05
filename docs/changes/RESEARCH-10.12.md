# What other coaster games do to keep people playing (updated Dec 4, 2026, for 10.12)

10.11 added Rush mode (boost and brake, stars, best times, Daily Rush). 10.12 goes after the other two problems Jake named:
the track builder and My Park feel too complicated for a lot of players, and riding alone gets boring.

| Game | What they do | What we made our own version of |
|---|---|---|
| Planet Coaster 2 | Ready-made coaster **blueprints** you can drop in and then adjust, so beginners fill a park fast instead of building every piece | **✨ Quick start** in the builder: "Make one for me" (pick a style and size, the game builds and safety-checks 3 coasters in about 12 s, you pick one) or "Start from a classic". Every piece can still be changed, and Undo goes back |
| Planet Coaster 2 / Parkitect | **Career mode with guided objectives** is the recommended way in, because the sandbox tools overwhelm new players | **My Park goal tracker**: the current goal is always on screen with a plain-words hint, a progress bar and a **Show me** button that opens the right menu or flies the camera to the right ride |
| Trackmania (and most racing games) | A **ghost** of your best run races you, so you can see exactly where you lose time and want "one more go" | **👻 Rush ghost**: your best Rush run is saved and races you next time, with a live "👻 −0.42 s" ahead/behind timer. One tap turns it off |
| Trackmania / build-to-race games | The thing you build is the level you race | **⚡ Rush it** on your own coaster: Rush any coaster you built, with stars, best times and a ghost (no coins, so it can't be farmed). Changing the track makes it a new coaster |
| RollerCoaster Tycoon Touch | Short sessions with clear next steps and rewards | **Builder coach**: three steps (Make a track → Test ride it → Rush it for a ★) with one button for the next step, and confetti at the end |

**Why these.** They all reuse what the game already had (the coaster generator, the templates, the My Park goals, Rush
physics), so they are polished and work offline with no new server, database or money. Together they make a loop:
build a coaster in seconds → ride it → race it → beat your ghost → tweak the track → race again.

**Ideas for later** (not built, need Jake's decisions): weekly Rush leaderboard and sharing ghosts with friends (both need
a new database table, so they need his yes), seasonal events, sharing your coaster's Rush time with its code.

Sources:
- https://planetcoaster.com/player-guides/blueprints
- https://kotaku.com/planet-coaster-2-pathing-weather-beginner-tips-1851695155
- https://store.steampowered.com/app/453090/Parkitect/
- https://doc.trackmania.com/play/watch-replays
- https://TVTropes.org/pmwiki/pmwiki.php/Main/RacingGhost
- https://www.netflix.com/tudum/articles/rollercoaster-tycoon-touch-mobile-game-guide
