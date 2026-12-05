# Coaster Sandbox 10.14.0: My Park builder 2.0

Built on 10.13.0. Old saves keep loading. Parks still save the same way; new settings (brush, map layer) live under `coasterlab.v1140.*`. Nothing new goes to a server.

## New building tools in My Park

- **🛤 Connect with a path:** a ride, shop or restroom with no path gets one big button on its card: "Connect with a path · $84". It lays the shortest path to your paths, over land you own, and joins where your paths are closest. If there is no free way it says so. One Undo takes it back.
- **🌡 Needs map** (new side button): colours every path tile green, yellow, orange or red by how far it is from food, drinks, restrooms, benches or bins, or by how pretty it is. One line says what is wrong ("7 path tiles are a long walk from a food stall"). **📍 Show me** flies to the worst spot and **＋ Restrooms there** picks the right thing and puts it right beside that path, ready to build.
- **🖌 Scenery brush** (first card in Scenery): drag to plant a forest, garden, tropical patch, rocks or candy land. Sizes S, M and L. "Keep path edges free" (on by default) leaves room for stalls. A green/red preview shows where it will plant. One Undo takes back a whole stroke.
- **🧩 Quick builds** (first card in Shops): six ready-made corners with their own path: Snack stop, Rest stop, Treat corner, Food court, Garden plaza and Shady rest. Each shows a tiny picture of its layout and the full price. Blue tiles are its path, and the bar says whether that path joins yours. Stalls face the path. R or ↻ turns it. One Undo takes back the whole set.
- **⭐ Premium scenery:** Golden Fountain, Neon Sign, Rainbow Arch, Coaster Trophy and Crystal Tree. You buy them with coins in a new **🏗 My Park** tab of the Coin Shop, then place them in your park. They give much more beauty than normal scenery. Coins earned riding and racing now make your park special too.

## My Park quests

New daily and weekly quests: build things in My Park, welcome visitors, finish park days, place a Quick build and connect a ride to your paths. A brush stroke counts every piece it plants. Today's and this week's quests don't change on the day 10.14 arrives (same rule as 10.13), so nobody loses progress. The new ones join from tomorrow, and the weekly ones from next week.

## Fixes and polish

- **Phones:** the build bar scrolls sideways instead of cutting off buttons on narrow phones.
- **Scenery themes:** the theme chips (All, Classic, Western, Space, Jungle) now sit in one tidy row on every screen, instead of wrapping into a messy column.
- **Undo:** Undo now names bulk steps ("Undo: Snack stop", "7 scenery pieces").

## Not changed

The admin hook and loader scripts are byte-identical to 10.10.9. There are no new network calls, database tables, keys or prices in real money.
