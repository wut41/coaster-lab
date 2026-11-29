// Home: a cinematic hero drawn from a real ride's track, the launch countdowns, the latest verified updates,
// featured coasters, highlights, milestones and quick navigation. Nothing here is invented: live player numbers are
// not connected, so the page says so instead of showing any.
import { html, render, icon, fmtDate, $, $$, store, esc } from '../lib/dom.js';
import { trackView } from '../lib/track3d.js';
import { play } from '../lib/player.js';

export async function mount(el, ctx) {
  const { content, rides: R, config } = ctx.data;
  const site = content.site;
  const rides = R.rides || [];
  const hero = rides.find(r => r.key === 'Hydra') || rides.reduce((a, b) => (b.stats.lengthM > a.stats.lengthM ? b : a), rides[0]);
  const latest = ctx.latest, play0 = ctx.playable(latest);
  const recent = ctx.versions.filter(v => v.date).slice(-4).reverse();
  const featured = ['Titan', 'Hydra', 'Nova2', 'Timberwolf', 'Nebula', 'Skyfall'].map(k => rides.find(r => r.key === k)).filter(Boolean).slice(0, 3);
  const milestones = ctx.versions.filter(v => v.milestone && !v.sideBranch);
  const tz = store.get('tz', site.launch.defaultTimeZone);
  const playableCount = ctx.versions.filter(v => ctx.playable(v)).length;
  const tip = site.tips[Math.floor(Date.now() / 86400000) % site.tips.length];

  render(el, html`
  <section class="hero" aria-label="Coaster Playground">
    <canvas class="track" aria-hidden="true"></canvas>
    <p class="ride-label">${hero ? html`Track: ${hero.name}, traced from ${R.source.version}` : ''}</p>
    <div class="wrap">
      <div class="hero-copy">
        <p class="eyebrow">The official companion</p>
        <h1><span class="grad">Every coaster.</span><br>Every version.</h1>
        <p class="lede">Ride Coaster Playground as it was on any day of its history, explore all 30 coasters with numbers straight from the game, and learn the physics that makes them fly.</p>
        <div class="hero-cta">
          ${play0 ? html`<button class="btn primary lg" data-act="launch">${icon('play')}Launch ${latest.version}</button>` : html`<a class="btn primary lg" href="#tm-${latest.id}">${icon('clock')}See ${latest.version}</a>`}
          <a class="btn lg" href="#time-machine">${icon('clock')}Open the Time Machine</a>
        </div>
        <div class="hero-meta">
          <span class="badge accent">Current version ${latest.version}</span>
          <span class="badge plain">${ctx.versions.length} versions on record</span>
          <span class="badge plain">${playableCount} playable in the archive</span>
        </div>
        ${config.gameUrl ? html`<p class="small muted" style="margin-top:12px"><a href="${config.gameUrl}" rel="noopener">Play the live game ${icon('external')}</a></p>` : html`<p class="small muted" style="margin-top:12px">Launch plays the archived ${latest.version} build offline, right here.</p>`}
      </div>
    </div>
    <p class="scroll-hint">${icon('arrow')} Scroll</p>
  </section>

  <div class="wrap">
    <section class="section" aria-labelledby="h-count">
      <div class="section-head"><h2 id="h-count">Launch countdown</h2></div>
      <div class="countdowns">
        ${['soft', 'official'].map(k => html`<div class="glass count" data-count="${k}"><p class="eyebrow">${site.launch[k].label}</p><div class="digits" aria-live="off"></div><p class="when"></p></div>`)}
      </div>
      <div class="tz">
        <label for="tz">Time zone</label>
        <select id="tz" aria-describedby="tz-note">${site.launch.timeZones.map(z => html`<option value="${z}" ${z === tz ? 'selected' : ''}>${z.replace(/_/g, ' ')}</option>`)}</select>
        <span id="tz-note">Launches happen at midnight in the time zone shown. Default: ${site.launch.defaultTimeZone.replace('_', ' ')}.</span>
      </div>
    </section>

    <section class="section split">
      <div class="glass panel">
        <div class="section-head" style="margin-bottom:8px"><h2>Latest verified updates</h2><span class="spacer"></span><a class="btn sm" href="#changelog">Changelog ${icon('arrow')}</a></div>
        <div>${recent.map(v => html`<div class="update"><div><div class="v">${v.version}</div><div class="d">${fmtDate(v.date)}</div></div><div><a href="#tm-${v.id}"><strong>${v.title}</strong></a><p class="ink2 small" style="margin-top:4px">${v.summary}</p></div></div>`)}</div>
      </div>
      <div class="stack">
        <div class="glass panel">
          <div class="row"><h3>Live status</h3><span class="spacer"></span><span class="badge warn">Not connected</span></div>
          <p class="small muted" style="margin-top:8px">Player counts and uptime appear here once the game reports them. Until then the Hub shows nothing rather than a guess.</p>
          <a class="btn sm" style="margin-top:12px" href="#status">Status page ${icon('arrow')}</a>
        </div>
        <div class="glass panel">
          <p class="eyebrow">Tip of the day</p>
          <p style="margin-top:8px">${tip}</p>
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="h-feat">
      <div class="section-head"><h2 id="h-feat">Featured coasters</h2><p>Numbers come from the game's own physics on ${R.source.version}.</p><span class="spacer"></span><a class="btn sm" href="#rides">All 30 ${icon('arrow')}</a></div>
      <div class="grid g3">${featured.map(r => html`
        <a class="glass tile ride-card" href="#ride-${r.key}">
          <div class="media"><img src="${r.image}" alt="${r.name} in Coaster Playground ${R.source.version}" loading="lazy" width="768" height="432"></div>
          <div class="body"><h3>${r.name}</h3><p class="small muted">${r.tagline || r.type || ''}</p>
            <div class="stats"><span><b>${Math.round(r.stats.heightM)}</b> m high</span><span><b>${Math.round(r.stats.topSpeedMs * 3.6)}</b> km/h</span><span><b>${r.stats.inversions}</b> inversions</span></div></div>
        </a>`)}</div>
    </section>

    <section class="section" aria-labelledby="h-hi">
      <div class="section-head"><h2 id="h-hi">What's in the game</h2></div>
      <div class="grid g3">${site.highlights.map(h => html`<div class="glass panel"><div class="row">${icon(h.icon)}<h3>${h.title}</h3></div><p class="ink2" style="margin-top:8px">${h.text}</p></div>`)}</div>
    </section>

    <section class="section" aria-labelledby="h-ms">
      <div class="section-head"><h2 id="h-ms">Milestones</h2><p>The moments that changed the game, in order.</p><span class="spacer"></span><a class="btn sm" href="#time-machine">Time Machine ${icon('arrow')}</a></div>
      <div class="milestones" tabindex="0" aria-label="Milestones, scroll sideways">${milestones.map(v => html`<a class="glass" href="#tm-${v.id}" style="text-decoration:none"><div class="v">${v.version}${v.date ? ' · ' + fmtDate(v.date) : ''}</div><h3 style="margin-top:6px">${v.milestone}</h3><p class="small muted" style="margin-top:6px">${v.title}</p></a>`)}</div>
    </section>

    <section class="section" aria-labelledby="h-go">
      <div class="section-head"><h2 id="h-go">Jump in</h2></div>
      <div class="quick">
        ${[['time-machine', 'clock', 'Time Machine', 'Play any version'], ['compare', 'compare', 'Compare', 'Two versions, side by side'], ['rides', 'track', 'Rides', 'All 30 coasters in 3D'], ['guide', 'book', 'Guide', 'How everything works'], ['academy', 'cap', 'Academy', 'Physics, quizzes, badges'], ['code', 'code', 'Behind the Code', 'How it is built'], ['secrets', 'spark', 'Secrets', 'Spoilers inside'], ['roadmap', 'flag', 'Roadmap', 'What comes next']].map(([h, i, t, s]) => html`<a class="glass" href="#${h}">${icon(i)}<span><strong>${t}</strong><small>${s}</small></span></a>`)}
      </div>
    </section>
  </div>`);

  // hero track
  const view = hero ? trackView(el.querySelector('canvas.track'), { points: hero.track, color: '#e8773a', cinematic: true, interactive: false, pitch: 0.32, yaw: 2.2, ...(innerWidth < 720 ? { cx: 0.52, cy: 0.17, scale: 1.15 } : { cx: 0.66, cy: 0.54, scale: 2.3 }), railWidth: 1.6, maxDpr: 1.5, maxFps: 30 }) : null;

  // countdowns
  function zonedMidnight(dateStr, zone) { // the UTC instant of local midnight on dateStr in zone
    const [y, m, d] = dateStr.split('-').map(Number);
    let t = Date.UTC(y, m - 1, d);
    for (let k = 0; k < 2; k++) {
      const parts = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(t));
      const g = Object.fromEntries(parts.map(p => [p.type, p.value]));
      const asUTC = Date.UTC(+g.year, +g.month - 1, +g.day, +g.hour % 24, +g.minute, +g.second);
      t += Date.UTC(y, m - 1, d) - asUTC;
    }
    return t;
  }
  let zone = tz, timer = 0;
  const tick = () => {
    for (const k of ['soft', 'official']) {
      const box = el.querySelector(`[data-count="${k}"]`); if (!box) return;
      const L = site.launch[k], at = zonedMidnight(L.date, zone), left = at - Date.now();
      const local = new Intl.DateTimeFormat('en-US', { dateStyle: 'full', timeStyle: 'short', timeZone: zone }).format(new Date(at));
      const mine = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(at));
      box.classList.toggle('done', left <= 0);
      const digits = box.querySelector('.digits'), when = box.querySelector('.when');
      if (left <= 0) render(digits, html`<div><b>Live</b><span>since ${local}</span></div>`);
      else {
        const s = Math.floor(left / 1000), parts = [[Math.floor(s / 86400), 'days'], [Math.floor(s / 3600) % 24, 'hours'], [Math.floor(s / 60) % 60, 'min'], [s % 60, 'sec']];
        render(digits, html`${parts.map(([n, l]) => html`<div><b>${String(n).padStart(2, '0')}</b><span>${l}</span></div>`)}`);
      }
      render(when, html`${local} (${zone.replace(/_/g, ' ')})${Intl.DateTimeFormat().resolvedOptions().timeZone !== zone ? html`<br>On your clock: ${mine}` : ''}`);
      box.setAttribute('aria-label', `${L.label}: ${left > 0 ? Math.ceil(left / 86400000) + ' days to go' : 'live'}, ${local}`);
    }
  };
  tick(); timer = setInterval(tick, 1000);
  el.querySelector('#tz').addEventListener('change', e => { zone = e.target.value; store.set('tz', zone); tick(); });

  const launch = el.querySelector('[data-act="launch"]');
  if (launch) launch.addEventListener('click', () => play({ src: play0.src, title: 'Coaster Playground', version: latest.version, offlineNote: play0.validation && play0.validation.offlineNote }));

  return { destroy() { clearInterval(timer); if (view) view.destroy(); } };
}
