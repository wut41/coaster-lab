import { serve, context, page, sleep } from './h.mjs';
const [file,w,h,tag]=[process.argv[2],+process.argv[3],+process.argv[4],process.argv[5]];
const srv = await serve(() => file);
const ctx = await context({ w, h, seed: { 'coasterlab.v7.quality': JSON.stringify('low') } });
const { pg, errs } = await page(ctx, srv);
await sleep(2500);
await pg.screenshot({ path: `/home/user/work/st_${tag}.png` });
console.log(await pg.evaluate(()=>[...document.querySelectorAll('#start .stCtas > *')].map(b=>(b.id||b.dataset.go||b.className)+'|'+b.textContent.trim().replace(/\s+/g,' ').slice(0,40)).join('\n')));
console.log('ERRS',errs.join('\n'));process.exit(0);
