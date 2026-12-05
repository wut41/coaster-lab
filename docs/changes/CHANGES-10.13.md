# Coaster Sandbox 10.13.0

Built on 10.12.0. Old saves keep loading, and all new data is saved under `coasterlab.v1130.*`.

## The home screen (the "dashboard")

The home screen now has a player panel. On computers it sits on the right, next to the menu. On phones it sits under the tagline, with the quest list folded so Ride now stays near the top.

- **Your level:** a level ring, your title and an XP bar.
- **Your coins:** shown with a big 🛍 Coin Shop button. A red dot appears when you can afford something new, and otherwise it says how many coins you still need for the next item.
- **Today's quests:** the 3 daily quests with progress bars and a Claim button right there.
- **Bonus chest:** claim all 3 dailies to open a chest worth 🪙75 plus 120 XP. Every day in a row adds 🪙25, up to 🪙225 on day 7. This is the quest streak.
- **Countdowns:** time until new dailies, and the weekly progress with time until the weekly reset.

## The Coin Shop

- **Tabs:** 🔥 Deals, 🚃 Trains, ✨ Effects, 🏞 Park, 👻 Rush and 🏷 Titles.
- **Daily deals:** 3 deals a day at 30% off. They are picked once a day from things you don't own yet.
- **New train looks (8):** Candy Pop 450, Retro Woodie 800, Emerald Express 1,200, Chrome Phantom 1,800, Midnight Aurora 2,600, Lava Core 3,600, Ice Crystal 4,800 and Diamond Elite 7,500. The bigger ones need a level first (3 up to 12), so there is always something to work toward.
- **Rush ghost colours (3):** Golden, Ember and Violet.
- **Buyable titles (3):** Coin Collector, High Roller and Coaster Royalty (9,000).
- **The old rewards** (Neon, Luxury and Dragon Gold skins, effects, palettes, park decorations) are all in the shop too.
- **Buying:** two taps (Buy, then Confirm), then "Use it" puts the item on right away. Train Studio's buy button follows the same prices and level rules.
- **Shortcut:** the ⭐ Challenges window has an "Open the Coin Shop" button.

## Quests

- **New Rush quests:** finish Rush runs, earn Rush stars, get ★★★, beat your own ghost and Rush a coaster you built. They join the daily and weekly lists.
- **Update day:** today's and this week's quests don't change when 10.13 arrives, so nobody loses progress.

## Fair economy

- **Where coins live:** coins are earned only by playing (laps, Rush, track coins, quests, chest, park days) and stay on the device. They only buy looks, so they can't be traded or cashed out.
- **Shared wallet:** a wallet shared between devices, or anything tradeable, needs a server-checked database table. That needs Jake's yes and has not been made.

## Bug fixes

- **Rush inside My Park:** the check that should stop it looked for My Park from the wrong place in the code, so it never worked. Rush now says "Leave My Park first". The Disaster Mode check had the same fault and is fixed too.
- **Replay quest:** "Watch a cinematic replay" showed "0 / 0" with a broken progress bar. It is now "0 / 1".
- **Tampered titles:** a bought title only shows if it was really bought.

## Not changed

- **Admin hook:** the admin hook and loader scripts are byte-identical to 10.10.9.
- **High quality:** looks the same as in 10.12.
