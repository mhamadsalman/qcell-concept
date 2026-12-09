/* sound.js - QCell's sound: "LIGHT + SIGNAL" (1208a), a recipe on the ONE shared engine (assets/site-sound-mix.js; LIBRARY: site-sound-mix).
   His words (2026-12-08): «does the music sound of the ocean ... is it buffering ... the same sound design is in AfriCell and they are
   competitors ... make a new completely different smart audio design that matches their identity».
   WHAT WAS THE OCEAN: the bed `air` = looped PINK NOISE through a bandpass at 880 Hz with two slow LFOs (0.05 / 0.13 Hz) on its level
   = surf rising and falling; plus a noise `whoosh` on every section and noise sweeps in the hero (dive, bloom). All of it is gone:
   QCell has NO NOISE AT ALL now (Africell = washy air; QCell = clean light).
   THE IDENTITY (QCell = the orange logo of glowing dots, each dot a lamp; «We innovate. Others follow.»; the first 5G):
     - the BED = a warm clean electronic pad in E major that changes chord with the section (E / A / B, all bright), low (music bus)
     - the SIGNATURE = the "dot lamp": tiny crystalline pings in E major pentatonic that arpeggiate like dots lighting up as each
       section arrives - every section its own motif, never the same twice in a row; the pulse = a soft two-dot blink, 2 s -> 3 s at rest
     - the DATA SHIMMER = sparse two-dot glints while the particle streams are on screen (hero, 5G, doors, firsts)
     - 5G = a tonal whoosh-UP (a chord gliding up an octave, the filter opening) landing on four dots; taps = soft glass ticks;
       tel: / USSD links = a soft two-digit dial tone
   Phone-speaker friendly: everything 220 Hz - 4.2 kHz, no sub, every attack >= 4 ms (no clicks), no noise (nothing sounds like buffering).
   OWNED SOUNDS: this file defines every QCell sound; a section file's own QSound.define of the same name is ignored (the old noise
   sweeps in 20-hero.js, 46-qpower.js, 70-shops.js ... stay in their files but never play). New names a section defines still work.
   API (unchanged): QSound.define(name, fn(k, t, o)) · play(name, opts) · duck(level, sec) · toggle() / mute(bool) / on / muted.
   THE CHECK: python Websites\tools\sound_mix.py clients\qcell-concept\site\index.html -> SOUND MIX PASS. */
(function (W) {
  'use strict';
  if (W.QSound || !W.SiteSound) return;
  var M = Math, d = document;

  /* ---- E major pentatonic: index 0 = E4; 5 = E5; 10 = E6 ---- */
  var PENT = [329.63, 369.99, 415.30, 493.88, 554.37];
  function note(i) { var o = M.floor(i / 5); return PENT[((i % 5) + 5) % 5] * M.pow(2, o); }

  /* ---- which bus: 'ui' = small touch sounds; everything else 'accent' ---- */
  var UI = { tap: 1, tick: 1, pop: 1, dial: 1, 'bd-tick': 1, 'px-tick': 1, 'fg-up': 1, 'fg-down': 1, 'fg-step': 1, 'fg-tick': 1, 'dv-pick': 1, 'tf-flip': 1,
             'qp-switch': 1, 'qp-dial': 1, 'st-off': 1, 'hm-off': 1, 'sh-fold': 1, 'sheet-up': 1 };
  var DB = { tap: -4.4, tick: -4.4, pop: -3, dial: -2 };          // taps soft (0.6x = -4.4 dB)
  var RING = { hello: 2.2, tap: .1, tick: .06, pop: .14, dial: .3, 'bd-tick': .06, 'px-tick': .06, 'fg-up': .12, 'fg-down': .12, 'fg-step': .2, 'fg-tick': .1,
               'dv-pick': .12, 'tf-flip': .1, 'qp-switch': .08, 'qp-dial': .5, lamps: 1.2, 'fg-rise': 2, 'hero-dive': 1.6, 'hero-bloom': 2.4 };
  var FIRST = { hello: 1, 'hero-dive': 1, 'hero-bloom': 1 };
  var OWN = { 'bd-tick': 1, 'px-tick': 1, 'fg-tick': 1, 'fg-up': 1, 'fg-down': 1, 'fg-step': 1, dial: 1, 'qp-dial': 1, lamps: 1 };

  /* ---- the pads: clean triangle chords through a soft low-pass, a slow small breath (never a wave) ---- */
  function pad(notes, v, f) { return [{ o: 'triangle', notes: notes, detune: 4, filt: { type: 'lowpass', f: f || 1500, q: 0.5 }, v: v, lfo: [[0.07, v * 0.18]] },
                                      { o: 'sine', notes: [notes[1] * 2, notes[2] * 2], detune: 3, filt: { type: 'lowpass', f: 2400, q: 0.5 }, v: v * 0.35, lfo: [[0.11, v * 0.08]] }]; }
  var LAMP = { o: 'sine', f: 659.25, v: 0.05, a: 0.01, d: 0.55, h: [[1, 1, 1], [2, 0.12, 0.45]], x: 2, sp: 0.12, step: 0.5, alt: { p: 0.35, f: 554.37 } };   // E5 -> B5 (or C#5 -> G#5)
  var GLINT = { o: 'sine', f: 1318.5, v: [0.035, 0.06], a: 0.006, d: [0.18, 0.32], x: 2, sp: [0.05, 0.11], step: 0.25, pan: [-0.7, 0.7], alt: { p: 0.45, f: 987.77 } };

  function scn(el, padName, extra, demo, read) {
    var L = { padE: 0, padA: 0, padB: 0, lamp: 1, shimmer: 0 }; L[padName] = read ? 1.5 : 1;   // a reading scene's pad sits a little fuller (reading mode dips it)
    for (var k in extra) L[k] = extra[k];
    return { el: el, layers: L, demo: demo, read: !!read, xfade: 2.6 };
  }

  var SND = W.SiteSound({
    name: 'qcell',
    gain: -19,                                              // master dB (tuned by sound_mix.py)
    bus: { amb: 4, music: -10, ui: -4, accent: 0 },          // THE ONE TABLE: music ~12 dB under the accents, the lamps lead
    phone: { hp: 150, presence: 2, on: 'touch' },
    duck: { db: -4, hold: 0.3, release: 0.9 },              // the pad dips a little under every accent
    space: { time: 0.16, fb: 0.26, lp: 3200, wet: 0.28, send: { amb: 0.35, ui: 0.25, accent: 0.4, music: 0.2 } },   // a short glassy echo
    hello: 'hello',
    calm: 1.0, fadeIn: 2.2,
    cueGap: 0.16, maxUi: 3,
    layers: {
      padE: { bus: 'music', bed: pad([329.63, 415.30, 493.88, 554.37], 0.05) },          // E6/9 - bright home
      padA: { bus: 'music', bed: pad([220.00, 329.63, 493.88, 554.37], 0.05, 1400) },    // A add9 - open
      padB: { bus: 'music', bed: pad([246.94, 369.99, 554.37, 622.25], 0.045, 1500) },   // B add9 - lift
      lamp: { bus: 'accent', db: -4, pulse: { every: [2.2, 3.4], voice: LAMP } },       // the signature: a two-dot blink that slows at rest
      shimmer: { bus: 'amb', events: { every: [0.45, 1.3], voice: GLINT } }             // data shimmer over the particle streams
    },
    scenes: {
      hero:    scn('#top', 'padE', { shimmer: 1 }, [[0.2, 'hello'], [1.8, 'hero-dive'], [4, 'hero-bloom'], [7.5, 'hero-land']]),
      fiveg:   scn('#fiveg', 'padB', { shimmer: 0, lamp: 0 }, [[1.2, 'fg-rise'], [4.5, 'fg-land'], [7, 'fg-tick']]),   // 1209 CALM: no glints, no blink over the dial
      doors:   scn('#doors', 'padA', { shimmer: 0.6 }, [[1.2, 'lamps', { arg: { m: 'doors' } }], [4, 'st-on'], [7, 'tap'], [9, 'st-off']]),
      home:    scn('#home', 'padE', {}, [[1.2, 'lamps', { arg: { m: 'home' } }], [4, 'hm-on'], [6.5, 'hm-off'], [8.5, 'hm-link']]),
      prefix:  scn('#prefix', 'padA', {}, [[1.2, 'lamps', { arg: { m: 'prefix' } }], [3.6, 'px-conf'], [5, 'px-tick'], [5.2, 'px-tick', { rate: 1.12 }], [5.4, 'px-tick', { rate: 1.26 }], [6.2, 'px-chime']]),
      bundles: scn('#bundles', 'padB', {}, [[1.2, 'lamps', { arg: { m: 'bundles' } }], [3.6, 'bd-tick'], [3.9, 'bd-tick', { rate: 1.12 }], [4.2, 'bd-tick', { rate: 1.26 }], [6.5, 'bd-fam'], [9, 'tap']]),
      qmoney:  scn('#qmoney', 'padE', {}, [[1.2, 'lamps', { arg: { m: 'qmoney' } }], [4.5, 'dial'], [7, 'tap'], [9, 'pop']]),
      qpower:  scn('#qpower', 'padA', {}, [[1.2, 'lamps', { arg: { m: 'qpower' } }], [3.5, 'qp-switch'], [4.2, 'qp-cut'], [7.5, 'qp-on']]),
      devices: scn('#devices, #tariffs', 'padB', {}, [[1.2, 'lamps', { arg: { m: 'devices' } }], [4, 'dv-pick'], [6.5, 'tf-flip'], [9, 'tap']], true),
      firsts:  scn('#firsts', 'padE', { shimmer: 0.8 }, [[1.2, 'lamps', { arg: { m: 'firsts' } }], [4.5, 'chime'], [8, 'lamps', { arg: { m: 'firsts', flip: 1 } }]]),
      shops:   scn('#shops', 'padA', {}, [[1.2, 'lamps', { arg: { m: 'shops' } }], [4, 'sh-ink'], [6.5, 'sh-pin'], [8.5, 'sh-fold']], true),
      help:    scn('#footer', 'padE', {}, [[1.2, 'lamps', { arg: { m: 'footer' } }], [4.5, 'dial'], [8, 'tap']], true)
    },
    sounds: {},
    interactions: [
      { sel: 'a[href^="tel:"]:not([data-quiet])', on: 'tap', sound: 'dial' },
      { sel: 'button:not([data-quiet]):not([data-snd]), .btn:not([data-quiet]):not([href^="tel:"]), a:not([data-quiet]):not([href^="tel:"]), [role="button"]:not([data-quiet])', on: 'tap', sound: 'tap' }
    ],
    mix: {}                                                 // THE PASTE: "Copy settings" from ?mix=1 goes here
  });
  W.SND = SND;

  /* ---- the kit (pure tones: no noise) ---- */
  function kit(K, o) {
    var ctx = K.ctx, out = K.out, rate = K.rate || 1, basePan = (o && o.pan) || 0, r = K.rnd || M.random;
    function pan(node, p) { p = M.max(-1, M.min(1, (p || 0) + basePan)); if (!ctx.createStereoPanner || !p) return node; var s = ctx.createStereoPanner(); s.pan.value = p; node.connect(s); return s; }
    function env(g, t, a, peak, dc) { a = M.max(0.004, a); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setTargetAtTime(0, t + a, M.max(0.01, dc) / 4); return a; }
    function osc(t, type, f0, f1, fd, a, peak, dc, p, lp) {
      var os = ctx.createOscillator(); os.type = type; os.frequency.setValueAtTime(f0 * rate, t); if (f1 !== f0) os.frequency.exponentialRampToValueAtTime(M.max(1, f1 * rate), t + fd);
      var g = ctx.createGain(), node = os; a = env(g, t, a, peak, dc);
      if (lp) { var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.Q.value = 0.5; os.connect(f); node = f; }
      node.connect(g); pan(g, p).connect(out); os.start(t); os.stop(t + a + dc * 1.6 + 0.05);
    }
    function lamp(t, f, v, dc, p) {                         // one dot lighting: a soft sine with a faint glass partial (capped under 4.2 kHz)
      osc(t, 'sine', f, f, 0, 0.006, v, dc, p);
      if (f * rate * 2.76 < 4200) osc(t, 'sine', f * 2.76, f * 2.76, 0, 0.005, v * 0.14, dc * 0.4, p);
      else if (f * rate * 2 < 4200) osc(t, 'sine', f * 2, f * 2, 0, 0.005, v * 0.1, dc * 0.4, p);
    }
    function dots(t, degs, v, sp, dc) {                     // dots lighting left to right
      var n = degs.length;
      degs.forEach(function (g, i) { lamp(t + i * sp + (i % 2) * sp * 0.08, note(g), v * (1 - i * 0.09), dc, n > 1 ? -0.5 + i / (n - 1) : 0); });
    }
    function glow(t, notes, v, a, dc, lp, up, dur) {         // a soft triangle chord, optionally gliding up (ratio) while its filter opens
      var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.6; f.frequency.setValueAtTime(lp[0], t); f.frequency.exponentialRampToValueAtTime(lp[1], t + (dur || a));
      var g = ctx.createGain(); a = env(g, t, a, v, dc); f.connect(g); g.connect(out);
      notes.forEach(function (fr, i) {
        var os = ctx.createOscillator(); os.type = 'triangle'; os.detune.value = (i % 2 ? 5 : -5);
        os.frequency.setValueAtTime(fr * rate, t); if (up && up !== 1) os.frequency.exponentialRampToValueAtTime(fr * rate * up, t + (dur || a));
        os.connect(f); os.start(t); os.stop(t + a + dc * 1.6 + 0.1);
      });
    }
    function bell(t, f, v, dc, p) { lamp(t, f, v, dc, p); }
    function noise() { /* QCell has no noise: kept so an old section sound never throws */ }
    return { ctx: ctx, out: out, osc: osc, lamp: lamp, dots: dots, glow: glow, bell: bell, noise: noise, rnd: r };
  }

  var S = { muted: false }, OWNED = {};
  Object.defineProperty(S, 'on', { get: function () { return !!SND.on; } });
  try { if (W.localStorage && localStorage.getItem('qc-mute') === '1') { S.muted = true; SND.muted = true; } } catch (e) { /* */ }
  function reg(name, fn) {
    var o = { bus: UI[name] ? 'ui' : 'accent', db: DB[name] || 0 };
    if (RING[name]) o.ring = RING[name];
    if (OWN[name]) o.jit = false;
    if (FIRST[name]) o.unlock = true;
    if (UI[name] && RING[name] && RING[name] < 0.1) o.gap = 0.024;
    SND.define(name, function (t, K, arg) { fn(kit(K, arg), t, arg || {}); }, o);
  }
  function own(name, fn) { OWNED[name] = 1; reg(name, fn); }
  S.define = function (name, fn) { if (typeof fn !== 'function' || OWNED[name]) return; reg(name, fn); };   // QCell's own palette wins
  S.play = function (name, o) {
    var k = { arg: o || {} };
    if (o && o.rate != null) k.rate = o.rate;
    if (o && o.gain != null) k.gain = o.gain;
    SND.play(name, k);
  };
  S.fx = S.play;
  S.duck = function (lv, sec) {
    var e = SND.engine, c = SND.ctx; if (!e || !c) return;
    e.fadeTo(S.muted ? 0 : M.max(0, M.min(1, lv)), c.currentTime, M.max(0.01, (sec == null ? 0.3 : sec) / 3));
  };
  S.ac = function () { return SND.ac(); };
  S.wants = function () { return SND.wants(); };
  S.start = function () { SND.start(); S.ui(); };
  S.mute = function (m) {
    S.muted = !!m;
    try { localStorage.setItem('qc-mute', m ? '1' : '0'); } catch (e) { /* */ }
    SND.mute(!!m); S.ui();
  };
  S.toggle = function () { if (!SND.on) { S.muted = false; SND.muted = false; try { localStorage.setItem('qc-mute', '0'); } catch (e) { /* */ } SND.start(); S.ui(); } else S.mute(!S.muted); };
  S.ui = function () {
    var live = S.on && !S.muted, root = d.documentElement;
    root.classList.toggle('snd-on', live); root.classList.toggle('snd-off', S.muted);
    var bs = d.querySelectorAll('[data-snd]');
    for (var i = 0; i < bs.length; i++) { bs[i].setAttribute('aria-pressed', String(!S.muted)); bs[i].setAttribute('aria-label', S.muted ? 'Turn sound on' : 'Turn sound off'); }
  };
  var seen = false;
  function follow() { if (seen) return; setTimeout(function () { if (!seen && SND.on) { seen = true; S.ui(); } }, 80); }
  ['touchend', 'pointerup', 'click', 'keydown'].forEach(function (n) { d.addEventListener(n, follow, { capture: true, passive: true }); });

  /* =================== THE PALETTE (every QCell sound, light + signal) =================== */
  /* each section's own dot motif (pentatonic degrees; 5 = E5, 10 = E6) - all different */
  var MOTIF = {
    doors: [5, 7, 8, 10], bundles: [6, 8, 7, 9], home: [5, 8, 7, 10], prefix: [7, 6, 8, 9, 11], qpower: [4, 6, 8, 10, 12],
    qmoney: [9, 7, 8, 5], devices: [6, 9, 8], tariffs: [8, 6, 7, 5], firsts: [5, 7, 9, 12], shops: [7, 5, 6, 8], footer: [10, 9, 7, 5]
  };
  own('lamps', function (k, t, o) {
    var m = (MOTIF[o.m] || MOTIF.doors).slice();
    if (o.flip) m = m.reverse().map(function (g) { return g + 1; });
    k.dots(t, m, 0.15, 0.085, 0.9);
  });
  own('hello', function (k, t) {                            // the logo: three dots light, a warm glow under them
    k.glow(t, [329.63, 493.88, 659.25], 0.07, 0.35, 1.6, [500, 1600], 1, 0.6);
    k.dots(t + 0.12, [7, 8, 10], 0.14, 0.11, 1.4);
  });
  own('tap', function (k, t) { k.lamp(t, 1975.5, 0.12, 0.08, 0); k.osc(t, 'sine', 987.77, 987.77, 0, 0.004, 0.04, 0.05); });   // a soft glass tick
  own('tick', function (k, t) { k.lamp(t, 1661.2, 0.1, 0.05, 0); });
  own('pop', function (k, t) { k.lamp(t, 987.77, 0.13, 0.12, 0); k.lamp(t + 0.06, 1318.5, 0.1, 0.14, 0); });
  own('dial', function (k, t) {                             // a soft two-digit dial tone (DTMF pairs, rounded)
    [[852, 1336], [770, 1477]].forEach(function (pr, i) { var tt = t + i * 0.13; k.osc(tt, 'sine', pr[0], pr[0], 0, 0.006, 0.06, 0.12); k.osc(tt, 'sine', pr[1], pr[1], 0, 0.006, 0.05, 0.12); });
  });
  own('whoosh', function (k, t) { k.glow(t, [493.88, 739.99], 0.05, 0.4, 0.6, [600, 2200], 1.5, 0.5); });       // never noise: a tonal lift
  own('chime', function (k, t) { k.dots(t, [10, 12, 14], 0.13, 0.13, 1.6); });
  own('rise', function (k, t) { k.glow(t, [329.63, 493.88], 0.08, 0.9, 0.7, [500, 2600], 2, 1.0); });
  own('drop', function (k, t) { k.glow(t, [659.25, 987.77], 0.07, 0.01, 0.5, [2400, 600], 0.5, 0.45); });
  own('swell', function (k, t) { k.glow(t, [329.63, 415.30, 493.88], 0.07, 1.4, 1.6, [400, 1800], 1, 1.4); k.dots(t + 1.3, [5, 7], 0.1, 0.2, 1.6); });
  own('fg-rise', function (k, t) {                          // the 5G arrival (1209 calm): one soft chord gliding up, the filter opening - no dots, no sweep
    k.glow(t, [329.63, 493.88, 659.25], 0.05, 0.9, 0.6, [500, 2600], 2, 1.0);
  });
  own('hero-dive', function (k, t) { k.glow(t, [329.63, 493.88, 659.25], 0.08, 1.0, 0.8, [450, 2400], 1.5, 1.2); });        // light rising as the camera goes in
  own('hero-bloom', function (k, t) {                       // the light takes the screen: a warm glow + a cluster of dots lighting
    k.glow(t, [329.63, 415.30, 493.88, 554.37], 0.08, 0.3, 1.8, [700, 2000], 1, 0.5);
    k.dots(t + 0.2, [5, 7, 9, 10, 12, 14], 0.1, 0.06, 1.2);
  });
  own('hero-land', function (k, t) { k.lamp(t, 1318.5, 0.14, 1.4, -0.12); k.lamp(t + 0.11, 1975.5, 0.1, 1.6, 0.12); });     // the dots land as the 83
  own('px-tick', function (k, t) { k.lamp(t, 1318.5, 0.11, 0.07, 0); });
  own('px-conf', function (k, t) { k.dots(t, [8, 10], 0.13, 0.1, 0.9); });
  own('px-chime', function (k, t) { k.dots(t, [10, 12, 13, 15], 0.13, 0.08, 1.3); });
  own('fg-step', function (k, t) { k.lamp(t, 987.77, 0.08, 0.25, 0); });
  own('fg-up', function (k, t, o) { k.lamp(t, note(8 + M.min(6, o.n || 0)), 0.1, 0.12, 0); });
  own('fg-down', function (k, t, o) { k.lamp(t, note(M.max(3, 9 - (o.n || 0))), 0.08, 0.1, 0); });
  own('fg-land', function (k, t) { k.lamp(t, 1318.5, 0.075, 0.9, 0); });          // 1209: the dial's ONE gentle settle (was two dots)
  own('fg-tick', function (k, t) { k.lamp(t, 1108.7, 0.055, 0.1, 0); });          // 1209: the dial's one soft tick on a new value (30-fiveg.js settle(), >= .7 s apart)
  own('bd-tick', function (k, t) { k.lamp(t, 1108.7, 0.1, 0.06, 0); });
  own('bd-fam', function (k, t) { k.dots(t, [6, 9], 0.12, 0.08, 0.5); });
  own('hm-on', function (k, t, o) { var n = M.max(2, M.min(5, o.n || 3)), g = []; for (var i = 0; i < n; i++) g.push(5 + i * 2); k.dots(t, g, 0.12, 0.07, 0.8); });
  own('hm-off', function (k, t) { k.lamp(t, 739.99, 0.08, 0.1, 0); k.lamp(t + 0.07, 554.37, 0.06, 0.12, 0); });
  own('hm-link', function (k, t) { k.glow(t, [493.88, 739.99], 0.05, 0.35, 0.4, [700, 2600], 1.5, 0.4); k.lamp(t + 0.38, 1318.5, 0.12, 0.9, 0.2); });
  own('qp-switch', function (k, t) { k.lamp(t, 739.99, 0.1, 0.06, 0); k.osc(t, 'sine', 370, 300, 0.04, 0.004, 0.06, 0.05); });
  own('qp-cut', function (k, t) { k.glow(t, [659.25, 987.77], 0.08, 0.01, 0.7, [2400, 400], 0.5, 0.6); });                   // the lights go down (a tonal power-down)
  own('qp-dial', function (k, t) { k.lamp(t, 1318.5, 0.08, 0.06, -0.3); k.lamp(t + 0.12, 1661.2, 0.08, 0.06, 0); k.lamp(t + 0.24, 1975.5, 0.08, 0.08, 0.3); });
  own('qp-on', function (k, t) { k.glow(t, [329.63, 415.30, 493.88], 0.07, 0.5, 1.4, [500, 1900], 1, 0.6); k.dots(t + 0.15, MOTIF.qpower, 0.13, 0.09, 1.1); });   // the lamps come back, one by one
  own('dv-pick', function (k, t) { k.lamp(t, 1108.7, 0.09, 0.1, 0); });
  own('dv-set', function (k, t) { k.dots(t, [9, 11], 0.11, 0.08, 0.6); });
  own('tf-flip', function (k, t) { k.lamp(t, 1244.5, 0.08, 0.08, 0); });
  own('sh-ink', function (k, t) { k.dots(t, [7, 8, 10], 0.1, 0.11, 0.7); });
  own('sh-pin', function (k, t) { k.lamp(t, 987.77, 0.12, 0.5, 0); k.lamp(t + 0.09, 1318.5, 0.08, 0.6, 0); });
  own('sh-fold', function (k, t) { k.lamp(t, 739.99, 0.07, 0.08, 0); });
  own('sheet-up', function (k, t) { k.osc(t, 'sine', 659.25, 987.77, 0.08, 0.006, 0.05, 0.1); });
  own('st-on', function (k, t) { k.osc(t, 'sine', 600, 880, 0.3, 0.02, 0.06, 0.3); k.lamp(t + 0.3, 1318.5, 0.12, 0.6, 0); });   // the signal locks
  own('st-off', function (k, t) { k.osc(t, 'sine', 880, 600, 0.12, 0.006, 0.06, 0.12); });

  /* ---- section-aware: each section's own dot motif as it arrives (never the hero, never the same twice in a row) ---- */
  function sections() {
    if (!W.IntersectionObserver) return;
    var last = '', lastT = -9, io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting || !SND.on || S.muted) return;
        var id = e.target.id, now = (W.performance ? performance.now() : Date.now()) / 1000;
        if (now - lastT < 1.6) return;
        lastT = now;
        if (id === 'fiveg') SND.play('fg-rise');
        else SND.play('lamps', { arg: { m: id, flip: id === last ? 1 : 0 } });
        last = id;
      });
    }, { rootMargin: '-35% 0px -35% 0px' });
    ['fiveg', 'doors', 'bundles', 'home', 'prefix', 'qpower', 'qmoney', 'devices', 'tariffs', 'firsts', 'shops', 'footer'].forEach(function (id) {
      var el = d.getElementById(id); if (el) io.observe(el);
    });
  }

  function wire() {
    S.ui(); sections();
    d.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-snd]');
      if (b) { S.toggle(); if (!S.muted) S.play('pop'); }
    }, true);
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', wire); else wire();
  W.QSound = S;
})(window);
