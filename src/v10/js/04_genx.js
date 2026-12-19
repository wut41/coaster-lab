// ---- 10.2 GENERATOR EXTENSION POINTS (the "plug sockets" of the 🎲 Generate system)
// Why this exists: several people / AIs improve the generator at the same time. If they all edited 30_gen.js and 05_tune.js
// they would overwrite each other. Instead each one writes its own new file (33_..., 34_..., ...) and PLUGS IN here.
// Every socket is empty (or off) by default, so a build with no plug-ins behaves exactly like 10.1.
//   grammar    { styleKey: (R, k) => els }      a new coaster style (R = seeded random 0..1, k = size factor, els = list of ['type', {params}]).
//                                              Also add a chip to GSTY10 (before 'any'), a goal to GGOAL10 and list the key in anyStyles.
//   terms      [ (r, st, EL, goal) => penalty ]  extra scoring terms for the tuner. r = inspect() result, st = statsOf, EL = elementsOf.
//                                              Return 0 for "fine", bigger for "worse". Must be fast (it runs hundreds of times).
//   mutators   [ (D, R, info) => D' | null ]     structural moves for the tuner (insert / delete / swap pieces). Must return a NEW design
//                                              (clone), keep els[0] the station, and respect info.lock. Used only when mutP > 0.
//   mutP       chance (0..1) per tuner step that one mutator is tried instead of the normal number nudge. 0 = never.
//   rank       [ (results) => results ]          last step of Generate: re-sort / filter / dedupe the coasters shown (each has D, m, style, warn, seed).
//   html       [ () => htmlString ]              extra HTML shown at the bottom of the Generate tab (listen for your own clicks on #b8Lib / b8).
//   userGoal   extra goal numbers merged over the style's goal for the next Generate (prompt box, coach...). null = none.
//   anyStyles  null, or an array of style keys "Surprise me" may pick from (default: the six built-in styles).
const GENX10 = { grammar: {}, terms: [], mutators: [], mutP: 0, rank: [], html: [], userGoal: null, anyStyles: null };
DBG10.GENX = GENX10;// test hook only: lets the tests (and the other AIs' test files) plug into the sockets
DBG10.genx = () => ({ grammar: Object.keys(GENX10.grammar), terms: GENX10.terms.length, mutators: GENX10.mutators.length, mutP: GENX10.mutP, rank: GENX10.rank.length, html: GENX10.html.length, userGoal: GENX10.userGoal, anyStyles: GENX10.anyStyles });
