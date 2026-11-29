// Shared headless-browser helper for the Hub's tools and tests.
// Chromium comes from Playwright; set CHROME_PATH to use a specific Chromium/Chrome binary instead.
// three.js is served from tests/node_modules (byte-identical to the CDN copy the game pins with SRI),
// so nothing is fetched from the network while a tool or test runs.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

function loadPlaywright() {
  const tries = [path.join(ROOT, 'tests/node_modules/playwright'), 'playwright'];
  for (const t of tries) { try { return require(t); } catch (e) { /* next */ } }
  throw new Error('Playwright not found. Run: cd tests && npm ci');
}

export function threeModule() {
  const p = path.join(ROOT, 'tests/node_modules/three/build/three.module.js');
  if (!fs.existsSync(p)) throw new Error('three.js not found. Run: cd tests && npm ci');
  return fs.readFileSync(p);
}

export async function launch() {
  const { chromium } = loadPlaywright();
  const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
  if (process.env.CHROME_PATH) args.push('--no-sandbox', '--no-zygote', '--use-gl=angle');
  return chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args });
}
