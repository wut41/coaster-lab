import {serve,context,page,sleep} from './h.mjs';
const srv=await serve(()=>'build14.html');const ctx=await context({w:1280,h:800});const {pg,errs}=await page(ctx,srv);const R={};
await pg.evaluate(()=>{__coasterDebug.v1130.give(20000,999999)});
R.buy=await pg.evaluate(()=>['ty:gfount','ty:neon','ty:rainbow','ty:trophy','ty:crystal'].map(id=>__coasterDebug.v1130.buy(id)));
await pg.evaluate(()=>{__coasterDebug.v80.v10.ty.fresh('career',60000)});await sleep(4000);
R.b=await pg.evaluate(()=>{const T=__coasterDebug.v80.v10.ty;T.time(780);return ['gfount1140','neon1140','rainbow1140','trophy1140','crystal1140'].map((k,n)=>T.build(k,18+n*2,40))});
R.prem=await pg.evaluate(()=>__coasterDebug.v1140.prem());
await pg.evaluate(()=>__coasterDebug.v80.v10.ty.cam((22-24+.5)*4,(40-24+.5)*4,24,.45,0));await sleep(2500);
await pg.screenshot({path:'t14_d_prem.png'});
await pg.evaluate(()=>__coasterDebug.v80.v10.ty.time(1290));await sleep(2500);await pg.screenshot({path:'t14_d_prem_night.png'});
R.errs=errs;console.log(JSON.stringify(R));process.exit(0)
