// Coaster Lab 11.1 "Coaster Intelligence 3", driven through the real panel with clicks and typing.
//   COASTER_DIR=<unpacked build> node tests/t27_ci3.js <part>      (parts can run side by side, each about a minute or two)
//   1 questions, what-if, undo, follow-ups   2 keep a piece, Stop   3 big search   4 light search, odd tracks
//   5 comfort search, versions, tabs         6 the rest of the game: every ride loads and runs, Dream it
//   7 a small coaster stays small           8 airtime search
const open = require('./tools/open_dir'), DS = require('./fixtures/ci3_designs'), path = require('path');
const DIR = process.env.COASTER_DIR && path.resolve(process.env.COASTER_DIR), part = process.argv[2] || '1';
if (!DIR) { console.log('SKIP t27: set COASTER_DIR to an unpacked 11.1 build'); process.exit(0) }
let fails=0;const ok=(c,m,x='')=>{if(!c)fails++;console.log((c?'PASS ':'FAIL ')+m+(x!==''?'  ['+x+']':''))};
(async()=>{const o=await open(DIR,{init:"try{localStorage.setItem('coasterlab.v1120.qs','1')}catch(e){}"});const p=o.page;await p.evaluate(()=>window.__coasterDebug.v80.v86.openBuilder());await p.waitForTimeout(2500);
const load=n=>p.evaluate(els=>{window.__coasterDebug.bld.set({v:2,name:'T',els:els.map(([t,p],i)=>({id:'x'+i,t,p:p||{}}))});__ci3.clear()},DS[n]);
const els=()=>p.evaluate(()=>JSON.stringify(__cc25.D().els));const sc=()=>p.evaluate(()=>__cc25.sc().sc);
const send=async t=>{await p.fill('#cc25t',t);await p.click('[data-cc25="go"]');const t0=Date.now();let q;for(;;){await p.waitForTimeout(400);q=await p.evaluate(()=>({r:__cc25.st().run,m:(document.querySelector('.cpm25')||{}).textContent}));if(!q.r||Date.now()-t0>70000)break}console.log('   · '+t+' '+((Date.now()-t0)/1000).toFixed(0)+'s'+(q.r?' STILL RUNNING '+q.m:''));await p.waitForTimeout(200)};
const last=()=>p.evaluate(()=>[...document.querySelectorAll('#lg3 .ms3.ai')].pop().innerText);const btn=a=>p.evaluate(a=>{const b=[...document.querySelectorAll('#lg3 [data-ci3="'+a+'"]')].pop();if(!b)return false;b.click();return true},a);
await load('starter');await p.evaluate(()=>__cc25.open&&__cc25.open(true));await p.evaluate(()=>{const q=document.querySelector('#qs1120 .qsX');if(q)q.click()});await p.waitForTimeout(500);ok(await p.isVisible('#cc25'),'panel opens');const e0=await els();ok(!!e0&&e0!=='null','can read the design');
if(part==='1'){
 await send('<img src=x onerror=window.__pwn=1>why is <b>it</b> rough?');ok(!(await p.evaluate(()=>window.__pwn))&&!(await p.$('#lg3 img[src="x"]')),'typed HTML is shown as text');
 await send('why this score?');ok((await last()).length>20,'question answered',(await last()).slice(0,140));ok(await els()===e0,'a question changes nothing');
 await send('what if I add a loop?');ok(/copy/.test(await last()),'what-if answers',(await last()).slice(0,90));ok(await els()===e0,'what-if leaves the track alone');
 ok(await btn('keep'),'do-it-for-real button');await p.waitForTimeout(700);ok(await els()!==e0&&/loop/.test(await els()),'then it is really applied');
 ok(await btn('undo'),'undo button');await p.waitForTimeout(700);ok(await els()===e0,'undo puts it back exactly');
 await send('make piece 4 bigger');const r1=JSON.parse(await els())[3];await send('a bit more');const r2=JSON.parse(await els())[3];ok(JSON.stringify(r1)!==JSON.stringify(r2),'“a bit more” goes further',JSON.stringify(r1.p)+' '+JSON.stringify(r2.p));
 await send('make teh lift taler');ok(/lift/i.test(await last()),'typos',(await last()).slice(0,90));
 await send('go back to the best one');ok(/best version/.test(await last()),'best version',await last());
 await send('asdf qwer');ok(/didn’t catch/.test(await last()),'nonsense is admitted');
}
if(part==='2'){
 await load('looper');const pick=async()=>JSON.parse(await els()).filter(x=>x.t==='loop').map(x=>JSON.stringify(x)).join();const l0=await pick();await send('smoother but keep the loop');ok(l0&&await pick()===l0,'kept loop is byte-identical',(await last()).slice(0,120).replace(/\n/g,' '));
 await load('starter');const s0=await els();await p.fill('#cc25t','make it a hyper coaster');await p.click('[data-cc25="go"]');await p.waitForTimeout(1500);await p.click('#cc25 [data-cc25="stop"]');await p.waitForFunction(()=>!document.querySelector('#cc25 [data-cc25="stop"]'),null,{timeout:15000});ok(await els()===s0,'Stop leaves the track as it was');
}
if(part==='5'){
 await p.click('[data-ci3="focus"][data-v="comfort"]');ok(await p.getAttribute('[data-ci3="focus"][data-v="comfort"]','aria-pressed')==='true','focus chip selects');const c0=await p.evaluate(()=>__cc25.sc().comfort);
 await p.click('#cc25 [data-cc25="improve"]');for(let i=0;i<160;i++){await p.waitForTimeout(500);if(!await p.evaluate(()=>__cc25.st().run))break};await p.waitForTimeout(500);const c1=await p.evaluate(()=>__cc25.sc());ok(c1.comfort>c0&&!c1.crit,'comfort search raises comfort',c0+' → '+c1.comfort);
 const op=await p.evaluate(()=>__ci3.opts());ok(op.length>=1,'finished versions',JSON.stringify(op));if(op.length>1){const a=await els();await p.evaluate(()=>[...document.querySelectorAll('[data-ci3="opt"][data-v="1"]')].pop().click());await p.waitForTimeout(700);ok(await els()!==a,'switching version changes the track')}
 for(const t of['report','riders','chat']){await p.click('#cc25 [data-ci3="tab"][data-v="'+t+'"]');await p.waitForTimeout(250);ok(await p.evaluate(()=>document.querySelector('#cc25s').innerText.length>10),'tab '+t)}
}
if(part==='3'||part==='4'){const[t,f]=part==='3'?['pro','thrill']:['light','all'];const a=await sc();const r=await p.evaluate(([t,f])=>__ci3.improve(t,f),[t,f]);await p.waitForTimeout(400);const b=await p.evaluate(()=>__cc25.sc());ok(r&&!b.crit&&b.sc>=a-.3,t+'/'+f+' search',a+' → '+b.sc+' thrill '+b.fun+' comfort '+b.comfort+' '+(r&&r.ms/1000|0)+'s');}
if(part==='4'){await p.evaluate(()=>__cc25.open(false)).catch(()=>{});for(const n of['dull','rough','family']){await load(n);const bad=await p.evaluate(()=>{const R=__ci3.read(),t=JSON.stringify([R,__ci3.riders(),__ci3.dna()]);return[/NaN|undefined|Infinity/.test(t),R&&R.ps.length]});ok(!bad[0]&&bad[1]>0,'read '+n)}
 for(const els of[[['station',{}]],[['station',{}],['turn',{}]]]){const r=await p.evaluate(async els=>{window.__coasterDebug.bld.set({v:2,name:'T',els:els.map(([t,p],i)=>({id:'x'+i,t,p:p||{}}))});try{for(const q of['why is it rough?','which seat is best?','what is the best part?','tell me about piece 9','make piece 2 bigger'])await __ci3.talk(q);return'ok'}catch(e){return e.message}},els);ok(r==='ok','nearly empty track ('+els.length+' pieces)',r)}}
if(part==='7'){await load('family');const r=await p.evaluate(()=>__ci3.improve('mid'));await p.waitForTimeout(400);const b=await p.evaluate(()=>__cc25.sc());ok(r&&!b.crit&&b.inv===0&&b.h<=21,'a small coaster is improved without flips or a giant lift',b.sc+' h '+b.h.toFixed(0)+' inv '+b.inv+' '+b.gMax.toFixed(1)+' G')}
if(part==='8'){const a=await p.evaluate(()=>__cc25.sc().air);await p.evaluate(()=>__ci3.improve('light','air'));const b=await p.evaluate(()=>__cc25.sc());ok(!b.crit&&b.air>a,'airtime search raises airtime',a+' → '+b.air)}
if(part==='6'){
 const n=await p.evaluate(()=>window.__coasterDebug.rides.length);await send('make piece 4 bigger');const mine=await els();
 const d=await p.evaluate(async()=>{await __dr24.build('a launch coaster with 2 loops and a corkscrew',7);const D=__dr24.D(),c=t=>D.els.filter(e=>e.t===t).length;return{l:c('loop'),k:c('corkscrew'),la:c('launch'),crit:__cc25.sc().crit}});ok(d.l>=2&&d.k>=1&&d.la>=1&&!d.crit,'Dream it still builds what was asked',JSON.stringify(d));ok(await els()!==mine,'and replaces the track');
 const bad=[];for(let i=0;i<n;i++){const e0=o.errors.filter(x=>!/ERR_FAILED/.test(x)).length;const r=await p.evaluate(async i=>{const d=window.__coasterDebug;try{d.select(i)}catch(e){return e.message}await new Promise(r=>setTimeout(r,120));return''},i);if(r||o.errors.filter(x=>!/ERR_FAILED/.test(x)).length>e0)bad.push(i+':'+r)}ok(n>5&&!bad.length,'all '+n+' rides load without an error',bad.join());
}
ok(!o.errors.filter(x=>!/ERR_FAILED/.test(x)).length,'no page errors',o.errors.filter(x=>!/ERR_FAILED/.test(x)).slice(0,3).join('|'));const w=o.warns.filter(x=>/11\.1/.test(x));ok(!w.length,'no coach warnings',w.slice(0,3).join('|'));console.log('fails',fails);await o.close()})().catch(e=>{console.log('CRASH',e.message);process.exit(1)})
