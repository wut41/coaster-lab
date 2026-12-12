// usage: node render.js stills <out.png> t1 t2 ...   |   node render.js frames <outdir> [fps] [from] [to]
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
(async () => {
  await new Promise(r => server.listen(0, r));
  const port = server.address().port;
  const [mode, out, ...rest] = process.argv.slice(2);
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2 });
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text()); });
  page.on('pageerror', e => console.log('[pageerror]', e.message));
  await page.goto(`http://localhost:${port}/src/index.html`);
  await page.waitForFunction('window.READY === true', null, { timeout: 180000 });
  const stage = await page.$('#stage');
  if (mode === 'stills') {
    for (const t of rest.map(Number)) {
      const t0 = Date.now(); await page.evaluate(t => window.setFrame(t), t);
      await stage.screenshot({ path: `${out}_${t.toFixed(2)}.jpg`, type: 'jpeg', quality: 90 });
      console.log('still', t, Date.now() - t0, 'ms');
    }
  } else {
    const fps = Number(rest[0] || 30), from = Number(rest[1] || 0), to = Number(rest[2] || 50 * fps);
    fs.mkdirSync(out, { recursive: true });
    const T = Date.now();
    for (let i = from; i < to; i++) {
      await page.evaluate(t => window.setFrame(t), i / fps);
      await stage.screenshot({ path: path.join(out, `f${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 94 });
      if (i % 30 === 0) console.log('frame', i, ((Date.now() - T) / (i - from + 1)).toFixed(0), 'ms/frame');
    }
  }
  await browser.close(); server.close();
})();
