// Serves a built site to Playwright as https://<host>/ by routing requests, applying the site's _headers file the
// way Netlify does (every matching block adds its headers, later blocks win). No port is opened.
import fs from 'node:fs';
import path from 'node:path';
import { threeModule } from './browser.mjs';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.txt': 'text/plain', '.ico': 'image/x-icon' };

export function parseHeaders(file) {
  if (!fs.existsSync(file)) return [];
  const blocks = []; let cur = null;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (!/^\s/.test(line)) { cur = { pattern: line.trim(), headers: {} }; blocks.push(cur); continue; }
    const i = line.indexOf(':'); if (cur && i > 0) cur.headers[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return blocks;
}
const match = (pattern, p) => new RegExp('^' + pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$').test(p);

export async function serveSite(context, { dir, origin = 'https://hub.test', log = [] }) {
  const blocks = parseHeaders(path.join(dir, '_headers'));
  const three = threeModule();
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.href.startsWith('https://cdn.jsdelivr.net/npm/three@0.160.0/')) return route.fulfill({ status: 200, contentType: 'text/javascript', body: three, headers: { 'access-control-allow-origin': '*' } });
    if (url.origin !== origin) { log.push(url.href); return route.abort(); }
    let p = decodeURIComponent(url.pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(dir, p);
    if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: 'not found' });
    const headers = {};
    for (const b of blocks) if (match(b.pattern, p) || match(b.pattern, url.pathname)) Object.assign(headers, b.headers);
    return route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f), headers });
  });
}
