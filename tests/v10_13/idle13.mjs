import { serve, context, page, sleep } from './h.mjs';
const srv=await serve(()=>process.env.F||'/home/user/work/build13.html');const ctx=await context({w:1366,h:768});const {pg,errs}=await page(ctx,srv);
const ev=(f,a)=>pg.evaluate(f,a);await sleep(2000);
const a=await ev(()=>({c:JSON.parse(localStorage.getItem('coasterlab.v72.prog')||'{}').coins||0,p:__coasterDebug.v72?__coasterDebug.v72.prog().coins:null}));
let sum=0;for(let i=0;i<30;i++){await sleep(2000);sum+=await ev(()=>{const s=document.getElementById('sum7');return s&&!s.hidden&&getComputedStyle(s).display!=='none'?1:0})}
const b=await ev(()=>({p:__coasterDebug.v72?__coasterDebug.v72.prog().coins:null,laps:JSON.stringify(JSON.parse(localStorage.getItem('coasterlab.v7.progress')||'{}').rides||{}).slice(0,200)}));
console.log(JSON.stringify({a,b,sumShown:sum}));console.log('errs',errs);process.exit(0)
