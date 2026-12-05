import { serve, context, page, sleep } from './h.mjs';
const [w,h,q,tag,mode]=[+process.argv[2]||1366,+process.argv[3]||768,process.argv[4]||'low',process.argv[5]||'d',process.argv[6]||'bot'];
const srv = await serve(() => '/home/user/work/build.html');
const ctx = await context({ w, h, seed: { 'coasterlab.v7.quality': JSON.stringify(q) } });
const { pg, errs } = await page(ctx, srv);
await sleep(1500);
await pg.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(b=>/Ride now/.test(b.textContent));b&&b.click()});
await sleep(1500);
await pg.evaluate(()=>document.querySelector('#ru1110Go').click());
await sleep(1200);
await pg.screenshot({path:`/home/user/work/rs_${tag}_menu.png`});
// race ride 0 (shortest)
await pg.evaluate(()=>{const b=document.querySelector('#ru1110M [data-ri="0"].ruCard');b.click()});
await sleep(700); await pg.screenshot({path:`/home/user/work/rs_${tag}_count.png`});
for(let i=0;i<40;i++){await sleep(500);if(await pg.evaluate(()=>window.__coasterDebug.rush.RU.phase==='run'))break}
// a test driver: holds Space (real key events) when below safe speed, ↓ when above
await pg.evaluate((mode)=>{const D=window.__coasterDebug.rush;let k='';const send=(key,t)=>dispatchEvent(new KeyboardEvent(t,{key,bubbles:true}));
 window.__drv=setInterval(()=>{const P_=D.RU.prof;if(!P_||D.RU.phase!=='run'){if(k){send(k,'keyup');k=''}return}const st=__coasterDebug.state?__coasterDebug.state():null;
  const i=D.idx(),vv=D.vel();let want=mode==='boost'?' ':vv<P_.va[i]-.4?' ':vv>P_.va[i]?'ArrowDown':'';if(want!==k){if(k)send(k,'keyup');if(want)send(want,'keydown');k=want}},30)},mode);
await sleep(4000); await pg.screenshot({path:`/home/user/work/rs_${tag}_run1.png`});
const playing1=await pg.evaluate(()=>window.__coasterDebug.rush.RU.phase+' t='+window.__coasterDebug.rush.RU.t.toFixed(2));console.log('mid',playing1);
await sleep(9000); await pg.screenshot({path:`/home/user/work/rs_${tag}_run2.png`});
for(let i=0;i<200;i++){await sleep(1000);if(await pg.evaluate(()=>!!(window.__coasterDebug.rush.RU.res)))break}
await sleep(1500); await pg.screenshot({path:`/home/user/work/rs_${tag}_result.png`});
console.log(await pg.evaluate(()=>JSON.stringify({res:window.__coasterDebug.rush.RU.res,par:window.__coasterDebug.rush.RU.prof.par,save:localStorage.getItem('coasterlab.v1110.rush'),coins:window.__coasterDebug.v72&&window.__coasterDebug.v72.prog?1:0})));
console.log('ERRS', errs.join('\n'));process.exit(0);
