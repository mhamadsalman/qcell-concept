/* 42-prefix.js - the 83 prefix. (1) QCell's campaign art as a layered scene: one value moves every layer (transform + opacity only).
   NO HALF STATES (law 7g): the value comes from a clock (QC.play). Once half the art is in sight it builds itself to the finished poster and rests there.
   (2) "See your new number": a local tool. The number never leaves the page: no form, no fetch, no storage.
   THE RULE (QCell's campaign art + PURA's national plan, live since 4 September 2026): old 3XX XXXX -> 83 3XX XXXX, old 5XX XXXX -> 83 5XX XXXX. */
(function (W) {
  'use strict';
  var d = document, sec = d.getElementById('prefix'), QC = W.QC;
  if (!sec || !QC) return;
  var $ = function (s) { return sec.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(sec.querySelectorAll(s)); };
  var RULE = { prefix: '83', starts: ['3', '5'], len: 7 };

  if (W.QSound && W.QSound.define) {
    W.QSound.define('px-tick', function (k, t) { k.osc(t, 'sine', 900, 1340, .05, .004, .15, .07); k.noise(t, .014, 'bandpass', 3200, 2600, 2, .07, .001); });
    W.QSound.define('px-chime', function (k, t) { k.bell(t, 783.99, .2, .9, -.25); k.bell(t + .11, 987.77, .18, 1, 0); k.bell(t + .22, 1174.66, .18, 1.2, .25); k.bell(t + .36, 1567.98, .12, 1.5, 0); });
    W.QSound.define('px-conf', function (k, t) { for (var i = 0; i < 7; i++) k.bell(t + i * .055 + k.rnd() * .03, 1800 + k.rnd() * 2400, .05, .35, k.rnd() * 1.4 - .7); });
  }

  /* ================= 1. the scene ================= */
  QC.ready(function () {
    var pin = $('.px-pin'), stage = $('.px-stage');
    if (!pin || !stage) return;
    var PIN = parseFloat(pin.style.getPropertyValue('--pin')) || .9;
    var n83 = $('.px-83'), glow = $('.px-glow'), lit = $('.px-lit'), logo = $('.px-logo'), banner = $('.px-banner');
    var l1 = $('.px-l1'), l2 = $('.px-l2'), tag = $('.px-tag'), woman = $('.px-woman');
    var sw1 = $('.px-swirl1'), sw2 = $('.px-swirl2');
    var ghosts = $$('.px-gh').map(function (el) { return { el: el, d: parseFloat(el.getAttribute('data-d')) || 1 }; });
    var conf = $$('.px-cf').map(function (el, i) { return { el: el, r: parseFloat(el.getAttribute('data-r')) || 0, s: parseFloat(el.getAttribute('data-s')) || 1, k0: .42 + (i % 5) * .045, dir: i % 2 ? 1 : -1 }; });
    var H = stage.offsetHeight || W.innerHeight;
    W.addEventListener('resize', function () { H = stage.offsetHeight || W.innerHeight; });
    var map = QC.map, out = QC.ease.out, io = QC.ease.inOut, expo = QC.ease.expo;
    var heard = { conf: false };

    function render(v) {                                     // v: 0 = the dim ground and a faint 83, 1 = the finished poster
      var t = .3 + v * (.7 + PIN), p = t / (2 + PIN), e = QC.clamp(t, 0, 1), k = QC.clamp((t - 1) / PIN, 0, 1), x = 0;
      // the ground lights up, the faint 83s drift at their own depths
      lit.style.opacity = (.15 + .85 * map(e, .4, 1)) * (1 - .4 * x);
      for (var i = 0; i < ghosts.length; i++) ghosts[i].el.style.transform = 'translate3d(0,' + ((.5 - p) * H * .34 * ghosts[i].d).toFixed(1) + 'px,0)';
      sw1.style.transform = 'translate3d(0,' + ((.5 - p) * 70).toFixed(1) + 'px,0)';
      sw2.style.transform = 'translate3d(0,' + ((p - .5) * 60).toFixed(1) + 'px,0)';
      // the gold 83 comes up and lights while the stage rises into place
      var a = out(map(e, .32, 1));
      n83.style.transform = 'translate3d(0,' + ((1 - a) * H * .07 + x * H * .05).toFixed(1) + 'px,0) scale(' + (.7 + .3 * a + .035 * io(k)).toFixed(4) + ')';
      n83.style.opacity = (.12 + .88 * a).toFixed(3);
      glow.style.opacity = (a * (.5 + .5 * io(map(k, 0, .5)))).toFixed(3);
      glow.style.transform = 'scale(' + (.5 + .42 * a + .08 * k).toFixed(3) + ')';
      if (logo) { var lg = out(map(e, .5, 1)); logo.style.opacity = lg.toFixed(3); logo.style.transform = 'translate3d(' + ((1 - lg) * -30).toFixed(1) + 'px,' + (x * H * .03).toFixed(1) + 'px,0)'; }
      // pinned: the banner slides in, the two lines, the woman, the tagline, then the confetti
      var b = expo(map(k, 0, .3));
      banner.style.transform = k > 0 ? 'translate3d(' + ((1 - b) * -104).toFixed(2) + '%,' + (x * H * .02).toFixed(1) + 'px,0)' : 'none';   // it waits in place, unseen, then slides in from the left
      banner.style.opacity = map(k, 0, .06).toFixed(3);
      var a1 = out(map(k, .22, .46)), a2 = out(map(k, .32, .56));
      l1.style.opacity = a1.toFixed(3); l1.style.transform = 'translate3d(' + ((1 - a1) * -20).toFixed(1) + 'px,' + ((1 - a1) * 14).toFixed(1) + 'px,0)';
      l2.style.opacity = a2.toFixed(3); l2.style.transform = 'translate3d(' + ((1 - a2) * -20).toFixed(1) + 'px,' + ((1 - a2) * 14).toFixed(1) + 'px,0)';
      var w = out(map(k, .1, .58));
      woman.style.opacity = map(k, .08, .2).toFixed(3);
      woman.style.transform = 'translate3d(0,' + ((1 - w) * 50 - x * 3).toFixed(2) + '%,0) scale(' + (.9 + .1 * w).toFixed(4) + ')';
      var g = out(map(k, .56, .8));
      tag.style.opacity = g.toFixed(3); tag.style.transform = 'translate3d(0,' + ((1 - g) * 16).toFixed(1) + 'px,0)';
      for (var j = 0; j < conf.length; j++) {
        var c = conf[j], f = out(map(k, c.k0, c.k0 + .44));
        c.el.style.opacity = map(k, c.k0, c.k0 + .05).toFixed(3);
        c.el.style.transform = 'translate3d(0,' + (-(1 - f) * H * (.42 + .2 * c.s) + (k * 14 + x * H * .1) * c.s).toFixed(1) + 'px,0) rotate(' + (c.r + (1 - f) * 240 * c.dir + x * 40 * c.dir).toFixed(1) + 'deg)';
      }
      // one small sound per moment, once per pass
      if (k > .5 && !heard.conf && x === 0) { heard.conf = true; QC.sfx('px-conf'); } else if (k < .2) heard.conf = false;
    }
    if (QC.still || QC.reduced) { heard.conf = true; render(1); }
    else QC.play(pin, { kind: 'through', enter: .19, leave: .06, duration: 2300, back: 700 }, render);   // enters when about half the art is on screen
  });

  /* ================= 2. the tool ================= */
  QC.ready(function () {
    var card = $('.px-card'), input = $('.px-in'), slots = $$('.px-n'), msg = $('#px-msg'), say = $('#px-say'), clr = $('.px-clear'), tryB = $('.px-try');
    if (!card || !input || slots.length !== RULE.len) return;
    var shown = '', state = '', demo = false, timers = [];

    function text(key, vars) {
      var s = msg.getAttribute('data-' + key) || '';
      for (var v in vars) s = s.replace('{' + v + '}', vars[v]);
      return s;
    }
    function pretty(n) { return RULE.prefix + ' ' + n.slice(0, 3) + ' ' + n.slice(3); }
    function setMsg(key, vars, warn) { var s = text(key, vars); if (msg.textContent !== s) msg.textContent = s; msg.classList.toggle('px-warn', !!warn); }
    function paint(n, quiet) {                               // n = the old digits to show (0..7)
      for (var i = 0; i < RULE.len; i++) {
        var ch = n.charAt(i), el = slots[i];
        if (el.textContent === ch) continue;
        el.textContent = ch;
        el.classList.remove('px-pop');
        if (ch && !quiet) { void el.offsetWidth; el.classList.add('px-pop'); QC.sfx('px-tick', { rate: 1 + i * .06, gain: demo ? .7 : 1 }); }
      }
      card.classList.toggle('px-on', n.length > 0);
      shown = n;
    }
    function finish(n, key, quiet) {
      if (state === 'done:' + n) return;
      state = 'done:' + n;
      setMsg(key, { n: pretty(n) });
      say.textContent = 'Your new number is ' + pretty(n) + '.';
      if (quiet) return;
      card.classList.remove('px-done'); void card.offsetWidth; card.classList.add('px-done');
      QC.sfx('px-chime');
    }
    // what was typed -> what to show. Digits only; "+220" in front is dropped; an "83..." number of nine digits is already new.
    function read(raw, quiet) {
      var v = raw.replace(/\D/g, '');
      if (v.length > 9 && v.indexOf('220') === 0) v = v.slice(3);
      clr.hidden = !v.length;
      if (!v.length) { paint('', true); state = ''; say.textContent = ''; setMsg('idle'); return ''; }
      if (v.charAt(0) === '8') {                              // the new form, typed in full
        var ok83 = v.slice(0, 2) === RULE.prefix.slice(0, v.length < 2 ? 1 : 2), rest = v.slice(2, 9);
        if (ok83 && (!rest.length || RULE.starts.indexOf(rest.charAt(0)) > -1)) {
          paint(rest, quiet);
          if (rest.length === RULE.len) finish(rest, 'new', quiet); else { state = ''; setMsg('more', { k: RULE.len - rest.length }); }
          return v.slice(0, 2) + (rest.length ? ' ' + rest.slice(0, 3) + (rest.length > 3 ? ' ' + rest.slice(3) : '') : '');
        }
      }
      if (RULE.starts.indexOf(v.charAt(0)) < 0) {             // not a QCell range
        paint('', true); say.textContent = '';
        if (state !== 'other') { state = 'other'; if (!quiet) QC.sfx('drop', { gain: .6 }); }
        setMsg('other', null, true);
        return v.slice(0, 3) + (v.length > 3 ? ' ' + v.slice(3, 7) : '');
      }
      var n = v.slice(0, RULE.len);
      paint(n, quiet);
      if (n.length === RULE.len) finish(n, demo ? 'demo' : 'ok', quiet); else { state = ''; say.textContent = ''; setMsg('more', { k: RULE.len - n.length }); }
      return n.slice(0, 3) + (n.length > 3 ? ' ' + n.slice(3) : '');
    }
    function stopDemo() { for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]); timers = []; }
    function clearAll() { stopDemo(); demo = false; input.value = ''; card.classList.remove('px-done'); read('', true); }
    function runDemo(n, quiet) {
      stopDemo(); demo = true; state = ''; card.classList.remove('px-done');
      if (quiet) { input.value = read(n, true); return; }
      input.value = ''; read('', true); setMsg('demo');
      for (var i = 1; i <= n.length; i++) (function (i) {
        timers.push(setTimeout(function () { input.value = read(n.slice(0, i)); if (i < n.length) setMsg('demo'); }, 260 + i * 170));
      })(i);
    }

    input.addEventListener('input', function () {
      if (demo) { stopDemo(); demo = false; }
      var atEnd = input.selectionStart == null || input.selectionStart >= input.value.length;
      var f = read(input.value);
      if (atEnd && f !== input.value) input.value = f;
    });
    input.addEventListener('focus', function () { if (demo) clearAll(); });
    input.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') input.blur(); });
    clr.addEventListener('click', function () { clearAll(); });
    tryB.addEventListener('click', function () { runDemo(tryB.getAttribute('data-n') || '3003779'); });

    // the first time the card is seen it shows itself once, with QCell's own QFiber line (the visitor has typed nothing yet)
    var seen = false;
    if (QC.still || QC.reduced) runDemo(tryB.getAttribute('data-n') || '3003779', true);
    else QC.inview(card, function (v) {
      if (!v || seen) return; seen = true;
      if (!input.value && d.activeElement !== input) runDemo(tryB.getAttribute('data-n') || '3003779');
    }, '0px 0px -28% 0px');
  });
})(window);
