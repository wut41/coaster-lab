import { serve, context, page, sleep } from './h.mjs';
const [file,w,h,q,tag]=[process.argv[2],+process.argv[3],+process.argv[4],process.argv[5],process.argv[6]];
const srv = await serve(() => file);
// old saves from earlier versions + a broken 10.11 save + a fresh streak with the auto popup ON (the default)
const seed={'coasterlab.v7.quality':JSON.stringify(q),'coasterlab.v10.streak':JSON.stringify({v:1,auto:true}),
 'coasterlab.v1110.rush':'{"rides":{"Looping Adventure":{"st":9,"b":-4,"cp":["x",3]},"__proto__":{"st":3}},"ms":{"10":1,"bad":1},"daily":{"d":"<img>"},"plays":"lots"}',
 'coasterlab.v7.progress':JSON.stringify({rides:{'Looping Adventure':{laps:3,best:18.2}},sec:{}}),
 'coasterlab.skipStart':'0','coasterlab.v1120.ghost':'{"__proto__":{"t":5,"s":[1,2,3,4,5,6]},"x":{"t":"<b>","s":"no"},"Looping Adventure":{"t":-3,"s":[]}}','coasterlab.v1120.coach':'{bad','coasterlab.v1120.ghostOn':'maybe'};
const ctx = await context({ w, h, seed });
const { pg, errs } = await page(ctx, srv);
await sleep(2500);
const out={};
out.rush0=await pg.evaluate(()=>JSON.stringify(window.__coasterDebug.rush.RUS));
await pg.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(b=>/Ride now/.test(b.textContent));b&&b.click()});
// ride a normal lap; the reward popup must not open while the train is out on the track
let popMid=0,popStation=0;
for(let i=0;i<70;i++){await sleep(1000);const r=await pg.evaluate(()=>{const e=document.getElementById('stk10');const open=!!(e&&!e.hidden&&e.offsetParent!==null);const d=window.__coasterDebug.rush.env();return{open,s:d.s,L:d.L,BR:d.BR}});
 if(r.open){if(r.s>8&&r.s<r.L-r.BR)popMid++;else popStation++;if(popStation)break}}
out.popMid=popMid;out.popStation=popStation;
try{await pg.screenshot({path:`/home/user/work/rg_${tag}_ride.png`,timeout:120000})}catch(e){console.log("shot1 timeout")}
await pg.evaluate(()=>{const b=[...document.querySelectorAll('#stk10 button')].find(b=>/Claim|Later|Close|✕/.test(b.textContent));b&&b.click()});
await sleep(800);
out.perf=await pg.evaluate(async()=>{const D=window.__coasterDebug;const t0=performance.now();let f=0;await new Promise(r=>{const st=()=>{f++;if(performance.now()-t0<8000)requestAnimationFrame(st);else r()};requestAnimationFrame(st)});
 return{fps:+(f/8).toFixed(1),calls:D.v72.calls&&D.v72.calls(),tris:D.v72.tris&&D.v72.tris(),lr:D.v1110.lr(),q:D.v7&&D.v7.q&&D.v7.q()}});
out.rushBtn=await pg.evaluate(()=>{const b=document.querySelector('#ru1110Go');return b?{vis:!!b.offsetParent,r:b.getBoundingClientRect().toJSON()}:null});
try{await pg.screenshot({path:`/home/user/work/rg_${tag}_hud.png`,timeout:120000})}catch(e){console.log("shot2 timeout")}
console.log(JSON.stringify(out,null,1));console.log('ERRS',errs.join('\n'));process.exit(0);
