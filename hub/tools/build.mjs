#!/usr/bin/env node
// Coaster Playground Hub: build one of the four sites into hub/dist/<site>/.
//
//   node hub/tools/build.mjs --site hub|archive|status|admin [--out dir]
//
// No dependencies beyond Node 20. The Hub is plain HTML, CSS and ES modules, so the build only copies files, turns the
// content and generated data into JSON the pages read, writes the archive manifest and the sandboxed archive copies,
// and writes Netlify's _headers / _redirects. Every origin comes from the environment (see docs/hub/DEPLOYMENT.md);
// nothing about the final domain is hard-coded.
//
// Environment (all optional):
//   HUB_SITE_URL          the Hub's public URL, used for canonical links and the sitemap
//   HUB_ARCHIVE_ORIGIN    origin that serves archived builds (for example https://archive.example). When unset the
//                         Hub serves them itself from /archive/builds/ (still sandboxed; a separate origin is stronger)
//   HUB_STATUS_URL, HUB_ADMIN_URL, HUB_GAME_URL   links shown in the Hub when set
//   HUB_SOURCE_DIRS, HUB_PROJECT_FILES, HUB_SOURCE_REFS   extra places to find archived builds (see lib/sources.mjs)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT } from './lib/browser.mjs';
import { sanitize, measure, sha256, ARCHIVE_CSP, SANITIZER_VERSION } from './lib/sanitize.mjs';
import { loadSources, resolveVariant, sourceCommit } from './lib/sources.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const SITE = arg('site', 'hub');
if (!['hub', 'archive', 'status', 'admin'].includes(SITE)) throw new Error('unknown site ' + SITE);
const HUB = path.join(ROOT, 'hub');
const OUT = path.resolve(arg('out', path.join(HUB, 'dist', SITE)));
const env = k => (process.env[k] || '').trim().replace(/\/+$/, '');
const cfg = {
  siteUrl: env('HUB_SITE_URL') || null,
  archiveOrigin: env('HUB_ARCHIVE_ORIGIN') || null,
  statusUrl: env('HUB_STATUS_URL') || null,
  adminUrl: env('HUB_ADMIN_URL') || null,
  gameUrl: env('HUB_GAME_URL') || null
};
for (const [k, v] of Object.entries(cfg)) if (v && !/^https:\/\/[a-z0-9.-]+(:\d+)?(\/[^\s"'<>]*)?$/i.test(v)) throw new Error(`${k} must be an https URL`);

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const write = (rel, data) => { const p = path.join(OUT, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, typeof data === 'string' || Buffer.isBuffer(data) ? data : JSON.stringify(data)); };
const copyDir = (from, to) => { if (fs.existsSync(from)) fs.cpSync(from, path.join(OUT, to), { recursive: true }); };
const readJSON = p => JSON.parse(fs.readFileSync(path.join(HUB, p), 'utf8'));
const exists = p => fs.existsSync(path.join(HUB, p));

// ---------------------------------------------------------------- archive manifest
// One entry per archived file. A file is only "playable" when the copy built now is byte for byte the copy that passed
// validation (hub/archive/validation.json) and that validation passed every security check and drew the game.
function buildManifest({ emitCopies }) {
  const sources = loadSources();
  const validation = exists('archive/validation.json') ? readJSON('archive/validation.json').builds : {};
  const versions = [];
  for (const ver of sources.versions) {
    const variants = [];
    for (const v of ver.variants) {
      const found = resolveVariant(v);
      const val = validation[v.id];
      const entry = { id: v.id, label: v.label, path: v.path, home: v.home, note: v.note || null, status: 'not-imported', statusText: null };
      if (!found) {
        entry.statusText = `Not in this checkout yet. The file is on ${v.home}.`;
      } else {
        const raw = fs.readFileSync(found.file);
        const { html } = sanitize(raw.toString('utf8'));
        const sanitizedSha256 = sha256(Buffer.from(html));
        Object.assign(entry, {
          sourceSha256: sha256(raw), sanitizedSha256, facts: measure(raw),
          sourceCommit: v.path.startsWith('project-files/') ? null : sourceCommit(v.path),
          inRepo: found.inRepo
        });
        if (!val) { entry.status = 'pending-review'; entry.statusText = 'Waiting for its first security and compatibility check.'; }
        else if (val.sanitizedSha256 !== sanitizedSha256 || val.sanitizerVersion !== SANITIZER_VERSION) { entry.status = 'pending-review'; entry.statusText = 'The file changed since it was checked, so it waits for a new check.'; }
        else if (val.security.status !== 'passed') { entry.status = 'unavailable'; entry.statusText = 'Did not pass the security check, so it cannot be played here.'; }
        else if (val.compat.status === 'failed') { entry.status = 'unavailable'; entry.statusText = 'Does not start in the archive yet.'; }
        else {
          entry.status = 'playable';
          entry.statusText = val.compat.status === 'partial' ? 'Plays, with some errors that only show up in the archive.' : 'Plays in the archive, offline.';
          entry.src = cfg.archiveOrigin ? `${cfg.archiveOrigin}/builds/${v.id}.html` : `archive/builds/${v.id}.html`;
          if (emitCopies) write(`${SITE === 'archive' ? '' : 'archive/'}builds/${v.id}.html`, html);
        }
        if (val) {
          entry.validation = {
            at: val.validatedAt, environment: val.environment, security: val.security.status, checks: val.security.checks,
            blocked: val.security.blockedByShim, compat: val.compat.status, errors: val.compat.errorsOnlyInArchive || [],
            originalErrors: val.compat.errorsAlsoInOriginal || [], offlineNote: val.compat.offlineNote, perf: val.perf, capture: val.capture
          };
        }
      }
      variants.push(entry);
    }
    const { variants: _drop, ...rest } = ver;
    // Order on the timeline is the order of sources.json (oldest first), so version numbers like 10.10 never sort
    // before 10.2. The "sort" field in sources.json is kept only as a human hint.
    versions.push({ ...rest, sort: versions.length, variants });
  }
  return { generatedAt: new Date().toISOString(), sanitizerVersion: SANITIZER_VERSION, archiveCsp: ARCHIVE_CSP, archiveOrigin: cfg.archiveOrigin, eras: sources.eras, categories: sources.categories, versions };
}

// ---------------------------------------------------------------- changelog (CHANGELOG.md -> searchable entries)
const CAT_RULES = [
  ['security', /secur|harden|rls|privilege|secret|isolation|password|owner check/i],
  ['performance', /perform|fps|memory|leak|frame|hitch|faster|speed up/i],
  ['fix', /\bfix|crash|repair|bug|no longer|stuck|regression/i],
  ['design', /graphic|look|art|sky|shad|riders|colour|color|visual|terrain|tree|style|design|ui\b|holiday/i]
];
function parseChangelog() {
  const md = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
  const out = [];
  let cur = null, sub = null;
  const clean = s => s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/`([^`]+)`/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1').trim();
  for (const line of md.split('\n')) {
    let m;
    if ((m = line.match(/^## \[([^\]]+)\](.*)$/))) {
      cur = { version: m[1], title: clean(m[2].replace(/^\s*[—-]\s*/, '')), items: [] }; sub = null; out.push(cur);
    } else if ((m = line.match(/^## (.+)$/))) {
      cur = { version: clean(m[1]), title: '', items: [] }; sub = null; out.push(cur);
    } else if (cur && (m = line.match(/^### (.+)$/))) sub = clean(m[1]);
    else if (cur && (m = line.match(/^- (.+)$/))) cur.items.push({ text: m[1], group: sub });
    else if (cur && cur.items.length && /^\s{2,}\S/.test(line)) cur.items[cur.items.length - 1].text += ' ' + line.trim();
    else if (cur && line.trim() && !line.startsWith('#') && !cur.items.length) cur.intro = (cur.intro ? cur.intro + ' ' : '') + clean(line);
  }
  for (const e of out) for (const it of e.items) {
    const label = (it.text.match(/^\*\*([^*]+)\*\*:?\s*/) || [])[1] || null;
    it.label = label ? clean(label).replace(/:$/, '') : null;
    it.text = clean(label ? it.text.replace(/^\*\*[^*]+\*\*:?\s*/, '') : it.text);
    it.category = (CAT_RULES.find(([, re]) => re.test((it.label || '') + ' ' + it.text)) || ['feature'])[0];
  }
  return { source: 'CHANGELOG.md', entries: out.filter(e => e.items.length || e.intro) };
}

// ---------------------------------------------------------------- code facts (counted from the repository itself)
function codeFacts() {
  const files = execFileSync('git', ['-C', ROOT, 'ls-files'], { encoding: 'utf8' }).trim().split('\n');
  const byLang = {};
  const lang = f => {
    if (f.startsWith('hub/')) return null;
    const ext = path.extname(f).toLowerCase();
    return { '.html': 'HTML (game builds)', '.js': 'JavaScript', '.mjs': 'JavaScript', '.css': 'CSS', '.sql': 'SQL', '.ts': 'TypeScript', '.md': 'Markdown docs', '.yml': 'YAML', '.yaml': 'YAML', '.py': 'Python', '.json': 'JSON' }[ext] || null;
  };
  for (const f of files) {
    const l = lang(f); if (!l) continue;
    let st; try { st = fs.statSync(path.join(ROOT, f)); } catch (e) { continue; }
    byLang[l] = byLang[l] || { files: 0, bytes: 0 };
    byLang[l].files++; byLang[l].bytes += st.size;
  }
  const commit = execFileSync('git', ['-C', ROOT, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  const count = re => files.filter(f => re.test(f)).length;
  return {
    commit, countedAt: new Date().toISOString(),
    languages: Object.entries(byLang).map(([name, v]) => ({ name, ...v })).sort((a, b) => b.bytes - a.bytes),
    testSuites: count(/^tests\/t\d+.*\.js$/), migrations: count(/^supabase\/migrations\/.*\.sql$/), workflows: count(/^\.github\/workflows\/.*\.ya?ml$/)
  };
}

// ---------------------------------------------------------------- headers
// One CSP for the Hub's own pages. frame-src allows only the archive (same origin fallback or the archive origin).
function hubCsp() {
  const frame = cfg.archiveOrigin ? `'self' ${cfg.archiveOrigin}` : "'self'";
  return ["default-src 'self'", "script-src 'self'", "style-src 'self'", "style-src-attr 'unsafe-inline'", "img-src 'self' data: blob:", "font-src 'self'", "connect-src 'self'", `frame-src ${frame}`, "object-src 'none'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'", 'upgrade-insecure-requests'].join('; ');
}
const COMMON = ['  X-Content-Type-Options: nosniff', '  Referrer-Policy: strict-origin-when-cross-origin', '  Cross-Origin-Opener-Policy: same-origin', '  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()'];
const ARCHIVE_HEADERS = [
  `  Content-Security-Policy: ${ARCHIVE_CSP}; sandbox allow-scripts allow-pointer-lock`,
  '  X-Content-Type-Options: nosniff', '  Referrer-Policy: no-referrer', '  Cross-Origin-Resource-Policy: cross-origin',
  '  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()', '  Cache-Control: public, max-age=3600'
];

// ---------------------------------------------------------------- sites
if (SITE === 'hub' || SITE === 'status') {
  copyDir(path.join(HUB, 'src'), '.');
  const manifest = buildManifest({ emitCopies: SITE === 'hub' && !cfg.archiveOrigin });
  write('assets/data/manifest.json', manifest);
  const rides = exists('content/generated/rides.json') ? readJSON('content/generated/rides.json') : { rides: [] };
  write('assets/data/rides.json', rides);
  write('assets/data/shots.json', exists('content/generated/shots.json') ? readJSON('content/generated/shots.json') : { versions: {} });
  write('assets/data/changelog.json', parseChangelog());
  write('assets/data/code.json', codeFacts());
  const content = {};
  for (const f of fs.readdirSync(path.join(HUB, 'content'))) if (f.endsWith('.json')) content[f.replace(/\.json$/, '')] = readJSON('content/' + f);
  write('assets/data/content.json', content);
  write('assets/data/config.json', { site: SITE, ...cfg, builtAt: new Date().toISOString(), commit: execFileSync('git', ['-C', ROOT, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim() });
  if (SITE === 'status') {
    const idx = path.join(OUT, 'index.html');
    fs.writeFileSync(idx, fs.readFileSync(idx, 'utf8').replace('<html lang="en"', '<html lang="en" data-start="status"'));
  }
  const robots = SITE === 'hub' && cfg.siteUrl ? `User-agent: *\nAllow: /\nDisallow: /archive/\nSitemap: ${cfg.siteUrl}/sitemap.xml\n` : 'User-agent: *\nDisallow: /archive/\n';
  write('robots.txt', robots);
  if (cfg.siteUrl && SITE === 'hub') write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${cfg.siteUrl}/</loc></url></urlset>\n`);
  write('_headers', ['/*', `  Content-Security-Policy: ${hubCsp()}`, ...COMMON, '', '/assets/*', '  Cache-Control: public, max-age=86400', '', '/archive/builds/*', ...ARCHIVE_HEADERS, ''].join('\n'));
} else if (SITE === 'archive') {
  buildManifest({ emitCopies: true });
  write('index.html', '<!doctype html><meta charset="utf-8"><title>Coaster Playground archive</title><p>Archived Coaster Playground builds are played from the Coaster Playground Hub.</p>');
  write('_headers', ['/*', ...COMMON.filter(h => !h.includes('Opener')), "  Content-Security-Policy: default-src 'none'; frame-ancestors 'none'", '', '/builds/*', ...ARCHIVE_HEADERS, cfg.siteUrl ? `  Content-Security-Policy: frame-ancestors ${cfg.siteUrl}` : "  Content-Security-Policy: frame-ancestors 'self' https:", ''].join('\n'));
  write('robots.txt', 'User-agent: *\nDisallow: /\n');
} else if (SITE === 'admin') {
  copyDir(path.join(HUB, 'admin'), '.');
  // Only the publishable (anon) key may appear here: it is designed to be public. A service-role key must never be
  // given to this build; the guard below refuses anything that looks like one.
  const supabaseUrl = env('HUB_SUPABASE_URL') || null, publishableKey = env('HUB_SUPABASE_PUBLISHABLE_KEY') || null;
  if (supabaseUrl && !/^https:\/\/[a-z0-9.-]+$/i.test(supabaseUrl)) throw new Error('HUB_SUPABASE_URL must be an https origin');
  if (publishableKey && (/^sb_secret_/.test(publishableKey) || /service_role/.test(Buffer.from((publishableKey.split('.')[1] || ''), 'base64').toString()))) throw new Error('HUB_SUPABASE_PUBLISHABLE_KEY looks like a secret key; use the publishable key');
  write('config.json', { siteUrl: cfg.siteUrl, supabaseUrl, publishableKey });
  write('_headers', ['/*', `  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'${supabaseUrl ? ' ' + supabaseUrl : ''}; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'`, ...COMMON, '  X-Robots-Tag: noindex, nofollow', '  Cache-Control: no-store', ''].join('\n'));
  write('robots.txt', 'User-agent: *\nDisallow: /\n');
}
const size = d => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? size(path.join(d, e.name)) : fs.statSync(path.join(d, e.name)).size), 0);
console.log(`built ${SITE} -> ${path.relative(ROOT, OUT)} (${(size(OUT) / 1048576).toFixed(1)} MB)`);
