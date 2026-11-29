// Ride encyclopedia: every coaster in the current build, with a rotatable 3D view of its real track, the numbers
// the game's own physics produces for it, its ratings and elements. Secret rides stay hidden until revealed.
import { html, render, icon, $, $$, on, store, toast } from '../lib/dom.js';
import { trackView } from '../lib/track3d.js';
import { play } from '../lib/player.js';

const n1 = x => (Math.round(x * 10) / 10).toLocaleString('en-US');
export async function mount(el, ctx, arg) {
  const R = ctx.data.rides, rides = R.rides || [];
  let showSecret = store.get('showSecretRides', false);
  let unit = store.get('units', 'metric');
  const groups = [
    ['The classics', r => r.index < 4],
    ['Park rides', r => r.index >= 4 && !r.secret && r.era !== '10.0'],
    ['Coaster Playground 3.0', r => r.era === '10.0' && !r.secret],
    ['Secret rides', r => r.secret]
  ];
  let cur = rides.find(r => r.key === arg) || rides.find(r => r.key === 'Titan') || rides[0];
  if (cur.secret && !showSecret) cur = rides[0];
  const latestPlay = ctx.playable(ctx.latest);

  render(el, html`
  <div class="wrap">
    <header class="page-head">
      <p class="eyebrow">Ride encyclopedia</p>
      <h1>All ${rides.length} coasters</h1>
      <p class="lede">Every track below is the real centre line from Coaster Playground ${R.source.version}. Drag to turn it, pinch or scroll to zoom. The numbers come from the game's own physics.</p>
      <div class="row" style="margin-top:14px">
        <div class="seg" role="group" aria-label="Units"><button data-unit="metric" aria-pressed="${unit === 'metric'}">Metric</button><button data-unit="imperial" aria-pressed="${unit === 'imperial'}">Imperial</button></div>
        <label class="switch small"><input type="checkbox" id="r-secret" ${showSecret ? 'checked' : ''}> Show secret rides (spoilers)</label>
      </div>
    </header>
    <div class="rides-layout">
      <nav class="glass ride-list" aria-label="Rides" id="r-list"></nav>
      <div id="r-main"></div>
    </div>
  </div>`);

  function list() {
    render($('#r-list', el), html`${groups.map(([name, fn]) => { const rs = rides.filter(fn).filter(r => showSecret || !r.secret); return rs.length ? html`<h4>${name}</h4>${rs.map(r => html`<button data-ride="${r.key}" aria-current="${r === cur}"><span class="sw" style="background:${r.color || '#888'}"></span><span>${r.name}</span><span class="t">${Math.round(r.stats.heightM)} m</span></button>`)}` : ''; })}`);
  }
  let view = null;
  function main() {
    const r = cur, s = r.stats;
    const imp = unit === 'imperial';
    const len = imp ? [n1(s.lengthM * 3.281), 'ft'] : [n1(s.lengthM), 'm'];
    const hgt = imp ? [n1(s.heightM * 3.281), 'ft'] : [n1(s.heightM), 'm'];
    const spd = imp ? [n1(s.topSpeedMs * 2.237), 'mph'] : [n1(s.topSpeedMs * 3.6), 'km/h'];
    const secretInfo = r.secret ? (R.secrets || []).find(x => x.ride === r.name) : null;
    render($('#r-main', el), html`
      <div class="glass" style="padding:6px">
        <div class="ride-view"><canvas tabindex="0" aria-label="3D view of ${r.name}'s track. Drag or use arrow keys to turn, plus and minus to zoom."></canvas>
          <div class="hud"><span class="badge sim" data-tip="${R.method}">Simulated</span><span>${r.track.length} points traced from ${R.source.version}</span><span class="spacer"></span><button class="btn sm" data-act="reset" aria-label="Reset view">${icon('rotate')}</button></div>
        </div>
      </div>
      <div class="glass panel" style="margin-top:16px">
        <div class="row"><h2>${r.name}</h2>${r.secret ? html`<span class="badge accent">Secret ride</span>` : ''}${r.type ? html`<span class="badge plain">${r.type}</span>` : ''}<span class="spacer"></span>
          ${latestPlay ? html`<button class="btn primary" data-act="launch">${icon('play')}Ride it in ${ctx.latest.version}</button>` : ''}</div>
        ${r.tagline ? html`<p class="ink2" style="margin-top:6px">${r.tagline}</p>` : ''}
        <div class="statgrid" style="margin-top:20px">
          <div class="stat"><b>${len[0]}</b><span>Length (${len[1]})</span></div>
          <div class="stat"><b>${hgt[0]}</b><span>Height (${hgt[1]})</span></div>
          <div class="stat"><b>${spd[0]}</b><span>Top speed (${spd[1]})</span></div>
          <div class="stat"><b>${s.inversions}</b><span>Inversions</span></div>
          <div class="stat"><b>${n1(s.lapS)} s</b><span>Lap time</span></div>
          <div class="stat"><b>${n1(s.maxG)} G</b><span>Peak vertical G</span></div>
          <div class="stat"><b>${n1(s.minG)} G</b><span>Lowest vertical G</span></div>
          <div class="stat"><b>${n1(s.airtimeS)} s</b><span>Airtime</span></div>
        </div>
        <p class="small muted" style="margin-top:14px">${R.method} Source: ${R.source.file}.</p>
      </div>
      <div class="grid g2" style="margin-top:16px">
        <div class="glass panel"><h3>Ratings</h3><p class="small muted" style="margin-top:4px">The game's own scores out of 100, from the same simulated run.</p>
          <div class="stack" style="--gap:10px;margin-top:14px">${[['Thrill', r.ratings.thrill], ['Comfort', r.ratings.comfort], ['Smoothness', r.ratings.smoothness]].map(([k, v]) => html`<div class="rating"><span>${k}</span><div class="track"><div class="fill" style="width:${Math.min(100, v)}%"></div></div><b>${Math.round(v)}</b></div>`)}</div>
        </div>
        <div class="glass panel"><h3>Elements</h3>
          ${r.elements.length ? html`<div class="els" style="margin-top:12px">${r.elements.map(e => html`<span class="badge plain">${e}</span>`)}</div>` : html`<p class="small muted" style="margin-top:10px">The Research Lab lists no named elements for this ride.</p>`}
          <h4 style="margin-top:18px">History</h4>
          <p class="small ink2" style="margin-top:6px">${r.index < 4 ? 'One of the four original rides from 4.1.' : r.era === '10.0' ? 'Arrived with Coaster Playground 3.0 (10.0).' : r.secret ? 'A secret ride from the 7.1 Fun Update.' : 'A park ride. The release it first appeared in isn\'t recorded in the ride data yet.'}${r.trainStyle ? ` Default train: ${r.trainStyle}.` : ''}</p>
          ${secretInfo ? html`<h4 style="margin-top:18px">How to unlock</h4><p class="small ink2" style="margin-top:6px">${secretInfo.how}</p>` : ''}
          <h4 style="margin-top:18px">Cameras</h4><p class="small ink2" style="margin-top:6px">${(R.cameras || []).map(c => c[1].replace(/^\W+\s*/, '')).join(', ')}, plus Cinema mode.</p>
        </div>
      </div>`);
    if (view) view.destroy();
    view = trackView($('#r-main canvas', el), { points: r.track, color: r.color || '#e0559f', interactive: true, autoRotate: true, pitch: 0.42, scale: 1.7, railWidth: 1.4 });
  }
  function pick(key, push = true) {
    const r = rides.find(x => x.key === key); if (!r) return;
    if (r.secret && !showSecret) { toast('Turn on secret rides to see this one.'); return; }
    cur = r; list(); main();
    if (push) history.replaceState(null, '', '#ride-' + r.key);
  }
  on(el, 'click', '[data-ride]', (e, b) => pick(b.dataset.ride));
  on(el, 'click', '[data-unit]', (e, b) => { unit = b.dataset.unit; store.set('units', unit); $$('[data-unit]', el).forEach(x => x.setAttribute('aria-pressed', String(x === b))); main(); });
  on(el, 'click', '[data-act]', (e, b) => {
    if (b.dataset.act === 'reset') view && view.reset();
    if (b.dataset.act === 'launch') play({ src: latestPlay.src, title: 'Coaster Playground', version: ctx.latest.version, offlineNote: `Pick ${cur.name} from the Rides menu in the game.` });
  });
  $('#r-secret', el).addEventListener('change', e => { showSecret = e.target.checked; store.set('showSecretRides', showSecret); if (!showSecret && cur.secret) cur = rides[0]; list(); main(); });
  list(); main();
  return { update(a) { if (a && a !== cur.key) pick(a, false); }, destroy() { if (view) view.destroy(); } };
}
