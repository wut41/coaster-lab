const fs=require('fs'),path=require('path');const {chromium}=require('/home/user/coaster-lab/tests/node_modules/playwright');
const F=path.join(__dirname,'..','fonts');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720}});
await p.route('https://t.test/**',r=>{const u=new URL(r.request().url()).pathname.slice(1);
 if(u==='')return r.fulfill({contentType:'text/html; charset=utf-8',body:`<style>@font-face{font-family:Exo;font-weight:900;font-style:italic;src:url(f/exo-2-latin-900-italic.woff2)}@font-face{font-family:Exo;font-weight:800;src:url(f/exo-2-latin-800-normal.woff2)}
body{margin:0;width:1280px;height:720px;background:url(bg.jpg) center/cover;font-family:Exo;overflow:hidden;position:relative}
.v{position:absolute;inset:0;background:linear-gradient(90deg,rgba(4,10,30,.85) 0%,rgba(4,10,30,.55) 45%,rgba(0,0,0,0) 75%)}
h1{position:absolute;left:48px;top:150px;margin:0;font:italic 900 128px/0.95 Exo;color:#fff;text-shadow:0 0 30px rgba(40,140,255,.9),0 6px 10px rgba(0,0,0,.6)}
h1 span{background:linear-gradient(90deg,#3ee7ff,#3d8bff,#a66bff);-webkit-background-clip:text;color:transparent;text-shadow:none;filter:drop-shadow(0 0 18px rgba(120,110,255,.9))}
.b{position:absolute;left:52px;top:440px;background:#ff8a3d;color:#1a0d00;font:800 40px Exo;letter-spacing:4px;padding:14px 30px;border-radius:40px;box-shadow:0 0 30px #ff8a3d}
.f{position:absolute;left:56px;top:540px;color:#fff;font:italic 900 56px Exo;text-shadow:0 4px 10px #000}</style>
<div class=v></div><h1>COASTER<br><span>SANDBOX</span></h1><div class=b>EARLY ACCESS BETA</div><div class=f>PLAY FREE ▶</div>`});
 if(u==='bg.jpg')return r.fulfill({contentType:'image/jpeg',body:fs.readFileSync(path.join(__dirname,'thumbbg.jpg'))});
 return r.fulfill({contentType:'font/woff2',body:fs.readFileSync(path.join(F,u.slice(2)))})});
await p.goto('https://t.test/');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(500);
await p.screenshot({path:'/home/user/coaster-lab/trailer/coaster_sandbox_thumbnail.jpg',type:'jpeg',quality:92});await b.close()})();
