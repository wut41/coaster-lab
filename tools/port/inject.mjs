#!/usr/bin/env node
// Coaster Lab: put the Generator Arena modules (04_genx.js, new 05_tune.js, new 30_gen.js, 32_pace.js, later 33-37) into an
// ALREADY BUILT single-file page of the 10.x line (for example the 10.33.1 game), without needing that line's sources.
//
//   node tools/port/inject.mjs <built-page.html> <out.html>
//
// Safety, same spirit as build.mjs `patch`:
//  * the page must contain the 10.1 generator modules EXACTLY as shipped (checked by SHA-256 of the module text). If a newer
//    build changed the generator, this stops and says which module differs; it never guesses.
//  * the input file is never modified; the result goes to a new file name.
//  * idempotent: a page that already has the arena banner is refused with a clear message (no double injection).
//  * only text is moved around: nothing is downloaded, no network, no API.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const [inp, out] = process.argv.slice(2);
if (!inp || !out) { console.error('usage: node tools/port/inject.mjs <built-page.html> <out.html>'); process.exit(2) }
if (path.resolve(inp) === path.resolve(out)) { console.error('refusing to overwrite the input: choose a new output name'); process.exit(2) }
// the 10.1 text of the two generator modules the arena replaces (copied from git f449fcd into tools/port/original/)
const ORIGINAL = f => fs.readFileSync(path.join(ROOT, 'tools', 'port', 'original', f), 'utf8').trim();
const JS = f => fs.readFileSync(path.join(ROOT, 'src', 'v10', 'js', f), 'utf8').trim();
// which extra modules to add, and the banner after which each goes (file order of build.mjs)
const ADD = fs.readdirSync(path.join(ROOT, 'src', 'v10', 'js')).filter(f => /^(04_genx|32_pace|3[3-9]_gen_[a-z_]+)\.js$/.test(f)).sort();
let html = fs.readFileSync(inp, 'utf8');
if (html.includes('// ---- [04_genx.js]')) { console.error('this page already contains the Generator Arena (04_genx.js banner found): nothing to do'); process.exit(3) }
const banner = f => `// ---- [${f}]\n`;
const count = (h, s) => h.split(s).length - 1;
function segment(f) { // the embedded module: it must START with the exact 10.1 text (later lines of a newer build may follow it under the same banner)
  const b = banner(f); if (count(html, b) !== 1) throw new Error(`module ${f}: expected exactly 1 banner in the page, found ${count(html, b)}`);
  const orig = ORIGINAL(f), start = html.indexOf(b) + b.length, at = html.indexOf(orig, start);
  if (at !== start) throw new Error(`module ${f} in this page does not start with the 10.1 generator text. A newer or different generator: port by hand, do not force.`);
  if (count(html, orig) !== 1) throw new Error(`module ${f}: the 10.1 text appears ${count(html, orig)} times (expected 1)`);
  return { i: start - b.length, end: start + orig.length };
}
const edits = [];
for (const f of ['05_tune.js', '30_gen.js']) edits.push({ f, s: segment(f) });
// apply from the end of the file to the start so earlier offsets stay valid
const plan = [];
const tune = edits[0].s, gen = edits[1].s;
plan.push({ at: tune.i, del: tune.end - tune.i, ins: banner('04_genx.js') + JS('04_genx.js') + '\n' + banner('05_tune.js') + JS('05_tune.js') });
plan.push({ at: gen.i, del: gen.end - gen.i, ins: banner('30_gen.js') + JS('30_gen.js') });
// the new modules go right before the 35_sound banner (after 31_art), where 32_pace.js sorts in build.mjs
const snd = banner('35_sound.js'); if (count(html, snd) !== 1) throw new Error('35_sound.js banner not found exactly once: cannot place the new modules');
plan.push({ at: html.indexOf(snd), del: 0, ins: ADD.filter(f => f !== '04_genx.js').map(f => banner(f) + JS(f) + '\n').join('') });
// the 10.30 line re-defines tuneMutate10 later (bigger slider ranges): give that copy the same plug-in hook, if it is there exactly once
{ const SIG = 'tuneMutate10 = function (D_, R, amt, hot, lock) {\n  const C = clone(D_), els = C.els, n = 1 + Math.floor(R() * 2.6);', n = count(html, SIG);
  if (n > 1) throw new Error('tuneMutate10 override found ' + n + ' times (expected 0 or 1)');
  if (n === 1) { const m = /function tuneMutate10\(D_, R, amt, hot, lock\) \{\n(  \/\/ 10\.2:[^\n]*\n[^\n]*\n)/.exec(JS('05_tune.js')); if (!m) throw new Error('hook text not found in 05_tune.js');
    plan.push({ at: html.indexOf(SIG) + SIG.indexOf('\n') + 1, del: 0, ins: m[1] }); console.log('also patched the 10.30 tuneMutate10 override') } }
for (const p of plan.sort((a, b) => b.at - a.at)) html = html.slice(0, p.at) + p.ins + html.slice(p.at + p.del);
fs.writeFileSync(out, html);
console.log(`injected ${ADD.join(', ')} + new 05_tune.js + new 30_gen.js into ${path.basename(inp)} -> ${out} (${(fs.statSync(out).size / 1048576).toFixed(2)} MB). Input untouched.`);
