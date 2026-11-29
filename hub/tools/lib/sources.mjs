// Coaster Playground Hub: find the files behind the archive registry (hub/archive/sources.json).
//
// A variant's path is where the file lives in the repository once everything is imported. Until then a file may only
// exist on an open pull request or in the Claude Duet project files, so extra places can be named:
//   HUB_SOURCE_DIRS=/a:/b      directories that mirror the repository layout (for example an export of PR #8)
//   HUB_PROJECT_FILES=/dir     where "project-files/..." paths live (the shared project folder)
// Nothing is ever written to any of these places.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT } from './browser.mjs';

export function loadSources() {
  return JSON.parse(fs.readFileSync(path.join(ROOT, 'hub/archive/sources.json'), 'utf8'));
}

export function resolveVariant(v) {
  const tries = [];
  if (v.path.startsWith('project-files/')) {
    tries.push(path.join(ROOT, 'builds/imported', v.path.slice('project-files/'.length)));
    if (process.env.HUB_PROJECT_FILES) tries.push(path.join(process.env.HUB_PROJECT_FILES, v.path.slice('project-files/'.length)));
  } else {
    tries.push(path.join(ROOT, v.path));
    for (const d of (process.env.HUB_SOURCE_DIRS || '').split(':').filter(Boolean)) tries.push(path.join(d, v.path));
  }
  for (const t of tries) if (fs.existsSync(t)) return { file: t, inRepo: t.startsWith(ROOT + path.sep) && isTracked(t) };
  return null;
}

function isTracked(file) {
  try { execFileSync('git', ['-C', ROOT, 'ls-files', '--error-unmatch', path.relative(ROOT, file)], { stdio: 'ignore' }); return true; } catch (e) { return false; }
}

// the commit that last changed a file at this path: on the checked-out branch first, then on the refs named in
// HUB_SOURCE_REFS (for example origin/chore/import-builds-10.2-to-10.10.0). null when no ref has it.
export function sourceCommit(relPath) {
  const refs = ['HEAD', ...(process.env.HUB_SOURCE_REFS || '').split(':').filter(Boolean)];
  for (const ref of refs) {
    try {
      const out = execFileSync('git', ['-C', ROOT, 'log', '-1', '--format=%H %cI', ref, '--', relPath], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
      if (out) { const [sha, date] = out.split(' '); return { sha, date, ref: ref === 'HEAD' ? 'this branch' : ref }; }
    } catch (e) { /* ref missing */ }
  }
  return null;
}

export function allVariants(sources) {
  const out = [];
  for (const ver of sources.versions) for (const v of ver.variants) out.push({ ver, v });
  return out;
}
