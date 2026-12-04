/* sound.js - QSound: the QCell concept's sound design. Pure Web Audio, made in code: nothing to download, nothing licensed.
   THE STANDARD: felt, not heard. The page plays at -32 LUFS (+-2), no peak above -10 dBFS, set by ONE
   constant (LIVE_GAIN). Effects only: no music, no bed. It starts on the visitor's first touch (the first swipe on the hero:
   the inline first-swipe script + sound-unlock.js), with no intro page and no instruction. No ConvolverNode.

   THE API
   QSound.play(name, opts)      plays a named effect if the sound is on (opts.pan -1..1, opts.gain 0..1.5, opts.rate pitch factor)
   QSound.define(name, fn)      a section adds its own effect in its own file:
                                  QSound.define('dial-tick', function (k, t, o) { k.noise(t, .016, 'bandpass', 2800, 2500, 2.2, .2, .001); });
                                fn(k, t, o): t = the start time on the audio clock, o = the opts given to play(), k = the kit:
                                  k.osc(t, type, f0, f1, glideSec, attack, peak, decay, pan)      one enveloped oscillator
                                  k.noise(t, dur, filterType, f0, f1, q, peak, attack, pan)       one filtered noise burst
                                  k.bell(t, freq, peak, decay, pan)                                a soft glass bell
                                  k.ctx  (the AudioContext or the offline one)   k.out  (connect your own nodes here)   k.rnd()  (0..1)
                                Keep peaks at .05-.35: the master brings everything to the page level.
   QSound.duck(level, sec)      fades everything to `level` (0..1) over sec seconds (the power cut: QSound.duck(0, .25) ... QSound.duck(1, .8))
   QSound.on / QSound.muted     state · QSound.toggle() · QSound.mute(bool)
   QSound.ac() / start() / wants()   for sound-unlock.js and the first-swipe script (never call them from a section)
   Built in: hello, tap, tick, pop, whoosh, chime, rise, drop, swell.
   Video (tools\smooth.py): with window.__vt every call is logged to window.__sndlog and window.__renderSound renders it offline. */
(function (W) {
  'use strict';
  if (W.QSound) return;
  var M = Math, d = document;
  function rng(s) { var a = s >>> 0; return function () { a = a + 0x6D2B79F5 | 0; var t = M.imul(a ^ a >>> 15, 1 | a); t = t + M.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // the page level: felt, not heard (-32 LUFS; smooth.py prints PAGE SOUND LEVEL ... PASS/FIX and the factor to apply here)
  var LIVE_GAIN = 0.26;
  var DEFS = {};

  var NZ = {};
  function noiseData(R) {
    var n = M.round(R * 2); if (NZ[n]) return NZ[n];
    var a = new Float32Array(n), rr = rng(3); for (var i = 0; i < n; i++) a[i] = rr() * 2 - 1; return (NZ[n] = a);
  }
  function Engine(ctx) {
    var R = ctx.sampleRate, E = {}, r = rng(17);
    var NOISE = ctx.createBuffer(1, M.round(R * 2), R); NOISE.getChannelData(0).set(noiseData(R));
    var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 3; comp.attack.value = 0.005; comp.release.value = 0.3;
    var master = ctx.createGain(); master.gain.value = 0; var duck = ctx.createGain(); duck.gain.value = 1;
    comp.connect(duck); duck.connect(master); master.connect(ctx.destination);
    // space without a convolver: a short filtered feedback echo
    var dl = ctx.createDelay(0.6); dl.delayTime.value = 0.14; var fb = ctx.createGain(); fb.gain.value = 0.28; var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
    dl.connect(lp); lp.connect(fb); fb.connect(dl); var wet = ctx.createGain(); wet.gain.value = 0.3; lp.connect(wet); wet.connect(comp);
    var sfx = ctx.createGain(); sfx.gain.value = 1; sfx.connect(comp); var send = ctx.createGain(); send.gain.value = 0.38; sfx.connect(send); send.connect(dl);
    function kit(o) {
      o = o || {};
      var out = sfx, rate = o.rate || 1, gk = o.gain == null ? 1 : o.gain, basePan = o.pan || 0;
      if (gk !== 1) { out = ctx.createGain(); out.gain.value = gk; out.connect(sfx); }
      function pan(node, p) { p = M.max(-1, M.min(1, (p || 0) + basePan)); if (!ctx.createStereoPanner || !p) return node; var s = ctx.createStereoPanner(); s.pan.value = p; node.connect(s); return s; }
      function env(g, t, a, peak, dc) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setTargetAtTime(0, t + a, dc / 4); }
      function osc(t, type, f0, f1, fd, a, peak, dc, p) {
        var os = ctx.createOscillator(); os.type = type; os.frequency.setValueAtTime(f0 * rate, t); if (f1 !== f0) os.frequency.exponentialRampToValueAtTime(M.max(1, f1 * rate), t + fd);
        var g = ctx.createGain(); env(g, t, a, peak, dc); os.connect(g); pan(g, p).connect(out);
        os.start(t); os.stop(t + a + dc * 1.6 + 0.05);
      }
      function noise(t, dur, type, f0, f1, q, peak, a, p) {
        var s = ctx.createBufferSource(); s.buffer = NOISE; s.loop = true;
        var bq = ctx.createBiquadFilter(); bq.type = type; bq.Q.value = q; bq.frequency.setValueAtTime(f0, t); bq.frequency.exponentialRampToValueAtTime(M.max(1, f1), t + dur);
        var g = ctx.createGain(); env(g, t, a, peak, M.max(0.01, dur - a));
        s.connect(bq); bq.connect(g); pan(g, p).connect(out); s.start(t, r() * 1.5); s.stop(t + dur + 0.5);
      }
      function bell(t, f, v, dc, p) { [[1, 1], [2.76, 0.3], [5.4, 0.1]].forEach(function (h, i) { osc(t, 'sine', f * h[0], f * h[0], 0, 0.003, v * h[1], dc / (1 + i * 0.8), p); }); }
      return { ctx: ctx, out: out, osc: osc, noise: noise, bell: bell, rnd: r };
    }
    E.fx = function (name, t, o) { var f = DEFS[name]; if (!f) return; try { f(kit(o), t, o || {}); } catch (e) { /* a broken effect never breaks the page */ } };
    E.begin = function (t) { master.gain.setValueAtTime(0, t); master.gain.linearRampToValueAtTime(LIVE_GAIN, t + 0.05); };
    E.mute = function (m, t) { master.gain.cancelScheduledValues(t); master.gain.setTargetAtTime(m ? 0 : LIVE_GAIN, t, 0.12); };
    E.duck = function (lv, sec, t) { duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(M.max(0, M.min(1, lv)), t, M.max(0.01, sec / 3)); };
    return E;
  }

  /* ---- the built-in effects (warm, round, small: QCell's orange in sound) ---- */
  DEFS.hello = function (k, t) { k.noise(t, 1.0, 'bandpass', 220, 1800, 1.1, 0.2, 0.16, 0); k.bell(t + 0.16, 880, 0.26, 1.8, -0.12); k.bell(t + 0.3, 1318.5, 0.2, 2.1, 0.16); k.osc(t, 'sine', 110, 165, 0.7, 0.2, 0.12, 0.9); };
  DEFS.tap = function (k, t) { k.osc(t, 'sine', 880, 600, 0.06, 0.002, 0.3, 0.09); k.noise(t, 0.018, 'highpass', 4200, 4200, 0.7, 0.05, 0.001); };
  DEFS.tick = function (k, t) { k.noise(t, 0.016, 'bandpass', 2700, 2400, 2.2, 0.22, 0.001); k.osc(t, 'sine', 1700, 1700, 0, 0.001, 0.06, 0.03); };
  DEFS.pop = function (k, t) { k.osc(t, 'sine', 420, 760, 0.07, 0.003, 0.3, 0.12); };
  DEFS.whoosh = function (k, t) { k.noise(t, 0.9, 'bandpass', 240, 1600, 1.2, 0.17, 0.5, -0.2); k.noise(t + 0.08, 0.8, 'bandpass', 360, 2200, 1.6, 0.08, 0.45, 0.25); };
  DEFS.chime = function (k, t) { k.bell(t, 1174.7, 0.28, 2.2, -0.15); k.bell(t + 0.14, 1760, 0.24, 2.6, 0.15); k.bell(t + 0.3, 2349.3, 0.09, 2.4, 0); };
  DEFS.rise = function (k, t) { k.noise(t, 1.3, 'bandpass', 200, 2600, 1.4, 0.2, 1.0, 0); k.osc(t, 'sine', 146.8, 293.7, 1.2, 0.5, 0.14, 0.7); };
  DEFS.drop = function (k, t) { k.osc(t, 'sine', 320, 70, 0.5, 0.004, 0.3, 0.6); k.noise(t, 0.5, 'lowpass', 900, 120, 0.8, 0.14, 0.01); };
  DEFS.swell = function (k, t) { k.noise(t, 2.6, 'bandpass', 180, 1100, 0.9, 0.15, 2.2, 0); k.bell(t + 1.6, 587.3, 0.16, 3.5, -0.3); k.bell(t + 1.9, 880, 0.12, 3.5, 0.3); };

  var S = { on: false, muted: false };
  var logMode = !!W.__vt, ctx = null, eng = null, begun = false, listening = false;
  var UNL = !!W.SoundUnlock && !logMode;      // sound-unlock.js owns every gesture; our own listeners are only the fallback
  try { if (W.localStorage && localStorage.getItem('qc-mute') === '1') S.muted = true; } catch (e) { /* */ }
  if (logMode) W.__sndlog = [];
  function now() { return logMode ? performance.now() / 1000 : (ctx ? ctx.currentTime + 0.02 : 0); }
  function log(cmd, arg, o) { W.__sndlog.push({ t: now(), cmd: cmd, arg: arg, o: o }); }
  var EV = ['pointerdown', 'touchend', 'pointerup', 'click', 'keydown'], LO = { capture: true, passive: true };
  function listen(on) {
    if (UNL || on === listening) return; listening = on;
    EV.forEach(function (e) { (on ? d.addEventListener : d.removeEventListener).call(d, e, gesture, LO); });
  }
  function silentTick() { try { var o = ctx.createBufferSource(); o.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); o.connect(ctx.destination); o.start(0); } catch (e) { /* */ } }
  function running() { return ctx && ctx.state === 'running'; }
  function settle() { if (running()) { listen(false); if (!begun) beginNow(); } }
  function beginNow() { begun = true; var t = ctx.currentTime + 0.005; eng.begin(t); if (S.muted) eng.mute(true, t); else eng.fx('hello', t); }
  function gesture() {
    if (logMode) { listen(false); S.start(); return; }
    if (!ctx) { S.start(); return; }
    if (!running()) { silentTick(); try { var pr = ctx.resume(); if (pr && pr.then) pr.then(settle, function () { /* */ }); } catch (e) { /* */ } }
    settle();
  }
  function build() {                                           // the ONE AudioContext + graph
    if (ctx || logMode) return ctx;
    var AC = W.AudioContext || W.webkitAudioContext; if (!AC) return null;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* */ }
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { try { ctx = new AC(); } catch (e2) { return null; } }
    eng = Engine(ctx);
    ctx.onstatechange = function () { if (running()) settle(); else if (!d.hidden && ctx.state !== 'closed') listen(true); };
    return ctx;
  }
  S.ac = function () { return build(); };
  S.wants = function () { return true; };                      // the context is unlocked even when muted, so "sound on" later needs no new gesture trick
  S.start = function () {
    if (S.on) { if (ctx && !running()) gesture(); return; }
    S.on = true; S.ui();
    if (logMode) { begun = true; log('begin'); if (!S.muted) log('fx', 'hello'); return; }
    if (!build()) return;
    silentTick();
    try { if (!running()) { var pr = ctx.resume(); if (pr && pr.then) pr.then(settle, function () { /* */ }); } } catch (e) { /* */ }
    beginNow(); settle();
  };
  d.addEventListener('visibilitychange', function () {
    if (!ctx || UNL) return;
    if (d.hidden) { if (ctx.state === 'running') ctx.suspend(); }
    else { var pr = ctx.resume(); if (pr && pr.then) pr.then(settle, function () { listen(true); }); listen(!running()); }
  });
  S.mute = function (m) {
    S.muted = !!m; S.ui();
    try { localStorage.setItem('qc-mute', m ? '1' : '0'); } catch (e) { /* */ }
    if (logMode) { log('mute', !!m); return; }
    if (!eng) return; if (!m && !running()) { try { ctx.resume(); } catch (e) { /* */ } } eng.mute(!!m, ctx.currentTime);
  };
  S.toggle = function () { if (!S.on) { S.muted = false; S.start(); S.ui(); } else S.mute(!S.muted); };
  S.play = function (name, o) {
    if (!S.on || S.muted || !DEFS[name]) return;
    if (logMode) { log('fx', name, o); return; }
    if (eng && begun && running()) eng.fx(name, now(), o);
  };
  S.fx = S.play;
  S.define = function (name, fn) { if (typeof fn === 'function') DEFS[name] = fn; };
  S.duck = function (lv, sec) {
    if (logMode) { log('duck', [lv, sec]); return; }
    if (eng && ctx) eng.duck(lv, sec == null ? 0.3 : sec, ctx.currentTime);
  };
  S.render = function (events, seconds, rate) {
    rate = rate || 48000; var oc = new OfflineAudioContext(2, M.ceil(seconds * rate), rate), e = Engine(oc);
    events.forEach(function (ev) {
      if (ev.cmd === 'begin') e.begin(ev.t);
      else if (ev.cmd === 'mute') e.mute(ev.arg, ev.t);
      else if (ev.cmd === 'duck') e.duck(ev.arg[0], ev.arg[1] == null ? 0.3 : ev.arg[1], ev.t);
      else if (ev.cmd === 'fx') e.fx(ev.arg, ev.t, ev.o);
    });
    return oc.startRendering();
  };
  /* ---- the small button in the header: <button class="snd" data-snd> ---- */
  S.ui = function () {
    var live = S.on && !S.muted, root = d.documentElement;
    root.classList.toggle('snd-on', live); root.classList.toggle('snd-off', S.muted);
    var bs = d.querySelectorAll('[data-snd]');
    for (var i = 0; i < bs.length; i++) { bs[i].setAttribute('aria-pressed', String(!S.muted)); bs[i].setAttribute('aria-label', S.muted ? 'Turn sound on' : 'Turn sound off'); }
  };
  function wire() {
    if (UNL) W.SoundUnlock({ context: S.ac, start: S.start, isOn: S.wants, cover: null });
    S.ui();
    d.addEventListener('click', function (e) {
      var t = e.target, b = t.closest && t.closest('[data-snd]');
      if (b) { S.toggle(); if (!S.muted) S.play('pop'); return; }
      var el = t.closest && t.closest('button, .btn, a, [role="button"]');
      if (!el || !begun || el.hasAttribute('data-quiet')) return; S.play('tap');
    }, true);
    // a breath of air as each section arrives (never more than one every 1.8 s, never for the hero)
    if ('IntersectionObserver' in W) {
      var lastW = -9, first = true;
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          if (!en.isIntersecting || en.target.hasAttribute('data-quiet')) return;
          var t = performance.now() / 1000; if (first || t - lastW < 1.8) { first = false; return; } lastW = t; S.play('whoosh', { gain: 0.7 });
        });
      }, { rootMargin: '-35% 0px -35% 0px' });
      Array.prototype.forEach.call(d.querySelectorAll('main > section'), function (s) { io.observe(s); });
    }
  }
  listen(true);
  (W.requestIdleCallback || function (f) { setTimeout(f, 200); })(function () { noiseData(48000); noiseData(44100); });
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', wire); else wire();
  W.QSound = S;
  W.__renderSound = S.render;
})(window);
