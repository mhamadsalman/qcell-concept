/* 20-hero.js - 1212a THE ORB ON THE MAST: the hero film scrubbed by the scroll (OCULO's SeqPlayer, copied below from
   .claude\skills\render-to-scroll\scripts\seqplayer.js - one addition: api.lo/hi/t, the frame(s) actually drawn) and the loved 1211b orb
   drawn live on the mast top of every frame (21-orb.js, QOrb.overlay). The copy lives in parts/20-hero.html; the pack path is its ONE
   constant (window.__hpack). The 1211c film hero is retired from the page (its files stay in img/20-hero/v1211c). */
/* ===== SeqPlayer 1.0 (Volte Studio) - a rendered film as a scroll-scrubbed FRAME PACK on one canvas =====
   PACK   pack/<kind>.bin (WebP frames back to back) + <kind>.json {w,h,count,type,frames:[[offset,length],...]},
          meta.json {bg,...}, poster-<kind>.jpg (frame 0, the stage's CSS background = the first paint).
   LOAD   byte ranges when the host has them: frame 0, then every 6th frame (the whole film scrubs coarse at once), then
          the gaps nearest the playhead, 6 requests at a time. A host without ranges = one streamed GET, every frame cut
          out the moment its bytes land. Compressed Blobs are kept; onProgress(0-1) feeds the load line.
   DECODE a window around the playhead (travel side first) decoded on demand - in a Worker (createImageBitmap), else on
          the main thread, else <img>.decode() - into an LRU of bitmaps (cap 16 desktop / 10 phone), closed on eviction.
   DRAW   cover-fit crop on a DPR-aware canvas (cap 2, never more pixels than the frame holds); while moving the two
          neighbours are blended, at rest it settles on one whole frame; a frame not ready = the nearest decoded ones.
          Never blocks, never blank. overlay(ctx, api) draws on top in the same pass (api.map: frame 0-1 -> canvas px). */
var SeqPlayer = (function () {
  'use strict';
  var WSRC = 'onmessage=function(e){var d=e.data;try{createImageBitmap(d.b).then(function(m){postMessage({i:d.i,g:d.g,m:m},[m])},function(x){postMessage({i:d.i,g:d.g,x:String(x)})})}catch(x){postMessage({i:d.i,g:d.g,x:String(x)})}}';
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function create(o) {
    var canvas = o.canvas, ctx = canvas.getContext('2d');
    var base = o.base || 'pack/', KEY = o.keyEvery || 6, LIM = o.parallel || 6;
    var api = { head: 0, dir: 1, px: 1, lo: -1, hi: -1, t: 0 };   /* lo/hi/t: the frame(s) on screen after the last draw (QCell 1212a: the orb rides them) */
    var CAP = 16, AHEAD = 10, BACK = 3, MAXP = 3;
    var kind = '', gen = 0, ctl = null, N = 0, FR = [], TYPE = 'image/webp', FW = 16, FH = 9;
    var blobs = [], bad = [], got = 0, total = 1, complete = false, only = null;
    var bm = new Map(), pend = new Map(), seen = new Map(), clock = 0;
    var worker = null, wState = 0;
    var lastSig = '', ovWas = false, first = false, drawLo = -1, drawHi = -1, winA = 0, winB = 0;
    var cssW = 0, cssH = 0, dpr = 1, over = o.overscan || 1, panX = 0, panY = 0, sx = 0, sy = 0, sw = 1, sh = 1;
    function emit(n, v) { var f = o['on' + n]; if (f) { try { f(v, api); } catch (e) { console.error(e); } } }
    function aborted(e) { return e && e.name === 'AbortError'; }

    /* ---------- load ---------- */
    function json(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }); }
    function rangeGet(url, a, b, sig) { return fetch(url, { headers: { Range: 'bytes=' + a + '-' + b }, signal: sig }); }
    function retry(url, a, b, sig, n) {
      return rangeGet(url, a, b, sig).catch(function (e) {
        if (n <= 0 || aborted(e)) throw e;
        return new Promise(function (ok) { setTimeout(ok, 900); }).then(function () { return retry(url, a, b, sig, n - 1); });
      });
    }
    function cancel(r) { try { if (r && r.body && r.body.cancel) r.body.cancel(); } catch (e) {} }
    api.setKind = function (kd, tune, probe) {
      if (kd === kind) return;
      kind = kd; var g = ++gen;
      if (ctl) { try { ctl.abort(); } catch (e) {} }
      ctl = window.AbortController ? new AbortController() : null;
      bm.forEach(function (m) { if (m.close) m.close(); });
      bm = new Map(); pend = new Map(); seen = new Map(); api.lo = api.hi = -1; api.t = 0;
      blobs = []; bad = []; got = 0; total = 1; complete = false; N = 0; FR = []; lastSig = ''; drawLo = drawHi = -1;
      if (tune) { CAP = tune.cap || CAP; AHEAD = tune.ahead || AHEAD; BACK = tune.back || BACK; MAXP = tune.pending || MAXP; }
      only = o.only || null;
      var ip = (o.index && o.index[kd]) || json(base + kd + '.json');
      ip.then(function (j) { if (g === gen) start(j, g, probe); }, function (e) { if (g === gen) emit('Error', e); });
    };
    function start(j, g, probe) {
      N = j.count || j.frames.length; FR = j.frames; TYPE = j.type || 'image/webp'; FW = j.w; FH = j.h;
      blobs = new Array(N); bad = new Array(N); for (var i = 0; i < N; i++) { blobs[i] = null; bad[i] = 0; }
      total = 0; FR.forEach(function (f) { total += f[1]; });
      if (only === 'last') only = N - 1;
      layout(); emit('Index', j);
      var url = new URL(base + kind + '.bin', location.href).href, sig = ctl ? ctl.signal : undefined;
      var fi = only != null ? only : 0, f0 = FR[fi];
      (probe || rangeGet(url, f0[0], f0[0] + f0[1] - 1, sig)).then(function (r) {
        if (g !== gen) { cancel(r); return; }
        if (r.status === 206) return r.arrayBuffer().then(function (b) {
          if (g !== gen) return;
          if (b.byteLength !== f0[1]) throw new Error('range length');
          put(fi, new Uint8Array(b), 0);
          if (only != null) return done(g);
          ranges(url, sig, g);
        });
        if (r.status === 404 || r.status === 403) { cancel(r); return files(g); }   /* a host that cannot serve .bin: the frames as files */
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return stream(r, g);
      }).catch(function (e) { if (g === gen && !aborted(e)) { emit('Error', e); full(url, sig, g, 2); } });
    }
    function full(url, sig, g, n) {
      fetch(url, { signal: sig }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return stream(r, g); })
        .catch(function (e) { if (g === gen && n > 0 && !aborted(e)) setTimeout(function () { full(url, sig, g, n - 1); }, 1500); });
    }
    function put(i, u8, off, len) {
      if (blobs[i]) return;
      blobs[i] = new Blob([u8.subarray(off, off + (len || FR[i][1]))], { type: TYPE });
      got += FR[i][1]; emit('Progress', Math.min(1, got / total)); emit('Wake');
    }
    /* the same pack as one file per frame: pack/<kind>/000.webp ... (hosts that serve no .bin) - same order: every 6th, then nearest gaps */
    function files(g) {
      var keys = [], rest = [], active = 0, i;
      for (i = 0; i < N; i++) { if (blobs[i]) continue; if (i % KEY === 0 || i === N - 1) keys.push(i); else rest.push(i); }
      if (only != null) { keys = blobs[only] ? [] : [only]; rest = []; }
      function pick() {
        var b = 0, bd = 1e9;
        for (var q = 0; q < rest.length; q++) { var dd = Math.abs(rest[q] - api.head) + ((rest[q] - api.head) * api.dir < 0 ? KEY : 0); if (dd < bd) { bd = dd; b = q; } }
        return rest.splice(b, 1)[0];
      }
      function pump() {
        while (g === gen && active < LIM && (keys.length || rest.length)) (function (k) {
          active++;
          var u = base + kind + '/' + ('00' + k).slice(-3) + '.' + (TYPE.split('/')[1] || 'webp'), n = 2;
          (function go() {
            return fetch(u, { signal: ctl ? ctl.signal : undefined }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
              .catch(function (e) { if (n-- > 0 && !aborted(e)) return new Promise(function (ok) { setTimeout(ok, 900); }).then(go); throw e; });
          })().then(function (b) { if (g === gen) { var a8 = new Uint8Array(b); put(k, a8, 0, a8.length); } }, function () {})
            .then(function () { active--; if (g !== gen) return; if (keys.length || rest.length) pump(); else if (!active) done(g); });
        })(keys.length ? keys.shift() : pick());
      }
      pump();
    }
    function done(g) {
      if (g !== gen) return;
      complete = true; emit('Progress', 1); emit('Loaded');
    }
    function ranges(url, sig, g) {
      var keys = [], runs = [], i, a = -1, active = 0, failed = 0;
      for (i = KEY; i < N; i += KEY) keys.push([i, i]);
      if ((N - 1) % KEY) keys.push([N - 1, N - 1]);
      function isKey(k) { return k % KEY === 0 || k === N - 1; }
      for (i = 0; i < N; i++) {
        var gap = !isKey(i) && !blobs[i];
        var contig = a >= 0 && FR[i][0] === FR[i - 1][0] + FR[i - 1][1] && i - a < 12;
        if (gap && (a < 0 || !contig)) { if (a >= 0) runs.push([a, i - 1]); a = i; }
        else if (!gap && a >= 0) { runs.push([a, i - 1]); a = -1; }
      }
      if (a >= 0) runs.push([a, N - 1]);
      function pickRun() {           /* the gap nearest the playhead, the travel side first */
        var b = 0, bd = 1e9;
        for (var q = 0; q < runs.length; q++) {
          var m = (runs[q][0] + runs[q][1]) / 2, dd = Math.abs(m - api.head) + ((m - api.head) * api.dir < 0 ? KEY : 0);
          if (dd < bd) { bd = dd; b = q; }
        }
        return runs.splice(b, 1)[0];
      }
      function pump() {
        while (g === gen && active < LIM && (keys.length || runs.length)) (function (job) {
          active++;
          var s = FR[job[0]][0], e = FR[job[1]][0] + FR[job[1]][1] - 1;
          retry(url, s, e, sig, 2).then(function (r) {
            if (r.status !== 206) { cancel(r); throw new Error('no range'); }
            return r.arrayBuffer();
          }).then(function (b) {
            if (g !== gen) return;
            var u = new Uint8Array(b);
            if (u.length < e - s + 1) throw new Error('short range');
            for (var k = job[0]; k <= job[1]; k++) put(k, u, FR[k][0] - s);
          }).catch(function (err) { if (!aborted(err)) failed++; }).then(function () {
            active--;
            if (g !== gen) return;
            if (keys.length || runs.length) pump();
            else if (!active) { if (failed || blobs.some(function (x) { return !x; })) full(url, sig, g, 2); else done(g); }
          });
        })(keys.length ? keys.shift() : pickRun());
      }
      pump();
    }
    function stream(r, g) {
      var order = FR.map(function (f, i) { return i; }).sort(function (x, y) { return FR[x][0] - FR[y][0]; });
      var end = 0; FR.forEach(function (f) { end = Math.max(end, f[0] + f[1]); });
      if (!r.body || !r.body.getReader) return r.arrayBuffer().then(function (b) {
        if (g !== gen) return;
        var u = new Uint8Array(b);
        order.forEach(function (i) { if (FR[i][0] + FR[i][1] <= u.length) put(i, u, FR[i][0]); });
        done(g);
      });
      var rd = r.body.getReader(), buf = new Uint8Array(end), pos = 0, q = 0;
      function pump() {
        return rd.read().then(function (res) {
          if (g !== gen) { try { rd.cancel(); } catch (e) {} return; }
          if (res.value) {
            var v = res.value, n = Math.min(v.length, end - pos);
            if (n > 0) buf.set(n < v.length ? v.subarray(0, n) : v, pos);
            pos += v.length;
            while (q < order.length && FR[order[q]][0] + FR[order[q]][1] <= pos) { var i = order[q++]; if (!blobs[i]) put(i, buf, FR[i][0]); }
            emit('Progress', Math.min(1, Math.max(got, pos) / total));
          }
          if (res.done) { buf = null; done(g); return; }
          return pump();
        });
      }
      return pump();
    }

    /* ---------- decode ---------- */
    function mkWorker() {
      if (worker || wState < 0) return;
      if (o.worker === false || !window.Worker || !window.createImageBitmap || !window.URL || !URL.createObjectURL) { wState = -1; return; }
      try {
        worker = new Worker(URL.createObjectURL(new Blob([WSRC], { type: 'text/javascript' })));
        worker.onmessage = function (e) {
          var d = e.data;
          if (d.m) { wState = 1; landed(d.i, d.g, d.m); }
          else if (wState < 1) killWorker();
          else if (d.g === gen) { pend.delete(d.i); viaMain(d.i, d.g); }
        };
        worker.onerror = function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); killWorker(); };
      } catch (e) { wState = -1; worker = null; }
    }
    function killWorker() {
      wState = -1;
      if (worker) { try { worker.terminate(); } catch (e) {} }
      worker = null;
      var redo = [];
      pend.forEach(function (how, i) { if (how === 'w') redo.push(i); });
      redo.forEach(function (i) { pend.delete(i); decode(i); });
    }
    function decode(i) {
      if (i < 0 || i >= N || bm.has(i) || pend.has(i) || !blobs[i] || bad[i] > 1) return;
      mkWorker();
      if (worker && wState >= 0) { pend.set(i, 'w'); worker.postMessage({ i: i, g: gen, b: blobs[i] }); }
      else viaMain(i, gen);
    }
    function viaMain(i, g) {
      var b = blobs[i];
      if (!b) return;
      pend.set(i, 'm');
      function img() {
        var im = new Image(), u = URL.createObjectURL(b);
        im.src = u;
        (im.decode ? im.decode() : new Promise(function (ok, no) { im.onload = ok; im.onerror = no; })).then(
          function () { URL.revokeObjectURL(u); landed(i, g, im); },
          function () { URL.revokeObjectURL(u); landed(i, g, null); });
      }
      if (window.createImageBitmap) createImageBitmap(b).then(function (m) { landed(i, g, m); }, img); else img();
    }
    function landed(i, g, m) {
      if (g !== gen) { if (m && m.close) m.close(); return; }
      pend.delete(i);
      if (!m) { bad[i]++; return; }
      if (bm.has(i)) { if (m.close) m.close(); return; }
      var mw = m.width || m.naturalWidth, mh = m.height || m.naturalHeight;
      if (mw && mh && (mw !== FW || mh !== FH)) { FW = mw; FH = mh; layout(); }
      bm.set(i, m); seen.set(i, ++clock); evict();
      if (o.onDecoded) { try { o.onDecoded(i, m, api); } catch (e) { console.error(e); } }
      emit('Wake');
    }
    function evict() {
      while (bm.size > CAP) {
        var w = -1, wt = Infinity;
        bm.forEach(function (m, i) {
          if (i === drawLo || i === drawHi) return;
          var t = (seen.get(i) || 0) + (i >= winA && i <= winB ? 1e12 : 0);
          if (t < wt) { wt = t; w = i; }
        });
        if (w < 0) return;
        var m = bm.get(w); bm.delete(w); seen.delete(w); if (m.close) m.close();
      }
    }
    function want(i) { if (pend.size < MAXP) decode(i); }
    function nearAvail(i, s) {
      for (var a = i; a >= 0 && a < N; a += s) if (blobs[a]) return a;
      for (a = i - s; a >= 0 && a < N; a -= s) if (blobs[a]) return a;
      return -1;
    }
    /* call every frame with the playhead (float frame) and the travel direction */
    api.tick = function (f, dir) {
      if (!N) return;
      api.head = f; api.dir = dir >= 0 ? 1 : -1;
      var i0 = clamp(Math.floor(f), 0, N - 1), i1 = Math.min(N - 1, i0 + 1);
      winA = Math.max(0, dir >= 0 ? i0 - BACK : i0 - AHEAD); winB = Math.min(N - 1, dir >= 0 ? i1 + AHEAD : i1 + BACK);
      if (pend.size >= MAXP) return;
      want(i0); want(i1);
      if (!blobs[i0]) want(nearAvail(i0, -1));
      if (!blobs[i1]) want(nearAvail(i1, 1));
      for (var d = 1; d <= AHEAD && pend.size < MAXP; d++) {
        want(dir >= 0 ? i1 + d : i0 - d);
        if (d <= BACK) want(dir >= 0 ? i0 - d : i1 + d);
      }
    };
    api.prefetch = function (i) { if (pend.size < MAXP + 1) decode(i); };

    /* ---------- draw ---------- */
    api.draw = function (f, blend, overlay) {
      if (!N || !bm.size) return false;
      f = clamp(f, 0, N - 1);
      var i = Math.floor(f), lo = -1, hi = -1, a, t = 0;
      for (a = i; a >= 0; a--) if (bm.has(a)) { lo = a; break; }
      for (a = i + 1; a < N; a++) if (bm.has(a)) { hi = a; break; }
      if (lo < 0) { lo = hi; hi = -1; }
      else if (hi >= 0) {
        t = (f - lo) / (hi - lo);
        var r = t < 0.5 ? 0 : 1; t = r + (t - r) * clamp(blend, 0, 1);
        if (t < 0.003) hi = -1; else if (t > 0.997) { lo = hi; hi = -1; t = 0; }
      }
      drawLo = lo; drawHi = hi; seen.set(lo, ++clock); if (hi >= 0) seen.set(hi, ++clock);
      api.lo = lo; api.hi = hi; api.t = hi >= 0 ? t : 0;
      var sig = lo + ',' + hi + ',' + Math.round(t * 400) + ',' + sx.toFixed(1) + ',' + sy.toFixed(1) + ',' + canvas.width + 'x' + canvas.height;
      if (sig === lastSig && !overlay && !ovWas) return false;
      lastSig = sig; ovWas = !!overlay;
      var W = canvas.width, H = canvas.height;
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      ctx.drawImage(bm.get(lo), sx, sy, sw, sh, 0, 0, W, H);
      if (hi >= 0) { ctx.globalAlpha = t; ctx.drawImage(bm.get(hi), sx, sy, sw, sh, 0, 0, W, H); ctx.globalAlpha = 1; }
      if (overlay) overlay(ctx, api);
      if (!first) { first = true; emit('First'); }
      return true;
    };
    api.resize = function (w, h, maxDpr) { cssW = w; cssH = h; dpr = Math.min(window.devicePixelRatio || 1, maxDpr || 2); layout(); };
    function layout() {
      if (!cssW || !cssH || !FW || !FH) return;
      var dw = cssW * dpr, dh = cssH * dpr, s = Math.max(dw / FW, dh / FH) * over, k = s > 1 ? 1 / s : 1;
      var bw = Math.max(1, Math.round(dw * k)), bh = Math.max(1, Math.round(dh * k));
      if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; lastSig = ''; }
      sw = dw / s; sh = dh / s; crop();
      api.px = bw / cssW;
    }
    function crop() { sx = (FW - sw) * (0.5 + 0.5 * panX); sy = (FH - sh) * (0.5 + 0.5 * panY); }
    api.pan = function (x, y) { panX = clamp(x, -1, 1); panY = clamp(y, -1, 1); crop(); };
    api.map = function (nx, ny) { return [(nx * FW - sx) * canvas.width / sw, (ny * FH - sy) * canvas.height / sh]; };
    api.count = function () { return N; };
    api.has = function (i) { return !!blobs[i]; };
    api.decoded = function (i) { return bm.has(i); };
    api.busy = function () { return pend.size; };
    api.analyze = function (i, mode) {       /* where the gold is in frame i: {x,y,rx,ry} in frame units (0-1) */
      var m = bm.get(i); if (!m) return null;
      var w = 120, h = Math.max(1, Math.round(w * FH / FW)), c = document.createElement('canvas'); c.width = w; c.height = h;
      var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(m, 0, 0, w, h);
      var d = x.getImageData(0, 0, w, h).data, s0 = 0, s1 = 0, s2 = 0, s3 = 0, s4 = 0;
      for (var yy = 0; yy < h; yy++) for (var xx = 0; xx < w; xx++) {
        var p = (yy * w + xx) * 4, R = d[p] / 255, G = d[p + 1] / 255, B = d[p + 2] / 255, L = 0.299 * R + 0.587 * G + 0.114 * B, sat = R - B;
        var wt = mode === 'glow' ? Math.max(0, sat - 0.25) * Math.max(0, L - 0.5) : Math.max(0, sat - 0.12);
        if (wt <= 0) continue;
        var nx = (xx + 0.5) / w, ny = (yy + 0.5) / h;
        s0 += wt; s1 += wt * nx; s2 += wt * ny; s3 += wt * nx * nx; s4 += wt * ny * ny;
      }
      if (s0 < 1e-3) return null;
      var cx = s1 / s0, cy = s2 / s0;
      return { x: cx, y: cy, rx: Math.sqrt(Math.max(1e-6, s3 / s0 - cx * cx)), ry: Math.sqrt(Math.max(1e-6, s4 / s0 - cy * cy)), n: s0 };
    };
    api.stats = function () {
      var n = 0; blobs.forEach(function (b) { if (b) n++; });
      return { kind: kind, frames: N, have: n, decoded: bm.size, pending: pend.size, worker: wState, loaded: complete, bytes: got, w: FW, h: FH, canvas: canvas.width + 'x' + canvas.height };
    };
    return api;
  }
  return { create: create, version: '1.0' };
})();

/* ================= THE HERO (1212a): the orb on the mast, a Cycles film scrubbed by the scroll + the 1211b orb drawn live on it =================
   The stage sticks for the section (phone ~2.5 screens, a short pinned hold at the end) and the page scrolls natively under the finger:
   ONE smoothed value p (OCULO's lerp .08 at 60 fps) drives the film frame, the orb, the words and the hand-off. Every tick:
   1. the plate canvas draws the film frame(s) for p (SeqPlayer: two neighbours blended while moving, one whole frame at rest);
   2. the orb canvas (21-orb.js: lamps cover, glow adds) draws the orb at THAT frame's orbtrack.json entry, interpolated by the same blend
      factor and mapped through the same cover-fit - so the orb sits on the mast top of the frame actually on screen, never sliding;
   3. the words: the 1211b first screen, leaving softly once the pull-back starts; at the end the stage melts into #bundles' night.
   The pack path is ONE constant in parts/20-hero.html (window.__hpack, read here). Reduced motion / save-data / 2g: the poster (frame 0)
   + the still orb, the pack is never fetched. ?heroP=0.5 (or window.__heroP) holds p for screenshots. */
(function (W) {
  'use strict';
  var d = document, M = Math, QC = W.QC;
  if (!QC) return;
  var clamp = QC.clamp;
  function sm(x) { return x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x); }
  function ss(a, b, x) { return sm((x - a) / (b - a)); }

  /* ---- sound: three small warm moments (1211b; the shared engine plays them by name) ---- */
  if (W.QSound && W.QSound.define) {
    W.QSound.define('hero-dive', function (k, t) {
      k.noise(t, 1.5, 'bandpass', 240, 1900, 0.9, 0.15, 0.95, 0);
      k.osc(t, 'sine', 98, 196, 1.3, 0.6, 0.09, 0.8);
    });
    W.QSound.define('hero-bloom', function (k, t) {
      k.osc(t, 'sine', 73.4, 110, 0.9, 0.25, 0.26, 1.7);
      k.osc(t, 'sine', 146.8, 220, 0.9, 0.3, 0.1, 1.4);
      k.noise(t, 1.1, 'lowpass', 480, 1400, 0.7, 0.09, 0.5, 0);
      k.bell(t + 0.32, 880, 0.2, 2.2, -0.1); k.bell(t + 0.5, 1318.5, 0.11, 2.4, 0.14);
    });
    W.QSound.define('hero-land', function (k, t) {
      k.bell(t, 1174.7, 0.16, 1.6, -0.12); k.bell(t + 0.11, 1760, 0.12, 2.0, 0.12);
    });
  }

  var P_END = 1;                                                 // 1212a glide: the film ends ON its end rest (the glide's ease-out lands on the last frame)
  var TUNE = { desk: { cap: 16, ahead: 10, back: 3, pending: 3 }, phone: { cap: 10, ahead: 6, back: 2, pending: 2 } };   // OCULO's learned values

  function hero() {
    var sec = d.getElementById('top');
    if (!sec || !sec.classList.contains('hero-seq')) return;
    var H = W.__hpack || {};
    var stage = sec.querySelector('.hero-stage'), safe = sec.querySelector('.pin-safe'), plate = sec.querySelector('.hero-plate');
    var ocv = sec.querySelector('.hero-cv'), fb = sec.querySelector('.hero-fb'), poster = sec.querySelector('.hero-poster');
    var g1 = sec.querySelector('.hero-g1'), g2 = sec.querySelector('.hero-g2'), scrim = sec.querySelector('.hero-scrim'), fade = sec.querySelector('.hero-fade');
    if (!stage || !plate || !ocv) return;
    var mm = function (q) { return !!(W.matchMedia && W.matchMedia(q).matches); };
    var RM = QC.reduced, STILL = QC.still, LITE = !!H.lite || RM;
    var FINE = mm('(hover: hover) and (pointer: fine)');
    var MQ = W.matchMedia ? W.matchMedia('(min-width:700px) and (min-aspect-ratio:1/1)') : { matches: false };
    var kind = H.kind || (MQ.matches ? 'desk' : 'phone'), PACK = H.pack || 'img/20-hero/pack/';
    var AF = W.AfScroll, touch = QC.touch;
    var qp = /[?&]heroP=([\d.]+)/.exec(location.search); if (qp) W.__heroP = clamp(+qp[1], 0, 1);
    function json(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }); }

    /* ---- the track: [cx, cy, r, yaw, pitch] per frame, in frame px ---- */
    var TR = null, trackP = H.track || json(PACK + kind + '/orbtrack.json');
    function useTrack(p) { p.then(function (t) { if (t && t.frames && t.frames.length) { TR = t; layout(); wake(); } }, function () { /* the orb keeps the poster's place */ }); }

    /* ---- the plate: OCULO's SeqPlayer on the pack (no pack at all when LITE) ---- */
    var OVER = FINE && !LITE ? 1.012 : 1, player = null;
    var popt = {
      canvas: plate, base: PACK, index: {}, overscan: OVER,
      onFirst: function () { plate.classList.add('on'); setTimeout(function () { sec.classList.add('hero-plated'); }, 600); },   // the poster lets go under the canvas
      onWake: function () { wake(); },
      onError: function (e) { if (W.console) console.warn('hero pack:', e); }
    };
    if (!LITE && W.SeqPlayer) {
      popt.index[kind + '/pack'] = H.index || json(PACK + kind + '/meta.json');
      player = W.SeqPlayer.create(popt);
      player.setKind(kind + '/pack', TUNE[kind], H.probe);
    }
    useTrack(trackP);
    function onKind() {                                            // a rotation / a resize across the layout line: the other pack
      var k2 = MQ.matches ? 'desk' : 'phone';
      if (k2 === kind) return;
      kind = k2; TR = null;
      if (poster) poster.src = PACK + kind + '/poster.webp';
      sec.classList.remove('hero-plated'); plate.classList.remove('on');
      useTrack(json(PACK + kind + '/orbtrack.json'));
      if (player) { popt.index[kind + '/pack'] = json(PACK + kind + '/meta.json'); player.setKind(kind + '/pack', TUNE[kind]); }
      measure();
    }
    if (MQ.addEventListener) MQ.addEventListener('change', onKind); else if (MQ.addListener) MQ.addListener(onKind);

    /* ---- the orb (21-orb.js) ---- */
    var orb = null;
    function withOrb() {
      if (orb || !W.QOrb || !W.QOrb.overlay) return;
      orb = W.QOrb.overlay(ocv, { calm: LITE || STILL ? true : undefined, host: sec, onLive: function () { sec.classList.add('hero-on'); } });
      if (!orb) { sec.classList.add('hero-nogl'); return; }
      ocv.addEventListener('webglcontextrestored', wake, false);
      wake();
    }
    if (W.QOrb) withOrb(); else (W.__qorbQ = W.__qorbQ || []).push(withOrb);

    /* ---- geometry: the cover-fit the plate is drawn with, the same for the orb ---- */
    var heroTop = 0, range = 1, stageW = 1, stageH = 1, safeH = 1;
    function fit(fx, fy, out) {                                    // frame px -> stage CSS px (the player's own crop when it has one)
      var w = TR ? TR.w : 1080, h = TR ? TR.h : 2340;
      if (player && player.count()) { var a = player.map(fx / w, fy / h), k = player.px || 1; out[0] = a[0] / k; out[1] = a[1] / k; out[2] = M.max(stageW / w, stageH / h) * OVER; return out; }
      var s = M.max(stageW / w, stageH / h) * OVER;
      out[0] = (stageW - w * s) / 2 + fx * s; out[1] = (stageH - h * s) / 2 + fy * s; out[2] = s; return out;
    }
    var geo = [0, 0, 1], cur = [0, 0, 0, 0, 0];
    function trackAt(lo, hi, t) {                                  // the shown frame's orb, interpolated by the shown blend
      var F = TR.frames, n = F.length, a = F[clamp(lo, 0, n - 1)], b = hi >= 0 ? F[clamp(hi, 0, n - 1)] : a;
      for (var i = 0; i < 5; i++) cur[i] = a[i] + ((b[i] || 0) - (a[i] || 0)) * (hi >= 0 ? t : 0);
      /* THE LOVED VIEW (1212a ship): his orb at second 0 is the 1211b view (pitch 0), but a film camera may look up or down at it
         on frame 0 (r8: -22 deg) - that turned the lattice and the loved check fell to 0.42 / 0.35. The pitch now starts at 0 on
         frame 0 and joins the camera's true pitch once the camera has moved `span` degrees (r8: from +10 deg, ~frame 100),
         monotonic all the way (no nod). A track that starts at pitch 0 is untouched. */
      var p0 = +F[0][4] || 0;
      if (p0) { var span = M.max(32, M.abs(p0) * 1.5); cur[4] -= p0 * M.max(0, 1 - M.abs(cur[4] - p0) / span); }
      return cur;
    }
    function placePoster() {                                       // the lit still orb (second 0, and the no-WebGL orb) where the live one lands
      if (!fb || !TR) return;
      var c = TR.frames[0]; fit(c[0], c[1], geo);
      var R = c[2] * geo[2], s = R * 3;
      fb.style.width = fb.style.height = s.toFixed(1) + 'px'; fb.style.left = (geo[0] - s / 2).toFixed(1) + 'px'; fb.style.top = (geo[1] - s / 2).toFixed(1) + 'px';
    }
    function layout() {
      stageW = stage.clientWidth || W.innerWidth; stageH = stage.clientHeight || W.innerHeight; safeH = safe ? safe.clientHeight : stageH;
      heroTop = sec.getBoundingClientRect().top + (W.pageYOffset || 0);
      range = M.max(1, sec.offsetHeight - stageH);
      if (player) player.resize(stageW, stageH, 2);              // canvas DPR <= 2
      if (orb) orb.resize();
      placePoster();
    }
    function measure() { layout(); wake(); }
    W.addEventListener('resize', function () { if (W.innerWidth !== lastW) { lastW = W.innerWidth; measure(); } });   // the iOS toolbar (height only) never re-measures
    var lastW = W.innerWidth;
    W.addEventListener('load', measure);
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(measure);
    var mx = 0, my = 0, cmx = 0, cmy = 0;
    if (FINE && !LITE) W.addEventListener('pointermove', function (e) { mx = e.clientX / (W.innerWidth || 1) - 0.5; my = e.clientY / (W.innerHeight || 1) - 0.5; wake(); }, { passive: true });

    /* ---- the words: the 1211b first screen, leaving softly with the pull-back; the hand-off into #bundles' night ---- */
    var uG1 = '', uG2 = '', uF = '', moved = false;
    function ui(p, tr) {
      var o1 = 1, o2 = 1, up = 0;
      if (!LITE) { o2 = 1 - ss(0.004, 0.05, p); o1 = 1 - ss(0.02, 0.095, p); up = ss(0, 0.11, p) * 0.07 * stageH; }
      var k1 = o1.toFixed(3) + up.toFixed(1), k2 = o2.toFixed(3) + up.toFixed(1);
      if (k1 !== uG1 && g1) { uG1 = k1; g1.style.opacity = o1.toFixed(3); g1.style.transform = up ? 'translate3d(0,' + (-up).toFixed(1) + 'px,0)' : ''; g1.style.visibility = o1 < 0.01 ? 'hidden' : ''; }
      if (k2 !== uG2 && g2) { uG2 = k2; g2.style.opacity = o2.toFixed(3); g2.style.transform = up ? 'translate3d(0,' + (-up * 1.4).toFixed(1) + 'px,0)' : ''; g2.style.visibility = o2 < 0.01 ? 'hidden' : ''; if (scrim) scrim.style.opacity = M.max(o1, o2).toFixed(3); }
      var fk = LITE ? 1 : ss(0.86, 1, tr);                       // the stage's foot melts into #bundles' night before the stage leaves: no line, no seam
      var kf = fk.toFixed(3);
      if (kf !== uF && fade) { uF = kf; fade.style.opacity = kf; }
      var mv = (W.pageYOffset || 0) > 24;
      if (mv !== moved) { moved = mv; sec.classList.toggle('hero-moved', mv); }
    }

    /* ---- one smoothed value drives everything ---- */
    var pT = 0, pS = 0, inited = false, lastP = 0, dirP = 1, blend = 0, raf = 0, last = 0, rlt = 0, inView = true, hotT = 0;
    W.__heroGeo = null;
    function tick(now) {
      raf = 0;
      if (!inView || d.hidden) { last = rlt = 0; return; }
      var gap = rlt ? now - rlt : 1e9;
      var idle = now > hotT && !(orb && orb.busy());
      if (gap < (idle ? 30 : 12)) { raf = W.requestAnimationFrame(tick); return; }   // 60 fps while anything moves, 30 fps at rest (1211b)
      rlt = now;
      var dt = last ? M.min(0.05, M.max(0.001, (now - last) / 1000)) : 1 / 60; last = now;
      var y = touch && AF && !(R && R.driving()) ? AF.get(now) : (W.pageYOffset || 0);   // the page moved by our own hand: its exact place
      var tr = clamp((y - heroTop) / range, 0, 1);
      pT = W.__heroP != null ? clamp(+W.__heroP, 0, 1) : tr;
      if (!inited || LITE) { pS = pT; inited = true; }
      else { pS += (pT - pS) * (1 - M.exp(-dt * 5)); if (M.abs(pT - pS) < 2e-5) pS = pT; }
      var dp = pS - lastP; lastP = pS; if (dp > 1e-7) dirP = 1; else if (dp < -1e-7) dirP = -1;
      if (M.abs(pT - pS) > 2e-5 || M.abs(dp) > 1e-7) hotT = now + 400;
      var N = player ? player.count() : 0, fps = N ? M.abs(dp) * (N - 1) / dt / clamp(P_END, 0.1, 1) : 0;
      blend += ((fps > 3 ? 1 : 0) - blend) * (1 - M.exp(-dt * (fps > 3 ? 16 : 5)));
      var f = clamp(pS / P_END, 0, 1) * M.max(0, N - 1);
      cmx += (mx - cmx) * (1 - M.exp(-dt * 3)); cmy += (my - cmy) * (1 - M.exp(-dt * 3));
      if (N) {
        if (OVER > 1) player.pan(-cmx * 1.4, -cmy * 1.4);
        player.tick(f, dirP);
        player.draw(f, blend, null);
      }
      if (orb && TR) {                                             // the orb rides the frame that is ON SCREEN (the player's lo/hi/t of this very tick)
        var lo = 0, hi = -1, t = 0;
        if (N && player.lo >= 0) { lo = player.lo; hi = player.hi; t = player.t; }
        else if (!N && !LITE && TR.frames.length > 1) { lo = 0; }
        var c = trackAt(lo, hi, t);
        fit(c[0], c[1], geo);
        var R = c[2] * geo[2];
        orb.set(geo[0], geo[1], R, c[3], c[4], 1 - ss(0, 0.06, pS));   // THE FLOAT (1211b): free on the first screen, locked to the mast once the film moves
        orb.rings(1 - ss(0, 0.22, pS) + 0.7 * ss(0.88, 1, pS));  // the signal rings: the first screen (1211b), and again at the rest on the mast
        orb.draw(now);
        W.__heroGeo = { cx: geo[0], cy: geo[1], R: R, frame: lo, p: pS };
      }
      ui(pS, W.__heroP != null ? pT : tr);
      if (LITE && orb && !(orb.busy && orb.busy())) { return; }    // the still orb: drawn, then nothing runs
      raf = W.requestAnimationFrame(tick);
    }
    function wake() { if (!raf && inView && !d.hidden) { last = rlt = 0; raf = W.requestAnimationFrame(tick); } }
    if ('IntersectionObserver' in W) new IntersectionObserver(function (es) { inView = es[es.length - 1].isIntersecting; if (inView) wake(); }, { rootMargin: '120px 0px' }).observe(sec);
    d.addEventListener('visibilitychange', function () { if (!d.hidden) wake(); });
    W.addEventListener('scroll', function () { hotT = performance.now() + 400; wake(); }, { passive: true });
    if (W.ResizeObserver) { try { new ResizeObserver(function () { var w = stage.clientWidth; if (w !== stageW) measure(); }).observe(stage); } catch (e) { /* */ } }
    /* ---- THE REST (1212a glide - law 22: a set-piece plays through to a designed rest, no half state stays on screen) ----
       Two rests: the START (the first screen) and the END (the film's end frame with the stage just let go - W.__heroRest, the
       part's own script - so the next swipe is the browser's own). The first swipe plays the whole film to the end rest: 2.8-3.5 s,
       ease in-out (first-swipe-unlock.js hands its lift over through W.__fsGlide; a hard swipe never skips the film). After that a
       finger inside the pin is the page's, as the first swipe's is: the film follows it 1:1 and its lift glides on to the rest in
       the direction it last moved (0.6-1.2 s by the distance left, starting from the finger's own speed). A wheel, a key, the
       scrollbar or a native glide that stops inside the pin (180 ms quiet) settles the same way. A touch, wheel, key or click
       during a glide hands the page back at once; a scroll that is not ours (a link, a tool) ends it too. Lite / #still / a tool's
       clock (window.__vt) / ?heroP: off, the page is plain. */
    var R = (function () {
      var root = d.documentElement, NP = { capture: true, passive: false }, PS = { capture: true, passive: true }, TAU = 500;
      var G = null, gid = 0, qid = 0, first = true, hold = false, hid = null, hx = 0, hy = 0, hs = 0, hm = false, hsl = 0, HS = [];
      var hdir = 0, gdir = 0, sdir = 0, touching = false, mouse = false, userT = -1e9, touchT = -1e9, quietT = 0, lastY = W.pageYOffset || 0;
      function off() { return LITE || STILL || !!W.__vt || W.__heroP != null; }
      function now() { return performance.now(); }
      function at() { return W.pageYOffset || 0; }
      function lim() { return M.max(0, root.scrollHeight - W.innerHeight); }
      function go(y) { try { W.scrollTo({ top: y, left: 0, behavior: 'instant' }); } catch (x) { W.scrollTo(0, y); } }
      function T(e) { var n = now(), t = e.timeStamp; return t > 0 && n - t >= 0 && n - t < 400 ? t : n; }
      function find(l, i) { for (var k = 0; k < l.length; k++) if (l[k].identifier === i) return l[k]; return null; }
      function endY() { var r = W.__heroRest ? W.__heroRest() : -1; return r < 0 ? heroTop + range + 6 : r; }
      function inPin(y) { return y > heroTop + 0.5 && y < endY() - 0.5; }
      function zone() {                                            // touch screens: a finger that lands on the film is the page's
        if (hid !== null) return;
        var on = !!touch && !off() && at() < endY() - 0.5;
        if (on === hold) return;
        hold = on; root.classList.toggle('hero-hold', on);
        if (on) d.addEventListener('touchmove', tm, NP); else d.removeEventListener('touchmove', tm, NP);   // non-passive only while on the film
      }
      /* the curve: a cubic from the speed the page already has (m = a share of the average speed) to a stop ON the rest -
         m 0 = ease in-out, m 3 = a flick's ease-out; it never passes the rest */
      function curve(s, m) { return m * s * (1 - s) * (1 - s) + s * s * (3 - 2 * s); }
      function stop() { G = null; if (gid) { W.cancelAnimationFrame(gid); gid = 0; } }
      function glide(to, ms, v, mcap) {
        stop();
        var y0 = at(), D = to - y0;
        if (M.abs(D) < 0.5) { zone(); return; }
        gdir = D > 0 ? 1 : -1;
        G = { to: to, y0: y0, D: D, T: ms, m: v && v * D > 0 ? M.min(mcap, v * ms / D) : 0, t0: now(), last: y0, v: 0 };
        gid = W.requestAnimationFrame(step); wake();
      }
      function coast(v) {                                          // let go below the pin: the phone's own glide (the browser's was held)
        stop(); var y0 = at();
        G = { to: -1, y0: y0, D: 0, T: 0, m: 0, t0: now(), last: y0, v: v };
        gid = W.requestAnimationFrame(step);
      }
      function step(t) {
        gid = 0; if (!G) return;
        if (M.abs(at() - G.last) > 3) { G = null; zone(); return; } // somebody else moved the page (a link, a tool): it is theirs now
        var dt = M.max(0, t - G.t0), ny, done;
        if (G.T) { var s = M.min(1, dt / G.T); done = s >= 1; ny = done ? G.to : G.y0 + G.D * curve(s, G.m); }
        else { var k = M.exp(-dt / TAU); ny = G.y0 + G.v * TAU * (1 - k); done = M.abs(G.v) * k < 0.02; }
        var mx = lim(); if (ny <= 0 || ny >= mx) { ny = ny <= 0 ? 0 : mx; done = true; }
        go(ny); G.last = at();
        if (done) { G = null; zone(); return; }
        gid = W.requestAnimationFrame(step);
      }
      function toRest(dir, v) {
        var y = at(), a = heroTop, b = endY(), span = M.max(1, b - a);
        if (!dir) dir = (y - a) / span >= 0.5 ? 1 : -1;             // no way at all: the nearer rest
        var to = dir > 0 ? b : a, k = M.min(1, M.abs(to - y) / span);
        if (dir > 0 && first) { first = false; glide(to, k >= 0.6 ? 2800 + 700 * k : 5367 * k, v, 1.2); }   // THE FILM: the first time it plays through, 2.8-3.5 s in-out
        else glide(to, 600 + 600 * k, v, 3);                       // THE SETTLE: 0.6-1.2 s by the distance left
      }
      function speed(tE) {                                         // the finger's px/ms over its last 100 ms (+ = page down); a rested finger gives none
        var n = HS.length, l = HS[n - 1], i = n - 1, v = 0;
        if (tE - l[0] < 90) { while (i > 0 && l[0] - HS[i - 1][0] <= 100) i--; if (l[0] - HS[i][0] < 12) i = 0; var dt = l[0] - HS[i][0]; if (dt > 0) v = (HS[i][1] - l[1]) / dt; }
        return M.max(-6, M.min(6, v));
      }
      function ts(e) {
        touching = true; userT = touchT = now(); stop();           // a finger during a glide: the page is the finger's at once
        if (hid !== null || !hold || off() || root.classList.contains('fs-on') || e.touches.length > 1) return;   // the first swipe is first-swipe-unlock.js's
        var tg = e.target; if (tg && tg.closest && tg.closest('[data-fs-skip],.menu,[role="dialog"],input,textarea,select')) return;
        var t = e.changedTouches[0]; hid = t.identifier; hx = t.clientX; hy = t.clientY; hs = at(); hm = false; hsl = 0; HS = [[T(e), hy]];
      }
      function tm(e) {
        if (hid === null) return;
        if (e.touches.length > 1) { hid = null; return; }           // a second finger: the pinch is the browser's
        var t = find(e.touches, hid); if (!t) return;
        var dy = hy - t.clientY;
        if (!hm) { if (M.abs(dy) < 8 && M.abs(hx - t.clientX) < 8) return; hm = true; hsl = M.max(-8, M.min(8, dy)); }   // a tap's wobble cancels nothing
        if (!e.cancelable) { hid = null; return; }                 // the browser already scrolls this finger itself: its stop settles
        e.preventDefault();
        HS.push([T(e), t.clientY]); if (HS.length > 16) HS.shift();
        var y = at(), ny = M.max(0, M.min(lim(), hs + dy - hsl));
        if (ny !== y) { hdir = ny > y ? 1 : -1; go(ny); }
      }
      function te(e) {
        touching = !!(e.touches && e.touches.length); userT = touchT = now();
        if (hid === null || !find(e.changedTouches, hid)) { if (!touching) arm(); return; }
        hid = null;
        var y = at(), b = endY();
        if (!hm) { if (inPin(y)) toRest(gdir || sdir || hdir, 0); zone(); return; }   // a tap that stopped a glide: on to the rest
        var v = e.type === 'touchend' ? speed(T(e)) : 0, dir = M.abs(v) >= 0.1 ? (v > 0 ? 1 : -1) : hdir;
        if (y >= b - 0.5 && y + v * TAU >= b - 0.5) { if (M.abs(v) >= 0.1) coast(v); zone(); return; }   // let go below the pin
        toRest(dir, v);
      }
      function arm() { quietT = now(); if (!qid) qid = setTimeout(quiet, 190); }
      function quiet() {                                           // the input stopped (a wheel, a key, the bar, a native glide): settle
        qid = 0;
        if (off() || G || hid !== null || touching || mouse) return;
        var dt = now() - quietT; if (dt < 180) { qid = setTimeout(quiet, 185 - dt); return; }
        zone();
        if (inPin(at())) toRest(sdir, 0);
      }
      W.addEventListener('scroll', function () {
        var y = at(), dy = y - lastY; lastY = y;
        if (G || hid !== null) return;                              // ours: a glide, or the held finger we move ourselves
        if (dy) sdir = dy > 0 ? 1 : -1;
        if (touching || mouse || now() - userT < 3000) arm();      // the visitor's own scroll; a link's or a tool's with no input never settles
        zone();
      }, PS);
      W.addEventListener('touchstart', ts, PS); W.addEventListener('touchend', te, PS); W.addEventListener('touchcancel', te, PS);
      W.addEventListener('wheel', function () { userT = now(); stop(); }, PS);
      W.addEventListener('keydown', function () { userT = now(); stop(); }, PS);
      W.addEventListener('mousedown', function () { if (now() - touchT < 900) return; userT = now(); mouse = true; stop(); }, PS);   // a tap's own mouse events are not a click
      W.addEventListener('mouseup', function () { if (!mouse) return; userT = now(); mouse = false; arm(); }, PS);
      W.addEventListener('resize', zone);
      function landed() { if (!off() && !touching && !G && hid === null && inPin(at())) toRest(0, 0); }   // a reload that lands inside the film
      setTimeout(landed, 400); W.addEventListener('load', function () { setTimeout(landed, 300); });
      /* the first swipe (first-swipe-unlock.js) hands its lift over: the film plays to its end rest */
      W.__fsGlide = function (a, v, dir) {
        if (off() || at() >= endY() - 0.5) return false;            // already through the film: the browser-like glide is right
        toRest(M.abs(v) >= 0.1 ? (v > 0 ? 1 : -1) : dir, v);
        return true;
      };
      zone();
      return {
        driving: function () { return !!G || hid !== null || (touching && root.classList.contains('fs-on')); },
        state: function () { return { glide: G ? { to: G.to, T: G.T, m: +G.m.toFixed(2) } : null, hold: hold, held: hid !== null, first: first, end: endY(), sdir: sdir }; },
        rest: function (dir) { toRest(dir, 0); }                    // a test's door (the WebKit shots)
      };
    })();
    layout(); wake();
    setTimeout(function () { sec.classList.add('hero-cue'); }, STILL ? 0 : 2200);   // the dot cue arrives as the intro settles (1211b)
    W.__heroState = function () {
      return { kind: kind, lite: LITE, p: pS, t: pT, f: clamp(pS / P_END, 0, 1) * M.max(0, (player ? player.count() : 1) - 1), blend: blend,
        lo: player ? player.lo : -1, hi: player ? player.hi : -1, bt: player ? player.t : 0, geo: W.__heroGeo, orb: orb ? orb.state() : null,
        stats: player ? player.stats() : null, heroTop: heroTop, range: range, stageH: stageH, run: !!raf, rest: R ? R.state() : null };
    };
  }
  QC.ready(hero);
})(window);
