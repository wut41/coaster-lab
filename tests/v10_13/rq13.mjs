// 10.13: Rush quests count, and Rush won't start inside My Park
import { serve, context, page, sleep } from './h.mjs';
const srv=await serve(()=>'/home/user/work/build13.html');
const old={d:'2000-01-01',w:'2000-W01',nd:15,nw:15};
const ctx=await context({w:1366,h:768,seed:{'coasterlab.v1130.since':JSON.stringify(old)}});const {pg,errs}=await page(ctx,srv);
const ev=(f,a)=>pg.evaluate(f,a);await sleep(2000);const out={};
out.q0=await ev(()=>__coasterDebug.v1130.quests());
await ev(()=>{try{closeStart()}catch(e){};__coasterDebug.rush.start(0)});await sleep(1500);
let t=Date.now();while(Date.now()-t<300000){const p=await ev(()=>__coasterDebug.rush.RU.phase);if(p==='done')break;await sleep(2000)}
await sleep(1500);out.res=await ev(()=>{const r=__coasterDebug.rush.RU.res;return r&&{t:r.t,st:r.st}});
out.q1=await ev(()=>__coasterDebug.v1130.quests());
await ev(()=>__coasterDebug.rush.leave());await sleep(1500);
await ev(()=>__coasterDebug.v80.v10.ty.fresh('sandbox'));await sleep(4000);
out.inPark=await ev(()=>{const before=__coasterDebug.rush.RU.on;__coasterDebug.rush.start(0);return{before,after:__coasterDebug.rush.RU.on,ty:window.__ty1130()}});
console.log(JSON.stringify(out,null,1));console.log('errs',errs);await ctx.close();srv.close();process.exit(0)
