import {serve,context,page,sleep} from './h.mjs';
const [file,w,h,tag]=[process.argv[2],+process.argv[3]||1280,+process.argv[4]||800,process.argv[5]||'d'];
const srv=await serve(()=>file);const ctx=await context({w,h,mobile:w<700});const {pg,errs}=await page(ctx,srv);
const ev=(f,a)=>pg.evaluate(f,a);const shot=n=>pg.screenshot({path:`t15_${tag}_${n}.png`,timeout:120000});const R={log:[]};
const C=()=>ev(()=>__coasterDebug.v1150.coach());
const click=async sel=>{const ok=await ev(s=>{const e=document.querySelector(s);if(!e)return false;e.click();return true},sel);await sleep(450);return ok};
await ev(()=>{__coasterDebug.v80.v10.ty.fresh('career',60000)});await sleep(4500);
R.c0=await C();await shot('0start');
R.m0=await ev(()=>__coasterDebug.v80.v10.ty.state().money);
// follow the coach for a build step using only what it points at
async function buildStep(cat,key,name){
  const a=await C(); R.log.push(name+' start ring='+a.ring+' card='+(a.card||'').replace(/\n/g,' | ').slice(0,160));
  await click(`#tyBar [data-ty="cat"][data-v="${cat}"]`);const b=await C();R.log.push(name+' after cat ring='+b.ring+' '+(b.card||'').split('\n').slice(2,3).join(''));
  await click(`#tyTray [data-ty="pick"][data-v="${key}"]`);const c=await C();R.log.push(name+' after pick ring='+c.ring+' spot='+c.spot+' ghost='+JSON.stringify(await ev(()=>__coasterDebug.v1150.ghost())));
  const hasSpot=await click('#pc1150 [data-pc="spot"]');const d=await C();R.log.push(name+' used spot '+hasSpot+' ghost='+JSON.stringify(await ev(()=>__coasterDebug.v1150.ghost()))+' '+(d.card||'').split('\n').slice(2,3).join(''));
  return d;
}
await buildStep('flat','carousel','ride');await shot('1ghost');
R.built1=await click('#tyPlace [data-ty="build"]');await sleep(800);R.c1=await C();await shot('2built');
if(R.c1.n===1){ // connect step
  R.log.push('link card '+(R.c1.card||'').replace(/\n/g,' | ').slice(0,200));
  await click('#pc1150 [data-pc="selRide"]');await sleep(500);const c=await C();R.log.push('link after open ring='+c.ring);await shot('2b_link');
  await click('#tyCard [data-ty="link1140"]');await sleep(800);
}
R.c2=await C();
for(const [cat,key,nm] of [['shop','burger','food'],['shop','drinks','drink'],['shop','toilet','wc']]){await buildStep(cat,key,nm);await click('#tyPlace [data-ty="build"]');await sleep(700);R.log.push(nm+' -> n='+(await C()).n);}
await shot('3shops');
// facing: every shop's front tile should be a path
R.facing=await ev(()=>{const T=__coasterDebug.v80.v10.ty;return T.objs().filter(o=>['burger','drinks','toilet'].includes(o.k)).map(o=>({k:o.k,x:o.x,z:o.z,r:o.r,linked:!!T.obj(o.id).linked}))});
await buildStep('deco','tree','deco');for(let i=0;i<3;i++){await click('#tyPlace [data-ty="build"]');await click('#pc1150 [data-pc="spot"]')}
await ev(()=>{const T=__coasterDebug.v80.v10.ty;T.tool&&0});await sleep(400);
await ev(()=>document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'})));await sleep(500);
R.c3=await C();await shot('4deco');
// watch step: tap the speed button it points at
R.log.push('watch '+(R.c3.card||'').replace(/\n/g,' | ').slice(0,200)+' ring='+R.c3.ring);
await ev(()=>{const b=[...document.querySelectorAll('[data-ty="sp"][data-v="4"]')].find(e=>e.offsetParent)||document.querySelector('[data-ty="sp"][data-v="2"]');b&&b.click()});
for(let t=0;t<40;t++){await sleep(1500);const c=await C();if(c.n>=7||!c.on)break}
R.c4=await C();R.m1=await ev(()=>__coasterDebug.v80.v10.ty.state().money);await shot('5done');
// mistakes: a burger far from paths gets a fix tip after ~6 s
await click('#pc1150 [data-pc="done"]');
const far=await ev(()=>{const T=__coasterDebug.v80.v10.ty;for(const [i,j] of [[29,45],[19,45],[29,40],[19,40],[30,44],[18,44]]){const r=T.build('drinks',i,j,0);if(r.ok&&!r.linked)return r;if(r.ok)T.sel(null)}return {ok:false}});R.far=far;
for(let t=0;t<12;t++){await sleep(1000);const tp=await ev(()=>__coasterDebug.v1150.tip());if(tp){R.tip=tp;break}}
R.tipCard=(await C());R.under=await ev(()=>[68,70,72,74,76].map(y=>document.elementsFromPoint(30,y).slice(0,3).map(e=>e.id+'.'+String(e.className).slice(0,30)).join(' > ')));await shot('6tip');
await click('#pc1150 [data-pc^="tip:link"]');await sleep(800);R.afterFix={tip:await ev(()=>__coasterDebug.v1150.tip()),linked:await ev(id=>{const o=__coasterDebug.v80.v10.ty.obj(id);return o?o.linked:'none'},far.id)};
// a build on land we don't own
await click('#tyBar [data-ty="cat"][data-v="shop"]');await click('#tyTray [data-ty="pick"][data-v="burger"]');
R.land=await ev(()=>__coasterDebug.v1150.tap(2,2));await sleep(500);await shot('7land');
R.landTip=await ev(()=>__coasterDebug.v1150.tip());
R.errs=errs;console.log(JSON.stringify(R,null,1));process.exit(0);
