import {serve,context,page,sleep} from './h.mjs';
const [file,w,h,tag]=[process.argv[2],+process.argv[3]||1280,+process.argv[4]||800,process.argv[5]||'d'];
const srv=await serve(()=>file);const ctx=await context({w,h});const {pg,errs}=await page(ctx,srv);
const ev=(f,a)=>pg.evaluate(f,a);const shot=n=>pg.screenshot({path:`t14_${tag}_${n}.png`});const R={};
await ev(()=>{__coasterDebug.v80.v10.ty.fresh('career',60000)});await sleep(4500);
R.v=await ev(()=>!!window.__coasterDebug.v1140);
// paths: entrance up and a branch; a carousel on the path, a burger bar far away with no path
R.p=await ev(()=>{const T=__coasterDebug.v80.v10.ty;return [T.path(24,46,24,36),T.path(24,40,30,40)]});
R.car=await ev(()=>__coasterDebug.v80.v10.ty.build('carousel',26,36));
R.bur=await ev(()=>__coasterDebug.v80.v10.ty.build('burger',20,32));
R.route=await ev(id=>__coasterDebug.v1140.route(id),R.bur.id);
// open its card and press Connect
await ev(id=>{__coasterDebug.v80.v10.ty.sel(id)},R.bur.id);await sleep(700);
R.cardBtn=await ev(()=>{const b=document.querySelector('#tyCard [data-ty="link1140"]');return b?b.textContent:null});
await shot('1card');
const m0=await ev(()=>__coasterDebug.v80.v10.ty.state().money);
await ev(()=>document.querySelector('#tyCard [data-ty="link1140"]').click());await sleep(700);
R.afterLink=await ev(id=>({linked:!!__coasterDebug.v80.v10.ty.obj(id).linked||null,undo:__coasterDebug.v1140.undoTop(),btn:!!document.querySelector('#tyCard [data-ty="link1140"]')}),R.bur.id);
R.obj=await ev(id=>{const o=__coasterDebug.v80.v10.ty.obj(id);return o},R.bur.id);
R.spent=m0-await ev(()=>__coasterDebug.v80.v10.ty.state().money);
await shot('2linked');
// needs map
await ev(()=>{__coasterDebug.v80.v10.ty.sel(null)});
await ev(()=>document.querySelector('#tyMap1140').click());await sleep(900);
R.map=await ev(()=>({panel:!document.querySelector('#nm1140').hidden,txt:document.querySelector('#nm1140').innerText.slice(0,300),m:__coasterDebug.v1140.map('wc')}));
await sleep(700);await shot('3map');
await ev(()=>document.querySelector('[data-ty="map1140l"][data-v="food"]').click());await sleep(700);
R.mapFood=await ev(()=>document.querySelector('#nm1140 .nmL').textContent);
await ev(()=>document.querySelector('[data-ty="map1140l"][data-v="wc"]').click());await sleep(700);
const fix=await ev(()=>{const b=document.querySelector('[data-ty="map1140fix"]');if(!b)return null;b.click();return b.textContent});await sleep(800);
R.fix={fix,tool:await ev(()=>__coasterDebug.v1140.state().tool),tray:await ev(()=>!document.querySelector('#tyPlace').hidden)};
await shot('4fix');
await ev(()=>document.querySelector('#tyBar [data-ty="cat"][data-v="deco"]')&&null);
await ev(()=>{const b=document.querySelector('[data-ty="map1140"]');b.click()});await sleep(300);
await ev(()=>{const k=new KeyboardEvent('keydown',{key:'Escape'});dispatchEvent(k)});await sleep(300);
// brush
await ev(()=>document.querySelector('#tyBar [data-ty="cat"][data-v="deco"]').click());await sleep(700);
await shot('5deco');
R.decoCards=await ev(()=>[...document.querySelectorAll('#tyTray .tyIt')].slice(0,6).map(b=>b.dataset.ty+':'+(b.dataset.v||'')+':'+b.textContent.slice(0,30)));
R.prem=await ev(()=>[...document.querySelectorAll('#tyTray .prIt')].map(b=>b.dataset.v+':'+b.querySelector('em').textContent));
await ev(()=>document.querySelector('#tyTray [data-ty="brush1140"]').click());await sleep(600);
R.brushBar=await ev(()=>({bar:!document.querySelector('#tb1140').hidden,tray:document.querySelector('#tyTray').hidden,txt:document.querySelector('#tb1140').innerText.slice(0,200)}));
await shot('6brush');
const n0=await ev(()=>__coasterDebug.v80.v10.ty.objs().length);
R.brush=await ev(()=>__coasterDebug.v1140.brush(14,40,'forest',2,true));
const n1=await ev(()=>__coasterDebug.v80.v10.ty.objs().length);
R.brushUndo=await ev(()=>__coasterDebug.v1140.undoTop());
// real drag with the mouse
await ev(()=>__coasterDebug.v80.v10.ty.cam((12-24+.5)*4,(42-24+.5)*4,44,1.25,0));await sleep(900);const [cx,cy]=[w*.5-70,h*.5];await pg.mouse.move(cx,cy);await pg.mouse.down();for(let k=1;k<=12;k++){await pg.mouse.move(cx+k*14,cy+k*3);await sleep(30)}await pg.mouse.up();await sleep(600);
const n2=await ev(()=>__coasterDebug.v80.v10.ty.objs().length);
R.drag={n0,n1,n2,top:await ev(()=>__coasterDebug.v1140.undoTop())};
await shot('7brushed');
await ev(()=>document.querySelector('#ty10 [data-ty="undo"]').click());await sleep(400);
const n3=await ev(()=>__coasterDebug.v80.v10.ty.objs().length);
await ev(()=>document.querySelector('#ty10 [data-ty="undo"]').click());await sleep(400);
const n4=await ev(()=>__coasterDebug.v80.v10.ty.objs().length);R.undo={n3,n4};
await ev(()=>document.querySelector('#tb1140 [data-ty="tb1140done"]').click());await sleep(400);
// quick builds tray
await ev(()=>document.querySelector('#tyBar [data-ty="cat"][data-v="shop"]').click());await sleep(600);
await ev(()=>document.querySelector('#tyTray [data-ty="cat"][data-v="sets1140"]').click());await sleep(600);
R.sets=await ev(()=>[...document.querySelectorAll('#tyTray .qbIt')].map(b=>b.dataset.v+':'+b.querySelector('em').textContent));
await shot('8sets');
await ev(()=>document.querySelector('#tyTray [data-ty="qb1140"][data-v="snack"]').click());await sleep(600);
await shot('9qbghost');
// a snack stop whose path continues the branch: branch ends at (30,40); snack path column x=center -> put centre at (31,40)? rows run north, so turn it 1
R.qbInfo=await ev(()=>[0,1,2,3].map(r=>__coasterDebug.v1140.qbInfo('snack',31,40,r)));
const m1=await ev(()=>__coasterDebug.v80.v10.ty.state().money);
R.qb=await ev(()=>__coasterDebug.v1140.qb('snack',31,40,1));
R.qbAfter={n:await ev(()=>__coasterDebug.v80.v10.ty.objs().length),spent:m1-await ev(()=>__coasterDebug.v80.v10.ty.state().money),top:await ev(()=>__coasterDebug.v1140.undoTop()),linked:await ev(()=>__coasterDebug.v80.v10.ty.objs().filter(o=>['burger','drinks'].includes(o.k)).map(o=>o.k+':'+o.linked+':'+o.r))};
await sleep(800);await shot('10qbbuilt');
R.qb2=await ev(()=>__coasterDebug.v1140.qb('court',18,36,0));
R.plaza=await ev(()=>__coasterDebug.v1140.qbInfo('plaza',30,28,0));
await ev(()=>{const b=document.querySelector('#tb1140 [data-ty="tb1140done"]');if(b)b.click()});await sleep(400);
// coin shop tab
await ev(()=>document.querySelector('#tyBar [data-ty="cat"][data-v="deco"]').click());await sleep(500);
await ev(()=>{const b=document.querySelector('#tyTray .prIt');if(b)b.click()});await sleep(900);
R.shop=await ev(()=>{const el=document.querySelector('#shop1130');return el?{open:!el.hidden,txt:el.innerText.slice(0,400)}:null});
await shot('11shop');
R.state=await ev(()=>__coasterDebug.v1140.state());
R.errs=errs;console.log(JSON.stringify(R,null,1));process.exit(0);
