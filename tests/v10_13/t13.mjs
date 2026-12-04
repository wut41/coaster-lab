// 10.13 checks: home panel, Coin Shop (buy, use, level gate), quests + bonus chest, reload keeps it
import { serve, context, page, sleep } from './h.mjs';
const [w,h,tag]=[+process.argv[2],+process.argv[3],process.argv[4]||'x'];
const srv=await serve(()=>process.env.F||'build13.html');const ctx=await context({w,h});let {pg,errs}=await page(ctx,srv);
const ev=(f,a)=>pg.evaluate(f,a);const shot=async n=>{try{await pg.screenshot({path:`t13_${tag}_${n}.png`,timeout:120000})}catch(e){console.log('shot fail',n)}};
const out={};const D=()=>ev(()=>__coasterDebug.v1130.state());
await sleep(2500);
out.ver=await ev(()=>__coasterDebug.version);
out.panel0=await ev(()=>{const e=document.getElementById('hp1130');if(!e)return null;const r=e.getBoundingClientRect();return{txt:e.textContent.slice(0,300),r:[r.x|0,r.y|0,r.width|0,r.height|0],parent:e.parentElement.id||e.parentElement.className}});
out.rows=await ev(()=>__coasterDebug.v1130.rows().length);out.deals=await ev(()=>__coasterDebug.v1130.deals().map(d=>d.row[0]+'@'+d.price));
await shot('home0');
// level gate: level 1 can't buy candy (need 2)
await ev(()=>__coasterDebug.v1130.give(300,0));out.gate=await ev(()=>__coasterDebug.v1130.buy('skin:candy'));
await ev(()=>__coasterDebug.v1130.give(20000,5000));await sleep(1300);out.s1=await D();await shot('home1');
await ev(()=>document.querySelector('#hp1130 [data-hp="shop"]').click());await sleep(600);await shot('shop_deals');
await ev(()=>document.querySelector('#shop1130 [data-sh="tab"][data-v="trains"]').click());await sleep(300);await shot('shop_trains');
await ev(()=>document.querySelector('#shop1130 [data-sh="buy"][data-v="skin:candy"]').click());await sleep(200);
out.confirm=await ev(()=>!!document.querySelector('#shop1130 [data-sh="yes"][data-v="skin:candy"]'));
await ev(()=>document.querySelector('#shop1130 [data-sh="yes"][data-v="skin:candy"]').click());await sleep(400);
await ev(()=>document.querySelector('#shop1130 [data-sh="use"][data-v="skin:candy"]').click());await sleep(800);out.s2=await D();await shot('shop_bought');
out.trainBody=await ev(()=>{try{return __coasterDebug.v72&&__coasterDebug.v72.train?__coasterDebug.v72.train():null}catch(e){return String(e)}});
await ev(()=>document.querySelector('#shop1130 [data-sh="tab"][data-v="rush"]').click());await sleep(200);
await ev(()=>{document.querySelector('#shop1130 [data-sh="buy"][data-v="ghost:gold"]').click()});await sleep(100);await ev(()=>document.querySelector('#shop1130 [data-sh="yes"]').click());await sleep(100);
await ev(()=>document.querySelector('#shop1130 [data-sh="use"][data-v="ghost:gold"]').click());
await ev(()=>document.querySelector('#shop1130 [data-sh="tab"][data-v="titles"]').click());await sleep(200);
await ev(()=>{document.querySelector('#shop1130 [data-sh="buy"][data-v="title:saver"]').click()});await sleep(100);await ev(()=>document.querySelector('#shop1130 [data-sh="yes"]').click());await sleep(100);
await ev(()=>document.querySelector('#shop1130 [data-sh="use"][data-v="title:saver"]').click());await sleep(300);await shot('shop_titles');
out.s3=await D();
await pg.keyboard.press('Escape');await sleep(400);out.shopHidden=await ev(()=>document.getElementById('shop1130').hidden);
// quests: finish today's three, claim them from the home panel, open the chest
await ev(()=>__coasterDebug.v1130.finishDailies());await sleep(1300);await shot('home_claim');
const c0=(await D()).coins;
for(let i=0;i<3;i++){await ev(()=>{const b=document.querySelector('#hp1130 [data-hp="claim"]');if(b)b.click()});await sleep(300)}
out.chest=await ev(()=>__coasterDebug.v1130.chest());await shot('home_chest');
await ev(()=>{const b=document.querySelector('#hp1130 [data-hp="chest"]');if(b)b.click()});await sleep(1300);
out.s4=await D();out.gained=out.s4.coins-c0;out.chest2=await ev(()=>__coasterDebug.v1130.chest());await shot('home_done');
// the ⭐ Challenges window gets a shop button
await ev(()=>document.querySelector('#hp1130 [data-hp="all"]').click());await sleep(800);out.chBtn=await ev(()=>!!document.querySelector('#ov7 [data-shop1130]'));await shot('challenges');
// reload: it all stays
await pg.reload();await sleep(6000);out.s5=await D();out.titleOk=await ev(()=>document.getElementById('hp1130')&&document.getElementById('hp1130').textContent.includes('Coin Collector'));
console.log(JSON.stringify(out,null,1));console.log('errs',errs);await ctx.close();srv.close();process.exit(0)
