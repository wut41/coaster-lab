// =====================================================================================================================
// ---- COASTER SANDBOX 10.16 — MY PARK GRAPHICS
// 1. New 3D models for the seven flat rides (carousel, teacups, bumper cars, Ferris wheel, wave swinger, pirate ship,
//    drop tower): rounded shapes, real cabins, seats, chains, bulbs and trim. Built from vertex-coloured parts that are
//    merged into a few meshes, so they stay cheap to draw. Low quality uses fewer segments and fewer bulbs.
// 2. Smooth motion: rides speed up and slow down gently instead of starting and stopping in one frame. The pirate ship
//    swings higher and higher, then settles; the drop tower always finishes its drop and comes back to the platform.
// 3. Ride plazas: paved stone plazas with a kerb instead of the flat beige slab.
// 4. Ground: richer grass (mowing stripes, clover and tiny flowers, softer colour patches) and a fine grass bump on
//    Medium and up; paths get proper paving textures and a raised kerb along their outer edges.
// Nothing here changes the simulation, prices, saves or the builder engine.
// =====================================================================================================================
const G1160 = { mats: {}, spin: false, stats: { built: 0 } };
const lq1160 = () => { try { return gq === 'low' } catch (e) { return false } };
const hi1160 = () => { try { return gq !== 'low' && !mobile } catch (e) { return false } };
function keep1160(m) { try { keep.add(m) } catch (e) { } return m }
// shared materials (made once, never disposed with a ride)
function mat1160(k) {
  const M = G1160.mats; if (M[k]) return M[k];
  if (k === 'bulb') M[k] = new THREE.MeshBasicMaterial({ vertexColors: true });
  else if (k === 'glass') M[k] = new THREE.MeshStandardMaterial({ color: 0xbfe6ff, roughness: .08, metalness: .1, transparent: true, opacity: .45, depthWrite: false });
  return keep1160(M[k]);
}
// a striped canvas material (canopies, valances), cached by colours; scallops are cut in the texture's alpha
function stripe1160(a, b, n, scallop) {
  const k = 'st|' + a + '|' + b + '|' + n + '|' + (scallop ? 1 : 0), M = G1160.mats; if (M[k]) return M[k];
  const t = canvasTex(256, 64, (c, W, H) => {
    for (let i = 0; i < n; i++) { const gr = c.createLinearGradient(i * W / n, 0, (i + 1) * W / n, 0), col = i % 2 ? b : a; gr.addColorStop(0, col); gr.addColorStop(.5, col); gr.addColorStop(1, col); c.fillStyle = gr; c.fillRect(i * W / n, 0, W / n + 1, H) }
    c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(0, 0, W, 3); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(0, H * .55, W, H * .45);
    if (scallop) { c.globalCompositeOperation = 'destination-out'; const s_ = W / (n * 2); for (let i = 0; i < n * 2; i++) { c.beginPath(); c.ellipse(i * s_ + s_, H, s_ * .5, H * .32, 0, 0, Math.PI * 2); c.fill() } c.globalCompositeOperation = 'source-over' }
  });
  t.colorSpace = THREE.SRGBColorSpace;
  M[k] = keep1160(new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: .55, alphaTest: scallop ? .5 : 0, transparent: false }));
  return M[k];
}
// a kit that keeps a list of coloured parts and turns them into one mesh with a chosen material
class K1160 {
  constructor() { this.p = []; this.e = new THREE.Euler(); this.q = new THREE.Quaternion(); this.one = V(1, 1, 1) }
  add(geo, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { this.q.setFromEuler(this.e.set(rx, ry, rz)); this.p.push([geo, new THREE.Matrix4().compose(V(x, y, z), this.q, this.one), c]); return this }
  addQ(geo, c, pos, q) { this.p.push([geo, new THREE.Matrix4().compose(pos, q, this.one), c]); return this }
  box(w, h, d, c, x, y, z, rx, ry, rz) { return this.add(new THREE.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz) }
  cyl(r0, r1, h, c, x, y, z, seg = 12, rx, ry, rz, open) { return this.add(new THREE.CylinderGeometry(r0, r1, h, seg, 1, !!open), c, x, y, z, rx, ry, rz) }
  sph(r, c, x, y, z, ws = 10, hs = 8) { return this.add(new THREE.SphereGeometry(r, ws, hs), c, x, y, z) }
  // a rod from point a to point b
  rod(a, b, r, c, seg = 6) { const d = V().subVectors(b, a), L = d.length(); if (L < 1e-4) return this; const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()); return this.addQ(new THREE.CylinderGeometry(r, r, L, seg, 1, true), c, V().addVectors(a, b).multiplyScalar(.5), q) }
  mesh(mat) { if (!this.p.length) return null; const m = new THREE.Mesh(mergeCol10(this.p), mat); m.castShadow = true; m.receiveShadow = true; this.p = []; return m }
  into(par, kind) { const T = tyMats10(), m = this.mesh(kind === 'metal' ? T.vcMetal : kind === 'bulb' ? mat1160('bulb') : kind && kind.isMaterial ? kind : T.vc); if (m) { if (kind === 'bulb') m.castShadow = false; par.add(m) } return m }
}
const grp1160 = (par, x = 0, y = 0, z = 0, mov) => { const g = new THREE.Group(); g.position.set(x, y, z); if (mov) g.userData.a80 = 1; par.add(g); return g };
const lathe1160 = (pts, seg) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg);
const PAL1160 = [0xff5a6e, 0x36a7ff, 0xffc233, 0x2fd18b, 0x9b6bff, 0xff8a3d, 0xff6fb5, 0x3fd0e0];
const shade1160 = (c, k) => { const o = new THREE.Color(c); o.multiplyScalar(k); return o.getHex() };
const hex1160 = c => '#' + new THREE.Color(c).getHexString();

function sail1160() { return G1160.mats.sail || (G1160.mats.sail = keep1160(new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: .8, side: THREE.DoubleSide }))) }
// ---- a carousel horse, facing +z, standing on its pole at the origin (one kit, many colours)
function horse1160(K, x, y, z, ry, body, lq) {
  const rs = lq ? 5 : 10, cs = lq ? 1 : 4, dk = 0x2a2420, sad = 0xd8333a, gold = 0xffc233, e = new THREE.Euler(0, ry, 0), qY = new THREE.Quaternion().setFromEuler(e), o = V(x, y, z);
  const put = (geo, c, lx, ly, lz, rx = 0, rz = 0) => { const q = qY.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz))); K.addQ(geo, c, V(lx, ly, lz).applyQuaternion(qY).add(o), q) };
  const bodyG = new THREE.CapsuleGeometry(.2, .48, cs, rs); bodyG.scale(.82, 1, 1); put(bodyG, body, 0, 0, 0, PI / 2);
  put(new THREE.CylinderGeometry(.085, .13, .44, rs), body, 0, .22, .34, -.62);
  const head = new THREE.CapsuleGeometry(.085, .2, cs, rs); put(head, body, 0, .44, .5, PI / 2 + .55);
  put(new THREE.ConeGeometry(.035, .1, 5), body, .05, .58, .46, -.2); put(new THREE.ConeGeometry(.035, .1, 5), body, -.05, .58, .46, -.2);
  put(new THREE.BoxGeometry(.05, .34, .1), dk, 0, .3, .28, -.62);// mane
  for (const s of [-1, 1]) { put(new THREE.CylinderGeometry(.034, .028, .42, 5), body, s * .09, -.22, .26, -1.05); put(new THREE.CylinderGeometry(.036, .03, .44, 5), body, s * .09, -.33, -.22, .3) }
  put(new THREE.ConeGeometry(.07, .42, 6), dk, 0, .02, -.46, -2.3);
  put(new THREE.BoxGeometry(.3, .06, .32), sad, 0, .2, 0); put(new THREE.BoxGeometry(.34, .03, .36), gold, 0, .17, 0);
}

// ---- 1. the seven rides -------------------------------------------------------------------------------------------
const RIDE1160 = {
  carousel(g, anim, col, lq) {
    const S = lq ? 12 : 36, K = new K1160(), KM = new K1160(), cream = 0xf6ecd8, gold = 0xffc233;
    K.cyl(4.25, 4.4, .24, 0xd9d2c4, 0, .12, 0, S).cyl(4.0, 4.05, .14, cream, 0, .31, 0, S);
    for (let k = 0; k < 4; k++) { const a = k / 4 * 2 * PI + PI / 4; K.box(1.1, .12, .5, 0xcfc8ba, Math.cos(a) * 4.45, .06, Math.sin(a) * 4.45, 0, -a + PI / 2) }
    K.into(g);
    const rot = grp1160(g, 0, .38, 0, true); const KR = new K1160();
    KR.cyl(3.85, 3.85, .14, 0x8a5a33, 0, .07, 0, S).cyl(3.9, 3.9, .1, gold, 0, .02, 0, S);
    // centre drum with mirror panels
    KR.cyl(.95, .95, 2.85, cream, 0, 1.56, 0, lq ? 8 : 16).cyl(1.08, 1.08, .22, gold, 0, .25, 0, lq ? 8 : 16).cyl(1.08, 1.08, .22, gold, 0, 2.86, 0, lq ? 8 : 16);
    for (let k = 0; k < (lq ? 6 : 10); k++) { const a = k / (lq ? 6 : 10) * 2 * PI; KR.box(.42, 1.7, .05, k % 2 ? 0xbfd9ff : 0xe8f2ff, Math.cos(a) * .97, 1.55, Math.sin(a) * .97, 0, -a + PI / 2) }
    // ceiling, rim and roof frame
    KR.cyl(4.0, 4.0, .08, 0xfff6e6, 0, 3.08, 0, S).cyl(4.12, 4.12, .14, gold, 0, 3.0, 0, S).cyl(.35, .35, 1.9, gold, 0, 4.1, 0, 10);
    const rings = lq ? [3.0] : [3.05, 2.05], horses = [[], []];
    rings.forEach((r, ri) => { const n = ri ? 6 : (lq ? 6 : 12); for (let k = 0; k < n; k++) { const a = k / n * 2 * PI + ri * .3, x = Math.cos(a) * r, z = Math.sin(a) * r; KM.cyl(.035, .035, 2.85, gold, x, 1.5, z, 6); horses[k % 2].push([x, z, -a, PAL1160[(k * 3 + ri) % 8] === 0x2fd18b ? 0xfdfdfd : [0xfdfdfd, 0x2b2b2b, 0x9a6b42, 0xd9d9d9, 0xffd27a][(k + ri * 2) % 5]]) } });
    KR.into(rot); KM.into(rot, 'metal');
    const hg = horses.map((list, i) => { const h = grp1160(rot, 0, 1.15, 0, true), KH = new K1160(); list.forEach(([x, z, a, c]) => horse1160(KH, x, 0, z, a, c, lq)); KH.into(h); h.userData.y0 = 1.15; return h });
    // canopy: striped roof, scalloped valance, finial and bulbs
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.35, 1.7, S, 1, true), stripe1160(hex1160(col), '#fff6e8', 16)); roof.position.y = 3.95; roof.castShadow = true; rot.add(roof);
    const val = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, .62, S, 1, true), stripe1160(hex1160(col), '#fff6e8', 32, true)); val.position.y = 2.82; rot.add(val);
    const KF = new K1160(); KF.sph(.28, gold, 0, 4.95, 0, 12, 8).add(new THREE.ConeGeometry(.12, .5, 8), gold, 0, 5.35, 0).box(.02, .3, .02, 0x333333, 0, 5.75, 0).box(.32, .2, .02, col, .16, 5.8, 0); KF.into(rot, 'metal');
    const KB = new K1160(), nb = lq ? 8 : 40; for (let i = 0; i < nb; i++) { const a = i / nb * 2 * PI; KB.sph(.07, i % 2 ? 0xfff1a8 : 0xffe07a, Math.cos(a) * 4.16, 3.12, Math.sin(a) * 4.16, 5, 4); if (!lq && i % 2 === 0) KB.sph(.06, 0xfff1a8, Math.cos(a) * 1.0, 2.86, Math.sin(a) * 1.0, 5, 4) } KB.into(rot, 'bulb');
    anim.push((t, dt, k = 1) => { rot.rotation.y = t * .55; hg.forEach((h, i) => { h.position.y = h.userData.y0 + Math.sin(t * 2.3 + i * PI) * .24 * k }) });
  },
  teacups(g, anim, col, lq) {
    const S = lq ? 12 : 36, K = new K1160(), pastel = [0xff8fc4, 0x7cc8ff, 0xffd166, 0x7be3b0, 0xc4a3ff, 0xffa77a, 0xa5e6ff, 0xffb3d1, 0xd0f08a];
    K.cyl(4.5, 4.6, .3, 0xe9e3f2, 0, .15, 0, S).cyl(4.6, 4.6, .08, 0xffc233, 0, .32, 0, S); K.into(g);
    const rot = grp1160(g, 0, .34, 0, true), KR = new K1160();
    KR.cyl(4.25, 4.25, .1, 0xf7d7ea, 0, .05, 0, S);
    for (let k = 0; k < 12; k++) { const a = k / 12 * 2 * PI; KR.box(.08, .012, 4.2, k % 2 ? 0xffffff : 0xffc6e2, Math.cos(a) * 2.1, .105, Math.sin(a) * 2.1, 0, -a + PI / 2) }
    // the giant teapot in the middle
    KR.add(lathe1160([[0, 0], [.95, .02], [1.25, .4], [1.3, .9], [1.1, 1.35], [.62, 1.55], [0, 1.58]], lq ? 9 : 24), 0xffffff, 0, .1, 0);
    KR.add(lathe1160([[0, 0], [.62, 0], [.5, .25], [.12, .35], [.14, .5], [0, .55]], lq ? 10 : 18), col, 0, 1.68, 0);
    KR.add(new THREE.TorusGeometry(.45, .09, 6, lq ? 10 : 16, PI), col, -1.25, .9, 0, 0, 0, PI / 2);
    KR.add(new THREE.CylinderGeometry(.08, .16, 1.0, 8, 1, true), col, 1.45, 1.05, 0, 0, 0, -.8);
    KR.add(new THREE.TorusGeometry(1.31, .06, 6, S), col, 0, .65, 0, PI / 2);
    KR.into(rot);
    const subs = [], cups = [];
    for (let s = 0; s < 3; s++) {
      const a = s / 3 * 2 * PI, sp = grp1160(rot, Math.cos(a) * 2.75, .12, Math.sin(a) * 2.75, true), KS = new K1160();
      KS.cyl(1.38, 1.38, .08, 0xffffff, 0, .04, 0, S).cyl(1.42, 1.42, .05, pastel[s], 0, .02, 0, S); KS.into(sp); subs.push(sp);
      for (let c = 0; c < 3; c++) {
        const b = c / 3 * 2 * PI, cg = grp1160(sp, Math.cos(b) * .78, .08, Math.sin(b) * .78, true), KC = new K1160(), cc = pastel[(s * 3 + c) % pastel.length];
        KC.add(lathe1160(lq ? [[0, 0], [.4, .04], [.64, .4], [.68, .72], [.6, .72], [.5, .3], [0, .12]] : [[0, 0], [.34, .02], [.55, .2], [.66, .5], [.68, .72], [.62, .72], [.58, .5], [.48, .24], [0, .12]], lq ? 9 : 20), cc, 0, 0, 0);
        if (!lq) KC.add(new THREE.TorusGeometry(.6, .035, 4, 20), 0xffffff, 0, .7, 0, PI / 2);
        KC.add(new THREE.TorusGeometry(.17, .045, lq ? 3 : 5, lq ? 5 : 10, PI * 1.2), cc, .68, .42, 0, 0, 0, -PI * .6);
        KC.cyl(.22, .22, .32, 0xd9d9d9, 0, .28, 0, lq ? 6 : 8); if (!lq) KC.cyl(.3, .3, .05, 0x8a8f99, 0, .46, 0, 10);
        KC.into(cg); cups.push(cg);
      }
    }
    anim.push((t, dt, k = 1) => { rot.rotation.y = t * .42; subs.forEach((s, i) => { s.rotation.y = -t * .9 }); cups.forEach((c, i) => { c.rotation.y = t * (1.3 + (i % 3) * .35) + i }) });
  },
  bumper(g, anim, col, lq) {
    const K = new K1160(), KM = new K1160(), W = 9.6, D = 7.2;
    K.box(W + .6, .22, D + .6, 0x2a2f38, 0, .11, 0).box(W, .04, D, 0x3b4452, 0, .24, 0);
    for (let i = -4; i <= 4; i++) K.box(.03, .005, D - .2, 0x56627a, i * 1.05, .262, 0);
    for (let j = -3; j <= 3; j++) K.box(W - .2, .005, .03, 0x56627a, 0, .262, j * 1.0);
    // rubber bumper wall with a coloured cap
    for (const [x, z, w, d] of [[0, D / 2 + .1, W + .4, .28], [0, -D / 2 - .1, W + .4, .28], [W / 2 + .1, 0, .28, D], [-W / 2 - .1, 0, .28, D]]) { K.box(w, .42, d, 0x1c1f24, x, .45, z); K.box(w + .04, .08, d + .04, col, x, .7, z) }
    // posts, roof frame and roof
    for (const [x, z] of [[-W / 2 - .1, -D / 2 - .1], [W / 2 + .1, -D / 2 - .1], [-W / 2 - .1, D / 2 + .1], [W / 2 + .1, D / 2 + .1], [0, -D / 2 - .1], [0, D / 2 + .1]]) KM.cyl(.13, .15, 4.0, 0xdfe5ee, x, 2.6, z, 10);
    K.box(W + .8, .35, .35, col, 0, 4.7, -D / 2 - .1).box(W + .8, .35, .35, col, 0, 4.7, D / 2 + .1).box(.35, .35, D + .5, col, -W / 2 - .1, 4.7, 0).box(.35, .35, D + .5, col, W / 2 + .1, 4.7, 0);
    K.add(new THREE.CylinderGeometry(.01, 1, 1, 4, 1, false), 0xf3f5f8, 0, 5.4, 0, 0, PI / 4).p[K.p.length - 1][1].scale(V((W + 1) * .72, 1.1, (D + 1) * .72));
    for (let i = -4; i <= 4; i += 2) K.box(.06, .06, D, 0x8a96a8, i * 1.05, 4.55, 0);
    const KL = new K1160(); for (let i = -4; i <= 4; i += 2) KL.box(.14, .05, D - .4, 0xfff1c8, i * 1.05, 4.5, 0);
    K.into(g); KM.into(g, 'metal'); KL.into(g, 'bulb');
    signPlane80(g, ['BUMPER CARS'], '#0d1b33', hex1160(col), 4.4, .7, 0, 4.7, D / 2 + .3, 0);
    const cars = [];
    for (let k = 0; k < (lq ? 4 : 7); k++) {
      const c = grp1160(g, 0, .27, 0, true), KC = new K1160(), cc = PAL1160[k % 8];
      KC.add(new THREE.TorusGeometry(.62, .12, lq ? 4 : 6, lq ? 8 : 20), 0x24272d, 0, .16, 0, PI / 2);
      const bodyG = new THREE.CapsuleGeometry(.42, .5, lq ? 1 : 4, lq ? 6 : 12); bodyG.rotateX(PI / 2); bodyG.scale(1, .55, 1); KC.add(bodyG, cc, 0, .36, 0);
      KC.box(.62, .32, .1, shade1160(cc, .7), 0, .62, -.32).box(.5, .12, .4, 0x1a1a1a, 0, .5, -.08);
      KC.add(new THREE.TorusGeometry(.12, .025, 4, 10), 0x222222, 0, .7, .2, -.6).cyl(.025, .025, 3.85, 0x9aa3ae, 0, 2.35, -.42, 5).sph(.08, 0xffd166, 0, 4.27, -.42, 6, 4);
      KC.into(c); cars.push(c);
    }
    anim.push((t, dt, k = 1) => { cars.forEach((c, i) => { const a = t * (.42 + i * .06) + i * 1.3; c.position.x = Math.cos(a) * 3.3 * Math.cos(i * .9 + .4); c.position.z = Math.sin(a * 1.27 + i) * 2.5; c.rotation.y = a * 1.6 + Math.sin(t * 2 + i) * .4 * k }) });
  },
  ferris(g, anim, col, lq) {
    const K = new K1160(), KM = new K1160(), R = 7, HUB = 8.6, S = lq ? 20 : 56, gold = 0xffc233;
    K.box(6.4, .3, 4.0, 0xd9d2c4, 0, .15, 0).box(2.6, .2, 1.4, 0xcfc8ba, 0, .4, 1.6).box(1.4, 1.8, 1.0, 0xf6f1e7, 2.4, 1.2, 1.4).box(1.6, .15, 1.2, col, 2.4, 2.15, 1.4);
    // A-frame towers on both sides, with cross braces
    for (const z of [-1.25, 1.25]) {
      const top = V(0, HUB, z); for (const sx of [-1, 1]) KM.rod(V(sx * 3.0, .3, z * 1.5), top, .17, 0x3a4658, 8);
      KM.rod(V(-1.9, 3.2, z * 1.32), V(1.9, 3.2, z * 1.32), .09, 0x3a4658, 6).rod(V(-1.05, 5.8, z * 1.15), V(1.05, 5.8, z * 1.15), .08, 0x3a4658, 6);
    }
    KM.cyl(.25, .25, 3.0, 0x56627a, 0, HUB, 0, 10, PI / 2);
    K.into(g); KM.into(g, 'metal');
    const wh = grp1160(g, 0, HUB, 0, true), KW = new K1160(), KWM = new K1160();
    for (const z of [-.62, .62]) { KW.add(new THREE.TorusGeometry(R, .13, 6, S), col, 0, 0, z); KW.add(new THREE.TorusGeometry(R * .55, .08, 5, S), col, 0, 0, z) }
    KWM.cyl(.62, .62, 1.5, 0xdfe5ee, 0, 0, 0, 14, PI / 2).cyl(.75, .75, .12, gold, 0, 0, .78, 16, PI / 2).cyl(.75, .75, .12, gold, 0, 0, -.78, 16, PI / 2);
    const nG = lq ? 8 : 14, nSp = lq ? nG : nG * 2;
    for (let k = 0; k < nSp; k++) { const a = k / nSp * 2 * PI, c = Math.cos(a), s = Math.sin(a); for (const z of [-.62, .62]) KWM.rod(V(c * .6, s * .6, z * .9), V(c * R, s * R, z), .045, 0xf3f5f8, 4); if (k % 2 === 0) KWM.rod(V(c * R, s * R, -.62), V(c * R, s * R, .62), .06, 0xf3f5f8, 5); if (!lq) KWM.rod(V(c * R, s * R, .62), V(Math.cos(a + PI / nSp * 2) * R, Math.sin(a + PI / nSp * 2) * R, -.62), .03, 0xc9d1dc, 4) }
    KW.into(wh); KWM.into(wh, 'metal');
    const KB = new K1160(), nb = lq ? 0 : 56; for (let i = 0; i < nb; i++) { const a = i / nb * 2 * PI; for (const z of [-.74, .74]) KB.sph(.08, i % 3 ? 0xfff1a8 : 0xffd166, Math.cos(a) * R, Math.sin(a) * R, z, 5, 4) } if (nb) KB.into(wh, 'bulb');
    const gs = [];
    for (let k = 0; k < nG; k++) {
      const a = k / nG * 2 * PI, pv = grp1160(wh, Math.cos(a) * R, Math.sin(a) * R, 0, true), KC = new K1160(), cc = PAL1160[k % 8];
      KC.cyl(.05, .05, .7, 0x56627a, 0, -.35, 0, 5).cyl(.05, .05, 1.5, 0x56627a, 0, 0, 0, 5, PI / 2);
      KC.add(lathe1160([[0, -1.65], [.6, -1.6], [.72, -1.35], [.74, -1.0], [.7, -.95], [0, -.95]], lq ? 6 : 16), cc, 0, 0, 0);
      KC.add(lathe1160([[0, -.62], [.78, -.72], [0, -.78]], lq ? 6 : 16), shade1160(cc, .8), 0, 0, 0);
      for (let p = 0; p < 4; p++) { const b = p / 4 * 2 * PI + PI / 4; KC.cyl(.03, .03, .32, 0x56627a, Math.cos(b) * .62, -.8, Math.sin(b) * .62, 4) }
      KC.box(.9, .08, .5, 0xf6f1e7, 0, -1.4, 0);
      KC.into(pv); if (!lq) { const gl = new THREE.Mesh(new THREE.CylinderGeometry(.66, .7, .26, lq ? 10 : 16, 1, true), mat1160('glass')); gl.position.y = -.88; gl.castShadow = false; pv.add(gl) }
      gs.push(pv);
    }
    anim.push((t, dt, k = 1) => { wh.rotation.z = t * .11; gs.forEach((p, i) => { p.rotation.z = -wh.rotation.z + Math.sin(t * 1.3 + i) * .04 * k }) });
  },
  swing(g, anim, col, lq) {
    const K = new K1160(), KM = new K1160(), S = lq ? 16 : 32, gold = 0xffc233, H = 7.4;
    K.cyl(2.2, 2.4, .4, 0xd9d2c4, 0, .2, 0, S).cyl(1.6, 1.8, .5, 0xf6ecd8, 0, .65, 0, S).cyl(1.85, 1.85, .08, gold, 0, .92, 0, S);
    K.cyl(.42, .55, H - .8, 0xf6ecd8, 0, H / 2 + .5, 0, lq ? 8 : 16);
    for (let i = 0; i < 6; i++) K.cyl(.6, .6, .12, i % 2 ? col : gold, 0, 1.6 + i * 1.0, 0, lq ? 8 : 16);
    K.into(g);
    const top = grp1160(g, 0, H, 0, true), tilt = grp1160(top, 0, 0, 0, true), KT = new K1160(), KTM = new K1160();
    KT.cyl(3.0, 3.0, .18, gold, 0, -.1, 0, S).cyl(.7, .7, .9, 0xf6ecd8, 0, .25, 0, 12);
    for (let k = 0; k < 16; k++) { const a = k / 16 * 2 * PI; KTM.rod(V(0, .5, 0), V(Math.cos(a) * 2.9, -.05, Math.sin(a) * 2.9), .04, 0xdfe5ee, 4) }
    KT.into(tilt); KTM.into(tilt, 'metal');
    const um = new THREE.Mesh(new THREE.ConeGeometry(3.3, 1.5, S, 1, true), stripe1160(hex1160(col), '#ffffff', 16)); um.position.y = .78; um.castShadow = true; tilt.add(um);
    const val = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 3.15, .55, S, 1, true), stripe1160(hex1160(col), '#ffffff', 32, true)); val.position.y = -.35; tilt.add(val);
    const KF = new K1160(); KF.sph(.25, gold, 0, 1.62, 0).add(new THREE.ConeGeometry(.1, .5, 8), gold, 0, 2.0, 0); KF.into(tilt, 'metal');
    const KB = new K1160(), nb = lq ? 6 : 32; for (let i = 0; i < nb; i++) { const a = i / nb * 2 * PI; KB.sph(.07, 0xfff1a8, Math.cos(a) * 3.2, -.08, Math.sin(a) * 3.2, 5, 4) } KB.into(tilt, 'bulb');
    const sw = [], n = lq ? 8 : 16;
    for (let k = 0; k < n; k++) {
      const a = k / n * 2 * PI, pv = grp1160(tilt, Math.cos(a) * 2.75, -.12, Math.sin(a) * 2.75, true); pv.rotation.y = -a; const KC = new K1160(), cc = k % 2 ? col : 0xffc233;
      KC.cyl(.012, .012, 3.5, 0xc9d1dc, 0, -1.75, -.16, 3).cyl(.012, .012, 3.5, 0xc9d1dc, 0, -1.75, .16, 3);
      KC.box(.44, .07, .4, cc, 0, -3.55, 0).box(.44, .42, .06, cc, -.2, -3.33, 0, 0, 0, .15).box(.04, .04, .4, 0x333333, .2, -3.3, 0).box(.3, .04, .3, 0x9aa3ae, .28, -3.75, 0);
      KC.into(pv); pv.userData.ry = -a; sw.push(pv);
    }
    anim.push((t, dt, k = 1) => { top.rotation.y = t * 1.05; const w = k * (.18 + .1 * Math.sin(t * .35)); tilt.rotation.x = Math.sin(t * .5) * .12 * k; tilt.rotation.z = Math.cos(t * .5) * .12 * k; tilt.position.y = .9 * k * (.6 + .4 * Math.sin(t * .35)); sw.forEach(p => { p.rotation.z = .02 + 1.05 * k * (.62 + w) }) });
  },
  pirate(g, anim, col, lq) {
    const K = new K1160(), KM = new K1160(), HUB = 8.4, wood = 0x8a5a33, dkw = 0x5b3a22, gold = 0xffc233;
    K.box(5.4, .3, 10.4, 0xd9d2c4, 0, .15, 0).box(2.0, .5, 3.0, 0xcfc8ba, 3.6, .25, 0).box(.7, .25, 3.0, 0xbdb6a8, 2.3, .12, 0);
    // two A-frames, one each side of the ship; their legs spread along the swing
    for (const x of [-2.25, 2.25]) { const top = V(x * .95, HUB, 0); for (const sz of [-1, 1]) KM.rod(V(x * 1.12, .3, sz * 4.6), top, .19, 0x3a4658, 8); KM.rod(V(x * 1.08, 2.6, -3.2), V(x * 1.08, 2.6, 3.2), .1, 0x3a4658, 6) }
    KM.cyl(.22, .22, 4.6, 0x56627a, 0, HUB, 0, 10, 0, 0, PI / 2);
    K.into(g); KM.into(g, 'metal');
    const pv = grp1160(g, 0, HUB, 0, true), KP = new K1160(), KPM = new K1160(), L = 7.6, ARM = 6.0;
    for (const x of [-1.95, 1.95]) for (const sz of [-1, 1]) KPM.rod(V(x * .85, 0, 0), V(x, -ARM, sz * 1.9), .1, 0x3a4658, 6);
    // the hull: a stretched half sphere with a deck, bulwarks, a raised bow and stern
    const hull = new THREE.SphereGeometry(1, lq ? 12 : 24, lq ? 6 : 10, 0, 2 * PI, PI / 2, PI / 2); hull.scale(1.55, 1.5, L / 2); KP.add(hull, wood, 0, -ARM + .2, 0);
    KP.add(new THREE.CylinderGeometry(1, 1, .14, lq ? 12 : 24), 0xc89b6a, 0, -ARM + .2, 0).p[KP.p.length - 1][1].scale(V(1.5, 1, L / 2 - .05));
    KP.add(new THREE.CylinderGeometry(1, 1, .5, lq ? 12 : 24, 1, true), dkw, 0, -ARM + .45, 0).p[KP.p.length - 1][1].scale(V(1.56, 1, L / 2 + .02));
    KP.add(new THREE.TorusGeometry(1, .04, 4, lq ? 16 : 32), gold, 0, -ARM + .72, 0, PI / 2).p[KP.p.length - 1][1].scale(V(1.56, L / 2 + .02, 1));
    for (const sz of [-1, 1]) { KP.box(2.4, .7, 1.1, dkw, 0, -ARM + .75, sz * (L / 2 - .7)); KP.box(2.5, .08, 1.2, gold, 0, -ARM + 1.12, sz * (L / 2 - .7)) }
    KP.add(new THREE.ConeGeometry(.22, 1.6, 8), dkw, 0, -ARM + 1.0, L / 2 + .45, PI / 2 - .35);// bowsprit
    for (let r = -2; r <= 2; r++) if (r) { KP.box(2.4, .3, .4, 0x7a2b2b, 0, -ARM + .45, r * 1.05); KP.box(2.4, .35, .08, 0x7a2b2b, 0, -ARM + .7, r * 1.05 - .2) }
    // stripes on the hull sides and portholes
    for (const sx of [-1, 1]) { KP.box(.05, .14, L * .8, col, sx * 1.5, -ARM - .05, 0); for (let p = -2; p <= 2; p++) KP.cyl(.12, .12, .06, 0x1d2430, sx * 1.47, -ARM - .45, p * 1.0, 8, 0, 0, PI / 2) }
    // mast, yard and crow's nest
    KP.cyl(.1, .13, 4.6, dkw, 0, -ARM + 2.5, 0, 8).cyl(.05, .05, 2.6, dkw, 0, -ARM + 4.1, 0, 6, 0, 0, PI / 2).cyl(.35, .3, .3, dkw, 0, -ARM + 4.6, 0, 10);
    KP.into(pv); KPM.into(pv, 'metal');
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.0, 4, 3), sail1160()); { const p = sail.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .25 * Math.cos(p.getX(i) / 2.3 * PI)) ; sail.geometry.computeVertexNormals() } sail.position.set(0, -ARM + 3.0, 0); sail.rotation.y = PI / 2; pv.add(sail);
    signPlane80(pv, ['☠'], '#1d1d24', '#ffc233', .9, .62, 0, -ARM + 4.95, 0, PI / 2);
    // swinging: amplitude builds up while the ride runs and dies away after
    let amp = 0; anim.push((t, dt, k = 1) => { amp += ((.8 * k) - amp) * Math.min(1, (dt || .016) * (k > amp ? .35 : .5)); if (dt == null) amp = .8; pv.rotation.x = Math.sin(t * 1.05) * amp });
  },
  drop(g, anim, col, lq) {
    const K = new K1160(), KM = new K1160(), S = lq ? 12 : 24, H = 24;
    K.cyl(2.6, 2.8, .45, 0xd9d2c4, 0, .22, 0, S).cyl(2.2, 2.2, .35, 0xf6ecd8, 0, .62, 0, S);
    K.cyl(.75, .9, H, 0xe8eef6, 0, H / 2, 0, lq ? 8 : 16);
    for (let i = 0; i < 10; i++) K.cyl(.92, .92, .16, i % 2 ? col : 0xffffff, 0, 2.5 + i * 2.1, 0, lq ? 8 : 16);
    for (let k = 0; k < 4; k++) { const a = k / 4 * 2 * PI; K.box(.12, H - 2, .1, 0x3a4658, Math.cos(a) * .86, H / 2 + .6, Math.sin(a) * .86, 0, -a) }
    K.cyl(1.25, 1.0, 1.0, col, 0, H + .3, 0, lq ? 8 : 16).cyl(.6, 1.25, .7, 0xffffff, 0, H + 1.15, 0, lq ? 8 : 16).add(new THREE.ConeGeometry(.12, 1.4, 6), 0xdfe5ee, 0, H + 2.2, 0);
    K.into(g);
    const KB = new K1160(); for (let i = 0; i < (lq ? 8 : 18); i++) KB.sph(.1, i % 2 ? 0xff5a6e : 0xfff1a8, 0, 2.0 + i * (H - 2) / (lq ? 8 : 18), .93, 5, 4); KB.sph(.18, 0xff3344, 0, H + 2.95, 0, 6, 5); KB.into(g, 'bulb');
    const car = grp1160(g, 0, 1.4, 0, true), KC = new K1160(), KCM = new K1160(), n = lq ? 8 : 12;
    KC.add(new THREE.TorusGeometry(1.45, .32, 8, S), col, 0, 0, 0, PI / 2).cyl(1.55, 1.55, .5, 0x2b3441, 0, .25, 0, S, 0, 0, 0, true);
    for (let k = 0; k < n; k++) {
      const a = k / n * 2 * PI, x = Math.cos(a) * 1.95, z = Math.sin(a) * 1.95, cc = PAL1160[k % 8];
      KC.box(.48, .5, .1, 0x1d2430, x * .95, .05, z * .95, 0, -a + PI / 2).box(.46, .08, .38, 0x1d2430, x, -.2, z, 0, -a + PI / 2);
      KCM.add(new THREE.TorusGeometry(.2, .05, 4, 8, PI), cc, x * 1.02, .22, z * 1.02, 0, -a, 0).cyl(.03, .03, .45, 0x9aa3ae, Math.cos(a) * 2.15, -.48, Math.sin(a) * 2.15, 4);
    }
    KC.into(car); KCM.into(car, 'metal');
    // up slowly, wait at the top, drop, brake, wait at the bottom (14 s); it always finishes the drop before it stops
    const yAt = c => c < 7.5 ? 1.4 + 17.6 * (c / 7.5) * (c / 7.5) * (3 - 2 * c / 7.5) : c < 9.5 ? 19 + Math.sin((c - 7.5) * 6) * .04 : c < 10.6 ? 19 - 17.6 * ((c - 9.5) / 1.1) ** 2 : c < 11.3 ? 1.4 + Math.sin((c - 10.6) / .7 * PI) * .35 : 1.4;
    const f = (t, dt, k = 1) => { car.position.y = yAt(t % 14) }; f.rest = t => (t % 14) >= 11.6 || (t % 14) < .05; anim.push(f);
  }
};
// ---- the ride models replace the 8.0 ones (Park Lands use the same models); the swan boats keep theirs
{ const a0 = att3d80; att3d80 = function (type, g, anim, col) {
  const f = RIDE1160[type]; if (!f || G1160.off) return a0.apply(this, arguments);
  try { const lq = lq1160(); f(g, anim, col == null ? 0xff5a6e : col, lq); G1160.stats.built++; return g }
  catch (e) { console.warn('10.16 ride model', type, e); while (g.children.length) g.remove(g.children[0]); anim.length = 0; return a0.apply(this, arguments) }
} }

// ---- 2. smooth motion: one driver per ride eases its speed up and down ------------------------------------------------
// The ride's own clock (animT) only moves while it runs. The driver keeps its own clock and a speed between 0 and 1 that
// follows "is the ride running": up in about 2 s, down in about 3 s. Each model also gets k (0..1) for things like the
// ship's swing and the horses' bob. A model with a rest test (the drop tower) keeps going until it is back at rest.
function easeDriver1160(list) {
  const S = { t: 0, sp: 0, last: null, idle: 0 };
  const drv = (t, dt) => {
    dt = Math.min(dt || 0, .1); const moving = G1160.spin || (S.last != null && t !== S.last); S.last = t;
    S.idle = moving ? 0 : S.idle + dt; const want = moving || S.idle < .25 ? 1 : 0;
    let tgt = want; if (!want) for (const f of list) if (f.rest && !f.rest(S.t)) { tgt = 1; break }
    S.sp += (tgt - S.sp) * Math.min(1, dt * (tgt > S.sp ? 1.6 : 1.1)); if (S.sp < .002 && !tgt) S.sp = 0;
    S.t += dt * S.sp; for (let i = 0; i < list.length; i++) list[i](S.t, dt, S.sp);
  };
  drv.ease1160 = S; return drv;
}

// ---- 3. ride plazas ---------------------------------------------------------------------------------------------------
function plazaMat1160(round) {
  const k = round ? 'plR' : 'plB', M = G1160.mats; if (M[k]) return M[k]; const hi = hi1160(), N = hi ? 512 : 256;
  const t = canvasTex(N, N, (c, W, H) => {
    let sd = round ? 11 : 23; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    c.fillStyle = '#b8ad9b'; c.fillRect(0, 0, W, H);
    if (round) {
      const cx = W / 2, cy = H / 2, ring = W / 22;
      for (let y = 0; y < H; y += ring * .8) for (let x = 0; x < W; x += ring * .8) { const v = 200 + r() * 26 | 0; c.fillStyle = `rgb(${v},${v - 8},${v - 22})`; c.fillRect(x + 1, y + 1, ring * .8 - 2, ring * .8 - 2) }
      for (let i = 11; i >= 1; i--) { const R = i * ring; c.fillStyle = '#9d927f'; c.beginPath(); c.arc(cx, cy, R, 0, 2 * PI); c.fill(); const n = Math.max(6, Math.round(2 * PI * R / (ring * 1.3)));
        for (let k = 0; k < n; k++) { const a0 = k / n * 2 * PI, a1 = (k + 1) / n * 2 * PI - .02, v = (i % 4 === 0 ? 168 : 206) + r() * 28 | 0; c.fillStyle = i % 4 === 0 ? `rgb(${v - 30},${v - 40},${v - 50})` : `rgb(${v},${v - 9},${v - 24})`; c.beginPath(); c.arc(cx, cy, R - 1.2, a0, a1); c.arc(cx, cy, R - ring + 1.2, a1, a0, true); c.closePath(); c.fill() } }
      c.fillStyle = '#d6b25e'; c.beginPath(); c.arc(cx, cy, ring * .7, 0, 2 * PI); c.fill();
    } else {
      const bw = W / 16, bh = bw / 2; for (let y = 0, row = 0; y < H; y += bh, row++) for (let x = -bw; x < W; x += bw) { const v = 196 + r() * 30 | 0; c.fillStyle = `rgb(${v},${v - 10},${v - 26})`; c.fillRect(x + (row % 2) * bw / 2 + 1, y + 1, bw - 2, bh - 2) }
    }
    const im = c.getImageData(0, 0, W, H), d = im.data; for (let i = 0; i < d.length; i += 4) { const n = (r() - .5) * 14; d[i] += n; d[i + 1] += n; d[i + 2] += n } c.putImageData(im, 0, 0);
  });
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; try { t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()) } catch (e) { }
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: .88 }); if (hi) { m.bumpMap = t; m.bumpScale = .012 } m.userData.hd103no = 1; m.userData.noSnow108 = 0;
  M[k] = keep1160(m); return m;
}
function plaza1160(g, W, D, col) {
  const round = Math.abs(W - D) < .1, m = plazaMat1160(round), geo = new THREE.BoxGeometry(W, .08, D);
  if (!round) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * W / 8, uv.getY(i) * D / 8) }
  const p = new THREE.Mesh(geo, m); p.position.y = .04; p.receiveShadow = true; p.userData.plaza1160 = 1; g.add(p);
  const K = new K1160(), kc = 0x8d8a84, e = .22; K.box(W + e, .14, e, kc, 0, .07, D / 2).box(W + e, .14, e, kc, 0, .07, -D / 2).box(e, .14, D, kc, W / 2, .07, 0).box(e, .14, D, kc, -W / 2, .07, 0);
  K.box(W - .5, .012, .08, col, 0, .086, D / 2 - .35).box(W - .5, .012, .08, col, 0, .086, -D / 2 + .35).box(.08, .012, D - .5, col, W / 2 - .35, .086, 0).box(.08, .012, D - .5, col, -W / 2 + .35, .086, 0);
  const km = K.into(g); if (km) km.userData.plaza1160 = 1;
}
{ const b0 = objBuild10; objBuild10 = function (o) {
  const g = b0.apply(this, arguments);
  try {
    const inf = objInfo10(o);
    if (inf && inf.t === 'flat' && o.rt) {
      if (o.rt.anim && o.rt.anim.length && !o.rt.anim.ease1160) { const d = easeDriver1160(o.rt.anim.slice()); o.rt.anim = [d]; o.rt.anim.ease1160 = d.ease1160 }
      if (!G1160.off) { const pad = g.children[1];
        if (pad && pad.isMesh && pad.geometry && pad.geometry.attributes.color) { pad.geometry.computeBoundingBox(); if (pad.geometry.boundingBox.max.y < .1) { g.remove(pad); pad.geometry.dispose(); const W = inf.w * TS10 - .3, D = inf.d * TS10 - .3, cc = o.col && o.col.body ? parseInt(o.col.body.slice(1), 16) : inf.col; plaza1160(g, W, D, cc) } } }
    }
  } catch (e) { console.warn('10.16 ride extras', e) }
  return g;
} }

// ---- 4. ground: grass painting and fine grass bump; path paving and kerbs ----------------------------------------------
// The grass canvas keeps its size (16 px a tile) so painting costs the same as before; only the look changes.
{
  const n0 = grassBase10; let gb = null;
  grassBase10 = function (W) {
    if (gb && gb.W === W) return gb.a; const a = n0(W).slice(), r = rng10(1160);
    // clover clumps and darker tufts on top of the old noise
    for (let k = 0; k < W * W / 90; k++) { const x = r() * W | 0, y = r() * W | 0, s = 1 + r() * 2.5, d = r() < .5 ? -.09 : .07; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const q = Math.hypot(dx, dy); if (q > s) continue; const i = ((y + dy + W) % W) * W + ((x + dx + W) % W); a[i] += d * (1 - q / (s + .01)) } }
    gb = { W, a }; return a;
  };
  const p0 = terraPaint10;
  terraPaint10 = function () {
    p0.apply(this, arguments);
    try {
      const T_ = TY.terra; if (!T_.cv || !T_.imd || G1160.off) return; const W = T_.cv.width, S = W / GW10, D = T_.imd.data, own = TY.own, path = TY.path, H = TY.hgt;
      for (let j = 0; j < GH10; j++) for (let i = 0; i < GW10; i++) {
        const k = tI10(i, j); if (H[k] < 0 || path[k]) continue; const ow = own[k];
        // mowing stripes, two tiles wide, alternating across the park (only on your land)
        const st = ow ? ((j >> 1) % 2 ? 1.05 : .955) : 1;
        for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = ((j * S + y) * W + i * S + x) * 4; D[o] = Math.min(255, D[o] * st); D[o + 1] = Math.min(255, D[o + 1] * st * 1.01); D[o + 2] = Math.min(255, D[o + 2] * st) }
        // a few tiny flowers (daisies and buttercups) on grass away from paths
        let hs = (Math.imul(k + 1, 2654435761) >>> 0) || 1; const hr = () => (hs = Math.imul(hs ^ (hs >>> 15), 2246822519) >>> 0) / 4294967296; if (hr() < .12) { const n = 1; for (let q = 0; q < n; q++) { const x = i * S + 1 + (hr() * (S - 2) | 0), y = j * S + 1 + (hr() * (S - 2) | 0), o = (y * W + x) * 4, yl = hr() < .4; D[o] = (D[o] + (yl ? 240 : 236)) / 2; D[o + 1] = (D[o + 1] + (yl ? 214 : 238)) / 2; D[o + 2] = (D[o + 2] + (yl ? 90 : 228)) / 2 } }
      }
      T_.cv.getContext('2d').putImageData(T_.imd, 0, 0); T_.tx.needsUpdate = true;
    } catch (e) { console.warn('10.16 grass', e) }
  };
}
// fine grass bump (Medium and up, not phones): a small tiling texture that only changes the lighting
function grassBump1160() {
  if (G1160.mats.gBump) return G1160.mats.gBump; const N = 256, r = rng10(4242);
  const t = canvasTex(N, N, (c, W, H) => { const im = c.createImageData(W, H), d = im.data; for (let i = 0; i < W * H; i++) { const v = 128 + (r() - .5) * 90; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255 } c.putImageData(im, 0, 0);
    c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 1; for (let k = 0; k < 2200; k++) { const x = r() * W, y = r() * H, l = 2 + r() * 4, a = -PI / 2 + (r() - .5) * .9; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke() } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.repeat.set(GW10 * 2.2, GH10 * 2.2); try { t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()) } catch (e) { }
  return G1160.mats.gBump = t;
}
function lawnLook1160() {
  try { const m = TY.lawnM; if (!m || G1160.off) return; const want = hi1160(); if (want && m.bumpMap !== grassBump1160()) { m.bumpMap = grassBump1160(); m.bumpScale = .9; m.needsUpdate = true } else if (!want && m.bumpMap && m.bumpMap === G1160.mats.gBump) { m.bumpMap = null; m.needsUpdate = true } } catch (e) { }
}
{ const w0 = tyWorld10; tyWorld10 = function () { const r = w0.apply(this, arguments); lawnLook1160(); return r } }
// paths: richer paving in the same eight swatches (tarmac, sandstone, red brick, slate, boardwalk, kerb side, …)
{
  const pm0 = parkPathMaterial104;
  parkPathMaterial104 = function () {
    if (G1160.off) return pm0.apply(this, arguments);
    try {
      const hi = hi1160(), sz = hi ? 256 : 128;
      const texture = canvasTex(sz * 8, sz, (ctx, w, h) => {
        let seed = 1160; const rn = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
        const im = ctx.createImageData(w, h), D = im.data, f = sz / 128;
        // a few soft value-noise maps for stains and wear
        const big = new Float32Array(17 * 17); for (let i = 0; i < big.length; i++) big[i] = rn();
        const nz = (u, v, s) => { const x = u * s, y = v * s, i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, q = (a, b) => big[((b % 16) * 17) + (a % 16)]; return (q(i, j) * (1 - fx) + q(i + 1, j) * fx) * (1 - fy) + (q(i, j + 1) * (1 - fx) + q(i + 1, j + 1) * fx) * fy };
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const tile = Math.floor(x / sz), u = (x % sz) / f, v_ = y / f, g = rn(); let v = 230;
          const stain = (nz(u / 128, v_ / 128, 4) - .5) * 22;
          if (tile === 0) { v = 206 + g * 34 + (g > .985 ? 22 : 0) - (g < .05 ? 26 : 0) + stain; const ck = Math.abs(Math.sin(u * .05 + v_ * .21) * 40 + Math.sin(v_ * .09) * 30 - u * .3 + 18) < .9 && nz(u / 128, v_ / 128, 2) > .62; if (ck) v -= 50 }
          else if (tile === 1) { // sandstone flags of three sizes
            const row = Math.floor(v_ / 32), off = (row % 2) * 21, wdt = [32, 48, 40][row % 3], col = Math.floor((u + off) / wdt), gx = (u + off) % wdt, gy = v_ % 32;
            v = 214 + 18 * Math.sin(col * 7.3 + row * 3.1) + g * 12 + stain * .6; if (gx < 1.4 || gy < 1.4) v = 150 + g * 14; else if (gx < 2.6 || gy < 2.6) v -= 12;
          } else if (tile === 2) { // herringbone brick
            const s = 16, a = Math.floor((u + v_) / s), b = Math.floor((u - v_ + 256) / (s * 2)), lx = (u + v_) % s, ly = (u - v_ + 256) % (s * 2), turned = (a + b) % 2;
            v = 208 + 16 * Math.sin(a * 12.9 + b * 7.7) + g * 14 + stain * .5; if ((turned ? lx : ly % s) < 1.3 || (turned ? ly : lx) < 1.3) v = 146 + g * 16;
          } else if (tile === 3) { // slate: irregular dark slabs
            const cx = Math.floor(u / 26), cy = Math.floor(v_ / 22), jx = (u + Math.sin(v_ * .2 + cx) * 3) % 26, jy = (v_ + Math.sin(u * .17 + cy) * 3) % 22;
            v = 196 + 22 * Math.sin(cx * 5.1 + cy * 9.3) + g * 10 + stain * .5 + Math.sin(u * .9 + v_ * .4) * 3; if (jx < 1.5 || jy < 1.5) v = 120 + g * 10;
          } else if (tile === 4) { // boardwalk planks with grain and nails
            const seam = v_ % 16, row = Math.floor(v_ / 16), knot = Math.sin(.087 * u + 1.4 * Math.sin(row * 2.51));
            v = 220 + 10 * Math.sin(v_ * 2.2 + knot * .9) + 7 * Math.cos(.17 * u + row) + g * 9; if (seam < 1.5) v = 140 + g * 12; if ((Math.abs(u - 5) < 1.2 || Math.abs(u - 122) < 1.2) && (Math.abs(seam - 5) < 1.2 || Math.abs(seam - 11) < 1.2)) v = 110;
          } else if (tile === 5) { v = 196 + g * 20 + Math.sin(v_ * .6) * 4 } // kerb side
          else if (tile === 6) { v = 238 + g * 12 - (v_ % 32 < 1.4 ? 46 : 0) } // kerb top: light concrete blocks
          else v = 232;
          const i = (y * w + x) * 4; D[i] = D[i + 1] = D[i + 2] = Math.max(0, Math.min(255, v)); D[i + 3] = 255;
        }
        ctx.putImageData(im, 0, 0);
      });
      texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      const surface = new THREE.MeshStandardMaterial({ map: texture, vertexColors: true, roughness: .84, side: THREE.DoubleSide });
      if (hi) { surface.bumpMap = texture; surface.bumpScale = .02 } surface.userData.hd103no = 1; return surface;
    } catch (e) { console.warn('10.16 paths', e); return pm0.apply(this, arguments) }
  };
}
// paths: seamless tiles (no gaps between neighbours), a kerb face only on the outer edges, and a raised light-stone kerb
// strip along every edge where the path meets grass. Bridges keep their deck, posts and get a low wooden rail.
{ const p0 = terraPaths10; terraPaths10 = function () {
  if (G1160.off) return p0.apply(this, arguments);
  const T_ = TY.terra; if (!T_.mesh) return; if (T_.pathMesh) { T_.pathMesh.geometry.dispose(); TY.root.remove(T_.pathMesh); T_.pathMesh = null }
  const pos = [], col = [], uv = [], idx = [], C = TY.cH, yk = (ci, cj) => C[cI10(ci, cj)] + .07, kw = .24, kh = .1; let sw = 0;
  const quad = (a, b, c, d, cr) => { const n = pos.length / 3, l = (sw + .006) / 8, r = (sw + .994) / 8; uv.push(l, .006, r, .006, l, .994, r, .994); pos.push(...a, ...b, ...c, ...d); for (let q = 0; q < 4; q++) col.push(cr.r, cr.g, cr.b); idx.push(n, n + 2, n + 1, n + 1, n + 2, n + 3) };
  const side = new THREE.Color(), kTop = new THREE.Color(0xeeebe4), kSide = new THREE.Color(0xc9c4b8), rail = new THREE.Color(0x7a5434);
  for (let k = 0; k < GW10 * GH10; k++) {
    const st = TY.path[k]; if (!st) continue; const i = k % GW10, j = (k - i) / GW10, x0 = (i - GW10 / 2) * TS10, x1 = x0 + TS10, z0 = (j - GH10 / 2) * TS10, z1 = z0 + TS10, br = TY.hgt[k] < 0;
    const Y = (ci, cj) => br ? TER10.bridge : yk(ci, cj), y00 = Y(i, j), y10 = Y(i + 1, j), y01 = Y(i, j + 1), y11 = Y(i + 1, j + 1), cr = new THREE.Color(br ? 0x9a7248 : PATHS10[st - 1].c);
    sw = br ? 4 : st - 1; quad([x0, y00, z0], [x1, y10, z0], [x0, y01, z1], [x1, y11, z1], cr);
    side.copy(cr).multiplyScalar(.72); const dn = br ? .55 : .3;
    // the four edges: [outer corner A, outer corner B, inward direction]
    const E = [[0, -1, [x0, z0, y00], [x1, z0, y10], [0, 1]], [1, 0, [x1, z0, y10], [x1, z1, y11], [-1, 0]], [0, 1, [x1, z1, y11], [x0, z1, y01], [0, -1]], [-1, 0, [x0, z1, y01], [x0, z0, y00], [1, 0]]];
    for (const [di, dj, A, Bc, inw] of E) {
      const a = i + di, b = j + dj, nb = inG10(a, b) ? tI10(a, b) : -1, nP = nb >= 0 && TY.path[nb], nBr = nb >= 0 && TY.hgt[nb] < 0;
      if (nP && nBr === br) continue;// joins another path tile at the same level: no edge at all
      sw = br ? 4 : 5; quad([A[0], A[2], A[1]], [A[0], A[2] - dn, A[1]], [Bc[0], Bc[2], Bc[1]], [Bc[0], Bc[2] - dn, Bc[1]], side);
      if (nP) continue;// a bridge meeting a land path: only the face
      const ia = [A[0] + inw[0] * kw, A[1] + inw[1] * kw], ib = [Bc[0] + inw[0] * kw, Bc[1] + inw[1] * kw];
      if (br) { sw = 4; const h = .55; quad([ia[0], A[2] + h, ia[1]], [A[0], A[2] + h, A[1]], [ib[0], Bc[2] + h, ib[1]], [Bc[0], Bc[2] + h, Bc[1]], rail); quad([A[0], A[2] + h, A[1]], [A[0], A[2] + h - .14, A[1]], [Bc[0], Bc[2] + h, Bc[1]], [Bc[0], Bc[2] + h - .14, Bc[1]], rail); continue }
      sw = 6; quad([ia[0], A[2] + kh, ia[1]], [A[0], A[2] + kh, A[1]], [ib[0], Bc[2] + kh, ib[1]], [Bc[0], Bc[2] + kh, Bc[1]], kTop);
      sw = 5; quad([ia[0], A[2], ia[1]], [ia[0], A[2] + kh, ia[1]], [ib[0], Bc[2], ib[1]], [ib[0], Bc[2] + kh, ib[1]], kSide); quad([A[0], A[2] + kh, A[1]], [A[0], A[2] - .02, A[1]], [Bc[0], Bc[2] + kh, Bc[1]], [Bc[0], Bc[2] - .02, Bc[1]], kSide);
    }
    if (br) { sw = 4; for (const [px, pz] of [[x0 + .2, z0 + .2], [x1 - .2, z0 + .2], [x0 + .2, z1 - .2], [x1 - .2, z1 - .2]]) { const w = .09, y = TER10.bridge + .55, b = TER10.water - 1.6; quad([px - w, y, pz], [px - w, b, pz], [px + w, y, pz], [px + w, b, pz], side); quad([px, y, pz - w], [px, b, pz - w], [px, y, pz + w], [px, b, pz + w], side) } }
  }
  if (!pos.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, T_.pathM); m.receiveShadow = true; m.frustumCulled = false; m.name = 'paths10'; TY.root.add(m); T_.pathMesh = m; T_.kerb1160 = 1;
} }

// ---- test hooks (test harness only)
if (window.__coasterTestHarness === true) DBG10.v1160 = {
  tb: () => { const o = {}; const cnt = m => m.geometry ? (m.geometry.index ? m.geometry.index.count : (m.geometry.attributes.position ? m.geometry.attributes.position.count : 0)) / 3 * (m.isInstancedMesh ? m.count : 1) : 0; TY.root.children.forEach((c, i) => { let t = 0; c.traverseVisible(m => { if (m.isMesh) t += cnt(m) }); const k = (c.name || c.type) + (c.userData && c.userData.obj10 ? ':obj' : ''); o[k] = (o[k] || 0) + Math.round(t) }); return o },
  spin: on => { G1160.spin = !!on; return G1160.spin },
  off: on => { G1160.off = !!on; return G1160.off },
  state: () => { let rides = 0, eased = 0, sp = 0, plaza = 0; try { for (const o of TY.park.objs) { const inf = objInfo10(o); if (!inf || inf.t !== 'flat' || !o.rt) continue; rides++; if (o.rt.anim && o.rt.anim.ease1160) { eased++; sp += o.rt.anim.ease1160.sp } if (o.rt.g) o.rt.g.traverse(q => { if (q.userData.plaza1160) plaza++ }) } } catch (e) { }
    return { built: G1160.stats.built, rides, eased, sp: +sp.toFixed(3), plaza, kerb: !!(TY.terra && TY.terra.kerb1160), pathTris: TY.terra && TY.terra.pathMesh ? TY.terra.pathMesh.geometry.index.count / 3 : 0, bump: !!(TY.lawnM && TY.lawnM.bumpMap), lq: lq1160() } },
  model: type => { const g = new THREE.Group(), an = []; att3d80(type, g, an, 0xff5a6e); let tris = 0, meshes = 0; g.traverse(q => { if (q.isMesh) { meshes++; const gg = q.geometry; tris += (gg.index ? gg.index.count : gg.attributes.position.count) / 3 } }); g.traverse(q => { if (q.geometry) q.geometry.dispose() }); return { tris: Math.round(tris), meshes, anim: an.length } }
};
