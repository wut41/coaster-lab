// "In this town, nobody sleeps." — deterministic three.js scene.
// window.setFrame(t) poses everything for time t (seconds) and renders one frame.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
const QS = new URLSearchParams(location.search);

const TL = await (await fetch('/build/timeline.json')).json();
await document.fonts.load('40px Mont'); await document.fonts.load('40px Lucky');
const W = 1080, H = 1920;

// ---------------------------------------------------------------- utils
let seed = 1234;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = k => k * k * (3 - 2 * k);
const ease = {
  io: k => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  out: k => 1 - Math.pow(1 - k, 3),
  in: k => k * k * k,
  lin: k => k,
};
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const between = (t, a, b) => t >= a && t < b;
const EV = TL.events;
const HUSS = [...EV.hussA, ...EV.hussB, EV.hussC, ...EV.hussD];
const lastHuss = t => { let h = -99; for (const x of HUSS) if (x <= t) h = x; return h; };
const hussPulse = (t, dec = 0.16) => { const h = lastHuss(t); return h < 0 ? 0 : Math.exp(-(t - h) / dec); };

// ---------------------------------------------------------------- renderer
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x1a2150, 0.0125);
const camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 600);

const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
let gtao = null;
if (QS.get('ao') !== '0') {
  gtao = new GTAOPass(scene, camera, W, H);
  gtao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1.2, scale: 1.0, samples: 12 });
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
  gtao.blendIntensity = 0.85;
  composer.addPass(gtao);
}
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.5, 0.5, 0.9);
composer.addPass(bloom);
composer.addPass(new OutputPass());
// film grade in display space: split-tone, gentle S-curve, saturation, vignette, edge chroma, grain
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVig: { value: 0.32 }, uWarm: { value: 0.0 }, uCA: { value: 0.0018 }, uSat: { value: 1.12 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uVig, uWarm, uCA, uSat; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + uTime*37.0) * 43758.5453); }
    void main(){
      vec2 d = vUv - .5; float r2 = dot(d,d);
      vec3 c;
      c.r = texture2D(tDiffuse, vUv - d * uCA * r2 * 8.).r;
      c.g = texture2D(tDiffuse, vUv).g;
      c.b = texture2D(tDiffuse, vUv + d * uCA * r2 * 8.).b;
      float l = dot(c, vec3(.2126,.7152,.0722));
      c = mix(vec3(l), c, uSat);
      c += mix(vec3(-.012,.0,.03), vec3(.035,.012,-.02), smoothstep(.15,.85,l)) * (1. + uWarm);   // teal shadows / warm highlights
      c = mix(c, c*c*(3.-2.*c), .22);                                                          // soft S-curve
      c *= 1. - uVig * smoothstep(.12, .62, r2 * 1.9);
      c += (h(vUv*1000.) - .5) * .028;
      gl_FragColor = vec4(clamp(c,0.,1.), 1.);
    }`,
});
composer.addPass(grade);

// ---------------------------------------------------------------- textures
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
const noiseFill = (g, w, h, base, amt, n = 4000) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { const v = (rnd() - .5) * amt; g.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${Math.abs(v)})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
};
const roadTex = canvasTex(512, 512, (g, w, h) => {
  noiseFill(g, w, h, '#2b2d36', 0.12, 9000);
  g.fillStyle = '#e8c547'; for (let y = 0; y < h; y += 128) g.fillRect(w / 2 - 6, y + 20, 12, 70);
}, [1, 12]);
const walkTex = canvasTex(256, 256, (g, w, h) => {
  noiseFill(g, w, h, '#7d7f8c', 0.08, 2500);
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3; for (let y = 0; y <= h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
}, [1, 30]);
const grassTex = canvasTex(256, 256, (g, w, h) => noiseFill(g, w, h, '#2f5d36', 0.18, 6000), [30, 30]);
const stripeTex = (a, b, n = 8, vertical = false) => canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b;
  for (let i = 0; i < n; i++) vertical ? g.fillRect(i * w / n, 0, w / n / 2.4, h) : g.fillRect(0, i * h / n, w, h / n / 2.4);
});
const signTex = (text, bg, fg, font = 'Lucky', w = 512, h = 128, glow) => canvasTex(w, h, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.font = `${Math.floor(h * 0.62)}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (glow) { g.shadowColor = glow; g.shadowBlur = 18; }
  g.fillStyle = fg; g.fillText(text, w / 2, h / 2 + h * 0.04);
});

// faces ------------------------------------------------------------------
const faceCache = {};
function faceTex(kind, opts = {}) {
  const key = kind + JSON.stringify(opts);
  if (faceCache[key]) return faceCache[key];
  const tex = canvasTex(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    g.lineCap = 'round'; g.lineJoin = 'round';
    const ink = '#15151c';
    const eye = (x, y, rx, ry) => { g.fillStyle = ink; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
    const shine = (x, y, r = 5) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
    const brow = (x1, y1, x2, y2, w = 9) => { g.strokeStyle = ink; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
    const mouth = (pts, w = 8) => { g.strokeStyle = ink; g.lineWidth = w; g.beginPath(); g.moveTo(...pts[0]); if (pts.length === 3) g.quadraticCurveTo(...pts[1], ...pts[2]); else pts.slice(1).forEach(p => g.lineTo(...p)); g.stroke(); };
    const wideEye = (x, y, pr = 9, r = 27) => {
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      g.strokeStyle = ink; g.lineWidth = 6; g.stroke();
      g.strokeStyle = 'rgba(220,40,50,.75)'; g.lineWidth = 2;
      for (let i = 0; i < 4; i++) { const a = i * 1.6 + 0.4; g.beginPath(); g.moveTo(x + Math.cos(a) * r * .95, y + Math.sin(a) * r * .95); g.lineTo(x + Math.cos(a + .15) * r * .55, y + Math.sin(a + .2) * r * .55); g.stroke(); }
      eye(x, y, pr, pr);
    };
    const bags = (x, y) => { g.strokeStyle = 'rgba(95,60,140,.85)'; g.lineWidth = 7; g.beginPath(); g.arc(x, y + 22, 22, 0.35, Math.PI - 0.35); g.stroke(); g.lineWidth = 4; g.beginPath(); g.arc(x, y + 34, 16, 0.5, Math.PI - 0.5); g.stroke(); };
    const L = 86, R = 170, EY = 112;
    switch (kind) {
      case 'awake':
        wideEye(L, EY); wideEye(R, EY); bags(L, EY); bags(R, EY);
        brow(L - 26, 66, L + 22, 72, 8); brow(R - 22, 72, R + 26, 66, 8);
        mouth([[100, 190], [128, 184], [156, 192]], 7); break;
      case 'twitch':
        wideEye(L, EY); bags(L, EY); bags(R, EY);
        g.strokeStyle = ink; g.lineWidth = 9; g.beginPath(); g.moveTo(R - 26, EY + 2); g.lineTo(R + 26, EY - 4); g.stroke();
        brow(L - 26, 64, L + 22, 72, 8); brow(R - 24, 84, R + 26, 80, 8);
        mouth([[96, 192], [112, 182], [128, 194], [144, 182], [160, 192]], 6); break;
      case 'smug':
        g.fillStyle = ink; g.beginPath(); g.ellipse(L, EY + 6, 17, 10, 0, 0, Math.PI); g.fill(); g.beginPath(); g.ellipse(R, EY + 6, 17, 10, 0, 0, Math.PI); g.fill();
        brow(L - 24, EY - 14, L + 20, EY - 10, 10); brow(R - 20, EY - 30, R + 26, EY - 40, 10);
        mouth([[92, 182], [140, 196], [170, 168]], 9); break;
      case 'grin':
        eye(L, EY, 13, 19); eye(R, EY, 13, 19); shine(L + 4, EY - 7); shine(R + 4, EY - 7);
        brow(L - 22, EY - 36, L + 20, EY - 42, 10); brow(R - 20, EY - 42, R + 22, EY - 36, 10);
        g.fillStyle = ink; g.beginPath(); g.moveTo(84, 170); g.quadraticCurveTo(128, 236, 172, 170); g.closePath(); g.fill();
        g.fillStyle = '#fff'; g.fillRect(96, 172, 64, 12); break;
      case 'strain':
        g.strokeStyle = ink; g.lineWidth = 9;
        [[L, 1], [R, -1]].forEach(([x, s]) => { g.beginPath(); g.moveTo(x - 22 * s, EY - 10); g.lineTo(x + 18 * s, EY + 2); g.lineTo(x - 22 * s, EY + 14); g.stroke(); });
        brow(L - 24, EY - 34, L + 22, EY - 24, 11); brow(R - 22, EY - 24, R + 24, EY - 34, 11);
        g.fillStyle = ink; g.fillRect(86, 166, 84, 34); g.fillStyle = '#fff'; g.fillRect(92, 172, 72, 22);
        g.strokeStyle = ink; g.lineWidth = 4; for (let x = 104; x < 160; x += 14) { g.beginPath(); g.moveTo(x, 172); g.lineTo(x, 194); g.stroke(); }
        g.fillStyle = 'rgba(120,200,255,.9)'; g.beginPath(); g.ellipse(206, 70, 9, 14, 0, 0, Math.PI * 2); g.fill(); break;
      case 'shock':
        [L, R].forEach(x => { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, EY, 28, 0, 7); g.fill(); g.strokeStyle = ink; g.lineWidth = 6; g.stroke(); eye(x, EY, 6, 6); });
        brow(L - 24, EY - 46, L + 22, EY - 54, 9); brow(R - 22, EY - 54, R + 24, EY - 46, 9);
        g.fillStyle = ink; g.beginPath(); g.ellipse(128, 192, 20, 26, 0, 0, 7); g.fill(); break;
      case 'angry':
        g.fillStyle = ink; g.beginPath(); g.ellipse(L, EY + 6, 15, 11, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(R, EY + 6, 15, 11, 0, 0, 7); g.fill();
        brow(L - 28, EY - 26, L + 20, EY - 6, 12); brow(R - 20, EY - 6, R + 28, EY - 26, 12);
        if (opts.bags !== false) bags(L, EY - 4), bags(R, EY - 4);
        mouth([[96, 196], [128, 176], [160, 196]], 9); break;
      case 'confused':
        eye(L, EY, 12, 17); eye(R, EY, 12, 17); shine(L + 4, EY - 6, 4); shine(R + 4, EY - 6, 4); bags(L, EY - 4); bags(R, EY - 4);
        brow(L - 24, EY - 44, L + 20, EY - 30, 9); brow(R - 22, EY - 32, R + 24, EY - 50, 9);
        mouth([[100, 188], [114, 180], [128, 190], [142, 180], [156, 188]], 6); break;
      case 'sleep':
        g.strokeStyle = ink; g.lineWidth = 8;
        [L, R].forEach(x => { g.beginPath(); g.arc(x, EY - 6, 20, 0.25, Math.PI - 0.25); g.stroke(); });
        brow(L - 22, EY - 30, L + 20, EY - 28, 7); brow(R - 20, EY - 28, R + 22, EY - 30, 7);
        g.fillStyle = ink; g.beginPath(); g.ellipse(128, 188, 14, 11, 0, 0, 7); g.fill();
        g.fillStyle = 'rgba(140,210,255,.9)'; g.beginPath(); g.ellipse(146, 210, 6, 11, 0, 0, 7); g.fill();
        if (opts.blush !== false) { g.fillStyle = 'rgba(255,120,140,.3)'; g.beginPath(); g.ellipse(58, 150, 18, 10, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(198, 150, 18, 10, 0, 0, 7); g.fill(); }
        break;
      case 'sad':
        eye(L, EY + 4, 12, 15); eye(R, EY + 4, 12, 15); shine(L + 4, EY - 2, 4); shine(R + 4, EY - 2, 4);
        brow(L - 24, EY - 18, L + 20, EY - 34, 9); brow(R - 20, EY - 34, R + 24, EY - 18, 9);
        mouth([[100, 196], [128, 180], [156, 196]], 8);
        g.fillStyle = 'rgba(120,200,255,.95)'; g.beginPath(); g.ellipse(L - 4, EY + 34, 6, 10, 0, 0, 7); g.fill(); break;
      case 'plead':
        [L, R].forEach(x => { g.fillStyle = ink; g.beginPath(); g.ellipse(x, EY, 25, 30, 0, 0, 7); g.fill(); shine(x + 8, EY - 10, 9); shine(x - 8, EY + 10, 4); });
        brow(L - 24, EY - 30, L + 18, EY - 46, 8); brow(R - 18, EY - 46, R + 24, EY - 30, 8);
        mouth([[106, 192], [118, 186], [128, 192], [138, 186], [150, 192]], 6);
        g.fillStyle = 'rgba(255,120,140,.35)'; g.beginPath(); g.ellipse(52, 160, 18, 10, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(204, 160, 18, 10, 0, 0, 7); g.fill(); break;
      case 'dizzy':
        g.strokeStyle = ink; g.lineWidth = 6;
        [L, R].forEach(x => { g.beginPath(); for (let a = 0; a < 14; a += .2) { const r = 2 + a * 1.9; g.lineTo(x + Math.cos(a) * r, EY + Math.sin(a) * r); } g.stroke(); });
        mouth([[100, 190], [114, 200], [128, 186], [142, 200], [156, 190]], 7); break;
      case 'focus':
        g.fillStyle = ink; g.beginPath(); g.ellipse(L, EY + 4, 16, 10, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(R, EY + 4, 16, 10, 0, 0, 7); g.fill();
        shine(L + 5, EY, 3); shine(R + 5, EY, 3);
        brow(L - 26, EY - 24, L + 22, EY - 10, 13); brow(R - 22, EY - 10, R + 26, EY - 24, 13);
        mouth([[104, 186], [152, 186]], 9); break;
      default: // neutral
        eye(L, EY, 12, 18); eye(R, EY, 12, 18); shine(L + 4, EY - 7); shine(R + 4, EY - 7);
        mouth([[104, 182], [128, 196], [152, 182]], 7);
    }
    if (opts.glasses) {
      g.strokeStyle = '#c9a13b'; g.lineWidth = 6;
      g.beginPath(); g.arc(L, EY, 34, 0, 7); g.stroke(); g.beginPath(); g.arc(R, EY, 34, 0, 7); g.stroke();
      g.beginPath(); g.moveTo(L + 34, EY); g.lineTo(R - 34, EY); g.stroke();
    }
    if (opts.blush) { g.fillStyle = 'rgba(255,110,130,.35)'; g.beginPath(); g.ellipse(58, 160, 18, 10, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(198, 160, 18, 10, 0, 0, 7); g.fill(); }
  });
  faceCache[key] = tex; return tex;
}

// ---------------------------------------------------------------- materials
const matCache = {};
function mat(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (!matCache[key]) matCache[key] = new THREE.MeshStandardMaterial({ color, roughness: o.r ?? 0.72, metalness: o.m ?? 0, emissive: o.e ?? 0x000000, emissiveIntensity: o.ei ?? 1, map: o.map ?? null, side: o.side ?? THREE.FrontSide, transparent: !!o.tr, opacity: o.op ?? 1 });
  return matCache[key];
}
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
function box(w, h, d, m, x = 0, y = 0, z = 0, parent, cast = true) {
  const o = new THREE.Mesh(boxGeo, typeof m === 'object' ? m : mat(m));
  o.scale.set(w, h, d); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true;
  if (parent) parent.add(o);
  return o;
}
const cgeo = {};
function cbox(w, h, d, m, x = 0, y = 0, z = 0, parent) {  // soft-plastic bevelled box (characters)
  const k = [w, h, d].join(',');
  if (!cgeo[k]) cgeo[k] = new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.14);
  const o = new THREE.Mesh(cgeo[k], typeof m === 'object' ? m : mat(m));
  o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; if (parent) parent.add(o); return o;
}
function rbox(w, h, d, r, m, x = 0, y = 0, z = 0, parent) {
  const o = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), typeof m === 'object' ? m : mat(m));
  o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; if (parent) parent.add(o); return o;
}
function cyl(rt, rb, h, m, x = 0, y = 0, z = 0, parent, seg = 20) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), typeof m === 'object' ? m : mat(m));
  o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; if (parent) parent.add(o); return o;
}

// ---------------------------------------------------------------- sky
const SKY_U = { top: { value: new THREE.Color(.018, .025, .085) }, mid: { value: new THREE.Color(.06, .07, .22) }, hor: { value: new THREE.Color(.20, .16, .36) } };
const SKY = {};
{
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: SKY_U,
    vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 top, mid, hor; varying vec3 vp; void main(){ float h = clamp(vp.y,0.,1.);
      vec3 c = mix(hor, mid, smoothstep(0.,.18,h)); c = mix(c, top, smoothstep(.18,.7,h));
      gl_FragColor = vec4(c,1.); }`,
  }));
  scene.add(sky);
  const n = 1400, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, y = 0.12 + rnd() * 0.88, r = Math.sqrt(1 - y * y);
    pos.set([Math.cos(a) * r * 380, y * 380, Math.sin(a) * r * 380], i * 3);
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  SKY.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xdfe6ff, size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: .85 })); scene.add(SKY.stars);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(9, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.55, 1.35), fog: false }));
  moon.position.set(-60, 120, -260); scene.add(moon); SKY.moon = moon;
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(190,200,255,.55)'); gr.addColorStop(1, 'rgba(190,200,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }), fog: false, depthWrite: false, transparent: true }));
  glow.scale.set(70, 70, 1); glow.position.copy(moon.position); scene.add(glow); SKY.glow = glow;
  // morning sun + soft clouds
  const sunT = canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,250,230,1)'); gr.addColorStop(.18, 'rgba(255,236,190,.95)'); gr.addColorStop(.4, 'rgba(255,190,120,.35)'); gr.addColorStop(1, 'rgba(255,170,100,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
  SKY.sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunT, fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
  SKY.sun.scale.set(110, 110, 1); SKY.sun.position.set(90, 45, -260); SKY.sun.visible = false; scene.add(SKY.sun);
  const cloudT = canvasTex(256, 128, (g) => { for (let i = 0; i < 26; i++) { const x = 40 + rnd() * 176, y = 50 + rnd() * 40, r = 18 + rnd() * 30; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 128); } });
  SKY.clouds = [];
  for (let i = 0; i < 9; i++) {
    const m = new THREE.SpriteMaterial({ map: cloudT, fog: false, depthWrite: false, transparent: true, color: 0x6f78b8, opacity: .55 });
    const c = new THREE.Sprite(m); const a = -0.9 + i * 0.22; c.position.set(Math.sin(a) * 300, 70 + (i % 3) * 22, -Math.cos(a) * 300); c.scale.set(150 + (i % 2) * 60, 55, 1); scene.add(c); SKY.clouds.push(c);
  }
}

// ---------------------------------------------------------------- lights
const hemi = new THREE.HemisphereLight(0x5a6cc8, 0x1a1408, 0.9); scene.add(hemi);
const moonLight = new THREE.DirectionalLight(0xa9b8ff, 1.25);
moonLight.position.set(-18, 30, 12); moonLight.target.position.set(0, 0, -16);
moonLight.castShadow = true; moonLight.shadow.mapSize.set(2048, 2048);
Object.assign(moonLight.shadow.camera, { left: -28, right: 28, top: 36, bottom: -36, near: 1, far: 90 });
moonLight.shadow.bias = -0.0006; moonLight.shadow.normalBias = 0.03;
scene.add(moonLight, moonLight.target);
const fill = new THREE.PointLight(0xbfc8ff, 6, 9, 1.2); scene.add(fill); // camera-attached soft fill for faces

// ---------------------------------------------------------------- ground + street
{
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), mat('#ffffff', { map: grassTex, r: 1 }));
  grass.rotation.x = -Math.PI / 2; grass.position.set(0, -0.02, -20); grass.receiveShadow = true; scene.add(grass);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(8, 80), mat('#ffffff', { map: roadTex, r: 0.9 }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.0, -14); road.receiveShadow = true; scene.add(road);
  for (const s of [-1, 1]) {
    const w = box(2.6, 0.18, 80, mat('#ffffff', { map: walkTex, r: .9 }), s * 5.3, 0.09, -14, scene, false);
    box(0.25, 0.22, 80, '#9a9ca6', s * 4.05, 0.11, -14, scene, false);
  }
  // driveway to garage
  box(7, 0.04, 6, '#3a3c46', 0, 0.02, -32, scene, false);
}

// lamp posts --------------------------------------------------------------
const lamps = [];
const coneAlpha = canvasTex(16, 128, (g) => { const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#fff'); gr.addColorStop(.55, '#555'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, 16, 128); });
coneAlpha.colorSpace = THREE.NoColorSpace;
function lamp(x, z, withLight) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  cyl(0.09, 0.12, 5.2, '#23252e', 0, 2.6, 0, g, 10);
  const s = Math.sign(-x);
  box(1.1, 0.1, 0.1, '#23252e', s * 0.5, 5.15, 0, g);
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: new THREE.Color(1, .72, .38), emissiveIntensity: 3.2 });
  const head = box(0.55, 0.16, 0.4, bulbMat, s * 1.0, 5.02, 0, g, false);
  let light = null;
  if (withLight) { light = new THREE.PointLight(0xffb46b, 55, 16, 1.6); light.position.set(s * 1.0, 4.8, 0); g.add(light); }
  const coneMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .66, .32), alphaMap: coneAlpha, transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(2.3, 4.9, 32, 1, true), coneMat); cone.position.set(s * 1.0, 2.5, 0); g.add(cone);
  lamps.push({ bulbMat, light, base: withLight ? 55 : 0, coneMat, pos: V(x, 0, z) });
}
lamp(5.6, 5, true); lamp(-5.6, -6, true); lamp(5.6, -16, true); lamp(-5.6, -27, true); lamp(5.6, -33, true);

// trees, cars, mailboxes -------------------------------------------------
function tree(x, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
  box(0.45, 2.2, 0.45, '#4a3424', 0, 1.1, 0, g);
  const greens = ['#24502f', '#2c5e35', '#1f4628'];
  rbox(2.6, 1.6, 2.6, 0.3, greens[0], 0, 2.6, 0, g); rbox(2.0, 1.3, 2.0, 0.3, greens[1], 0.1, 3.7, 0.1, g); rbox(1.2, 0.9, 1.2, 0.25, greens[2], 0, 4.5, 0, g);
}
[[-7.6, 6], [7.6, 2], [-8, -7.5], [8, -11], [-8, -19.5], [8, -22.5], [-8.4, -31], [8.4, -36.5], [-20, -8], [18, -14], [-16, -36], [17, -42], [-6, -44], [6.5, -47]].forEach(([x, z], i) => tree(x, z, 0.85 + (i % 3) * 0.12));
function car(x, z, color, rot = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g);
  rbox(1.9, 0.75, 4.2, 0.18, mat(color, { r: .35, m: .3 }), 0, 0.72, 0, g);
  rbox(1.7, 0.65, 2.2, 0.16, mat(color, { r: .35, m: .3 }), 0, 1.38, -0.2, g);
  box(1.72, 0.48, 2.0, mat('#0d1226', { r: .1, m: .6 }), 0, 1.4, -0.2, g, false);
  for (const sx of [-1, 1]) for (const sz of [-1.35, 1.35]) { const w = cyl(0.38, 0.38, 0.3, '#111', sx * 0.92, 0.38, sz, g, 14); w.rotation.z = Math.PI / 2; }
  box(0.4, 0.14, 0.05, mat('#000', { e: new THREE.Color(1.4, 1.2, .9), ei: 1 }), -0.6, 0.85, 2.11, g, false);
  box(0.4, 0.14, 0.05, mat('#000', { e: new THREE.Color(1.4, 1.2, .9), ei: 1 }), 0.6, 0.85, 2.11, g, false);
  return g;
}
const CARS = [car(3.0, -9, '#b5372f'), car(-3.0, -21, '#2f6fb5', Math.PI), car(3.0, -24.5, '#e0b13a')];

// ---------------------------------------------------------------- houses
const windowMats = []; // lit windows that flicker on huss
function roofGeo(W, D, Hh) {
  const s = new THREE.Shape(); s.moveTo(-D / 2, 0); s.lineTo(D / 2, 0); s.lineTo(0, Hh); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: W, bevelEnabled: false }); g.translate(0, 0, -W / 2); g.rotateY(Math.PI / 2); return g;
}
function house(o) {
  const { x, z, side, w = 6.5, d = 7, h = 4.4, wall, roof, trim = '#efe6d8' } = o;
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2; scene.add(g); g.updateMatrixWorld(true);
  const fz = d / 2; // front face z (local)
  const win = o.win; // {cx, cy, w, h}
  const wm = mat(wall, { r: .85 });
  // body behind the room
  box(w, h, d - 2.3, wm, 0, h / 2, -1.15, g);
  // side walls of the front room
  box(0.25, h, 2.3, wm, -w / 2 + 0.125, h / 2, fz - 1.15, g); box(0.25, h, 2.3, wm, w / 2 - 0.125, h / 2, fz - 1.15, g);
  box(w, 0.25, 2.3, wm, 0, h - 0.125, fz - 1.15, g);
  // facade around window opening
  const t = 0.25, wl = win.cx - win.w / 2, wr = win.cx + win.w / 2, wb = win.cy - win.h / 2, wt = win.cy + win.h / 2;
  box(wl + w / 2, h, t, wm, (-w / 2 + wl) / 2, h / 2, fz, g);
  box(w / 2 - wr, h, t, wm, (wr + w / 2) / 2, h / 2, fz, g);
  box(win.w, wb, t, wm, win.cx, wb / 2, fz, g);
  box(win.w, h - wt, t, wm, win.cx, (wt + h) / 2, fz, g);
  // frame + sill
  const tm = mat(trim);
  box(win.w + 0.3, 0.14, 0.4, tm, win.cx, wb - 0.02, fz + 0.1, g); box(win.w + 0.3, 0.14, 0.32, tm, win.cx, wt + 0.05, fz + 0.06, g);
  box(0.14, win.h, 0.32, tm, wl - 0.05, win.cy, fz + 0.06, g); box(0.14, win.h, 0.32, tm, wr + 0.05, win.cy, fz + 0.06, g);
  // interior room (inside faces), warm
  const roomMat = new THREE.MeshStandardMaterial({ color: o.room || '#e9b97a', roughness: .9, side: THREE.BackSide, emissive: new THREE.Color(o.room || '#e9b97a'), emissiveIntensity: 0.18 });
  const room = new THREE.Mesh(boxGeo, roomMat); room.scale.set(w - 0.5, h - 0.3, 2.1); room.position.set(0, (h - 0.3) / 2 + 0.02, fz - 1.18); room.receiveShadow = true; g.add(room);
  windowMats.push({ pos: g.getWorldPosition(V(0, 0, 0)),  m: roomMat, base: 0.18 });
  const il = new THREE.PointLight(0xffc27a, 5, 6, 1.4); il.position.set(win.cx, h - 0.8, fz - 1.0); g.add(il);
  windowMats.push({ pos: g.getWorldPosition(V(0, 0, 0)),  light: il, base: 5 });
  // door
  if (o.door !== false) {
    const dx = o.doorX ?? (win.cx > 0 ? -w / 2 + 1.3 : w / 2 - 1.3);
    box(1.15, 2.2, 0.12, o.doorColor || '#5a3a2a', dx, 1.1, fz + 0.12, g);
    box(0.1, 0.1, 0.1, '#d8b24a', dx + 0.4, 1.1, fz + 0.22, g);
    box(1.6, 0.18, 0.9, tm, dx, 0.09, fz + 0.45, g);
  }
  // upper floor lit windows
  for (const uw of (o.upper || [])) {
    const em = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: new THREE.Color(uw.c || '#ffcf87'), emissiveIntensity: 1.6 });
    box(uw.w || 1.1, uw.h || 1.0, 0.05, em, uw.x, uw.y, fz + 0.14, g, false);
    box((uw.w || 1.1) + 0.2, 0.12, 0.25, tm, uw.x, uw.y - (uw.h || 1) / 2 - 0.04, fz + 0.12, g);
    box(0.08, uw.h || 1, 0.08, tm, uw.x, uw.y, fz + 0.17, g, false);
    windowMats.push({ pos: g.getWorldPosition(V(0, 0, 0)),  m: em, base: 1.6 });
  }
  // roof
  const rh = o.roofH ?? 2.1;
  const r = new THREE.Mesh(roofGeo(w + 0.7, d + 0.7, rh), mat(roof, { r: .8 })); r.position.y = h; r.castShadow = true; r.receiveShadow = true; g.add(r);
  if (o.chimney) box(0.7, 1.6, 0.7, '#7b4b3a', w / 4, h + 1.4, -d / 6, g);
  // a point in world space for anchoring characters inside (room centre, behind window)
  g.updateMatrixWorld(true);
  const roomPoint = (lx = win.cx, lz = fz - 0.9) => g.localToWorld(V(lx, 0, lz));
  return { g, fz, roomPoint, local: (lx, ly, lz) => g.localToWorld(V(lx, ly, lz)) };
}
const HZ = { bakery: -1, mayor: -5, grandma: -13, l3: -25, r2: -17, r3: -28 };
const bakery = house({ x: -10.5, z: HZ.bakery, side: -1, w: 7, wall: '#d98a6c', roof: '#5b2e2a', room: '#f3c98b', win: { cx: 0.6, cy: 1.95, w: 3.4, h: 1.9 }, doorX: -2.5, doorColor: '#7a2f2a', upper: [{ x: -1.5, y: 3.6, w: 1, h: .7 }, { x: 1.6, y: 3.6, w: 1, h: .7 }], roofH: 1.6, h: 4.4 });
const mayorH = house({ x: 10.5, z: HZ.mayor, side: 1, w: 7, h: 6.6, wall: '#e6dcc4', roof: '#2e3d5c', room: '#f6d29a', win: { cx: 1.6, cy: 1.8, w: 2.2, h: 1.6 }, doorX: -1.8, doorColor: '#26324f', upper: [{ x: -2.2, y: 4.8, w: 1.1, h: 1.3 }, { x: 2.3, y: 4.8, w: 1.1, h: 1.3 }], chimney: true });
const grandmaH = house({ x: -10.5, z: HZ.grandma, side: -1, w: 6.5, h: 4.0, wall: '#9cc3b1', roof: '#7b3b4f', room: '#f0c08c', win: { cx: 1.4, cy: 1.9, w: 1.8, h: 1.5 }, doorX: -1.4, doorColor: '#f2efe6', roofH: 2.3 });
const houseL3 = house({ x: -10.5, z: HZ.l3, side: -1, w: 6.5, wall: '#c9b3df', roof: '#3d3354', room: '#f6cf94', win: { cx: 0.8, cy: 2.0, w: 2.0, h: 1.6 } });
const houseR2 = house({ x: 10.5, z: HZ.r2, side: 1, w: 6.5, wall: '#e8c46a', roof: '#5c3a22', room: '#ffd7a0', win: { cx: -0.6, cy: 2.0, w: 2.2, h: 1.6 }, doorX: 2.0, upper: [] });
const houseR3 = house({ x: 10.5, z: HZ.r3, side: 1, w: 6.5, wall: '#8fb0d8', roof: '#2b2f45', room: '#f3c58e', win: { cx: 0.8, cy: 2.0, w: 2.0, h: 1.6 } });

// bakery extras: awning, sign, counter, bread
{
  const g = bakery.g, fz = bakery.fz;
  const aw = new THREE.Mesh(boxGeo, mat('#ffffff', { map: stripeTex('#f4efe6', '#c8324a', 8, true) })); aw.scale.set(4.2, 0.08, 1.3);
  aw.position.set(0.6, 3.15, fz + 0.62); aw.rotation.x = 0.32; aw.castShadow = true; g.add(aw);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.75), new THREE.MeshStandardMaterial({ map: signTex('BAKERY', '#3a1f1a', '#ffe2b0', 'Lucky', 512, 128, '#ffae5a'), emissive: 0xffffff, emissiveMap: signTex('BAKERY', '#3a1f1a', '#ffe2b0', 'Lucky', 512, 128, '#ffae5a'), emissiveIntensity: 0.55 }));
  sign.position.set(0.6, 3.75, fz + 0.14); g.add(sign);
  box(3.6, 1.0, 0.7, '#8a5a3c', 0.6, 0.5 + 0.55, fz - 0.55, g);
  box(3.7, 0.08, 0.8, '#d9c3a0', 0.6, 1.6, fz - 0.55, g);
  for (let i = 0; i < 4; i++) rbox(0.5, 0.24, 0.28, 0.1, '#c88a3e', -0.6 + i * 0.75, 1.76, fz - 0.4 + (i % 2) * 0.1, g);
}
// mayor balcony + sign
const mayorBalcony = (() => {
  const g = mayorH.g, fz = mayorH.fz;
  box(3.4, 0.2, 1.4, '#d8d0bc', -2.2 + 2.2, 3.55, fz + 0.7, g);
  for (let i = 0; i <= 8; i++) box(0.07, 0.9, 0.07, '#f4f0e6', -1.5 + i * 0.4 + 0.0, 4.1, fz + 1.35, g);
  box(3.4, 0.1, 0.12, '#f4f0e6', 0, 4.55, fz + 1.35, g);
  const doorM = new THREE.MeshStandardMaterial({ color: 0, emissive: new THREE.Color('#ffd08a'), emissiveIntensity: 1.4 });
  box(1.1, 1.9, 0.05, doorM, 0, 4.6, fz + 0.14, g, false); windowMats.push({ pos: g.getWorldPosition(V(0, 0, 0)),  m: doorM, base: 0.45 });
  
  return mayorH.local(0, 3.65, fz + 0.75);
})();
// grandma porch
const grandmaPorch = (() => {
  const g = grandmaH.g, fz = grandmaH.fz;
  box(5.6, 0.25, 2.2, '#a17a55', 0, 0.12, fz + 1.1, g);
  for (const px of [-2.6, 2.6]) box(0.18, 2.7, 0.18, '#f2efe6', px, 1.45, fz + 2.05, g);
  box(5.8, 0.15, 2.4, '#7b3b4f', 0, 2.85, fz + 1.1, g);
  const bulb = new THREE.MeshStandardMaterial({ color: 0, emissive: new THREE.Color(1.4, 1.0, .55), emissiveIntensity: 2.5 });
  box(0.22, 0.22, 0.22, bulb, 0.2, 2.62, fz + 0.5, g, false);
  const l = new THREE.PointLight(0xffb870, 16, 7, 1.4); l.position.set(0.4, 2.45, fz + 0.9); g.add(l); windowMats.push({ pos: g.getWorldPosition(V(0, 0, 0)),  light: l, base: 16 });
  // table + three mugs
  box(0.7, 0.08, 0.7, '#6b4a33', 1.45, 0.85, fz + 1.2, g); box(0.1, 0.6, 0.1, '#6b4a33', 1.45, 0.55, fz + 1.2, g);
  ['#e9e4da', '#c8324a', '#3f7fbf'].forEach((c, i) => { cyl(0.1, 0.1, 0.22, c, 1.3 + (i % 2) * 0.28, 1.0, fz + 1.05 + i * 0.16, g, 12); });
  // rocking chair
  const chair = new THREE.Group(); chair.position.copy(V(-0.2, 0.25, fz + 1.25)); g.add(chair);
  box(0.9, 0.1, 0.8, '#7a5236', 0, 0.55, 0, chair); box(0.9, 1.0, 0.1, '#7a5236', 0, 1.05, -0.38, chair);
  for (const sx of [-0.42, 0.42]) { box(0.06, 0.55, 0.06, '#7a5236', sx, 0.27, 0.3, chair); box(0.06, 0.55, 0.06, '#7a5236', sx, 0.27, -0.3, chair); box(0.08, 0.06, 1.1, '#5a3a24', sx, 0.0, 0, chair); }
  return { chair, seat: grandmaH.local(-0.2, 0.25 + 0.6, fz + 1.25) };
})();

// clock tower -------------------------------------------------------------
const clock = (() => {
  const g = new THREE.Group(); g.position.set(-15, 0, -19.5); scene.add(g);
  box(4, 15, 4, '#8d6b55', 0, 7.5, 0, g); box(4.6, 0.5, 4.6, '#6d5140', 0, 15, 0, g);
  const r = new THREE.Mesh(new THREE.ConeGeometry(3.4, 4, 4), mat('#3b2c48')); r.rotation.y = Math.PI / 4; r.position.y = 17.2; r.castShadow = true; g.add(r);
  const faceT = canvasTex(256, 256, (c) => {
    c.fillStyle = '#f6efd8'; c.beginPath(); c.arc(128, 128, 124, 0, 7); c.fill(); c.lineWidth = 10; c.strokeStyle = '#2a2230'; c.stroke();
    c.fillStyle = '#2a2230'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; c.save(); c.translate(128 + Math.sin(a) * 100, 128 - Math.cos(a) * 100); c.rotate(a); c.fillRect(-4, -12, 8, 24); c.restore(); }
  });
  const fm = new THREE.MeshStandardMaterial({ map: faceT, emissive: 0xffffff, emissiveMap: faceT, emissiveIntensity: 0.9 });
  const face = new THREE.Mesh(new THREE.CircleGeometry(1.55, 40), fm); face.position.set(2.03, 12.2, 0); face.rotation.y = Math.PI / 2; g.add(face);
  const hands = new THREE.Group(); hands.position.set(2.08, 12.2, 0); hands.rotation.y = Math.PI / 2; g.add(hands);
  const mk = (len, wid) => { const p = new THREE.Group(); const m = new THREE.Mesh(boxGeo, mat('#1b1620')); m.scale.set(wid, len, 0.04); m.position.y = len / 2 - 0.1; p.add(m); hands.add(p); return p; };
  const hour = mk(0.85, 0.14), minute = mk(1.25, 0.09);
  return { hour, minute, facePos: g.localToWorld(V(2.03, 12.2, 0)) };
})();

// ---------------------------------------------------------------- garage
const garage = (() => {
  const g = new THREE.Group(); g.position.set(0, 0, -41); scene.add(g);
  const W2 = 9, D = 10, Hh = 4.8, fz = 5; // front at local z=+5 -> world -36
  const wallM = mat('#5d6b7d', { r: .9 }), inM = mat('#1b1f2e', { r: .95, side: THREE.DoubleSide });
  box(W2, Hh, 0.3, wallM, 0, Hh / 2, -D / 2, g); box(0.3, Hh, D, wallM, -W2 / 2, Hh / 2, 0, g); box(0.3, Hh, D, wallM, W2 / 2, Hh / 2, 0, g);
  // interior liners (dark)
  box(W2 - 0.62, Hh - 0.05, 0.05, inM, 0, Hh / 2, -D / 2 + 0.18, g, false);
  box(0.05, Hh - 0.05, D - 0.4, inM, -W2 / 2 + 0.18, Hh / 2, 0, g, false); box(0.05, Hh - 0.05, D - 0.4, inM, W2 / 2 - 0.18, Hh / 2, 0, g, false);
  box(W2, 0.3, D, mat('#3d4250'), 0, Hh + 0.15, 0, g); // roof slab
  box(W2 - 0.6, 0.05, D - 0.4, mat('#14161f', { side: THREE.DoubleSide }), 0, Hh - 0.05, 0, g, false);
  const roofT = new THREE.Mesh(roofGeo(W2 + 0.6, D + 0.6, 1.4), mat('#2b2f3d')); roofT.position.set(0, Hh + 0.3, 0); roofT.castShadow = true; g.add(roofT);
  box(W2 - 0.6, 0.04, D - 0.4, mat('#202330', { r: .95 }), 0, 0.03, 0, g, false); // rubber floor
  // front wall with door opening 5.6 x 3.6
  const DW = 5.6, DH = 3.6;
  box((W2 - DW) / 2, Hh, 0.3, wallM, -(DW / 2 + (W2 - DW) / 4), Hh / 2, fz, g); box((W2 - DW) / 2, Hh, 0.3, wallM, DW / 2 + (W2 - DW) / 4, Hh / 2, fz, g);
  box(DW, Hh - DH, 0.3, wallM, 0, DH + (Hh - DH) / 2, fz, g);
  // neon "OPEN 3AM" sign on header
  const st = signTex('OPEN 3AM', '#06060c', '#ff3d8b', 'Lucky', 512, 128, '#ff3d8b');
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.62), new THREE.MeshStandardMaterial({ map: st, emissive: 0xffffff, emissiveMap: st, emissiveIntensity: 2.2 }));
  sign.position.set(0, DH + 0.6, fz + 0.17); g.add(sign); const openSignM = sign.material;
  // roll-up door: 6 slats
  const slats = [], slatH = DH / 6;
  const doorM = mat('#c9ced8', { r: .5, m: .3 });
  const leakM = new THREE.MeshStandardMaterial({ color: 0, emissive: new THREE.Color('#ff4fa3'), emissiveIntensity: 2 });
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Group(); g.add(s);
    box(DW - 0.1, slatH - 0.05, 0.12, doorM, 0, 0, 0, s);
    if (i === 4) for (let k = 0; k < 4; k++) box(0.9, 0.3, 0.05, leakM, -1.95 + k * 1.3, 0, 0.05, s, false);
    slats.push({ s, y0: slatH / 2 + i * slatH });
  }
  const under = box(DW - 0.2, 0.05, 0.05, leakM, 0, 0.03, fz + 0.12, g, false);
  // interior: neon tubes, rack, mirror, sign
  const neonP = new THREE.MeshStandardMaterial({ color: 0, emissive: new THREE.Color('#ff2f8e'), emissiveIntensity: 3 });
  const neonC = new THREE.MeshStandardMaterial({ color: 0, emissive: new THREE.Color('#29e1ff'), emissiveIntensity: 3 });
  box(0.08, 0.08, D - 1.2, neonP, -W2 / 2 + 0.3, Hh - 0.4, 0, g, false); box(0.08, 0.08, D - 1.2, neonC, W2 / 2 - 0.3, Hh - 0.4, 0, g, false);
  box(W2 - 1.2, 0.08, 0.08, neonP, 0, Hh - 0.4, -D / 2 + 0.3, g, false);
  const ns = signTex('NO SLEEP', '#05050a', '#29e1ff', 'Lucky', 512, 128, '#29e1ff');
  const nsm = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), new THREE.MeshStandardMaterial({ map: ns, emissive: 0xffffff, emissiveMap: ns, emissiveIntensity: 2.4 }));
  nsm.position.set(0, 3.2, -D / 2 + 0.22); g.add(nsm); const noSleepM = nsm.material;
  // weight rack (left) + dumbbells
  const rk = new THREE.Group(); rk.position.set(-3.3, 0, -2.5); g.add(rk);
  for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) box(0.12, 3, 0.12, '#30333d', x, 1.5, z, rk);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) { const p = cyl(0.32 - i * 0.05, 0.32 - i * 0.05, 0.1, '#16171c', 0, 0.8 + i * 0.7, -0.3 + k * 0.6, rk, 18); p.rotation.x = Math.PI / 2; }
  // bench (right)
  const bn = new THREE.Group(); bn.position.set(3.0, 0, -1.8); bn.rotation.y = 0.3; g.add(bn);
  rbox(0.6, 0.18, 1.8, 0.06, '#8a1428', 0, 0.62, 0, bn); box(0.1, 0.55, 0.1, '#30333d', 0, 0.28, 0.7, bn); box(0.1, 0.55, 0.1, '#30333d', 0, 0.28, -0.7, bn);
  // poster, mirror
  box(1.6, 2.2, 0.05, mat('#0f1018', { r: .05, m: .9 }), 3.2, 1.9, -D / 2 + 0.24, g, false);
  // lights
  const lp = new THREE.PointLight(0xff2f8e, 14, 12, 1.4); lp.position.set(-3, 3.6, -1); g.add(lp);
  const lc = new THREE.PointLight(0x29e1ff, 14, 12, 1.4); lc.position.set(3, 3.6, -1); g.add(lc);
  const lw = new THREE.PointLight(0xfff1e0, 7, 10, 1.3); lw.position.set(0, 4.2, 1.0); g.add(lw);
  const spill = new THREE.PointLight(0xff7ab8, 0, 14, 1.3); spill.position.set(0, 3, fz + 2.5); g.add(spill);
  // light shaft pouring out of the open door
  const shaftMat = new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color(1.0, .45, .75) }, uAmt: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 lp; void main(){ lp = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 uCol; uniform float uAmt; varying vec3 lp; void main(){ float a = smoothstep(4.,-4.,lp.y) * .13 * uAmt; gl_FragColor = vec4(uCol * a, a); }',
  });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 6.5, 8, 4, 1, true), shaftMat);
  shaft.rotation.set(Math.PI / 2, Math.PI / 4, 0); shaft.position.set(0, 1.8, fz + 4.0); shaft.scale.set(1, 1, 0.55); g.add(shaft);
  return { g, slats, slatH, DH, fz, leakM, neonP, neonC, lp, lc, lw, spill, under, openSignM, noSleepM, shaftMat, world: (x, y, z) => g.localToWorld(V(x, y, z)) };
})();

// ---------------------------------------------------------------- characters
const headGeo = new RoundedBoxGeometry(0.66, 0.66, 0.66, 4, 0.12);
const faceGeo = new THREE.PlaneGeometry(0.62, 0.62);
const chars = [];
function character(o) {
  const root = new THREE.Group(); scene.add(root);
  const skin = mat(o.skin || '#f2c39a', { r: .6 });
  const shirtM = o.shirtTex ? mat('#ffffff', { map: o.shirtTex, r: .8 }) : mat(o.shirt || '#4a7fd0', { r: .8 });
  const pantsM = o.pantsTex ? mat('#ffffff', { map: o.pantsTex, r: .8 }) : mat(o.pants || '#2c3550', { r: .8 });
  const legs = [], arms = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * 0.24, 0.92, 0); root.add(hip);
    cbox(0.46, 0.92, 0.48, pantsM, 0, -0.46, 0, hip);
    cbox(0.48, 0.16, 0.56, o.shoes || '#e9e9ef', 0, -0.86, 0.04, hip);
    legs.push(hip);
  }
  const torso = new THREE.Group(); torso.position.set(0, 0.92, 0); root.add(torso);
  cbox(0.96, 0.92, 0.5, shirtM, 0, 0.46, 0, torso);
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.71, 0.82, 0); torso.add(sh);
    const sleeve = o.sleeveless ? skin : shirtM;
    cbox(0.44, 0.92, 0.46, sleeve, 0, -0.42, 0, sh);
    if (o.sleeveless) cbox(0.46, 0.2, 0.48, skin, 0, -0.8, 0, sh); else cbox(0.45, 0.18, 0.47, skin, 0, -0.8, 0, sh);
    const hand = new THREE.Object3D(); hand.position.set(0, -0.88, 0); sh.add(hand);
    arms.push({ sh, hand });
  }
  const neck = new THREE.Group(); neck.position.set(0, 0.94, 0); torso.add(neck);
  const head = new THREE.Mesh(headGeo, skin); head.position.y = 0.34; head.castShadow = true; neck.add(head);
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex(o.face || 'neutral', o.faceOpts), transparent: true, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 });
  const face = new THREE.Mesh(faceGeo, faceMat); face.position.set(0, 0.34, 0.333); neck.add(face);
  // hair / hats
  const hairM = mat(o.hair || '#3b2a1e', { r: .9 });
  if (o.hairStyle !== 'none' && o.hairStyle !== 'bald') {
    cbox(0.72, 0.2, 0.72, hairM, 0, 0.72, -0.01, neck); cbox(0.72, 0.5, 0.16, hairM, 0, 0.5, -0.29, neck);
    if (o.hairStyle === 'messy') for (let i = 0; i < 5; i++) cbox(0.18, 0.16, 0.18, hairM, -0.24 + i * 0.12, 0.84 + (i % 2) * 0.05, -0.05 + (i % 3) * 0.12, neck).rotation.z = (i - 2) * 0.3;
    if (o.hairStyle === 'bun') { cbox(0.74, 0.22, 0.74, hairM, 0, 0.7, 0, neck); rbox(0.36, 0.32, 0.36, 0.12, hairM, 0, 0.92, -0.18, neck); }
  }
  if (o.hat === 'chef') { cyl(0.34, 0.34, 0.36, '#f7f7fb', 0, 0.86, 0, neck); rbox(0.86, 0.36, 0.86, 0.17, '#ffffff', 0, 1.12, 0, neck); }
  if (o.hat === 'top') { cyl(0.52, 0.52, 0.05, '#15151d', 0, 0.72, 0, neck); cyl(0.33, 0.33, 0.62, '#15151d', 0, 1.04, 0, neck); cyl(0.335, 0.335, 0.1, '#b0202f', 0, 0.8, 0, neck); }
  if (o.hat === 'nightcap') { const c = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.8, 4), mat('#ffffff', { map: stripeTex('#5a7fd8', '#f2f2f8', 6) })); c.rotation.set(0, Math.PI / 4, -0.5); c.position.set(-0.1, 0.98, 0); neck.add(c); rbox(0.16, 0.16, 0.16, 0.07, '#ffffff', -0.48, 1.17, 0, neck); }
  if (o.headband) { cbox(0.7, 0.1, 0.7, '#e0102a', 0, 0.6, 0, neck); cbox(0.12, 0.3, 0.05, '#e0102a', 0.1, 0.5, -0.36, neck).rotation.z = 0.4; }
  if (o.sash) { const s = cbox(0.16, 1.3, 0.54, '#c8a33a', 0, 0.48, 0.02, torso); s.rotation.z = 0.68; }
  if (o.apron) cbox(0.8, 0.85, 0.05, '#f5f2ea', 0, 0.33, 0.27, torso);
  const ch = { root, legs, arms, torso, neck, head, face, faceMat, o, faceKind: o.face || 'neutral', i: chars.length };
  ch.setFace = (k) => { if (ch.faceKind !== k) { ch.faceKind = k; faceMat.map = faceTex(k, o.faceOpts); faceMat.needsUpdate = true; } };
  chars.push(ch);
  return ch;
}
function pillow(parent, x = 0, y = 0.5, z = 0.5) {
  const p = rbox(0.95, 0.6, 0.32, 0.14, mat('#f3f1ff', { r: .95 }), x, y, z, parent); return p;
}
const PJ = [['#7aa7e8', '#d9e6ff'], ['#e88aa7', '#ffe0ea'], ['#8fd19e', '#e6ffe9'], ['#f0c05a', '#fff2cc'], ['#a78ae8', '#ece3ff'], ['#e87d5a', '#ffe1d6'], ['#5ac8c8', '#dcffff'], ['#9aa0b5', '#eef0f6']];
const pjTex = PJ.map(([a, b]) => stripeTex(a, b, 6, true));
const SK = ['#f2c39a', '#d9a27a', '#a8754f', '#7a4e31', '#f7d4b4', '#c68b5e'];
const HR = ['#3b2a1e', '#16120f', '#7a4a22', '#d6b25a', '#5a5a5a', '#9a3b1f'];

const pillowGuy = character({ face: 'awake', shirtTex: pjTex[0], pantsTex: pjTex[0], skin: SK[0], hair: '#6b4426', hairStyle: 'messy', shoes: '#5a7fd8' });
const pillowGuyPillow = pillow(pillowGuy.torso, 0, 0.42, 0.5);
const baker = character({ face: 'awake', shirt: '#f5f2ea', pants: '#3a3a44', skin: SK[2], hat: 'chef', apron: true, hairStyle: 'none' });
const mayor = character({ face: 'awake', shirtTex: pjTex[4], pantsTex: pjTex[4], skin: SK[4], hat: 'top', sash: true, hairStyle: 'bald' });
const grandma = character({ face: 'awake', faceOpts: { glasses: true }, shirt: '#b54a6a', pants: '#6b4a7a', skin: SK[0], hair: '#d9d9e3', hairStyle: 'bun', shoes: '#4a3a5a' });
const hero = character({ face: 'smug', shirt: '#1d1f27', sleeveless: true, pants: '#2457c8', skin: SK[1], hair: '#16120f', hairStyle: 'short', headband: true, shoes: '#f4f4f8' });
// grandma mug in hand
const gMug = cyl(0.09, 0.09, 0.2, '#c8324a', 0, 0, 0.12, grandma.arms[1].hand, 12);
const mayorMug = cyl(0.09, 0.09, 0.2, '#f2f2f8', 0, 0, 0.12, mayor.arms[1].hand, 12);
// extras
const extras = [];
for (let i = 0; i < 12; i++) {
  const c = character({ face: 'awake', shirtTex: pjTex[(i + 1) % PJ.length], pantsTex: pjTex[(i + 3) % PJ.length], skin: SK[i % SK.length], hair: HR[(i * 5) % HR.length], hairStyle: i % 4 === 0 ? 'messy' : i % 5 === 2 ? 'bun' : 'short', hat: i % 6 === 3 ? 'nightcap' : undefined, shoes: '#2a2d3a' });
  c.pillow = pillow(c.torso, 0, 0.42, 0.5); extras.push(c);
}
// barbell
const barbell = (() => {
  const g = new THREE.Group(); scene.add(g);
  const bar = cyl(0.045, 0.045, 3.1, mat('#9aa0ab', { r: .5, m: .5 }), 0, 0, 0, g, 12); bar.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) {
    [[0.62, '#d01c34'], [0.56, '#1d4fd8'], [0.46, '#e8b21a']].forEach(([r, c], k) => { const p = cyl(r, r, 0.13, mat(c, { r: .45 }), s * (1.05 + k * 0.15), 0, 0, g, 28); p.rotation.z = Math.PI / 2; });
    const cap = cyl(0.08, 0.08, 0.12, '#cfd3db', s * 1.5, 0, 0, g, 12); cap.rotation.z = Math.PI / 2;
  }
  return g;
})();
// sweat drops
const sweat = [];
for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshStandardMaterial({ color: 0x9fdcff, emissive: 0x5ab8ff, emissiveIntensity: 0.8, roughness: .1 })); m.visible = false; scene.add(m); sweat.push({ m, a: rnd() * Math.PI * 2, v: 1.2 + rnd() * 1.4, u: 1.5 + rnd() * 1.5 }); }
// thrown pillow
const thrown = pillow(scene, 0, -50, 0); thrown.scale.setScalar(1.0);

// grandma's candle (knock scene)
const candle = new THREE.Group(); grandma.arms[1].hand.add(candle); candle.position.set(0, -0.05, 0.2);
cyl(0.07, 0.08, 0.28, '#f4ecd8', 0, 0.12, 0, candle, 12); cyl(0.17, 0.17, 0.03, '#c9a13b', 0, -0.02, 0, candle, 16);
const flame = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.9, .7) })); flame.scale.set(1, 1.8, 1); flame.position.y = 0.34; candle.add(flame);
const candleLight = new THREE.PointLight(0xffa04a, 0, 6, 1.6); candleLight.position.y = 0.45; candle.add(candleLight);

// town-hall podium + the law board (morning)
const podium = (() => {
  const g = new THREE.Group(); g.position.set(0, 0, -25.5); scene.add(g);
  rbox(1.5, 1.25, 0.8, 0.08, '#6b3f26', 0, 0.62, 0, g); box(1.2, 0.5, 0.05, '#c9a13b', 0, 0.75, 0.41, g, false);
  cyl(0.02, 0.02, 0.5, '#222', 0.2, 1.45, 0.2, g, 6); rbox(0.1, 0.16, 0.1, 0.04, '#333', 0.2, 1.72, 0.24, g);
  for (const x of [-4.2, 4.2]) { box(0.12, 4.2, 0.12, '#5a3a24', x, 2.1, -0.6, g); }
  const bunt = new THREE.Mesh(boxGeo, mat('#ffffff', { map: stripeTex('#c8324a', '#f4efe6', 10, true) })); bunt.scale.set(8.4, 0.5, 0.05); bunt.position.set(0, 3.9, -0.6); g.add(bunt);
  const boardT = canvasTex(512, 384, (c) => {
    c.fillStyle = '#f7f1e3'; c.fillRect(0, 0, 512, 384); c.strokeStyle = '#8a1428'; c.lineWidth = 18; c.strokeRect(9, 9, 494, 366);
    c.fillStyle = '#8a1428'; c.font = '34px Mont'; c.textAlign = 'center'; c.fillText('TOWN LAW #1', 256, 70);
    c.font = '118px Lucky'; c.fillStyle = '#e0102a'; c.fillText('NO HUSS.', 256, 205); c.fillStyle = '#15151d'; c.fillText('EVER.', 256, 322);
  });
  const board = new THREE.Group(); g.add(board); board.position.set(2.9, 0, 0.1);
  const panel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.95, 0.08), [mat('#5a3a24'), mat('#5a3a24'), mat('#5a3a24'), mat('#5a3a24'), new THREE.MeshStandardMaterial({ map: boardT, roughness: .8 }), mat('#5a3a24')]);
  panel.position.y = 2.25; panel.castShadow = true; board.add(panel);
  for (const x of [-0.9, 0.9]) { const leg = box(0.1, 2.4, 0.1, '#5a3a24', x, 1.2, -0.05, board); leg.rotation.x = 0.06; }
  return { g, board };
})();

// bedroom set (far away from the town; reused for every sleeper)
const BED = V(70, 0, 0);
const bedroom = (() => {
  const g = new THREE.Group(); g.position.copy(BED); scene.add(g);
  const wall = canvasTex(256, 256, (c) => { c.fillStyle = '#3a4570'; c.fillRect(0, 0, 256, 256); c.fillStyle = 'rgba(255,255,255,.06)'; for (let x = 0; x < 256; x += 32) c.fillRect(x, 0, 12, 256); }, [3, 2]);
  const room = new THREE.Mesh(new THREE.BoxGeometry(5.5, 3.2, 5.5), new THREE.MeshStandardMaterial({ map: wall, side: THREE.BackSide, roughness: .9 })); room.position.y = 1.6; room.receiveShadow = true; g.add(room);
  box(5.4, 0.04, 5.4, '#6b4a33', 0, 0.02, 0, g, false);
  // bed (head at -z)
  box(1.7, 0.42, 2.7, '#5a3a24', 0, 0.21, 0, g); box(1.7, 1.1, 0.12, '#5a3a24', 0, 0.55, -1.38, g);
  rbox(1.56, 0.26, 2.5, 0.08, '#eef0f6', 0, 0.55, 0, g);
  rbox(1.0, 0.22, 0.55, 0.1, '#ffffff', 0, 0.78, -0.95, g);
  const quilt = canvasTex(128, 128, (c) => { const cols = ['#c8324a', '#f0c05a', '#3f7fbf', '#e9e4da']; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = cols[(i + j) % 4]; c.fillRect(i * 32, j * 32, 32, 32); } });
  const blanket = rbox(1.62, 0.5, 1.75, 0.12, mat('#ffffff', { map: quilt, r: .95 }), 0, 0.93, 0.47, g);
  // nightstand + clock
  box(0.6, 0.6, 0.55, '#5a3a24', 1.25, 0.3, -1.0, g);
  const clockT = canvasTex(256, 96, (c) => { c.fillStyle = '#080808'; c.fillRect(0, 0, 256, 96); c.font = '72px Mont'; c.fillStyle = '#ff2b3a'; c.textAlign = 'center'; c.shadowColor = '#ff2b3a'; c.shadowBlur = 14; c.fillText('3:00', 128, 76); });
  box(0.5, 0.22, 0.22, '#151515', 1.25, 0.72, -1.0, g);
  const cf = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.17), new THREE.MeshBasicMaterial({ map: clockT })); cf.position.set(1.25, 0.72, -0.885); cf.rotation.y = -0.6; g.add(cf);
  // moonlit window + picture frame
  const winM = new THREE.MeshBasicMaterial({ color: new THREE.Color(.55, .65, 1.3) }); const win = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.1), winM); win.position.set(-2.73, 1.9, 0.2); win.rotation.y = Math.PI / 2; g.add(win);
  box(0.06, 1.25, 0.08, '#e9e4da', -2.7, 1.9, 0.2, g, false); box(0.06, 0.08, 1.4, '#e9e4da', -2.7, 1.9, 0.2, g, false);
  const frame = new THREE.Group(); frame.position.set(0, 2.15, -2.7); g.add(frame);
  box(0.9, 0.65, 0.05, '#c9a13b', 0, 0, 0, frame, false); box(0.78, 0.53, 0.06, '#7aa7e8', 0, 0, 0.01, frame, false);
  const moonL = new THREE.PointLight(0x8aa0ff, 10, 7, 1.3); moonL.position.set(-1.8, 2.2, 0.3); g.add(moonL);
  const warm = new THREE.PointLight(0xffb070, 3, 5, 1.5); warm.position.set(1.2, 1.3, -0.8); g.add(warm);
  return { g, blanket, frame, top: g.localToWorld(V(0, 0.68, 0)) };
})();

// shockwave (the one giant huss)
const shock = (() => {
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 128), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.2, 2.0), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; scene.add(ring);
  const wallMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, .55, 1.1), alphaMap: coneAlpha, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 5, 96, 1, true), wallMat); scene.add(shell);
  shell.rotation.x = Math.PI; // bright edge at the ground
  return { ring, shell, c: V(0, 0.08, -35.5) };
})();

// fireflies + floating dust (night)
const FLY_N = 140;
const flyPos = new Float32Array(FLY_N * 3), flySeed = [];
for (let i = 0; i < FLY_N; i++) {
  const side = i % 2 ? 1 : -1;
  flySeed.push({ x: side * (6 + rnd() * 9), y: 0.4 + rnd() * 2.6, z: 8 - rnd() * 52, a: rnd() * 6.28, f: 0.4 + rnd() * 0.8 });
}
const flyGeo = new THREE.BufferGeometry(); flyGeo.setAttribute('position', new THREE.BufferAttribute(flyPos, 3));
const dotT = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const flies = new THREE.Points(flyGeo, new THREE.PointsMaterial({ map: dotT, color: new THREE.Color(1.6, 1.9, .6), size: 0.16, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
scene.add(flies);

// placement helpers ---------------------------------------------------------
function place(c, p, yaw) { c.root.position.copy(p); c.root.rotation.set(0, yaw, 0); c.root.visible = true; }
const yawTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const GARAGE_DOOR = V(0, 1.8, -36);
// street spots for extras (t < 18): yards, sidewalks, windows
const STREET = [
  { p: houseL3.roomPoint(), yaw: Math.PI / 2, window: true }, { p: houseR2.roomPoint(), yaw: -Math.PI / 2, window: true }, { p: houseR3.roomPoint(), yaw: -Math.PI / 2, window: true },
  { p: V(-5.2, 0.18, 2.0), yaw: 0.6 }, { p: V(5.0, 0.18, -2.5), yaw: -0.7 }, { p: V(-5.4, 0.18, -9.8), yaw: 1.0 }, { p: V(5.3, 0.18, -12.5), yaw: -1.1 },
  { p: V(-4.9, 0.18, -17.0), yaw: 1.2 }, { p: V(5.0, 0.18, -21.0), yaw: -1.3 }, { p: V(-1.2, 0, -14.5), yaw: 0.2 }, { p: V(1.6, 0, -18.5), yaw: -0.3 }, { p: V(-5.2, 0.18, -30.5), yaw: 1.0 },
];
// crowd at the garage (t >= 18): facing the garage
const CROWD = [];
{
  const rows = [[-2.4, -32.4], [-0.8, -32.2], [0.9, -32.3], [2.5, -32.5], [-3.3, -30.9], [-1.6, -30.7], [0.1, -30.6], [1.7, -30.8], [3.3, -31.0], [-2.5, -29.3], [-0.7, -29.2], [1.1, -29.2], [2.8, -29.4], [-4.1, -29.6], [4.2, -29.8], [0.2, -28.0]];
  rows.forEach(([x, z]) => CROWD.push(V(x + (rnd() - .5) * 0.3, 0, z)));
}

// ---------------------------------------------------------------- shots
// each shot: t0, from {p, l, f}, to {p, l, f}, easing. Camera positions in world metres.
const S = (t0, a, b, e = 'io', extra = {}) => ({ t0, a, b, e, ...extra });
const P = (p, l, f = 50) => ({ p: V(...p), l: V(...l), f });
const pg = V(2.2, 0, 3.0);           // pillow guy hook spot
const bakeryCam = bakery.local(0.6, 1.9, bakery.fz + 7.4), bakeryLook = bakery.local(0.6, 1.95, bakery.fz - 0.9);
const mayorLook = mayorBalcony.clone().add(V(0, 1.4, 0));
const gPorch = grandmaPorch.seat;
const heroP = V(0, 0, -40.6);
const HERO_DOOR = V(0, 0, -38.5), GRAN_DOOR = V(0.6, 0, -34.6);
const B = BED;
const bakerShotA = P([bakeryCam.x, 2.3, bakeryCam.z + 1.4], [bakeryLook.x, 2.55, bakeryLook.z], 52), bakerShotB = P([bakeryCam.x - 1.2, 2.3, bakeryCam.z + 0.5], [bakeryLook.x, 2.45, bakeryLook.z], 46);
const mayorShotA = P([0.2, 2.6, mayorBalcony.z + 3.4], [mayorLook.x, mayorLook.y - 0.3, mayorLook.z], 50), mayorShotB = P([1.2, 2.9, mayorBalcony.z + 2.2], [mayorLook.x, mayorLook.y - 0.25, mayorLook.z], 46);
const bedA = (f = 50) => P([B.x + 0.9, 2.95, B.z + 1.7], [B.x + 0.1, 0.8, B.z - 0.55], f), bedB = (f = 44) => P([B.x - 0.6, 2.9, B.z + 1.3], [B.x + 0.1, 0.8, B.z - 0.55], f);
const SHOTS = [
  // ---- part 1 (as v1)
  S(0.00, P([2.2, 2.2, 6.4], [2.2, 1.75, 3.0], 44), P([0.8, 6.8, 15.5], [0, 2.4, -12], 52), 'io'),
  S(1.95, bakerShotA, bakerShotB, 'out'),
  S(2.95, mayorShotA, mayorShotB, 'out'),
  S(3.95, P([-0.6, 2.3, gPorch.z + 3.0], [gPorch.x, 1.75, gPorch.z], 48), P([-1.9, 2.15, gPorch.z + 1.4], [gPorch.x, 1.8, gPorch.z], 42), 'out'),
  S(5.50, P([-2.2, 1.2, -18.2], [clock.facePos.x, clock.facePos.y - 0.5, clock.facePos.z], 36), P([-3.0, 1.4, -18.8], [clock.facePos.x, clock.facePos.y, clock.facePos.z], 30), 'out'),
  S(6.85, P([0.5, 3.8, -25.5], [0, 1.7, -8], 60), P([0.3, 3.3, -23.0], [0, 1.8, -10], 56), 'io'),
  S(7.95, P([0.6, 2.6, -3], [0, 2.4, -36], 52), P([0.3, 2.4, -11.5], [0, 2.3, -36], 46), 'lin'),
  S(10.0, P([-2.4, 0.8, -24.0], [0, 2.6, -36], 64), P([-1.4, 0.9, -26.5], [0, 2.6, -36], 60), 'lin'),
  S(12.0, P([2.0, 7.0, -5.5], [0, 1.0, -16.5], 62), P([1.2, 6.2, -10.5], [-0.3, 1.0, -17], 60), 'io'),
  S(13.95, P([0, 2.0, -21], [0, 2.4, -36], 58), P([0, 2.0, -27.5], [0, 2.1, -36], 54), 'io'),
  S(15.1, P([1.2, 2.5, -45.2], [0, 1.85, -40.6], 56), P([0.6, 2.35, -44.6], [0, 1.95, -40.6], 50), 'out'),
  S(16.0, null, null, 'lin', { orbit: { c: V(0, 1.9, -40.6), r: 4.7, h: 0.5, a0: -0.7, a1: 0.6, f: 56 } }),
  S(18.0, P([0, 1.5, -45.4], [0, 2.4, -36], 62), P([0, 1.6, -45.0], [0, 2.4, -36], 58), 'lin'),
  S(20.0, P([3.3, 2.5, -43.0], [-0.6, 1.8, -31], 58), P([3.1, 2.45, -42.5], [-0.6, 1.8, -31], 54), 'lin'),
  // ---- BONK
  S(20.85, P([0.5, 2.2, -45.2], [0, 1.9, -38], 54), P([0.4, 2.1, -44.9], [0, 1.7, -38], 50), 'lin'),
  // ---- next morning: the law
  S(21.8, P([2.6, 7.0, -11.0], [0.6, 1.9, -25.5], 46), P([1.6, 5.4, -15.0], [0.6, 2.2, -25.5], 42), 'io'),
  S(24.2, P([-3.6, 2.3, -21.2], [1.5, 2.5, -25.6], 54), P([-3.1, 2.4, -21.7], [1.5, 2.55, -25.6], 50), 'out'),
  S(25.45, P([0.55, 2.3, -24.1], [0.3, 2.05, -21.6], 42), P([0.5, 2.25, -23.7], [0.3, 2.1, -21.6], 38), 'out'),
  // ---- the silent night
  S(26.0, P([-6, 9.5, 6], [0, 1, -24], 56), P([-3, 7.8, -2], [0, 1, -26], 52), 'io'),
  S(27.5, P([-1.0, 2.3, -22.0], [0, 2.8, -36], 62), P([-0.6, 2.1, -24.8], [0, 2.8, -36], 56), 'io'),
  S(29.2, bedA(58), bedB(52), 'out'),
  S(29.85, bedB(56), bedA(50), 'out'),
  S(30.5, bedA(56), bedB(48), 'out'),
  // ---- 3 AM knock
  S(31.35, P([3.6, 1.4, -27.3], [0.6, 1.6, -34.5], 50), P([2.9, 1.5, -29.2], [0.6, 1.7, -34.8], 46), 'io'),
  S(33.55, P([5.6, 2.3, -32.2], [0.4, 1.9, -35.4], 46), P([5.2, 2.25, -32.6], [0.4, 1.9, -35.4], 42), 'lin'),
  S(34.25, P([2.0, 2.3, -41.6], [0.5, 1.6, -34.6], 52), P([1.8, 2.25, -41.0], [0.5, 1.7, -34.6], 46), 'lin'),
  S(35.55, P([0.25, 1.95, -37.0], [0.6, 2.05, -34.6], 40), P([0.3, 2.0, -36.4], [0.6, 2.08, -34.6], 34), 'out'),
  // ---- the one huss
  S(37.75, P([0.25, 2.3, -35.4], [0, 2.2, -38.5], 42), P([0.2, 2.25, -36.4], [0, 2.2, -38.5], 32), 'in'),
  S(38.5, P([0, 13.5, -44.5], [0, 0, -15], 62), P([0, 16.5, -47], [0, 0, -9], 64), 'out'),
  S(40.0, bakerShotA, bakerShotB, 'out'),
  S(40.65, mayorShotA, mayorShotB, 'out'),
  S(41.3, P([1.5, 2.0, -37.4], [0.6, 1.75, -34.6], 50), P([1.3, 1.95, -37.0], [0.6, 1.8, -34.6], 44), 'out'),
  // ---- every night at three, together
  S(41.95, P([0, 11, -1.5], [0, 1, -17], 56), P([0, 4.6, -5.2], [0, 1.9, -15.5], 56), 'io'),
  S(44.0, P([1.0, 1.1, -6.2], [0, 2.4, -14], 62), P([-1.2, 1.25, -7.0], [0, 2.4, -14], 60), 'lin'),
  S(45.0, P([4.6, 8.5, -5.0], [0, 1.0, -16], 58), P([3.6, 7.6, -6.5], [0, 1.0, -16], 56), 'lin'),
  // ---- everybody sleeps / except me
  S(46.0, P([0, 14, 7], [0, 1, -20], 54), P([0, 12.5, 3.5], [0, 1, -21], 52), 'io'),
  S(47.45, P([B.x + 0.3, 3.05, B.z + 0.7], [B.x, 0.8, B.z - 0.7], 50), P([B.x + 0.2, 2.9, B.z + 0.45], [B.x, 0.85, B.z - 0.7], 42), 'out'),
  S(48.3, P([0.2, 3.4, -5.0], [-10.5, 3.0, -13], 60), P([-0.4, 3.3, -5.8], [-10.5, 3.0, -13], 56), 'lin'),
  S(49.0, P([B.x + 0.2, 2.9, B.z + 0.45], [B.x, 0.85, B.z - 0.7], 42), P([B.x + 0.15, 2.85, B.z + 0.35], [B.x, 0.85, B.z - 0.7], 38), 'out'),
];
const shotAt = t => { let s = SHOTS[0]; for (const x of SHOTS) if (t >= x.t0) s = x; return s; };
const shotEnd = s => { const i = SHOTS.indexOf(s); return i + 1 < SHOTS.length ? SHOTS[i + 1].t0 : TL.duration; };

// ---------------------------------------------------------------- overlay
const capEl = document.getElementById('cap'), stEl = document.getElementById('stickers'), spkEl = document.getElementById('spk');
const flashEl = document.getElementById('flash'), blackEl = document.getElementById('black'), endEl = document.getElementById('end');
const WORDS = TL.words.filter(w => !w.huss);
const CHUNKS = [];
{
  let cur = [];
  WORDS.forEach((w, i) => {
    cur.push(w);
    const nx = WORDS[i + 1];
    if (cur.length >= 3 || /[,.]$/.test(w.w) || !nx || nx.line !== w.line) { CHUNKS.push(cur); cur = []; }
  });
  CHUNKS.forEach((c, i) => { c.s = c[0].s - 0.03; const nx = CHUNKS[i + 1]; c.e = nx && nx[0].line === c[0].line ? nx[0].s - 0.03 : Math.min(c[c.length - 1].e + 0.35, nx ? nx[0].s - 0.03 : 99); });
}
function project(p) { const v = p.clone().project(camera); return { x: (v.x * .5 + .5) * 540, y: (-v.y * .5 + .5) * 960, vis: v.z < 1 }; }
const head = (c, up = 0.95) => () => c.head.getWorldPosition(V(0, 0, 0)).add(V(0, up, 0));
const ZZ = 'font-size:44px;color:#9fb6ff';
const STICKERS = [
  { t0: 1.15, t1: 1.95, html: 'ZZZ', cls: 'stk', css: 'font-size:58px;color:#9fb6ff', x: 400, y: 250, rot: 10, strike: true },
  { t0: 2.0, t1: 5.5, html: '<b>●</b> 3:00 AM', cls: 'stk tag', x: 270, y: 120 },
  { t0: EV.dong, t1: EV.dong + 0.75, html: 'DONG!', cls: 'stk', css: 'font-size:74px;color:#ffd60a', x: 290, y: 250, rot: -8 },
  { t0: 12.25, t1: 13.95, html: '???', cls: 'stk', css: 'font-size:60px;color:#ffd60a', anchor: () => extras[9].head.localToWorld(V(0, 0.95, 0)) },
  { t0: 12.45, t1: 13.95, html: '???', cls: 'stk', css: 'font-size:52px;color:#ffd60a', anchor: () => extras[10].head.localToWorld(V(0, 0.95, 0)) },
  { t0: 12.65, t1: 13.95, html: '??', cls: 'stk', css: 'font-size:48px;color:#ffd60a', anchor: () => extras[7].head.localToWorld(V(0, 0.95, 0)) },
  { t0: 20.15, t1: 20.85, html: '. . .', cls: 'stk', css: 'font-size:70px', x: 270, y: 300 },
  { t0: EV.bonk, t1: EV.bonk + 0.5, html: 'BONK!', cls: 'stk', css: 'font-size:84px;color:#ffd60a;-webkit-text-stroke-color:#111', x: 300, y: 230, rot: 9 },
  { t0: 21.85, t1: 24.1, html: '<b style="color:#ffb02e">☀</b> 9:00 AM', cls: 'stk tag', x: 270, y: 120 },
  { t0: 26.05, t1: 29.15, html: 'NIGHT 1 &nbsp;·&nbsp; <b>NO HUSS</b>', cls: 'stk tag', x: 270, y: 120 },
  { t0: 29.25, t1: 31.3, html: '<b>●</b> 3:00 AM', cls: 'stk tag', x: 270, y: 120 },
  { t0: 31.4, t1: 33.5, html: '<b>●</b> 3:00 AM', cls: 'stk tag', x: 270, y: 120 },
  { t0: EV.knocks[0], t1: EV.knocks[0] + 0.6, html: 'KNOCK', cls: 'stk', css: 'font-size:56px;color:#ffe2b0', x: 150, y: 330, rot: -10 },
  { t0: EV.knocks[1], t1: EV.knocks[1] + 0.5, html: 'KNOCK', cls: 'stk', css: 'font-size:56px;color:#ffe2b0', x: 390, y: 270, rot: 8 },
  { t0: EV.knocks[2], t1: EV.knocks[2] + 0.4, html: 'knock.', cls: 'stk', css: 'font-size:40px;color:#ffe2b0', x: 270, y: 390, rot: -3 },
  { t0: 40.15, t1: 40.65, html: 'ZZZ', cls: 'stk', css: ZZ, anchor: head(baker, 1.3) },
  { t0: 40.75, t1: 41.3, html: 'ZZZ', cls: 'stk', css: ZZ, anchor: head(mayor, 1.6) },
  { t0: 41.4, t1: 41.95, html: 'ZZZ', cls: 'stk', css: ZZ, anchor: head(grandma, 1.1) },
  { t0: 42.0, t1: 43.95, html: 'EVERY NIGHT &nbsp;·&nbsp; <b>3:00 AM</b>', cls: 'stk tag', x: 270, y: 120 },
  ...[[-6.5, -1], [6.5, -5], [-6.5, -13], [6.5, -17], [-6, -25], [6, -28]].map(([x, z], i) => ({ t0: 46.15 + i * 0.12, t1: 47.45, html: 'ZZZ', cls: 'stk', css: 'font-size:34px;color:#9fb6ff', anchor: () => V(x, 6.5, z), bob: true })),
  { t0: 48.3, t1: 49.0, html: 'ZZZZZZ', cls: 'stk', css: 'font-size:88px;color:#9fb6ff', x: 270, y: 260, rot: -6, shake: true },
  { t0: 48.35, t1: 49.0, html: "GRANDMA ROSE'S HOUSE", cls: 'stk tag', x: 270, y: 120 },
];
const HUSS_SPOTS = [[150, 200, -9], [310, 150, 6], [395, 240, -4], [200, 130, 8], [360, 200, -7], [170, 250, 5], [290, 120, -3]];
const SPEAKER = { mayor: ['THE MAYOR', '#7fe3ff'], granny: ['GRANDMA ROSE', '#ff8fc7'] };
function overlay(t) {
  let html = '', spk = '';
  const ch = CHUNKS.find(c => t >= c.s && t < c.e);
  if (ch && t < EV.endCard + 0.3) {
    const who = ch[0].who;
    html = ch.map((w, i) => {
      const k = clamp((t - w.s) / 0.12); const active = t >= w.s && t < w.e;
      const sc = t < w.s ? 1 : active ? lerp(1.22, 1.08, ease.out(k)) : 1;
      const col = SPEAKER[who] ? `color:${w.hi ? '#ffd60a' : SPEAKER[who][1]};` : '';
      const txt = SPEAKER[who] ? (i === 0 && ch === CHUNKS.find(c => c[0].line === ch[0].line) ? '“' : '') + w.w + (i === ch.length - 1 && /[.!?]$/.test(w.w) && w === WORDS.filter(x => x.line === w.line).slice(-1)[0] ? '”' : '') : w.w;
      return `<span class="${w.hi ? 'hi' : ''}" style="${col}transform:scale(${sc.toFixed(3)});opacity:${t < w.s ? 0.55 : 1}">${txt}</span>`;
    }).join(' ');
    if (SPEAKER[who]) spk = `<span style="background:${SPEAKER[who][1]}">${SPEAKER[who][0]}</span>`;
  }
  capEl.innerHTML = html; spkEl.innerHTML = spk;
  let sh = '';
  for (const s of STICKERS) {
    if (!between(t, s.t0, s.t1)) continue;
    const k = clamp((t - s.t0) / 0.14), out = clamp((s.t1 - t) / 0.1);
    let x = s.x, y = s.y;
    if (s.anchor) { const q = project(s.anchor()); x = q.x; y = q.y; }
    if (s.bob) y += Math.sin(t * 4 + x) * 6;
    let rot = s.rot || 0;
    if (s.shake) { x += Math.sin(t * 83) * 7; y += Math.sin(t * 67 + 1) * 6; rot += Math.sin(t * 51) * 4; }
    const sc = lerp(1.6, 1, ease.out(k)) * (0.6 + 0.4 * out);
    const strike = s.strike ? `<div style="position:absolute;left:-8px;right:-8px;top:46%;height:9px;background:#ff3550;border:3px solid #111;border-radius:6px;transform:rotate(-12deg) scaleX(${clamp((t - s.t0 - 0.25) / 0.12)})"></div>` : '';
    sh += `<div class="${s.cls}" style="left:${x}px;top:${y}px;transform:translate(-50%,-50%) rotate(${rot}deg) scale(${sc.toFixed(3)});opacity:${out.toFixed(2)};${s.css || ''}">${s.html}${strike}</div>`;
  }
  [...EV.hussA, ...EV.hussB].forEach((h, i) => {
    if (!between(t, h, h + 0.44)) return;
    const [x, y, r] = HUSS_SPOTS[i % HUSS_SPOTS.length];
    const k = clamp((t - h) / 0.08), out = clamp((h + 0.44 - t) / 0.12);
    sh += `<div class="stk huss" style="left:${x}px;top:${y}px;transform:translate(-50%,-50%) rotate(${r}deg) scale(${lerp(1.7, 1, ease.out(k)).toFixed(3)});opacity:${out.toFixed(2)}">HUSS!</div>`;
  });
  if (between(t, EV.hussC, EV.hussC + 1.1)) {
    const k = clamp((t - EV.hussC) / 0.1), out = clamp((EV.hussC + 1.1 - t) / 0.3);
    sh += `<div class="stk huss" style="left:270px;top:330px;font-size:150px;transform:translate(-50%,-50%) rotate(-4deg) scale(${lerp(2.2, 1, ease.out(k)).toFixed(3)});opacity:${out.toFixed(2)}">HUSS.</div>`;
  }
  EV.hussD.forEach((h, i) => {
    if (!between(t, h, h + 0.44)) return;
    const [x, y, r] = HUSS_SPOTS[(i * 3) % HUSS_SPOTS.length];
    const k = clamp((t - h) / 0.08), out = clamp((h + 0.44 - t) / 0.12);
    sh += `<div class="stk huss gold" style="left:${x}px;top:${y + 40}px;transform:translate(-50%,-50%) rotate(${r}deg) scale(${lerp(1.8, 1.05, ease.out(k)).toFixed(3)});opacity:${out.toFixed(2)}">HUSS!</div>`;
  });
  stEl.innerHTML = sh;
  // flashes: the bonk, the one huss
  let fl = 0;
  if (between(t, EV.hussC, EV.hussC + 0.5)) fl = 0.85 * (1 - clamp((t - EV.hussC) / 0.5));
  if (between(t, EV.bonk, EV.bonk + 0.12)) fl = 0.35;
  flashEl.style.opacity = fl.toFixed(3);
  const ek = clamp((t - 49.05) / 0.22);
  blackEl.style.opacity = t >= 49.05 ? (0.45 * ek).toFixed(2) : (t >= 20.0 && t < 20.06 ? 0.6 : 0);
  endEl.style.opacity = ek.toFixed(3);
  const bump = 1 + 0.1 * (between(t, EV.snores[1], EV.snores[1] + 0.8) ? Math.sin((t - EV.snores[1]) * Math.PI / 0.8) : 0);
  endEl.style.transform = `scale(${(lerp(1.3, 1, ease.out(ek)) * bump).toFixed(3)})`;
}

// ---------------------------------------------------------------- pose helpers
function armPose(c, l, r) { c.arms[0].sh.rotation.set(...l); c.arms[1].sh.rotation.set(...r); }
function resetPose(c) { c.legs.forEach(l => l.rotation.set(0, 0, 0)); armPose(c, [0, 0, 0.06], [0, 0, -0.06]); c.neck.rotation.set(0, 0, 0); c.torso.rotation.set(0, 0, 0); c.torso.position.y = 0.92; c.torso.scale.set(1, 1, 1); c.root.scale.setScalar(1); c.root.visible = false; }
function idle(c, t, amt = 1) { const ph = c.i * 1.37; c.torso.scale.y = 1 + 0.012 * Math.sin(t * 2.4 + ph) * amt; c.neck.rotation.x = 0.03 * Math.sin(t * 1.3 + ph) * amt; }
function holdPillow(c) { armPose(c, [-1.05, 0, 0.32], [-1.05, 0, -0.32]); }
function sleepPose(c, t) { c.neck.rotation.x = 0.5 + 0.04 * Math.sin(t * 2 + c.i); c.torso.rotation.x = 0.1; armPose(c, [0.05, 0, 0.12], [0.05, 0, -0.12]); c.setFace('sleep'); }
function lieInBed(c, face = 'awake') {
  c.root.visible = true; c.root.position.set(B.x, 0.80, B.z + 1.5); c.torso.scale.set(1, 1, 1); c.root.rotation.set(-Math.PI / 2, 0, 0);
  armPose(c, [0, 0, 0.05], [0, 0, -0.05]); c.setFace(face); c.neck.rotation.x = 0;
}
const MORNING_ROWS = []; for (let r = 0; r < 5; r++) for (let k = 0; k < 3; k++) MORNING_ROWS.push(V(-1.5 + k * 1.5 + (r % 2) * 0.25, 0, -20.3 + r * 1.3));
const FORMATION = []; for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) FORMATION.push(V(-3.3 + k * 2.2, 0, -13.5 - r * 1.7));
const TOWN = () => [pillowGuy, baker, mayor, grandma, ...extras];
const shockR = t => t < EV.hussC ? -1 : 60 * ease.out(clamp((t - EV.hussC) / 1.5));
const isOut = (p, t) => t >= EV.hussC && p.distanceTo(shock.c) < shockR(t);   // passed by the shockwave -> asleep / dark

// ---------------------------------------------------------------- environment
const NIGHT = { top: [.018, .025, .085], mid: [.06, .07, .22], hor: [.20, .16, .36] }, DAY = { top: [.10, .32, .85], mid: [.42, .66, 1.0], hor: [1.0, .78, .55] };
function setEnv(t) {
  const m = between(t, 21.8, 26.0);
  const sky = m ? DAY : NIGHT; SKY_U.top.value.setRGB(...sky.top); SKY_U.mid.value.setRGB(...sky.mid); SKY_U.hor.value.setRGB(...sky.hor);
  scene.fog.color.set(m ? 0xc6cfe6 : 0x1a2150); scene.fog.density = m ? 0.006 : 0.0125;
  hemi.color.set(m ? 0xc4d8ff : 0x5a6cc8); hemi.groundColor.set(m ? 0x8a7450 : 0x1a1408); hemi.intensity = m ? 2.1 : 0.9; CARS[1].visible = CARS[2].visible = !m;
  moonLight.color.set(m ? 0xffd2a0 : 0xa9b8ff); moonLight.intensity = m ? 4.2 : 1.25; moonLight.position.set(...(m ? [28, 17, -4] : [-18, 30, 12]));
  SKY.stars.visible = SKY.moon.visible = SKY.glow.visible = !m; SKY.sun.visible = m;
  SKY.clouds.forEach((c, i) => { c.material.color.set(m ? 0xfff4ea : 0x6f78b8); c.material.opacity = m ? 0.85 : 0.5; });
  flies.visible = !m;
  renderer.toneMappingExposure = m ? 1.12 : 1.05;
  grade.uniforms.uWarm.value = m ? 0.8 : 0.0;
  return m;
}

// ---------------------------------------------------------------- pose the world for time t
function setFrame(t) {
  const shot = shotAt(t);
  const P = hussPulse(t), inDrop = between(t, 8, 12) || between(t, 16, 20) || between(t, 44, 46);
  const morning = setEnv(t);
  chars.forEach(c => { resetPose(c); idle(c, t); });
  extras.forEach(c => c.pillow.visible = true); pillowGuyPillow.visible = true;
  candle.visible = false; candleLight.intensity = 0;
  podium.g.visible = morning; podium.board.visible = false;
  bedroom.frame.position.y = 2.15; bedroom.frame.rotation.z = 0;
  grandmaH.g.scale.set(1, 1, 1);
  const phase1 = t < 21.8;

  // ======================= PART 1 (0 - 21.8) ========================
  if (phase1) {
    const crowdPhase = t >= 18.0;
    if (!crowdPhase) {
      place(pillowGuy, pg, -0.15); holdPillow(pillowGuy); pillowGuy.setFace('awake');
      place(baker, bakery.local(0.6, 0, bakery.fz - 1.35), Math.PI / 2);
      const kn = Math.sin(t * 16) * 0.25; armPose(baker, [-0.95 + kn, 0, 0.15], [-0.95 - kn, 0, -0.15]); baker.setFace('awake');
      place(mayor, mayorBalcony, -Math.PI / 2 + 0.25); armPose(mayor, [0, 0, 0.08], [-0.75 - 0.1 * Math.sin(t * 2), 0, -0.25]); mayor.setFace('awake');
      stageGrandmaPorch(t); grandma.setFace(between(t, 3.95, 5.5) && Math.floor(t * 7) % 3 === 0 ? 'twitch' : 'awake');
      extras.forEach((c, i) => {
        const s = STREET[i]; place(c, s.p.clone(), s.yaw); c.pillow.visible = !s.window; if (!s.window) holdPillow(c);
        c.setFace(between(t, 12.0, 14.0) ? 'confused' : 'awake');
        if (between(t, 12.0, 14.0)) c.neck.rotation.y = Math.sin(t * 3.2 + i * 1.7) * 0.75;
      });
      const turnK = smooth(clamp((t - 7.2) / 0.3));
      if (t >= 7.2 && t < 12.0) {
        TOWN().forEach(c => {
          const want = yawTo(c.root.position, GARAGE_DOOR) - c.root.rotation.y;
          const d = Math.atan2(Math.sin(want), Math.cos(want));
          if (c === grandma || c === mayor || c === baker) c.neck.rotation.y = clamp(d, -1.2, 1.2) * turnK;
          else c.root.rotation.y += d * turnK;
          if (inDrop) { const f = P * 0.06; c.root.scale.set(1 + f, 1 - f, 1 + f); }
        });
      }
    } else {
      extras.forEach((c, i) => { const p = CROWD[i]; place(c, p, yawTo(p, heroP)); holdPillow(c); });
      const spots = [V(0.4, 0, -33.6), V(-1.8, 0, -33.4), V(2.3, 0, -33.5), V(-3.6, 0, -33.0)];
      [pillowGuy, baker, mayor, grandma].forEach((c, k) => { place(c, spots[k], yawTo(spots[k], heroP)); holdPillow(c); });
      baker.arms.forEach(a => a.sh.rotation.set(-0.3, 0, 0));
      const angry = t >= 19.3;
      [grandma, mayor, baker].forEach(c => c.setFace('angry'));
      [pillowGuy, ...extras].forEach(c => c.setFace(angry ? 'angry' : 'awake'));
      if (t >= 20.6 && t < 20.95) { const k = clamp((t - 20.6) / 0.3); armPose(pillowGuy, [-1.05, 0, 0.32], [-1.0 - 2.0 * Math.sin(k * Math.PI), 0, -0.2]); }
      pillowGuyPillow.visible = t < 20.85;
    }
    // hero in the garage
    place(hero, heroP, Math.PI);
    let press = 0.0;
    if (t >= 16 && t < 20) { const h = lastHuss(t), k = t - h; press = k < 0.14 ? ease.out(k / 0.14) : 1 - ease.io(clamp((k - 0.14) / 0.34)); }
    if (t >= 20) press = 1;
    let hf = 'smug';
    if (t >= 16 && t < 20) hf = (t - lastHuss(t)) < 0.3 ? 'strain' : 'smug';
    if (t >= 20) hf = 'shock';
    const bonkK = clamp((t - EV.bonk) / 0.35);
    if (t >= EV.bonk) { hf = 'dizzy'; press = 1 - ease.in(bonkK) * 2.2; hero.root.rotation.x = 0; hero.neck.rotation.x = 0.25 * Math.sin(bonkK * Math.PI); hero.neck.rotation.z = Math.sin(t * 14) * 0.12; }
    armPose(hero, [lerp(-1.5, -3.05, press), 0, 0.12], [lerp(-1.5, -3.05, press), 0, -0.12]);
    hero.torso.rotation.x = -0.05 * press; hero.legs[0].rotation.x = 0.08; hero.legs[1].rotation.x = -0.08;
    hero.root.scale.setScalar(1.04); hero.setFace(hf);
    holdBarbell(t >= EV.bonk ? clamp((t - EV.bonk) / 0.3) : 0);
  } else {
    // ======================= PART 2 (21.8 - 50) ========================
    stagePart2(t, P);
  }

  // sweat on huss B
  sweat.forEach(s => {
    const h = lastHuss(t), k = t - h;
    if (t >= 16 && t < 20 && k < 0.45) { s.m.visible = true; const hp = hero.head.getWorldPosition(V(0, 0, 0)); s.m.position.set(hp.x + Math.cos(s.a) * s.v * k * 1.4, hp.y + 0.2 + s.u * k - 4.9 * k * k, hp.z + Math.sin(s.a) * s.v * k * 1.4); }
    else s.m.visible = false;
  });

  // ---- garage door / neon / shaft
  let doorOpen = 0;
  if (t >= 18.0 && t < 21.8) doorOpen = ease.io(clamp((t - 18.0) / 1.5));
  if (t >= 34.35 && t < 41.95) doorOpen = 0.8 * ease.io(clamp((t - 34.35) / 0.65));
  if (between(t, 41.95, 46.0)) doorOpen = 1;
  garage.slats.forEach(({ s, y0 }, i) => {
    const y = y0 + doorOpen * garage.DH;
    s.position.set(0, y, garage.fz + 0.02 + (t < 12 ? P * 0.12 * (i % 2 ? 1 : 0.6) : 0));
    s.visible = y < garage.DH;
  });
  const gymOn = t < 21.8 || between(t, 41.95, 46.0);
  garage.leakM.emissiveIntensity = gymOn ? 2 + (t < 16 ? P * 6 : 0) : 0.05;
  garage.openSignM.emissiveIntensity = gymOn ? 2.2 : (between(t, 27.5, 28.0) ? 2.2 * (Math.floor(t * 30) % 2) : 0.02);
  garage.noSleepM.emissiveIntensity = gymOn ? 2.4 : 0.1;
  garage.spill.intensity = gymOn ? doorOpen * 16 : 0;
  garage.shaftMat.uniforms.uAmt.value = gymOn ? doorOpen : 0;
  const neonOn = !gymOn ? 0.02 : (t >= 15.1 ? 1 : 0.6);
  garage.neonP.emissiveIntensity = 3 * neonOn * (t >= 15.1 && t < 15.3 ? (Math.floor(t * 40) % 2) : 1);
  garage.neonC.emissiveIntensity = 3 * neonOn;
  garage.lp.intensity = gymOn ? 14 + (inDrop ? P * 14 : 0) : 0; garage.lc.intensity = gymOn ? 14 + (inDrop ? P * 14 : 0) : 0;
  garage.lw.intensity = gymOn ? 7 : 1.2;

  // ---- town lights: flicker on huss A, dark in the morning, go out with the shockwave
  const flick = between(t, 8, 12) ? P : 0;
  windowMats.forEach(w => {
    let k = 1 - 0.55 * flick;
    if (morning) k = 0.12;
    if (isOut(w.pos, t)) k = 0.0;
    if (w.m) w.m.emissiveIntensity = w.base * k; if (w.light) w.light.intensity = w.base * k;
  });
  lamps.forEach(l => {
    let k = 1 - 0.6 * flick;
    if (morning) k = 0.05;
    if (t >= EV.hussC && t < 46) k *= isOut(l.pos, t) ? 0.7 : 1;
    if (t >= 46) k = 0.55;
    l.bulbMat.emissiveIntensity = 3.2 * k; if (l.light) l.light.intensity = l.base * k; l.coneMat.opacity = 0.16 * k;
  });

  // ---- clock
  const dongT = EV.dong;
  clock.hour.rotation.z = -(t < dongT ? 2.97 / 12 : 3 / 12) * Math.PI * 2;
  clock.minute.rotation.z = -(t < dongT ? 59 / 60 : 0) * Math.PI * 2 + (t >= dongT && t < dongT + 0.15 ? 0.15 * Math.sin((t - dongT) * 60) : 0);

  // ---- thrown pillow (20.85 -> bonk)
  if (t >= 20.85 && t < EV.bonk + 0.45) {
    const from = V(0.4, 1.9, -33.6), to = V(0, 2.45, -40.35);
    if (t < EV.bonk) { const k = clamp((t - 20.85) / (EV.bonk - 20.85)); thrown.position.lerpVectors(from, to, k); thrown.position.y += Math.sin(k * Math.PI) * 1.4; thrown.rotation.set(k * 6, k * 2, k * 3); }
    else { const k = (t - EV.bonk); thrown.position.set(0.3 + k * 1.5, 2.45 + 2.5 * k - 9 * k * k, -40.2 + k * 0.6); thrown.rotation.set(6 + k * 8, 2, 3 + k * 5); }
    thrown.visible = true;
  } else thrown.visible = false;

  // ---- shockwave
  const sr = shockR(t);
  shock.ring.visible = shock.shell.visible = sr > 0 && t < EV.hussC + 1.6;
  if (shock.ring.visible) {
    const fade = 1 - clamp((t - EV.hussC - 0.6) / 1.0);
    shock.ring.position.copy(shock.c); shock.ring.scale.setScalar(Math.max(0.01, sr)); shock.ring.material.opacity = fade;
    shock.shell.position.set(shock.c.x, 2.5, shock.c.z); shock.shell.scale.set(Math.max(0.01, sr), 1, Math.max(0.01, sr)); shock.shell.material.opacity = 0.55 * fade;
  }

  // ---- fireflies
  for (let i = 0; i < FLY_N; i++) {
    const f = flySeed[i], a = f.a + t * f.f;
    flyPos[i * 3] = f.x + Math.sin(a) * 0.8; flyPos[i * 3 + 1] = f.y + Math.sin(a * 1.7) * 0.35; flyPos[i * 3 + 2] = f.z + Math.cos(a * 0.8) * 0.8;
  }
  flyGeo.attributes.position.needsUpdate = true;
  flies.material.opacity = 0.5 + 0.5 * Math.sin(t * 3);

  // ---- camera
  const t1 = shotEnd(shot), k = clamp((t - shot.t0) / (t1 - shot.t0)), e = ease[shot.e](k);
  let pos, look, fov;
  if (shot.orbit) {
    const o = shot.orbit, a = lerp(o.a0, o.a1, e);
    pos = V(o.c.x + Math.sin(a) * o.r, o.c.y + o.h - 0.4 * e, o.c.z - Math.cos(a) * o.r); look = o.c.clone().add(V(0, 0.15, 0)); fov = o.f;
  } else { pos = shot.a.p.clone().lerp(shot.b.p, e); look = shot.a.l.clone().lerp(shot.b.l, e); fov = lerp(shot.a.f, shot.b.f, e); }
  let shake = inDrop ? P * 0.09 : 0;
  shake += between(t, dongT, dongT + 0.5) ? Math.exp(-(t - dongT) / 0.12) * 0.05 : 0;
  shake += between(t, 18, 19.5) ? 0.012 : 0;
  shake += between(t, EV.bonk, EV.bonk + 0.4) ? Math.exp(-(t - EV.bonk) / 0.1) * 0.06 : 0;
  shake += between(t, EV.stamp, EV.stamp + 0.5) ? Math.exp(-(t - EV.stamp) / 0.1) * 0.08 : 0;
  shake += between(t, EV.hussC, EV.hussC + 1.2) ? Math.exp(-(t - EV.hussC) / 0.35) * 0.35 : 0;
  shake += between(t, 37.75, EV.hussC) ? 0.006 : 0;
  for (const sn of EV.snores) shake += between(t, sn, sn + 0.8) ? Math.sin((t - sn) * Math.PI / 0.8) * 0.03 : 0;
  const n1 = Math.sin(t * 91.7) + Math.sin(t * 57.3 + 1.3), n2 = Math.sin(t * 77.1 + 2.1) + Math.sin(t * 43.9);
  pos.x += n1 * shake; pos.y += n2 * shake;
  camera.position.copy(pos); camera.lookAt(look); camera.rotateZ(n2 * shake * 0.25);
  camera.fov = fov * (1 - (inDrop ? P * 0.035 : 0)); camera.updateProjectionMatrix();
  fill.position.copy(pos).add(V(0, 0.6, 0));
  const inGarage = pos.z < -36.3 && Math.abs(pos.x) < 4.5;
  fill.intensity = inGarage ? 1.2 : pos.x > 50 ? 1.0 : morning ? 0.6 : 2.2;

  bloom.strength = 0.5 + (inDrop ? P * 0.3 : 0) + (between(t, EV.hussC, EV.hussC + 0.8) ? 0.8 * (1 - (t - EV.hussC) / 0.8) : 0);
  grade.uniforms.uTime.value = t;
  grade.uniforms.uCA.value = 0.0018 + (between(t, EV.hussC, EV.hussC + 0.6) ? 0.012 * (1 - (t - EV.hussC) / 0.6) : 0) + (inDrop ? P * 0.004 : 0);
  scene.updateMatrixWorld(true);
  composer.render();
  overlay(t);
}

function stageGrandmaPorch(t, face) {
  const rock = Math.sin(t * 5.5) * 0.12;
  grandmaPorch.chair.rotation.x = rock * 0.8;
  place(grandma, gPorch.clone().add(V(0, -0.88 + rock * 0.05, 0)), Math.PI / 2 + 0.25);
  grandma.legs.forEach(l => l.rotation.x = -1.45); grandma.torso.rotation.x = -rock * 0.6;
  armPose(grandma, [-0.4, 0, 0.1], [-0.9 + 0.12 * Math.sin(t * 7), 0, -0.45]);
  if (face) grandma.setFace(face);
}
function holdBarbell(drop = 0) {
  hero.root.updateMatrixWorld(true);
  const hl = hero.arms[0].hand.getWorldPosition(V(0, 0, 0)), hr = hero.arms[1].hand.getWorldPosition(V(0, 0, 0));
  const inHands = hl.add(hr).multiplyScalar(0.5);
  const floor = V(hero.root.position.x, 0.62, hero.root.position.z + 0.9 * Math.cos(hero.root.rotation.y));
  barbell.position.lerpVectors(inHands, floor, ease.in(drop)); barbell.rotation.set(0, Math.PI, 0); barbell.visible = true;
}

function stagePart2(t, P) {
  const T = (a, b) => between(t, a, b);
  // --- MORNING: the law ---------------------------------------------------------
  if (T(21.8, 26.0)) {
    const crowd = [pillowGuy, baker, grandma, ...extras];
    crowd.forEach((c, i) => { place(c, MORNING_ROWS[i], Math.PI); c.setFace(i % 3 === 0 ? 'angry' : 'neutral'); c.pillow && (c.pillow.visible = false); });
    pillowGuyPillow.visible = false;
    if (t >= EV.stamp) crowd.forEach((c, i) => { c.setFace(i % 2 ? 'shock' : 'smug'); armPose(c, [-2.6 - 0.2 * Math.sin(t * 9 + i), 0, 0.2], [-2.6 - 0.2 * Math.sin(t * 9 + i + 1), 0, -0.2]); });
    place(mayor, V(0, 0, -26.3), 0); mayor.setFace(t >= 24.2 ? 'angry' : 'smug');
    const slam = T(EV.stamp - 0.25, EV.stamp + 0.3);
    armPose(mayor, [0, 0, 0.08], [slam ? lerp(-2.6, -1.2, clamp((t - EV.stamp + 0.25) / 0.25)) : (t >= 24.2 ? -1.4 + 0.15 * Math.sin(t * 6) : -0.3), 0, -0.1]);
    place(hero, V(0.3, 0, -21.6), Math.PI); hero.setFace(t >= EV.stamp - 0.05 ? 'sad' : 'neutral');
    armPose(hero, [0.05, 0, 0.1], [0.05, 0, -0.1]);
    barbell.visible = false;
    // law board drops in on "Ever"
    const bk = clamp((t - (EV.stamp - 0.22)) / 0.22);
    podium.board.visible = t >= EV.stamp - 0.22;
    podium.board.position.set(2.9, 5.5 * (1 - ease.in(bk)) + (t > EV.stamp ? Math.abs(Math.sin((t - EV.stamp) * 18)) * 0.12 * Math.exp(-(t - EV.stamp) / 0.12) : 0), 0.1);
    return;
  }
  // characters at home (silent night / knock / huss C)
  const atHome = (sleepy) => {
    const out = c => sleepy && isOut(c.root.position, t);
    place(baker, bakery.local(0.6, 0, bakery.fz - 1.35), Math.PI / 2);
    if (out(baker)) { sleepPose(baker, t); baker.torso.rotation.x = 0.55; baker.neck.rotation.x = 0.6; armPose(baker, [-1.3, 0, 0.3], [-1.3, 0, -0.3]); }
    else { const kn = Math.sin(t * 16) * 0.25; armPose(baker, [-0.95 + kn, 0, 0.15], [-0.95 - kn, 0, -0.15]); baker.setFace('awake'); }
    place(mayor, mayorBalcony, -Math.PI / 2 + 0.25);
    if (out(mayor)) { sleepPose(mayor, t); mayor.torso.rotation.x = 0.45; armPose(mayor, [-1.1, 0, 0.1], [-1.1, 0, -0.1]); }
    else { armPose(mayor, [0, 0, 0.08], [-0.75 - 0.1 * Math.sin(t * 2), 0, -0.25]); mayor.setFace('awake'); }
    extras.forEach((c, i) => {
      const s = STREET[i]; place(c, s.p.clone(), s.yaw); c.pillow.visible = !s.window; if (!s.window) holdPillow(c);
      if (out(c)) { sleepPose(c, t); if (!s.window) holdPillow(c); } else c.setFace('awake');
    });
    place(pillowGuy, pg, -0.15); holdPillow(pillowGuy); pillowGuy.setFace('awake');
    if (out(pillowGuy)) { // lies down on the road, pillow under his head
      pillowGuy.root.position.set(pg.x, 0.26, pg.z + 1.2); pillowGuy.root.rotation.set(-Math.PI / 2, 0, 0); armPose(pillowGuy, [0, 0, 0.1], [0, 0, -0.1]); pillowGuy.setFace('sleep');
      pillowGuyPillow.visible = false;
    }
  };
  // --- SILENT NIGHT ---------------------------------------------------------------
  if (T(26.0, 29.2)) { atHome(false); stageGrandmaPorch(t, 'awake'); barbell.visible = false; return; }
  // --- BEDROOMS: nobody could sleep -------------------------------------------------
  if (T(29.2, 31.35)) {
    const who = t < 29.85 ? pillowGuy : t < 30.5 ? baker : mayor;
    lieInBed(who, 'awake'); who.neck.rotation.z = 0;
    if (who === pillowGuy) pillowGuyPillow.visible = false;
    barbell.visible = false; return;
  }
  // --- KNOCK, THE PLEA, THE ONE HUSS, FALLING ASLEEP ------------------------------------
  if (T(31.35, 41.95)) {
    atHome(true);
    // grandma walks to the garage with a candle, knocks, pleads, then sleeps where she stands
    candle.visible = true; candleLight.intensity = 9 + Math.sin(t * 23) * 1.5 + Math.sin(t * 37) * 1;
    flame.scale.set(1, 1.8 + 0.25 * Math.sin(t * 31), 1);
    const wk = clamp((t - 31.4) / 2.1), from = V(1.8, 0, -30.2);
    const gp = from.clone().lerp(GRAN_DOOR, ease.out(wk));
    place(grandma, gp, t < 33.4 ? yawTo(from, GRAN_DOOR) : Math.PI);
    const step = wk < 1 ? Math.sin(t * 9) * 0.35 : 0;
    grandma.legs[0].rotation.x = step; grandma.legs[1].rotation.x = -step;
    armPose(grandma, [-0.15 - (wk < 1 ? step * 0.5 : 0), 0, 0.1], [-1.25, 0, -0.15]);
    if (T(33.5, 34.3)) { const kk = EV.knocks.reduce((m, x) => (t >= x ? t - x : m), 9); armPose(grandma, [-1.9 + (kk < 0.12 ? 0.35 * Math.sin(kk / 0.12 * Math.PI) : 0), 0, 0.15], [-1.25, 0, -0.15]); }
    grandma.setFace(t >= 35.55 ? 'plead' : 'awake');
    if (isOut(grandma.root.position, t)) { grandma.setFace('sleep'); grandma.neck.rotation.x = 0.35; grandma.torso.rotation.x = 0.08; grandma.root.rotation.z = 0.06 * Math.sin(t * 2); }
    // hero inside the doorway
    place(hero, HERO_DOOR, 0);
    let hf = 'sad';
    if (t >= 35.55) hf = 'sad';
    if (t >= 37.75) hf = 'focus';
    if (t >= EV.hussC) hf = (t - EV.hussC) < 0.45 ? 'strain' : 'smug';
    hero.setFace(hf);
    if (T(37.75, EV.hussC)) { const kk = clamp((t - 37.75) / 0.75); hero.torso.scale.set(1 + 0.12 * kk, 1 + 0.06 * kk, 1 + 0.2 * kk); armPose(hero, [0.1, 0, 0.35 * kk], [0.1, 0, -0.35 * kk]); }
    if (T(EV.hussC, EV.hussC + 0.5)) armPose(hero, [-0.3, 0, 0.9], [-0.3, 0, -0.9]);
    if (t >= 41.3) armPose(hero, [-0.9, 0, 0.1], [-0.6, 0, -0.1]);
    barbell.position.set(0, 0.62, -40.6); barbell.rotation.set(0, Math.PI, 0); barbell.visible = true;
    return;
  }
  // --- EVERY NIGHT AT THREE: TOGETHER ------------------------------------------------
  if (T(41.95, 46.0)) {
    const town = TOWN();
    const h = lastHuss(t), hk = t - h, hit = t >= 44.0 && hk < 0.5;
    const up = hit ? (hk < 0.12 ? ease.out(hk / 0.12) : 1 - ease.io(clamp((hk - 0.12) / 0.36))) : 0;
    town.forEach((c, i) => {
      place(c, FORMATION[i], 0); c.pillow && (c.pillow.visible = true);
      const a = lerp(-1.05, -3.0, up); armPose(c, [a, 0, 0.32 - up * 0.2], [a, 0, -0.32 + up * 0.2]);
      c.root.position.y = -0.12 * up; c.legs.forEach(l => (l.rotation.x = 0)); c.torso.position.y = 0.92;
      c.setFace(hit && hk < 0.3 ? 'strain' : 'smug');
    });
    pillowGuyPillow.visible = true;
    // grandma's pillow is her candle (she kept it)
    place(hero, V(0, 0, -11.2), 0);
    const press = hit ? up : 0.0;
    armPose(hero, [lerp(-1.5, -3.05, press), 0, 0.12], [lerp(-1.5, -3.05, press), 0, -0.12]);
    hero.setFace(hit && hk < 0.3 ? 'strain' : 'grin'); hero.root.scale.setScalar(1.04);
    holdBarbell(0);
    return;
  }
  // --- EVERYBODY SLEEPS (town empty, dark) ----------------------------------------------
  if (T(46.0, 47.45)) { barbell.visible = false; return; }
  // --- EXCEPT ME + the snore ---------------------------------------------------------
  barbell.visible = false;
  if (T(48.3, 49.0)) {  // grandma's house shaking
    const sn = Math.max(0, Math.sin((t - EV.snores[0]) * Math.PI / 0.8));
    grandmaH.g.scale.set(1 + 0.025 * sn * Math.sin(t * 70), 1 + 0.05 * sn, 1 + 0.025 * sn * Math.sin(t * 61));
    return;
  }
  lieInBed(hero, 'awake');
  hero.neck.rotation.z = 0;
  for (const sn of EV.snores) if (T(sn, sn + 0.8)) { const k = Math.sin((t - sn) * Math.PI / 0.8); bedroom.frame.position.y = 2.15 + 0.06 * k * Math.abs(Math.sin(t * 40)); bedroom.frame.rotation.z = 0.12 * k * Math.sin(t * 25); hero.setFace(Math.floor(t * 8) % 2 ? 'twitch' : 'awake'); }
}

window.setFrame = setFrame;
window.SHOTS = SHOTS.map(s => s.t0);
setFrame(0);
window.READY = true;
