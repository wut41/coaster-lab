import {serve,context,page,sleep} from './h.mjs';
const [file,tag,q,hol]=[process.argv[2],process.argv[3]||'a',process.argv[4]||'high',process.argv[5]||'off'];
const srv=await serve(()=>file);const ctx=await context({w:1280,h:800,seed:{'coasterlab.v7.quality':JSON.stringify(q),'coasterlab.v7.shadows':q==='high'?'true':'false','coasterlab.v108.hol':JSON.stringify(hol)}});const {pg,errs}=await page(ctx,srv);
const ev=(f,a)=>pg.evaluate(f,a);const R={};
await ev(()=>{__coasterDebug.v80.v10.ty.fresh('sandbox',60000)});await sleep(4000);
const rides=[['carousel',18,36],['teacups',22,36],['bumper',26,36],['ferris',30,36],['swing',18,31],['pirate',22,31],['drop',26,31]];
R.b=await ev(rides=>{const T=__coasterDebug.v80.v10.ty,o=[];o.push(T.path(16,40,34,40));o.push(T.path(24,46,24,40));
 for(const [k,i,j] of rides)o.push(k+':'+JSON.stringify(T.build(k,i,j,0)));
 o.push(JSON.stringify(T.build('tree',20,42)),JSON.stringify(T.build('bench',23,41,0)),JSON.stringify(T.build('flowers',25,41)),JSON.stringify(T.build('lamp',21,41)));
 T.time(12*60);T.wx('sunny');T.speed(1);if(__coasterDebug.v80.v10.v1160){__coasterDebug.v80.v10.v1160.spin(true)}return o},rides);
await sleep(3000);
const views=[[20,40,30,.75,.6],[24,34,16,.55,.4],[31,37,18,.45,.2],[20,32,16,.5,.3],[26,32,14,.45,.5],[24,42,10,.25,.1]];
for(let k=0;k<views.length;k++){const v=views[k];await ev(v=>__coasterDebug.v80.v10.ty.cam((v[0]-24+.5)*4,(v[1]-24+.5)*4,v[2],v[3],v[4]),v);await sleep(2500);await pg.screenshot({path:`shots/r_${tag}_${k}.png`,timeout:120000})}
R.perf=await ev(()=>__coasterDebug.v80.v10.ty.perf());R.v=await ev(()=>{const D=__coasterDebug.v80.v10.v1160;if(!D)return null;const m={};for(const k of ['carousel','teacups','bumper','ferris','swing','pirate','drop'])m[k]=D.model(k);return {st:D.state(),m}});R.errs=errs;console.log(JSON.stringify(R));process.exit(0);
