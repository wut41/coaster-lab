/* HEARTLINE · audio.js — every sound is synthesised live with Web Audio:
   wind that rises with v², wheel roar driven by the normal force, the lift-hill
   chain dog clacking once per 0.3 m, magnetic-brake hiss, and a slow generative
   score whose chords follow the ride's energy. No samples. */
(function (HL) {
  'use strict';
  function createAudio() {
    let ctx = null, master, wind, windF, roar, roarF, hiss, hissF, music, chainBuf, on = false, chainAcc = 0;
    let padVoices = [], nextChord = 0, chordIx = 0;
    const CHORDS = [ // A minor → F → C → G → (Am / Em / Dm / E)
      [57, 60, 64, 69], [53, 57, 60, 65], [48, 55, 60, 64], [55, 59, 62, 67],
      [57, 60, 64, 72], [52, 55, 59, 64], [50, 57, 62, 65], [52, 56, 59, 64],
    ];
    const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

    function noiseBuf(sec, brown) {
      const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0);
      let last = 0;
      for (let i = 0; i < d.length; i++) {
        const w = Math.random() * 2 - 1;
        if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
      }
      return b;
    }
    function loopSrc(buf) { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s; }

    function init() {
      if (ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4;
      comp.connect(master);
      const white = noiseBuf(2, false), brown = noiseBuf(3, true);
      // wind
      windF = ctx.createBiquadFilter(); windF.type = 'bandpass'; windF.Q.value = 0.6; windF.frequency.value = 500;
      wind = ctx.createGain(); wind.gain.value = 0;
      loopSrc(white).connect(windF); windF.connect(wind); wind.connect(comp);
      // wheel roar
      roarF = ctx.createBiquadFilter(); roarF.type = 'lowpass'; roarF.frequency.value = 180; roarF.Q.value = 2;
      roar = ctx.createGain(); roar.gain.value = 0;
      loopSrc(brown).connect(roarF); roarF.connect(roar); roar.connect(comp);
      // brake hiss
      hissF = ctx.createBiquadFilter(); hissF.type = 'bandpass'; hissF.frequency.value = 2600; hissF.Q.value = 1.4;
      hiss = ctx.createGain(); hiss.gain.value = 0;
      loopSrc(white).connect(hissF); hissF.connect(hiss); hiss.connect(comp);
      // chain click
      chainBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.05), ctx.sampleRate);
      const cd = chainBuf.getChannelData(0);
      for (let i = 0; i < cd.length; i++) { const t = i / ctx.sampleRate; cd[i] = (Math.random() * 2 - 1) * Math.exp(-t * 160) + Math.sin(t * 2 * Math.PI * 1900) * Math.exp(-t * 90) * 0.6; }
      // score
      music = ctx.createGain(); music.gain.value = 0.0;
      const mf = ctx.createBiquadFilter(); mf.type = 'lowpass'; mf.frequency.value = 1100; mf.Q.value = 0.4;
      const delay = ctx.createDelay(1.0); delay.delayTime.value = 0.42;
      const fb = ctx.createGain(); fb.gain.value = 0.32;
      music.connect(mf); mf.connect(comp); mf.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(comp);
      for (let i = 0; i < 4; i++) {
        const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
        o1.type = 'sawtooth'; o2.type = 'triangle'; o2.detune.value = 7; o1.detune.value = -5;
        g.gain.value = 0.05; o1.connect(g); o2.connect(g); g.connect(music); o1.start(); o2.start();
        padVoices.push({ o1, o2, g });
      }
      const sub = ctx.createOscillator(), sg = ctx.createGain(); sub.type = 'sine'; sg.gain.value = 0.09; sub.connect(sg); sg.connect(music); sub.start();
      padVoices.sub = sub;
    }

    function setChord(t) {
      const ch = CHORDS[chordIx % CHORDS.length];
      padVoices.forEach((v, i) => {
        const f = mtof(ch[i] - 12 + (i === 3 ? 12 : 0));
        v.o1.frequency.setTargetAtTime(f, t, 0.6); v.o2.frequency.setTargetAtTime(f * 2, t, 0.6);
      });
      padVoices.sub.frequency.setTargetAtTime(mtof(ch[0] - 24), t, 0.5);
      chordIx++;
    }

    // s: { v, gV, kind, dist (camera→train m), pov, dt, playing }
    function update(s) {
      if (!ctx || !on) return;
      const t = ctx.currentTime;
      const near = s.pov ? 1 : 1 / (1 + s.dist / 35);
      const v = s.playing ? s.v : 0;
      wind.gain.setTargetAtTime(Math.min(0.55, (v * v) / 1800) * (s.pov ? 1 : 0.45 * near), t, 0.08);
      windF.frequency.setTargetAtTime(300 + v * 38, t, 0.1);
      roar.gain.setTargetAtTime(Math.min(0.9, v / 40) * (0.5 + 0.25 * Math.abs(s.gV)) * near, t, 0.06);
      roarF.frequency.setTargetAtTime(90 + v * 4.5, t, 0.1);
      hiss.gain.setTargetAtTime(s.kind === 'brakes' && v > 3 ? 0.22 * near : 0, t, 0.08);
      if (s.kind === 'lift' && s.playing) {
        chainAcc += v * s.dt;
        while (chainAcc > 0.32) {
          chainAcc -= 0.32;
          const src = ctx.createBufferSource(), g = ctx.createGain();
          src.buffer = chainBuf; src.playbackRate.value = 0.9 + Math.random() * 0.2; g.gain.value = 0.5 * near;
          src.connect(g); g.connect(master); src.start(t + Math.random() * 0.01);
        }
      }
      // score swells with speed, chords move every ~4.5 s
      music.gain.setTargetAtTime(0.16 + Math.min(0.18, v / 220), t, 0.8);
      if (t > nextChord) { setChord(t); nextChord = t + 4.6; }
    }

    return {
      get on() { return on; },
      toggle() {
        init();
        if (!ctx) return false;
        on = !on;
        if (ctx.state === 'suspended') ctx.resume();
        master.gain.setTargetAtTime(on ? 0.9 : 0, ctx.currentTime, 0.2);
        return on;
      },
      enable() { if (!on) this.toggle(); return on; },
      update,
    };
  }
  HL.createAudio = createAudio;
})(globalThis.HL = globalThis.HL || {});
