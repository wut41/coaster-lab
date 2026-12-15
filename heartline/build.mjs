// Stitches src/ into ONE self-contained HTML file: heartline.html
// No dependencies, no network, no minifier — the output stays readable.
import { readFileSync, writeFileSync } from 'node:fs';
const here = (p) => new URL(p, import.meta.url);
const ORDER = ['math.js', 'designer.js', 'scene.js', 'gl.js', 'audio.js', 'app.js'];
const js = ORDER.map((f) => `/* ===== ${f} ===== */\n` + readFileSync(here(`src/${f}`), 'utf8')).join('\n');
if (/<\/script/i.test(js)) throw new Error('a source file contains </script>');
const css = readFileSync(here('src/style.css'), 'utf8');
let html = readFileSync(here('src/index.html'), 'utf8');
html = html.replace('/*__CSS__*/', () => css).replace('/*__JS__*/', () => js);
writeFileSync(here('heartline.html'), html);
const lines = js.split('\n').length + css.split('\n').length;
console.log(`heartline.html · ${(html.length / 1024).toFixed(1)} KB · ${lines} lines of hand-written JS + CSS`);
