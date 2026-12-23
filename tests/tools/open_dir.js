// Opens a build that is a folder (index.html + files) in headless Chromium, with every outside host blocked.
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
module.exports=async function open(dir,{hash='',w=1280,h=800,mobile=false,init=null}={}){
 dir=path.resolve(dir);const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png'};
 const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(dir,p);if(!f.startsWith(dir+path.sep)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));const port=srv.address().port;
 const browser=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 const ctx=await browser.newContext({viewport:{width:w,height:h},isMobile:mobile,hasTouch:mobile});const errors=[],warns=[];
 await ctx.route('**/*',r=>{const u=r.request().url();return u.startsWith('http://127.0.0.1:'+port)?r.continue():r.abort()});
 await ctx.addInitScript(()=>{window.__coasterTestHarness=true;try{for(const[k,v]of Object.entries({'coasterlab.v10.trailerSeen':'1','coasterlab.v10.streak':'{"auto":false}','coasterlab.skipStart':'1'}))localStorage.setItem(k,v)}catch(e){}});
 if(init)await ctx.addInitScript(init);
 const page=await ctx.newPage();page.on('console',m=>{if(m.type()==='error')errors.push(m.text());if(m.type()==='warning')warns.push(m.text())});page.on('pageerror',e=>errors.push('PAGEERROR '+(e.stack||e.message)));
 await page.goto('http://127.0.0.1:'+port+'/'+hash);await page.waitForFunction(()=>window.__booted===true,null,{timeout:180000});await page.waitForTimeout(1500);
 return{page,browser,errors,warns,close:async()=>{await browser.close();srv.close()}}}
