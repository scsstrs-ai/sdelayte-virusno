/* Общий зимний двор Челябинска: между заводом «Роса» (слева, выход на x=0, y=16..17) и рекламным агентством (справа, вход на x=23, y=7..8) */
(function () {
  'use strict';
  var K = window.Kit, shade = Iso.shade, hash = Iso.hash;
  window.KVOffice = window.KVOffice || {};
  window.KVOffice.dvor = function (W, F, opt) {
  opt = opt || {}; var EMB = !!opt.embedded, HUB = !!opt.hub;
  var COLS = 24, ROWS = 20;

  // ——— земля: снег и расчищенные дорожки ———
  var GAZ = { x0: 2, y0: 5, x1: 7, y1: 9 }, VER = { x0: 15, y0: 4, x1: 21, y1: 8 }, COURT = { x0: 18, y0: 10, x1: 22, y1: 17 };
  var PATHS = [
    { x0: 11, y0: 3, x1: 13, y1: 9 },
    { x0: 8, y0: 7, x1: 10, y1: 7 },
    { x0: 14, y0: 6, x1: 15, y1: 6 },
    { x0: 15, y0: 11, x1: 17, y1: 13 },
    { x0: 15, y0: 13, x1: 16, y1: 15 },
    { x0: 12, y0: 15, x1: 13, y1: 18 },
    { x0: 12, y0: 18, x1: 17, y1: 18 },
    { x0: 7, y0: 14, x1: 10, y1: 14 }
  ];
  if (EMB || HUB) {
    // сквозные дорожки: к заводу «Роса» (слева, y=16..17) и к рекламному агентству (справа, y=7..8)
    PATHS.push(
      { x0: 0, y0: 16, x1: 11, y1: 17 },
      { x0: 10, y0: 15, x1: 11, y1: 17 },
      { x0: 14, y0: 7, x1: 23, y1: 8 }
    );
  }
  function inR(x, y, r) { return x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1; }
  function bedE(x, y) { var dx = (x + 0.5 - 5) / 3, dy = (y + 0.5 - 14.5) / 2.8; return Math.sqrt(dx * dx + dy * dy); }
  function gtype(x, y) {
    if (EMB || HUB) { if (y >= ROWS) return y === ROWS ? 'walk' : 'road'; if (x < 0 || x >= COLS) return 'none'; }
    if (y < 3) return 'wallband';
    if (inR(x, y, GAZ) || inR(x, y, VER)) return 'deck';
    if (inR(x, y, COURT)) return 'court';
    var e = bedE(x, y); if (e < 0.72) return 'soil'; if (e < 1.12) return 'path';
    if (Math.hypot(x + 0.5 - 12.5, y + 0.5 - 12.5) <= 3.35) return 'path';
    for (var i = 0; i < PATHS.length; i++) if (inR(x, y, PATHS[i])) return 'path';
    return 'snow';
  }
  W.bakeGround(function (W, c) {
    var x, y;
    for (y = 0; y < ROWS + 2; y++) for (x = 0; x < COLS; x++) {
      var t = gtype(x, y), h = hash(x, y);
      if (t === 'none') continue;
      if (t === 'wallband') W.dia(x, y, 1, 1, h < 0.5 ? '#E6EDF5' : '#DCE5F0');
      else if (t === 'snow') W.dia(x, y, 1, 1, ['#F4F7FB', '#EDF2F8', '#E7EEF6'][Math.floor(h * 3)]);
      else if (t === 'path') {
        W.dia(x, y, 1, 1, '#CBBFAE');
        for (var i = 0; i < 2; i++) for (var j = 0; j < 2; j++) W.dia(x + i * 0.5 + 0.035, y + j * 0.5 + 0.035, 0.43, 0.43, ['#EFE8DE', '#E6DDD0', '#F5EFE7'][Math.floor(hash(x * 2 + i, y * 2 + j, 3) * 3)]);
      } else if (t === 'deck') {
        W.dia(x, y, 1, 1, '#8C6240');
        for (var k = 0; k < 4; k++) { var hk = hash(x, y * 4 + k, 5); W.dia(x + 0.01, y + k * 0.25 + 0.02, 0.98, 0.21, hk < 0.33 ? '#B48458' : hk < 0.66 ? '#AA7B50' : '#BE9065'); }
      } else if (t === 'court') W.dia(x, y, 1, 1, '#A9C8D9'); // расчищенный зимний корт
      else if (t === 'soil') W.dia(x, y, 1, 1, '#DFE7F0');
      else if (t === 'walk') { W.dia(x, y, 1, 1, '#C6BFB6'); W.dia(x + 0.04, y + 0.04, 0.92, 0.92, '#DDD6CE'); }
      else W.dia(x, y, 1, 1, '#4C5058');
    }
    // блёстки на снегу и сугробы
    for (y = 3; y < ROWS; y++) for (x = 0; x < COLS; x++) {
      var tt = gtype(x, y);
      if (tt === 'snow' && hash(x, y, 9) < 0.22) {
        var q = W.iso(x + hash(x, y, 10), y + hash(x, y, 11));
        c.fillStyle = 'rgba(255,255,255,.85)'; W.dot(c, q[0], q[1], 2.2);
        c.fillStyle = 'rgba(180,200,224,.35)'; W.dot(c, q[0] + 6, q[1] + 2, 1.8);
      } else if (tt === 'soil') {
        for (var m = 0; m < 4; m++) {
          var f = W.iso(x + 0.12 + hash(x, y, m * 3 + 11) * 0.76, y + 0.12 + hash(x, y, m * 3 + 12) * 0.76);
          c.fillStyle = '#2A5B40'; W.dot(c, f[0], f[1], 3.2);
          c.fillStyle = '#F5F8FC'; W.dot(c, f[0], f[1] - 2.4, 2.2);
        }
      }
    }
    // разметка зимнего корта
    var I = W.iso.bind(W);
    W.poly([I(18.25, 10.25), I(22.75, 10.25), I(22.75, 17.75), I(18.25, 17.75)], null, 'rgba(255,255,255,.9)', 2);
    c.beginPath(); var l0 = I(18.25, 14), l1 = I(22.75, 14); c.moveTo(l0[0], l0[1]); c.lineTo(l1[0], l1[1]); c.stroke();
    W.ell(20.5, 14, 0, 0.8, null, 'rgba(255,255,255,.9)', 2);
    // дорога внизу
    c.strokeStyle = 'rgba(255,255,255,.72)'; c.lineWidth = 2;
    for (x = 0; x < COLS; x++) { var a = I(x + 0.15, ROWS + 1.5), b = I(x + 0.6, ROWS + 1.5); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
  });

  // ——— зимние объекты ———
  function circ(c, p, r, col) { c.fillStyle = col; c.beginPath(); c.arc(p[0], p[1], r, 0, 7); c.fill(); }
  function pine(x, y, s, lights) {
    W.footprint(x-.24*s,y-.24*s,x+.24*s,y+.24*s);
    W.prop(x + y, function (c) {
      var p = W.iso(x, y, 0);
      W.shadow(x + 0.15, y + 0.15, 0.6 * s, 0.14);
      c.fillStyle = '#5D402C'; c.fillRect(p[0] - 3 * s, p[1] - 18 * s, 6 * s, 18 * s);
      for (var i = 0; i < 3; i++) {
        var yb = p[1] - (14 + i * 16) * s, w = (22 - i * 4.8) * s, h = 30 * s;
        W.poly([[p[0] - w, yb], [p[0] + w, yb], [p[0], yb - h]], '#23523B');
        W.poly([[p[0] - w, yb], [p[0], yb - h], [p[0], yb + 2 * s]], '#2E6A4C');
        // шапка снега на лапах
        W.poly([[p[0] - w * 0.62, yb - h * 0.34], [p[0] + w * 0.56, yb - h * 0.36], [p[0], yb - h]], '#F4F8FC');
      }
      if (lights) {
        [[-8, -22], [7, -26], [-5, -42], [5, -48], [0, -64]].forEach(function (o, idx) {
          circ(c, [p[0] + o[0] * s, p[1] + o[1] * s], 2.2 * s, idx % 2 ? '#F3C969' : '#FAF7F2');
        });
      }
    });
  }
  function snowBush(x, y, s) {
    W.footprint(x-.33*s,y-.33*s,x+.33*s,y+.33*s);
    W.prop(x + y, function (c) {
      var p = W.iso(x, y, 0);
      W.shadow(x + 0.1, y + 0.1, 0.44 * s, 0.12);
      [[-7, -9, 9], [7, -9, 9], [0, -15, 10]].forEach(function (b) { circ(c, [p[0] + b[0] * s, p[1] + b[1] * s], b[2] * s, '#2C5C43'); });
      [[-5, -13, 6], [5, -13, 6], [0, -19, 7]].forEach(function (b) { circ(c, [p[0] + b[0] * s, p[1] + b[1] * s], b[2] * s, '#F4F8FC'); });
    });
  }
  function lamp(x, y) {
    W.footprint(x-.09,y-.09,x+.09,y+.09);
    W.lights.push([x, y, 60, 128, 'rgba(255,212,132,.44)']);
    W.prop(x + y, function (c) {
      W.shadow(x, y, 0.18, 0.16);
      W.box(x - 0.04, y - 0.04, 0, 0.08, 0.08, 56, '#342A2B');
      var h = W.iso(x, y, 60);
      c.fillStyle = '#342A2B'; W.rr(c, h[0] - 6.5, h[1] - 10, 13, 4, 2); c.fill();
      circ(c, h, 5.5, '#FFE8A6');
    });
  }
  function bench(x, y, axis) {
    W.prop(x + y, function () {
      var wd = '#9C6B43', mt = '#342A2B';
      if (axis === 'x') {
        W.shadow(x, y + 0.1, 0.75, 0.12);
        W.box(x - 0.85, y - 0.12, 0, 0.07, 0.3, 11, mt); W.box(x + 0.78, y - 0.12, 0, 0.07, 0.3, 11, mt);
        W.box(x - 0.9, y - 0.22, 11, 1.8, 0.07, 22, wd); W.box(x - 0.9, y - 0.15, 11, 1.8, 0.42, 3, '#F4F8FC');
      } else {
        W.shadow(x + 0.1, y, 0.75, 0.12);
        W.box(x - 0.12, y - 0.85, 0, 0.3, 0.07, 11, mt); W.box(x - 0.12, y + 0.78, 0, 0.3, 0.07, 11, mt);
        W.box(x - 0.22, y - 0.9, 11, 0.07, 1.8, 22, wd); W.box(x - 0.15, y - 0.9, 11, 0.42, 1.8, 3, '#F4F8FC');
      }
    });
  }
  function chair(x, y, back) {
    W.prop(x + y, function () {
      var m = '#342A2B', s = '#7B1515';
      W.box(x - 0.17, y - 0.17, 0, 0.05, 0.05, 11, m); W.box(x + 0.12, y - 0.17, 0, 0.05, 0.05, 11, m);
      W.box(x - 0.17, y + 0.12, 0, 0.05, 0.05, 11, m); W.box(x + 0.12, y + 0.12, 0, 0.05, 0.05, 11, m);
      if (back === 'n') W.box(x - 0.19, y - 0.22, 11, 0.38, 0.05, 19, s); else W.box(x - 0.22, y - 0.19, 11, 0.05, 0.38, 19, s);
      W.box(x - 0.19, y - 0.19, 11, 0.38, 0.38, 3, s);
    });
  }
  function uTable(x, y, col) {
    W.footprint(x-.48,y-.48,x+.48,y+.48);
    W.prop(x + y, function (c) {
      W.shadow(x, y, 0.6, 0.12);
      W.cyl(x, y, 0, 0.06, 20, '#4A4F57'); W.cyl(x, y, 20, 0.48, 3, '#EFE8E0', '#FAF7F2');
      W.cyl(x, y, 23, 0.035, 50, '#6B6F76');
      var ap = W.iso(x, y, 92), n = 12, R = W.flat ? 0.85 : 1.05, secs = [];
      for (var i = 0; i < n; i++) { var a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2, am = (a0 + a1) / 2; secs.push({ a0: a0, a1: a1, dep: Math.cos(am) + Math.sin(am), i: i, lit: Math.cos(am - 3.93) }); }
      secs.sort(function (a, b) { return a.dep - b.dep; });
      if (W.flat) c.globalAlpha = 0.55;
      secs.forEach(function (s) {
        W.poly([ap, W.iso(x + Math.cos(s.a0) * R, y + Math.sin(s.a0) * R, 70), W.iso(x + Math.cos(s.a1) * R, y + Math.sin(s.a1) * R, 70)], shade(s.i % 2 ? '#FAF7F2' : col, s.lit * 0.12));
      });
      circ(c, ap, 2.5, '#6B6F76');
      c.globalAlpha = 1;
    });
  }
  function pole(x, y, h) { W.footprint(x-.05,y-.05,x+.05,y+.05); W.prop(x + y, function () { W.box(x - 0.04, y - 0.04, 0, 0.08, 0.08, h, '#5A4634'); }); }
  function garland(a, b, z) {
    W.lights.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z - 8, 95, 'rgba(243,201,105,.35)']);
    W.prop(1e5, function (c) {
      var p0 = W.iso(a[0], a[1], z), p1 = W.iso(b[0], b[1], z), mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2 + 22;
      c.strokeStyle = 'rgba(46,32,30,.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(p0[0], p0[1]); c.quadraticCurveTo(mx, my, p1[0], p1[1]); c.stroke();
      var bulbs = Math.max(9,Math.round(Math.hypot(p1[0]-p0[0],p1[1]-p0[1])/24));
      for (var i = 1; i < bulbs; i++) {
        var t = i / bulbs, x = (1 - t) * (1 - t) * p0[0] + 2 * (1 - t) * t * mx + t * t * p1[0], y = (1 - t) * (1 - t) * p0[1] + 2 * (1 - t) * t * my + t * t * p1[1];
        var intensity = W.o.reduced ? 1 : .75 + .25*Math.sin(W.t*2+i*1.3);
        c.fillStyle='#604130';c.fillRect(x-1.5,y,3,4);
        circ(c,[x,y+6],10*intensity,'rgba(255,165,60,.28)');
        circ(c,[x,y+6],4.8,'#ffa838');
        circ(c,[x,y+6],3.8*intensity,'#fff5d4');
      }
    });
  }
  function fenceBlock(x, y) {
    W.block(x, y);
    W.prop(x + y + 0.5, function () {
      W.box(x + 0.06, y + 0.06, 0, 0.88, 0.88, 12, '#8D493A', { top: '#F4F8FC', left: '#8D493A', right: '#6B3429' });
    });
  }

  // ——— северный край: огни колеса обозрения у Миасса и будка проходной ———
  W.block(0, 0, COLS - 1, 2);
  W.prop(-900, function (c) {
    // фон: зимнее небо и силуэт сосен
    var pL = W.iso(0, 0, 0), pR = W.iso(COLS, 3, 0);
    var g = c.createLinearGradient(0, pL[1] - 110, 0, pR[1]);
    g.addColorStop(0, '#2C2135'); g.addColorStop(0.55, '#4A3142'); g.addColorStop(1, '#7D4D54');
    c.fillStyle = g; c.fillRect(pL[0], pL[1] - 108, pR[0] - pL[0], 112);
    // колесо обозрения у Миасса
    var wc = W.iso(18.5, 0.8, 62), R = 52;
    c.save();
    c.strokeStyle = 'rgba(243,201,105,.55)'; c.lineWidth = 2.5; c.beginPath(); c.arc(wc[0], wc[1], R, 0, 7); c.stroke();
    c.strokeStyle = 'rgba(250,247,242,.28)'; c.lineWidth = 1.2;
    for (var i = 0; i < 12; i++) {
      var ang = i / 12 * Math.PI * 2 + W.t * 0.08;
      var wx = wc[0] + Math.cos(ang) * R, wy = wc[1] + Math.sin(ang) * R;
      c.beginPath(); c.moveTo(wc[0], wc[1]); c.lineTo(wx, wy); c.stroke();
      circ(c, [wx, wy], 3.2, i % 2 ? '#F3C969' : '#FAF7F2');
    }
    c.restore();
    // кирпичная ограда в снегу и вывеска квартала
    W.box(0, 2.2, 0, COLS, 0.75, 22, '#8D493A', { top: '#F4F8FC', left: '#8D493A', right: '#6B3429' });
    W.faceText('ЧЕЛЯБИНСК · КВАРТАЛ У МИАССА', 5.2, 2.96, 11, 'x', '800 9.5px ' + K.FONT, '#F3C969', 'center');
    // тёплая будка проходной (вахта Альберта Михайловича)
    W.box(10.0, 2.1, 0, 3.0, 1.5, 58, '#7B1515', { top: '#F4F8FC', left: '#7B1515', right: '#4D1016' });
    W.face('x', 10.35, 12.65, 3.605, 18, 42, '#FFE6A8');
    W.face('x', 11.48, 11.52, 3.61, 18, 42, '#4D1016');
    W.faceText('ВАХТА', 11.5, 3.61, 50, 'x', '800 8px ' + K.FONT, '#F3C969', 'center');
  });
  W.block(10, 2, 12, 3);
  W.lights.push([11.5, 3.8, 34, 130, 'rgba(255,220,130,.52)']);

  // ——— беседка: «Контент-план» ———
  (function () {
    var x0 = 3.3, y0 = 5.3, x1 = 6.7, y1 = 8.7, H = 62, post = '#FAF7F2', rail = '#E8DED3', roof = '#7B1515';
    W.footprint(x0,y0,x1,y0+.16);
    W.footprint(x0,y0,x0+.16,y1);
    W.footprint(x1-.16,y1-.16,x1,y1);
    W.footprint(4.5,6.6,5.65,7.55);
    W.prop(x0 + y0 + 1, function () {
      W.box(x0, y0, 0, 0.16, 0.16, H, post); W.box(x1 - 0.16, y0, 0, 0.16, 0.16, H, post); W.box(x0, y1 - 0.16, 0, 0.16, 0.16, H, post);
      W.box(x0 + 0.16, y0 + 0.03, 22, x1 - x0 - 0.32, 0.08, 3, rail); W.box(x0 + 0.03, y0 + 0.16, 22, 0.08, y1 - y0 - 0.32, 3, rail);
    });
    chair(4.75, 6.3, 'n');
    W.prop(5.1 + 7.05, function (c) {
      W.cyl(5.1, 7.05, 0, 0.07, 20, '#7A5136');
      W.box(4.5, 6.6, 20, 1.15, 0.95, 3, '#D8B98E');
      W.box(4.7, 6.75, 23, 0.55, 0.38, 1.6, '#C9CED6');
      W.face('x', 4.7, 5.25, 6.75, 24.5, 39, '#B8BEC7');
      var s = W.iso(4.98, 6.749, 32); circ(c, s, 3, '#7B1515');
      W.cyl(5.45, 7.2, 23, 0.08, 6, '#FAF7F2');
    });
    W.prop(x1 + y1 + 0.6, function (c) {
      W.box(x1 - 0.16, y1 - 0.16, 0, 0.16, 0.16, H, post);
      var o = 0.32, I = W.iso.bind(W), A = I((x0 + x1) / 2, (y0 + y1) / 2, H + 42);
      c.globalAlpha = 0.35;
      var c00 = I(x0 - o, y0 - o, H), c10 = I(x1 + o, y0 - o, H), c11 = I(x1 + o, y1 + o, H), c01 = I(x0 - o, y1 + o, H);
      W.poly([A, c00, c10], shade(roof, 0.14)); W.poly([A, c00, c01], shade(roof, 0.06));
      W.poly([A, c01, c11], '#F4F8FC'); W.poly([A, c10, c11], shade(roof, -0.18));
      circ(c, [A[0], A[1] - 3], 4, '#F3C969');
      c.globalAlpha = 1;
    });
  })();

  // ——— зимняя веранда: «Правки» ———
  uTable(16.5, 5.6, '#7B1515'); chair(16.0, 5.1, 'n'); chair(17.05, 5.1, 'n');
  uTable(19.6, 5.8, '#2F5D50'); chair(19.05, 5.2, 'n'); chair(20.1, 5.25, 'n');
  pole(15.1, 4.0, 78); pole(21.9, 4.0, 78); pole(15.1, 9.2, 78); pole(21.9, 9.2, 78);
  garland([15.1, 4.0], [21.9, 9.2], 76); garland([21.9, 4.0], [15.1, 9.2], 76); garland([15.1, 9.2], [21.9, 9.2], 76);

  // ——— большая новогодняя ёлка вместо летнего фонтана ———
  W.footprint(11.35,11.6,13.65,13.75);
  W.lights.push([12.5, 12.5, 52, 165, 'rgba(243,201,105,.52)']);
  W.prop(25.2, function (c) {
    var cx = 12.5, cy = 12.5, p = W.iso(cx, cy, 0);
    W.shadow(cx, cy, 1.9, 0.16);
    // подиум в снегу и подарки
    W.cyl(cx, cy, 0, 1.55, 8, '#6E5A56', '#F4F8FC');
    W.box(cx - 1.15, cy + 0.45, 8, 0.45, 0.4, 12, '#7B1515', { top: '#F3C969' });
    W.box(cx + 0.65, cy + 0.35, 8, 0.5, 0.42, 15, '#F5E2DD', { top: '#7B1515' });
    W.box(cx - 0.15, cy + 0.85, 8, 0.42, 0.38, 10, '#2F5D50', { top: '#F3C969' });
    // Каждый ярус отбрасывает тень. Гирлянда повторяет дугу веток.
    c.save(); c.translate(p[0],p[1]);
    c.fillStyle='#542827';c.fillRect(-8,-40,16,35);
    for (var row = 0; row < 6; row++) {
      var half=69-row*9, baseY=-19-row*21, peak=baseY-50, deep=row%2?'#143935':'#102e30';
      c.fillStyle=deep;
      c.beginPath();c.moveTo(0,peak);
      for (var b=-12;b<=12;b++) {
        var dx=b*half/12, dy=baseY-Math.abs(b)*.57-(b%2?7:0);
        c.lineTo(dx,dy);
      }
      c.closePath();c.fill();
      for (var side=-1;side<=1;side+=2) {
        for (var branch=0;branch<5;branch++){
          var bx=side*half*(1-branch*.17),by=baseY-9+branch;
          W.poly([[0,peak],[bx,by],[bx*.65,by-5],[0,by-6]],side<0?'#226053':'#1c4c42');
          W.poly([[0,peak],[bx*.91,by-5],[bx*.68,by-10],[bx*.59,by-7]],side<0?'#f8f2df':'#bfd2d8');
        }
      }
      for (var light=0;light<9;light++){
        var u=(light-4)/4, lx=u*half*.81, ly=baseY-9-u*u*10;
        var warm=light%3!==1;
        c.fillStyle=warm?'#ffcc69':'#c80e2a';c.beginPath();c.arc(lx,ly,warm?2.1:3.8,0,7);c.fill();
        if (warm) { c.fillStyle='rgba(255,205,94,'+(.25+Math.sin(W.t*2+row+light)*.13)+')';c.beginPath();c.arc(lx,ly,6,0,7);c.fill(); }
        c.fillStyle='#fff8ed';c.fillRect(lx-1,ly-1,1.5,1.5);
      }
    }
    // Семь крупных лампочек загораются по мере выполнения поручений.
    [[0,-133],[-15,-106],[18,-88],[-29,-66],[30,-54],[-41,-33],[5,-29]].forEach(function (pt,i) {
      var on = W.lit > i;
      c.fillStyle = on ? '#fff1bc' : '#962537';
      c.strokeStyle = '#efb264'; c.lineWidth=1.2;
      c.shadowColor = '#ffb335'; c.shadowBlur = on ? 14 : 0;
      c.beginPath(); c.arc(pt[0],pt[1],5,0,Math.PI*2); c.fill(); c.stroke();
      if(on) {
        c.fillStyle='#fff8e1'; c.fillRect(pt[0]-1,pt[1]-10,2,20);c.fillRect(pt[0]-9,pt[1]-1,18,2);
      }
    });
    c.shadowBlur=0;
    c.translate(0,-172);
    var halo=c.createRadialGradient(0,0,0,0,0,43);
    halo.addColorStop(0,'#fff8bc');halo.addColorStop(.38,'#ffb33e9e');halo.addColorStop(1,'#ffb93300');
    c.fillStyle=halo;c.fillRect(-43,-43,86,86);
    c.fillStyle='#fff4ba';c.beginPath();
    for(var ray=0;ray<16;ray++){
      var angle=Math.PI*ray/8,radius=ray%2?4:ray%4?10:18;
      c.lineTo(Math.cos(angle)*radius,Math.sin(angle)*radius);
    }
    c.closePath();c.fill();c.restore();
  });
  W.footprint(9.43,11.6,9.92,13.4); bench(9.65, 12.5, 'y');

  // ——— стенд «Доска достижений» у ёлки ———
  W.footprint(14.9,11.05,16.1,11.25);
  W.lights.push([15.5, 11.4, 52, 95, 'rgba(243,201,105,.45)']);
  W.prop(15.5 + 11.6, function (c) {
    W.box(15.0, 11.15, 0, 0.1, 0.1, 48, '#380C13');
    W.box(15.9, 11.15, 0, 0.1, 0.1, 48, '#380C13');
    W.box(14.9, 11.05, 18, 1.2, 0.14, 34, '#7B1515', { top: '#F4F8FC' });
    W.face('x', 14.98, 16.02, 11.192, 22, 48, '#FAF7F2');
    W.faceText('НАГРАДЫ', 15.5, 11.196, 42, 'x', '800 6.5px ' + K.FONT, '#7B1515', 'center');
    for (var i = 0; i < 3; i++) {
      var g0 = W.iso(15.18 + i * 0.32, 11.2, 30);
      circ(c, g0, 3.6, i === 1 ? '#F3C969' : '#7B1515');
    }
  });

  // клумба с дорожкой: «Змейка согласований»
  W.footprint(8.15,13.2,8.4,13.36);
  W.prop(8.2 + 13.2, function () {
    W.box(8.25, 13.25, 0, 0.08, 0.08, 34, '#5A4634');
    W.box(7.75, 13.2, 30, 1.0, 0.1, 16, '#FAF7F2');
    W.faceText('Согласования →', 8.25, 13.31, 38, 'x', '700 7px ' + K.FONT, '#7B1515', 'center');
  });
  snowBush(5, 14.5, 1.05);

  // зимний корт: «Три KPI в ряд»
  W.footprint(17.55,13.55,17.75,13.7); W.footprint(17.4,15.35,17.9,15.57);
  W.prop(17.7 + 14.5, function () {
    W.box(17.6, 13.55, 0, 0.12, 0.12, 34, '#555B63'); W.box(17.6, 15.35, 0, 0.12, 0.12, 34, '#555B63');
    W.box(17.15, 15.45, 34, 1.0, 0.12, 38, '#261717');
    W.faceText('KPI  Q4', 17.24, 15.575, 54, 'x', '800 10px ' + K.FONT, '#F3C969');
  });

  // кофейня «Воронка» (зимний режим)
  W.footprint(13.1,16.1,15.9,17.9);
  W.lights.push([14.5, 18, 36, 135, 'rgba(255,212,132,.48)']);
  W.prop(14.5 + 17, function () {
    var x = 13.1, y = 16.1, w = 2.8, d = 1.8, H = 66, body = '#24523A';
    W.shadow(x + w / 2, y + d / 2, 1.9, 0.14);
    W.box(x, y, 0, w, d, H, body, { top: '#F4F8FC' });
    W.face('x', x + 0.3, x + 2.5, y + d + 0.002, 24, 54, '#FFE3A3');
    W.box(x + 0.2, y + d, 21, 2.4, 0.35, 4, '#D9CBB5');
    W.cyl(x + 0.7, y + d + 0.18, 25, 0.07, 6, '#FAF7F2'); W.cyl(x + 1.0, y + d + 0.18, 25, 0.07, 6, '#FAF7F2');
    for (var i = 0; i < 7; i++) {
      var a = x + i * w / 7, b = a + w / 7;
      W.poly([W.iso(a, y + d, H - 4), W.iso(b, y + d, H - 4), W.iso(b, y + d + 0.6, H - 18), W.iso(a, y + d + 0.6, H - 18)], i % 2 ? '#FAF7F2' : '#7B1515');
    }
    W.box(x + 0.35, y + 0.75, H, 2.1, 0.22, 22, '#380C13');
    W.faceText('ВОРОНКА', x + 0.58, y + 0.975, H + 11, 'x', '800 12px ' + K.FONT, '#F3C969');
  });
  uTable(17.5, 18.45, '#F3C969'); chair(17.5, 17.9, 'n');

  // лавочка отдыха (Тёма греется в пледе)
  W.footprint(2,17.78,3.8,18.27);
  bench(2.9, 18.0, 'x');
  W.prop(3 + 18.12, function (c) {
    var bl = W.iso(3.0, 18.0, 15);
    c.fillStyle = '#7B1515'; c.beginPath(); c.ellipse(bl[0], bl[1], 19, 8, 0.2, 0, 7); c.fill();
    var hd = W.iso(2.45, 18.0, 18); circ(c, hd, 6.5, '#F1C9A5');
    c.fillStyle = '#380C13'; c.beginPath(); c.arc(hd[0], hd[1] - 1, 7, Math.PI, Math.PI * 2); c.fill();
  });

  // уральские сосны в снегу и фонари
  pine(1.2, 4.3, 1.0, true); pine(8.5, 4.4, 0.9); pine(22.7, 4.6, 0.95, true);
  pine(1.3, 9.8, 0.9); pine(1.7, 18.2, 0.85); pine(4.3, 18.4, 0.8); pine(8.7, 18.5, 0.95);
  pine(10.8, 18.6, 0.78); pine(22.9, 18.7, 1.0, true); pine(22.8, 13.6, 0.92);
  snowBush(9.4, 10.3, 0.85); snowBush(7.6, 10.6, 0.8); snowBush(0.9, 14.3, 0.85); snowBush(17.4, 9.6, 0.85); snowBush(20.2, 18.6, 0.9);
  lamp(10.4, 5.2); lamp(14.6, 5.3); lamp(10.35, 9.7); lamp(15.2, 10.4); lamp(9.4, 15.6); lamp(16.7, 16.8);

  // Гирлянды над дорожками крепятся к соседним фонарям.
  garland([1,8.15],[10.35,9.7],60);
  garland([15.2,10.4],[23.2,9.15],60);
  garland([1,17.8],[9.4,15.6],60);
  garland([16.7,16.8],[23.2,18.1],60);

  // периметр кластера с открытыми проходами в оба корпуса!
  for (var hy = 3; hy < ROWS; hy++) {
    // слева открыты y=16..17 (двери бьюти-завода «Роса»)
    if (!(HUB && (hy === 16 || hy === 17))) fenceBlock(0, hy);
    // справа открыты y=7..8 (двери рекламного агентства)
    if (!(HUB && (hy === 7 || hy === 8))) fenceBlock(COLS - 1, hy);
  }
  for (var hx = 1; hx < COLS - 1; hx++) fenceBlock(hx, ROWS - 1);

  // ——— жители двора ———
  var npcList = [
    { id: 'albert', name: 'Альберт Михайлович', role: 'хранитель проходной', x: 11.5, y: 4.35, ax: 11.5, ay: 5.35, pose: 'stand', face: 1, flip: 1,
      look: { shirt: '#7B1515', pants: '#342A2B', skin: '#F3CDB4', hair: '#E8E6E1', style: 'short', acc: 'glasses', seed: 9 },
      lines: ["Карамельку? В левом кармане лимонные. В правом тоже, но те на январь.", "С Миасса тянет. Застегни куртку, я подожду.", "Вон в том окне опять свет. Схожу напомню, что уже можно домой."] },
    { id: 'ksusha', name: 'Ксюша', role: 'SMM-редактор', ax: 6.5, ay: 6.5, x: 4.75, y: 6.3, pose: 'sit', dk: 0.01, face: 1, flip: 1,
      look: { shirt: '#8E446B', pants: '#3A3F55', skin: '#F5D0B5', hair: '#C0612B', style: 'bob', acc: 'glasses', seed: 1 },
      lines: ["Нарезала контент на неделю и огурцы на салат. Теперь главное ничего не перепутать.", "Мама под каждым нашим постом пишет «Красавица». Даже под фото крема.", "Хочу на каникулах хоть раз выложить ноги на диван."] },
    { id: 'dima', name: 'Дима', role: 'таргетолог', x: 19.05, y: 5.2, pose: 'sit', dk: 0.01, face: 1, flip: 1, phone: true,
      look: { shirt: '#2F5BD3', pants: '#2B2F3A', skin: '#E8B894', hair: '#1E1A18', style: 'cap', seed: 2 },
      lines: ["На льду я играю в защите. В основном защищаю колени.", "Хорошо на катке. Сразу видно, кто откуда пришёл и где упал.", "Если шайба опять прилетит в сугроб, весной заберём."] },
    { id: 'sveta', name: 'Света', role: 'дизайнер', x: 20.1, y: 5.25, pose: 'sit', dk: 0.01, face: 1, flip: -1,
      look: { shirt: '#F3C969', pants: '#5B6B80', skin: '#F6D7C3', hair: '#E8C36A', style: 'long', seed: 3 },
      lines: ["Нарисовала сто снежинок. На улице посмотрела — у них всё по-другому.", "Кто повесил шарик на ёлку по центру? Дайте обниму.", "На каникулах открываю только мандарины. И то через один."] },
    { id: 'oleg', name: 'Олег', role: 'менеджер по продажам', x: 15.2, y: 18.55, pose: 'stand', face: -1, flip: 1,
      look: { shirt: '#FFFFFF', pants: '#1F2937', skin: '#EBC2A0', hair: '#6B4A32', style: 'short', acc: 'tie', seed: 4 },
      lines: ["Я сейчас вне сети. Скажи, если будет видно из окна.", "Взял раф на двоих. Второй пока не знает. Будешь?", "Нашёл подарок человеку, у которого всё есть. Батарейки."] },
    { id: 'tamara', name: 'Тамара Ивановна', role: 'бухгалтер', ax: 16.5, ay: 17.5, x: 17.5, y: 17.9, pose: 'sit', dk: 0.01, face: 1, flip: 1, cup: true,
      look: { shirt: '#7B1515', pants: '#3B2F3F', skin: '#F3CDB4', hair: '#B9A27E', style: 'bun', acc: 'glasses', seed: 5 },
      lines: ["Термос маленький, а чаю в нём на весь двор. Проверено в декабре.", "Кто потерял одну варежку, подойдите ко мне. Если вторую тоже — свяжу.", "Смотри, как в шарике вся ёлка помещается. И мы с тобой по краям."] },
    { id: 'lesha', name: 'Лёша', role: 'контент-мейкер', x: 7.7, y: 14.5, pose: 'stand', face: 1, flip: 1, orbit: { cx: 5, cy: 14.5, rx: 2.78, ry: 2.5, sp: 0.3 },
      look: { shirt: '#2F5D50', pants: '#33363D', skin: '#F0C8A8', hair: '#2A211C', style: 'curly', acc: 'phones', seed: 6 },
      lines: ["Мне сказали снять круговой обзор. Я на всякий случай пошёл на второй круг.", "Счётчик шагов прислал поздравление первым.", "На набережной сейчас такой свет! Жаль, руки в варежках."] },
    { id: 'tema', name: 'Тёма', role: 'стажёр', ax: 2.5, ay: 17.1, x: 2.7, y: 18, z: 4, pose: 'hidden',
      look: { shirt: '#5B8DEF', pants: '#33363D', skin: '#F1C9A5', hair: '#5B3A29', style: 'short', seed: 7 },
      lines: ["Я на минутку закрыл глаза. Сколько сейчас декабря?", "Во сне все комментарии начинались со «спасибо».", "Можно я ещё пять минут побуду сугробом?"] }
  ];

  // ——— интерактивные места во дворе ———
  var spotList = [
    { id: 'board_ach', place: 'У\u00A0ёлки', game: 'Доска достижений', x: 15.5, y: 12.15, tx: 15.5, ty: 11.2, tz: 56, hx: 15.5, hy: 11.2, hr: 1.2, seed: 0.15, badge: '★',
      text: 'Все 18\u00A0значков, очки квестов и\u00A0гайд от\u00A0«Сестёр».' },
    { id: 'kontent-plan', place: 'Беседка', game: 'Контент-план', x: 7.35, y: 7.2, tx: 5, ty: 7, tz: 172, hx: 5, hy: 7, hr: 1.9, seed: 0.3, href: '../kontent-plan/',
      text: 'Распределите посты по дням недели. Заполните строку или столбец, чтобы освободить место. За 31 декабря получите двойной охват.' },
    { id: 'pravki', place: 'Зимняя веранда', game: 'Правки', x: 16.5, y: 7.05, tx: 16.5, ty: 5.6, tz: 104, hx: 16.5, hy: 5.6, hr: 1.2, seed: 0.5, href: '../pravki/',
      text: 'Помогите Свете разобрать правки. В лотке семь мест. Три одинаковые карточки исчезают вместе.' },
    { id: 'kpi', place: 'Зимний корт', game: 'Три KPI в\u00A0ряд', x: 16.45, y: 14.5, tx: 17.7, ty: 14.5, tz: 86, hx: 17.7, hy: 14.5, hr: 1.3, seed: 0.7, href: '../kpi/',
      text: 'Собирайте одинаковые фишки по три в ряд. Успеете выполнить план до последнего хода?' },
    { id: 'soglasovanie', place: 'У\u00A0клумбы', game: 'Змейка согласований', x: 8.6, y: 14.5, tx: 5, ty: 14.5, tz: 44, hx: 5, hy: 14.5, hr: 2.0, seed: 0.2, href: '../soglasovanie/',
      text: 'Проведите новогодний макет через отделы и\u00A0не\u00A0наступите на\u00A0свой хвост.' },
    { id: 'kommentarii', place: 'У\u00A0большой ёлки', game: 'Комментарии', x: 10.6, y: 12.5, tx: 12.5, ty: 13.8, tz: 15, hx: 12.5, hy: 12.5, hr: 1.7, seed: 0.9, href: '../kommentarii/',
      text: 'Под постом «Росы» снова продают гаражи. Откройте отзывы покупателей и спрячьте спам.' },
    { id: 'voronka', place: 'Кофейня «Воронка»', game: 'Воронка', x: 14.5, y: 18.6, tx: 14.5, ty: 17, tz: 104, hx: 14.5, hy: 17, hr: 1.6, seed: 0.4, href: '../voronka/',
      text: 'Соединяйте одинаковые шары. Из двух показов получится клик. Сможете дойти до постоянного клиента?' }
  ];
  var npcs = {}, spots = {};
  npcList.forEach(function (n) { npcs[n.id] = n; });
  spotList.forEach(function (sp) { spots[sp.id] = sp; });
  W.night = false; // красивый светлый морозный вечер с тёплой подсветкой гирлянд
  return { npcs: npcs, spots: spots, start: [12.5, 15.2], bg: '#CFDCE8', lights: [], defaults: {},
    look: { shirt: '#7B1515', pants: '#2B2523', skin: '#F2C7A5', hair: '#3B2A20', style: 'short', acc: 'badge' } };
  };
})();
