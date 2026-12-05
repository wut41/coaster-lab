// builder fuzz: every piece in the library, added at the end and in the middle, with undo; plus selection edits
import { serve, context, page, sleep } from './h.mjs';
const [file,w,h]=[process.argv[2],+(process.argv[3]||1366),+(process.argv[4]||768)];
const srv=await serve(()=>file);const ctx=await context({w,h});const {pg,errs}=await page(ctx,srv);
const ev=(f,a)=>pg.evaluate(f,a);const out={fails:[],n:0};
await ev(()=>document.querySelector('[data-go="build"]').click());await sleep(5000);await pg.keyboard.press('Escape');await sleep(500);
const cats=await ev(()=>{const r=[];for(const c of __coasterDebug.v80.v10.lessons?Object.values(window.__LIBX||{}):[]){}return null});
const lib=await ev(()=>{const L=[];document.querySelectorAll('x');return null});
const list=await ev(()=>{const o=[];const D=__coasterDebug.v80.v10.lessons.find;return o});
// read the library via svg hook (cat,i) until undefined
const items=await ev(()=>{const cats=['basic','turns','hills','inv','launch','brakes','special','station'];const o=[];for(const c of cats){for(let i=0;i<40;i++){let s;try{s=__coasterDebug.v80.bld.svg(c,i)}catch(e){break}if(s===undefined)break;o.push([c,i])}}return o});
out.items=items.length;
for(const [c,i] of items){
  const r=await ev(async([c,i])=>{const B=__coasterDebug.v80.bld;const n0=B.state().n;let err=null;try{B.add(c,i)}catch(e){err=String(e)}await new Promise(r=>setTimeout(r,250));const s=B.state();let res={c,i,n0,n1:s.n,pv:!!s.pv,err,sheet:s.sheet,tool:s.tool};if(s.pv){try{B.apply()}catch(e){res.err2=String(e)}}else{try{B.cancel()}catch(e){}}await new Promise(r=>setTimeout(r,200));res.n2=B.state().n;res.bad=(()=>{try{return B.issues().filter(x=>x.sev==='crit'||x.sev==='bad').length}catch(e){return 'x'}})();return res},[c,i]);
  out.n++;if(r.err||r.err2)out.fails.push(r);
  if(r.n2>14){await ev(async()=>{try{document.dispatchEvent(new KeyboardEvent('keydown',{key:'z',ctrlKey:true}))}catch(e){}});}
}
// a few rounds of undo / redo through the keyboard
for(let k=0;k<20;k++){await pg.keyboard.press('Control+z');await sleep(80)}
for(let k=0;k<10;k++){await pg.keyboard.press('Control+y');await sleep(80)}
out.after=await ev(()=>__coasterDebug.v80.bld.state());
await ev(()=>{try{__coasterDebug.v80.bld.play()}catch(e){}});await sleep(5000);out.play=await ev(()=>__coasterDebug.v80.bld.state().mode);await ev(()=>{try{__coasterDebug.v80.bld.build()}catch(e){}});await sleep(1500);
out.errs=errs;console.log(JSON.stringify(out));process.exit(0);
