import {serve,context,page,sleep} from './h.mjs';
const mode=process.argv[2];const R={};
if(mode==='quests'){
  // A: today, a brand-new player: the quest list must be the same as 10.13 (new quests join from tomorrow)
  for(const f of ['build14.html','build15.html']){const srv=await serve(()=>f);const ctx=await context({});const {pg,errs}=await page(ctx,srv);await sleep(1500);R[f]=await pg.evaluate(()=>__coasterDebug.v1130.quests());R[f+'E']=errs;await ctx.close();srv.close()}
  // B: Dec 5 for a player who had 10.14 since before: My Park quests show up and count
  const old=JSON.stringify({d:'2026-11-01',w:'2026-W44',nd:15,nw:15});
  const srv=await serve(()=>'build15.html');const ctx=await context({seed:{'coasterlab.v1140.since':JSON.stringify({d:'2026-11-01',w:'2026-W44',nd:18,nw:19}),'coasterlab.v1130.since':old}});
  await ctx.clock.setFixedTime(new Date('2026-12-05T12:00:00-05:00'));
  const {pg,errs}=await page(ctx,srv);await sleep(1500);
  R.dec5=await pg.evaluate(()=>__coasterDebug.v1130.quests());
  await pg.evaluate(()=>{const T=__coasterDebug.v80.v10.ty;T.fresh('career',60000)});await sleep(3000);
  await pg.evaluate(()=>{const T=__coasterDebug.v80.v10.ty;T.path(24,46,24,38);for(let k=0;k<4;k++)T.build('tree',20,34+k*2);T.build('burger',30,36)});await sleep(500);
  R.afterBuild=await pg.evaluate(()=>__coasterDebug.v80.v10.ty.objs().length+' '+__coasterDebug.v1130.quests().join(' | '));
  R.brush=await pg.evaluate(()=>__coasterDebug.v1140.brush(14,40,'garden',1,true));
  R.afterBrush=await pg.evaluate(()=>__coasterDebug.v1130.quests().join(' | '));
  R.errs=errs;
}
if(mode==='old'){
  // a park saved by 10.13 opens in 10.14 with everything in place
  let ls;{const srv=await serve(()=>'build14.html');const ctx=await context({});const {pg}=await page(ctx,srv);
    await pg.evaluate(()=>{const T=__coasterDebug.v80.v10.ty;T.fresh('career',40000);T.path(24,46,24,36);T.path(24,40,30,40);T.build('carousel',26,36);T.build('burger',23,42);T.build('tree',22,44);T.build('toilet',25,42);T.save&&T.save()});await sleep(1500);
    R.before=await pg.evaluate(()=>({n:__coasterDebug.v80.v10.ty.objs().length,s:__coasterDebug.v80.v10.ty.state().money}));await pg.evaluate(()=>__coasterDebug.v80.v10.ty.exit());await sleep(800);
    ls=await pg.evaluate(()=>{const o={};for(let k=0;k<localStorage.length;k++){const n=localStorage.key(k);o[n]=localStorage.getItem(n)}return o});await ctx.close();srv.close()}
  const srv=await serve(()=>'build15.html');const ctx=await context({seed:ls});const {pg,errs}=await page(ctx,srv);
  await pg.evaluate(()=>__coasterDebug.v80.v10.ty.open('career'));await sleep(4000);
  R.after=await pg.evaluate(()=>({n:__coasterDebug.v80.v10.ty.objs().length,s:__coasterDebug.v80.v10.ty.state().money,linked:__coasterDebug.v80.v10.ty.objs().map(o=>o.k)}));
  R.map=await pg.evaluate(()=>__coasterDebug.v1140.map('food').line);
  R.errs=errs;
}
console.log(JSON.stringify(R,null,1));process.exit(0);
