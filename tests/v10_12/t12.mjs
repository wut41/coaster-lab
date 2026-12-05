// 10.12 checks: Quick start + generator, coach, Rush your coaster + ghost, My Park goal tracker
import { serve, context, page, sleep } from './h.mjs';
const [w,h,part,tag]=[+process.argv[2],+process.argv[3],process.argv[4],process.argv[5]||'x'];
const srv=await serve(()=>process.env.F||'build.html');const ctx=await context({w,h});const {pg,errs}=await page(ctx,srv);
const ev=(f,a)=>pg.evaluate(f,a);const shot=async n=>{try{await pg.screenshot({path:`t12_${tag}_${n}.png`,timeout:120000})}catch(e){console.log('shot fail',n)}};
const out={};
if(part==='build'){
  await ev(()=>document.querySelector('[data-go="build"]').click());await sleep(5000);
  out.qsBtn=await ev(()=>!!document.querySelector('#b8Top [data-qs1120]'));out.rushBtn=await ev(()=>!!document.querySelector('#b8Top [data-ru1120]'));
  await ev(()=>document.querySelector('#b8Top [data-qs1120]').click());await sleep(1500);await shot('qs');
  out.qs0=await ev(()=>__coasterDebug.v1120.qs());
  await ev(()=>{document.querySelector('#qs1120 [data-qs="sty"][data-v="family"]').click()});await ev(()=>document.querySelector('#qs1120 [data-qs="size"][data-v="s"]').click());
  const t0=Date.now();await ev(()=>document.querySelector('#qs1120 [data-qs="gen"]').click());
  while(Date.now()-t0<300000){const q=await ev(()=>__coasterDebug.v1120.qs());if(q.res>=1)break;await sleep(3000)}
  out.genMs=Date.now()-t0;await sleep(1500);await shot('qsres');out.qs1=await ev(()=>__coasterDebug.v1120.qs());
  const before=await ev(()=>JSON.stringify(__coasterDebug.v80.design?__coasterDebug.v80.design():null).length);
  await ev(()=>document.querySelector('#qs1120 [data-qs="use"]').click());await sleep(3000);
  out.coach1=await ev(()=>__coasterDebug.v1120.coach());await shot('coach');
  await ev(()=>{const b=document.querySelector('#co1120 [data-co1120="play"]');if(b)b.click()});await sleep(4000);
  out.coach2=await ev(()=>__coasterDebug.v1120.coach());await shot('play');
  await ev(()=>{const b=document.querySelector('#co1120 [data-co1120="rush"]')||document.querySelector('[data-ru1120]');b.click()});await sleep(3000);
  out.rush=await ev(()=>{const r=__coasterDebug.rush;return{on:r.RU.on,ride:r.RU.ride,key:r.key(),ph:r.RU.phase,b8hidden:getComputedStyle(document.getElementById('b8')).display}});await shot('rush');
  // coast to the finish (no input)
  let t1=Date.now();while(Date.now()-t1<400000){const p=await ev(()=>__coasterDebug.rush.RU.phase);if(p==='done')break;await sleep(2000)}
  await sleep(1500);out.res1=await ev(()=>{const r=__coasterDebug.rush;return{res:r.RU.res&&{t:r.RU.res.t,st:r.RU.res.st,coins:r.RU.res.coins,xp:r.RU.res.xp},gh:r.ghost(),saved:r.RUS.rides[r.key()],total:r.RUS.total,card:(document.querySelector('#ru1110R')||{}).textContent}});await shot('result');
  // retry: the ghost should race
  await ev(()=>document.querySelector('#ru1110R [data-rr="retry"]').click());await sleep(6000);
  out.gh2=await ev(()=>__coasterDebug.rush.ghost());await sleep(8000);out.gh3=await ev(()=>__coasterDebug.rush.ghost());await shot('ghost');
  await ev(()=>document.querySelector('#ru1110 [data-ru="ghost"]').click());await sleep(800);out.ghOff=await ev(()=>__coasterDebug.rush.ghost());
  await ev(()=>document.querySelector('#ru1110 [data-ru="ghost"]').click());
  await ev(()=>document.querySelector('#ru1110 [data-ru="exit"]').click());await sleep(2500);
  out.after=await ev(()=>({ru:__coasterDebug.rush.RU.on,b8:!document.getElementById('b8').hidden,cls:document.body.className}));await shot('after');
}
if(part==='park'){
  await ev(()=>{__coasterDebug.v80.v10.ty.fresh('career')});await sleep(5000);
  out.p0=await ev(()=>__coasterDebug.v1120.pg());await shot('p0');
  out.tut=await ev(()=>getComputedStyle(document.getElementById('tyTut')).display);
  await ev(()=>document.querySelector('#pg1120 [data-pg^="cat:"]').click());await sleep(1500);out.cat=await ev(()=>__coasterDebug.v80.v10.ty.ui().cat);await shot('p1');
  await ev(()=>document.querySelector('#tyBar [data-ty="cat"][data-v="flat"]').click());await sleep(500);
  await ev(()=>{__coasterDebug.v80.v10.ty.set({goals:{g1:1,g2:1}})});await sleep(1500);out.p2=await ev(()=>__coasterDebug.v1120.pg());await shot('p2');
  await ev(()=>document.querySelector('#pg1120 [data-pg="min"]').click());await sleep(800);out.min=await ev(()=>__coasterDebug.v1120.pg());await shot('p3');
  await ev(()=>document.querySelector('#pg1120 [data-pg="min"]').click());
  await ev(()=>{const g={};for(let i=1;i<=14;i++)g['g'+i]=1;__coasterDebug.v80.v10.ty.set({goals:g})});await sleep(1200);out.all=await ev(()=>__coasterDebug.v1120.pg());
  await ev(()=>{__coasterDebug.v80.v10.ty.fresh('sandbox')});await sleep(3000);out.sb=await ev(()=>__coasterDebug.v1120.pg());
}
console.log(JSON.stringify(out,null,1));console.log('errs',errs);await ctx.close();srv.close();process.exit(0)
