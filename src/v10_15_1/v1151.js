// ---- [V10.15.1] privacy note for the play counter (security review L9)
// ⚙ Settings → Help gets a short Privacy note that says what the anonymous play counter sends, with a button that stops
// it on this device (the same switch as opening the game with ?count=off) and one that turns it back on.
const PRIV1151 = { off: 'coasterlab.v10106.playOff' };
function privOff1151() { try { return localStorage.getItem(PRIV1151.off) === '1' } catch (e) { return false } }
function privHTML1151() {
  const off = privOff1151();
  return '<div id="priv1151"><h4 class="h7">Privacy</h4><p class="priv1151">Coaster Sandbox counts plays so we know how many people play and for how long. It sends a random number for this device, phone / tablet / computer, the browser name, signed in yes or no and the game version. Never your name, email or account. Bug reports only include what the report window shows.</p>'
    + '<div class="row7"><button class="btn" type="button" data-priv1151="' + (off ? 'on' : 'off') + '">' + (off ? '📊 Count my plays again' : '🚫 Stop counting my plays') + '</button></div>'
    + (off ? '<p class="priv1151">Plays on this device are not counted.</p>' : '') + '</div>';
}
function privSet1151(off) {
  try { if (off) localStorage.setItem(PRIV1151.off, '1'); else localStorage.removeItem(PRIV1151.off) } catch (e) {}
  try { if (off && typeof PLAY1106 !== 'undefined') { PLAY1106.state = 'off'; PLAY1106.why = 'turned off on this device'; if (PLAY1106.timer) { clearInterval(PLAY1106.timer); PLAY1106.timer = 0 } } } catch (e) {}
}
{
  const r0 = renderOv7;
  renderOv7 = function () {
    r0();
    try { const o = $('#ov7'); if (o.dataset.k !== 'goals') { const b = $('#ov7B'); if (b && !b.querySelector('#priv1151')) b.insertAdjacentHTML('beforeend', privHTML1151()) } } catch (e) {}
  };
  $('#ov7').addEventListener('click', e => {
    const b = e.target.closest('[data-priv1151]'); if (!b) return;
    privSet1151(b.dataset.priv1151 === 'off');
    try { const w = $('#priv1151'); if (w) w.outerHTML = privHTML1151() } catch (e) {}
    try { say(privOff1151() ? '🚫 Plays on this device are no longer counted' : '📊 Plays on this device are counted again') } catch (e) {}
  });
}
setTimeout(() => { if (window.__coasterDebug) window.__coasterDebug.v1151 = {
  off: () => privOff1151(), set: off => privSet1151(!!off),
  pending: () => AUTH10.pending ? { uid: AUTH10.pending.uid, email: AUTH10.pending.email, rec: AUTH10.pending.rec } : null,
  linkErr: c => linkErr1151(c)
} }, 0);
