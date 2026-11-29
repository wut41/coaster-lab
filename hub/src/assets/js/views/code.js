// Behind the Code: how Coaster Playground is put together, in plain words or in technical detail.
// Public architecture only: no source, keys, endpoints, owner tools or anything that would help an attacker.
import { html, render, icon, $, $$, on, store, fmtBytes, fmtInt } from '../lib/dom.js';

const NODES = [
  { id: 'browser', x: 30, y: 40, w: 170, t: 'Your browser', s: 'Phone, tablet or computer', zone: 'device',
    easy: 'Everything you see runs right here on your device. There is nothing to install.',
    tech: 'The game is a static page. All rendering, physics and building run client-side; the server only hands over files.' },
  { id: 'game', x: 260, y: 40, w: 190, t: 'The game file', s: 'One HTML file per version', zone: 'device',
    easy: 'Each version of Coaster Playground is a single web page that holds the whole game.',
    tech: 'Each release is one self-contained HTML file with inline scripts and styles. Old versions are kept as separate files and never overwritten.' },
  { id: 'three', x: 510, y: 40, w: 170, t: '3D engine', s: 'three.js 0.160', zone: 'device',
    easy: 'A popular open-source 3D library draws the tracks, trains and scenery.',
    tech: 'three.js 0.160.0 loads as an ES module through an import map from a public CDN, pinned with a Subresource Integrity hash in current builds.' },
  { id: 'physics', x: 260, y: 150, w: 190, t: 'Ride physics', s: 'Gravity, friction, G-forces', zone: 'device',
    easy: 'The train speeds up downhill and slows uphill the way a real one would.',
    tech: 'Trains follow a spline centre line; speed comes from energy along the track with friction, and the stats panel reads vertical and lateral G from curvature.' },
  { id: 'builder', x: 510, y: 150, w: 170, t: 'Builder and park', s: 'Track Builder, My Park', zone: 'device',
    easy: 'Tools for designing your own coasters and running a whole park.',
    tech: 'Pieces snap onto the spline; park guests, money and ratings are simulated locally in the same page.' },
  { id: 'saves', x: 30, y: 150, w: 170, t: 'Saves on device', s: 'Browser storage', zone: 'device',
    easy: 'Your parks and settings are saved in your browser so they are there next time.',
    tech: 'Progress is kept in browser storage under versioned keys, with a one-time migration of older saves.' },
  { id: 'cloud', x: 30, y: 280, w: 200, t: 'Accounts (optional)', s: 'Sign-in and cloud saves', zone: 'cloud',
    easy: 'Signing in is optional. It lets your saves follow you between devices.',
    tech: 'From 10.0 an optional account uses a hosted Postgres service. Row-level security rules mean each player can only reach their own rows.' },
  { id: 'host', x: 290, y: 280, w: 160, t: 'Static hosting', s: 'Files over HTTPS', zone: 'cloud',
    easy: 'A web host sends the game file to your browser.',
    tech: 'Plain static hosting with security headers. This branch adds Netlify settings for the Hub, the archive and a status page, not yet switched on.' },
  { id: 'ci', x: 510, y: 280, w: 170, t: 'Automatic tests', s: 'Real-browser checks', zone: 'cloud',
    easy: 'Before a change ships, robots play the game in a real browser to catch mistakes.',
    tech: 'Browser test suites drive the game through its debug hooks in headless Chromium; CI runs them with locked dependencies on every pull request.' }
];
const EDGES = [['browser', 'game'], ['game', 'three'], ['game', 'physics'], ['game', 'builder'], ['game', 'saves'], ['game', 'cloud'], ['host', 'browser'], ['ci', 'host']];
const C = id => { const n = NODES.find(x => x.id === id); return [n.x + n.w / 2, n.y + 28]; };
const COLORS = ['#e8773a', '#3aa7c9', '#c25ca0', '#7fb069', '#d9a441', '#8a8fa3', '#5d7bd8', '#b07a5a', '#4c9c8c', '#9c6bd1'];

export async function mount(el, ctx) {
  const code = ctx.data.code || {}, M = ctx.data.manifest;
  let level = store.get('codeLevel', 'easy'), sel = 'game';
  const langs = (code.languages || []).filter(l => l.bytes > 0);
  const total = langs.reduce((a, l) => a + l.bytes, 0) || 1;
  const latest = ctx.latest, lv = latest && latest.variants[0];
  render(el, html`
  <div class="wrap">
    <header class="page-head">
      <p class="eyebrow">Behind the code</p>
      <h1>How Coaster Playground is built</h1>
      <p class="lede">A tour of the parts and how they talk to each other. Pick plain words or the technical version.</p>
      <div class="seg level-toggle" role="group" aria-label="Detail level" style="margin-top:14px"><button data-level="easy" aria-pressed="${level === 'easy'}">Plain words</button><button data-level="tech" aria-pressed="${level === 'tech'}">Technical</button></div>
    </header>
    <div class="grid split" style="align-items:start" id="c-top">
      <div class="glass panel arch-wrap">
        <svg class="arch" viewBox="0 0 710 360" role="group" aria-label="Architecture diagram. Select a part to read about it.">
          <rect class="zone" x="12" y="18" width="686" height="214" rx="16"/><text class="zone-l" x="28" y="34">ON YOUR DEVICE</text>
          <rect class="zone" x="12" y="250" width="686" height="100" rx="16"/><text class="zone-l" x="28" y="266">IN THE CLOUD</text>
          ${EDGES.map(([a, b]) => { const [x1, y1] = C(a), [x2, y2] = C(b); return html`<path class="edge" data-e="${a} ${b}" d="M${x1} ${y1} C ${x1} ${(y1 + y2) / 2}, ${x2} ${(y1 + y2) / 2}, ${x2} ${y2}"/>`; })}
          ${NODES.map(n => html`<g class="node" data-node="${n.id}" tabindex="0" role="button" aria-label="${n.t}"><rect x="${n.x}" y="${n.y + 6}" width="${n.w}" height="52" rx="12"/><text x="${n.x + 14}" y="${n.y + 29}">${n.t}</text><text class="s" x="${n.x + 14}" y="${n.y + 46}">${n.s}</text></g>`)}
        </svg>
      </div>
      <aside class="glass panel" id="c-info" aria-live="polite"></aside>
    </div>
    <section class="section">
      <div class="section-head"><h2>What the repository is made of</h2><p class="small muted">${code.commit ? `Counted from the tracked files at commit ${code.commit.slice(0, 7)}, not including this Hub.` : 'Counts appear once the Hub is built from the repository.'}</p></div>
      ${langs.length ? html`<div class="glass panel">
        <div class="lang-bar" role="img" aria-label="${langs.map(l => `${l.name} ${Math.round((l.bytes / total) * 100)} percent`).join(', ')}">${langs.map((l, i) => html`<span style="width:${(l.bytes / total) * 100}%;background:${COLORS[i % COLORS.length]}" title="${l.name}"></span>`)}</div>
        <div class="legend">${langs.map((l, i) => html`<span><i style="background:${COLORS[i % COLORS.length]}"></i>${l.name} · ${fmtBytes(l.bytes)} in ${l.files} file${l.files === 1 ? '' : 's'}</span>`)}</div>
        <div class="statgrid" style="margin-top:20px">
          <div class="stat"><b>${M.versions.length}</b><span>Versions in the archive</span></div>
          <div class="stat"><b>${fmtInt(code.testSuites)}</b><span>Browser test suites</span></div>
          <div class="stat"><b>${fmtInt(code.migrations)}</b><span>Database migrations</span></div>
          <div class="stat"><b>${fmtInt(code.workflows)}</b><span>CI workflows</span></div>
        </div></div>` : html`<div class="empty">Not counted yet.</div>`}
    </section>
    <section class="section">
      <div class="section-head"><h2>Inside the current build</h2></div>
      <div class="grid g3">
        ${lv && lv.facts ? html`
        <div class="glass panel"><h3>${fmtBytes(lv.facts.bytes)}</h3><p class="small muted">Size of ${latest.version}, one file</p></div>
        <div class="glass panel"><h3>${fmtInt(lv.facts.lines)} lines</h3><p class="small muted">Of HTML, CSS and JavaScript together</p></div>
        <div class="glass panel"><h3>${Math.round((lv.facts.scriptChars / Math.max(1, lv.facts.scriptChars + lv.facts.styleChars + lv.facts.otherChars)) * 100)}% script</h3><p class="small muted">Share of the file that is JavaScript</p></div>` : html`<div class="empty">The build facts appear once the archive is built.</div>`}
      </div>
    </section>
    <section class="section">
      <div class="section-head"><h2>Rules the code follows</h2></div>
      <div class="grid g2">
        <div class="glass panel"><h3>${icon('save')}Never overwrite history</h3><p class="small ink2" style="margin-top:6px">Every release is a new file. Old builds stay exactly as they shipped, which is what makes the Time Machine possible.</p></div>
        <div class="glass panel"><h3>${icon('shield')}Security first</h3><p class="small ink2" style="margin-top:6px">Current builds ship a Content Security Policy and pin their 3D engine with an integrity hash. Database rules limit every player to their own data.</p></div>
        <div class="glass panel"><h3>${icon('phone')}Phones count</h3><p class="small ink2" style="margin-top:6px">Touch controls, a lighter graphics mode and safe-area layouts are part of every change, not an afterthought.</p></div>
        <div class="glass panel"><h3>${icon('team')}Many hands</h3><p class="small ink2" style="margin-top:6px">Several AI collaborators work on separate branches, and the owner reviews before anything ships. See the <a href="#team">team page</a>.</p></div>
      </div>
      <p class="small muted" style="margin-top:14px">This page deliberately leaves out source code, keys, server addresses and owner tools.</p>
    </section>
  </div>`);

  function info() {
    const n = NODES.find(x => x.id === sel);
    render($('#c-info', el), html`<p class="eyebrow">${n.zone === 'device' ? 'On your device' : 'In the cloud'}</p><h3 style="margin-top:6px">${n.t}</h3><p class="small muted">${n.s}</p><p class="ink2" style="margin-top:12px">${level === 'easy' ? n.easy : n.tech}</p>
      <p class="small muted" style="margin-top:16px">Connected to: ${EDGES.filter(e => e.includes(sel)).map(e => NODES.find(x => x.id === (e[0] === sel ? e[1] : e[0])).t).join(', ')}</p>`);
    $$('.node', el).forEach(g => g.classList.toggle('on', g.dataset.node === sel));
    $$('.edge', el).forEach(p => { const on = p.dataset.e.split(' ').includes(sel); p.classList.toggle('on', on); p.classList.toggle('flow', on); });
  }
  on(el, 'click', '[data-node]', (e, g) => { sel = g.dataset.node; info(); });
  on(el, 'keydown', '[data-node]', (e, g) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sel = g.dataset.node; info(); } });
  on(el, 'click', '[data-level]', (e, b) => { level = b.dataset.level; store.set('codeLevel', level); $$('[data-level]', el).forEach(x => x.setAttribute('aria-pressed', String(x === b))); info(); });
  info();
  return {};
}
