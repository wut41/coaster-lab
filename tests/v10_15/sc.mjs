import {serve,context,page,sleep} from './h.mjs';
const [file,tag,q]=[process.argv[2],process.argv[3]||'a',process.argv[4]||'high'];
const srv=await serve(()=>file);const ctx=await context({w:1280,h:800,seed:{'coasterlab.v7.quality':JSON.stringify(q),'coasterlab.v7.shadows':q==='high'?'true':'false'}});const {pg,errs}=await page(ctx,srv);
const ev=(f,a)=>pg.evaluate(f,a);const R={};
await ev(()=>{__coasterDebug.v80.v10.ty.fresh('sandbox',60000)});await sleep(4000);
R.b=await ev(()=>{const T=__coasterDebug.v80.v10.ty,o=[];o.push(T.path(24,46,24,26));o.push(T.path(16,36,32,36));
 const put=(k,i,j,r)=>o.push(k+':'+JSON.stringify(T.build(k,i,j,r)));
 put('burger',23,40,3);put('drinks',23,38,3);put('icecream',25,40,1);put('gifts',25,38,1);put('toilet',23,42,3);put('info',25,42,1);
 put('carousel',26,32,0);put('teacups',20,32,0);put('ferris',27,37,0);put('swing',17,37,0);
 put('tree',22,44);put('pine',26,44);put('bush',22,43);put('flowers',26,43);put('bench',23,37,3);put('bin',25,37,1);put('lamp',23,35);put('lamp',25,35);put('fountain',18,42);put('statue',29,43);put('palm',21,38);put('rock',27,41);put('flag',21,41);
 T.time(12*60);T.wx('sunny');return o});
await sleep(2500);
const views=process.env.VIEWS?JSON.parse(process.env.VIEWS):[[0,40,30,1.0,.6],[0,40,22,.7,2.3],[0,26,26,.85,-.5]];
for(let k=0;k<views.length;k++){const v=views[k];await ev(v=>__coasterDebug.v80.v10.ty.cam((24-24+.5)*4+v[0],(v[1]-24+.5)*4,v[2],v[3],v[4]),v);await sleep(1500);await pg.screenshot({path:`sc_${tag}_${k}.png`,timeout:120000})}
R.perf=await ev(()=>__coasterDebug.v80.v10.ty.perf());R.errs=errs;console.log(JSON.stringify(R));process.exit(0);
