// A light 3D track viewer on a 2D canvas: no WebGL, no library. It projects the centre line the game itself uses
// (sampled by hub/tools/extract-rides.mjs) and draws rails, supports and a train that speeds up and slows down with
// height, like the real thing (energy conservation: v = sqrt(2 g (h_top - h))). Used by the home hero and the rides.
import { reduced } from './dom.js';

const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export function trackView(canvas, opts = {}) {
  const ctx = canvas.getContext('2d');
  const st = {
    pts: [], color: opts.color || '#e0559f', yaw: opts.yaw ?? 0.6, pitch: opts.pitch ?? 0.42, dist: 1, zoom: opts.zoom || 1,
    auto: opts.autoRotate !== false, interactive: !!opts.interactive, train: opts.train !== false, cinematic: !!opts.cinematic,
    t: 0, last: 0, raf: 0, visible: true, drag: null, pointer: { x: 0, y: 0 }, idleSince: 0, w: 0, h: 0, dpr: 1, onFrame: opts.onFrame
  };
  let center = [0, 0, 0], radius = 1, yMin = 0, yMax = 1, cum = [], total = 1;

  function setPoints(pts, color) {
    st.pts = pts || []; if (color) st.color = color;
    if (!st.pts.length) return;
    let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (const p of st.pts) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[k]); mx[k] = Math.max(mx[k], p[k]); }
    center = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2];
    radius = Math.max(mx[0] - mn[0], mx[2] - mn[2], (mx[1] - mn[1]) * 1.6) / 2 || 1;
    yMin = mn[1]; yMax = mx[1];
    cum = [0];
    for (let i = 1; i <= st.pts.length; i++) { const a = st.pts[i - 1], b = st.pts[i % st.pts.length]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); }
    total = cum[cum.length - 1] || 1;
    st.t = 0;
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    st.dpr = Math.min(window.devicePixelRatio || 1, opts.maxDpr || 2);
    st.w = r.width; st.h = r.height;
    canvas.width = Math.max(1, Math.round(r.width * st.dpr)); canvas.height = Math.max(1, Math.round(r.height * st.dpr));
  }

  // camera
  function project(p, cam) {
    const x = (p[0] - center[0]) / radius, y = (p[1] - center[1]) / radius, z = (p[2] - center[2]) / radius;
    const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    const x1 = x * cy - z * sy, z1 = x * sy + z * cy;
    const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
    const d = 3.2 / cam.zoom, zc = z2 + d;
    const f = Math.min(st.w, st.h * 1.6) * 0.62 / zc * (opts.scale || 1);
    return [st.w * (opts.cx ?? 0.5) + x1 * f, st.h * (opts.cy ?? 0.55) - y2 * f, zc, f];
  }

  function at(s) { // point and speed at distance s along the track
    s = ((s % total) + total) % total;
    let lo = 0, hi = cum.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; }
    const a = st.pts[lo % st.pts.length], b = st.pts[(lo + 1) % st.pts.length], u = (s - cum[lo]) / ((cum[lo + 1] - cum[lo]) || 1);
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  }

  function draw(now) {
    st.raf = 0;
    if (!st.visible || !st.pts.length) return;
    // Optional frame cap: the hero is ambient, so 30 fps is plenty and halves the work on phones.
    if (opts.maxFps && st.last && now - st.last < 1000 / opts.maxFps - 2 && !st.drag) { st.raf = requestAnimationFrame(draw); return; }
    const dt = Math.min(0.05, (now - (st.last || now)) / 1000); st.last = now;
    const still = reduced();
    if (!still) {
      if (st.auto && !st.drag && now - st.idleSince > 1800) st.yaw += dt * (st.cinematic ? 0.06 : 0.18);
      // the train: speed from energy, with a little headroom at the top so it never stops
      const p = at(st.t), v = Math.sqrt(2 * 9.81 * Math.max(0.5, yMax + 4 - p[1]));
      st.t += v * dt * (opts.trainSpeed || 1);
    }
    const W = canvas.width, H = canvas.height;
    ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
    ctx.clearRect(0, 0, st.w, st.h);
    const cam = { yaw: st.yaw + (st.cinematic && !still ? st.pointer.x * 0.12 : 0), pitch: st.pitch + (st.cinematic && !still ? st.pointer.y * 0.06 + Math.sin(now / 9000) * 0.03 : 0), zoom: st.zoom };
    const P = st.pts.map(p => project(p, cam));
    const ground = (yMin - center[1]) / radius;
    if (!st.colors || st.colorsAt !== document.documentElement.dataset.theme) { st.colors = { ink: css('--ink') || '#fff', line: css('--ink-4') || '#666' }; st.colorsAt = document.documentElement.dataset.theme; }
    const { ink, line } = st.colors;

    // ground: a soft ellipse and a few rings
    const g0 = project([center[0], yMin, center[2]], cam);
    ctx.save();
    const grd = ctx.createRadialGradient(g0[0], g0[1], 0, g0[0], g0[1], g0[3] * 1.4);
    grd.addColorStop(0, hexA(st.color, 0.10)); grd.addColorStop(1, hexA(st.color, 0));
    ctx.fillStyle = grd;
    ctx.beginPath(); ctx.ellipse(g0[0], g0[1], g0[3] * 1.5, g0[3] * 1.5 * Math.abs(Math.sin(cam.pitch)) + 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // supports, every few points
    ctx.strokeStyle = line; ctx.globalAlpha = 0.35; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < st.pts.length; i += 4) {
      const p = st.pts[i]; if (p[1] - yMin < 1.5) continue;
      const a = P[i], b = project([p[0], yMin, p[2]], cam);
      ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
    }
    ctx.stroke(); ctx.globalAlpha = 1;

    // rails: segments drawn back to front, thicker and brighter when near
    const segs = [];
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if (i === P.length - 1 && !opts.closed) { const d = Math.hypot(st.pts[0][0] - st.pts[i][0], st.pts[0][2] - st.pts[i][2]); if (d > radius * 0.4) continue; } segs.push([a, b, (a[2] + b[2]) / 2]); }
    segs.sort((x, y) => y[2] - x[2]);
    const zmin = Math.min(...segs.map(s => s[2])), zmax = Math.max(...segs.map(s => s[2]));
    ctx.lineCap = 'round';
    // Batch into depth bands (far to near) so a frame costs a handful of strokes instead of one per segment.
    const BANDS = 8, bands = Array.from({ length: BANDS }, () => ({ path: new Path2D(), w: 0, n: 0 }));
    for (const [a, b, z] of segs) {
      const near = 1 - (z - zmin) / ((zmax - zmin) || 1), k = Math.min(BANDS - 1, Math.floor(near * BANDS));
      const band = bands[k]; band.path.moveTo(a[0], a[1]); band.path.lineTo(b[0], b[1]); band.w += a[3]; band.n++;
    }
    ctx.strokeStyle = st.color; ctx.lineJoin = 'round';
    bands.forEach((band, k) => {
      if (!band.n) return;
      ctx.globalAlpha = 0.35 + ((k + 0.5) / BANDS) * 0.65;
      ctx.lineWidth = Math.max(1.2, (band.w / band.n) * 0.012 * (opts.railWidth || 1));
      ctx.stroke(band.path);
    });
    ctx.globalAlpha = 1;

    // train: five cars with a glow and a short light trail
    if (st.train) {
      for (let k = 0; k < 5; k++) {
        const q = project(at(st.t - k * 2.2), cam);
        ctx.fillStyle = k === 0 ? ink : st.color;
        ctx.globalAlpha = k === 0 ? 1 : 0.85;
        ctx.beginPath(); ctx.arc(q[0], q[1], Math.max(2.4, q[3] * 0.016), 0, Math.PI * 2); ctx.fill();
      }
      const h = project(at(st.t), cam);
      const glow = ctx.createRadialGradient(h[0], h[1], 0, h[0], h[1], 26);
      glow.addColorStop(0, hexA('#ffffff', 0.5)); glow.addColorStop(1, hexA('#ffffff', 0));
      ctx.globalAlpha = 1; ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(h[0], h[1], 26, 0, Math.PI * 2); ctx.fill();
    }
    if (st.onFrame) st.onFrame(st);
    if (!still || st.drag) st.raf = requestAnimationFrame(draw);
  }
  const kick = () => { if (!st.raf) st.raf = requestAnimationFrame(draw); };

  // interaction: drag to turn, wheel or pinch to zoom, arrow keys
  const pointers = new Map(); let pinch0 = 0, zoom0 = 1;
  if (st.interactive) {
    canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); pointers.set(e.pointerId, [e.clientX, e.clientY]); st.drag = { x: e.clientX, y: e.clientY, yaw: st.yaw, pitch: st.pitch }; if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); zoom0 = st.zoom; } kick(); });
    canvas.addEventListener('pointermove', e => {
      if (!pointers.has(e.pointerId)) return; pointers.set(e.pointerId, [e.clientX, e.clientY]);
      if (pointers.size === 2) { const [a, b] = [...pointers.values()]; st.zoom = clamp(zoom0 * Math.hypot(a[0] - b[0], a[1] - b[1]) / (pinch0 || 1), 0.5, 3); }
      else if (st.drag) { st.yaw = st.drag.yaw + (e.clientX - st.drag.x) * 0.008; st.pitch = clamp(st.drag.pitch + (e.clientY - st.drag.y) * 0.006, -0.1, 1.35); }
      kick();
    });
    const up = e => { pointers.delete(e.pointerId); if (!pointers.size) { st.drag = null; st.idleSince = performance.now(); } };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', e => { e.preventDefault(); st.zoom = clamp(st.zoom * (e.deltaY > 0 ? 0.92 : 1.08), 0.5, 3); st.idleSince = performance.now(); kick(); }, { passive: false });
    canvas.addEventListener('keydown', e => {
      const k = e.key; let used = true;
      if (k === 'ArrowLeft') st.yaw -= 0.15; else if (k === 'ArrowRight') st.yaw += 0.15; else if (k === 'ArrowUp') st.pitch = clamp(st.pitch + 0.1, -0.1, 1.35); else if (k === 'ArrowDown') st.pitch = clamp(st.pitch - 0.1, -0.1, 1.35); else if (k === '+' || k === '=') st.zoom = clamp(st.zoom * 1.1, 0.5, 3); else if (k === '-') st.zoom = clamp(st.zoom / 1.1, 0.5, 3); else used = false;
      if (used) { e.preventDefault(); st.idleSince = performance.now(); kick(); }
    });
  }
  const onMove = e => { st.pointer.x = (e.clientX / innerWidth - 0.5) * 2; st.pointer.y = (e.clientY / innerHeight - 0.5) * 2; };
  if (st.cinematic) addEventListener('pointermove', onMove, { passive: true });
  const ro = new ResizeObserver(() => { resize(); kick(); }); ro.observe(canvas);
  const io = new IntersectionObserver(es => { st.visible = es[0].isIntersecting; if (st.visible) { st.last = 0; kick(); } }); io.observe(canvas);
  const vis = () => { if (!document.hidden) { st.last = 0; kick(); } };
  document.addEventListener('visibilitychange', vis);
  resize(); setPoints(opts.points, opts.color); kick();

  return {
    setPoints(p, c) { setPoints(p, c); kick(); },
    reset() { st.yaw = opts.yaw ?? 0.6; st.pitch = opts.pitch ?? 0.42; st.zoom = opts.zoom || 1; kick(); },
    redraw: kick,
    destroy() { cancelAnimationFrame(st.raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', vis); removeEventListener('pointermove', onMove); st.visible = false; }
  };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function hexA(hex, a) {
  let h = hex.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`;
}
