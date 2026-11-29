// Coaster Playground Hub: turn an archived build into its sandboxed archive copy.
//
// The original file is never changed. The archive copy differs from it in exactly three ways:
//   1. the build's own Content-Security-Policy meta tag (10.x builds carry one that allows Supabase) is replaced by the
//      archive policy below, which allows no live service at all;
//   2. the sandbox shim (hub/archive/shim/sandbox-shim.js) is inlined as the first script in <head>;
//   3. the three.js import map gets the Subresource Integrity hash that the newer builds already carry, so older builds
//      load exactly the same verified three.js file.
// Everything else is byte for byte the original. The manifest records the hash of both files.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ROOT } from './browser.mjs';

export const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
export const THREE_SRI = 'sha384-61S/Nu32S3E5+n+KpCOTb2eRYps6fVKm+9Gz1QBvSePFthb46f063Aa/qe/lykFZ';

// Hosts an archived build may still load from. None of them is a live service of the game: three.js (pinned with SRI),
// the Google font files the builds style themselves with, and the public CDN that hosts the 10.x trailer poster/video.
export const ARCHIVE_CSP = [
  "default-src 'none'",
  `script-src 'unsafe-inline' ${THREE_URL}`,
  "script-src-attr 'none'",
  "style-src 'unsafe-inline' https://fonts.googleapis.com",
  'font-src https://fonts.gstatic.com data:',
  'img-src data: blob: https://d2ol7oe51mr4n9.cloudfront.net',
  'media-src data: blob: https://d2ol7oe51mr4n9.cloudfront.net',
  `connect-src ${THREE_URL} data: blob:`,
  "object-src 'none'",
  "frame-src 'none'",
  "worker-src 'none'",
  "manifest-src 'none'",
  "base-uri 'none'",
  "form-action 'none'"
].join('; ');

export const SHIM_PATH = path.join(ROOT, 'hub/archive/shim/sandbox-shim.js');
export const SANITIZER_VERSION = 1;

export const sha256 = buf => crypto.createHash('sha256').update(buf).digest('hex');

export function sanitize(html) {
  const shim = fs.readFileSync(SHIM_PATH, 'utf8');
  if (/<\/script/i.test(shim)) throw new Error('shim must not contain a closing script tag');
  let out = html.replace(/<meta[^>]+http-equiv=["']?Content-Security-Policy["']?[^>]*>\s*/gi, '');
  const notes = [];
  if (out.length !== html.length) notes.push('replaced the build\'s own CSP');
  // add SRI to the three.js import map when the build does not pin it already
  out = out.replace(/<script type="importmap">([\s\S]*?)<\/script>/, (m, body) => {
    try {
      const map = JSON.parse(body);
      if (!map.imports || map.imports.three !== THREE_URL) return m;
      map.integrity = map.integrity || {};
      if (map.integrity[THREE_URL] !== THREE_SRI) { map.integrity[THREE_URL] = THREE_SRI; notes.push('pinned three.js with SRI'); }
      return `<script type="importmap">${JSON.stringify(map)}</script>`;
    } catch (e) { return m; }
  });
  const head = `<meta http-equiv="Content-Security-Policy" content="${ARCHIVE_CSP}">\n<meta name="referrer" content="no-referrer">\n<script>/* coaster-lab-archive-shim v${SANITIZER_VERSION} */\n${shim}</script>\n`;
  const at = out.search(/<head[^>]*>/i);
  if (at < 0) throw new Error('build has no <head>');
  const end = out.indexOf('>', at) + 1;
  out = out.slice(0, end) + '\n' + head + out.slice(end);
  // no script, style or importmap may run before the policy and the shim
  const firstScript = out.search(/<script/i);
  if (out.indexOf('coaster-lab-archive-shim') < firstScript || firstScript < out.indexOf('Content-Security-Policy')) throw new Error('shim is not first');
  return { html: out, notes };
}

// facts about a build that the Time Machine shows
export function measure(raw) {
  const s = raw.toString('utf8');
  const lines = s.split('\n').length;
  const scriptChars = [...s.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].reduce((n, m) => n + m[1].length, 0);
  const styleChars = [...s.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].reduce((n, m) => n + m[1].length, 0);
  const uses = {
    three: s.includes('three@0.160.0'),
    supabase: /supabase\.co/.test(s),
    googleFonts: s.includes('fonts.googleapis.com'),
    cdnMedia: s.includes('cloudfront.net')
  };
  const title = (s.match(/<title>([^<]*)<\/title>/i) || [])[1] || null;
  return { bytes: raw.length, lines, scriptChars, styleChars, otherChars: s.length - scriptChars - styleChars, title, uses };
}
