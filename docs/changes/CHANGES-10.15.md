# Coaster Sandbox 10.15.0: My Park looks finished, and a coach that teaches by doing

Built on 10.14.0. Old saves keep loading. Coach progress is saved per park under `coasterlab.v1150.*`. Nothing new goes to a server.

## New 3D models

- **Every shop and facility has its own building** (before, all six shared one plain box):
  - Burger Bar: red and white striped awning, serving window with mini burgers, stools, a menu board and a giant burger on the roof.
  - Drinks Stand: a round kiosk with a striped roof, string lights, a cooler, an umbrella table and a giant cup with a straw.
  - Ice Cream Cart: wheels, freezer lids, a striped parasol and a giant two-scoop cone.
  - Souvenir Shop: a little house with a purple roof, a window full of toys and a bunch of balloons.
  - Restrooms: blue and pink doors with signs, a vent, a solar panel and hedges.
  - Info & First Aid: a six-sided kiosk with a big blue "i" ball, a first aid sign and a park map.
- **New scenery:** trees with several canopy blobs (each tree is a bit different), fuller bushes with flowers, flower beds with a stone border, wooden benches with iron sides, Victorian lamps with flower baskets, slatted bins and a three-tier fountain with water jets.
- **Carousel** horses now have heads, legs, tails and saddles, and the canopy has a ring of lights.
- **Holiday snow** settles on roofs and trees but leaves the striped canopies, giant food and balloons in colour.

## Builder polish

- **See it before you build it:** while placing, a see-through copy of the real model follows the cursor (red when it doesn't fit).
- **Shops face the path:** a stall turns itself so its counter opens onto the path beside it. Turn it by hand with R or ↻ and it stays how you set it.

## 🎓 Park Coach (new My Park tutorial)

A brand-new My Park starts with the coach. It has 7 steps: build a ride, join it to a path, a Burger Bar, a Drinks Stand, Restrooms, 3 pieces of scenery, then speed up time until a visitor rides.

- A glowing ring and a 👆 point at the exact button to press next.
- A green ring on the ground marks a good free spot beside a path. **📍 Use the ring** moves the model there.
- Each step is checked against the real park, so it moves on by itself when you've done it.
- Finishing pays **$1,000**.
- **Skip tutorial**, or shrink the coach to one line. The new 🎓 Coach side button restarts it.

**Mistake spotter** (always on in My Park, also after the tutorial). It explains in plain words and offers a one-tap fix for:

- a ride or stall with no path ("🛤 Connect it" / "Show me")
- a path that doesn't reach the entrance
- trying to build on land you don't own ("🏞 Buy land")
- not enough money, or something still locked
- something in the way
- money running low ("🏢 Open Office")
- hungry, thirsty or restroom-hunting visitors with no stall joined to a path ("Place one")

## Speed on low-end devices

- Each model is merged into at most 3 meshes, and shop signs share one texture per shop type.
- On Low quality, round parts use about half the segments.
- Measured with all six shops, four rides and the scenery in view:

| Quality | Triangles (10.14 → 10.15) | Draw calls (10.14 → 10.15) |
|---|---|---|
| Low | 100,107 → 85,581 (15% fewer) | 101 → 105 |
| High | 1,446,560 → 1,429,932 | 263 → 285 |

## Not changed

The admin hook and loader scripts are byte-identical to 10.10.9. There are no new network calls, database tables, keys or real-money prices.
