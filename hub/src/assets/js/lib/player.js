// The archive player: the time-travel transition and the sandboxed frame that runs an old build.
//
// Security lives in the frame, not in this file: the iframe is sandboxed WITHOUT allow-same-origin (an opaque origin:
// no access to the Hub, its storage or cookies), the build is served under the archive Content-Security-Policy (also
// sent as a header with the CSP sandbox directive), and the build carries the sandbox shim. This file only shows it.
import { $, html, render, icon, reduced, award, toast } from './dom.js';

let lastFocus = null, onExit = null;

// ---- portal: rings of track rushing past, particles, then a flash
export function portal(fromColor = '#45c8e6', toColor = '#ff8a3d', ms = 1150) {
  if (reduced()) return Promise.resolve();
  return new Promise(done => {
    const wrap = document.createElement('div'); wrap.className = 'portal'; wrap.setAttribute('aria-hidden', 'true');
    const c = document.createElement('canvas'); wrap.append(c); document.body.append(wrap);
    const dpr = Math.min(devicePixelRatio || 1, 2), W = c.width = innerWidth * dpr, H = c.height = innerHeight * dpr;
    const g = c.getContext('2d'), cx = W / 2, cy = H / 2, R = Math.hypot(W, H) / 2;
    const parts = Array.from({ length: 160 }, () => ({ a: Math.random() * Math.PI * 2, r: Math.random() * 0.2, s: 0.4 + Math.random() * 1.6, c: Math.random() < 0.5 ? fromColor : toColor }));
    const t0 = performance.now();
    const frame = now => {
      const t = Math.min(1, (now - t0) / ms), e = t * t * (3 - 2 * t);
      g.fillStyle = `rgba(5,6,10,${Math.min(1, t * 2.2)})`; g.fillRect(0, 0, W, H);
      for (let k = 0; k < 9; k++) { // rings: the track tunnel
        const z = ((k / 9) + e * 2.4) % 1, rr = R * z * z * 1.4;
        g.strokeStyle = k % 2 ? fromColor : toColor; g.globalAlpha = (1 - z) * 0.85; g.lineWidth = Math.max(1, 10 * dpr * z);
        g.beginPath(); g.ellipse(cx, cy, rr, rr * 0.62, Math.sin(k + e * 3) * 0.2, 0, Math.PI * 2); g.stroke();
      }
      for (const p of parts) { // streaks
        p.r += p.s * 0.012 * (0.5 + e * 3);
        const r1 = R * p.r, r0 = R * Math.max(0, p.r - 0.03 * p.s);
        g.strokeStyle = p.c; g.globalAlpha = Math.min(1, p.r * 2); g.lineWidth = 1.5 * dpr;
        g.beginPath(); g.moveTo(cx + Math.cos(p.a) * r0, cy + Math.sin(p.a) * r0 * 0.7); g.lineTo(cx + Math.cos(p.a) * r1, cy + Math.sin(p.a) * r1 * 0.7); g.stroke();
      }
      g.globalAlpha = Math.max(0, (t - 0.75) * 4); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
      if (t < 1) requestAnimationFrame(frame); else { done(); wrap.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: 'ease-out' }).onfinish = () => wrap.remove(); }
    };
    requestAnimationFrame(frame);
  });
}

// ---- the player overlay
export async function play({ src, title, version, statusText, offlineNote, onClose }) {
  const el = $('#player');
  lastFocus = document.activeElement; onExit = onClose || null;
  await portal();
  render(el, html`
    <div class="bar">
      <button class="btn primary sm" data-act="exit">${icon('back')}<span>Return to present</span></button>
      <strong>${title}</strong><span class="blk">${version}</span>
      <span class="spacer"></span>
      <span class="blk" id="pl-blocked" aria-live="polite">Offline sandbox. Saves are kept in memory only.</span>
      <button class="btn sm" data-act="full" aria-label="Full screen">${icon('expand')}</button>
    </div>
    <iframe title="${title}, archived build" src="${src}" sandbox="allow-scripts allow-pointer-lock" allow="fullscreen; autoplay" allowfullscreen referrerpolicy="no-referrer" loading="eager"></iframe>`);
  el.hidden = false;
  document.documentElement.style.overflow = 'hidden';
  el.querySelector('[data-act="exit"]').focus();
  if (offlineNote) toast(offlineNote);
  award('time-traveler', 'Time traveler');
  const frame = el.querySelector('iframe');
  let blocked = 0;
  const msg = e => {
    if (e.source !== frame.contentWindow || !e.data || e.data.source !== 'coaster-lab-archive') return;
    if (e.data.kind === 'blocked' || e.data.kind === 'csp') { blocked++; $('#pl-blocked').textContent = `Offline sandbox. ${blocked} network request${blocked === 1 ? '' : 's'} blocked.`; }
    if (e.data.kind === 'loaded') el.dataset.loaded = '1';
    if (e.data.kind === 'exit') close();
  };
  const key = e => { if (e.key === 'Escape') close(); };
  const click = e => { const b = e.target.closest('[data-act]'); if (!b) return; if (b.dataset.act === 'exit') close(); if (b.dataset.act === 'full') (frame.requestFullscreen ? frame.requestFullscreen() : el.requestFullscreen && el.requestFullscreen())?.catch?.(() => toast('Full screen is not available here.')); };
  addEventListener('message', msg); addEventListener('keydown', key); el.addEventListener('click', click);
  function close() {
    removeEventListener('message', msg); removeEventListener('keydown', key); el.removeEventListener('click', click);
    el.hidden = true; delete el.dataset.loaded; render(el, ''); document.documentElement.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    if (onExit) onExit();
  }
  return close;
}
