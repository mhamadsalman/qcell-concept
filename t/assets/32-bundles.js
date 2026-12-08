/* 38-bundles.js - THE Q DIAL. A ring the thumb turns to pick a bundle (drag, flick, tap a stop, the two buttons, the arrow keys).
   The centre shows the price in dalasi, what you get, the validity and QCell's real USSD code as a tel: link.
   Only transform / opacity move (the lit arc is one SVG stroke on its own layer); the ring's centre is measured once per gesture. */
(function (W) {
  'use strict';
  var QC = W.QC, d = document, M = Math;
  if (!QC) return;

  /* =====================================================================================================================
     THE COPY AND THE FACTS - one block. Every number is QCell's own (sources: _reports/facts-38-bundles.md).
     A family goes ON THE DIAL only when every bundle in it has a price, an allowance, a validity and a code.
     Sunu Bundle and Data Fiesta have no validity on qcell.gm, so they are listed under the dial and in the full list.
     ===================================================================================================================== */
  var FAMILIES = [
    { key: 'ultimate', tab: 'All-in-one', name: 'Ultimate Bundle', kind: 'Data + minutes + SMS', code: '*343#', then: 'then choose 2',
      note: 'Data, off-net minutes and SMS in one bundle. Also in the QCell app and at your nearest customer care center.',
      head: ['Price', 'Data', 'Mins (off-net)', 'SMS', 'Valid'],
      items: [
        { price: '75', data: '1GB', mins: '15 Mins', sms: '50 SMS', valid: '7 Days' },
        { price: '150', data: '3GB', mins: '20 Mins', sms: '50 SMS', valid: '14 Days' },
        { price: '250', data: '5GB', mins: '30 Mins', sms: '100 SMS', valid: '14 Days' },
        { price: '500', data: '10GB', mins: '60 Mins', sms: '100 SMS', valid: '21 Days' }
      ] },
    { key: 'unlimited', tab: 'Unlimited', name: 'Unlimited Bundle', kind: 'Unlimited speed and data', code: '*343#', then: 'then choose 3',
      note: 'QCell: “not capped in speed or data”. You get the full speed of the 4G or 5G network.',
      head: ['Price', 'Data', 'Valid'],
      items: [
        { price: '500', data: 'Unlimited', say: 'Unlimited data', valid: '1 Day' },
        { price: '1,400', data: 'Unlimited', say: 'Unlimited data', valid: '3 Days' },
        { price: '3,300', data: 'Unlimited', say: 'Unlimited data', valid: '7 Days' }
      ] },
    { key: 'senegal', tab: 'Roaming', name: 'Senegal Roaming Pack', kind: 'Your QCell line in Senegal', code: '*343#', then: 'then choose 5',
      note: 'Stay connected whenever you’re in Senegal. The two biggest packs add minutes and SMS.',
      head: ['Price', 'Bundle', 'Valid'],
      items: [
        { price: '45', data: '100MB', valid: '3 Days' },
        { price: '95', data: '500MB', valid: '15 Days' },
        { price: '395', data: '2GB', valid: '15 Days' },
        { price: '995', data: '1GB', mins: '20 Mins', sms: '50 SMS', valid: '15 Days' },
        { price: '1,995', data: '3GB', mins: '30 Mins', sms: '75 SMS', valid: '30 Days' }
      ] },
    { key: 'sunu', name: 'Sunu Bundle', kind: 'Mobile data bundles', code: '*303#', then: 'then reply 1',
      items: [
        { price: '7.5', data: '20MB' }, { price: '9', data: '40MB' }, { price: '18', data: '80MB' }, { price: '24', data: '100MB' },
        { price: '30', data: '150MB' }, { price: '40', data: '200MB' }, { price: '48', data: '250MB' }, { price: '53', data: '300MB' },
        { price: '55', data: '500MB' }, { price: '60', data: '750MB' }, { price: '65', data: '1GB' }, { price: '75', data: '1.5GB' },
        { price: '150', data: '3GB' }, { price: '220', data: '4GB' }, { price: '250', data: '5GB' }, { price: '400', data: '8GB' },
        { price: '500', data: '10GB' }, { price: '650', data: '13GB' }, { price: '750', data: '15GB' }, { price: '1,250', data: '25GB' }
      ] },
    { key: 'fiesta', name: 'Data Fiesta', kind: 'Social media bundles', code: '*343#', then: 'then choose 1',
      foot: 'For Facebook, WhatsApp, Instagram, TikTok, Snapchat, Telegram and X.',
      items: [ { price: '10', data: '50MB' }, { price: '40', data: '400MB' }, { price: '100', data: '1.2GB' } ] }
  ];
  var COPY = {
    cur: 'D',                                             // QCell writes dalasi as D75, D1,400
    valid: 'Valid ',
    dial: 'Dial ',
    app: 'Or buy it in the QCell app.',
    noValid: 'Validity is not listed on qcell.gm.',
    to: ' to ',
    forD: ' for ',
    open: 'See every bundle', close: 'Hide the list',
    start: 1                                              // the stop each family opens on (the second one, so the arc is lit)
  };
  /* ===================================================================================================================== */

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function tel(code) { return 'tel:' + code.replace(/#/g, '%23'); }
  function gets(it, list) { var a = [list ? it.data : (it.say || it.data)]; if (it.mins) a.push(it.mins); if (it.sms) a.push(it.sms); return a.join(' + '); }
  function complete(f) { if (!f.code || !f.items.length) return false; for (var i = 0; i < f.items.length; i++) { var t = f.items[i]; if (!t.price || !t.data || !t.valid) return false; } return true; }
  var DIAL = FAMILIES.filter(complete), REST = FAMILIES.filter(function (f) { return !complete(f); });

  if (W.QSound && W.QSound.define) {
    W.QSound.define('bd-tick', function (k, t) { k.noise(t, .014, 'bandpass', 3000, 2200, 2.6, .2, .001); k.osc(t, 'sine', 1240, 900, .03, .002, .06, .05); });
    W.QSound.define('bd-fam', function (k, t) { k.osc(t, 'sine', 520, 600, .08, .008, .09, .13); k.osc(t + .075, 'sine', 780, 860, .08, .008, .07, .16); k.noise(t, .05, 'highpass', 5200, 7400, .7, .03, .01); });
  }

  QC.ready(function () {
    var sec = d.getElementById('bundles'); if (!sec || !DIAL.length) return;
    var $ = function (id) { return d.getElementById(id); };
    var dial = $('bd-dial'), band = $('bd-band'), lens = $('bd-lens'), tabs = $('bd-tabs');
    var arm = sec.querySelector('.bd-arm'), knob = sec.querySelector('.bd-knob'), bead = sec.querySelector('.bd-bead');
    var arc = sec.querySelector('.bd-arc'), glow = sec.querySelector('.bd-arc-glow'), arcSvg = sec.querySelector('.bd-svg-arc');
    var gTicks = sec.querySelector('.bd-ticks'), gStops = sec.querySelector('.bd-stops'), track = sec.querySelector('.bd-track');
    var eKick = $('bd-kicker'), eNum = $('bd-num'), eGets = $('bd-gets'), eValid = $('bd-valid'), eUssd = $('bd-ussd'), eCode = $('bd-code');
    var eDots = $('bd-dots'), eHow = $('bd-how'), eNote = $('bd-note'), bPrev = $('bd-prev'), bNext = $('bd-next');
    var eSr = $('bd-sr'), srT = 0;
    var NS = 'http://www.w3.org/2000/svg';
    var canAnim = !!(lens.animate) && !QC.reduced;

    /* ---- geometry (viewBox 400): the dial runs 270 degrees, from half past seven round the top to half past four ---- */
    var A0 = -135, A1 = 135, R = 174, CIRC = 2 * M.PI * R, PITCH = (A1 - A0) / 360 * CIRC / 60, nDots = -1;
    function pt(a, r) { var t = a * M.PI / 180; return [200 + r * M.sin(t), 200 - r * M.cos(t)]; }
    (function () { var p0 = pt(A0, R), p1 = pt(A1, R); var dd = 'M' + p0[0].toFixed(2) + ' ' + p0[1].toFixed(2) + 'A' + R + ' ' + R + ' 0 1 1 ' + p1[0].toFixed(2) + ' ' + p1[1].toFixed(2); track.setAttribute('d', dd); arc.setAttribute('d', dd); glow.setAttribute('d', dd); })();
    var minor = [];
    (function () {
      for (var a = A0; a <= A1 + .01; a += 4.5) {
        var l = d.createElementNS(NS, 'line'), p = pt(a, 187.5), q = pt(a, 193.5);
        l.setAttribute('x1', p[0].toFixed(2)); l.setAttribute('y1', p[1].toFixed(2)); l.setAttribute('x2', q[0].toFixed(2)); l.setAttribute('y2', q[1].toFixed(2));
        gTicks.appendChild(l); minor.push({ a: a, el: l });
      }
    })();

    /* ---- state ---- */
    var fam = DIAL[0], n = fam.items.length, step = (A1 - A0) / M.max(1, n - 1);
    var ang = A0, vel = 0, tgt = 0, cur = -1, shown = A0, raf = 0, last = 0, drag = null, lastTick = 0, majors = [], stops = [];
    function angOf(i) { return A0 + i * step; }
    function clampI(i) { return i < 0 ? 0 : i > n - 1 ? n - 1 : i; }

    /* ---- the readout: numbers roll, they never jump ---- */
    function setLine(el, txt, dir, instant) {
      if (el._t === txt) return; el._t = txt;
      var old = el.lastElementChild, nu = d.createElement('span'); nu.className = 'bd-ri'; nu.textContent = txt;
      if (instant || !old || !canAnim) { el.textContent = ''; el.appendChild(nu); return; }
      while (el.children.length > 1) el.removeChild(el.firstElementChild);
      el.appendChild(nu);
      var a = old.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(' + (-dir * 100) + '%)', opacity: 0 }], { duration: 220, easing: 'cubic-bezier(.5,0,1,1)', fill: 'forwards' });
      a.onfinish = function () { if (old.parentNode) old.parentNode.removeChild(old); };
      nu.animate([{ transform: 'translateY(' + (dir * 100) + '%)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 360, easing: 'cubic-bezier(.16,1,.3,1)' });
    }
    function setNum(txt, dir, instant) {
      var old = eNum._t || ''; if (old === txt) return; eNum._t = txt;
      var h = ''; for (var i = 0; i < txt.length; i++) h += '<span class="bd-c"><span class="bd-ci">' + esc(txt.charAt(i)) + '</span></span>';
      eNum.innerHTML = h;
      if (instant || !canAnim) return;
      var cells = eNum.children, m = cells.length, off = old.length - m;
      for (var j = 0; j < m; j++) {
        var oc = j + off >= 0 ? old.charAt(j + off) : '', nc = txt.charAt(j);
        if (oc === nc) continue;
        var cell = cells[j], dl = (m - 1 - j) * 26;
        if (oc) {
          var g = d.createElement('span'); g.className = 'bd-ci'; g.setAttribute('aria-hidden', 'true'); g.textContent = oc; cell.appendChild(g);
          g.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(' + (-dir * 104) + '%)' }], { duration: 300, delay: dl, easing: 'cubic-bezier(.5,0,.7,.4)', fill: 'both' });
        }
        cell.firstChild.animate([{ transform: 'translateY(' + (dir * 104) + '%)' }, { transform: 'translateY(0)' }], { duration: 420, delay: dl, easing: 'cubic-bezier(.2,.9,.25,1.12)', fill: 'backwards' });
      }
    }
    function readout(dir, instant) {
      var it = fam.items[cur];
      setLine(eKick, fam.name, dir, instant);
      setNum(it.price, dir, instant);
      setLine(eGets, gets(it), dir, instant);
      setLine(eValid, COPY.valid + it.valid, dir, instant);
      eUssd.setAttribute('href', tel(fam.code)); eCode.textContent = fam.code;
      eUssd.setAttribute('aria-label', COPY.dial + fam.code + ', ' + fam.then + ': ' + fam.name + ' ' + COPY.cur + it.price);
      var how = COPY.dial + fam.code + ', ' + fam.then + '.';
      if (eHow._t !== how) { eHow._t = how; eHow.innerHTML = esc(how) + '<span>' + esc(COPY.app) + '</span>'; }
      var say = fam.name + ', ' + COPY.cur + it.price + ': ' + gets(it) + (it.mins && fam.key === 'ultimate' ? ' (off-net minutes)' : '') + ', ' + COPY.valid.toLowerCase() + it.valid + '. ' + how;
      band.setAttribute('aria-valuemax', n); band.setAttribute('aria-valuenow', cur + 1); band.setAttribute('aria-valuetext', say);
      clearTimeout(srT); srT = setTimeout(function () { eSr.textContent = say; }, 320);
      bPrev.disabled = cur <= 0; bNext.disabled = cur >= n - 1;
      if (eDots) {                                          // 1208a: page dots under the ring - the current pack is the long one, then "2 of 4"
        var j; if (eDots._n !== n) { eDots._n = n; var dh = ''; for (j = 0; j < n; j++) dh += '<i></i>'; eDots.innerHTML = dh + '<b></b>'; }
        var dc = eDots.children; for (j = 0; j < n; j++) dc[j].className = j === cur ? 'on' : ''; dc[n].textContent = (cur + 1) + ' of ' + n;
      }
      var lim = angOf(cur) + .1, i;
      for (i = 0; i < minor.length; i++) minor[i].el.classList.toggle('bd-lit', minor[i].a <= lim);
      for (i = 0; i < majors.length; i++) { majors[i].classList.toggle('bd-lit', i <= cur); stops[i].classList.toggle('bd-lit', i <= cur); }
    }
    function pulse() {
      if (!canAnim) return;
      lens.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.022)', offset: .35 }, { transform: 'scale(1)' }], { duration: 220, easing: 'cubic-bezier(.3,0,.3,1)' });
      bead.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.16)', offset: .3 }, { transform: 'scale(1)' }], { duration: 240, easing: 'cubic-bezier(.3,0,.3,1)' });
    }

    /* ---- drawing: one angle drives the arm, the bead's counter-turn (its highlight stays put) and the lit arc ---- */
    function detent(a) {                                   // a soft notch at every stop: the ring feels like it clicks
      var x = (a - A0) / step, i = M.round(x), f = x - i, s = f < 0 ? -1 : 1;
      return A0 + (i + s * .5 * M.pow(2 * M.abs(f), 1.35)) * step;
    }
    function draw() {
      shown = drag ? detent(ang) : ang;
      arm.style.transform = 'rotate(' + shown.toFixed(3) + 'deg)'; sec.__bdAng = shown; sec.__bdA = [A0, A1];   // 1207b: the particle ring reads the angle
      knob.style.transform = 'rotate(' + (-shown).toFixed(3) + 'deg)';
      var len = M.max(0, (shown - A0) / 360 * CIRC), nd = M.floor(len / PITCH + 1.02);          // the lit arc is a row of light dots: one more lights as the orb passes it
      if (nd !== nDots) {
        nDots = nd; var da = '';
        for (var q9 = 0; q9 < nd; q9++) da += '0.1 ' + (PITCH - 0.1).toFixed(3) + ' ';
        da += '0 ' + (CIRC + 40).toFixed(2);
        arc.setAttribute('stroke-dasharray', da); glow.setAttribute('stroke-dasharray', da);
      }
      arcSvg.style.opacity = len < .6 ? 0 : 1;
      var i = clampI(M.round((shown - A0) / step));
      if (i !== cur) {
        var dir = i > cur ? 1 : -1, first = cur < 0; cur = i;
        readout(dir, first);
        if (!first) {
          var now = performance.now();
          if (now - lastTick > 26) { lastTick = now; QC.sfx('bd-tick', { rate: .92 + .3 * (n > 1 ? i / (n - 1) : 0), gain: .9 }); }
          sec.__bdLand = now; sec.__bdDir = dir;                    // 1207c: the particle ring bursts a little on every bundle it lands
          pulse();
        }
      }
    }
    function frame(now) {
      raf = 0;
      var dt = last ? M.min(.034, (now - last) / 1000) : .0167; last = now;
      if (!drag) {
        var goal = angOf(tgt);
        if (QC.reduced) { ang = goal; vel = 0; }
        else {
          var sub = 2, h = dt / sub;
          for (var s = 0; s < sub; s++) { vel += (-190 * (ang - goal) - 21 * vel) * h; ang += vel * h; }
          if (M.abs(ang - goal) < .04 && M.abs(vel) < .6) { ang = goal; vel = 0; }
        }
      }
      draw();
      if (drag || ang !== angOf(tgt)) raf = W.requestAnimationFrame(frame); else last = 0;
    }
    function wake() { if (!raf) raf = W.requestAnimationFrame(frame); }
    function go(i) { i = clampI(i); tgt = i; wake(); }

    /* ---- the stops of a family ---- */
    function buildStops() {
      gStops.textContent = ''; majors.forEach(function (m) { if (m.parentNode) m.parentNode.removeChild(m); }); majors = []; stops = [];
      for (var i = 0; i < n; i++) {
        var a = angOf(i), p = pt(a, 185), q = pt(a, 196.5), c = pt(a, R);
        var l = d.createElementNS(NS, 'line'); l.setAttribute('class', 'bd-major');
        l.setAttribute('x1', p[0].toFixed(2)); l.setAttribute('y1', p[1].toFixed(2)); l.setAttribute('x2', q[0].toFixed(2)); l.setAttribute('y2', q[1].toFixed(2));
        gTicks.appendChild(l); majors.push(l);
        var o = d.createElementNS(NS, 'circle'); o.setAttribute('cx', c[0].toFixed(2)); o.setAttribute('cy', c[1].toFixed(2)); o.setAttribute('r', 3.6);
        gStops.appendChild(o); stops.push(o);
      }
    }
    function setFamily(key, quiet) {
      var f = null, idx = 0; for (var i = 0; i < DIAL.length; i++) if (DIAL[i].key === key) { f = DIAL[i]; idx = i; }
      if (!f) return;
      var same = f === fam && cur >= 0;
      fam = f; n = f.items.length; step = (A1 - A0) / M.max(1, n - 1);
      tabs.style.setProperty('--bd-i', idx);
      var tb = tabs.querySelectorAll('.bd-tab'); for (var t = 0; t < tb.length; t++) { var on = tb[t].getAttribute('data-fam') === key; tb[t].setAttribute('aria-selected', on ? 'true' : 'false'); tb[t].tabIndex = on ? 0 : -1; }
      eNote.textContent = f.note || '';
      if (same) return;
      buildStops();
      var first = cur < 0; tgt = clampI(COPY.start);
      cur = clampI(M.round((ang - A0) / step));
      readout(1, first);                                   // the new family's numbers roll in at once, then the knob glides to its stop
      if (!quiet) QC.sfx('bd-fam');
      wake();
    }

    /* ---- the tabs ---- */
    (function () {
      tabs.style.gridTemplateColumns = 'repeat(' + DIAL.length + ',minmax(0,1fr))';
      var thumb = tabs.querySelector('.bd-tabs-thumb'); if (thumb) thumb.style.width = 'calc((100% - 8px) / ' + DIAL.length + ')';
      DIAL.forEach(function (f, i) {
        var b = d.createElement('button'); b.type = 'button'; b.className = 'bd-tab'; b.setAttribute('role', 'tab'); b.setAttribute('data-fam', f.key); b.setAttribute('data-quiet', '');
        b.setAttribute('aria-controls', 'bd-lens'); b.textContent = f.tab; b.setAttribute('aria-label', f.tab + ': ' + f.name);
        b.addEventListener('click', function () { setFamily(f.key); });
        tabs.appendChild(b);
      });
      tabs.addEventListener('keydown', function (e) {
        var k = e.key, i = DIAL.indexOf(fam);
        if (k === 'ArrowRight' || k === 'ArrowLeft') { e.preventDefault(); i = (i + (k === 'ArrowRight' ? 1 : DIAL.length - 1)) % DIAL.length; setFamily(DIAL[i].key); var b = tabs.querySelector('[data-fam="' + DIAL[i].key + '"]'); if (b) b.focus(); }
      });
    })();
    /* a link anywhere on the page can set the dial:  <a href="#bundles" data-bd-fam="senegal"> */
    d.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[data-bd-fam]') : null;
      if (a) setFamily(a.getAttribute('data-bd-fam'), true);
    });

    /* ---- turning it: a drag that starts on the ring. The centre is read ONCE, at pointerdown ---- */
    function pAng(g, e) { return M.atan2(e.clientY - g.cy, e.clientX - g.cx) * 180 / M.PI; }
    function rubber(a) { if (a < A0) return A0 - M.min(16, (A0 - a) * .28); if (a > A1) return A1 + M.min(16, (a - A1) * .28); return a; }
    function startDrag(e) {
      if (e.button || drag) return;
      var r = dial.getBoundingClientRect();
      var g = { id: e.pointerId, cx: r.left + r.width / 2, cy: r.top + r.height / 2, acc: 0, a0: ang, x0: e.clientX, y0: e.clientY, t0: e.timeStamp, moved: false, hist: [] };
      g.last = pAng(g, e); g.tap = g.last + 90; g.hist.push([e.timeStamp, ang]);
      ang = shown; g.a0 = ang; vel = 0; drag = g;
      try { band.setPointerCapture(e.pointerId); } catch (x) { /* a synthetic pointer */ }
      dial.classList.add('bd-grab');
      if (e.pointerType === 'mouse') e.preventDefault();
      wake();
    }
    /* the ring itself lets a vertical swipe scroll the page (touch-action:pan-y: a thumb resting on it must never trap the scroll);
       a sideways drag on it turns the dial, and the BEAD is the handle that turns in every direction (touch-action:none) */
    band.addEventListener('pointerdown', startDrag);
    if (knob) {
      knob.addEventListener('pointerdown', startDrag);
      knob.addEventListener('touchstart', function (e) { if (e.cancelable) e.preventDefault(); }, { passive: false });
    }
    band.addEventListener('pointermove', function (e) {
      var g = drag; if (!g || e.pointerId !== g.id) return;
      var a = pAng(g, e), dA = a - g.last; if (dA > 180) dA -= 360; else if (dA < -180) dA += 360;
      g.last = a; g.acc += dA;
      if (!g.moved && (M.abs(g.acc) > 2.5 || M.abs(e.clientX - g.x0) + M.abs(e.clientY - g.y0) > 9)) g.moved = true;
      ang = rubber(g.a0 + g.acc);
      g.hist.push([e.timeStamp, ang]); while (g.hist.length > 2 && e.timeStamp - g.hist[0][0] > 110) g.hist.shift();
      wake();
    });
    function endDrag(e) {
      var g = drag; if (!g || e.pointerId !== g.id) return;
      ang = shown; drag = null; dial.classList.remove('bd-grab');
      try { band.releasePointerCapture(e.pointerId); } catch (x) { /* */ }
      if (!g.moved && e.type === 'pointerup') {            // a tap on the ring: go to the stop nearest the thumb
        var ta = g.tap; while (ta > 180) ta -= 360; while (ta < -180) ta += 360;
        if (ta >= A0 - step / 2 && ta <= A1 + step / 2) go(M.round((ta - A0) / step));
        wake(); return;
      }
      var v = 0, hN = g.hist.length;
      if (hN > 1) { var a = g.hist[0], b = g.hist[hN - 1], dtm = b[0] - a[0]; if (dtm > 8) v = (b[1] - a[1]) / dtm * 1000; }
      if (e.type === 'pointercancel') v = 0;
      v = v > 1100 ? 1100 : v < -1100 ? -1100 : v;
      vel = v; tgt = clampI(M.round((ang + (M.abs(v) > 240 ? v * .13 : 0) - A0) / step));     // inertia: the ring coasts on, then settles in the nearest stop
      wake();
    }
    band.addEventListener('pointerup', endDrag); band.addEventListener('pointercancel', endDrag);
    band.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    band.addEventListener('keydown', function (e) {
      var k = e.key, to = null;
      if (k === 'ArrowRight' || k === 'ArrowUp') to = tgt + 1; else if (k === 'ArrowLeft' || k === 'ArrowDown') to = tgt - 1;
      else if (k === 'Home') to = 0; else if (k === 'End') to = n - 1; else if (k === 'PageUp') to = tgt + 2; else if (k === 'PageDown') to = tgt - 2;
      if (to !== null) { e.preventDefault(); go(to); }
    });
    function nudge(b) { b.classList.remove('bd-nudge'); void b.offsetWidth; b.classList.add('bd-nudge'); }   // 1207c: the bare chevron answers the tap with a short push its way
    bPrev.addEventListener('click', function () { nudge(bPrev); go(tgt - 1); });
    bNext.addEventListener('click', function () { nudge(bNext); go(tgt + 1); });
    /* 1208a: the ring is swiped like pages - a sideways swipe over the price goes to the next / previous pack - and it says so once: the ring peeks
       ~24 px to the left and springs back (the next chevron nudges with it) after it has come into view */
    (function () {
      var sx = 0, sy = 0, sid = null;
      lens.addEventListener('pointerdown', function (e) { sid = e.pointerId; sx = e.clientX; sy = e.clientY; });
      lens.addEventListener('pointerup', function (e) {
        if (e.pointerId !== sid) return; sid = null;
        var dx = e.clientX - sx, dy = e.clientY - sy;
        if (M.abs(dx) > 36 && M.abs(dx) > M.abs(dy) * 1.3) { var b = dx < 0 ? bNext : bPrev; if (!b.disabled) { nudge(b); go(tgt + (dx < 0 ? 1 : -1)); } }
      });
      lens.addEventListener('pointercancel', function () { sid = null; });
      if (QC.still || QC.reduced || !dial.animate) return;
      var peeked = false;
      QC.inview(dial, function (v) {
        if (!v || peeked) return; peeked = true;
        setTimeout(function () {
          if (drag) return;
          dial.animate([{ transform: 'translate3d(0,0,0)' }, { transform: 'translate3d(-24px,0,0)', offset: .4 }, { transform: 'translate3d(3px,0,0)', offset: .78 }, { transform: 'translate3d(0,0,0)' }], { duration: 950, easing: 'cubic-bezier(.45,0,.25,1)' });
          if (!bNext.disabled) nudge(bNext);
        }, 1400);
      }, '0px 0px -30% 0px');
    })();

    /* ---- under the dial: the two families without a published validity, and the whole list ---- */
    function dialBtn(f) { return '<a class="ussd" href="' + tel(f.code) + '" aria-label="' + esc(COPY.dial + f.code + ', ' + f.then) + '">' + esc(f.code) + '</a><span class="bd-then">' + esc(f.then) + '</span>'; }
    (function () {
      var also = $('bd-also'), h = '';
      REST.forEach(function (f) {
        var a = f.items[0], z = f.items[f.items.length - 1];
        h += '<div class="bd-also-c glass"><p class="bd-also-k">' + esc(f.kind) + '</p><p class="bd-also-n">' + esc(f.name) + '</p>' +
          '<p class="bd-also-l"><b>' + esc(a.data) + '</b>' + COPY.forD + '<b>' + COPY.cur + esc(a.price) + '</b>' + COPY.to + '<b>' + esc(z.data) + '</b>' + COPY.forD + '<b>' + COPY.cur + esc(z.price) + '</b></p>' +
          '<div class="bd-also-d">' + dialBtn(f) + '</div></div>';
      });
      also.innerHTML = h;
      var all = $('bd-all'), t = '';
      FAMILIES.forEach(function (f) {
        t += '<article class="bd-fam card"><div class="bd-fam-h"><h3>' + esc(f.name) + '</h3><p class="bd-fam-k">' + esc(f.kind) + '</p><div class="bd-fam-d">' + dialBtn(f) + '</div></div>';
        if (f.head) {
          t += '<table class="bd-tb' + (f.head.length === 3 ? ' bd-tb-3' : '') + '"><thead><tr>' + f.head.map(function (x) { return '<th scope="col">' + esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>';
          f.items.forEach(function (it) {
            var cells = f.head.length === 5 ? [it.data, it.mins, it.sms, it.valid] : [gets(it, true), it.valid];
            t += '<tr><td>' + COPY.cur + esc(it.price) + '</td>' + cells.map(function (x) { return '<td>' + esc(x) + '</td>'; }).join('') + '</tr>';
          });
          t += '</tbody></table>';
        } else {
          t += '<ul class="bd-grid2">' + f.items.map(function (it) { return '<li><span>' + esc(it.data) + '</span><b>' + COPY.cur + esc(it.price) + '</b></li>'; }).join('') + '</ul>';
          t += '<p class="bd-fam-f">' + esc((f.foot ? f.foot + ' ' : '') + COPY.noValid) + '</p>';
        }
        t += '</article>';
      });
      all.innerHTML = t;
      var btn = $('bd-all-btn'), lab = btn.querySelector('.bd-all-t');
      all.hidden = false; void btn; void lab;                 // TIGHT 1207: the whole list lives in a bottom sheet (86-sheet.js opens it from the row)
    })();

    /* ---- start: the first stop, then the knob sweeps to its place the first time the dial is seen ---- */
    setFamily(DIAL[0].key, true);
    if (QC.still || QC.reduced) { ang = angOf(tgt); vel = 0; cur = -1; draw(); }
    else {
      tgt = 0; ang = A0; draw();
      var seen = false;
      QC.inview(dial, function (v) { if (v && !seen) { seen = true; setTimeout(function () { if (!drag && tgt === 0) go(COPY.start); }, 520); } }, '0px 0px -30% 0px');
    }

    /* THE SITE TELLS YOU WHAT TO DO (law 45, Afford): «people think they cannot move that ... they think this is a photo». On arrival the ring turns
       by itself to the next bundle and back (the price and the lines change as in real use), then a ghost fingertip presses the orb and drags it
       along the ring's own arc, there and back, the ring following it. The first touch on the dial ends it for good. The tabs get one sweep. */
    if (W.Afford && !QC.still) {
      var dFrom = 0, dTo = 0, gLoop = 0, gLast = 0, gMoved = false;
      W.Afford.demo(dial, {
        id: 'bd-dial', still: 1500, when: function () { return !drag && !raf; },
        steps: [function () { dFrom = tgt; dTo = tgt < n - 1 ? tgt + 1 : tgt - 1; go(dTo); }, function () { go(dFrom); }], stepGap: 1350, hintDelay: 450,
        hint: 'turn', loops: 2, travel: 1000, label: COPY.hint || 'Turn the ring', labelAt: [.5, .9],
        path: function (t, host) {
          if (t < gLast - .5) { gLoop++; gMoved = false; } gLast = t;
          var a = gLoop % 2 ? dTo : dFrom, b = gLoop % 2 ? dFrom : dTo;
          if (t > .03 && !gMoved) { gMoved = true; go(b); }
          var r = host.getBoundingClientRect(), p = pt(angOf(a) + (angOf(b) - angOf(a)) * t, R);
          return { x: p[0] / 400 * r.width, y: p[1] / 400 * r.height };
        }
      });
      W.Afford.tap(tabs.querySelectorAll('.bd-tab'), { id: 'bd-tabs', ghost: false, gap: 180, watch: tabs });
    }
  });
})(window);


/* 1208g - THE Q IS FINE GLITTER (the owner, 1208: «for the circle it's shit - low quality, what the fuck are those!!!» - the blue sparks had grown into
   big blurry blobs, a fuzzy clump at the handle and smeared trails). Rebuilt in the signature's own grammar (#fiveg THE FIELD): hundreds of tiny
   points - a white-hot core 0.6-1.6 px wide inside a tiny halo, never wider than ~5 px - flowing along the ring as four silk ribbons that twist
   (depth = size + brightness) like a current, plus a sparse dust. Electric blue (#F8FCFF / #BFE0FF cores, #6FB6FF, #1B75BB halo) is LAID (source-over)
   so it reads on the orange; a few white-gold sparks are added ('lighter'). The run up to the picked bundle is lit and pools brighter toward the
   handle; the rest of the circle is a fine navy dust; light pulses travel along the current. The Q's tail streams out at half past four, the
   handle is the logo's dot-globe as fine points. No trails (each frame is cleared - nothing smears), DPR <= 3 so the points stay sharp on an
   iPhone, paused off-screen (QC.loop), one still frame under reduced motion / #still. */
(function (W) {
  'use strict';
  var d = document, sec = d.getElementById('bundles'), QC = W.QC; if (!sec || !QC) return;
  QC.ready(function () {
    var cv = sec.querySelector('.bd-pcv'), dial = sec.querySelector('.bd-dial'); if (!cv || !cv.getContext || !dial) return;
    var g = cv.getContext('2d'), S = 0, dpr = 1, calm = QC.reduced || QC.still, M = Math, RAD = M.PI / 180, TAU = M.PI * 2, i;
    var phone = QC.touch || W.innerWidth < 700;
    function rnd(n) { var x = M.sin(n * 127.1 + 311.7) * 43758.5453; return x - M.floor(x); }
    function sprite(stops) { var c = d.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32); stops.forEach(function (s) { r.addColorStop(s[0], s[1]); }); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return c; }
    /* the core is the inner ~20 % of a sprite, the halo is spent by ~60 %: drawn 2-5 css px wide, it is a point, never a blob */
    var SPARK = sprite([[0, 'rgba(250,253,255,1)'], [.14, 'rgba(214,236,255,1)'], [.26, 'rgba(191,224,255,.95)'], [.4, 'rgba(111,182,255,.6)'], [.6, 'rgba(27,117,187,.2)'], [.82, 'rgba(27,117,187,.05)'], [1, 'rgba(27,117,187,0)']]);
    var INK = sprite([[0, 'rgba(16,92,158,1)'], [.24, 'rgba(27,117,187,.8)'], [.5, 'rgba(11,79,134,.2)'], [1, 'rgba(11,79,134,0)']]);
    var GOLD = sprite([[0, 'rgba(255,255,255,1)'], [.15, 'rgba(255,247,220,1)'], [.32, 'rgba(255,210,120,.55)'], [.58, 'rgba(255,172,48,.12)'], [1, 'rgba(255,172,48,0)']]);
    var MIST = sprite([[0, 'rgba(111,182,255,.32)'], [.45, 'rgba(27,117,187,.1)'], [1, 'rgba(27,117,187,0)']]);
    function lamp(s, x, y, r, a) { if (a <= .015) return; g.globalAlpha = a > 1 ? 1 : a; g.drawImage(s, x - r, y - r, r * 2, r * 2); }
    /* the current: four ribbons + dust; angles in the dial's degrees (0 = 12 o'clock, clockwise) */
    var RIBS = 4, PER = phone ? 560 : 760, DUST = phone ? 300 : 420, N = RIBS * PER + DUST, P = [];
    for (i = 0; i < N; i++) { var gs = (rnd(i + 7) + rnd(i + 8) + rnd(i + 9) - 1.5) / 1.5; P.push({ a: rnd(i + 5) * 360, rib: i < RIBS * PER ? i % RIBS : -1, v: gs, z: rnd(i + 50), sp: .7 + .6 * rnd(i + 61), tw: rnd(i + 130) * TAU, gold: rnd(i + 170) > .968 }); }
    var NT = phone ? 200 : 260, T = []; for (i = 0; i < NT; i++) T.push({ u: rnd(i + 300), z: rnd(i + 340), sd: (rnd(i + 380) + rnd(i + 381) - 1), tw: rnd(i + 420) * TAU, gold: rnd(i + 430) > .93 });   // the Q's tail
    var NG = 110, G = []; for (i = 0; i < NG; i++) { var gy = 1 - 2 * (i + .5) / NG, gr = M.sqrt(1 - gy * gy), th = i * 2.399963; G.push([M.cos(th) * gr, gy, M.sin(th) * gr]); }   // the logo's dot-globe
    var FLY = [], lt = 0, pAng = null, sv = 0, land = 0, landAt = -9;
    function size() { var w = cv.offsetWidth; if (!w) return; dpr = M.min(W.devicePixelRatio || 1, 3); S = w; cv.width = cv.height = M.round(S * dpr); }   // offsetWidth: the layout size, never the reveal's scale
    size(); W.addEventListener('resize', function () { size(); if (calm) draw(performance.now()); });
    function fr(x) { return x - M.floor(x); }
    function draw(now) {
      if (!S) { size(); if (!S) return; }
      var dt = calm ? 0 : (lt ? M.min(.05, (now - lt) / 1000) : .016); lt = now;
      var A = sec.__bdA || [-135, 135], a0 = A[0], a1 = A[1], ang = sec.__bdAng == null ? a0 : sec.__bdAng, run = M.max(0, ang - a0), t = calm ? 3.2 : now / 1000;
      if (pAng === null) pAng = ang;
      var vang = dt ? (ang - pAng) / dt : 0; pAng = ang; sv += (vang - sv) * M.min(1, dt * 9); var act = M.min(1, M.abs(sv) / 240);
      var k = dpr, c = S / 2 * k, R = S * .3625 * k, q, p;
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, cv.width, cv.height);
      if (!calm && sec.__bdLand && sec.__bdLand !== land) {             // a bundle landed: a small burst of glitter from the handle
        land = sec.__bdLand; landAt = t; var dir = sec.__bdDir || 1;
        for (q = 0; q < 34 && FLY.length < 120; q++) FLY.push({ a: ang + (M.random() - .5) * 6, r: R * (1 + (M.random() - .5) * .04), va: dir * (30 + 110 * M.random()) * (M.random() < .2 ? -.4 : 1), vr: (M.random() < .6 ? 1 : -.65) * (.06 + .26 * M.random()) * R, life: 0, L: .45 + M.random() * .6, z: M.random(), gold: M.random() < .2 });
      }
      var boost = 1 + .25 * act, gold = [];
      /* the current: every point moves once and is laid (source-over) - lit blue up to the picked bundle, a fine navy dust after it */
      for (q = 0; q < N; q++) {
        p = P[q];
        p.a += dt * ((p.rib < 0 ? 8 : 15 + 9 * p.sp) + sv * (.45 + .5 * p.z)); p.a = ((p.a % 360) + 360) % 360;
        var rel = (((p.a - a0) % 360) + 360) % 360, ar = p.a * RAD, off, near;
        if (p.rib >= 0) {
          var ph = p.rib * 1.83, th = ar * 4 + t * .9 + ph, w = .0075 + .0025 * (p.rib & 1);
          off = (p.rib - 1.5) * .011 + .015 * M.sin(ar * 3 + t * .55 + ph) + .006 * M.sin(ar * 7 - t * .9 + ph * 1.3) + p.v * w * M.cos(th);
          near = .5 + .5 * p.v * M.sin(th);                            // the ribbon twists: its near side is bigger and brighter
        } else { off = p.v * .055 + .01 * M.sin(t * .7 + p.tw); near = p.z * .7; }
        var ca = (p.a - 90) * RAD, rr = R * (1 + off), x = c + M.cos(ca) * rr, y = c + M.sin(ca) * rr;
        var twk = .62 + .38 * M.sin(t * (2.2 + 2 * p.z) + p.tw);
        var pu = p.rib >= 0 ? M.exp(-M.pow(fr(p.a / 180 - t * .12 + p.rib * .37) - .5, 2) * 110) : 0;   // light pulses travel along the current
        if (p.gold) { gold.push(x, y, near, twk, rel <= run + .6 ? 1 : .55); continue; }
        if (rel <= run + .6) {
          var pool = run > 0 ? M.max(0, 1 - (run - rel) / 70) : 0;      // pools brighter toward the handle
          lamp(SPARK, x, y, k * (1.5 + 1.7 * near + .8 * pu + .5 * pool), (.62 + .45 * near + .4 * pu + .3 * pool) * twk * boost);
        } else if (p.z > .3 || p.rib < 0) {
          lamp(INK, x, y, k * (1.1 + 1.2 * near), (.34 + .4 * near + .25 * pu) * twk * (rel > a1 - a0 ? .8 : 1));
        }
      }
      /* the Q's tail: a fine stream leaving the ring at half past four, where the dial ends */
      var tx = M.cos(45 * RAD), ty = M.sin(45 * RAD), full = .55 + .45 * M.min(1, run / (a1 - a0));
      for (q = 0; q < NT; q++) {
        p = T[q]; if (!calm) { p.u += dt * (.16 + .2 * p.z) * (1 + act); if (p.u >= 1) p.u -= 1; }
        var fd = p.u < .12 ? p.u / .12 : p.u > .72 ? (1 - p.u) / .28 : 1, tr = R * (.97 + .46 * p.u), lat = p.sd * R * .045 * (1 - .4 * p.u);
        var px = c + tx * tr - ty * lat, py = c + ty * tr + tx * lat, tk = .62 + .38 * M.sin(t * 3 + p.tw);
        if (p.gold) { gold.push(px, py, p.z, tk, fd * full); continue; }
        lamp(SPARK, px, py, k * (1.4 + 1.6 * p.z), (.5 + .5 * p.z) * fd * full * tk);
      }
      /* flyers: fine glitter peeling off the handle while the ring turns, and a burst on a landing */
      if (!calm && act > .08 && FLY.length < 120 && M.random() < dt * 45 * act) FLY.push({ a: ang - (sv > 0 ? 1 : -1) * M.random() * 14, r: R * (1 + (M.random() - .5) * .04), va: sv * (.35 + .5 * M.random()), vr: (M.random() < .5 ? 1 : -.6) * (.03 + .13 * M.random()) * R, life: 0, L: .5 + M.random() * .6, z: M.random(), gold: M.random() < .15 });
      for (q = FLY.length - 1; q >= 0; q--) {
        var fl = FLY[q]; fl.life += dt; if (fl.life >= fl.L) { FLY.splice(q, 1); continue; }
        fl.a += fl.va * dt; fl.r += fl.vr * dt; var fk = 1 - fl.life / fl.L, fa = (fl.a - 90) * RAD, fx = c + M.cos(fa) * fl.r, fy = c + M.sin(fa) * fl.r;
        if (fl.gold) gold.push(fx, fy, fl.z, 1, fk); else lamp(SPARK, fx, fy, k * (1 + 1.3 * fl.z) * (.5 + .5 * fk), .9 * fk);
      }
      /* the handle: the logo's dot-globe as fine points, turning slowly, breathing; a landing makes it flash */
      var ha = (ang - 90) * RAD, gx = c + M.cos(ha) * R, gyy = c + M.sin(ha) * R, lf = M.max(0, 1 - (t - landAt) / .45);
      var gR = S / 1.2 * .064 * k * (calm ? 1 : 1 + .04 * M.sin(t * 2.6) + .1 * lf), yaw = calm ? .6 : t * .55, cy = M.cos(yaw), sy = M.sin(yaw), cx = M.cos(.38), sx = M.sin(.38);
      lamp(MIST, gx, gyy, gR * 1.5, .45 + .3 * lf);
      for (q = 0; q < NG; q++) {
        var v = G[q], x1 = v[0] * cy - v[2] * sy, z1 = v[0] * sy + v[2] * cy, y2 = v[1] * cx - z1 * sx, z2 = v[1] * sx + z1 * cx;
        if (z2 < -.25) continue;
        var fz = (z2 + .25) / 1.25;
        lamp(SPARK, gx + x1 * gR, gyy + y2 * gR, k * (1.2 + 1.4 * fz), .5 + .5 * fz);
      }
      /* the white-gold sparks, added on top: a few, fine */
      g.globalCompositeOperation = 'lighter';
      for (q = 0; q < gold.length; q += 5) lamp(GOLD, gold[q], gold[q + 1], k * (1.4 + 1.6 * gold[q + 2]), (.4 + .55 * gold[q + 2]) * gold[q + 3] * gold[q + 4]);
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    }
    sec.__bdDraw = draw;
    if (calm) { setTimeout(function () { size(); draw(performance.now()); }, 200); return; }
    QC.loop(dial, draw);
  });
})(window);
