// Compositor: cuts the filmed shots to the music's beat grid, adds titles, logo and end card, writes 1920x1080 JPEG frames.
//   node comp.js [from_frame] [to_frame]      env FR (footage dir) OUT (frames out)
const fs = require('fs'), path = require('path');
const { chromium } = require('/home/user/coaster-lab/tests/node_modules/playwright');
const FR = process.env.FR || path.join(__dirname, 'f720'), OUT = process.env.OUT || path.join(__dirname, 'comp');
const FONTS = path.join(__dirname, '..', 'fonts');
const cues = JSON.parse(fs.readFileSync(path.join(__dirname, 'cues.json')));
const SPB = cues.spb, FPS = 30, T = b => b * SPB, DUR = cues.duration;
const nFrames = s => { try { return fs.readdirSync(path.join(FR, s)).filter(f => f.endsWith('.jpg')).length } catch (e) { return 0 } };

// ---------------------------------------------------------------- the edit (beats)
const E = [];
const clip = (shot, b0, b1, o = {}) => E.push(Object.assign({ shot, b0, b1, in: 0, speed: 1, z0: 1.0, z1: 1.06 }, o));
clip('lift', 0, 6, { z0: 1.0, z1: 1.08 });
clip('hyper', 6, 22, { z0: 1.0, z1: 1.04 });
clip('loop', 22, 26, { in: 0.2 }); clip('talon', 26, 30, { in: 0.2 });
['comet', 'manta', 'night7', 'wolf'].forEach((s, k) => clip(s, 30 + 2 * k, 32 + 2 * k, { in: 0.1 }));
['w_rainbow', 'w_nebula', 'w_glacier', 'w_inferno', 'w_canyon', 'w_tidal', 'w_golden', 'w_hydra'].forEach((s, k) => clip(s, 38 + k, 39 + k, { in: 0.15 }));
clip('builder', 46, 54, { still: true, z0: 1.0, z1: 1.14 });
clip('sunset', 54, 62, { in: 0.1 });
clip('park', 62, 78, { z0: 1.0, z1: 1.1 });
clip('storm', 78, 82, { in: 0.1 }); clip('citynight', 82, 86, { in: 0.1 }); clip('moon', 86, 90, { in: 0.1 });
clip('crash', 90, 97, { in: 0.15 });
clip('crash', 97, 100, { freeze: true, z0: 1.06, z1: 1.18, gray: true });
clip('holiday', 100, 110, { in: 0.1 });
[['hyper', 4.4], ['loop', 1.1], ['talon', 1.2], ['w_rainbow', 0.2], ['crash', 2.4], ['park', 5], ['holiday', 3.2], ['sunset', 2.6],
 ['comet', 0.5], ['storm', 1.3], ['manta', 0.5], ['citynight', 1.3], ['w_nebula', 0.2], ['wolf', 0.5], ['moon', 1.3], ['hyper', 5.6]]
  .forEach(([s, i], k) => clip(s, 110 + k, 111 + k, { in: i, z0: 1.04, z1: 1.0 }));
clip('bg', 126, 142, { speed: 0.6, z0: 1.05, z1: 1.15, dim: 0.5, blur: 3 });
clip('sunset', 142, 200, { speed: 0.4, in: 0.5, z0: 1.1, z1: 1.2, dim: 0.62, blur: 6 });

// ---------------------------------------------------------------- titles (beats)
const X = [];
const txt = (b0, b1, lines, o = {}) => X.push(Object.assign({ b0, b1, lines, size: 118, y: 0.5 }, o));
txt(0.6, 5.6, ['WHAT GOES UP…'], { size: 96 });
txt(9, 13.9, ['…MUST COME DOWN.'], { size: 96 });
txt(22, 26, ['26 WILD', 'COASTERS'], { slam: true });
txt(38, 46, ['6 THEMED WORLDS'], { y: 0.8, size: 92 });
txt(46, 54, ['BUILD YOUR OWN', 'COASTERS'], { panel: true });
txt(54, 62, ['THEN RIDE THEM', 'IN 3D'], { slam: true });
txt(62, 70, ['RUN YOUR', 'OWN PARK'], { slam: true });
txt(70, 78, ['FULL OF LIVING', 'VISITORS'], { size: 96, y: 0.78 });
txt(78, 82, ['RIDE THROUGH', 'STORMS'], { slam: true });
txt(82, 86, ['UNDER THE', 'STARS'], { slam: true });
txt(86, 90, ['ON THE MOON'], { slam: true, sub: 'GRAVITY LAB · MOON TO JUPITER' });
txt(90, 94.6, ['OR TURN ON', 'DISASTER MODE…'], { size: 104, color: '#ff8a3d' });
txt(97.6, 100, ['OOPS.'], { size: 170 });
txt(100, 108, ['LET IT SNOW'], { slam: true, sub: 'HOLIDAY MODE · DEC 1 – JAN 6' });
[['RIDE.', 110], ['BUILD.', 114], ['CRASH.', 118], ['REPEAT.', 122]].forEach(([w, b]) => txt(b, b + 3.8, [w], { size: 190, slam: true }));
const HITS = [14, 46, 78, 82, 86, 94, 110, 114, 118, 122, 126, 142, 154];
const SHAKE = [[14, 1.0], [94, 1.4], [126, 0.6]];

function frameJob(f) {
  const t = f / FPS, b = t / SPB;
  const c = E.find(e => b >= e.b0 && b < e.b1) || E[E.length - 1];
  const n = nFrames(c.shot); let src = null;
  if (n) {
    let k = c.still ? 0 : c.freeze ? n - 1 : Math.floor((c.in + (t - T(c.b0)) * c.speed) * FPS);
    k = Math.max(0, Math.min(n - 1, k)); src = c.shot + '/' + String(k).padStart(4, '0') + '.jpg';
  }
  const u = (b - c.b0) / (c.b1 - c.b0);
  let flash = 0; for (const h of HITS) { const d = b - h; if (d >= 0 && d < 1.2) flash = Math.max(flash, (1 - d / 1.2) ** 2 * 0.85) }
  let shake = 0; for (const [h, a] of SHAKE) { const d = t - T(h); if (d >= 0 && d < 0.7) shake = Math.max(shake, a * (1 - d / 0.7) ** 2) }
  const titles = X.filter(x => b >= x.b0 && b < x.b1).map(x => Object.assign({}, x, { lt: t - T(x.b0), rem: T(x.b1) - t }));
  return { f, t, b, src, zoom: c.z0 + (c.z1 - c.z0) * u, dim: c.dim || 0, blur: c.blur || 0, gray: !!c.gray, flash, shake,
    bars: b < 14 ? 1 : b < 14.6 ? 1 - (b - 14) / 0.6 : 0, fadeIn: Math.min(1, t / 0.6), fadeOut: Math.min(1, Math.max(0, (DUR - t) / 1.6)),
    titles, logo: b >= 126 && b < 142 ? T(b) - T(126) + 0 : null, logoT: b >= 126 && b < 142 ? t - T(126) : null, endT: b >= 142 ? t - T(142) : null };
}

const PAGE = `<!doctype html><html><head><style>
@font-face{font-family:Exo;font-weight:900;font-style:italic;src:url(fonts/exo-2-latin-900-italic.woff2)}
@font-face{font-family:Exo;font-weight:800;font-style:normal;src:url(fonts/exo-2-latin-800-normal.woff2)}
@font-face{font-family:Nun;font-weight:800;src:url(fonts/nunito-sans-latin-800-normal.woff2)}
body{margin:0;background:#000}</style></head><body><canvas id=c width=1920 height=1080></canvas><script>
const C=document.getElementById('c'),g=C.getContext('2d'),W=1920,H=1080;
const ease=x=>1-Math.pow(1-Math.min(1,Math.max(0,x)),3), back=x=>{x=Math.min(1,Math.max(0,x));const c=1.9;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
function word(s,x,y,size,o={}){g.save();g.font=(o.w||'italic 900 ')+size+'px Exo';g.textAlign='center';g.textBaseline='middle';g.letterSpacing=(o.ls||2)+'px';
 if(o.grad){const m=g.measureText(s).width,gr=g.createLinearGradient(x-m/2,0,x+m/2,0);gr.addColorStop(0,'#3ee7ff');gr.addColorStop(.5,'#3d8bff');gr.addColorStop(1,'#a66bff');g.fillStyle=gr}else g.fillStyle=o.color||'#fff';
 g.shadowColor=o.glow||'rgba(40,140,255,.85)';g.shadowBlur=o.blur==null?28:o.blur;g.fillText(s,x,y);g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=8;g.shadowOffsetY=4;g.fillText(s,x,y);g.restore()}
function pill(s,x,y,size,bg,fg,a){g.save();g.globalAlpha=a;g.font='800 '+size+'px Exo';g.letterSpacing='6px';const m=g.measureText(s).width,w=m+size*1.6,h=size*1.9;
 g.fillStyle=bg;g.shadowColor=bg;g.shadowBlur=30;g.beginPath();g.roundRect(x-w/2,y-h/2,w,h,h/2);g.fill();g.shadowBlur=0;g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.fillText(s,x+3,y+2);g.restore()}
window.render=async(J,url)=>{
 g.setTransform(1,0,0,1,0,0);g.filter='none';g.globalAlpha=1;g.fillStyle='#000';g.fillRect(0,0,W,H);
 if(url){const im=new Image();im.src=url;await im.decode();const sx=(Math.random()-.5)*36*J.shake,sy=(Math.random()-.5)*36*J.shake,z=J.zoom;
  g.filter=(J.blur?'blur('+J.blur+'px) ':'')+(J.gray?'grayscale(.85) ':'')+'contrast(1.07) saturate(1.18)';
  g.drawImage(im,W/2-W*z/2+sx,H/2-H*z/2+sy,W*z,H*z);g.filter='none'}
 if(J.dim){g.fillStyle='rgba(4,10,24,'+J.dim+')';g.fillRect(0,0,W,H)}
 const v=g.createRadialGradient(W/2,H/2,H*.35,W/2,H/2,H*1.05);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.55)');g.fillStyle=v;g.fillRect(0,0,W,H);
 for(const x of J.titles){const a=Math.min(ease(x.lt/0.22),Math.min(1,x.rem/0.18));if(a<=0)continue;
  let s=x.size,sc=x.slam?1.35-0.35*ease(x.lt/0.2):1+0.04*Math.min(1,x.lt/2.5),y0=H*x.y-(x.lines.length-1)*s*0.55;
  g.save();g.globalAlpha=a;
  if(x.panel){g.fillStyle='rgba(6,14,32,.62)';g.fillRect(0,H*x.y-s*1.25,W,s*2.5)}
  g.translate(W/2,H/2);g.scale(sc,sc);g.translate(-W/2,-H/2);
  x.lines.forEach((l,i)=>word(l,W/2,y0+i*s*1.08,s,{color:x.color,grad:i===x.lines.length-1&&x.lines.length>1}));
  if(x.sub)word(x.sub,W/2,y0+x.lines.length*s*1.08+8,40,{w:'800 ',ls:8,blur:12});
  g.restore()}
 if(J.logoT!=null){const t=J.logoT,a=ease(t/0.5);g.save();g.globalAlpha=a;const s=1.25-0.25*back(t/0.7);g.translate(W/2,H*.44);g.scale(s,s);g.translate(-W/2,-H*.44);
  word('COASTER',W/2,H*.36,190,{ls:10});word('SANDBOX',W/2,H*.36+180,190,{grad:true,ls:10,glow:'rgba(120,110,255,.9)',blur:40});g.restore();
  if(t>0.9)pill('EARLY ACCESS BETA',W/2,H*.36+330,44,'#ff8a3d','#1a0d00',ease((t-0.9)/0.35));
  if(t>2.2){g.save();g.globalAlpha=ease((t-2.2)/0.5);word('RIDE IT · BUILD IT · RUN THE PARK',W/2,H*.36+440,40,{w:'800 ',ls:8,blur:10});g.restore()}}
 if(J.endT!=null){const t=J.endT;
  g.save();g.globalAlpha=ease(t/0.4);word('COASTER SANDBOX',W/2,H*.2,96,{ls:6});pill('EARLY ACCESS BETA',W/2,H*.2+100,32,'#ff8a3d','#1a0d00',1);g.restore();
  if(t>0.35){const a=ease((t-0.35)/0.4),s=1.2-0.2*back((t-0.35)/0.6);g.save();g.globalAlpha=a;g.translate(W/2,H*.5);g.scale(s,s);g.translate(-W/2,-H*.5);word('PLAY FREE NOW',W/2,H*.47,150);g.restore()}
  if(t>0.9){const a=ease((t-0.9)/0.4);g.save();g.globalAlpha=a;g.font='800 84px Exo';const m=g.measureText('coastersandbox.com').width+140;
   g.fillStyle='rgba(22,140,255,.95)';g.shadowColor='rgba(40,160,255,.9)';g.shadowBlur=40;g.beginPath();g.roundRect(W/2-m/2,H*.64-62,m,124,62);g.fill();g.restore();
   g.save();g.globalAlpha=a;word('coastersandbox.com',W/2,H*.64,84,{w:'800 ',ls:1,blur:0});g.restore()}
  if(t>1.6){g.save();g.globalAlpha=ease((t-1.6)/0.5);word('NO DOWNLOAD · RUNS IN YOUR BROWSER · PHONE OR COMPUTER',W/2,H*.78,36,{w:'800 ',ls:6,blur:10});g.restore()}}
 if(J.bars>0){const h=H*.11*J.bars;g.fillStyle='#000';g.fillRect(0,0,W,h);g.fillRect(0,H-h,W,h)}
 if(J.flash>0){g.fillStyle='rgba(255,255,255,'+J.flash+')';g.fillRect(0,0,W,H)}
 const fo=Math.min(J.fadeIn,J.fadeOut);if(fo<1){g.fillStyle='rgba(0,0,0,'+(1-fo)+')';g.fillRect(0,0,W,H)}
 return C.toDataURL('image/jpeg',.95)};
</script></body></html>`;

(async () => {
  const total = Math.floor(DUR * FPS), from = +process.argv[2] || 0, to = Math.min(total, +process.argv[3] || total);
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch(); const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.route('https://comp.test/**', r => {
    const u = new URL(r.request().url()).pathname.slice(1);
    if (u === '') return r.fulfill({ contentType: 'text/html; charset=utf-8', body: PAGE });
    if (u.startsWith('fonts/')) return r.fulfill({ contentType: 'font/woff2', body: fs.readFileSync(path.join(FONTS, u.slice(6))) });
    if (u.startsWith('f/')) return r.fulfill({ contentType: 'image/jpeg', body: fs.readFileSync(path.join(FR, u.slice(2))) });
    r.fulfill({ status: 404, body: '' });
  });
  await page.goto('https://comp.test/'); await page.evaluate(() => document.fonts.load('italic 900 40px Exo').then(() => document.fonts.load('800 40px Exo')));
  const t0 = Date.now();
  for (let f = from; f < to; f++) {
    const J = frameJob(f);
    const url = await page.evaluate(([J, u]) => window.render(J, u), [J, J.src ? 'https://comp.test/f/' + J.src : null]);
    fs.writeFileSync(path.join(OUT, String(f).padStart(5, '0') + '.jpg'), Buffer.from(url.split(',')[1], 'base64'));
    if (f % 300 === 0) console.log('frame', f, '/', total, ((Date.now() - t0) / 1000).toFixed(0) + 's');
  }
  await browser.close(); console.log('done', to - from, 'frames');
})();
