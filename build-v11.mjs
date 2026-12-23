// Adds the 11.1 Coaster Intelligence (src/v11/ci3_*.js) and the 11.1.1 security fixes (src/v11/security_patches.mjs) to an unpacked 11.0.0 deploy folder and writes a new deploy folder.
//   node build-v11.mjs <unpacked 11.0.0 folder> <new output folder>
// The input is never changed. It stops if a marker it needs is missing, or if the input already has the add-on.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { PATCHES, HEADER_PATCHES, HEADERS_ADD, patch } from './src/v11/security_patches.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), [src, out] = process.argv.slice(2), OLD = '11.0.0', NEW = '11.1.2';
const die = m => { console.error('build-v11: ' + m); process.exit(1) };
if (!src || !out) die('usage: node build-v11.mjs <unpacked 11.0.0 folder> <output folder>');
if (path.resolve(src) === path.resolve(out)) die('the output folder must not be the input folder');
let h = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
if (h.includes('COASTER INTELLIGENCE 3')) die('this build already has Coaster Intelligence 3');
const MARK = '\n// ---- [1332] COASTER SANDBOX 10.33.2 MORE ARCADE GAMES + DEV ROOM TEMPLATES\n';
if (h.split(MARK).length !== 2) die('the place to insert the add-on was not found exactly once');
const dir = path.join(HERE, 'src', 'v11'), js = fs.readdirSync(dir).filter(f => /^ci3_\d_\w+\.js$/.test(f)).sort().map(f => fs.readFileSync(path.join(dir, f), 'utf8').trim()).join('\n');
if (/<\/script/i.test(js + PATCHES.map(p => p[2]).join(''))) die('the add-on contains a closing script tag');
h = patch(h, PATCHES, die); const hd = patch(fs.readFileSync(path.join(src, '_headers'), 'utf8'), HEADER_PATCHES, die).trimEnd() + '\n' + HEADERS_ADD;
const n = h.split(OLD).length - 1; if (!n) die('version ' + OLD + ' not found');
h = h.split(OLD).join(NEW).replace(MARK, () => '\n' + js + '\n\n' + MARK);
fs.mkdirSync(out, { recursive: true }); fs.cpSync(src, out, { recursive: true }); fs.writeFileSync(path.join(out, 'index.html'), h); fs.writeFileSync(path.join(out, '_headers'), hd);
console.log(`built ${path.join(out, 'index.html')}: ${NEW}, +${(js.length / 1024).toFixed(0)} KB, version text updated in ${n} places`);
