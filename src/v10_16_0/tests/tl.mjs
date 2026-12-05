import { serve, context, page, sleep } from './h.mjs';
const [file,w,h,tag]=[process.argv[2],+(process.argv[3]||1366),+(process.argv[4]||768),process.argv[5]||'d'];
const srv=await serve(()=>file);const ctx=await context({w,h});const {pg,errs}=await page(ctx,srv);
const ev=(f,a)=>pg.evaluate(f,a);const shot=async n=>{try{await pg.screenshot({path:`shots/tl_${tag}_${n}.png`,timeout:120000})}catch(e){console.log('shot fail',n)}};
const out={};
await ev(()=>document.querySelector('[data-go="build"]').click());await sleep(5000);
await pg.keyboard.press('Escape');await sleep(600);
out.btn=await ev(()=>!!document.querySelector('#b8Top [data-lsb1160]'));
await ev(()=>document.querySelector('#b8Top [data-lsb1160]').click());await sleep(800);await shot('list');
out.list=await ev(()=>__coasterDebug.v80.v10.lessons.list());
out.search=await ev(()=>({loop:__coasterDebug.v80.v10.lessons.search('loop'),brake:__coasterDebug.v80.v10.lessons.search('brake'),none:__coasterDebug.v80.v10.lessons.search('zzz')}));
out.runs=[];
for(const L of out.list){
  await ev(id=>document.querySelector(`#lsL1160 [data-lsl1160="${id}"]`)?document.querySelector(`#lsL1160 [data-lsl1160="${id}"]`).click():__coasterDebug.v80.v10.lessons.start(id),L.id);await sleep(2500);
  const r={id:L.id,s0:await ev(()=>__coasterDebug.v80.v10.lessons.state())};
  await ev(()=>{const b=document.querySelector('#ls1160 [data-ls1160="show"]');if(b)b.click()});await sleep(1200);
  r.show=await ev(()=>__coasterDebug.v80.v10.lessons.state());if(L.id==='family'||L.id==='launch')await shot('show_'+L.id);
  // first piece: place it from the library the normal way (click the glowing button, then Place)
  r.libAdd=await ev(()=>{const b=document.querySelector('.ls1160hl');if(!b)return 'nohl';b.click();return 'clicked'});await sleep(1200);
  r.pv=await ev(()=>__coasterDebug.v80.bld.state().pv);await ev(()=>__coasterDebug.v80.bld.apply());await sleep(800);
  r.afterLib=await ev(()=>__coasterDebug.v80.v10.lessons.state());
  for(let k=0;k<12;k++){const s=await ev(()=>__coasterDebug.v80.v10.lessons.state());if(!s.on)break;const isRide=await ev(()=>document.querySelector('#ls1160').dataset.step==='_ride');
    if(isRide){r.preRide=s;await shot('ride_'+L.id);await ev(()=>{const b=document.querySelector('#ls1160 [data-ls1160="show"]')||document.querySelector('#ls1160 [data-ls1160="reset"]');b.click()});await sleep(3500);continue}
    const fix=await ev(()=>!!document.querySelector('#ls1160 [data-ls1160="reset"]'));if(fix){r.fixed=1;await ev(()=>document.querySelector('#ls1160 [data-ls1160="reset"]').click());await sleep(1500);continue}
    await ev(()=>document.querySelector('#ls1160 [data-ls1160="do"]').click());await sleep(1200)}
  r.end=await ev(()=>({st:__coasterDebug.v80.v10.lessons.state(),done:__coasterDebug.v80.v10.lessons.done(),mode:__coasterDebug.v80.bld.state().mode,issues:(()=>{try{return __coasterDebug.v80.bld.issues().length}catch(e){return 'x'}})()}));
  await shot('end_'+L.id);
  await ev(()=>{try{__coasterDebug.v80.bld.build()}catch(e){}});await sleep(1500);
  await ev(()=>document.querySelector('#b8Top [data-lsb1160]')&&document.querySelector('#b8Top [data-lsb1160]').click());await sleep(800);
  out.runs.push(r)}
// search box in the library
await pg.keyboard.press('Escape');await sleep(300);
out.sr=await ev(async()=>{const B=__coasterDebug.v80.bld;const i=document.querySelector('.sr1160 input');if(!i){document.querySelector('[data-b8="lib"],[data-b8="libOpen"]')&&document.querySelector('[data-b8="lib"],[data-b8="libOpen"]').click()}await new Promise(r=>setTimeout(r,600));const j=document.querySelector('.sr1160 input');if(!j)return 'nobox';j.value='helix';j.dispatchEvent(new Event('input'));await new Promise(r=>setTimeout(r,300));return [...document.querySelectorAll('.sr1160r .lb8 b')].map(b=>b.textContent)});
await sleep(500);await shot('search');
out.errs=errs;console.log(JSON.stringify(out,null,0));process.exit(0);
