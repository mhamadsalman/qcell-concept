/* 32-bundles.js - THE PLAN CARDS (1210f). Screen 2: three cards per family (All-in-one / Unlimited / Roaming), each = the GB (or the days),
   the price in dalasi, a row of ten Dot Light lamps that switch on when the card comes into view, and one big tap that opens the dialler.
   Replaces the Q dial ring (a WebGL canvas, «stacked canvases» - the judges, 1210e). The default three cards are in the HTML (no flash, and a
   text reader sees the prices); this file wires the family row, relights the lamps, and fills the full list in the sheet (86-sheet.js opens it).
   THE FACTS - one block. Every number is QCell's own (sources: _reports/facts-38-bundles.md). A family is offered as cards only when every
   bundle has a price, an allowance, a validity and a code; Sunu Bundle and Data Fiesta have no validity on qcell.gm, so they live in the list.
   1212a ONE WAY: every code reads "*CODE# then N" (QCell's "Choose Option N" / "Reply N"), on the cards, in the sheet, under the cards and in the
   doors ticker; sources per code: _reports/job-1212a-facts.md. */
(function (W) {
  'use strict';
  var d = document, sec = d.getElementById('bundles'), QC = W.QC;
  if (!sec || !QC) return;

  var FAMILIES = [
    { key: 'ultimate', name: 'Ultimate Bundle', kind: 'Data, off-net minutes and SMS', tab: 'All-in-one', code: '*343#', then: 'then 2', show: [0, 2, 3], hi: 1,
      note: 'Minutes are off-net. Also in the QCell app and at every customer care centre.',
      head: ['Price', 'Data', 'Mins', 'SMS', 'Valid'],
      items: [
        { price: '75', data: '1GB', mins: '15 Mins', sms: '50 SMS', valid: '7 Days' },
        { price: '150', data: '3GB', mins: '20 Mins', sms: '50 SMS', valid: '14 Days' },
        { price: '250', data: '5GB', mins: '30 Mins', sms: '100 SMS', valid: '14 Days' },
        { price: '500', data: '10GB', mins: '60 Mins', sms: '100 SMS', valid: '21 Days' }
      ] },
    { key: 'unlimited', name: 'Unlimited Bundle', kind: 'Unlimited speed and data', tab: 'Unlimited', code: '*343#', then: 'then 3', show: [0, 1, 2], hi: 1,
      note: 'QCell: not capped in speed or data, the full speed of the 4G or 5G network.',
      head: ['Price', 'Data', 'Valid'],
      items: [
        { price: '500', data: 'Unlimited', valid: '1 Day' },
        { price: '1,400', data: 'Unlimited', valid: '3 Days' },
        { price: '3,300', data: 'Unlimited', valid: '7 Days' }
      ] },
    { key: 'senegal', name: 'Senegal Roaming Pack', kind: 'Your QCell line in Senegal', tab: 'Roaming', code: '*343#', then: 'then 5', show: [1, 2, 4], hi: 1,
      note: 'Stay connected whenever you are in Senegal.',
      head: ['Price', 'Bundle', 'Valid'],
      items: [
        { price: '45', data: '100MB', valid: '3 Days' },
        { price: '95', data: '500MB', valid: '15 Days' },
        { price: '395', data: '2GB', valid: '15 Days' },
        { price: '995', data: '1GB', mins: '20 Mins', sms: '50 SMS', valid: '15 Days' },
        { price: '1,995', data: '3GB', mins: '30 Mins', sms: '75 SMS', valid: '30 Days' }
      ] },
    { key: 'sunu', name: 'Sunu Bundle', kind: 'Mobile data bundles', code: '*303#', then: 'then 1',
      items: [
        { price: '7.5', data: '20MB' }, { price: '9', data: '40MB' }, { price: '18', data: '80MB' }, { price: '24', data: '100MB' },
        { price: '30', data: '150MB' }, { price: '40', data: '200MB' }, { price: '48', data: '250MB' }, { price: '53', data: '300MB' },
        { price: '55', data: '500MB' }, { price: '60', data: '750MB' }, { price: '65', data: '1GB' }, { price: '75', data: '1.5GB' },
        { price: '150', data: '3GB' }, { price: '220', data: '4GB' }, { price: '250', data: '5GB' }, { price: '400', data: '8GB' },
        { price: '500', data: '10GB' }, { price: '650', data: '13GB' }, { price: '750', data: '15GB' }, { price: '1,250', data: '25GB' }
      ] },
    { key: 'fiesta', name: 'Data Fiesta', kind: 'Social media bundles', code: '*343#', then: 'then 1',
      foot: 'For Facebook, WhatsApp, Instagram, TikTok, Snapchat, Telegram and X.',
      items: [{ price: '10', data: '50MB' }, { price: '40', data: '400MB' }, { price: '100', data: '1.2GB' }] }
  ];
  var NOVALID = 'Validity is not listed on qcell.gm.';

  var $ = function (s) { return sec.querySelector(s); }, $$ = function (s) { return Array.prototype.slice.call(sec.querySelectorAll(s)); };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function tel(code) { return 'tel:' + code.replace(/#/g, '%23'); }
  function gb(s) { var m = /([\d.]+)\s*(GB|MB)/i.exec(s); return m ? +m[1] / (/MB/i.test(m[2]) ? 1000 : 1) : 0; }
  function low(s) { return String(s).toLowerCase(); }
  var PHONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>';
  function fam(k) { for (var i = 0; i < FAMILIES.length; i++) if (FAMILIES[i].key === k) return FAMILIES[i]; return FAMILIES[0]; }

  function card(f, it, slot, max) {
    var unl = /unlimited/i.test(it.data), n = unl ? 10 : Math.max(1, Math.round(gb(it.data) / max * 10)), big, meta = [], i, g = '';
    if (unl) { big = '<p class="bx-big bx-word num">' + esc(low(it.valid)) + '</p>'; meta.push('<b>Unlimited data</b>'); meta.push('<span>full 4G or 5G speed</span>'); }
    else {
      var m = /([\d.]+)\s*(GB|MB)/i.exec(it.data);
      big = '<p class="bx-big num"><b>' + esc(m[1]) + '</b><small>' + esc(m[2].toUpperCase()) + '</small></p>';
      meta.push('<b>' + esc(low(it.valid)) + '</b>'); if (it.mins) meta.push('<span>' + esc(low(it.mins)) + '</span>'); if (it.sms) meta.push('<span>' + esc(it.sms) + '</span>');
    }
    for (i = 0; i < 10; i++) g += '<i' + (i < n ? ' class="on"' : '') + ' style="--i:' + i + '"></i>';
    var say = (unl ? 'Unlimited data, ' : it.data + ', ') + low(it.valid) + ', D' + it.price;
    return '<li class="bx-card' + (slot === f.hi ? ' bx-hi' : '') + '" style="--n:' + n + '">' +
      '<div class="bx-top">' + big + '<p class="bx-price price"><small>D</small>' + esc(it.price) + '</p></div>' +
      '<p class="bx-meta">' + meta.join('') + '</p>' +
      '<span class="bx-gauge' + (unl ? ' bx-all' : '') + '" aria-hidden="true">' + g + '</span>' +
      '<a class="bx-dial" href="' + tel(f.code) + '" aria-label="Dial ' + esc(f.code) + ' ' + esc(f.then) + ', for ' + esc(say) + '">' + PHONE +
      '<span>Dial <b>' + esc(f.code) + '</b></span><small>' + esc(f.then.replace('choose ', '') + ' · ' + f.tab) + '</small></a></li>';
  }

  QC.ready(function () {
    var list = $('#bx-cards'), note = $('#bx-note'), tabs = $$('.bx-fam'), thumb = $('.bx-thumb'), row = $('.bx-fams'), cur = 'ultimate', busy = 0, seen = false;
    $$('.bx-gauge i').forEach(function (e, j) { e.style.setProperty('--i', j % 10); });

    function place() {                                   // the lit thumb sits under the picked family (offsetLeft: the layout, never a reveal's transform)
      var t = sec.querySelector('.bx-fam[aria-selected="true"]'); if (!t || !thumb) return;
      thumb.style.width = t.offsetWidth + 'px'; thumb.style.transform = 'translate3d(' + t.offsetLeft + 'px,0,0)';
    }
    function light() { $$('.bx-card').forEach(function (c) { c.classList.add('bx-on'); }); }
    function draw(k) {
      var f = fam(k), max = 0;
      f.show.forEach(function (i) { var v = gb(f.items[i].data); if (v > max) max = v; });
      list.innerHTML = f.show.map(function (i, s) { return card(f, f.items[i], s, max || 1); }).join('');
      list.setAttribute('aria-label', f.name + ': ' + f.kind);
      if (note) note.textContent = f.note || '';
    }
    function pick(k, quiet) {
      if (k === cur) return; cur = k;
      tabs.forEach(function (t) { t.setAttribute('aria-selected', t.getAttribute('data-fam') === k ? 'true' : 'false'); }); place();
      if (!quiet) QC.sfx('tap');
      if (QC.reduced || QC.still) { draw(k); light(); return; }
      clearTimeout(busy); list.classList.add('bx-swap');
      busy = setTimeout(function () { draw(k); void list.offsetWidth; list.classList.remove('bx-swap'); setTimeout(light, 60); }, 260);
    }
    tabs.forEach(function (t) { t.addEventListener('click', function () { pick(t.getAttribute('data-fam')); }); });
    if (row) row.addEventListener('keydown', function (e) {
      var i = tabs.indexOf(d.activeElement); if (i < 0) return;
      var j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -9; if (j === -9) return;
      j = (j + tabs.length) % tabs.length; tabs[j].focus(); pick(tabs[j].getAttribute('data-fam')); e.preventDefault();
    });
    place(); W.addEventListener('resize', place);
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(place);
    // 1212a: a link elsewhere that names a family (58-devices: "Pick a Senegal pack") lands on the cards of THAT family, not All-in-one
    d.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[data-bd-fam]'); if (!a) return;
      var k = a.getAttribute('data-bd-fam'); if (sec.querySelector('.bx-fam[data-fam="' + k + '"]')) pick(k, true);
    });

    // the lamps switch on the first time the cards are in sight (and at once under reduced motion / #still)
    if (QC.reduced || QC.still) light();
    else QC.inview(list, function (v) { if (v && !seen) { seen = true; if (d.documentElement.classList.contains('df-snake')) W.setTimeout(light, 2600); else light(); } }, '0px 0px -18% 0px');   // 1212g: the snake lights each card as its head passes (22-dotfilm.js); this is the net

    // the site tells you what to do (Afford): the family row shows once that it is a switch
    if (W.Afford && W.Afford.tap && !QC.still) W.Afford.tap(tabs, { id: 'bx-fams', ghost: false, gap: 180, watch: row });

    // the whole list, in the sheet
    var all = d.getElementById('bd-all');
    if (all) {
      var h = '';
      FAMILIES.forEach(function (f) {
        h += '<div class="bx-fam-b"><h4>' + esc(f.name) + '</h4><p class="bx-fk">' + esc(f.kind) + '</p>' +
          '<a class="bx-code" href="' + tel(f.code) + '">' + PHONE.replace('<svg', '<svg width="17" height="17"') + 'Dial ' + esc(f.code) + ' <small>' + esc(f.then) + '</small></a>';
        if (f.head) {
          h += '<table><thead><tr>' + f.head.map(function (x) { return '<th scope="col">' + esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>';
          f.items.forEach(function (it) {
            var c = f.head.length === 5 ? [it.data, it.mins, it.sms, it.valid] : [[it.data, it.mins, it.sms].filter(Boolean).join(' + '), it.valid];
            h += '<tr><td>D' + esc(it.price) + '</td>' + c.map(function (x) { return '<td>' + esc(x) + '</td>'; }).join('') + '</tr>';
          });
          h += '</tbody></table>';
        } else {
          h += '<ul class="bx-grid">' + f.items.map(function (it) { return '<li><span>' + esc(it.data) + '</span><b>D' + esc(it.price) + '</b></li>'; }).join('') + '</ul>';
          h += '<p class="bx-ff">' + esc((f.foot ? f.foot + ' ' : '') + NOVALID) + '</p>';
        }
        h += '</div>';
      });
      all.innerHTML = h;
    }
  });
})(window);
