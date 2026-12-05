// ---- COASTER SANDBOX 10.15 — PARK MODELS, PARK COACH, BUILDER POLISH
// "Good but not very good" → this update makes My Park look and feel finished:
//  · 🏗 New 3D models: every shop and facility gets its own building (a burger bar with a giant burger on the roof, a
//    round drinks kiosk with a giant cup, an ice cream cart with a parasol, a little souvenir house with balloons,
//    restrooms with his and hers doors, a six-sided info kiosk), plus new trees, bushes, flower beds, benches, lamps,
//    bins and a tiered fountain, and horses on the carousel. Each model is merged into at most three meshes, Low quality
//    uses fewer segments, and shop signs share one texture per shop type, so cheap laptops stay smooth.
//  · 👀 See it before you build it: while placing, a see-through copy of the real model follows the cursor.
//  · 🧭 Shops turn themselves to face the path you put them beside (turn them by hand with R or ↻ and they stop).
//  · 🎓 Park Coach: a hands-on tutorial for a new My Park. It points at the exact button to press, marks a good spot on
//    the ground, and checks your real park after every step. When something goes wrong (a ride with no path, a path
//    that doesn't reach the entrance, no money, land you don't own, a spot that doesn't fit) it says why in plain words
//    and offers a one-tap fix. It finishes with a $1,000 reward. Restart it any time from the 🎓 button.
// Saved: coach progress in coasterlab.v1150.* (per park). Nothing goes to a server.

const K1150 = 'coasterlab.v1150.';
function LS1150(k, d) { try { const v = localStorage.getItem(K1150 + k); return v == null ? d : JSON.parse(v) } catch (e) { return d } }
function SS1150(k, v) { try { localStorage.setItem(K1150 + k, JSON.stringify(v)) } catch (e) { } }
const esc1150 = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const LQ1150 = () => { try { return gq === 'low' } catch (e) { return false } };
const PM1150 = { seed: 1, gh: null, ghKey: '', ghMats: new Map(), ghOwn: new Set(), tip: null, tipSeen: {}, unl: new Map(), ring: null, gRing: null, last: '' };

// ---------- 1. models ----------
const MT1150 = {};
function mt1150(k) {
  if (MT1150[k]) return MT1150[k]; let m;
  if (k === 's') m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .45 });
  else if (k === 'c') m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .04 });
  else if (k === 'w') m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .06, metalness: .15, emissive: 0x0b3a48, emissiveIntensity: .35 });
  else if (k === 'e') m = new THREE.MeshBasicMaterial({ vertexColors: true });
  else m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .66, metalness: .04 });
  // holiday snow settles on matte roofs and trees, but not on the bright signature pieces (striped canopies, the giant
  // burger, cup and cone, balloons) or on metal and water, so every shop keeps its look in December
  if (k !== 'm') m.userData.noSnow108 = true;
  keep.add(m); MT1150[k] = m; return m;
}
// collects shapes by material (m matte, s shiny, w water, e glowing) and merges each group into one mesh
class Kit1150 {
  constructor() { this.p = { m: [], c: [], s: [], w: [], e: [] }; this.cm = 0; this.eu = new THREE.Euler(); this.q = new THREE.Quaternion() }
  sg(n) { return Math.max(5, Math.round(n * (LQ1150() ? .55 : 1))) }
  add(geo, c, x, y, z, rx = 0, ry = 0, rz = 0, mk = 'm', sx = 1, sy = 1, sz = 1) { if (mk === 'm' && this.cm) mk = 'c'; this.q.setFromEuler(this.eu.set(rx, ry, rz)); this.p[mk].push([geo, new THREE.Matrix4().compose(V(x, y, z), this.q, V(sx, sy, sz)), c]); return this }
  box(w, h, d, c, x, y, z, rx, ry, rz, mk) { return this.add(new THREE.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz, mk) }
  cyl(r0, r1, h, c, x, y, z, seg = 12, rx, ry, rz, mk) { return this.add(new THREE.CylinderGeometry(r0, r1, h, this.sg(seg)), c, x, y, z, rx, ry, rz, mk) }
  cylN(r0, r1, h, c, x, y, z, seg, rx, ry, rz, mk) { return this.add(new THREE.CylinderGeometry(r0, r1, h, seg), c, x, y, z, rx, ry, rz, mk) }
  sph(r, c, x, y, z, sx = 1, sy = 1, sz = 1, mk = 'm', ws = 12, hs = 8) { return this.add(new THREE.SphereGeometry(r, this.sg(ws), Math.max(4, this.sg(hs))), c, x, y, z, 0, 0, 0, mk, sx, sy, sz) }
  ico(r, c, x, y, z, det = 1, mk = 'm', sx = 1, sy = 1, sz = 1) { return this.add(new THREE.IcosahedronGeometry(r, LQ1150() ? 0 : det), c, x, y, z, 0, 0, 0, mk, sx, sy, sz) }
  cone(r, h, c, x, y, z, seg = 12, rx, ry, rz, mk) { return this.add(new THREE.ConeGeometry(r, h, this.sg(seg)), c, x, y, z, rx, ry, rz, mk) }
  tor(R, r, c, x, y, z, rs = 6, ts = 20, rx, ry, rz, mk) { return this.add(new THREE.TorusGeometry(R, r, this.sg(rs), this.sg(ts)), c, x, y, z, rx, ry, rz, mk) }
  // a striped canopy: n wedges of a cone in two colours
  stripes(r, h, c1, c2, x, y, z, n = 12) { const cm = this.cm; this.cm = 1; for (let i = 0; i < n; i++) this.add(new THREE.ConeGeometry(r, h, 2, 1, false, i * PI * 2 / n, PI * 2 / n), i % 2 ? c2 : c1, x, y, z); this.cm = cm; return this }
  into(g) { for (const k in this.p) { const L = this.p[k]; if (!L.length) continue; const me = new THREE.Mesh(mergeCol10(L), mt1150(k)); me.castShadow = k !== 'e'; me.receiveShadow = true; g.add(me); this.p[k] = [] } return g }
}
function rng1150(seed) { let a = (seed * 2654435761) >>> 0 || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
// shop signs: one texture per shop type and colour (the old code made a new one for every stall)
const SG1150 = new Map();
function sign1150(g, text, col, w, h, x, y, z, rx = 0) {
  const key = text + '|' + col + '|' + w + '|' + h; let m = SG1150.get(key);
  if (!m) { m = new THREE.MeshBasicMaterial({ map: signTex72([text], '#173038', col, 512, Math.round(512 * h / w)), side: THREE.DoubleSide }); keep.add(m); SG1150.set(key, m) }
  const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); me.position.set(x, y, z); me.rotation.x = rx; g.add(me); return me;
}
const hex1150 = c => '#' + new THREE.Color(c).getHexString();
const BULB1150 = [0xfff1a8, 0xffb35c, 0xff7ab8, 0x8fe6ff];
const ST1150 = 0xc9ced6, DK1150 = 0x2a2f38, PL1150 = 0x8d8173, WH1150 = 0xffffff;

function shopModel1150(g, type, col) {
  const k = new Kit1150(), S = SHOP80[type] || { n: type, ic: '' }, label = (S.ic + ' ' + S.n.toUpperCase()).trim();
  switch (type) {
    case 'food': {// Burger bar: striped awning, steel counter and a giant burger on the roof
      k.box(3.3, .16, 2.8, PL1150, 0, .08, 0).box(3.0, 2.25, 2.4, 0xf4e7cf, 0, 1.285, -.1).box(3.04, .62, 2.44, 0xc8402f, 0, .47, -.1).box(3.06, .06, 2.46, WH1150, 0, .79, -.1);
      k.box(2.0, .95, .06, 0x1d2a33, .25, 1.45, 1.11).box(2.12, .08, .1, WH1150, .25, 1.95, 1.13).box(.08, 1.0, .1, WH1150, -.77, 1.45, 1.13).box(.08, 1.0, .1, WH1150, 1.27, 1.45, 1.13);
      k.box(2.3, .1, .5, ST1150, .25, .98, 1.3, 0, 0, 0, 's').box(1.6, .05, .25, 0xff8a3d, .25, 1.3, .98, 0, 0, 0, 'e');
      for (const x of [-.35, .25, .85]) k.cyl(.12, .13, .05, 0xd99a4e, x, 1.06, 1.32, 10).cyl(.13, .13, .04, 0x5a2e1a, x, 1.1, 1.32, 10).sph(.12, 0xe0a457, x, 1.13, 1.32, 1, .55, 1);
      k.box(.7, 1.7, .06, 0x2a3d46, -1.08, 1.01, 1.11).box(.06, .06, .06, 0xffc23a, -.83, 1.0, 1.15, 0, 0, 0, 's');
      k.cm = 1; const n = 10, sw = 3.1 / n; for (let i = 0; i < n; i++) { const x = -1.55 + sw * (i + .5), c = i % 2 ? WH1150 : 0xe23b2e; k.box(sw + .005, .05, .82, c, x, 2.15, 1.5, .42).cyl(sw / 2, sw / 2, .05, c, x, 1.97, 1.86, 10, PI / 2) }
      k.cm = 0; for (let i = 0; i < 9; i++) k.sph(.055, BULB1150[i % 4], -1.4 + i * .35, 1.86, 1.92, 1, 1, 1, 'e', 6, 4);
      k.box(3.25, .16, 2.65, col, 0, 2.49, -.1).box(3.3, .07, 2.7, WH1150, 0, 2.6, -.1);
      const bz = -.45; k.cm = 1; k.cyl(.08, .08, .3, DK1150, 0, 2.8, bz, 8).cyl(.78, .7, .26, 0xd8964a, 0, 3.0, bz, 20).cyl(.92, .92, .06, 0x5cbf45, 0, 3.15, bz, 14).cyl(.86, .86, .22, 0x5b2f1b, 0, 3.29, bz, 20).box(1.5, .05, 1.5, 0xffc93a, 0, 3.42, bz, 0, PI / 4, 0).cyl(.8, .8, .07, 0xe03a2e, 0, 3.48, bz, 18).sph(.84, 0xe2a556, 0, 3.52, bz, 1, .62, 1, 'm', 18, 10);
      for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .2 + (i % 3) * .17, yy = 3.52 + .62 * Math.sqrt(Math.max(0, .84 * .84 - r * r)); k.sph(.045, 0xfff3d6, Math.cos(a) * r, yy, bz + Math.sin(a) * r, 1.4, .6, 1, 'm', 6, 4) }
      k.cm = 0; for (const x of [-.45, .95]) k.cyl(.035, .035, .66, DK1150, x, .49, 1.76, 6).cyl(.2, .2, .08, 0xe23b2e, x, .86, 1.76, 12);
      k.box(.5, .7, .05, 0x1f2a30, 1.48, .52, 1.62, -.22).box(.4, .5, .02, 0xfff3d6, 1.48, .55, 1.65, -.22);
      k.into(g); sign1150(g, label, hex1150(col), 2.4, .45, 0, 2.9, 1.13); return true;
    }
    case 'drink': {// Drinks stand: round kiosk, striped roof and a giant cup with a straw
      k.cyl(1.62, 1.66, .16, PL1150, 0, .08, -.05, 20).cyl(1.3, 1.3, 2.2, 0xf1f6fb, 0, 1.26, -.1, 20).cyl(1.32, 1.32, .6, col, 0, .46, -.1, 20).cyl(1.315, 1.315, .85, 0x1d2a33, 0, 1.5, -.1, 20);
      for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; k.box(.07, .9, .07, WH1150, Math.sin(a) * 1.33, 1.5, -.1 + Math.cos(a) * 1.33) }
      k.cyl(1.52, 1.52, .09, ST1150, 0, 1.0, -.1, 20, 0, 0, 0, 's');
      for (let i = 0; i < 5; i++) { const a = -.8 + i * .4; k.cyl(.07, .055, .2, [0xff4d5e, 0xffc233, 0x2fd18b][i % 3], Math.sin(a) * 1.42, 1.15, -.1 + Math.cos(a) * 1.42, 8) }
      k.cyl(1.78, 1.78, .1, col, 0, 2.38, -.1, 20).stripes(1.8, .75, col, WH1150, 0, 2.8, -.1, 12);
      for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; k.sph(.06, BULB1150[i % 4], Math.sin(a) * 1.8, 2.3, -.1 + Math.cos(a) * 1.8, 1, 1, 1, 'e', 6, 4) }
      k.cm = 1; k.cyl(.5, .38, 1.0, 0xff4d5e, 0, 3.66, -.1, 16).cyl(.48, .43, .16, WH1150, 0, 3.8, -.1, 16).cyl(.54, .54, .1, WH1150, 0, 4.2, -.1, 16).sph(.47, 0xf4f8ff, 0, 4.24, -.1, 1, .33, 1);
      k.cyl(.05, .05, .9, 0x2fd18b, .14, 4.62, -.1, 8, 0, 0, -.25).cyl(.24, .24, .05, 0xffe14d, -.47, 4.0, .05, 14, PI / 2, 0, .3);
      k.cm = 0; k.box(.7, .55, .5, 0x2f8be0, 1.18, .44, 1.28).box(.74, .08, .54, WH1150, 1.18, .75, 1.28);
      k.cyl(.03, .03, 1.6, DK1150, -1.3, .96, 1.32, 6).cyl(.35, .35, .05, WH1150, -1.3, .8, 1.32, 12).stripes(.62, .3, col, WH1150, -1.3, 1.9, 1.32, 8);
      k.into(g); sign1150(g, label, hex1150(col), 2.2, .38, 0, 2.15, 1.36); return true;
    }
    case 'icecream': {// Ice cream cart: wheels, freezer lids, a striped parasol and a giant cone
      k.box(3.0, .04, 2.4, 0xf6dbe8, 0, .02, 0);
      k.box(2.3, .95, 1.2, 0xfff4f8, 0, .95, .05).box(2.32, .35, 1.22, col, 0, .66, .05).box(2.33, .08, 1.23, 0x7fe0c4, 0, .9, .05).box(2.36, .05, 1.26, ST1150, 0, 1.43, .05, 0, 0, 0, 's');
      for (const x of [-.55, .55]) k.cyl(.32, .32, 1.05, 0xd9f3ff, x, 1.45, .05, 14, PI / 2, 0, 0, 's');
      for (const z of [-.62, .72]) k.cyl(.42, .42, .1, DK1150, -.7, .42, z, 16, PI / 2).cyl(.13, .13, .13, 0xffc23a, -.7, .42, z, 10, PI / 2, 0, 0, 's');
      for (const z of [-.42, .52]) k.box(.08, .48, .08, DK1150, .85, .24, z);
      k.cyl(.035, .035, .95, ST1150, 1.45, 1.25, .05, 8, PI / 2, 0, 0, 's'); for (const z of [-.38, .48]) k.box(.34, .04, .04, ST1150, 1.3, 1.25, z, 0, 0, 0, 's');
      k.cyl(.04, .04, 2.4, WH1150, -.1, 2.6, .05, 6).stripes(1.65, .6, col, WH1150, -.1, 4.1, .05, 12).sph(.08, col, -.1, 4.44, .05);
      k.cm = 1; for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; k.sph(.07, i % 2 ? col : WH1150, -.1 + Math.sin(a) * 1.62, 3.78, .05 + Math.cos(a) * 1.62, 1, 1, 1, 'm', 6, 4) }
      k.cyl(.04, .04, 1.7, ST1150, -1.32, .85, .95, 6).cone(.28, .75, 0xd9a35f, -1.32, 1.95, .95, 12, PI).sph(.3, 0xff8fc2, -1.32, 2.42, .95).sph(.27, 0x8de3c7, -1.32, 2.76, .95).sph(.09, 0xe0283a, -1.32, 3.06, .95, 1, 1, 1, 's');
      k.cm = 0; for (let i = 0; i < 3; i++) k.cyl(.12, .1, .14, [0xffd6e8, 0xfff1c9, 0xc9f3e4][i], .2 + i * .3, 1.52, .45, 10);
      k.into(g); sign1150(g, label, hex1150(col), 2.1, .4, 0, .95, .67); return true;
    }
    case 'gifts': {// Souvenir shop: a little house, a window full of toys and a bunch of balloons
      k.box(3.3, .16, 2.8, PL1150, 0, .08, -.05).box(3.0, 2.0, 2.3, 0xf2ebff, 0, 1.16, -.1).box(3.04, .45, 2.34, col, 0, .385, -.1);
      for (const x of [-1.5, 1.5]) for (const z of [-1.25, 1.05]) k.box(.14, 2.0, .14, WH1150, x, 1.16, z);
      k.box(2.98, 1.7, 1.7, 0xf2ebff, 0, 2.16, -.1, PI / 4);
      k.cm = 1; for (const sgn of [1, -1]) k.box(3.45, .12, 1.95, 0x6a46c9, 0, 2.7, -.1 + sgn * .69, sgn * PI / 4);
      k.cyl(.08, .08, 3.55, 0xffd36a, 0, 3.4, -.1, 8, 0, 0, PI / 2, 's'); k.cm = 0;
      k.box(1.6, 1.05, .06, 0x1d2a33, .45, 1.28, 1.06).box(1.72, .07, .1, WH1150, .45, 1.83, 1.08).box(1.72, .07, .1, WH1150, .45, .74, 1.08).box(.06, 1.05, .1, WH1150, .45, 1.28, 1.08);
      k.box(1.5, .04, .22, WH1150, .45, 1.08, .98);
      k.sph(.13, 0x9a6a3c, .1, 1.24, .98).sph(.1, 0x9a6a3c, .1, 1.44, .98).sph(.04, 0x9a6a3c, .02, 1.53, .98).sph(.04, 0x9a6a3c, .18, 1.53, .98).sph(.1, 0xff4d5e, .5, 1.2, .98).box(.18, .18, .18, 0x36a7ff, .85, 1.19, .98, 0, .5).sph(.09, 0xffc233, 1.05, 1.19, .98);
      k.box(.18, .22, .14, 0x2fd18b, .1, 1.62, .98).box(.22, .16, .14, 0xff7a3d, .5, 1.6, .98).cone(.1, .24, 0x9b6bff, .85, 1.64, .98, 8);
      k.box(.7, 1.6, .06, col, -1.0, .96, 1.06).box(.4, .5, .07, 0xbfe6ff, -1, 1.35, 1.08, 0, 0, 0, 's').sph(.04, 0xffc23a, -.75, .95, 1.11, 1, 1, 1, 's');
      k.box(1.6, .18, .22, 0x8a5a33, .45, .62, 1.17); for (let i = 0; i < 6; i++) k.ico(.08, BULB1150[i % 4], -.15 + i * .24, .76, 1.17, 0);
      const bal = [[1.38, 3.25, 1.25, 0xff3d6b], [1.6, 3.0, 1.0, 0xffc233], [1.15, 2.95, 1.05, 0x36a7ff], [1.45, 2.75, 1.45, 0x2fd18b], [1.25, 3.5, 1.4, 0x9b6bff]];
      for (const [x, y, z, c] of bal) { k.sph(.2, c, x, y, z, 1, 1.15, 1, 's', 10, 8); const len = y - .3, mx = (x + 1.4) / 2, mz = (z + 1.3) / 2; k.box(.012, len, .012, WH1150, mx, .3 + len / 2 - .1, mz, (z - 1.3) / len, 0, -(x - 1.4) / len) }
      k.box(.16, .14, .16, DK1150, 1.4, .23, 1.3);
      k.into(g); sign1150(g, label, hex1150(col), 2.3, .42, 0, 2.32, 1.08, -PI / 4); return true;
    }
    case 'toilets': {// Restrooms: blue and pink doors with signs, flat roof with a vent and a solar panel, hedges
      k.box(3.3, .16, 2.8, PL1150, 0, .08, -.05).box(3.0, 2.2, 2.2, 0xe6f2ec, 0, 1.26, -.15).box(3.04, .5, 2.24, 0x2f9a6a, 0, .41, -.15).box(.25, 2.2, .12, 0x2f9a6a, 0, 1.26, .98);
      for (const [x, dc, w] of [[-.75, 0x3d7fe0, 0], [.75, 0xe05a9a, 1]]) {
        k.box(.78, 1.65, .06, dc, x, .99, .97).box(.05, .2, .05, ST1150, x + .28, 1.0, 1.01, 0, 0, 0, 's');
        k.cyl(.22, .22, .04, WH1150, x, 2.06, 1.0, 16, PI / 2).sph(.05, DK1150, x, 2.15, 1.03);
        if (w) k.cone(.08, .16, DK1150, x, 2.01, 1.03, 8); else k.box(.09, .15, .03, DK1150, x, 2.01, 1.03);
      }
      k.box(3.4, .14, 2.6, col, 0, 2.43, -.1).box(3.44, .06, 2.64, WH1150, 0, 2.52, -.1).box(.6, .35, .6, ST1150, -.8, 2.72, -.45, 0, 0, 0, 's').box(1.1, .05, .8, 0x1d3557, .6, 2.68, -.5, -.3, 0, 0, 's');
      for (const x of [-1.33, 1.33]) { k.box(.52, .36, .52, 0x8a5a33, x, .34, 1.32); for (let i = 0; i < 3; i++) k.ico(.22, [0x2f9a4f, 0x3fae5a, 0x268a45][i], x + (i - 1) * .12, .66 + (i % 2) * .1, 1.32 + (i % 2 ? .06 : -.05), 1) }
      k.into(g); sign1150(g, label, hex1150(col), 2.4, .45, 0, 2.86, .95); return true;
    }
    case 'info': {// Info & first aid: six-sided kiosk, a big blue "i" on the roof, a first aid sign and a park map
      const ry = PI / 6; k.cylN(1.62, 1.68, .16, PL1150, 0, .08, 0, 6, 0, ry).cylN(1.25, 1.25, 2.2, WH1150, 0, 1.26, -.1, 6, 0, ry).cylN(1.27, 1.27, .55, col, 0, .43, -.1, 6, 0, ry).cylN(1.265, 1.265, .8, 0x1d2a33, 0, 1.5, -.1, 6, 0, ry);
      k.box(1.5, .08, .45, ST1150, 0, 1.05, 1.08, 0, 0, 0, 's').cylN(1.72, 1.72, .1, WH1150, 0, 2.38, -.1, 6, 0, ry).add(new THREE.ConeGeometry(1.78, .8, 6), 0x1aa6c4, 0, 2.82, -.1, 0, ry, 0, 'c');
      k.cyl(.05, .05, .35, DK1150, 0, 3.3, -.1, 6).sph(.42, 0x1e88e5, 0, 3.62, -.1, 1, 1, 1, 's', 16, 10).box(.1, .3, .06, WH1150, 0, 3.55, .32).sph(.065, WH1150, 0, 3.8, .3);
      k.cyl(.04, .04, 1.8, ST1150, 1.42, 1.06, 1.25, 6).box(.62, .62, .06, WH1150, 1.42, 1.95, 1.25).box(.42, .13, .07, 0xe0283a, 1.42, 1.95, 1.27).box(.13, .42, .07, 0xe0283a, 1.42, 1.95, 1.27);
      for (const x of [-1.6, -1.1]) k.box(.05, .9, .05, DK1150, x, .6, 1.25); k.box(.9, .6, .05, 0x2f4f3a, -1.35, 1.2, 1.27, -.2).box(.7, .04, .06, 0xd8c59c, -1.35, 1.25, 1.3, -.2).box(.04, .4, .06, 0xd8c59c, -1.45, 1.2, 1.3, -.2).sph(.05, 0xff3d6b, -1.2, 1.32, 1.31, 1, 1, 1, 'e', 6, 4);
      k.into(g); sign1150(g, label, hex1150(col), 1.9, .34, 0, 2.15, 1.13); return true;
    }
  }
  return false;
}
{ const s0 = shop3d80; shop3d80 = function (g, type, col) { try { if (shopModel1150(g, type, col)) return g } catch (e) { console.warn('10.15 shop', e) } return s0.apply(this, arguments) } }

function decoModel1150(g, C) {
  const r = rng1150(PM1150.seed), k = new Kit1150();
  switch (C.model) {
    case 'tree': {
      const h = 1.9 + r() * .7, G = [0x2f9a4f, 0x3fae5a, 0x268a45, 0x56b94f, 0x1f7d40]; k.cyl(.17, .3, h, 0x6b4a30, 0, h / 2, 0, 7).cyl(.42, .3, .2, 0x5d3f28, 0, .1, 0, 7);
      k.cyl(.07, .1, .9, 0x6b4a30, .3, h - .1, .1, 5, .2, 0, -.7);
      k.ico(1.0 + r() * .2, G[r() * 5 | 0], 0, h + .85, 0, 1, 'm', 1, .9, 1);
      const a0 = r() * PI * 2; for (let i = 0; i < 4; i++) { const a = a0 + i * PI / 2 + r() * .5, d = .85 + r() * .25; k.ico(.66 + r() * .22, G[r() * 5 | 0], Math.cos(a) * d, h + .35 + r() * .7, Math.sin(a) * d, 1) }
      k.ico(.62, G[r() * 5 | 0], r() * .4 - .2, h + 1.75, r() * .4 - .2, 1);
      if (r() < .3) for (let i = 0; i < 6; i++) { const a = r() * PI * 2, y = h + .3 + r() * 1.3; k.ico(.09, r() < .5 ? 0xff6b6b : 0xffd36a, Math.cos(a) * 1.15, y, Math.sin(a) * 1.15, 0) }
      break;
    }
    case 'bush': {
      const G = [0x3a9a4a, 0x4cae55, 0x2e8a40]; for (let i = 0; i < 4; i++) { const a = i * 1.7 + r(), d = i ? .38 : 0; k.ico(.42 + r() * .2, G[i % 3], Math.cos(a) * d, .45 + (i ? 0 : .15), Math.sin(a) * d, 1, 'm', 1, .85, 1) }
      if (r() < .6) { const fc = [0xff6fb5, 0xffffff, 0xffd23f][r() * 3 | 0]; for (let i = 0; i < 6; i++) { const a = r() * PI * 2; k.ico(.07, fc, Math.cos(a) * .55, .55 + r() * .4, Math.sin(a) * .55, 0) } }
      break;
    }
    case 'flowers': {
      const stn = 0xc4bbad; k.box(3.0, .26, .16, stn, 0, .13, .85).box(3.0, .26, .16, stn, 0, .13, -.85).box(.16, .26, 1.86, stn, 1.42, .13, 0).box(.16, .26, 1.86, stn, -1.42, .13, 0).box(2.7, .2, 1.56, 0x5b3a24, 0, .12, 0);
      const pal = [[0xff5a6e, 0xffc233, 0xff6fb5, 0xffffff], [0x9b6bff, 0xff6fb5, 0xffffff, 0x8fd3ff], [0xffc233, 0xff7a3d, 0xff5a6e, 0xfff3c4]][r() * 3 | 0];
      const n = LQ1150() ? 12 : 22; for (let i = 0; i < n; i++) { const x = -1.18 + (i % 11) * .236 + (r() - .5) * .1, z = (i < 11 ? -.38 : .38) + (r() - .5) * .25, h = .3 + r() * .25; k.cylN(.022, .022, h, 0x3d8b3a, x, .22 + h / 2, z, 4); k.ico(.12 + r() * .04, pal[i % 4], x, .26 + h, z, 0); if (i % 2) k.ico(.1, 0x4f9e43, x + .07, .3, z, 0, 'm', 1, .45, 1) }
      break;
    }
    case 'bench': {
      const wd = 0xa8743f; for (const x of [-1.05, 1.05]) { k.box(.08, .45, .5, DK1150, x, .23, 0).box(.08, .06, .55, DK1150, x, .72, .03).box(.06, .78, .06, DK1150, x, .78, -.27, -.15).box(.08, .04, .6, DK1150, x, .05, 0) }
      for (let i = 0; i < 3; i++) k.box(2.3, .05, .13, wd, 0, .5, -.16 + i * .16);
      for (let i = 0; i < 3; i++) k.box(2.3, .11, .04, wd, 0, .74 + i * .15, -.31 - i * .022, -.15);
      break;
    }
    case 'lamp': {
      k.cylN(.22, .3, .35, DK1150, 0, .18, 0, 8).cyl(.06, .085, 2.85, DK1150, 0, 1.75, 0, 8).cyl(.13, .13, .12, 0xc9a24a, 0, 1.15, 0, 8, 0, 0, 0, 's').cyl(.12, .1, .12, 0xc9a24a, 0, 3.12, 0, 8, 0, 0, 0, 's');
      k.cylN(.22, .17, .06, DK1150, 0, 3.12, 0, 6).cone(.32, .32, DK1150, 0, 3.66, 0, 8).sph(.06, 0xc9a24a, 0, 3.86, 0, 1, 1, 1, 's', 6, 4);
      k.box(.62, .05, .05, DK1150, .3, 2.85, 0).box(.012, .25, .012, DK1150, .56, 2.72, 0).sph(.17, 0x8a5a33, .56, 2.55, 0, 1, .6, 1);
      for (let i = 0; i < 5; i++) k.ico(.07, [0xff5a6e, 0xffffff, 0xff6fb5][i % 3], .56 + Math.cos(i * 1.3) * .12, 2.66, Math.sin(i * 1.3) * .12, 0);
      k.into(g); const gl = new THREE.Mesh(new THREE.CylinderGeometry(.2, .15, .45, 8), TY.lampM || (TY.lampM = new THREE.MeshStandardMaterial({ color: 0xfff2cc, roughness: .4, emissive: 0xffd28a, emissiveIntensity: .3 }))); gl.position.y = 3.38; g.add(gl); return true;
    }
    case 'bin': {
      k.cyl(.33, .33, .06, DK1150, 0, .03, 0, 12).cyl(.3, .27, .8, 0x2f7d4a, 0, .44, 0, 12);
      for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; k.box(.05, .72, .04, 0x24653b, Math.sin(a) * .3, .44, Math.cos(a) * .3, 0, a) }
      k.cyl(.33, .33, .06, 0xc9a24a, 0, .78, 0, 12, 0, 0, 0, 's').sph(.32, 0x23272e, 0, .82, 0, 1, .45, 1).box(.24, .07, .06, 0x0d0f12, 0, .9, .24, -.6).box(.16, .16, .02, 0x2fd18b, 0, .45, .31);
      break;
    }
    case 'fountain': {
      const stn = 0xd2ccc2; k.cyl(2.0, 2.1, .55, stn, 0, .28, 0, 24).cyl(1.82, 1.82, .04, 0x3fc2dc, 0, .52, 0, 24, 0, 0, 0, 'w').tor(1.95, .1, 0xe4ddd0, 0, .56, 0, 6, 24, PI / 2);
      k.cyl(.35, .45, 1.2, stn, 0, 1.1, 0, 12).cyl(.95, .35, .3, stn, 0, 1.75, 0, 18).cyl(.85, .85, .03, 0x3fc2dc, 0, 1.88, 0, 18, 0, 0, 0, 'w').cyl(.18, .24, .8, stn, 0, 2.3, 0, 10).cyl(.5, .2, .2, stn, 0, 2.75, 0, 14).cyl(.42, .42, .03, 0x3fc2dc, 0, 2.84, 0, 14, 0, 0, 0, 'w').sph(.16, 0xffd36a, 0, 3.0, 0, 1, 1, 1, 's');
      k.cyl(.04, .1, .65, 0xd6f6ff, 0, 3.4, 0, 8, 0, 0, 0, 'e');
      const nj = LQ1150() ? 4 : 8; for (let i = 0; i < nj; i++) { const a = i / nj * PI * 2; k.cyl(.035, .05, .78, 0xcdf3ff, Math.cos(a) * 1.05, 1.42, Math.sin(a) * 1.05, 5, Math.sin(a) * .35, 0, -Math.cos(a) * .35, 'e'); k.cyl(.03, .04, .42, 0xcdf3ff, Math.cos(a) * .55, 2.6, Math.sin(a) * .55, 5, Math.sin(a) * .45, 0, -Math.cos(a) * .45, 'e') }
      k.into(g); g.scale.setScalar(.85); return true;
    }
    default: return false;
  }
  k.into(g); return true;
}
{ const d0 = decoModel10; decoModel10 = function (g, C) { try { if (C && decoModel1150(g, C)) return } catch (e) { console.warn('10.15 deco', e) } return d0.apply(this, arguments) } }
// objBuild10 tells the models which object they are, so every tree is a little different (and stays the same on reload)
{ const b0 = objBuild10; objBuild10 = function (o) { PM1150.seed = (o && typeof o.id === 'number' ? o.id : 1) * 7 + (o ? o.x * 31 + o.z * 17 : 0); return b0.apply(this, arguments) } }
// carousel horses get heads, legs, tails and saddles; the canopy gets a ring of lights
{ const a0 = att3d80; att3d80 = function (type, g, anim, col) {
  const r = a0.apply(this, arguments);
  if (type === 'carousel') try {
    let rot = null; g.traverse(q => { if (!rot && q.isGroup && q.userData.a80) rot = q });
    if (rot) {
      const sad = lmat80(0xe23b2e, .5), gold = lmat80(0xffc233, .35, .6); rot.children.filter(q => q.isMesh && q.userData.a80 && q.geometry && q.geometry.parameters && Math.abs(q.geometry.parameters.depth - .95) < .01).forEach(h => {
        const m = h.material, add = (w, hh, d, x, y, z, rx, mm) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), mm || m); b.position.set(x, y, z); b.rotation.x = rx || 0; b.castShadow = true; h.add(b) };
        add(.2, .46, .22, 0, .32, .4, -.5); add(.18, .22, .42, 0, .56, .6, .1); add(.06, .2, .3, 0, .62, .36, -.4); add(.36, .08, .34, 0, .27, -.02, 0, sad);
        for (const sx of [-.1, .1]) for (const sz of [-.32, .32]) add(.07, .42, .07, sx, -.38, sz, sz > 0 ? -.5 : .5); add(.06, .32, .06, 0, .05, -.55, .7); add(.04, .5, .04, 0, .6, 0, 0, gold);
      });
      const bm = MT1150.bulb || (MT1150.bulb = (keep.add(new THREE.MeshBasicMaterial({ color: 0xfff1a8 })), [...keep].pop())); const n = LQ1150() ? 12 : 24;
      for (let i = 0; i < n; i++) { const a = i / n * PI * 2, b = new THREE.Mesh(new THREE.SphereGeometry(.08, 6, 4), bm); b.position.set(Math.cos(a) * 3.82, 3.0, Math.sin(a) * 3.82); rot.add(b) }
    }
  } catch (e) { console.warn('10.15 carousel', e) }
  return r;
} }

// ---------- 2. see the real model while placing it; shops face the path ----------
// shared materials get one cached see-through twin; one-off materials (like a ride's name sign) are cloned and the original freed
function ghostMat1150(m) {
  if (!m) return m; const shared = keep.has(m) || Object.values(TYM).includes(m) || m === TY.lampM;
  let g = shared && PM1150.ghMats.get(m); if (g) return g;
  if (m.vertexColors) g = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .55, depthWrite: false });
  else g = new THREE.MeshBasicMaterial({ color: m.color ? m.color.clone() : 0xffffff, map: m.map || null, transparent: true, opacity: .55, depthWrite: false, side: m.side });
  if (shared) { keep.add(g); PM1150.ghMats.set(m, g) } else { PM1150.ghOwn.add(g); m.dispose() }
  return g;
}
function ghostModelClear1150() { if (PM1150.gh) { try { objDispose10(PM1150.gh) } catch (e) { } PM1150.gh = null } PM1150.ghOwn.clear(); PM1150.ghKey = '' }
function ghostModel1150() {
  const T_ = TY.tool, G_ = TY.ghost; if (!T_ || T_.k !== 'place' || !G_) { if (PM1150.gh) ghostModelClear1150(); return }
  const tmp = newObj10(T_.key, G_.ax, G_.az, T_.r), inf = objInfo10(tmp); if (!inf || inf.t === 'coaster') { if (PM1150.gh) ghostModelClear1150(); return }
  const key = T_.key + '|' + T_.r;
  if (PM1150.ghKey !== key) {
    ghostModelClear1150(); tmp.id = -1; tmp.rt = rideRt10(tmp, inf); let g = null;
    try { g = objBuild10(tmp) } catch (e) { return }
    g.traverse(q => { if (q.isMesh) { q.material = Array.isArray(q.material) ? q.material.map(ghostMat1150) : ghostMat1150(q.material); q.castShadow = false; q.receiveShadow = false; q.renderOrder = 7 } if (q.isGroup && q.userData.sign) q.visible = true });
    PM1150.gh = g; PM1150.ghKey = key; TY.ghostG.add(g);
  }
  const w = objWorld10(tmp), y = (() => { try { return Math.max(0, tileH1140(G_.ax, G_.az)) } catch (e) { return 0 } })();
  PM1150.gh.position.set(w.x, y, w.z); PM1150.gh.rotation.y = w.ry;
  const bad = !!G_.why; for (const m of [...PM1150.ghMats.values(), ...PM1150.ghOwn]) { if (m.vertexColors) m.color.setHex(bad ? 0xff7070 : 0xffffff); m.opacity = bad ? .4 : .6 }
}
// which way a 1×1 stall should face so its counter opens onto a path: r0 +z, r1 −x, r2 −z, r3 +x
const FACE1150 = [[0, 1], [-1, 0], [0, -1], [1, 0]];
function faceFor1150(i, j, r) {
  const pathAt = (a, b) => inG10(a, b) && !!TY.path[tI10(a, b)];
  const has = q => { const [dx, dz] = FACE1150[q]; return pathAt(i + dx, j + dz) };
  if (has(r)) return r; for (let q = 0; q < 4; q++) if (has(q)) return q; return r;
}
{ const g0 = ghostSet10; ghostSet10 = function (i, j) {
  const T_ = TY.tool;
  if (T_ && T_.k === 'place' && !T_.man1150) { const c = CAT10[T_.key]; if (c && (c.t === 'shop' || c.t === 'fac') && c.w === 1 && c.d === 1) { const [ax, az] = ghostAnchor10(T_.key, T_.r, i, j); const r = faceFor1150(ax, az, T_.r); if (r !== T_.r) { T_.r = r; T_.auto1150 = true } } }
  const out = g0.apply(this, arguments); try { ghostModel1150() } catch (e) { } return out;
} }
{ const c0 = ghostClear10; ghostClear10 = function () { const out = c0.apply(this, arguments); try { ghostModelClear1150() } catch (e) { } return out } }
{ const t0 = tyAct10; tyAct10 = function (a, v_) { if (a === 'rot' && TY.tool && TY.tool.k === 'place') TY.tool.man1150 = true; return t0.apply(this, arguments) } }

// ---------- 3. Park Coach: a hands-on tutorial that watches the real park ----------
const linked1150 = o => !!(o && o.rt && o.rt.linked);
const objsOf1150 = f => (TY.park ? TY.park.objs : []).filter(o => { const c = objInfo10(o); return c && f(c, o) });
const isRide1150 = c => c.t === 'flat' || c.t === 'coaster';
function coachKey1150() { return TY.park ? 'coach.' + TY.park.id : '' }
function coachOn1150() { const P_ = TY.park; if (!P_ || P_.mode !== 'career' || TY.visit) return false; const s = LS1150(coachKey1150(), null); return !!(s && s.on) }
function coachStep1150() { const s = LS1150(coachKey1150(), null); return s && typeof s.n === 'number' ? s.n : 0 }
function coachSet1150(o) { const s = Object.assign({ on: true, n: 0 }, LS1150(coachKey1150(), {}) || {}, o); SS1150(coachKey1150(), s) }
function coachStart1150() { if (!TY.park || TY.park.mode !== 'career' || TY.visit) { toast10('🎓 The Park Coach runs in your own My Park', 'pc1150'); return } SS1150(coachKey1150(), { on: true, n: 0 }); PM1150.last = ''; coachDraw1150(true) }
// a good free spot of w×d tiles beside a path near the entrance, with the path side touching (for the green target)
function spotFor1150(w, d) {
  const P_ = TY.park; let best = null, bs = 1e9; const gi = GATE_I10, gj = GATE_J10;
  for (let j = gj - 1; j >= Math.max(0, gj - 16); j--) for (let i = Math.max(0, gi - 10); i <= Math.min(GW10 - w, gi + 10); i++) {
    let ok = true, touch = false;
    for (let a = 0; a < w && ok; a++) for (let b = 0; b < d && ok; b++) { const x = i + a, z = j + b; if (!inG10(x, z)) { ok = false; break } const k = tI10(x, z); if (!TY.own[k] || TY.occ[k] || TY.path[k] || (TY.air && TY.air[k])) ok = false }
    if (!ok) continue;
    for (let a = -1; a <= w && !touch; a++) for (let b = -1; b <= d && !touch; b++) { if ((a >= 0 && a < w) && (b >= 0 && b < d)) continue; if ((a === -1 || a === w) && (b === -1 || b === d)) continue; const x = i + a, z = j + b; if (inG10(x, z) && TY.path[tI10(x, z)]) touch = true }
    if (!touch) continue; const s = Math.abs(i + w / 2 - gi) + Math.abs(j + d / 2 - (gj - 5)) * .7; if (s < bs) { bs = s; best = [i, j] }
  }
  return best;
}
// the tutorial: each step says what to do and is checked against the park itself
const STEPS1150 = [
  { id: 'ride', t: 'Build your first ride 🎠', done: () => objsOf1150(c => c.t === 'flat' || c.t === 'coaster').length > 0, key: 'carousel', cat: 'flat', what: 'Carousel', why: 'Families love it and it is cheap.' },
  { id: 'link', t: 'Join it to a path 🛤', done: () => objsOf1150(isRide1150).some(linked1150) },
  { id: 'food', t: 'Feed your visitors 🍔', done: () => objsOf1150(c => c.sells === 'food').some(linked1150), key: 'burger', cat: 'shop', what: 'Burger Bar', why: 'Hungry visitors get grumpy and go home.' },
  { id: 'drink', t: 'Something to drink 🥤', done: () => objsOf1150(c => c.sells === 'drink').some(linked1150), key: 'drinks', cat: 'shop', what: 'Drinks Stand', why: 'Thirsty visitors leave early, and drinks sell fast.' },
  { id: 'wc', t: 'Restrooms 🚻', done: () => objsOf1150(c => c.sells === 'wc').some(linked1150), key: 'toilet', cat: 'shop', what: 'Restrooms', why: 'Everyone needs one sooner or later.' },
  { id: 'deco', t: 'Make it pretty 🌳', done: () => objsOf1150(c => c.t === 'deco').length >= 3, key: 'tree', cat: 'deco', what: 'Tree', why: 'Pretty parks make visitors happier. Place 3 pieces of scenery (trees, flowers or benches).' },
  { id: 'watch', t: 'Watch them ride ⏩', done: () => TY.guests.some(g => g.rides > 0) },
];
const el1150 = sel => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' ? e : null };
// what to show right now for a step: the line, the button to point at and a world spot to mark
function coachNow1150(S) {
  const T_ = TY.tool, cat = TY.ui.cat, G_ = TY.ghost; const out = { line: '', ring: null, spot: null, btns: [] };
  if (S.key) {
    const c = CAT10[S.key];
    if (S.id === 'deco' && objsOf1150(c => c.t === 'deco').length) out.line = `${objsOf1150(c => c.t === 'deco').length} of 3 placed. Keep going! `;
    if (T_ && T_.k === 'place') {
      const w = c ? c.w : 1, d = c ? c.d : 1, sp = spotFor1150(w, d); out.spot = sp ? [sp[0] + w / 2 - .5, sp[1] + d / 2 - .5, Math.max(w, d)] : null;
      if (G_ && G_.why) out.line += `⚠ ${G_.why}. ${/own|land/i.test(G_.why) ? 'That land isn’t yours yet. ' : /money/i.test(G_.why) ? '' : 'Move it to a green spot. '}${out.spot ? 'Try the glowing ring.' : ''}`;
      else { out.line += mobile ? 'Green means it fits. Tap ✓ Build.' : 'Green means it fits. Click to build it there.'; out.ring = '#tyPlace [data-ty="build"]' }
      if (out.spot) out.btns.push(['spot', '📍 Use the ring']);
    } else if (cat === S.cat) { out.line += `Pick the ${S.what}. ${S.why}`; out.ring = `#tyTray [data-ty="pick"][data-v="${S.key}"]` }
    else { out.line += `Tap ${({ flat: '🎠 Rides', shop: '🍔 Shops', deco: '🌳 Scenery' })[S.cat]} below, then pick the ${S.what}.`; out.ring = `#tyBar [data-ty="cat"][data-v="${S.cat}"]` }
    return out;
  }
  if (S.id === 'link') {
    const o = objsOf1150(isRide1150)[0]; if (!o) return out; const sel = TY.sel && TY.sel.id === o.id;
    out.spot = [o.x + (CAT10[o.k] ? (CAT10[o.k].w - 1) / 2 : 0), o.z + (CAT10[o.k] ? (CAT10[o.k].d - 1) / 2 : 0), 3];
    if (T_ && T_.k === 'path') { out.line = 'Drag from the grey path to any side of your ride. Visitors only walk on paths.' }
    else if (sel && el1150('#tyCard [data-ty="link1140"]')) { out.line = 'Visitors can’t reach it yet. Tap 🛤 Connect and a path is built for you.'; out.ring = '#tyCard [data-ty="link1140"]' }
    else { out.line = 'Your ride has no path, so nobody can reach it. Tap the ride to open it.'; out.btns.push(['selRide', '👆 Open my ride']) }
    return out;
  }
  if (S.id === 'watch') {
    const sp = TY.park.speed; out.line = sp >= 2 ? 'Visitors are coming in. Watch one get on your ride!' : 'Visitors walk in from the gate. Tap ⏩ to speed up time.'; if (sp < 2) out.ring = '#tyIn [data-ty="sp"][data-v="2"], [data-ty="sp"][data-v="2"]'; return out;
  }
  return out;
}
function coachAct1150(a) {
  const P_ = TY.park; if (!P_) return;
  if (a === 'skip') { coachSet1150({ on: false }); toast10('🎓 Coach off. Start it again any time with the 🎓 button', 'pc1150'); coachDraw1150(true); return }
  if (a === 'min') { coachSet1150({ min: !(LS1150(coachKey1150(), {}) || {}).min }); PM1150.last = ''; coachDraw1150(true); return }
  if (a === 'spot') { const S = STEPS1150[coachStep1150()], c = S && CAT10[S.key]; const sp = c && spotFor1150(c.w, c.d); if (sp && TY.tool && TY.tool.k === 'place') { ghostSet10(sp[0] + (c.w - 1) / 2 | 0, sp[1] + (c.d - 1) / 2 | 0); camFocus10(tX10(sp[0]), tZ10(sp[1])); placeBar10() } return }
  if (a === 'selRide') { const o = objsOf1150(isRide1150)[0]; if (o) { TY.sel = { id: o.id }; TY.ui.cardTab = 'main'; tyUi10(); cardDraw10(); camFocus10(tX10(o.x), tZ10(o.z)) } return }
  if (a === 'done') { coachSet1150({ on: false, fin: 1 }); coachDraw1150(true); return }
  if (a.startsWith('tip:')) return tipAct1150(a.slice(4));
}
function coachDraw1150(force) {
  const root = document.getElementById('ty10'); if (!root || !TY.on) return; let el = document.getElementById('pc1150');
  if (!el) { el = document.createElement('div'); el.id = 'pc1150'; el.className = 'panel'; el.setAttribute('role', 'status'); el.hidden = true; root.appendChild(el); el.addEventListener('click', e => { const b = e.target.closest('[data-pc]'); if (b) { e.preventDefault(); coachAct1150(b.dataset.pc) } }) }
  const on = coachOn1150(), pk = document.getElementById('pk72'), blocked = TY.pov || !document.getElementById('tyDay').hidden || (pk && !pk.hidden);
  const tip = tipNow1150(), st = LS1150(coachKey1150(), {}) || {};
  document.body.classList.toggle('pc1150on', !!(on || tip) && !blocked);
  if (blocked || (!on && !tip)) { el.hidden = true; ringTo1150(null); spotTo1150(null); return }
  let h, ring = null, spot = null;
  if (on) {
    let n = coachStep1150(); while (n < STEPS1150.length && (() => { try { return STEPS1150[n].done() } catch (e) { return false } })()) { n++; coachSet1150({ n }); if (n < STEPS1150.length) { try { sfx('ok') } catch (e) { } } }
    if (n >= STEPS1150.length) {
      if (!st.paid) { coachSet1150({ paid: 1 }); try { earn10('prize', 1000) } catch (e) { } try { if (fxOn) confettiSmall() } catch (e) { } }
      h = `<div class="pgH"><small>🎓 Park Coach</small><span class="pgCash">🏆 $1,000</span></div><b class="pgN">You run a theme park now! 🎉</b><p>Rides, food, drinks, restrooms and scenery: that's the recipe. Your goals take it from here, and the 🌡 Needs map shows what visitors are missing.</p><div class="pgB"><button class="btn primary" data-pc="done">Let's go</button></div>`;
    } else {
      const S = STEPS1150[n], now = coachNow1150(S); ring = now.ring; spot = now.spot;
      h = st.min ? `<button class="pgMin" data-pc="min" aria-label="Show the coach"><i>🎓</i><b>${esc1150(S.t)}</b><em><s style="width:${(n / STEPS1150.length * 100).toFixed(0)}%"></s></em></button>`
        : `<div class="pgH"><small>🎓 Park Coach · step ${n + 1} of ${STEPS1150.length}</small><button class="pgX" data-pc="min" aria-label="Make smaller">–</button></div><b class="pgN">${esc1150(S.t)}</b><p>${esc1150(now.line)}</p><div class="pcDots">${STEPS1150.map((_, q) => `<i class="${q < n ? 'd' : q === n ? 'c' : ''}"></i>`).join('')}</div><div class="pgB">${now.btns.map(b => `<button class="btn primary" data-pc="${b[0]}">${b[1]}</button>`).join('')}<button class="btn" data-pc="skip">Skip tutorial</button></div>`;
      if (st.min) ring = null;
    }
    if (tip && !st.min) h = tipHTML1150(tip) + h;
  } else { h = tipHTML1150(tip) }
  if (force || el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h } el.classList.toggle('min', !!(on && st.min && !tip)); el.hidden = false;
  if (tip && tip.ring) ring = tip.ring; if (tip && tip.spot) spot = tip.spot;
  ringTo1150(ring); spotTo1150(spot);
}
// the pulsing ring and finger that point at a button
function ringTo1150(sel) {
  let r = document.getElementById('pcR1150'); const e = sel ? (sel.split(',').map(s => el1150(s.trim())).find(Boolean)) : null;
  if (!e) { if (r) r.hidden = true; return }
  if (!r) { r = document.createElement('div'); r.id = 'pcR1150'; r.innerHTML = '<i>👆</i>'; document.body.appendChild(r) }
  const b = e.getBoundingClientRect(); r.style.left = (b.left - 5) + 'px'; r.style.top = (b.top - 5) + 'px'; r.style.width = (b.width + 10) + 'px'; r.style.height = (b.height + 10) + 'px'; r.classList.toggle('up', b.top > innerHeight * .55); r.hidden = false;
}
// a glowing ring on the ground at a good spot
function spotTo1150(sp) {
  if (!sp || !TY.ghostG) { if (PM1150.gRing) PM1150.gRing.visible = false; return }
  if (!PM1150.gRing) { const m = new THREE.Mesh(new THREE.RingGeometry(.82, 1, 40).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0x5dffb0, transparent: true, opacity: .8, depthWrite: false })); m.renderOrder = 8; keep.add(m.material); PM1150.gRing = m }
  if (PM1150.gRing.parent !== TY.ghostG) TY.ghostG.add(PM1150.gRing);
  const [i, j, s] = sp, y = (() => { try { return Math.max(0, tileH1140(Math.round(i), Math.round(j))) } catch (e) { return 0 } })(); PM1150.gRing.position.set(tX10(i), y + .3, tZ10(j)); const p = 1 + .12 * Math.sin(performance.now() / 180); PM1150.gRing.scale.setScalar(s * TS10 * .62 * p); PM1150.gRing.visible = true;
}
// ---------- 4. mistake spotter: plain words and a one-tap fix ----------
// tips show in the coach card (or on their own after the tutorial) until the problem is fixed or dismissed
function islands1150() {// path tiles that can't be walked to from the entrance
  const seen = new Uint8Array(GW10 * GH10), st = [tI10(GATE_I10, GATE_J10)]; if (!TY.path[st[0]]) return [];
  seen[st[0]] = 1; while (st.length) { const k = st.pop(), i = k % GW10, j = (k / GW10) | 0; for (const [a, b] of NB10) { const x = i + a, z = j + b; if (!inG10(x, z)) continue; const q = tI10(x, z); if (!seen[q] && TY.path[q]) { seen[q] = 1; st.push(q) } } }
  const out = []; for (let k = 0; k < GW10 * GH10; k++) if (TY.path[k] && !seen[k]) out.push(k); return out;
}
function tipNow1150() {
  const P_ = TY.park; if (!P_ || P_.mode !== 'career' || TY.visit || TY.pov) return null; const now = performance.now(), seen = PM1150.tipSeen;
  const T_ = TY.tool; if (T_ && T_.k === 'path' && PM1150.tip && PM1150.tip.id !== 'nofit') PM1150.tip = null;
  const cur = PM1150.tip; if (cur && cur.until && now > cur.until) PM1150.tip = null;
  if (PM1150.tip && PM1150.tip.check && !PM1150.tip.check()) PM1150.tip = null;
  if (PM1150.tip) return PM1150.tip;
  if (T_ && T_.k !== 'place') return null;
  // a ride or stall left with no path for a few seconds (not while the coach already handles that step)
  const coach = coachOn1150() && STEPS1150[coachStep1150()] && STEPS1150[coachStep1150()].id === 'link';
  for (const o of P_.objs) { const c = objInfo10(o); if (!c || c.t === 'deco' || !o.rt) continue; if (o.rt.linked) { PM1150.unl.delete(o.id); continue } if (!PM1150.unl.has(o.id)) PM1150.unl.set(o.id, now); else if (now - PM1150.unl.get(o.id) > 6000 && !coach && !seen['unl' + o.id]) {
    return PM1150.tip = { id: 'unl' + o.id, ic: '🛤', t: objName10(o) + ' has no path', line: 'Visitors only walk on paths, so nobody can reach it or buy anything there.', btns: [['link:' + o.id, '🛤 Connect it'], ['show:' + o.id, 'Show me']], check: () => TY.objById.get(o.id) && !linked1150(TY.objById.get(o.id)), spot: [o.x + (c.w - 1) / 2, o.z + (c.d - 1) / 2, Math.max(c.w, c.d)] } } }
  // a path cut off from the entrance
  if (!seen.isl && P_.objs.length) { const isl = islands1150(); if (isl.length >= 2) { const k = isl[0]; return PM1150.tip = { id: 'isl', ic: '🧩', t: 'A path isn’t joined to the entrance', line: 'Visitors start at the gate, so they can’t get to paths that don’t join up with it. Fill the gap so they connect.', btns: [['showT:' + k, 'Show me']], check: () => islands1150().length >= 2, spot: [k % GW10, (k / GW10) | 0, 1.4] } } }
  // money trouble
  if (!seen.cash && P_.money < 250 && P_.objs.length) return PM1150.tip = { id: 'cash', ic: '💸', t: 'Money is running low', line: 'Keep rides open and fed, raise a price a little, or take a loan in 🏢 Office → Money. Selling something gives half its price back.', btns: [['office', '🏢 Open Office']], check: () => TY.park.money < 400 };
  // hungry / thirsty visitors with nothing nearby
  const th = TY.thoughts || {}, need = [['🍔', 'food', 'Visitors are hungry', 'burger'], ['🥤', 'drink', 'Visitors are thirsty', 'drinks'], ['🚽', 'wc', 'Visitors need a restroom', 'toilet']];
  for (const [e, sells, t, key] of need) { if (!seen['need' + sells] && (th[e] || 0) >= 6 && !objsOf1150(c => c.sells === sells).some(linked1150)) return PM1150.tip = { id: 'need' + sells, ic: e, t, line: `There's no ${CAT10[key].n} joined to a path yet. Put one beside a busy path.`, btns: [['place:' + key, CAT10[key].ic + ' Place one']], check: () => !objsOf1150(c => c.sells === sells).some(linked1150) } }
  return null;
}
function tipHTML1150(t) { return `<div class="pcTip"><div class="pgH"><small>${t.ic} Quick fix</small><button class="pgX" data-pc="tip:x" aria-label="Dismiss">✕</button></div><b class="pgN">${esc1150(t.t)}</b><p>${esc1150(t.line)}</p>${t.btns && t.btns.length ? `<div class="pgB">${t.btns.map((b, q) => `<button class="btn${q ? '' : ' primary'}" data-pc="tip:${b[0]}">${b[1]}</button>`).join('')}</div>` : ''}</div>` }
function tipAct1150(a) {
  const t = PM1150.tip; if (a === 'x') { if (t) PM1150.tipSeen[t.id] = 1; PM1150.tip = null; coachDraw1150(true); return }
  const [k, v_] = a.split(':');
  if (k === 'link') { const o = TY.objById.get(+v_); if (o) { const w = connect1140(o); if (w) toast10('⚠ ' + w, 'link1140no'); else { toast10('🛤 ' + objName10(o) + ' is connected!', 'link1140ok'); PM1150.tip = null } } }
  else if (k === 'show') { const o = TY.objById.get(+v_); if (o) { camFocus10(tX10(o.x), tZ10(o.z)); TY.sel = { id: o.id }; TY.ui.cardTab = 'main'; tyUi10(); cardDraw10() } }
  else if (k === 'showT') { const q = +v_; camFocus10(tX10(q % GW10), tZ10((q / GW10) | 0)) }
  else if (k === 'office') { tyAct10('hq', 'money'); if (t) PM1150.tipSeen[t.id] = 1; PM1150.tip = null }
  else if (k === 'place') { tyAct10('cat', 'shop'); setTimeout(() => tyAct10('pick', v_), 60); if (t) PM1150.tipSeen[t.id] = 1; PM1150.tip = null }
  else if (k === 'land') { tyAct10('cat', 'land'); PM1150.tip = null }
  coachDraw1150(true);
}
// a build that fails ("⚠ …" toast with key nofit) also gets a tip in the coach card that explains why and how to fix it
function nofitTip1150(msg) {
  if (!TY.park || TY.park.mode !== 'career' || TY.visit) return; const w = String(msg).replace(/^⚠\s*/, ''); const land = /own|land|plot/i.test(w), cash = /money|afford/i.test(w), lock = /level|unlock/i.test(w);
  PM1150.tip = { id: 'nofit', ic: '🧱', t: land ? 'That land isn’t yours yet' : cash ? 'Not enough money for that' : lock ? 'That one is still locked' : 'It doesn’t fit there', line: land ? 'You can only build on land you own. Buy the plots next to your park in 🏞 Land.' : cash ? 'Open more rides and shops to earn more, or pick something cheaper.' : lock ? w + '. Finish goals to level up your park.' : 'Something is in the way, or it sticks out past your land. Red squares show where. Move it until everything is green.', btns: land ? [['land', '🏞 Buy land']] : [], until: performance.now() + 9000 };
}
{ const t0 = toast10; toast10 = function (msg, key) { try { if (key === 'nofit') nofitTip1150(msg) } catch (e) { } return t0.apply(this, arguments) } }
// the side button: 🎓 restarts the coach
function coachBtn1150() {
  const side = document.getElementById('tySide'); if (!side) return; let b = document.getElementById('tyCoach1150');
  if (!b) { b = document.createElement('button'); b.id = 'tyCoach1150'; b.className = 'tyB'; b.type = 'button'; b.title = 'Park Coach: a hands-on tutorial'; b.setAttribute('aria-label', 'Park Coach'); b.innerHTML = '<i>🎓</i><span>Coach</span>';
    b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); if (coachOn1150()) coachAct1150('min'); else coachStart1150() }); side.insertBefore(b, side.querySelector('[data-ty="view"]')) }
  const show = !!(TY.park && TY.park.mode === 'career' && !TY.visit); if (b.hidden === show) b.hidden = !show; b.classList.toggle('on', coachOn1150());
}
// a brand-new My Park starts with the coach on
{ const n0 = newPark10; newPark10 = function (mode) { const P_ = n0.apply(this, arguments); try { if (P_ && P_.mode === 'career' && !LS1150('coachSeen', 0)) { SS1150('coach.' + P_.id, { on: true, n: 0 }); SS1150('coachSeen', 1) } } catch (e) { } return P_ } }
// the old text tips are replaced by the coach
{ const t0 = tut10; tut10 = function () { if (coachOn1150()) { const el = $ty10('tyTut'); if (el) el.hidden = true; return } return t0.apply(this, arguments) } }

setInterval(() => { try { if (typeof TY === 'undefined' || !TY.on) { const r = document.getElementById('pcR1150'); if (r) r.hidden = true; return } coachBtn1150(); coachDraw1150(false) } catch (e) { console.warn('10.15 coach', e) } }, 300);
// keep the ground ring pulsing smoothly
(function pulse1150() { try { if (PM1150.gRing && PM1150.gRing.visible) { const p = 1 + .12 * Math.sin(performance.now() / 180), s = PM1150.gRing.userData.s || 0; PM1150.gRing.material.opacity = .55 + .3 * (p - .88) / .24 } } catch (e) { } requestAnimationFrame(pulse1150) })();

setTimeout(() => { if (window.__coasterDebug) window.__coasterDebug.v1150 = {
  coach: () => ({ on: coachOn1150(), n: coachStep1150(), tool: TY.tool ? TY.tool.k : null, unl: [...PM1150.unl.keys()], steps: STEPS1150.map(s => s.id), card: (() => { const e = document.getElementById('pc1150'); return e && !e.hidden ? e.innerText.slice(0, 300) : null })(), ring: (() => { const r = document.getElementById('pcR1150'); return !!(r && !r.hidden) })(), spot: !!(PM1150.gRing && PM1150.gRing.visible) }),
  start: () => coachStart1150(), act: a => coachAct1150(a), tip: () => PM1150.tip ? { id: PM1150.tip.id, t: PM1150.tip.t } : null, spot: (w, d) => spotFor1150(w || 1, d || 1), islands: () => islands1150().length,
  ghost: () => ({ model: !!PM1150.gh, key: PM1150.ghKey, r: TY.tool ? TY.tool.r : null, man: !!(TY.tool && TY.tool.man1150) }), face: (i, j, r) => faceFor1150(i, j, r || 0),
  signs: () => SG1150.size,
  tap: (i, j) => { ghostSet10(i, j); if (TY.ghost && TY.ghost.why) toast10('⚠ ' + TY.ghost.why, 'nofit'); else ghostBuild10(); return TY.ghost ? TY.ghost.why || 'built' : null }
} }, 0);
