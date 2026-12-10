/* gscene.js - QCell 1210a: THE GAMBIA, SWITCHED ON - one continuous 3D scene behind the whole page (raw WebGL2, no library).
   The country is ONE object: a floating slab cut from Natural Earth 10m (assets/qgeo.js), its river a lit channel, its towns
   thousands of QCell lamps (Dot Light: white-hot core, orange halo). The 14 named 5G places stand as pillars with range rings.
   Giant type is BUILT OF LAMPS in the scene (the monument): 5G -> 14 -> the speed you pick -> 83 - the dots burst and re-form.
   The camera is driven by the page: every element with data-shot="<name>" is a camera stop; the scroll between stops is one
   continuous flight (no cuts). data-word="<text>" sets the monument for that stop. Picking a plan: window.QS.plan(i).
   Phone budget: DPR <= 1.5, 30 fps on touch, one draw per layer, no post-processing (the glow is in the sprites).
   #still = the designed end frame at once (no intro, no damping) - the shot tools use it. */
(function () {
  'use strict';
  var G = window.QGEO, cv = document.querySelector('canvas.gs');
  if (!G || !cv) return;
  var CFG = window.QS_CFG || {};
  var gl = null;
  try { gl = cv.getContext('webgl2', { antialias: false, alpha: false, depth: true, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); } catch (e) {}
  if (!gl) { document.documentElement.classList.add('no-gl'); return; }
  var STILL = /still/.test(location.hash) || CFG.still;
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TOUCH = matchMedia('(pointer: coarse)').matches;
  var DPR = Math.min(window.devicePixelRatio || 1, TOUCH ? 1.5 : 1.75);
  if ((navigator.hardwareConcurrency || 8) <= 4 && TOUCH) DPR = Math.min(DPR, 1.25);
  var B = 0.9, T = 2.4;                       // slab bottom / top (km): the country floats over its own light

  // ------------------------------------------------------------------ small math
  var PI = Math.PI, D2R = PI / 180;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, u) { return a + (b - a) * u; }
  function sstep(u) { u = clamp(u, 0, 1); return u * u * u * (u * (u * 6 - 15) + 10); }
  var seed = 20230601;
  function rnd() { seed = (seed + 0x6d2b79f5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  function gauss() { var u = 0; while (!u) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * PI * rnd()); }
  function persp(o, fovy, asp, n, f, oy) { var t = 1 / Math.tan(fovy / 2); for (var i = 0; i < 16; i++) o[i] = 0; o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); o[9] = oy; return o; }
  function look(o, e, c) {
    var zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2], l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
    var xx = zz, xy = 0, xz = -zx; l = Math.hypot(xx, xz) || 1; xx /= l; xz /= l;          // x = up x z, up = +y
    var yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    o[0] = xx; o[1] = yx; o[2] = zx; o[3] = 0; o[4] = xy; o[5] = yy; o[6] = zy; o[7] = 0; o[8] = xz; o[9] = yz; o[10] = zz; o[11] = 0;
    o[12] = -(xx * e[0] + xy * e[1] + xz * e[2]); o[13] = -(yx * e[0] + yy * e[1] + yz * e[2]); o[14] = -(zx * e[0] + zy * e[1] + zz * e[2]); o[15] = 1;
    return o;
  }
  function mul(o, a, b) {
    for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) {
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
    return o;
  }
  var poly = G.C, NP = poly.length;
  function inside(x, n) {
    var c = false;
    for (var i = 0, j = NP - 1; i < NP; j = i++) {
      var xi = poly[i][0], ni = poly[i][1], xj = poly[j][0], nj = poly[j][1];
      if ((ni > n) !== (nj > n) && x < (xj - xi) * (n - ni) / (nj - ni) + xi) c = !c;
    }
    return c;
  }
  function walk(pts, step, fn) {
    var carry = 0;
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]), t = step - carry;
      while (t <= d) { fn(a[0] + (b[0] - a[0]) * t / d, a[1] + (b[1] - a[1]) * t / d); t += step; }
      carry = d - (t - step);
    }
  }

  // ------------------------------------------------------------------ GL helpers
  function sh(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('gscene shader', gl.getShaderInfoLog(s)); }
    return s;
  }
  var HEAD = '#version 300 es\nprecision highp float;\n';
  var COMMON = 'uniform mat4 uVP;uniform vec3 uEye;uniform float uTime;uniform float uFogD;uniform vec3 uFog;\n';
  function prog(vs, fs, attrs) {
    var p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, HEAD + COMMON + vs));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, HEAD + COMMON + 'out vec4 o;\n' + fs));
    attrs.forEach(function (a, i) { gl.bindAttribLocation(p, i, a); });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.warn('gscene link', gl.getProgramInfoLog(p));
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) { var info = gl.getActiveUniform(p, i), nm = info.name.replace(/\[0\]$/, ''); u[nm] = gl.getUniformLocation(p, info.name); }
    return { p: p, u: u };
  }
  function vao(layout, data, idx, dynamic) {      // layout: [[size], ...] interleaved floats
    var v = gl.createVertexArray(); gl.bindVertexArray(v);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    var stride = layout.reduce(function (s, x) { return s + x; }, 0) * 4, off = 0;
    layout.forEach(function (size, i) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride, off); off += size * 4; });
    var ib = null;
    if (idx) { ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); }
    gl.bindVertexArray(null);
    return { v: v, b: buf, n: idx ? idx.length : data.length / (stride / 4), idx: !!idx };
  }
  function tex(canvas, wrap) {
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  // ------------------------------------------------------------------ the land: bounds, the light maps (baked once on a 2D canvas)
  var X0 = 1e9, X1 = -1e9, N0 = 1e9, N1 = -1e9;
  poly.forEach(function (p) { X0 = Math.min(X0, p[0]); X1 = Math.max(X1, p[0]); N0 = Math.min(N0, p[1]); N1 = Math.max(N1, p[1]); });
  var MX = 30, LX0 = X0 - MX, LX1 = X1 + MX, LN0 = N0 - MX, LN1 = N1 + MX;          // the light-map frame (km)
  var PL = G.PL, NPL = PL.length;
  var BANJUL = PL[0];

  // lamps: [x, y, z, sizeKm, bright, kind, seed, ignite]
  var L = [];
  function lamp(x, n, s, b, k, ig) { L.push(x, T + 0.03, -n, s, b, k, rnd(), ig); }
  function igOf(x, n) { var d = Math.hypot(x - BANJUL[0], n - BANJUL[1]); return 0.25 + Math.pow(d / 330, 0.8) * 2.3 + rnd() * 0.25; }
  // the urban Kombo: a dense web along its real corridors
  var KOMBO = [[-0.9, 6.0], [1.6, 8.8], [2.4, 4.3], [0.1, 3.6], [-2.6, 5.2], [-4.4, 2.9], [-2.3, -0.5], [1.9, -6.2], [5.6, -14.3], [0.2, 1.2], [-1.9, 0.9], [-5.0, -0.8], [11.6, 6.0], [12.6, 5.4], [6.4, -5.0]];
  var KW = [5, 4, 5, 4, 4, 3, 4, 3, 5, 4, 3, 2, 3, 3, 2];
  KOMBO.forEach(function (c, i) {
    var cnt = KW[i] * 70;
    for (var k = 0; k < cnt; k++) {
      var r = 0.6 + KW[i] * 0.42, x = c[0] + gauss() * r, n = c[1] + gauss() * r;
      if (!inside(x, n)) continue;
      lamp(x, n, 0.09 + rnd() * 0.12, 0.35 + rnd() * 0.65, 0, igOf(x, n));
    }
  });
  G.TW.forEach(function (t) {
    var w = t[3], cnt = Math.round(18 + 34 * w), r = 0.5 + w * 0.35;
    for (var k = 0; k < cnt; k++) {
      var x = t[0] + gauss() * r, n = t[1] + gauss() * r;
      if (inside(x, n)) lamp(x, n, 0.1 + rnd() * 0.14, 0.3 + rnd() * 0.7, 0, igOf(x, n));
    }
  });
  G.RD.forEach(function (rd) {                   // villages along the roads, and the road lights themselves
    walk(rd, 0.75, function (x, n) { if (inside(x, n)) lamp(x, n, 0.06, 0.28, 1, igOf(x, n)); });
    walk(rd, 3.1, function (x, n) {
      if (rnd() < 0.35) return;
      var m = 2 + Math.floor(rnd() * 7);
      for (var k = 0; k < m; k++) { var xx = x + gauss() * 0.8, nn = n + gauss() * 0.8; if (inside(xx, nn)) lamp(xx, nn, 0.08 + rnd() * 0.1, 0.25 + rnd() * 0.5, 0, igOf(xx, nn)); }
    });
  });
  var RV = G.R;
  for (var ri = 6; ri < RV.length; ri += 5) {   // river-bank villages
    if (rnd() < 0.5) continue;
    var side = rnd() < 0.5 ? -1 : 1, a0 = RV[ri - 1], a1 = RV[ri + 1] || RV[ri], dx = a1[0] - a0[0], dn = a1[1] - a0[1], ll = Math.hypot(dx, dn) || 1;
    var off = RV[ri][2] / 2 + 1.2 + rnd() * 2.5, cx = RV[ri][0] - dn / ll * off * side, cn = RV[ri][1] + dx / ll * off * side;
    for (var k2 = 0; k2 < 4; k2++) { var x2 = cx + gauss() * 0.6, n2 = cn + gauss() * 0.6; if (inside(x2, n2)) lamp(x2, n2, 0.08 + rnd() * 0.08, 0.25 + rnd() * 0.45, 0, igOf(x2, n2)); }
  }
  var NLAND = L.length / 8;
  PL.forEach(function (p, i) { L.push(p[0], T + 0.05, -p[1], 0.55, 1.0, 2, i / NPL, 0.05 + i * 0.07); });
  // Senegal around it: a quiet dot grid on the floor, stopping at the Atlantic coast
  function coastX(n) { var lat = 13.40 + n / 110.6, lon = lat >= 13.6 ? -16.61 - (lat - 13.6) * 0.6 : lat <= 13.07 ? -16.75 : -16.70; return (lon + 16.70) * 108.28; }
  var colLo = {}, colHi = {};
  for (var i = 0, j = NP - 1; i < NP; j = i++) {
    var a = poly[j], b = poly[i], steps = Math.ceil(Math.abs(b[0] - a[0]) / 1.5) + 1;
    for (var s2 = 0; s2 <= steps; s2++) { var u = s2 / steps, x3 = Math.round(mix(a[0], b[0], u) / 4), n3 = mix(a[1], b[1], u); colLo[x3] = Math.min(colLo[x3] === undefined ? 1e9 : colLo[x3], n3); colHi[x3] = Math.max(colHi[x3] === undefined ? -1e9 : colHi[x3], n3); }
  }
  var SG = 3.2;
  for (var gx = X0 - 14; gx < X1 + 40; gx += SG) {
    var key = Math.round(gx / 4), lo = colLo[key] !== undefined ? colLo[key] : 0, hi = colHi[key] !== undefined ? colHi[key] : 0;
    for (var gn = lo - 48; gn < hi + 48; gn += SG) {
      var jx = gx + (rnd() - 0.5) * 0.25, jn = gn + (rnd() - 0.5) * 0.25;
      if (jx < coastX(jn) || inside(jx, jn)) continue;
      L.push(jx, 0.02, -jn, 0.16, 0.6, 3, rnd(), 0.4 + rnd() * 1.6 + Math.max(0, jx) / 200);
    }
  }
  var NLAMP = L.length / 8;

  // the light map: every lamp's glow on the ground, warm (r) and white-hot cores (g)
  var LW = 1024, LH = Math.round(LW * (LN1 - LN0) / (LX1 - LX0));
  var lc = document.createElement('canvas'); lc.width = LW; lc.height = LH;
  var lx = lc.getContext('2d'); lx.fillStyle = '#000'; lx.fillRect(0, 0, LW, LH); lx.globalCompositeOperation = 'lighter';
  var KPX = LW / (LX1 - LX0);
  function lmXY(x, n) { return [(x - LX0) * KPX, (LN1 - n) * KPX]; }
  function glowAt(x, n, rKm, r, g, a) {
    var p = lmXY(x, n), R = rKm * KPX, gr = lx.createRadialGradient(p[0], p[1], 0, p[0], p[1], R);
    gr.addColorStop(0, 'rgba(' + r + ',' + g + ',0,' + a + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    lx.fillStyle = gr; lx.fillRect(p[0] - R, p[1] - R, 2 * R, 2 * R);
  }
  KOMBO.forEach(function (c, i) { glowAt(c[0], c[1], 3 + KW[i] * 1.1, 255, 20, 0.22); });
  G.TW.forEach(function (t) { glowAt(t[0], t[1], 1.6 + t[3] * 0.9, 255, 30, 0.3); });
  for (var q = 0; q < NLAND; q += 3) glowAt(L[q * 8], -L[q * 8 + 2], 0.9, 200, 0, 0.05);
  PL.forEach(function (p) { glowAt(p[0], p[1], 1.8, 255, 255, 0.32); });
  var lmTex = tex(lc);
  // the spill under the slab: the country's own shape, blurred, lit
  var SW = 512, SH = Math.round(SW * (LN1 - LN0) / (LX1 - LX0));
  var scv = document.createElement('canvas'); scv.width = SW; scv.height = SH;
  var sx = scv.getContext('2d'), SK = SW / (LX1 - LX0);
  sx.fillStyle = '#000'; sx.fillRect(0, 0, SW, SH);
  sx.shadowColor = '#fff'; sx.shadowBlur = 14; sx.shadowOffsetX = SW * 2; sx.fillStyle = '#fff';
  sx.beginPath(); poly.forEach(function (p, i) { var X = (p[0] - LX0) * SK - SW * 2, Y = (LN1 - p[1]) * SK; if (i) sx.lineTo(X, Y); else sx.moveTo(X, Y); }); sx.closePath(); sx.fill();
  sx.shadowBlur = 4; sx.fill();
  var spTex = tex(scv);

  // ------------------------------------------------------------------ geometry
  // the slab top (triangulated in geo.py) and its side walls (u = distance along the border from Banjul, both ways, 0..1)
  var top = new Float32Array(NP * 3);
  poly.forEach(function (p, i) { top[i * 3] = p[0]; top[i * 3 + 1] = T; top[i * 3 + 2] = -p[1]; });
  var topV = vao([3], top, new Uint16Array(G.T));
  var per = [0], k0 = 0, best = 1e9;
  for (var e = 1; e <= NP; e++) per.push(per[e - 1] + Math.hypot(poly[e % NP][0] - poly[e - 1][0], poly[e % NP][1] - poly[e - 1][1]));
  var PER = per[NP];
  poly.forEach(function (p, i) { var d = Math.hypot(p[0] - BANJUL[0], p[1] - BANJUL[1]); if (d < best) { best = d; k0 = i; } });
  function bu(i) { var d = Math.abs(per[i] - per[k0]); d = Math.min(d, PER - d); return d / (PER / 2); }
  var side = [];
  for (var s3 = 0; s3 < NP; s3++) {
    var p0 = poly[s3], p1 = poly[(s3 + 1) % NP], ex = p1[0] - p0[0], en = p1[1] - p0[1], el = Math.hypot(ex, en) || 1;
    var nx = en / el, nz = ex / el;              // outward (counter-clockwise polygon, z = -n)
    var u0 = bu(s3), u1 = bu((s3 + 1) % NP);
    side.push(p0[0], B, -p0[1], u0, 0, nx, nz, p1[0], B, -p1[1], u1, 0, nx, nz, p1[0], T, -p1[1], u1, 1, nx, nz,
      p0[0], B, -p0[1], u0, 0, nx, nz, p1[0], T, -p1[1], u1, 1, nx, nz, p0[0], T, -p0[1], u0, 1, nx, nz);
  }
  var sideV = vao([3, 2, 2], new Float32Array(side));
  // the rim: a glow strip along the top edge (v -1 inside .. +1 outside)
  var rim = [];
  function miter(i) {
    var a = poly[(i - 1 + NP) % NP], b = poly[i], c = poly[(i + 1) % NP];
    var e1x = b[0] - a[0], e1n = b[1] - a[1], l1 = Math.hypot(e1x, e1n) || 1, e2x = c[0] - b[0], e2n = c[1] - b[1], l2 = Math.hypot(e2x, e2n) || 1;
    var mx = e1n / l1 + e2n / l2, mn = -e1x / l1 - e2x / l2, ml = Math.hypot(mx, mn) || 1;
    return [mx / ml, mn / ml];
  }
  for (var r2 = 0; r2 <= NP; r2++) {
    var ii = r2 % NP, m = miter(ii), w = 0.45, U = bu(ii);
    rim.push(poly[ii][0] - m[0] * w, T + 0.012, -(poly[ii][1] - m[1] * w), U, -1, poly[ii][0] + m[0] * w, T + 0.012, -(poly[ii][1] + m[1] * w), U, 1);
  }
  var rimV = vao([3, 2], new Float32Array(rim));
  // the river ribbon (u = km from the mouth, v -1..1)
  var riv = [], uu = 0;
  for (var r3 = 0; r3 < RV.length; r3++) {
    var pa = RV[Math.max(0, r3 - 1)], pb = RV[Math.min(RV.length - 1, r3 + 1)], dx3 = pb[0] - pa[0], dn3 = pb[1] - pa[1], l3 = Math.hypot(dx3, dn3) || 1;
    if (r3) uu += Math.hypot(RV[r3][0] - RV[r3 - 1][0], RV[r3][1] - RV[r3 - 1][1]);
    var hw = RV[r3][2] / 2 * (r3 < 4 ? 1.1 : 1), ox = -dn3 / l3 * hw, on = dx3 / l3 * hw;
    riv.push(RV[r3][0] + ox, T + 0.02, -(RV[r3][1] + on), uu, -1, RV[r3][0] - ox, T + 0.02, -(RV[r3][1] - on), uu, 1);
  }
  var rivV = vao([3, 2], new Float32Array(riv));
  var lampV = vao([3, 1, 1, 1, 1, 1], new Float32Array(L));
  // pillars (one camera-facing quad per place): corner x, y + place index
  var pil = [];
  PL.forEach(function (p, i) { [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]].forEach(function (c) { pil.push(p[0], T, -p[1], c[0], c[1], i); }); });
  var pilV = vao([3, 1, 1, 1], new Float32Array(pil));
  // the ring field: one plane over the Kombo
  var RX0 = -14, RX1 = 22, RN0 = -26, RN1 = 18;
  var ringV = vao([3], new Float32Array([RX0, T + 0.04, -RN0, RX1, T + 0.04, -RN0, RX1, T + 0.04, -RN1, RX0, T + 0.04, -RN0, RX1, T + 0.04, -RN1, RX0, T + 0.04, -RN1]));
  // the floor (Senegal and the sea) and the sky (a full-screen triangle)
  var FX0 = -260, FX1 = 620, FN0 = -320, FN1 = 320;
  var floorV = vao([3], new Float32Array([FX0, 0, -FN0, FX1, 0, -FN0, FX1, 0, -FN1, FX0, 0, -FN0, FX1, 0, -FN1, FX0, 0, -FN1]));
  var skyV = vao([2], new Float32Array([-1, -1, 3, -1, -1, 3]));
  var placeU = new Float32Array(NPL * 2);
  PL.forEach(function (p, i) { placeU[i * 2] = p[0]; placeU[i * 2 + 1] = -p[1]; });

  // ------------------------------------------------------------------ shaders
  var NOISE = 'float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}' +
    'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}\n';
  var OR = 'const vec3 ORA=vec3(0.98,0.553,0.145);const vec3 HOT=vec3(1.,0.965,0.91);const vec3 AMB=vec3(1.,0.718,0.4);const vec3 EMB=vec3(0.71,0.325,0.047);\n';
  var LMAP = 'uniform sampler2D uLM;uniform vec4 uLB;vec2 lmuv(vec3 w){return vec2((w.x-uLB.x)/(uLB.y-uLB.x),(uLB.w+w.z)/(uLB.w-uLB.z));}\n';
  var WAVE = 'uniform float uWave;float lit(vec3 w){vec2 b=vec2(' + BANJUL[0].toFixed(2) + ',' + (-BANJUL[1]).toFixed(2) + ');float d=distance(w.xz,b);return clamp((uWave-d)/40.,0.,1.);}\n';

  var P = {};
  P.sky = prog('layout(location=0) in vec2 aP;uniform vec3 uF,uR,uU;uniform vec2 uTan;uniform float uOy;out vec3 vD;' +
    'void main(){gl_Position=vec4(aP,0.9999,1.);vD=uF+uR*aP.x*uTan.x+uU*(aP.y+uOy)*uTan.y;}',
    'in vec3 vD;uniform vec3 uZen,uHor;void main(){vec3 d=normalize(vD);float y=d.y;' +
    'vec3 c=mix(uHor,uZen,smoothstep(0.,.42,y));c=mix(uFog,c,smoothstep(-.02,.03,y));' +
    'float g=exp(-abs(y)*22.)*.5;c+=vec3(.05,.09,.16)*g;o=vec4(c,1.);}', ['aP']);
  P.floor = prog('layout(location=0) in vec3 aP;out vec3 vW;void main(){vW=aP;gl_Position=uVP*vec4(aP,1.);}',
    NOISE + OR + LMAP + WAVE + 'in vec3 vW;uniform sampler2D uSP;void main(){vec2 uv=lmuv(vW);float sp=0.;' +
    'if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.)sp=texture(uSP,uv).r;' +
    'vec3 c=vec3(.016,.04,.082)+vec3(.012,.03,.06)*vn(vW.xz*.05);' +
    'c+=ORA*sp*.16*(.25+.75*lit(vW))+EMB*sp*sp*.12;' +
    'float d=distance(vW,uEye);c=mix(c,uFog,1.-exp(-d*uFogD));o=vec4(c,1.);}', ['aP']);
  P.top = prog('layout(location=0) in vec3 aP;out vec3 vW;void main(){vW=aP;gl_Position=uVP*vec4(aP,1.);}',
    NOISE + OR + LMAP + WAVE + 'in vec3 vW;uniform float uReach;uniform float uLvl;uniform vec2 uPl[' + NPL + '];void main(){' +
    'vec2 p=vW.xz;float h=vn(p*.075)*.62+vn(p*.23)*.38;' +
    'float f=h*11.;float fw=fwidth(f);float ln=1.-smoothstep(0.,fw*1.4,abs(fract(f)-.5)*2.*.5);' +
    'float d=distance(vW,uEye);ln*=smoothstep(140.,30.,d)*.55;' +
    'vec3 c=mix(vec3(.028,.072,.135),vec3(.045,.105,.19),h)+vec3(.06,.13,.24)*ln;' +
    'vec4 lm=texture(uLM,lmuv(vW));float L=lit(vW);' +
    'float md=1e9;for(int i=0;i<' + NPL + ';i++)md=min(md,distance(p,uPl[i]));float reach=smoothstep(uReach,uReach*.35,md)*uLvl;' +
    'c+=(ORA*lm.r*.8+AMB*lm.g*.45)*L*(1.+reach*.6);c+=ORA*reach*.05;' +
    'c=mix(c,uFog,1.-exp(-d*uFogD));o=vec4(c,1.);}', ['aP']);
  P.side = prog('layout(location=0) in vec3 aP;layout(location=1) in vec2 aA;layout(location=2) in vec2 aN;out vec3 vW;out vec2 vA;out vec2 vN;' +
    'void main(){vW=aP;vA=aA;vN=aN;gl_Position=uVP*vec4(aP,1.);}',
    OR + 'in vec3 vW;in vec2 vA;in vec2 vN;uniform float uTrace;void main(){float h=vA.y;' +
    'vec3 c=mix(vec3(.006,.016,.035),vec3(.05,.11,.2),pow(h,2.2));' +
    'float key=max(0.,dot(normalize(vec3(vN.x,0.,vN.y)),normalize(vec3(-.8,0.,.35))));c+=vec3(.04,.07,.12)*key*h;' +
    'float tr=smoothstep(uTrace,uTrace-.06,vA.x);float band=smoothstep(.72,1.,h);' +
    'c+=mix(ORA,AMB,band)*band*band*tr*.85;' +
    'float d=distance(vW,uEye);c=mix(c,uFog,1.-exp(-d*uFogD));o=vec4(c,1.);}', ['aP', 'aA', 'aN']);
  P.rim = prog('layout(location=0) in vec3 aP;layout(location=1) in vec2 aA;out vec3 vW;out vec2 vA;void main(){vW=aP;vA=aA;gl_Position=uVP*vec4(aP,1.);}',
    OR + 'in vec3 vW;in vec2 vA;uniform float uTrace;void main(){float tr=smoothstep(uTrace,uTrace-.05,vA.x);' +
    'float head=exp(-pow((vA.x-uTrace)*28.,2.))*step(uTrace,1.02);float v=vA.y;' +
    'float g=exp(-v*v*7.)*.55+exp(-v*v*60.)*.6;vec3 c=mix(ORA,HOT,exp(-v*v*60.)*.6)*g*(tr*.7+head*3.);' +
    'float d=distance(vW,uEye);c*=exp(-d*uFogD*1.1);o=vec4(c,1.);}', ['aP', 'aA']);
  P.river = prog('layout(location=0) in vec3 aP;layout(location=1) in vec2 aA;out vec3 vW;out vec2 vA;void main(){vW=aP;vA=aA;gl_Position=uVP*vec4(aP,1.);}',
    NOISE + OR + WAVE + 'in vec3 vW;in vec2 vA;uniform float uFlow;void main(){float v=vA.y,u=vA.x;' +
    'float d=distance(vW,uEye);vec3 c=vec3(.008,.03,.07);' +
    'float fr=pow(1.-clamp(abs(normalize(uEye-vW).y),0.,1.),3.);c+=vec3(.05,.12,.24)*fr*.9;' +
    'c+=vec3(.06,.16,.3)*exp(-pow((abs(v)-.92)*9.,2.))*.6;' +
    'float s=fract(u*.11-uTime*uFlow*.6+h21(vec2(floor(v*3.+1.5),0.))*7.);float gl=smoothstep(.93,1.,s)*smoothstep(1.,.4,abs(v));' +
    'float tw=vn(vec2(u*2.,v*4.)+uTime*.3);c+=mix(ORA,HOT,gl*.6)*gl*(.35+.65*tw)*lit(vW)*smoothstep(120.,10.,d);' +
    'c+=ORA*exp(-v*v*10.)*.05*lit(vW);' +
    'c=mix(c,uFog,1.-exp(-d*uFogD));o=vec4(c,1.);}', ['aP', 'aA']);
  // lamps: kind 0 town, 1 road light, 2 5G place, 3 Senegal dot, 4 bokeh, 5 monument dot
  var LAMP_VS = 'layout(location=0) in vec3 aP;layout(location=1) in float aS;layout(location=2) in float aB;layout(location=3) in float aK;layout(location=4) in float aR;layout(location=5) in float aI;' +
    'uniform float uPx;uniform float uIg;uniform float uReach;uniform float uLvl;uniform float uMaxPx;uniform vec2 uPl[' + NPL + '];uniform float uFocus;uniform float uMono;' +
    'out vec3 vC;out float vK;out float vPx;' +
    'void main(){vec4 cp=uVP*vec4(aP,1.);gl_Position=cp;float d=distance(aP,uEye);' +
    'float on=smoothstep(aI,aI+.35,uIg);float fl=exp(-max(0.,uIg-aI)*5.)*step(aI,uIg);' +
    'float tw=.82+.18*sin(uTime*(1.3+aR*2.2)+aR*40.);' +
    'float md=1e9;if(aK<2.5){for(int i=0;i<' + NPL + ';i++)md=min(md,distance(aP.xz,uPl[i]));}' +
    'float reach=smoothstep(uReach,uReach*.4,md)*uLvl;' +
    'float px=aS*uPx/d;float fog=exp(-d*uFogD*.85);vec3 col;float b=aB;' +
    'if(aK<.5){px=clamp(px*(1.+reach*.6),1.6,15.);b*=on*(1.+fl*2.)*tw*(1.+reach*1.4);col=mix(ORA,AMB,aR*.6+reach*.4);}' +
    'else if(aK<1.5){px=clamp(px,1.3,6.);b*=on*(1.+reach);col=AMB;}' +
    'else if(aK<2.5){px=clamp(px*(1.+uLvl*.25),9.,uMaxPx);b=on*(1.+fl*3.)*(1.+.12*sin(uTime*2.+aR*20.));col=AMB;}' +
    'else if(aK<3.5){px=clamp(px,1.5,3.6);b=.95*on;col=vec3(.25,.42,.66);fog=exp(-d*uFogD*1.2);}' +
    'else if(aK<4.5){px=clamp(px,4.,110.);b=aB*smoothstep(1.5,7.,d);col=mix(ORA,AMB,aR);fog=1.;}' +
    'else{px=clamp(px,2.,40.);b=aB*uMono;col=mix(ORA,AMB,aR*.5);fog=exp(-d*uFogD*.5);}' +
    'gl_PointSize=px;vPx=px;vC=col*b*fog;vK=aK;if(b*fog<.004)gl_Position=vec4(2.,2.,2.,1.);}';
  P.lamp = prog(OR + LAMP_VS, OR + 'in vec3 vC;in float vK;in float vPx;void main(){vec2 q=gl_PointCoord*2.-1.;float r2=dot(q,q);if(r2>1.)discard;' +
    'float rp=sqrt(r2)*vPx*.5;vec3 c;' +
    'if(vK>2.5&&vK<3.5){c=vC*(vPx<2.6?1.:smoothstep(1.,.2,r2));}' +
    'else if(vK>3.5&&vK<4.5){float e=smoothstep(1.,.86,r2)*(.55+.45*smoothstep(.55,.95,r2));c=vC*e*.16;}' +
    'else{float cr=max(.75,vPx*.11);float core=exp(-rp*rp/(cr*cr));float halo=vPx<4.?.35:exp(-r2*4.2)*.42+exp(-r2*1.3)*.1;' +
    'c=mix(vC,HOT*length(vC)*.95,core*.85)*(core*1.5+halo);}' +
    'o=vec4(c,1.);}', ['aP', 'aS', 'aB', 'aK', 'aR', 'aI']);
  P.pil = prog('layout(location=0) in vec3 aP;layout(location=1) in float aX;layout(location=2) in float aY;layout(location=3) in float aI;' +
    'uniform float uH;uniform float uW;uniform float uIg;out vec2 vQ;out float vB;out float vD;' +
    'void main(){vec3 to=normalize(uEye-aP);vec3 r=normalize(cross(vec3(0.,1.,0.),to));float i=aI;' +
    'float on=smoothstep(.05+i*.07,.4+i*.07,uIg);float hh=uH*(.75+.25*fract(i*.618+.3));' +
    'vec3 w=aP+r*aX*uW+vec3(0.,aY*hh*on,0.);vQ=vec2(aX,aY);vB=on;vD=distance(w,uEye);gl_Position=uVP*vec4(w,1.);}',
    OR + 'in vec2 vQ;in float vB;in float vD;void main(){float x=vQ.x,y=vQ.y;float a=exp(-x*x*9.)*.7+exp(-x*x*90.)*.9;' +
    'float f=pow(1.-y,1.6)*smoothstep(0.,.04,y);vec3 c=mix(ORA,HOT,exp(-x*x*90.)*(1.-y))*a*f*vB*exp(-vD*uFogD*.7);o=vec4(c*.9,1.);}', ['aP', 'aX', 'aY', 'aI']);
  P.ring = prog('layout(location=0) in vec3 aP;out vec3 vW;void main(){vW=aP;gl_Position=uVP*vec4(aP,1.);}',
    OR + 'in vec3 vW;uniform vec2 uPl[' + NPL + '];uniform float uReach;uniform float uLvl;uniform float uIg;uniform float uPulse;uniform float uShock;' +
    'void main(){vec2 p=vW.xz;float acc=0.,fill=0.,edge=0.;' +
    'for(int i=0;i<' + NPL + ';i++){float fi=float(i);float d=distance(p,uPl[i]);if(d>uReach*1.25+uShock*14.)continue;' +
    'float on=smoothstep(.05+fi*.07,.5+fi*.07,uIg);float R=uReach;' +
    'float ph=fract(uTime*uPulse+fi*.137);float rr=ph*R;float w=.05+R*.035;' +
    'acc+=exp(-pow((d-rr)/w,2.))*(1.-ph)*on;' +
    'edge=max(edge,exp(-pow((d-R)/(w*.8),2.))*on);fill=max(fill,smoothstep(R,0.,d)*on);' +
    'if(uShock>0.){float sr=uShock*14.;acc+=exp(-pow((d-sr)/(.25+sr*.05),2.))*(1.-uShock)*1.6;}}' +
    'float dd=distance(vW,uEye);vec3 c=ORA*(acc*.55+edge*.35*uLvl+fill*fill*.07*(.4+uLvl))+HOT*acc*.12;' +
    'c*=exp(-dd*uFogD*.9);o=vec4(c,1.);}', ['aP']);

  // ------------------------------------------------------------------ the monument: giant type built of lamps (CPU swarm, one buffer)
  var NM = 1500, MON = new Float32Array(NM * 8), mPos = new Float32Array(NM * 3), mTgt = new Float32Array(NM * 3), mK = new Float32Array(NM), mOn = new Float32Array(NM), mOnT = new Float32Array(NM);
  var mSeed = new Float32Array(NM);
  for (var mi = 0; mi < NM; mi++) {
    var li = Math.floor(rnd() * NLAND);       // parked: a dot sits on a town lamp until a word calls it
    mPos[mi * 3] = mTgt[mi * 3] = L[li * 8] + gauss() * 0.15; mPos[mi * 3 + 1] = mTgt[mi * 3 + 1] = T + 0.06; mPos[mi * 3 + 2] = mTgt[mi * 3 + 2] = L[li * 8 + 2] + gauss() * 0.15;
    mK[mi] = 1.6 + rnd() * 2.8; mSeed[mi] = rnd();
    MON[mi * 8 + 3] = 0.14; MON[mi * 8 + 4] = 0; MON[mi * 8 + 5] = 5; MON[mi * 8 + 6] = mSeed[mi]; MON[mi * 8 + 7] = 0;
  }
  var monV = vao([3, 1, 1, 1, 1, 1], MON, null, true);
  var WORDS = {}, curWord = null, wordAt = -10, monPlace = null;
  function layout(word) {
    if (WORDS[word]) return WORDS[word];
    var c = document.createElement('canvas'), H = 240, x = c.getContext('2d');
    x.font = '900 ' + H + 'px Satoshi, "Arial Black", sans-serif';
    var tw = Math.ceil(x.measureText(word).width) + 20;
    c.width = tw; c.height = Math.round(H * 1.05); x = c.getContext('2d');
    x.font = '900 ' + H + 'px Satoshi, "Arial Black", sans-serif'; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff';
    x.fillText(word, 10, H * 0.9);
    var im = x.getImageData(0, 0, c.width, c.height).data, pts = [], g = word.length > 2 ? 7.4 : 6.4;
    for (var yy = g / 2; yy < c.height; yy += g) for (var xx = g / 2; xx < c.width; xx += g) {
      if (im[(Math.floor(yy) * c.width + Math.floor(xx)) * 4 + 3] > 140) pts.push([(xx - c.width / 2) / (H * 0.72), (H * 0.9 - yy) / (H * 0.72)]);
    }
    WORDS[word] = pts; return pts;
  }
  function setWord(word, place) {
    if (word === curWord && place === monPlace) return;
    curWord = word; monPlace = place; wordAt = clock;
    var pts = word ? layout(word) : [];
    var idx = []; for (var i = 0; i < NM; i++) idx.push(i);
    for (var k = NM - 1; k > 0; k--) { var j = Math.floor(rnd() * (k + 1)), t = idx[k]; idx[k] = idx[j]; idx[j] = t; }
    for (var n = 0; n < NM; n++) {
      var di = idx[n];
      if (n < pts.length) { mTgt[di * 3] = pts[n][0]; mTgt[di * 3 + 1] = pts[n][1]; mTgt[di * 3 + 2] = 1e9; mOn[di] = 1; }
      else { var li = Math.floor(rnd() * NLAND); mTgt[di * 3] = L[li * 8]; mTgt[di * 3 + 1] = T + 0.06; mTgt[di * 3 + 2] = L[li * 8 + 2]; mOn[di] = 0; }
      mOnT[di] = clock + mSeed[di] * 0.5;
    }
  }

  // ------------------------------------------------------------------ round 2: THE MAST (the foreground subject), the signal arcs, the near bokeh
  // CFG.mast = {x, n, h} (km): a lattice QCell tower built of lamps; CFG.arcs: packets fly from its top to the 14 places + the towns up-river;
  // CFG.bokeh = count: big soft lamps drifting just in front of the lens (the third depth). Plan pick = arc rate, count and brightness.
  var MS = CFG.mast || null, ARC = MS && CFG.arcs !== false, NBK = CFG.bokeh || 0;
  var XL = [], NXS = 0, ARCT = [], NAP = 0, ATR = 16, AGH = 18, XB = null, xV = null, NX = 0, BK = [];
  if (MS) {
    var mh = MS.h || 5, mb = MS.w || 0.8, mtw = mb * 0.22;
    var mx0 = MS.x, mn0 = MS.n;
    var legW = function (y) { return mix(mb, mtw, Math.pow(y / mh, 0.8)); };
    var put = function (x, y, n, s, b) { XL.push(x, T + y, -n, s, b, 5, rnd(), 0); };
    var cor = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
    for (var yy = 0; yy <= mh; yy += 0.06) cor.forEach(function (c) { var w = legW(yy); put(mx0 + c[0] * w, yy, mn0 + c[1] * w, 0.075, 2.1); });
    var SEG = 11;
    for (var sg = 0; sg < SEG; sg++) {
      var ya = mh * sg / SEG, yb = mh * (sg + 1) / SEG;
      for (var f2 = 0; f2 < 4; f2++) {
        var c1 = cor[f2], c2 = cor[(f2 + 1) % 4];
        for (var t2 = 0; t2 <= 1.0001; t2 += 1 / 14) {
          var y1 = mix(ya, yb, t2), wa = legW(y1), y2 = mix(yb, ya, t2), wb = legW(y2);
          put(mx0 + mix(c1[0], c2[0], t2) * wa, y1, mn0 + mix(c1[1], c2[1], t2) * wa, 0.05, 1.05);
          put(mx0 + mix(c1[0], c2[0], t2) * wb, y2, mn0 + mix(c1[1], c2[1], t2) * wb, 0.05, 1.05);
        }
      }
    }
    for (var pa2 = 0; pa2 < 3; pa2++) {           // the three antenna panels, white-hot
      var ang = pa2 * 2.094 + 0.4, px2 = Math.cos(ang), pn2 = Math.sin(ang);
      for (var py = 0; py < 7; py++) for (var pw = -1; pw <= 1; pw++) put(mx0 + px2 * (mtw + 0.12) - pn2 * pw * 0.05, mh * 0.86 + py * 0.06, mn0 + pn2 * (mtw + 0.12) + px2 * pw * 0.05, 0.085, 3.2);
    }
    put(mx0, mh + 0.35, mn0, 0.34, 4.0);           // the beacon
    for (var gb = 0; gb < 120; gb++) { var ga = rnd() * 2 * PI, gr = 0.4 + rnd() * 2.4; put(mx0 + Math.cos(ga) * gr, 0.04, mn0 + Math.sin(ga) * gr, 0.05, 0.25 + rnd() * 0.3); }  // the yard
    NXS = XL.length / 8;
    if (ARC) {
      PL.forEach(function (p, i) { if (i !== 1) ARCT.push([p[0], p[1], 0]); });
      G.TW.forEach(function (t) { if (Math.hypot(t[0] - mx0, t[1] - mn0) > 6) ARCT.push([t[0], t[1], 1]); });
      NAP = ARCT.length;
      for (var ai = 0; ai < NAP * (ATR + AGH + 1); ai++) XL.push(0, 0, 0, 0.05, 0, 5, rnd(), 0);
    }
    NX = XL.length / 8; XB = new Float32Array(XL);
  }
  for (var bk = 0; bk < NBK; bk++) BK.push([rnd() * 2 - 1, rnd() * 2 - 1, 2.2 + rnd() * 7, rnd(), 0.08 + rnd() * 0.14]);
  var NB = NBK, BB = NB ? new Float32Array(NB * 8) : null, bV = NB ? vao([3, 1, 1, 1, 1, 1], BB, null, true) : null;
  if (XB) xV = vao([3, 1, 1, 1, 1, 1], XB, null, true);
  function arcPt(a, u, o) {                        // a parabola from the mast top to the place
    var sx = MS.x, sn = MS.n, sy = (MS.h || 5) + 0.35, tx = a[0], tn = a[1], dd = Math.hypot(tx - sx, tn - sn);
    var hgt = sy + 0.6 + Math.min(dd, 60) * 0.09 + Math.sqrt(dd) * 0.25;
    o[0] = mix(sx, tx, u); o[2] = -mix(sn, tn, u); o[1] = T + mix(sy, 0.08, u) + 4 * u * (1 - u) * (hgt - mix(sy, 0.08, u) * 0.5) * 0.9;
    return dd;
  }
  var AP = [0, 0, 0];
  function updExtras(dt, pi, eyeV, fwd, rgt, upv) {
    if (XB && ARC) {
      var base = NXS * 8, rate = mix(0.34, 0.8, pi / 3), lit = clamp(igT / 1.6, 0, 1);
      var ghost = mix(0.12, 0.26, pi / 3) * lit;
      for (var a = 0; a < NAP; a++) {
        var t3 = ARCT[a], act = t3[2] === 0 || pi > 0.5 + (a % 3) * 0.8;   // plan 10: the 14 places; more plan = the towns up-river too
        var dd = Math.hypot(t3[0] - MS.x, t3[1] - MS.n), dur = 0.9 + Math.sqrt(dd) * 0.22;
        var ph = (clock * rate + a * 0.618) % 1, u0 = clamp(ph * (1 + 1.2 / dur) * 1.0, 0, 1.25);
        var o = base + a * (ATR + AGH + 1) * 8, k;
        for (k = 0; k < AGH; k++) {               // the ghost path: the link always faintly there
          arcPt(t3, (k + 0.5) / AGH, AP);
          XB[o] = AP[0]; XB[o + 1] = AP[1]; XB[o + 2] = AP[2]; XB[o + 3] = 0.05; XB[o + 4] = act ? ghost : ghost * 0.3; o += 8;
        }
        for (k = 0; k < ATR; k++) {               // the packet: a white-hot head and its trail
          var u = u0 - k * 0.018, on = act && u > 0 && u < 1 ? 1 : 0;
          arcPt(t3, clamp(u, 0, 1), AP);
          XB[o] = AP[0]; XB[o + 1] = AP[1]; XB[o + 2] = AP[2]; XB[o + 3] = k ? 0.07 * (1 - k / ATR) + 0.03 : 0.16;
          XB[o + 4] = on * lit * (k ? 1.1 * Math.pow(1 - k / ATR, 1.6) : 3.2) * mix(0.8, 1.3, pi / 3); o += 8;
        }
        var land = u0 - 1;                          // the landing flare
        XB[o] = t3[0]; XB[o + 1] = T + 0.12; XB[o + 2] = -t3[1]; XB[o + 3] = 0.5 + Math.max(0, land) * 2;
        XB[o + 4] = act && land > 0 && land < 0.25 ? lit * 3 * (1 - land / 0.25) : 0;
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, xV.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, XB);
    }
    if (NB) {
      var tanY2 = Math.tan(fovNow * D2R / 2), asp2 = W / H;
      for (var b = 0; b < NB; b++) {
        var q = BK[b], dz = q[2], drift = clock * 0.035;
        var sxv = ((q[0] + drift * (0.4 + q[3]) + 1) % 2 + 2) % 2 - 1, syv = q[1] + Math.sin(clock * 0.3 + q[3] * 9) * 0.04;
        var ox = sxv * dz * tanY2 * asp2 * 1.1, oy = syv * dz * tanY2;
        BB[b * 8] = eyeV[0] + fwd[0] * dz + rgt[0] * ox + upv[0] * oy; BB[b * 8 + 1] = eyeV[1] + fwd[1] * dz + rgt[1] * ox + upv[1] * oy; BB[b * 8 + 2] = eyeV[2] + fwd[2] * dz + rgt[2] * ox + upv[2] * oy;
        BB[b * 8 + 3] = q[4] * dz * 0.12; BB[b * 8 + 4] = 1.4 * clamp(igT / 1.2, 0, 1); BB[b * 8 + 5] = 4; BB[b * 8 + 6] = q[3]; BB[b * 8 + 7] = 0;
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, bV.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, BB);
    }
  }

  // ------------------------------------------------------------------ the camera: stops, flight, damping
  // a shot: target x / n (km), d (km), az (deg, 0 = looking east, 90 = north), el (deg down), fov (deg), oy (frame shift)
  var SH = Object.assign({
    intro: { x: -3, n: 4, d: 9, az: 30, el: 76, fov: 48, oy: 0.0 },
    hero: { x: 52, n: 4, d: 132, az: 4, el: 24, fov: 46, oy: 0.34, mx: 70, mn: 8, mh: 46, my: 4 },
    places: { x: -1, n: 3, d: 24, az: 40, el: 52, fov: 46, oy: 0.1 },
    plans: { x: -2, n: 0, d: 40, az: 62, el: 64, fov: 46, oy: -0.18, mx: 2, mn: 30, mh: 16, my: 3 },
    end: { x: 140, n: 6, d: 330, az: 2, el: 52, fov: 44, oy: 0.1 }
  }, CFG.shots || {});
  function townShot(name) {
    var t = G.TW.filter(function (q) { return q[2] === name; })[0] || PL.filter(function (q) { return q[2] === name; })[0];
    if (!t) return SH.hero;
    return { x: t[0] + 4, n: t[1] + 2, d: 34, az: 16, el: 40, fov: 46, oy: 0.3 };
  }
  function placeShot(f) {                     // the flight through the 14 places, f = 0..13
    var i = clamp(Math.floor(f), 0, NPL - 2), u = sstep(f - i), a = PL[i], b = PL[i + 1];
    return { x: mix(a[0], b[0], u), n: mix(a[1], b[1], u), d: 15 + 4 * Math.sin(f * 0.7), az: 30 + f * 6, el: 50, fov: 46, oy: 0.12 };
  }
  var stops = [];
  function readStops() {
    stops = [].slice.call(document.querySelectorAll('[data-shot]')).map(function (el) {
      return { el: el, name: el.getAttribute('data-shot'), word: el.getAttribute('data-word'), y0: 0, y1: 0 };
    });
  }
  function measure() {
    var vh = innerHeight, sy = scrollY;
    stops.forEach(function (s, i) {
      var r = s.el.getBoundingClientRect(), top = r.top + sy;
      if (s.name === 'places') { s.y0 = top - vh * 0.25; s.y1 = top + r.height - vh * 0.85; }
      else { s.y0 = s.y1 = i === 0 ? 0 : top + r.height / 2 - vh / 2; }
    });
  }
  function shotOf(s, u) {
    if (s.name === 'places') return placeShot(u * (NPL - 1));
    if (s.name.indexOf('town:') === 0) return townShot(s.name.slice(5));
    var b = SH[s.name] || SH.hero;
    if (s.name === 'plans') { b = Object.assign({}, b); b.d += planSm * 7; b.el += planSm * 2; }
    return b;
  }
  function lerpShot(a, b, u) {
    var daz = ((b.az - a.az + 540) % 360) - 180;
    return { x: mix(a.x, b.x, u), n: mix(a.n, b.n, u), d: Math.exp(mix(Math.log(a.d), Math.log(b.d), u)), az: a.az + daz * u, el: mix(a.el, b.el, u), fov: mix(a.fov, b.fov, u), oy: mix(a.oy, b.oy, u), ty: mix(a.ty || 0, b.ty || 0, u) };
  }
  var cam = null, scrollShot = null, stopNow = null;
  function scrollTarget() {
    var y = scrollY;
    if (!stops.length) return { s: SH.hero, stop: null };
    if (y <= stops[0].y1) return { s: shotOf(stops[0], 1), stop: stops[0] };
    for (var i = 0; i < stops.length; i++) {
      var s = stops[i];
      if (y >= s.y0 && y <= s.y1) return { s: shotOf(s, (y - s.y0) / Math.max(1, s.y1 - s.y0)), stop: s };
      var nx = stops[i + 1];
      if (nx && y > s.y1 && y < nx.y0) {
        var u = sstep((y - s.y1) / (nx.y0 - s.y1));
        return { s: lerpShot(shotOf(s, 1), shotOf(nx, 0), u), stop: u < 0.5 ? s : nx };
      }
    }
    var last = stops[stops.length - 1];
    return { s: shotOf(last, 1), stop: last };
  }

  // ------------------------------------------------------------------ state
  var VP = new Float32Array(16), PM = new Float32Array(16), VM = new Float32Array(16);
  var eye = [0, 0, 0], tgt = [0, 0, 0];
  var clock = 0, t0 = performance.now(), last = 0, plan = 1, planSm = 1, shock = -1, igT = STILL || RM ? 99 : (CFG.lit0 || 0);
  var REACH = [1.7, 2.6, 3.7, 5.2], PULSE = [0.32, 0.45, 0.62, 0.85];
  var INTRO = CFG.intro === false ? 0 : 4.2;
  var W = 0, H = 0, fovNow = 46;
  function resize() {
    var w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    if (Math.abs(w - W) < 1 && Math.abs(h - H) < 60 && W) return;
    W = w; H = h; cv.width = Math.round(w * DPR); cv.height = Math.round(h * DPR);
    gl.viewport(0, 0, cv.width, cv.height);
    measure();
  }

  // the pins: HTML elements that follow a point of the scene (data-pin="<place index>" or "x,n")
  var pins = [];
  function readPins() {
    pins = [].slice.call(document.querySelectorAll('[data-pin]')).map(function (el) {
      var v = el.getAttribute('data-pin'), p;
      if (/,/.test(v)) { var a = v.split(','); p = [+a[0], T + (+a[2] || 0.6), -(+a[1])]; }
      else { var q = PL[+v] || G.TW.filter(function (t) { return t[2] === v; })[0]; p = q ? [q[0], T + (PL[+v] ? 4.2 : 0.6), -q[1]] : null; }
      return { el: el, p: p };
    }).filter(function (x) { return x.p; });
  }
  function project(p) {
    var x = VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12], y = VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13], w = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15];
    if (w <= 0.01) return null;
    return [(x / w * 0.5 + 0.5) * W, (0.5 - y / w * 0.5) * H, w];
  }

  // ------------------------------------------------------------------ the frame
  function U(p, name) { return p.u[name]; }
  function common(p) {
    gl.useProgram(p.p);
    gl.uniformMatrix4fv(p.u.uVP, false, VP); gl.uniform3fv(p.u.uEye, eye); gl.uniform1f(p.u.uTime, clock);
    gl.uniform1f(p.u.uFogD, fogD); gl.uniform3f(p.u.uFog, 0.043, 0.098, 0.18);
    if (p.u.uPl) gl.uniform2fv(p.u.uPl, placeU);
    if (p.u.uLB) gl.uniform4f(p.u.uLB, LX0, LX1, LN0, LN1);
    if (p.u.uWave) gl.uniform1f(p.u.uWave, wave);
    if (p.u.uReach) gl.uniform1f(p.u.uReach, reach);
    if (p.u.uLvl) gl.uniform1f(p.u.uLvl, lvl);
    if (p.u.uIg) gl.uniform1f(p.u.uIg, igT);
  }
  var fogD = 0.006, wave = 0, reach = 2.6, lvl = 0.5, trace = 0, mono = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) return;
    var dtMs = now - last;
    if (TOUCH && dtMs < 30 && last) return;      // 30 fps on phones
    var dt = last ? Math.min(0.1, dtMs / 1000) : 0.016; last = now;
    clock = (now - t0) / 1000;
    resize();
    if (!W) return;
    // intro clock
    if (!STILL && !RM) igT += dt;
    var ip = INTRO ? clamp(igT / INTRO, 0, 1) : 1;
    wave = STILL || RM ? 999 : Math.pow(clamp((igT - 0.2) / 2.6, 0, 1), 1.4) * 420;
    trace = STILL || RM ? 2 : clamp((igT - 0.3) / 2.2, 0, 1) * 1.08;
    // plan
    planSm += (plan - planSm) * (1 - Math.exp(-dt * 5));
    var pi = clamp(planSm, 0, 3), pf = Math.floor(Math.min(pi, 2.999)), pu = pi - pf;
    reach = mix(REACH[pf], REACH[pf + 1], pu); var pulse = mix(PULSE[pf], PULSE[pf + 1], pu);
    // camera: scroll target, the intro blend, damping
    var st = scrollTarget(), s = st.s;
    if (!STILL && !RM && INTRO && ip < 1 && scrollY < innerHeight * 0.6) s = lerpShot(SH.intro, s, sstep(Math.pow(ip, 0.85)));
    var sway = STILL ? 0 : Math.sin(clock * (CFG.orbitW || 0.11)) * (CFG.orbitA || 1.6) * (scrollY < innerHeight * 0.8 ? 1 : 0.4);
    if (!cam || STILL) cam = Object.assign({}, s);
    else {
      var k = 1 - Math.exp(-dt * (ip < 1 ? 9 : 3.4));
      var daz = ((s.az - cam.az + 540) % 360) - 180;
      cam.x += (s.x - cam.x) * k; cam.n += (s.n - cam.n) * k; cam.d = Math.exp(Math.log(cam.d) + (Math.log(s.d) - Math.log(cam.d)) * k);
      cam.az += daz * k; cam.el += (s.el - cam.el) * k; cam.fov += (s.fov - cam.fov) * k; cam.oy += (s.oy - cam.oy) * k; cam.ty = (cam.ty || 0) + ((s.ty || 0) - (cam.ty || 0)) * k;
    }
    var az = (cam.az + sway) * D2R, elv = cam.el * D2R, asp = W / H;
    var fov = cam.fov; if (asp > 1) fov = Math.max(30, fov * 0.78);
    tgt[0] = cam.x; tgt[1] = T + (cam.ty || 0); tgt[2] = -cam.n;
    var fx = Math.cos(az) * Math.cos(elv), fy = -Math.sin(elv), fz = -Math.sin(az) * Math.cos(elv);
    eye[0] = tgt[0] - fx * cam.d; eye[1] = tgt[1] - fy * cam.d; eye[2] = tgt[2] - fz * cam.d;
    persp(PM, fov * D2R, asp, Math.max(0.3, cam.d * 0.02), 2400, cam.oy); look(VM, eye, tgt); mul(VP, PM, VM);
    fogD = 0.55 / (cam.d + 120);
    lvl = (st.stop && st.stop.name === 'plans' ? 1 : 0.35) * 0.5 + 0.5 * (pi / 3);
    // the monument: the stop's word, placed for that stop (it faces the camera)
    var mstop = st.stop, w = mstop && mstop.word, sp = mstop && SH[mstop.name];
    if (w === 'plan') w = ['10', '25', '50', '100'][plan];
    if (!STILL && !RM && igT < 1.5 && mstop === stops[0]) w = null;
    setWord(w || null, w ? mstop.name : null);
    var place = (sp && sp.mx !== undefined) ? sp : { mx: cam.x + Math.cos(az) * 30, mn: cam.n + Math.sin(az) * 30, mh: cam.d * 0.32, my: 3 };
    var rx = Math.sin(az), rz = Math.cos(az);     // screen-right on the ground
    var on = 0;
    for (var i = 0; i < NM; i++) {
      var i3 = i * 3, tx, ty, tz;
      if (mTgt[i3 + 2] === 1e9) {                    // a word dot: the plane faces the camera
        var u = mTgt[i3], v = mTgt[i3 + 1];
        tx = place.mx + rx * u * place.mh; tz = -place.mn + rz * u * place.mh; ty = place.my + T + v * place.mh;
      } else { tx = mTgt[i3]; ty = mTgt[i3 + 1]; tz = mTgt[i3 + 2]; }
      var go = clock >= mOnT[i] ? 1 : 0, kk = STILL ? 1 : 1 - Math.exp(-dt * mK[i] * go);
      var lift = (go && !STILL) ? Math.sin(clamp((clock - mOnT[i]) / 1.4, 0, 1) * PI) * 2.2 * (mSeed[i] - 0.3) : 0;
      mPos[i3] += (tx - mPos[i3]) * kk; mPos[i3 + 1] += (ty + lift - mPos[i3 + 1]) * kk; mPos[i3 + 2] += (tz - mPos[i3 + 2]) * kk;
      MON[i * 8] = mPos[i3]; MON[i * 8 + 1] = mPos[i3 + 1]; MON[i * 8 + 2] = mPos[i3 + 2];
      var want = mOn[i] && go ? 1 : 0.18; MON[i * 8 + 4] += (want - MON[i * 8 + 4]) * (STILL ? 1 : 1 - Math.exp(-dt * 3));
      MON[i * 8 + 3] = (mOn[i] ? place.mh * 0.05 : 0.14);
      on += mOn[i];
    }
    mono = 1;
    fovNow = fov; updExtras(dt, pi, eye, [fx, fy, fz], [VM[0], VM[4], VM[8]], [VM[1], VM[5], VM[9]]);
    gl.bindBuffer(gl.ARRAY_BUFFER, monV.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, MON);
    if (shock >= 0) { shock += dt / 1.3; if (shock > 1) shock = -1; }

    // ---- draw
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL);
    gl.clearColor(0.016, 0.04, 0.08, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // sky
    gl.depthMask(false); gl.useProgram(P.sky.p);
    var tanY = Math.tan(fov * D2R / 2);
    gl.uniform3f(P.sky.u.uF, fx, fy, fz); gl.uniform3f(P.sky.u.uR, VM[0], VM[4], VM[8]); gl.uniform3f(P.sky.u.uU, VM[1], VM[5], VM[9]);
    gl.uniform2f(P.sky.u.uTan, tanY * asp, tanY); gl.uniform1f(P.sky.u.uOy, -cam.oy);
    gl.uniform3f(P.sky.u.uZen, 0.008, 0.024, 0.055); gl.uniform3f(P.sky.u.uHor, 0.055, 0.12, 0.215); gl.uniform3f(P.sky.u.uFog, 0.043, 0.098, 0.18);
    gl.bindVertexArray(skyV.v); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.depthMask(true);
    // floor
    common(P.floor); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, spTex); gl.uniform1i(P.floor.u.uSP, 0);
    gl.bindVertexArray(floorV.v); gl.drawArrays(gl.TRIANGLES, 0, floorV.n);
    // slab
    common(P.top); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, lmTex); gl.uniform1i(P.top.u.uLM, 1);
    gl.bindVertexArray(topV.v); gl.drawElements(gl.TRIANGLES, topV.n, gl.UNSIGNED_SHORT, 0);
    common(P.side); gl.uniform1f(P.side.u.uTrace, trace);
    gl.bindVertexArray(sideV.v); gl.drawArrays(gl.TRIANGLES, 0, sideV.n);
    common(P.river); gl.uniform1f(P.river.u.uFlow, 0.6 + pi * 0.25);
    gl.bindVertexArray(rivV.v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, rivV.n);
    // light: additive, depth-tested, no depth write
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    common(P.rim); gl.uniform1f(P.rim.u.uTrace, trace);
    gl.bindVertexArray(rimV.v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, rimV.n);
    common(P.ring); gl.uniform1f(P.ring.u.uPulse, pulse); gl.uniform1f(P.ring.u.uShock, Math.max(0, shock));
    gl.bindVertexArray(ringV.v); gl.drawArrays(gl.TRIANGLES, 0, 6);
    var pxs = H * DPR / (2 * Math.tan(fov * D2R / 2));
    common(P.lamp); gl.uniform1f(P.lamp.u.uPx, pxs); gl.uniform1f(P.lamp.u.uMaxPx, 34 * DPR); gl.uniform1f(P.lamp.u.uMono, mono);
    gl.bindVertexArray(lampV.v); gl.drawArrays(gl.POINTS, 0, NLAMP);
    gl.bindVertexArray(monV.v); gl.drawArrays(gl.POINTS, 0, NM);
    if (xV) { gl.bindVertexArray(xV.v); gl.drawArrays(gl.POINTS, 0, NX); }
    if (bV) { gl.bindVertexArray(bV.v); gl.drawArrays(gl.POINTS, 0, NB); }
    common(P.pil); gl.uniform1f(P.pil.u.uH, 3.4 + pi * 1.3); gl.uniform1f(P.pil.u.uW, Math.max(0.12, cam.d * 0.006));
    gl.bindVertexArray(pilV.v); gl.drawArrays(gl.TRIANGLES, 0, pilV.n);
    gl.bindVertexArray(null);
    // pins
    for (var pn = 0; pn < pins.length; pn++) {
      var pp = project(pins[pn].p), el = pins[pn].el;
      if (!pp) { el.style.visibility = 'hidden'; continue; }
      el.style.visibility = ''; el.style.transform = 'translate3d(' + pp[0].toFixed(1) + 'px,' + pp[1].toFixed(1) + 'px,0)';
    }
    if (window.QS.onframe) window.QS.onframe(st, clock);
    if (!booted) { booted = true; document.documentElement.classList.add('gs-on'); }
  }
  var booted = false;

  // ------------------------------------------------------------------ API + boot
  window.QS = {
    plan: function (i) { i = clamp(i | 0, 0, 3); if (i !== plan) { plan = i; shock = 0; } },
    stops: function () { readStops(); measure(); readPins(); },
    shots: SH, places: PL, project: project, onframe: null
  };
  readStops(); readPins();
  addEventListener('resize', function () { W = 0; resize(); measure(); });
  addEventListener('load', measure);
  if (document.fonts && document.fonts.load) document.fonts.load('900 100px Satoshi').then(function () { WORDS = {}; curWord = '#'; }, function () {});
  setTimeout(measure, 600);
  requestAnimationFrame(frame);
})();
