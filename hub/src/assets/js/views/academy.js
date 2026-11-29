// Academy: short physics lessons with live demos, quizzes and badges. Progress stays in this browser only.
import { html, render, icon, $, $$, on, store, award, reduced, toast } from '../lib/dom.js';

const G = 9.81;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#888';

// A cart rolling over a fixed hill profile. Energy is integrated along the curve with rolling friction and drag.
function energyDemo(canvas, readout, opts) {
  const ctx2 = canvas.getContext('2d');
  const prof = x => { // height in metres for x in [0,1]
    const h = opts.height;
    if (x < 0.18) return h * (0.55 + 0.45 * Math.sin((x / 0.18) * Math.PI / 2));
    if (x < 0.4) return h * (0.5 + 0.5 * Math.cos(((x - 0.18) / 0.22) * Math.PI)) ;
    if (x < 0.62) return h * 0.62 * (0.5 - 0.5 * Math.cos(((x - 0.4) / 0.22) * Math.PI * 2)) ;
    if (x < 0.84) return h * 0.3 * (0.5 - 0.5 * Math.cos(((x - 0.62) / 0.22) * Math.PI * 2));
    return 0;
  };
  const L = 220; // metres of track the profile spans horizontally
  let s = 0.0, v = 0.6, raf = 0, done = false, last = 0, peak = 0;
  function reset() { s = 0.18 * 0.999; v = 0.6; done = false; peak = 0; }
  function step(dt) {
    const x = s, dx = 0.001, slope = (prof(Math.min(1, x + dx)) - prof(Math.max(0, x - dx))) / (2 * dx * L);
    const ang = Math.atan(slope);
    const a = -G * Math.sin(ang) - opts.friction * G * Math.cos(ang) * Math.sign(v) - 0.0009 * opts.friction * 10 * v * Math.abs(v);
    v += a * dt;
    s += (v * Math.cos(ang) * dt) / L;
    if (s < 0) { s = 0; v = Math.abs(v) * 0.2; }
    if (s >= 1) { s = 1; done = true; }
    if (Math.abs(v) < 0.02 && Math.abs(slope) < 0.02) done = true;
    peak = Math.max(peak, Math.abs(v));
  }
  function draw() {
    const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    ctx2.setTransform(dpr, 0, 0, dpr, 0, 0); ctx2.clearRect(0, 0, w, h);
    const pad = 24, maxH = 80, Y = y => h - pad - (y / maxH) * (h - pad * 2), X = x => pad + x * (w - pad * 2);
    ctx2.strokeStyle = css('--line-2'); ctx2.lineWidth = 1; ctx2.setLineDash([3, 6]);
    [0, 20, 40, 60, 80].forEach(m => { ctx2.beginPath(); ctx2.moveTo(pad, Y(m)); ctx2.lineTo(w - pad, Y(m)); ctx2.stroke(); ctx2.fillStyle = css('--ink-4'); ctx2.font = '11px system-ui'; ctx2.fillText(m + ' m', 2, Y(m) - 3); });
    ctx2.setLineDash([]);
    ctx2.beginPath(); for (let i = 0; i <= 200; i++) { const x = i / 200; i ? ctx2.lineTo(X(x), Y(prof(x))) : ctx2.moveTo(X(x), Y(prof(x))); }
    ctx2.strokeStyle = css('--accent'); ctx2.lineWidth = 3; ctx2.stroke();
    const cx = X(s), cy = Y(prof(s));
    ctx2.fillStyle = css('--support'); ctx2.beginPath(); ctx2.arc(cx, cy - 7, 7, 0, Math.PI * 2); ctx2.fill();
    const hNow = prof(s), pe = G * hNow, ke = 0.5 * v * v, tot = G * opts.height;
    readout({ speed: Math.abs(v), height: hNow, pe: pe / tot, ke: ke / tot, lost: Math.max(0, 1 - (pe + ke) / tot), peak });
  }
  function loop(t) {
    const dt = Math.min(0.05, (t - (last || t)) / 1000) * opts.speed; last = t;
    for (let i = 0; i < 8 && !done; i++) step(dt / 8);
    draw();
    raf = done ? 0 : requestAnimationFrame(loop);
  }
  function run() { cancelAnimationFrame(raf); reset(); last = 0; if (reduced()) { while (!done) step(0.02); draw(); } else raf = requestAnimationFrame(loop); }
  reset(); draw();
  return { run, redraw: draw, destroy() { cancelAnimationFrame(raf); } };
}

// Vertical loop: what happens to speed and rider G as the loop gets bigger or the train enters slower.
function loopDemo(canvas, readout, opts) {
  const c = canvas.getContext('2d'); let raf = 0, th = 0, last = 0;
  function calc(theta) { // theta 0 at bottom, PI at top
    const r = opts.radius, h = r * (1 - Math.cos(theta)), v2 = opts.entry * opts.entry - 2 * G * h;
    const v = v2 > 0 ? Math.sqrt(v2) : 0;
    const g = v2 > 0 ? (v2 / (G * r)) + Math.cos(theta) : -1;
    return { v, g, ok: v2 > 0 && g > 0 };
  }
  function draw() {
    const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
    const R = Math.min(h * 0.4, w * 0.3) * (opts.radius / 25), cx = w / 2, cy = h - 18 - R;
    c.strokeStyle = css('--line-2'); c.lineWidth = 1; c.beginPath(); c.moveTo(10, h - 18); c.lineTo(w - 10, h - 18); c.stroke();
    let fail = null;
    for (let i = 0; i < 120; i++) {
      const a = (i / 120) * Math.PI * 2, b = ((i + 1) / 120) * Math.PI * 2, r = calc(a);
      if (!r.ok && !fail) fail = a;
      c.strokeStyle = !r.ok ? css('--red') : r.g > 5 ? css('--amber') : css('--accent'); c.lineWidth = 4;
      c.beginPath(); c.moveTo(cx + Math.sin(a) * R, cy + Math.cos(a) * R); c.lineTo(cx + Math.sin(b) * R, cy + Math.cos(b) * R); c.stroke();
    }
    const t = fail != null && th > fail ? fail : th, p = calc(t);
    c.fillStyle = css('--support'); c.beginPath(); c.arc(cx + Math.sin(t) * R, cy + Math.cos(t) * R, 7, 0, Math.PI * 2); c.fill();
    const top = calc(Math.PI), bottom = calc(0);
    readout({ now: p, top, bottom, fail });
  }
  function loop(ts) { const dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts; th = (th + dt * 1.6) % (Math.PI * 2); draw(); raf = requestAnimationFrame(loop); }
  function start() { cancelAnimationFrame(raf); if (reduced()) { th = Math.PI; draw(); } else raf = requestAnimationFrame(loop); }
  start();
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? start() : cancelAnimationFrame(raf)));
  io.observe(canvas);
  return { redraw: draw, destroy() { cancelAnimationFrame(raf); io.disconnect(); } };
}

export async function mount(el, ctx, arg) {
  const A = ctx.data.content.academy;
  const prog = store.get('academy', { lessons: [], quizzes: {} });
  const save = () => store.set('academy', prog);
  let cur = A.lessons.find(l => l.id === arg) || A.lessons[0];
  let demo = null;
  render(el, html`
  <div class="wrap">
    <header class="page-head">
      <p class="eyebrow">Coaster Playground Academy</p>
      <h1>The physics behind every drop</h1>
      <p class="lede">Five short lessons with demos you can play with, a quiz and badges. Your progress is saved in this browser only, with no account.</p>
      <div class="row" style="margin-top:16px;max-width:520px"><div class="progress" style="flex:1" aria-hidden="true"><i id="a-bar"></i></div><span class="small muted" id="a-pct"></span></div>
    </header>
    <div class="seg lesson-tabs" role="tablist" aria-label="Lessons" id="a-tabs"></div>
    <section class="glass panel" style="margin-top:16px" id="a-lesson" aria-live="polite"></section>
    <section class="section"><div class="section-head"><h2>Quiz</h2><p class="muted small">Pick an answer to see why.</p></div><div class="grid g2" id="a-quiz"></div></section>
    <section class="section"><div class="section-head"><h2>Challenges</h2></div><div class="grid g2" id="a-ch"></div></section>
    <section class="section"><div class="section-head"><h2>Badges</h2><p class="muted small">Earned here and in the Time Machine.</p></div><div class="row" style="gap:18px" id="a-badges"></div></section>
  </div>`);

  function bar() {
    const total = A.lessons.length + A.quizzes.length, n = prog.lessons.length + Object.values(prog.quizzes).filter(Boolean).length;
    $('#a-bar', el).style.width = Math.round((n / total) * 100) + '%';
    $('#a-pct', el).textContent = `${n} of ${total} done`;
  }
  function tabs() {
    render($('#a-tabs', el), html`${A.lessons.map((l, i) => html`<button role="tab" data-lesson="${l.id}" aria-selected="${l === cur}" aria-pressed="${l === cur}">${prog.lessons.includes(l.id) ? '✓ ' : ''}${i + 1}. ${l.title.split(':')[0]}</button>`)}`);
  }
  function lesson() {
    if (demo) { demo.destroy(); demo = null; }
    const l = cur, done = prog.lessons.includes(l.id);
    render($('#a-lesson', el), html`
      <div class="row"><span class="badge plain">${l.level}</span>${done ? html`<span class="badge ok">Done</span>` : ''}</div>
      <h2 style="margin-top:10px">${l.title}</h2>
      <div class="${l.demo ? 'lab' : ''}" style="margin-top:16px">
        <div class="stack">
          ${l.body.map(p => html`<p class="ink2">${p}</p>`)}
          ${l.formula ? html`<p class="mono" style="font-size:18px;margin-top:6px">${l.formula}</p>` : ''}
          ${l.demo === 'energy' ? html`<canvas id="a-cv" aria-label="A cart rolls over three hills. Use the sliders to change the first drop and the friction."></canvas>` : ''}
          ${l.demo === 'loop' ? html`<canvas id="a-cv" aria-label="A train goes round a vertical loop. Use the sliders to change the loop size and entry speed."></canvas>` : ''}
        </div>
        ${l.demo === 'energy' ? html`<div class="controls glass panel">
          <label class="field">First drop <output id="o-h">40 m</output><input type="range" id="s-h" min="15" max="75" value="40"></label>
          <label class="field">Friction <output id="o-f">Low</output><input type="range" id="s-f" min="0" max="30" value="4"></label>
          <button class="btn primary" id="a-run">${icon('play')}Release the cart</button>
          <div class="readout"><div class="stat"><b id="r-v">0</b><span>Speed (m/s)</span></div><div class="stat"><b id="r-pk">0</b><span>Top speed (m/s)</span></div></div>
          <div class="bars" aria-label="Energy split"><div class="bar-row"><span>Height energy</span><div class="track"><div class="fill" id="b-pe"></div></div></div><div class="bar-row"><span>Speed energy</span><div class="track"><div class="fill" id="b-ke"></div></div></div><div class="bar-row"><span>Lost to friction</span><div class="track"><div class="fill" id="b-l"></div></div></div></div>
          <p class="small muted">A teaching model, not the game's own engine.</p></div>` : ''}
        ${l.demo === 'loop' ? html`<div class="controls glass panel">
          <label class="field">Loop radius <output id="o-r">12 m</output><input type="range" id="s-r" min="5" max="25" value="12"></label>
          <label class="field">Entry speed <output id="o-e">26 m/s</output><input type="range" id="s-e" min="10" max="40" value="26"></label>
          <div class="readout"><div class="stat"><b id="r-top">0</b><span>G at the top</span></div><div class="stat"><b id="r-bot">0</b><span>G at the bottom</span></div></div>
          <p class="small" id="r-msg"></p>
          <p class="small muted">Orange means more than 5 G; red means the train cannot make it. Friction is ignored here.</p></div>` : ''}
      </div>
      <div class="row" style="margin-top:20px"><button class="btn ${done ? 'ghost' : 'primary'}" data-act="done">${done ? 'Lesson finished' : 'Mark lesson as finished'}</button>
        ${A.lessons[A.lessons.indexOf(l) + 1] ? html`<button class="btn ghost" data-lesson="${A.lessons[A.lessons.indexOf(l) + 1].id}">Next lesson${icon('right')}</button>` : ''}</div>`);
    const cv = $('#a-cv', el);
    if (l.demo === 'energy') {
      const opts = { height: 40, friction: 0.004, speed: 1.6 };
      const fm = f => f < 0.002 ? 'None' : f < 0.01 ? 'Low' : f < 0.02 ? 'Medium' : 'High';
      demo = energyDemo(cv, r => { $('#r-v', el).textContent = r.speed.toFixed(1); $('#r-pk', el).textContent = r.peak.toFixed(1); $('#b-pe', el).style.width = Math.max(0, r.pe * 100) + '%'; $('#b-ke', el).style.width = Math.max(0, r.ke * 100) + '%'; $('#b-l', el).style.width = r.lost * 100 + '%'; }, opts);
      $('#s-h', el).addEventListener('input', e => { opts.height = +e.target.value; $('#o-h', el).textContent = opts.height + ' m'; demo.redraw(); });
      $('#s-f', el).addEventListener('input', e => { opts.friction = +e.target.value / 1000; $('#o-f', el).textContent = fm(opts.friction); award('lab-partner', 'Lab partner'); badges(); });
      $('#a-run', el).addEventListener('click', () => demo.run());
    }
    if (l.demo === 'loop') {
      const opts = { radius: 12, entry: 26 };
      demo = loopDemo(cv, r => {
        $('#r-top', el).textContent = r.top.g > 0 ? r.top.g.toFixed(1) : '—'; $('#r-bot', el).textContent = r.bottom.g.toFixed(1);
        const need = Math.sqrt(5 * G * opts.radius);
        $('#r-msg', el).textContent = r.fail != null ? `Too slow: this loop needs about ${need.toFixed(0)} m/s at the bottom.` : r.bottom.g > 6 ? 'It makes it, but the bottom is brutal. Real loops are teardrop-shaped to fix this.' : 'Smooth and safe.';
      }, opts);
      $('#s-r', el).addEventListener('input', e => { opts.radius = +e.target.value; $('#o-r', el).textContent = opts.radius + ' m'; });
      $('#s-e', el).addEventListener('input', e => { opts.entry = +e.target.value; $('#o-e', el).textContent = opts.entry + ' m/s'; });
    }
  }
  function quiz() {
    render($('#a-quiz', el), html`${A.quizzes.map(q => { const a = prog.quizzes[q.id]; return html`<div class="glass panel quiz" data-q="${q.id}"><p style="font-weight:600">${q.q}</p>${q.options.map((o, i) => html`<button class="opt ${a != null ? (i === q.answer ? 'right' : '') : ''}" data-opt="${i}" ${a != null ? 'disabled' : ''}>${o}</button>`)}${a != null ? html`<p class="why">${q.why}</p>` : ''}</div>`; })}`);
  }
  function challenges() {
    render($('#a-ch', el), html`${A.challenges.map(c => html`<div class="glass panel"><h3>${c.title}</h3><p class="small ink2" style="margin-top:6px">${c.text}</p></div>`)}`);
  }
  function badges() {
    const got = store.get('badges', {});
    render($('#a-badges', el), html`${A.badges.map(b => html`<div class="badge-medal ${got[b.id] ? 'on' : ''}"><div class="m" aria-hidden="true">${b.icon}</div><b>${b.name}</b><span>${got[b.id] ? 'Earned' : b.rule}</span></div>`)}`);
  }
  function checkBadges() {
    if (prog.lessons.length >= 1) award('first-lesson', 'First lesson');
    if (prog.lessons.length >= A.lessons.length) award('all-lessons', 'Graduate');
    const answered = A.quizzes.filter(q => prog.quizzes[q.id] != null);
    if (answered.length === A.quizzes.length && answered.every(q => prog.quizzes[q.id] === true)) award('quiz-ace', 'Quiz ace');
    badges(); bar();
  }
  on(el, 'click', '[data-lesson]', (e, b) => { cur = A.lessons.find(l => l.id === b.dataset.lesson); tabs(); lesson(); history.replaceState(null, '', '#academy'); $('#a-lesson', el).scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' }); });
  on(el, 'click', '[data-act="done"]', () => { if (!prog.lessons.includes(cur.id)) { prog.lessons.push(cur.id); save(); toast('Lesson finished', 'ok'); } tabs(); lesson(); checkBadges(); });
  on(el, 'click', '[data-opt]', (e, b) => {
    const box = b.closest('[data-q]'), q = A.quizzes.find(x => x.id === box.dataset.q); if (prog.quizzes[q.id] != null) return;
    const i = +b.dataset.opt; prog.quizzes[q.id] = i === q.answer; save();
    quiz(); const nb = $(`[data-q="${q.id}"] [data-opt="${i}"]`, el); if (i !== q.answer) nb.classList.add('wrong');
    checkBadges();
  });
  tabs(); lesson(); quiz(); challenges(); badges(); bar();
  const onTheme = () => demo && demo.redraw();
  window.addEventListener('hub:theme', onTheme);
  return { destroy() { if (demo) demo.destroy(); window.removeEventListener('hub:theme', onTheme); } };
}
