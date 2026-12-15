/* HEARTLINE · scene.js — procedural world: terrain carved around the ride,
   swept-tube track with a heartline offset, supports that avoid the track,
   forest, station, lake and the train. All geometry is generated in code. */
(function (HL) {
  'use strict';
  const { v3, clamp, smooth, rng, makeNoise } = HL;

  // ---------------------------------------------------------------- mesh builder
  class MB {
    constructor() { this.v = []; this.i = []; }
    get count() { return this.v.length / 10; }
    vert(p, n, c, e = 0) { this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], e); return this.count - 1; }
    tri(a, b, c) { this.i.push(a, b, c); }
    quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
    // oriented box: centre o, half-extent vectors X, Y, Z
    box(o, X, Y, Z, col, e = 0) {
      const faces = [[X, Y, Z], [v3.scale(X, -1), Y, v3.scale(Z, -1)], [Z, Y, v3.scale(X, -1)], [v3.scale(Z, -1), Y, X], [Y, v3.scale(Z, -1), X], [v3.scale(Y, -1), Z, X]];
      for (const [n, a, b] of faces) {
        const nn = v3.norm(n), c0 = v3.add(o, n);
        const p0 = v3.sub(v3.sub(c0, a), b), p1 = v3.add(v3.sub(c0, a), b), p2 = v3.add(v3.add(c0, a), b), p3 = v3.sub(v3.add(c0, a), b);
        const i0 = this.vert(p0, nn, col, e), i1 = this.vert(p1, nn, col, e), i2 = this.vert(p2, nn, col, e), i3 = this.vert(p3, nn, col, e);
        this.quad(i0, i1, i2, i3);
      }
    }
    abox(o, hx, hy, hz, col, e = 0) { this.box(o, [hx, 0, 0], [0, hy, 0], [0, 0, hz], col, e); }
    // cylinder between a and b
    cyl(a, b, r, col, seg = 8, e = 0, r2 = r) {
      const d = v3.norm(v3.sub(b, a));
      let x = v3.cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]); x = v3.norm(x);
      const y = v3.cross(d, x), base = this.count;
      for (let k = 0; k <= seg; k++) {
        const t = (k / seg) * Math.PI * 2, n = v3.add(v3.scale(x, Math.cos(t)), v3.scale(y, Math.sin(t)));
        this.vert(v3.addScaled(a, n, r), n, col, e); this.vert(v3.addScaled(b, n, r2), n, col, e);
      }
      for (let k = 0; k < seg; k++) { const i = base + k * 2; this.quad(i, i + 2, i + 3, i + 1); }
    }
    cone(base, top, r, col, seg = 7) {
      const d = v3.norm(v3.sub(top, base));
      let x = v3.norm(v3.cross(d, [1, 0, 0])); const y = v3.cross(d, x);
      const slope = r / v3.dist(top, base), b0 = this.count;
      for (let k = 0; k < seg; k++) {
        const t0 = (k / seg) * Math.PI * 2, t1 = ((k + 1) / seg) * Math.PI * 2, tm = (t0 + t1) / 2;
        const n0 = v3.add(v3.scale(x, Math.cos(t0)), v3.scale(y, Math.sin(t0))), n1 = v3.add(v3.scale(x, Math.cos(t1)), v3.scale(y, Math.sin(t1)));
        const nm = v3.norm(v3.add(v3.add(v3.scale(x, Math.cos(tm)), v3.scale(y, Math.sin(tm))), v3.scale(d, slope)));
        const a = this.vert(v3.addScaled(base, n0, r), v3.norm(v3.add(n0, v3.scale(d, slope))), col);
        const b = this.vert(v3.addScaled(base, n1, r), v3.norm(v3.add(n1, v3.scale(d, slope))), col);
        const c = this.vert(top, nm, v3.scale(col, 1.12));
        this.tri(a, c, b);
      }
      return b0;
    }
    sphere(c, r, col, seg = 8, e = 0) {
      const base = this.count;
      for (let j = 0; j <= seg; j++) {
        const th = (j / seg) * Math.PI;
        for (let k = 0; k <= seg; k++) {
          const ph = (k / seg) * Math.PI * 2, n = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)];
          this.vert(v3.addScaled(c, n, r), n, col, e);
        }
      }
      for (let j = 0; j < seg; j++) for (let k = 0; k < seg; k++) {
        const a = base + j * (seg + 1) + k, b = a + seg + 1;
        this.quad(a, b, b + 1, a + 1);
      }
    }
    build() { return { v: new Float32Array(this.v), i: new Uint32Array(this.i) }; }
  }

  const hex = (h) => { const n = parseInt(h.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map((x) => Math.pow(x, 2.2)); };

  const PALETTES = [
    { name: 'Coral', spine: '#ff4f2e', rail: '#e9edf2', sup: '#f3efe6', car: '#15181f', accent: '#ff4f2e', led: '#ff7a3d' },
    { name: 'Teal', spine: '#11b5a4', rail: '#f2f2f2', sup: '#e8e4da', car: '#f4f1ea', accent: '#11b5a4', led: '#2ff5ff' },
    { name: 'Violet', spine: '#7a4dff', rail: '#e6e6f0', sup: '#2a2733', car: '#1a1724', accent: '#ffcc33', led: '#b06bff' },
    { name: 'Gold', spine: '#ffb21f', rail: '#e9e7e2', sup: '#3a4250', car: '#20242c', accent: '#ffb21f', led: '#ffd166' },
    { name: 'Crimson', spine: '#d7263d', rail: '#f2f2f2', sup: '#f2f2f2', car: '#f2f2f2', accent: '#d7263d', led: '#ff3355' },
  ];

  // ---------------------------------------------------------------- track sampling
  function trackLookup(D) {
    const { N, ds, P, T, U, R, V, length } = D;
    function at(s) {
      s = ((s % length) + length) % length;
      const f = s / ds, i = Math.min(Math.floor(f), N - 2), t = f - i;
      const g = (A) => [A[i * 3] + (A[i * 3 + 3] - A[i * 3]) * t, A[i * 3 + 1] + (A[i * 3 + 4] - A[i * 3 + 1]) * t, A[i * 3 + 2] + (A[i * 3 + 5] - A[i * 3 + 2]) * t];
      const p = g(P), tt = v3.norm(g(T)), uu0 = g(U);
      const r = v3.norm(v3.cross(tt, uu0)), u = v3.cross(r, tt);
      return { p, T: tt, U: u, R: r, v: V[i] + (V[i + 1] - V[i]) * t, i };
    }
    return { at };
  }

  // ---------------------------------------------------------------- terrain
  function buildTerrain(D, seed) {
    const noise = makeNoise(seed * 7 + 3);
    let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    for (let i = 0; i < D.N; i++) { minX = Math.min(minX, D.P[i * 3]); maxX = Math.max(maxX, D.P[i * 3]); minZ = Math.min(minZ, D.P[i * 3 + 2]); maxZ = Math.max(maxZ, D.P[i * 3 + 2]); }
    const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
    const size = Math.max(maxX - minX, maxZ - minZ) + 1400;
    const res = 300, cell = size / res, x0 = cx - size / 2, z0 = cz - size / 2;
    const water = -16;
    const H = new Float32Array((res + 1) * (res + 1));
    const span = Math.max(maxX - minX, maxZ - minZ) / 2;
    // base landscape
    for (let j = 0; j <= res; j++) for (let i = 0; i <= res; i++) {
      const x = x0 + i * cell, z = z0 + j * cell;
      let h = noise.fbm(x / 340, z / 340, 5) * 26 + noise.fbm(x / 90 + 7, z / 90, 3) * 5;
      const lake = noise.fbm(x / 520 - 13, z / 520 + 5, 3);
      h -= smooth(0.05, 0.35, lake) * 34;
      const rr = Math.hypot(x - cx, z - cz);
      h += smooth(span + 120, span + 650, rr) * (70 + 110 * (0.5 + 0.5 * noise.fbm(x / 260, z / 260, 4)));
      // station plaza
      const sd = Math.max(Math.abs(x - 10) - 70, Math.abs(z) - 40, 0);
      h = h + (0 - h) * (1 - smooth(0, 60, sd));
      H[j * (res + 1) + i] = h;
    }
    // carve the ride corridor: terrain stays ≥ 3 m below the heart line
    const stepI = Math.max(1, Math.round(1.5 / D.ds));
    for (let k = 0; k < D.N; k += stepI) {
      const px = D.P[k * 3], py = D.P[k * 3 + 1], pz = D.P[k * 3 + 2];
      const uy = D.U[k * 3 + 1];
      const floor = py - (uy > 0.3 ? 2.9 : 4.6);
      const rad = 26;
      const i0 = Math.max(0, Math.floor((px - rad - x0) / cell)), i1 = Math.min(res, Math.ceil((px + rad - x0) / cell));
      const j0 = Math.max(0, Math.floor((pz - rad - z0) / cell)), j1 = Math.min(res, Math.ceil((pz + rad - z0) / cell));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = x0 + i * cell, z = z0 + j * cell, d = Math.hypot(x - px, z - pz);
        const lim = floor + smooth(5, rad, d) * 40;
        const idx = j * (res + 1) + i;
        if (H[idx] > lim) H[idx] = lim;
      }
    }
    const heightAt = (x, z) => {
      const fx = clamp((x - x0) / cell, 0, res - 0.001), fz = clamp((z - z0) / cell, 0, res - 0.001);
      const i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j, w = res + 1;
      const a = H[j * w + i], b = H[j * w + i + 1], c = H[(j + 1) * w + i], d = H[(j + 1) * w + i + 1];
      return (a + (b - a) * tx) * (1 - tz) + (c + (d - c) * tx) * tz;
    };
    // mesh
    const mb = new MB(), w = res + 1;
    const grass = hex('#5a7440'), dry = hex('#93884f'), rock = hex('#7d7266'), sand = hex('#c9b48a'), dirt = hex('#7b5f43'), snowy = hex('#d9d6cf');
    for (let j = 0; j <= res; j++) for (let i = 0; i <= res; i++) {
      const x = x0 + i * cell, z = z0 + j * cell, h = H[j * w + i];
      const hl = H[j * w + Math.max(0, i - 1)], hr = H[j * w + Math.min(res, i + 1)], hd = H[Math.max(0, j - 1) * w + i], hu = H[Math.min(res, j + 1) * w + i];
      const n = v3.norm([hl - hr, 2 * cell, hd - hu]);
      const slope = 1 - n[1];
      const m = 0.5 + 0.5 * noise.n2(x / 60, z / 60);
      let c = v3.lerp(grass, dry, smooth(0.55, 0.95, m) * 0.7);
      c = v3.lerp(c, dirt, smooth(0.10, 0.25, slope) * 0.6);
      c = v3.lerp(c, rock, smooth(0.22, 0.45, slope));
      c = v3.lerp(c, sand, 1 - smooth(water + 0.5, water + 3.5, h));
      c = v3.lerp(c, snowy, smooth(120, 170, h) * (1 - smooth(0.35, 0.6, slope)));
      mb.vert([x, h, z], n, c);
    }
    for (let j = 0; j < res; j++) for (let i = 0; i < res; i++) {
      const a = j * w + i; mb.quad(a, a + w, a + w + 1, a + 1);
    }
    // water plane
    const wm = new MB();
    const wc = hex('#1a4a5a');
    const a = wm.vert([x0, water, z0], [0, 1, 0], wc), b = wm.vert([x0 + size, water, z0], [0, 1, 0], wc);
    const c = wm.vert([x0 + size, water, z0 + size], [0, 1, 0], wc), d = wm.vert([x0, water, z0 + size], [0, 1, 0], wc);
    wm.quad(a, d, c, b);
    return { mesh: mb.build(), water: wm.build(), heightAt, waterY: water, bounds: { minX, maxX, minZ, maxZ, cx, cz, size } };
  }

  // ---------------------------------------------------------------- track
  function buildTrack(D, pal) {
    const mb = new MB();
    const { N, P, U, R, HEART } = D;
    const spine = hex(pal.spine), rail = hex(pal.rail), led = hex(pal.led), tie = v3.scale(hex(pal.spine), 0.75);
    const center = (i) => [P[i * 3] - U[i * 3] * HEART, P[i * 3 + 1] - U[i * 3 + 1] * HEART, P[i * 3 + 2] - U[i * 3 + 2] * HEART];
    const uu = (i) => [U[i * 3], U[i * 3 + 1], U[i * 3 + 2]], rr = (i) => [R[i * 3], R[i * 3 + 1], R[i * 3 + 2]];
    const tube = (off, rad, col, seg, e = 0) => {
      const base = mb.count;
      for (let i = 0; i < N; i++) {
        const c = center(i), u = uu(i), r = rr(i);
        const o = v3.add(c, v3.add(v3.scale(r, off[0]), v3.scale(u, off[1])));
        for (let k = 0; k <= seg; k++) {
          const t = (k / seg) * Math.PI * 2, n = v3.add(v3.scale(r, Math.cos(t)), v3.scale(u, Math.sin(t)));
          mb.vert(v3.addScaled(o, n, rad), n, col, e);
        }
      }
      for (let i = 0; i < N - 1; i++) for (let k = 0; k < seg; k++) {
        const a = base + i * (seg + 1) + k, b = a + seg + 1;
        mb.quad(a, b, b + 1, a + 1);
      }
    };
    // every sub-mesh is laid down in order of distance, so drawing a prefix of
    // each index range "builds" the track from the station outwards
    const ranges = [];
    const mark = (fn) => { const a = mb.i.length; fn(); ranges.push([a, mb.i.length - a]); };
    mark(() => tube([-0.56, 0], 0.11, rail, 8));
    mark(() => tube([0.56, 0], 0.11, rail, 8));
    mark(() => tube([0, -0.62], 0.34, spine, 10));
    mark(() => tube([-0.36, -0.55], 0.045, led, 4, 1));
    mark(() => tube([0.36, -0.55], 0.045, led, 4, 1));
    const tieStart = mb.i.length;
    // ties every ~1.2 m: two struts from the rails into the spine
    const every = Math.max(1, Math.round(1.2 / D.ds));
    for (let i = 0; i < N; i += every) {
      const c = center(i), u = uu(i), r = rr(i);
      const sp = v3.addScaled(c, u, -0.62);
      for (const sgn of [-1, 1]) {
        const rp = v3.addScaled(c, r, 0.56 * sgn);
        const mid = v3.lerp(rp, sp, 0.5), dir = v3.sub(sp, rp);
        const len = v3.len(dir) / 2, dn = v3.norm(dir);
        const t = v3.norm(v3.cross(dn, u));
        mb.box(mid, v3.scale(dn, len), v3.scale(v3.cross(t, dn), 0.07), v3.scale(t, 0.07), tie);
      }
    }
    ranges.push([tieStart, mb.i.length - tieStart]);
    return Object.assign(mb.build(), { ranges });
  }

  // ---------------------------------------------------------------- supports
  function buildSupports(D, terrain, pal) {
    const mb = new MB();
    const { N, P, U, R, HEART } = D;
    const col = hex(pal.sup), foot = hex('#9c968c');
    // spatial hash of track centre points (xz) to keep columns clear of other track
    const cell = 4, grid = new Map(), key = (x, z) => `${Math.floor(x / cell)},${Math.floor(z / cell)}`;
    for (let i = 0; i < N; i += 2) {
      const k = key(P[i * 3], P[i * 3 + 2]);
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(i);
    }
    const every = Math.max(1, Math.round(8.5 / D.ds));
    let count = 0;
    const marks = [];
    for (let i = 0; i < N; i += every) {
      const uy = U[i * 3 + 1];
      if (uy < 0.45) continue;
      const c = [P[i * 3] - U[i * 3] * HEART, P[i * 3 + 1] - U[i * 3 + 1] * HEART, P[i * 3 + 2] - U[i * 3 + 2] * HEART];
      const anchor = [c[0] - U[i * 3] * 0.95, c[1] - U[i * 3 + 1] * 0.95, c[2] - U[i * 3 + 2] * 0.95];
      const g = terrain.heightAt(anchor[0], anchor[2]);
      const hgt = anchor[1] - g;
      if (hgt < 1.0) continue;
      // anything else of the ride below this anchor?
      let blocked = false;
      const cx = Math.floor(anchor[0] / cell), cz = Math.floor(anchor[2] / cell);
      for (let dx = -1; dx <= 1 && !blocked; dx++) for (let dz = -1; dz <= 1 && !blocked; dz++) {
        const list = grid.get(`${cx + dx},${cz + dz}`);
        if (!list) continue;
        for (const j of list) {
          if (Math.abs(j - i) < 30) continue;
          const d = Math.hypot(P[j * 3] - anchor[0], P[j * 3 + 2] - anchor[2]);
          if (d < 3.2 && P[j * 3 + 1] < anchor[1] + 1 && P[j * 3 + 1] > g - 2) { blocked = true; break; }
        }
      }
      if (blocked) continue;
      const r = clamp(0.28 + hgt * 0.009, 0.28, 0.75);
      marks.push([i / N, 0]);
      mb.cyl([anchor[0], g - 1, anchor[2]], anchor, r, col, 10, 0, r * 0.82);
      // saddle connecting column to spine
      mb.cyl(anchor, [c[0] - U[i * 3] * 0.6, c[1] - U[i * 3 + 1] * 0.6, c[2] - U[i * 3 + 2] * 0.6], r * 0.6, col, 8);
      mb.abox([anchor[0], g + 0.3, anchor[2]], r * 2.1, 0.5, r * 2.1, foot);
      // tall columns get a pair of outrigger legs
      if (hgt > 32) {
        const rv = [R[i * 3], 0, R[i * 3 + 2]], rl = v3.norm(rv);
        for (const s of [-1, 1]) {
          const base = [anchor[0] + rl[0] * s * hgt * 0.22, 0, anchor[2] + rl[2] * s * hgt * 0.22];
          base[1] = terrain.heightAt(base[0], base[2]) - 1;
          mb.cyl(base, [anchor[0], anchor[1] - hgt * 0.35, anchor[2]], r * 0.55, col, 8);
        }
      }
      count++;
      marks[marks.length - 1][1] = mb.i.length;
    }
    return { mesh: Object.assign(mb.build(), { marks }), count };
  }

  // ---------------------------------------------------------------- forest
  function buildTrees(D, terrain, seed) {
    const R = rng(seed * 13 + 1), noise = makeNoise(seed * 5 + 11);
    const mb = new MB();
    const { N, P } = D;
    const cell = 10, grid = new Set();
    for (let i = 0; i < N; i++) {
      const x = Math.floor(P[i * 3] / cell), z = Math.floor(P[i * 3 + 2] / cell);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) grid.add(`${x + a},${z + b}`);
    }
    const b = terrain.bounds, half = b.size / 2;
    const greens = ['#2c4325', '#37522b', '#40602f', '#28401f', '#4d6433'].map(hex);
    const autumn = ['#a65a22', '#b8742e', '#86391d', '#b98c37'].map(hex);
    const trunk = hex('#4a3626');
    let n = 0;
    for (let k = 0; k < 26000 && n < 3600; k++) {
      const x = b.cx + R.range(-half * 0.92, half * 0.92), z = b.cz + R.range(-half * 0.92, half * 0.92);
      const dens = noise.fbm(x / 160, z / 160, 3);
      if (dens < -0.05 + R() * 0.2) continue;
      if (grid.has(`${Math.floor(x / cell)},${Math.floor(z / cell)}`)) continue;
      if (Math.abs(x - 10) < 80 && Math.abs(z) < 46) continue;
      const g = terrain.heightAt(x, z);
      if (g < terrain.waterY + 1.2 || g > 150) continue;
      const g2 = terrain.heightAt(x + 3, z), g3 = terrain.heightAt(x, z + 3);
      if (Math.abs(g2 - g) > 2.4 || Math.abs(g3 - g) > 2.4) continue;
      const hgt = R.range(7, 17) * (0.8 + 0.4 * dens);
      const isPine = R.chance(0.7);
      const col = R.chance(0.16) ? R.pick(autumn) : R.pick(greens);
      mb.cyl([x, g - 0.5, z], [x, g + hgt * 0.32, z], 0.22 + hgt * 0.012, trunk, 5);
      if (isPine) {
        mb.cone([x, g + hgt * 0.22, z], [x, g + hgt * 0.75, z], hgt * 0.30, col, 7);
        mb.cone([x, g + hgt * 0.48, z], [x, g + hgt, z], hgt * 0.22, v3.scale(col, 1.08), 7);
      } else {
        mb.sphere([x, g + hgt * 0.62, z], hgt * 0.3, col, 5);
      }
      n++;
    }
    return { mesh: mb.build(), count: n };
  }

  // ---------------------------------------------------------------- station & props
  function buildStation(D, pal) {
    const mb = new MB();
    const wood = hex('#8a6a4a'), roof = hex(pal.spine), concrete = hex('#bdb6aa'), dark = hex('#2a2d33'), glass = hex('#9fd4ff');
    const Y = D.STATION_Y;
    // platforms on both sides
    mb.abox([16, Y - 0.35, 3.6], 19, 0.55, 2.4, concrete);
    mb.abox([16, Y - 0.35, -3.6], 19, 0.55, 2.4, concrete);
    // roof: posts + slanted canopy
    for (let x = -1; x <= 33; x += 6.8) for (const z of [-5.6, 5.6]) mb.cyl([x, Y - 0.2, z], [x, Y + 5.6, z], 0.16, dark, 8);
    mb.box([16, Y + 6.0, 0], [19.5, 0, 0], [0, 0.18, 0], [0, 0, 7.2], roof);
    mb.box([16, Y + 6.35, 0], [18.5, 0, 0], [0, 0.18, 0], [0, 0, 5.4], v3.scale(roof, 0.7));
    // lamps under the canopy (emissive at night)
    for (let x = 2; x <= 32; x += 5) mb.abox([x, Y + 5.7, 0], 1.6, 0.06, 0.25, hex('#fff2d6'), 1);
    // queue building
    mb.abox([16, Y + 1.6, 13], 14, 2.6, 4.5, hex('#efe8dc'));
    mb.abox([16, Y + 4.35, 13], 14.6, 0.2, 5.0, dark);
    for (let x = 5; x <= 27; x += 4.4) mb.abox([x, Y + 1.8, 8.45], 1.5, 1.2, 0.05, glass, 0.6);
    // light posts around the plaza
    for (let k = 0; k < 10; k++) {
      const x = -30 + k * 10, z = k % 2 ? 22 : -16;
      mb.cyl([x, -0.5, z], [x, 5.5, z], 0.09, dark, 6);
      mb.sphere([x, 5.7, z], 0.32, hex('#ffe9b8'), 6, 1);
    }
    return mb.build();
  }

  // a single car, in its own frame: x forward, y up, z right, origin on the rail centre
  function buildCar(pal, lead, seed) {
    const mb = new MB();
    const R = rng(seed);
    const body = hex(pal.car), acc = hex(pal.accent), dark = hex('#16181c'), seat = hex('#2b2e36'), bar = hex('#ffd23f');
    const skins = ['#f1c7a5', '#d9a07a', '#a8714c', '#6b4530', '#f7d9c4'].map(hex);
    const shirts = ['#3a6ea5', '#e94f37', '#f6f7eb', '#393e41', '#44bba4', '#f2a541', '#8e7dbe'].map(hex);
    // wheel assemblies hugging the rails
    for (const z of [-0.56, 0.56]) { mb.abox([0.55, -0.05, z], 0.35, 0.22, 0.16, dark); mb.abox([-0.55, -0.05, z], 0.35, 0.22, 0.16, dark); }
    mb.abox([0, 0.22, 0], 1.25, 0.12, 0.55, dark);
    // tub
    mb.abox([0, 0.42, 0], 1.25, 0.1, 0.78, body);
    for (const z of [-0.76, 0.76]) mb.abox([0, 0.78, z], 1.25, 0.34, 0.04, body);
    mb.abox([-1.23, 0.78, 0], 0.04, 0.34, 0.78, body);
    mb.box([1.23, 0.66, 0], [0.04, 0, 0], [0, 0.22, 0], [0, 0, 0.78], body);
    for (const z of [-0.8, 0.8]) mb.abox([0, 0.95, z], 1.2, 0.05, 0.03, acc, 0.4);
    if (lead) { // low, sloped nose so the front seat sees the track
      mb.box([1.62, 0.5, 0], [0.42, -0.1, 0], [0.04, 0.16, 0], [0, 0, 0.72], body);
      mb.box([2.0, 0.42, 0], [0.06, 0, 0], [0, 0.1, 0], [0, 0, 0.6], acc, 0.3);
      for (const z of [-0.45, 0.45]) mb.sphere([2.04, 0.44, z], 0.07, hex('#fff6de'), 6, 1.2);
    }
    // two rows × two riders
    for (const x of [0.5, -0.65]) for (const z of [-0.38, 0.38]) {
      mb.abox([x - 0.32, 0.95, z], 0.06, 0.45, 0.32, seat);
      mb.abox([x - 0.05, 0.58, z], 0.28, 0.06, 0.3, seat);
      const skin = R.pick(skins), shirt = R.pick(shirts);
      mb.box([x - 0.12, 1.03, z], [0.13, 0, 0], [0, 0.28, 0], [0, 0, 0.17], shirt);
      mb.sphere([x - 0.1, 1.45, z], 0.13, skin, 7);
      mb.abox([x + 0.12, 0.85, z], 0.04, 0.04, 0.22, bar);
      const up = R.chance(0.6);
      for (const s of [-1, 1]) {
        const sh = [x - 0.1, 1.24, z + s * 0.17];
        const hand = up ? [x + 0.05 + R.range(-0.1, 0.15), 1.92, z + s * R.range(0.32, 0.45)] : [x + 0.25, 0.92, z + s * 0.2];
        mb.cyl(sh, hand, 0.05, skin, 5);
      }
    }
    return mb.build();
  }

  HL.scene = { MB, hex, PALETTES, trackLookup, buildTerrain, buildTrack, buildSupports, buildTrees, buildStation, buildCar };
})(globalThis.HL = globalThis.HL || {});
