#!/usr/bin/env node
// Coaster Lab: add the new arcade games (src/arcade/34_arcade_games.js: Track Doodle, Track Connect, Coaster 2048) to an
// ALREADY BUILT 10.28+ page that has the Vault mini-game engine (g28Def / GAMES28).
//
//   node tools/port/inject-arcade.mjs <built-page.html> <out.html>
//
// Same safety style as inject.mjs: asserted exact-match anchors, never edits the input, refuses to inject twice, no network.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const [inp, out] = process.argv.slice(2);
if (!inp || !out) { console.error('usage: node tools/port/inject-arcade.mjs <built-page.html> <out.html>'); process.exit(2) }
if (path.resolve(inp) === path.resolve(out)) { console.error('refusing to overwrite the input: choose a new output name'); process.exit(2) }
let html = fs.readFileSync(inp, 'utf8');
const BANNER = '// ---- [1340] new arcade games: Track Doodle, Track Connect, Coaster 2048\n';
if (html.includes(BANNER)) { console.error('this page already has the new arcade games: nothing to do'); process.exit(3) }
const count = (h, s) => h.split(s).length - 1;
// every helper the games use must already exist exactly once in the page (otherwise this is not the Vault engine we expect)
for (const need of ['const GAMES28 = [];', 'const g28Def = (', 'const g28Sky = (', 'function g28RR(', 'function g28Txt(', 'function g28Emo(', 'const g28Pop = (', 'const g31Glow = (', 'const g31NoGlow = ']) {
  const n = count(html, need); if (n !== 1) throw new Error(`expected "${need}" exactly once in the page, found ${n}: not the Vault engine this tool knows`);
}
// the games go in just before the last block of 10.31 game code, so that all of the engine is already defined above them
const ANCHOR = '// ---- [1310] the "Are you Asher N?" question now waits for the Vault';
if (count(html, ANCHOR) !== 1) throw new Error('anchor line not found exactly once: cannot place the new games');
const code = fs.readFileSync(path.join(ROOT, 'src', 'arcade', '34_arcade_games.js'), 'utf8').trim();
html = html.replace(ANCHOR, () => BANNER + code + '\n\n' + ANCHOR);
fs.writeFileSync(out, html);
console.log(`added 3 arcade games to ${path.basename(inp)} -> ${out} (${(fs.statSync(out).size / 1048576).toFixed(2)} MB). Input untouched.`);
