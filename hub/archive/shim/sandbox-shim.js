/* Coaster Lab Time Machine: archive sandbox shim.
 *
 * Injected (inline, first thing in <head>) into every archived build the Hub serves. It runs before the game's own
 * scripts and makes the old build safe to play offline:
 *
 *   - storage lives in memory only (nothing reaches the player's real saves, and nothing persists between plays);
 *   - every network API (fetch, XMLHttpRequest, WebSocket, EventSource, sendBeacon) fails as if offline, so no
 *     archived build can reach Supabase, accounts, payments, multiplayer or any other live service;
 *   - pop-ups, service workers and the test-harness switch are locked off;
 *   - each block is reported to the Hub page with postMessage so the player can see what was stopped.
 *
 * This is the second line of defence. The first is the browser itself: the build runs in an <iframe sandbox> without
 * allow-same-origin (an opaque origin with no cookies or storage of the Hub), from a separate archive origin, under a
 * strict Content-Security-Policy whose connect-src allows no live service. See docs/hub/SECURITY.md.
 *
 * Keep this file dependency free and ES2018 so the oldest builds can run it. It must never read or set real
 * credentials and must never enable any owner or test switch.
 */
(function () {
  'use strict';
  var report = function (kind, detail) {
    try { parent.postMessage({ source: 'coaster-lab-archive', kind: kind, detail: String(detail || '').slice(0, 160) }, '*'); } catch (e) { /* no parent */ }
  };
  var def = function (obj, key, value) {
    try { Object.defineProperty(obj, key, { value: value, configurable: false, writable: false, enumerable: false }); } catch (e) { /* already locked */ }
  };

  // ---- 1. in-memory storage
  function MemoryStorage(seed) {
    var data = Object.create(null);
    if (seed) for (var k in seed) data[k] = String(seed[k]);
    var api = {
      getItem: function (k) { k = String(k); return k in data ? data[k] : null; },
      setItem: function (k, v) { data[String(k)] = String(v); },
      removeItem: function (k) { delete data[String(k)]; },
      clear: function () { data = Object.create(null); },
      key: function (i) { var ks = Object.keys(data); return i < ks.length ? ks[i] : null; }
    };
    Object.defineProperty(api, 'length', { get: function () { return Object.keys(data).length; } });
    return new Proxy(api, {
      get: function (t, p) { if (p in t) return t[p]; return typeof p === 'string' && p in data ? data[p] : undefined; },
      set: function (t, p, v) { if (p in t) return false; data[String(p)] = String(v); return true; },
      deleteProperty: function (t, p) { delete data[String(p)]; return true; },
      has: function (t, p) { return p in t || p in data; },
      ownKeys: function () { return Object.keys(data); },
      getOwnPropertyDescriptor: function (t, p) { return p in data ? { value: data[p], enumerable: true, configurable: true, writable: true } : undefined; }
    });
  }
  // the first-visit trailer streams a large video; an archive visit skips it
  def(window, 'localStorage', MemoryStorage({ 'coasterlab.v10.trailerSeen': '1' }));
  def(window, 'sessionStorage', MemoryStorage());
  var jar = '';
  try { Object.defineProperty(document, 'cookie', { configurable: false, get: function () { return jar; }, set: function () { /* ignored */ } }); } catch (e) { /* locked */ }
  def(window, 'indexedDB', undefined);
  def(window, 'caches', undefined);

  // ---- 2. no network
  var offline = function (what) { report('blocked', what); return new TypeError('Offline: this archived build cannot use the network (' + what + ').'); };
  def(window, 'fetch', function (input) {
    var u = typeof input === 'string' ? input : (input && input.url) || '';
    // the browser itself loads three.js through the import map; nothing else is fetched
    return Promise.reject(offline('fetch ' + u.split('?')[0]));
  });
  function BlockedXHR() {
    var x = this; x.readyState = 0; x.status = 0; x.responseText = ''; x.response = null;
    x.open = function (m, u) { x._u = u; x.readyState = 1; };
    x.setRequestHeader = function () {};
    x.getAllResponseHeaders = function () { return ''; };
    x.getResponseHeader = function () { return null; };
    x.abort = function () {};
    x.addEventListener = function (t, f) { x['on' + t] = f; };
    x.removeEventListener = function () {};
    x.send = function () {
      report('blocked', 'xhr ' + String(x._u || '').split('?')[0]);
      setTimeout(function () { x.readyState = 4; if (x.onerror) x.onerror(new Event('error')); if (x.onloadend) x.onloadend(new Event('loadend')); }, 0);
    };
  }
  def(window, 'XMLHttpRequest', BlockedXHR);
  var Refuse = function (name) {
    return function (u) { throw offline(name + ' ' + String(u || '').split('?')[0]); };
  };
  def(window, 'WebSocket', Refuse('websocket'));
  def(window, 'EventSource', Refuse('eventsource'));
  def(window, 'RTCPeerConnection', Refuse('webrtc'));
  def(window, 'webkitRTCPeerConnection', Refuse('webrtc'));
  if (navigator.sendBeacon) def(navigator, 'sendBeacon', function (u) { report('blocked', 'beacon ' + String(u).split('?')[0]); return false; });
  try {
    if (navigator.serviceWorker) def(navigator, 'serviceWorker', { register: function () { report('blocked', 'service worker'); return Promise.reject(new Error('Disabled in the archive')); }, getRegistrations: function () { return Promise.resolve([]); }, addEventListener: function () {} });
  } catch (e) { /* not available */ }

  // ---- 3. no pop-ups, no owner or test switches
  def(window, 'open', function (u) { report('blocked', 'window.open ' + String(u || '').split('?')[0]); return null; });
  def(window, '__coasterTestHarness', false);
  def(window, '__coasterArchive', true);

  // ---- 4. tell the Hub what happened
  document.addEventListener('securitypolicyviolation', function (e) { report('csp', e.violatedDirective + ' ' + String(e.blockedURI).split('?')[0]); });
  window.addEventListener('error', function (e) { report('error', e.message); });
  window.addEventListener('unhandledrejection', function (e) {
    var m = e.reason && e.reason.message ? e.reason.message : String(e.reason);
    if (m.indexOf('Offline: this archived build') === 0) { e.preventDefault(); return; }
    report('error', m);
  });
  window.addEventListener('load', function () { report('loaded', document.title); });
  // a keyboard shortcut the Hub's Return button also uses: Escape twice quickly asks the Hub to leave
  var lastEsc = 0;
  window.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var t = Date.now(); if (t - lastEsc < 450) report('exit', 'escape'); lastEsc = t;
  }, true);
})();
