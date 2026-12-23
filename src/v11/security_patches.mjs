// Security fixes to the 11.0.0 base game, applied by build-v11.mjs. Each one names the exact text it replaces and must
// be found exactly once, so a changed base file stops the build instead of silently skipping a fix.
import fs from 'node:fs';
const HIDDEN = '\\u007f-\\u009f\\u200b\\u200e\\u200f\\u2028-\\u202e\\u2060-\\u2069\\ufeff';// invisible and text-direction characters (the emoji joiner \u200d stays allowed)
// Things that belong to one device only: random device ids, unsent bug reports and the wrong-passcode counters.
const PRIVATE = String.raw`/^coasterlab\.(?:v10106\.play(?:Dev|Off)|v10105\.bug(?:Dev|Last|Q)|v72\.ownLock|v83\.modLock)$/`;
// 11.1.2: the admin security question (admin_color.js), wired into the existing admin check
const COLOR_JS = fs.readFileSync(new URL('./admin_color.js', import.meta.url), 'utf8').trimEnd() + '\n';
const MFA_TIMER = "setInterval(() => { try { const uid = AUTH10.s && !AUTH10.link ? AUTH10.s.uid : ''; if (uid !== MFA1161.uid ||";
export const PATCHES = [
  ['the admin check understands the new answers', "MFA1161.admin = r === true || r === 'mfa';", 'MFA1161.admin = colSee1112(r);'],
  ['and says that an answer is needed', "      else if (F && !F.ok.length) say('🔐 Protect", "      else if (COL1112.st === 'ask') say('🎨 Admin sign-in: answer your security question in 👤 Account');\n      else if (F && !F.ok.length) say('🔐 Protect"],
  ['the two-step text no longer says that a password is enough', 'Right now the admin tools only need your password. Add an authenticator app so they also need a 6-digit code from your phone.', 'Add an authenticator app so the admin tools also need a 6-digit code from your phone.'],
  ['the security question itself', MFA_TIMER, COLOR_JS + MFA_TIMER],
  ['names cannot hide invisible or right-to-left characters', "const cleanName=n=>String(n==null?'':n).replace(/[\\u0000-\\u001f<>&\"]/g,'')", `const cleanName=n=>String(n==null?'':n).replace(/[\\u0000-\\u001f${HIDDEN}<>&"]/g,'')`],
  ['the same for player names', "const nameOk10 = n => String(n == null ? '' : n).replace(/[\\u0000-\\u001f<>\"&]/g, '')", `const nameOk10 = n => String(n == null ? '' : n).replace(/[\\u0000-\\u001f${HIDDEN}<>"&]/g, '')`],
  ['"Export all" leaves out what belongs to this device', "Object.keys(localStorage).filter(k=>k.startsWith('coasterlab.')).forEach(k=>o.data[k]=localStorage.getItem(k));$('#oIO72')", `Object.keys(localStorage).filter(k=>k.startsWith('coasterlab.')&&!${PRIVATE}.test(k)).forEach(k=>{let v=localStorage.getItem(k);if(k==='coasterlab.v80.backup')try{const b=JSON.parse(v);for(const q in b.data)if(${PRIVATE}.test(q))delete b.data[q];v=JSON.stringify(b)}catch(e){}o.data[k]=v});$('#oIO72')`],
  ['"Import" refuses the same items', "const ks=Object.keys(o.data).filter(k=>/^coasterlab\\.[a-z0-9._-]+$/i.test(k)&&typeof o.data[k]==='string'&&o.data[k].length<4e6)", `const ks=Object.keys(o.data).filter(k=>/^coasterlab\\.[a-z0-9._-]+$/i.test(k)&&!${PRIVATE}.test(k)&&typeof o.data[k]==='string'&&o.data[k].length<4e6)`],
];
// _headers: the game window is cut off from any page that opened it, device features the game never uses are off, and the four text pages may not
// load or run anything but their own style and icon. (index.html has its own, stricter-than-default policy inside.)
export const HEADER_PATCHES = [
  ['device features', 'payment=()\n', 'payment=(), usb=(), serial=(), hid=(), bluetooth=(), midi=(), display-capture=()\n'],
  ['window isolation', '  X-Frame-Options: DENY\n', '  X-Frame-Options: DENY\n  Cross-Origin-Opener-Policy: same-origin\n  X-Permitted-Cross-Domain-Policies: none\n'],
];
const PAGE_CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
export const HEADERS_ADD = ['privacy', 'terms', 'refunds', 'accessibility'].flatMap(p => [`/${p}`, `/${p}.html`]).map(u => `\n${u}\n  Content-Security-Policy: ${PAGE_CSP}\n`).join('');
export function patch(text, list, die) {
  for (const [why, from, to] of list) { if (text.split(from).length !== 2) die('security fix "' + why + '": its place was not found exactly once'); text = text.replace(from, () => to) }
  return text;
}
