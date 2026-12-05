import { serve, context, page, sleep } from './h.mjs';
const [file,q]=[process.argv[2],process.argv[3]];
const srv = await serve(() => file);
const ctx = await context({ w:1366, h:768, seed:{'coasterlab.v7.quality':JSON.stringify(q)} });
const { pg, errs } = await page(ctx, srv);
await sleep(3000);
const r=await pg.evaluate(()=>{const c=document.querySelector('canvas');const g=c.getContext('webgl2')||c.getContext('webgl');return {aa:g.getContextAttributes().antialias, v:__coasterDebug.version}});
console.log(q, JSON.stringify(r), 'errs', errs.length);process.exit(0);
