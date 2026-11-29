// Compare lab: two versions side by side. Pictures with a slider, the measured facts of each build file, features
// and categories, and the option to play both at once. Performance numbers are from the same software renderer for
// every build, so they compare builds with each other, not with a real device.
import { html, render, icon, fmtDate, fmtBytes, fmtInt, $, $$, on, award, toast } from '../lib/dom.js';
import { sliderHTML, wireSliders } from '../lib/slider.js';

export async function mount(el, ctx, arg) {
  const all = ctx.versions;
  const main = v => ctx.playable(v) || v.variants.find(x => x.facts) || v.variants[0];
  let [a, b] = (arg || '').split('--');
  if (!ctx.byId[a] || !ctx.byId[b]) { b = ctx.latest.id; a = (all.filter(v => !v.sideBranch && ctx.playable(v) && v.id !== b)[0] || all[0]).id; }

  render(el, html`
  <div class="wrap">
    <header class="page-head">
      <p class="eyebrow">Compare lab</p>
      <h1>Two versions, side by side</h1>
      <p class="lede">Pick any two stops in Coaster Playground's history. Slide between their first screens, see how the file grew, and what each one added.</p>
    </header>
    <div class="glass panel cmp-pick">
      <label class="field">Version A<select id="cmp-a">${all.map(v => html`<option value="${v.id}">${v.version} · ${v.title}</option>`)}</select></label>
      <span class="vs">vs</span>
      <label class="field">Version B<select id="cmp-b">${all.map(v => html`<option value="${v.id}">${v.version} · ${v.title}</option>`)}</select></label>
    </div>
    <div id="cmp-out"></div>
  </div>`);
  $('#cmp-a', el).value = a; $('#cmp-b', el).value = b;
  const change = () => { a = $('#cmp-a', el).value; b = $('#cmp-b', el).value; history.replaceState(null, '', `#cmp-${a}--${b}`); draw(); };
  $('#cmp-a', el).addEventListener('change', change); $('#cmp-b', el).addEventListener('change', change);

  function draw() {
    const A = ctx.byId[a], B = ctx.byId[b], ma = main(A), mb = main(B);
    const fa = ma.facts, fb = mb.facts, va = ma.validation, vb = mb.validation;
    const ca = va && va.capture, cb = vb && vb.capture;
    const rows = [];
    const row = (label, x, y, fmt = String, better = null) => {
      const ok = x != null && y != null;
      const win = ok && better ? (better(x, y) ? 'a' : better(y, x) ? 'b' : '') : '';
      rows.push(html`<tr><th scope="row">${label}</th><td class="${win === 'a' ? 'win' : ''}">${x == null ? '—' : fmt(x)}</td><td class="${win === 'b' ? 'win' : ''}">${y == null ? '—' : fmt(y)}</td></tr>`);
    };
    row('Date', A.date, B.date, fmtDate);
    row('Build file', fa && fa.bytes, fb && fb.bytes, fmtBytes);
    row('Lines of code', fa && fa.lines, fb && fb.lines, fmtInt);
    row('Script share', fa && fa.scriptChars / (fa.scriptChars + fa.styleChars + fa.otherChars), fb && fb.scriptChars / (fb.scriptChars + fb.styleChars + fb.otherChars), x => Math.round(x * 100) + '%');
    row('Renderer', fa && (fa.uses.three ? 'three.js 0.160 (WebGL)' : '2D canvas'), fb && (fb.uses.three ? 'three.js 0.160 (WebGL)' : '2D canvas'));
    row('Online features', fa && (fa.uses.supabase ? 'Accounts and cloud (off in the archive)' : 'None'), fb && (fb.uses.supabase ? 'Accounts and cloud (off in the archive)' : 'None'));
    row('Boot in the archive', va && va.perf && va.perf.loadMs, vb && vb.perf && vb.perf.loadMs, x => (x / 1000).toFixed(1) + ' s', (x, y) => x < y * 0.9);
    row('Frames per second*', va && va.perf && va.perf.fps, vb && vb.perf && vb.perf.fps, x => x.toFixed(1), (x, y) => x > y * 1.1);
    row('Memory after boot*', va && va.perf && va.perf.heapMB, vb && vb.perf && vb.perf.heapMB, x => x + ' MB', (x, y) => x < y * 0.9);
    row('Features listed', A.features.length, B.features.length);
    row('Archive status', ma.status, mb.status, s => ({ playable: 'Playable', 'pending-review': 'Pending review', 'not-imported': 'Not imported yet', unavailable: 'Unavailable' })[s]);
    const onlyA = A.categories.filter(c => !B.categories.includes(c)), onlyB = B.categories.filter(c => !A.categories.includes(c));
    const maxBytes = Math.max(fa ? fa.bytes : 0, fb ? fb.bytes : 0) || 1;
    render($('#cmp-out', el), html`
      <section class="section" style="margin-top:24px">
        ${ca && cb ? html`${sliderHTML(cb, ca, B.version, A.version, 'First screen')}<p class="small muted" style="margin-top:8px">Both pictures are the first screen a new player sees, captured the same way by the archive check (1280×720, software renderer).</p>`
          : html`<div class="side-by-side">${[[A, ca], [B, cb]].map(([v, c]) => html`<div><div class="glass" style="padding:6px">${c ? html`<img src="${c}" alt="${v.version}, first screen" style="border-radius:12px;width:100%;aspect-ratio:16/9;object-fit:cover">` : html`<div class="empty" style="aspect-ratio:16/9;display:grid;place-items:center">No archive picture of ${v.version} yet</div>`}</div><p class="small muted" style="margin-top:6px">${v.version}</p></div>`)}</div>`}
      </section>
      <section class="section split" style="margin-top:24px">
        <div class="glass panel" style="overflow-x:auto">
          <table class="cmp-table"><thead><tr><th></th><th>${A.version}</th><th>${B.version}</th></tr></thead><tbody>${rows}</tbody></table>
          <p class="small muted" style="margin-top:10px">* Measured in the archive check on a shared server with a software renderer. Use these to compare builds with each other only; a phone or a gaming PC will be very different.</p>
        </div>
        <div class="stack">
          <div class="glass panel"><h3>File size</h3>
            <div class="bars" style="margin-top:12px">
              <div class="bar-row"><span>${A.version}</span><div class="track"><div class="fill" style="width:${fa ? (fa.bytes / maxBytes * 100).toFixed(1) : 0}%"></div></div><span>${fa ? fmtBytes(fa.bytes) : '—'}</span></div>
              <div class="bar-row b"><span>${B.version}</span><div class="track"><div class="fill" style="width:${fb ? (fb.bytes / maxBytes * 100).toFixed(1) : 0}%"></div></div><span>${fb ? fmtBytes(fb.bytes) : '—'}</span></div>
            </div>
          </div>
          <div class="glass panel"><h3>What each one has</h3>
            <div class="grid g2" style="margin-top:12px">
              <div><h4>${A.version}</h4><ul class="ticks" style="margin-top:8px">${A.features.slice(0, 7).map(x => html`<li>${x}</li>`)}</ul></div>
              <div><h4>${B.version}</h4><ul class="ticks" style="margin-top:8px">${B.features.slice(0, 7).map(x => html`<li>${x}</li>`)}</ul></div>
            </div>
            ${onlyA.length || onlyB.length ? html`<p class="small muted" style="margin-top:12px">${onlyB.length ? `Only ${B.version}: ${onlyB.join(', ')}. ` : ''}${onlyA.length ? `Only ${A.version}: ${onlyA.join(', ')}.` : ''}</p>` : ''}
          </div>
        </div>
      </section>
      <section class="section" style="margin-top:24px">
        <div class="section-head"><h2>Play both</h2><p>Both builds run at once in their own sealed sandboxes. This is heavy on phones.</p><span class="spacer"></span>
          ${ma.status === 'playable' && mb.status === 'playable' ? html`<button class="btn" id="cmp-run">${icon('play')}Start both</button>` : html`<span class="badge warn">Both must be playable</span>`}</div>
        <div class="side-by-side" id="cmp-frames"></div>
      </section>`);
    wireSliders(el);
    const run = $('#cmp-run', el);
    if (run) run.addEventListener('click', () => {
      render($('#cmp-frames', el), html`${[[A, ma], [B, mb]].map(([v, m]) => html`<div><div class="frame"><iframe title="${v.version}, archived build" src="${m.src}" sandbox="allow-scripts allow-pointer-lock" referrerpolicy="no-referrer"></iframe></div><p class="small muted" style="margin-top:6px">${v.version}</p></div>`)}`);
      run.disabled = true; award('time-traveler', 'Time traveler'); toast('Both builds are running offline.');
    });
    $$('input[type=range]', el).forEach(r => r.addEventListener('input', () => award('spotter', 'Spotter'), { once: true }));
  }
  draw();
  return { update(arg2) { const [x, y] = (arg2 || '').split('--'); if (ctx.byId[x] && ctx.byId[y]) { a = x; b = y; $('#cmp-a', el).value = a; $('#cmp-b', el).value = b; draw(); } } };
}
