/* 24-prefix.js - the 83 prefix. (1) QCell's own campaign photograph drifts a little slower than the page (depth; transform only).
   The numeral itself is the hero's end frame since 1206a (20-hero.js).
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

  /* ================= 1. the photograph: she drifts a little slower than the page (depth) ================= */
  QC.ready(function () {
    var fig = $('.px-fig'), woman = $('.px-woman'), halo = $('.px-halo');
    if (!fig || !woman || QC.reduced || QC.still) return;
    QC.through(fig, function (p) {
      woman.style.transform = 'translate3d(0,' + ((0.5 - p) * 34).toFixed(1) + 'px,0)';
      if (halo) halo.style.transform = 'translate3d(-50%,' + ((p - 0.5) * 40).toFixed(1) + 'px,0)';
    });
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
