/* Изометрический движок «Сделайте вирусно»: карта клеток, глубина, люди, пути, камера, ночь */
(function () {
  'use strict';
  var TW = 64, TH = 32, R2 = Math.SQRT2;

  function shade(hex, k) {
    var r, g, b;
    if (hex.charAt(0) === '#') { var n = parseInt(hex.slice(1), 16); r = n >> 16; g = (n >> 8) & 255; b = n & 255; }
    else { var m = hex.match(/[d.]+/g) || [0, 0, 0]; r = +m[0]; g = +m[1]; b = +m[2]; }
    if (k >= 0) { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; } else { r *= 1 + k; g *= 1 + k; b *= 1 + k; }
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  }
  function hash(x, y, s) {
    var h = (x * 374761393 + y * 668265263 + (s || 0) * 982451653) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }
  function dot(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  function wrap(text, n) {
    var words = text.split(' '), lines = [], cur = '';
    words.forEach(function (w) { if ((cur + ' ' + w).trim().length > n && cur) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); });
    if (cur) lines.push(cur);
    return lines.slice(0, 4);
  }

  function World(o) {
    var W = this;
    W.o = o; W.cols = o.cols; W.rows = o.rows; W.ext = o.ext || 0; W.top = o.top || 160;
    W.cv = o.canvas; W.ctx = W.cv.getContext('2d'); W.stage = o.stage;
    W.obstacles = []; W.cells = []; W.nav = null;
    W.props = []; W.npcs = []; W.spots = []; W.lights = []; W.bubbles = []; W.edges = {};
    W.player = { x: o.start[0], y: o.start[1], look: o.look, face: 1, flip: 1, walk: 0, path: null, pending: null, moving: false, me: true };
    W.cam = { x: 0, y: 0 }; W.zoom = 1; W.vw = 300; W.vh = 300; W.dpr = 1; W.t = 0;
    W.keys = {}; W.night = false; W.near = null; W.hoverSpot = null; W.tap = null; W.paused = false; W.chatAt = 4;
    var ex = W.ext;
    W.flat = !!o.flat; W.TS = o.ts || 48; W.ZK = o.zk || 0.75; W.ox = 0; W.oy = 0; // сдвиг для частей карты (двор слева, офис справа)
    W.bounds = W.flat ? { x0: -24, x1: (W.cols + ex) * W.TS + 24, y0: -W.top * W.ZK - 24, y1: (W.rows + ex) * W.TS + 24 }
      : { x0: -(W.rows + ex) * TW / 2 - 24, x1: (W.cols + ex) * TW / 2 + 24, y0: -W.top, y1: (W.cols + W.rows + 2 * ex) * TH / 2 + 24 };
  }
  var P = World.prototype;
  P.shade = shade; P.hash = hash; P.rr = rr; P.dot = dot;
  P.iso = function (x, y, z) {
    x += this.ox; y += this.oy;
    if (this._rec) this._rec.push([x, y, z || 0]);
    if (this.flat) return [x * this.TS, y * this.TS - (z || 0) * this.ZK];
    return [(x - y) * TW / 2, (x + y) * TH / 2 - (z || 0)];
  };
  P.rxy = function (r) { return this.flat ? [r * this.TS, r * this.TS * 0.8] : [r * TW / R2, r * TH / R2]; };
  P.lift = function (n, px) { var b = this.iso(n.x, n.y, n.z || 0); return [b[0], b[1] - px]; }; // точка над головой в пикселях спрайта
  P.inb = function (x, y) { return x >= 0 && y >= 0 && x < this.cols && y < this.rows; };
  P.walk = function (x, y) { return this.free(x+.5,y+.5); };
  // Место для ног у стены и небольшой отступ от фактической кромки мебели.
  // Одна геометрия для клавиш, перетаскивания и пути по клику.
  var WALL_PAD = .20, OBJECT_PAD = .07;
  P.footprint = function (x0, y0, x1, y1, wall) {
    var r = wall ? WALL_PAD : OBJECT_PAD;
    var box = [x0 + this.ox - r, y0 + this.oy - r, x1 + this.ox + r, y1 + this.oy + r];
    this.obstacles.push(box);
    this.nav = null;
    for (var y = Math.max(0,Math.floor(box[1])); y < Math.min(this.rows,box[3]); y++) {
      for (var x = Math.max(0,Math.floor(box[0])); x < Math.min(this.cols,box[2]); x++) {
        var k = y*this.cols+x;
        (this.cells[k] || (this.cells[k]=[])).push(box);
      }
    }
  };
  P.block = function (x0, y0, x1, y1) {
    this.footprint(x0, y0, (x1 == null ? x0 : x1)+1, (y1 == null ? y0 : y1)+1);
  };
  P.free = function (x,y) {
    if (x < WALL_PAD || y < WALL_PAD || x > this.cols-WALL_PAD || y > this.rows-WALL_PAD) return false;
    if (this.o.walkArea) {
      var at=this.o.walkArea(x,y);
      if (at[0]!==x || at[1]!==y) return false;
    }
    var boxes = this.cells[Math.floor(y)*this.cols+Math.floor(x)];
    if (!boxes) return true;
    for (var i=0; i<boxes.length; i++) {
      var b=boxes[i];
      if (x>b[0] && x<b[2] && y>b[1] && y<b[3]) return false;
    }
    return true;
  };
  P.clearFloor = P.free;
  P.step = function (cx, cy, dx, dy) { // можно ли шагнуть из клетки в соседнюю, не пройдя сквозь стену
    var E = this.edges;
    if (dx && dy) return this.step(cx, cy, dx, 0) && this.step(cx + dx, cy, 0, dy) && this.step(cx, cy, 0, dy) && this.step(cx, cy + dy, dx, 0);
    if (dx) return !E["v:" + (dx > 0 ? cx + 1 : cx) + ":" + cy];
    return !E["h:" + cx + ":" + (dy > 0 ? cy + 1 : cy)];
  };
  // стена по линии сетки: (x0,y0)-(x1,y1), o: {h, col, top, gaps:[начала пропусков], key}
  P.wall = function (x0, y0, x1, y1, o) {
    var W = this; o = o || {};
    var horiz = y0 === y1, a = horiz ? Math.min(x0, x1) : Math.min(y0, y1), b = horiz ? Math.max(x0, x1) : Math.max(y0, y1);
    var h = o.h || 26, col = o.col || "#EDE6DA", top = o.top || "#FFFFFF", gaps = o.gaps || [];
    for (var u = a; u < b; u++) {
      if (gaps.indexOf(u) >= 0) continue;
      var key = horiz ? "h:" + (u + W.ox) + ":" + (y0 + W.oy) : "v:" + (x0 + W.ox) + ":" + (u + W.oy);
      if (W.edges[key]) continue;
      W.edges[key] = 1;
      if (horiz) W.footprint(u,y0,u+1,y0,true);
      else W.footprint(x0,u,x0,u+1,true);
      (function (u) {
        var th = W.flat ? 0.24 : 0.12, fc = W.flat ? (o.flatCol || '#3A2E2D') : col, tc = W.flat ? (o.flatTop || '#5A4845') : top;
        if (horiz) W.prop(u + 0.5 + y0 + (o.dk || 0), function () { W.box(u, y0 - th / 2, 0, 1, th, h, fc, { top: tc, left: fc, right: shade(fc, -0.14) }); });
        else W.prop(x0 + u + 0.5 + (o.dk || 0), function () { W.box(x0 - th / 2, u, 0, th, 1, h, fc, { top: tc, left: shade(fc, -0.07), right: shade(fc, -0.16) }); });
      })(u);
    }
  };
  P.prop = function (k, fn) {
    var W = this, ox = W.ox, oy = W.oy;
    if (ox || oy) {
      var inner = fn;
      fn = function (c, w) { var a = W.ox, b = W.oy; W.ox = ox; W.oy = oy; try { inner(c, w); } finally { W.ox = a; W.oy = b; } };
      if (k > -100 && k < 1e4) k += ox + oy;
    }
    this.props.push({ k: k, d: fn });
  };
  // вид сверху: глубину считаем по середине следа предмета на полу, один раз прогнав его рисование вхолостую
  var DUMMY = null;
  P.measure = function (it) {
    if (!DUMMY) DUMMY = document.createElement('canvas').getContext('2d');
    var keep = this.ctx, rec = []; this.ctx = DUMMY; this._rec = rec;
    try { it.d(DUMMY, this); } catch (e) {}
    this._rec = null; this.ctx = keep;
    var pts = rec.filter(function (r) { return r[2] === 0; }); if (!pts.length) pts = rec;
    var mn = 1e9, mx = -1e9; pts.forEach(function (r) { if (r[1] < mn) mn = r[1]; if (r[1] > mx) mx = r[1]; });
    it.ay = pts.length ? (mn + mx) / 2 : 0;
    var ts=this.TS;
    it.left = Infinity; it.right = -Infinity;
    rec.forEach(function(p) {
      it.left = Math.min(it.left,p[0]*ts); it.right = Math.max(it.right,p[0]*ts);
    });
  };

  // примитивы рисования в координатах мира
  P.poly = function (pts, fill, stroke, lw) {
    var c = this.ctx; c.beginPath();
    for (var i = 0; i < pts.length; i++) { if (i) c.lineTo(pts[i][0], pts[i][1]); else c.moveTo(pts[i][0], pts[i][1]); }
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1; c.stroke(); }
  };
  P.box = function (x, y, z, w, d, h, col, o) {
    var I = this.iso.bind(this), top = (o && o.top) || shade(col, 0.2), left = (o && o.left) || col, right = (o && o.right) || shade(col, -0.2);
    this.poly([I(x, y + d, z), I(x + w, y + d, z), I(x + w, y + d, z + h), I(x, y + d, z + h)], left);
    this.poly([I(x + w, y, z), I(x + w, y + d, z), I(x + w, y + d, z + h), I(x + w, y, z + h)], right);
    this.poly([I(x, y, z + h), I(x + w, y, z + h), I(x + w, y + d, z + h), I(x, y + d, z + h)], top);
  };
  P.face = function (axis, a0, a1, at, z0, z1, fill) { // прямоугольник на вертикальной грани: axis 'x' — грань y=at, 'y' — грань x=at
    var I = this.iso.bind(this);
    if (axis === 'x') this.poly([I(a0, at, z0), I(a1, at, z0), I(a1, at, z1), I(a0, at, z1)], fill);
    else this.poly([I(at, a0, z0), I(at, a1, z0), I(at, a1, z1), I(at, a0, z1)], fill);
  };
  P.faceText = function (str, x, y, z, axis, font, color, align) { // axis 'x': текст вдоль +x; 'y': вдоль −y (точка x,y — левый край)
    var c = this.ctx, p = this.iso(x, y, z);
    if (this.flat && axis !== 'x') return;
    c.save(); c.transform(1, this.flat ? 0 : (axis === 'x' ? 0.5 : -0.5), 0, 1, p[0], p[1]);
    c.font = font; c.fillStyle = color; c.textAlign = align || 'left'; c.textBaseline = 'middle'; c.fillText(str, 0, 0);
    c.restore();
  };
  P.cyl = function (cx, cy, z, r, h, col, topCol) {
    var c = this.ctx, b = this.iso(cx, cy, z), t = this.iso(cx, cy, z + h), rq = this.rxy(r), rx = rq[0], ry = rq[1];
    var g = c.createLinearGradient(b[0] - rx, 0, b[0] + rx, 0); g.addColorStop(0, shade(col, 0.1)); g.addColorStop(1, shade(col, -0.28));
    c.fillStyle = g; c.beginPath(); c.moveTo(t[0] - rx, t[1]); c.lineTo(t[0] + rx, t[1]); c.lineTo(b[0] + rx, b[1]);
    c.ellipse(b[0], b[1], rx, ry, 0, 0, Math.PI); c.closePath(); c.fill();
    c.fillStyle = topCol || shade(col, 0.2); c.beginPath(); c.ellipse(t[0], t[1], rx, ry, 0, 0, 7); c.fill();
  };
  P.ell = function (cx, cy, z, r, fill, stroke, lw) {
    var c = this.ctx, p = this.iso(cx, cy, z); c.beginPath(); var rq = this.rxy(r); c.ellipse(p[0], p[1], rq[0], rq[1], 0, 0, 7);
    if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1; c.stroke(); }
  };
  P.shadow = function (x, y, r, a) { this.ell(x, y, 0, r, 'rgba(0,0,0,' + (a || 0.16) + ')'); };
  P.dia = function (x, y, w, h, fill) { var I = this.iso.bind(this); this.poly([I(x, y), I(x + w, y), I(x + w, y + h), I(x, y + h)], fill); };

  // человек: X,Y — точка между ступнями в координатах экрана мира
  function hair(c, L, hy, front) {
    if (!L.hair) return;
    c.fillStyle = L.hair; var s = L.style || 'short';
    if (!front) {
      dot(c, 0, hy, 9);
      if (s === 'long') { rr(c, -9, hy, 18, 16, 6); c.fill(); }
      if (s === 'bob') { rr(c, -9.4, hy - 1, 18.8, 10, 5); c.fill(); }
      if (s === 'bun') dot(c, 0, hy - 10, 4.3);
      if (s === 'cap') { c.beginPath(); c.ellipse(-3, hy - 2, 8, 2.4, 0, 0, 7); c.fill(); }
      return;
    }
    if (s === 'cap') { c.beginPath(); c.arc(0, hy - 1, 9.1, Math.PI, 0); c.closePath(); c.fill(); c.beginPath(); c.ellipse(4.5, hy - 1.6, 8.5, 2.4, 0, 0, 7); c.fill(); return; }
    c.beginPath(); c.arc(0, hy, 9.2, Math.PI, Math.PI * 2); c.lineTo(9, hy); c.quadraticCurveTo(3, hy - 5.8, -2, hy - 3.6); c.quadraticCurveTo(-6.5, hy - 1.8, -9, hy + 0.6); c.closePath(); c.fill();
    if (s === 'bun') dot(c, 0, hy - 10.5, 4.4);
    if (s === 'curly') [-7, -3.5, 0, 3.5, 7].forEach(function (dx) { dot(c, dx, hy - 6.5 + Math.abs(dx) * 0.35, 3.5); });
    if (s === 'bob') { rr(c, -9.8, hy - 3, 4, 11, 2); c.fill(); rr(c, 5.8, hy - 3, 4, 11, 2); c.fill(); }
    if (s === 'long') { rr(c, -10, hy - 3, 3.8, 18, 2); c.fill(); rr(c, 6.2, hy - 3, 3.8, 18, 2); c.fill(); }
  }
  P.person = function (c, X, Y, L, st) {
    var pose = st.pose || 'stand', mv = !!st.moving, sw = mv ? Math.sin(st.walk || 0) : 0;
    var bob = mv ? Math.abs(Math.cos(st.walk || 0)) * 1.6 : Math.sin(this.t * 2.2 + (L.seed || 0)) * 0.45;
    c.save(); c.translate(X, Y);
    c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(0, 0, 11, 4.8, 0, 0, 7); c.fill();
    if (st.ring) { c.strokeStyle = 'rgba(123,21,21,.9)'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 0, 14, 6.5, 0, 0, 7); c.stroke(); }
    if (st.flip < 0) c.scale(-1, 1);
    var sit = pose === 'sit', hip = sit ? -12 : -14 - bob, top = hip - 17, hy = top - 8.6, front = st.face !== -1;
    if (front && (L.style === 'long' || L.style === 'bob')) { c.fillStyle = L.hair; rr(c, -9.6, hy - 8, 19.2, L.style === 'long' ? 25 : 16, 8); c.fill(); }
    c.fillStyle = L.pants;
    if (sit) {
      rr(c, -7, hip - 3, 6, 11, 3); c.fill(); rr(c, 1, hip - 3, 6, 11, 3); c.fill();
      c.fillStyle = '#2B2523'; c.beginPath(); c.ellipse(-4, hip + 8.5, 3.6, 2.2, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(4, hip + 8.5, 3.6, 2.2, 0, 0, 7); c.fill();
    } else {
      var l1 = Math.min(0, sw * 2.4), l2 = Math.min(0, -sw * 2.4);
      rr(c, -6, hip, 5, -hip - 1 + l1, 2.5); c.fill(); rr(c, 1, hip, 5, -hip - 1 + l2, 2.5); c.fill();
      c.fillStyle = '#2B2523'; c.beginPath(); c.ellipse(-3.5, -1.5 + l1, 3.7, 2.2, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(3.5, -1.5 + l2, 3.7, 2.2, 0, 0, 7); c.fill();
    }
    var g = c.createLinearGradient(-8, 0, 8, 0); g.addColorStop(0, shade(L.shirt, 0.14)); g.addColorStop(1, shade(L.shirt, -0.16));
    c.fillStyle = g; rr(c, -8, top, 16, 18, 6); c.fill();
    if (front && L.acc === 'badge') { c.fillStyle = '#FFFFFF'; c.fillRect(-6, top + 5, 4.6, 3.2); }
    if (front && L.acc === 'tie') { c.fillStyle = '#B3121A'; c.beginPath(); c.moveTo(-1.6, top + 1); c.lineTo(1.6, top + 1); c.lineTo(1, top + 11); c.lineTo(0, top + 13); c.lineTo(-1, top + 11); c.closePath(); c.fill(); }
    var a = mv ? -sw * 2.6 : 0;
    c.fillStyle = shade(L.shirt, -0.08); rr(c, -11.2, top + 1 + a, 4.3, 12, 2.1); c.fill(); rr(c, 6.9, top + 1 - a, 4.3, 12, 2.1); c.fill();
    c.fillStyle = L.skin; dot(c, -9, top + 13.6 + a, 2.25); dot(c, 9, top + 13.6 - a, 2.25);
    if (st.cup) { c.fillStyle = '#FAF7F2'; c.fillRect(7.4, top + 9.5 - a, 4.6, 5.5); c.fillStyle = '#7B1515'; c.fillRect(7.4, top + 11 - a, 4.6, 1.5); }
    if (st.phone) { c.fillStyle = '#1C1313'; c.fillRect(-3, top + 9, 6, 8); c.fillStyle = '#7FB2FF'; c.fillRect(-2.2, top + 9.8, 4.4, 6.4); }
    c.fillStyle = shade(L.skin, -0.1); c.fillRect(-2.2, top - 2.6, 4.4, 3.6);
    c.fillStyle = L.skin; dot(c, 0, hy, 8.6);
    if (front) {
      c.fillStyle = '#2A1E1A'; dot(c, -3, hy + 1, 1.25); dot(c, 3, hy + 1, 1.25);
      c.fillStyle = 'rgba(255,120,120,.28)'; dot(c, -5.3, hy + 4, 1.9); dot(c, 5.3, hy + 4, 1.9);
      c.strokeStyle = '#7A3B2E'; c.lineWidth = 1.1; c.beginPath(); c.arc(0, hy + 3.4, 2, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
      if (L.acc === 'glasses') {
        c.strokeStyle = '#1C1313'; c.lineWidth = 1.1;
        c.beginPath(); c.arc(-3, hy + 1, 2.7, 0, 7); c.stroke(); c.beginPath(); c.arc(3, hy + 1, 2.7, 0, 7); c.stroke();
        c.beginPath(); c.moveTo(-0.4, hy + 1); c.lineTo(0.4, hy + 1); c.stroke();
      }
    }
    hair(c, L, hy, front);
    if (st.ring && this.o.winter) {
      // У героя красный шарф и шапка с помпоном.
      c.fillStyle='#a81831'; rr(c,-9.5,hy-11,19,9,5); c.fill();
      rr(c,-8,top+1,16,4,2); c.fill();
      c.save();c.translate(-5,top+3);c.rotate(.17+sw*.32);
      rr(c,-2,0,4,11,1);c.fill();c.fillStyle='#ffdaa0';c.fillRect(-2,7,4,1.6);c.restore();
      c.fillStyle='#ffeac5';rr(c,-10,hy-6,20,4,2); c.fill();dot(c,2,hy-13,3.6);
      c.fillStyle='#7e1320';c.fillRect(-1.2,hy-5.6,2.4,3);
    }
    if (L.acc === 'phones') {
      c.strokeStyle = '#1C1313'; c.lineWidth = 2.2; c.beginPath(); c.arc(0, hy, 10.2, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
      c.fillStyle = '#7B1515'; rr(c, -11.8, hy - 2.5, 4.2, 6.5, 2); c.fill(); rr(c, 7.6, hy - 2.5, 4.2, 6.5, 2); c.fill();
    }
    c.restore();
  };

  // Поиск точки на карте и короткого пути по проходам
  P.nearest = function (x, y) {
    for (var r = 1; r < 8; r++) {
      var best = null, bd = 1e9;
      for (var yy = y - r; yy <= y + r; yy++) for (var xx = x - r; xx <= x + r; xx++) {
        if (!this.walk(xx, yy)) continue;
        var d = Math.hypot(xx - x, yy - y); if (d < bd) { bd = d; best = [xx, yy]; }
      }
      if (best) return best;
    }
    return null;
  };
  // Проверка всего отрезка, в том числе касания углов при длинном шаге.
  P.los = function (a,b) {
    var dx=b[0]-a[0], dy=b[1]-a[1];
    var left=Math.min(a[0],b[0]), right=Math.max(a[0],b[0]), top=Math.min(a[1],b[1]), bottom=Math.max(a[1],b[1]);
    for (var i=0;i<this.obstacles.length;i++) {
      var r=this.obstacles[i];
      if (right<=r[0] || left>=r[2] || bottom<=r[1] || top>=r[3]) continue;
      if (!dx || !dy) return false;
      var x1=(r[0]-a[0])/dx, x2=(r[2]-a[0])/dx, y1=(r[1]-a[1])/dy, y2=(r[3]-a[1])/dy;
      if (Math.max(0,Math.min(x1,x2),Math.min(y1,y2)) < Math.min(1,Math.max(x1,x2),Math.max(y1,y2))+1e-8) return false;
    }
    return true;
  };
  // Шаг сетки меньше толщины даже самого тонкого препятствия с отступами.
  // На узкой дорожке между соседними столами остаётся несколько узлов.
  var SCALE=8;
  P.navigation = function () {
    if (this.nav) return this.nav;
    var width=this.cols*SCALE, size=width*this.rows*SCALE;
    var grid=new Uint8Array(size);
    for (var i=0;i<size;i++) grid[i]=this.clearFloor((i%width)/SCALE,Math.floor(i/width)/SCALE);
    this.nav={width:width,grid:grid,parent:new Int32Array(size),queue:new Int32Array(size),source:-1};
    return this.nav;
  };
  P.path = function (sx,sy,tx,ty) {
    var W=this, from=[sx,sy], to=W.o.walkArea ? W.o.walkArea(tx,ty) : [tx,ty];
    if (!W.clearFloor(sx,sy)) return null;
    var exact=W.free(to[0],to[1]);
    if (exact && W.los(from,to)) return [to];
    var nav=W.navigation(), w=nav.width, parent=nav.parent, queue=nav.queue;
    function point(k) { return [(k%w)/SCALE,Math.floor(k/w)/SCALE]; }
    function anchor(at,reachable,visible) {
      var cx=Math.round(at[0]*SCALE), cy=Math.round(at[1]*SCALE);
      var best=-1, distance=Infinity, approach=Infinity;
      for (var rad=0;rad<=4*SCALE;rad++) {
        for (var iy=cy-rad;iy<=cy+rad;iy++) for (var ix=cx-rad;ix<=cx+rad;ix++) {
          if (ix<0 || ix>=w || (Math.abs(ix-cx)!==rad && Math.abs(iy-cy)!==rad)) continue;
          var k=iy*w+ix;
          if (!nav.grid[k] || (reachable && parent[k]===-1)) continue;
          var dx=at[0]*SCALE-ix, dy=at[1]*SCALE-iy, d=dx*dx+dy*dy;
          if (d>distance) continue;
          var near=(sx*SCALE-ix)**2+(sy*SCALE-iy)**2;
          if (d===distance && near>=approach) continue;
          if (!visible || W.los(at,point(k))) { distance=d; approach=near; best=k; }
        }
        if (distance<(rad+.5)*(rad+.5)) break;
      }
      return best;
    }
    var source=anchor(from,false,true);
    if (source<0) return null;
    // Сохраняем дерево путей от последней позиции. Для клика на мебель
    // подбираем ближайшее доступное место со стороны прохода.
    if (nav.source!==source) {
      nav.source=source; parent.fill(-1); parent[source]=source;
      var tail=1, offsets=[1,-1,w,-w]; queue[0]=source;
      for (var head=0;head<tail;head++) {
        var cell=queue[head];
        for (var di=0;di<4;di++) {
          var next=cell+offsets[di];
          if (nav.grid[next] && parent[next]===-1) {parent[next]=cell;queue[tail++]=next;}
        }
      }
    }
    var target=anchor(to,true,exact);
    if (target<0) { exact=false; target=anchor(to,true,false); }
    if (target<0) return null;
    var steps=[point(target)];
    // Поворот находится в общем узле двух отрезков, а не за шаг до него.
    for (var cur=target;cur!==source;cur=parent[cur]) {
      var pivot=parent[cur];
      if (pivot===source || cur-pivot!==pivot-parent[pivot]) steps.push(point(pivot));
    }
    steps.push(from); steps.reverse();
    if (exact) steps.push(to);
    var path=[];
    for (var a=0;a<steps.length-1;) {
      var b=steps.length-1;
      while (b>a && !W.los(steps[a],steps[b])) b--;
      if (b===a) return null;
      path.push(steps[b]); a=b;
    }
    return path;
  };
  P.goTo = function (x, y, spot) {
    this.pan = this.previewPath = null;
    var p = this.player, path = this.path(p.x, p.y, x, y);
    p.path = path; p.pending = path && spot || null;
    if (!path) return false;
    var goal=path[path.length-1];
    this.tap = {x:goal[0],y:goal[1],t:this.t};
    return true;
  };
  P.goSpot = function (s) { return this.goTo(s.x,s.y,s); };
  P.arrive = function (s) { if (s && s.look) { if (this.o.onTalk) this.o.onTalk(s); else this.talk(s); } else if (this.o.onSpot) this.o.onSpot(s); };
  P.goNpc = function (n) {
    var p=this.player;
    if (n.ax!=null) return this.goTo(n.ax,n.ay,n);
    // Подходим к человеку, оставляя место для его спрайта и своего.
    var dx=p.x-n.x,dy=p.y-n.y,d=Math.hypot(dx,dy),best=null,cost=Infinity;
    for (var i=0;i<12;i++) {
      var a=Math.atan2(dy,dx)+i*Math.PI/6, x=n.x+Math.cos(a)*.94, y=n.y+Math.sin(a)*.94;
      var score=Math.hypot(x-p.x,y-p.y);
      if (score<cost && this.clearFloor(x,y) && this.sameRoom(x,y,n.x,n.y)) { cost=score; best=[x,y]; }
    }
    if (d<1.15 && this.sameRoom(p.x,p.y,n.x,n.y)) best=[p.x,p.y];
    return best ? this.goTo(best[0],best[1],n) : this.goTo(n.x,n.y,n);
  };
  P.sameRoom = function (x,y,tx,ty) {
    var cx=Math.floor(x),cy=Math.floor(y),dx=Math.floor(tx)-cx,dy=Math.floor(ty)-cy;
    if (Math.abs(dx)>1 || Math.abs(dy)>1) return false;
    return !(dx || dy) || this.step(cx,cy,dx,dy);
  };
  P.say = function (n, text, ms) {
    this.bubbles = this.bubbles.filter(function (b) { return b.n !== n; });
    this.bubbles.push({ n: n, text: text, until: this.t + (ms || 4200) / 1000 });
  };
  P.talk = function (n) { if (!n.lines || !n.lines.length) return; n.li = ((n.li == null ? -1 : n.li) + 1) % n.lines.length; this.say(n, n.lines[n.li]); };

  // экран ↔ мир
  P.toScreen = function (X, Y) { return [(X - this.cam.x) * this.zoom + this.vw / 2, (Y - this.cam.y) * this.zoom + this.vh / 2]; };
  P.toTile = function (sx, sy) {
    var X = (sx - this.vw / 2) / this.zoom + this.cam.x, Y = (sy - this.vh / 2) / this.zoom + this.cam.y, a = X / (TW / 2), b = Y / (TH / 2);
    if (this.flat) return [X / this.TS, Y / this.TS];
    return [(a + b) / 2, (b - a) / 2];
  };
  P.resize = function () {
    var W = this, r = W.stage.getBoundingClientRect();
    W.vw = Math.max(200, r.width); W.vh = Math.max(W.o.winter?1:200, r.height);
    W.dpr = Math.min(window.devicePixelRatio || 1, 2);
    W.cv.width = Math.round(W.vw * W.dpr); W.cv.height = Math.round(W.vh * W.dpr);
    W.cv.style.width = W.vw + 'px'; W.cv.style.height = W.vh + 'px';
    var b = W.bounds, fit = Math.min(W.vw / (b.x1 - b.x0), W.vh / (b.y1 - b.y0));
    if (W.o.winter) {
      W.zoom = W.baseZoom = Math.max(.45,Math.min(1.75,Math.max(.77,Math.min(1.35,W.vw/980,W.vh/650))*Math.pow(1.2,W.zoomLevel||0)));
      return;
    }
    W.zoom = Math.max(W.o.minZoom || 0.6, Math.min(W.o.maxZoom || 1.1, fit));
  };
  P.bakeGround = function (fn) {
    var W = this, b = W.bounds;
    if (!W.ground) { // один холст земли на всю карту: двор и офис рисуют на него по очереди
      W.gx = b.x0; W.gy = 0; W.gw = b.x1 - b.x0; W.gh = b.y1;
      var gs = W.gw * W.gh > 2.4e6 ? 1.5 : 2;
      var g = document.createElement('canvas'); g.width = Math.ceil(W.gw * gs); g.height = Math.ceil(W.gh * gs);
      W.gctx = g.getContext('2d'); W.gctx.setTransform(gs, 0, 0, gs, -W.gx * gs, 0); W.ground = g;
    }
    var keep = W.ctx; W.ctx = W.gctx; fn(W, W.gctx); W.ctx = keep;
  };

  // Срабатывает и на коротком нажатии между двумя кадрами.
  P.moveBy = function (dx,dy) {
    var p=this.player;
    this.pan=this.previewPath=null;
    p.path=p.pending=null;
    // Даже при низком FPS шаг не перепрыгивает препятствие.
    // Незаблокированная ось продолжает работать вдоль стены.
    var slices=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.05));
    var stepX=dx/slices, stepY=dy/slices;
    for (var i=0;i<slices;i++) {
      if (dx && this.free(p.x+stepX,p.y)) p.x+=stepX;
      if (dy && this.free(p.x,p.y+stepY)) p.y+=stepY;
    }
    if (dx) p.flip=dx>0?1:-1;
    p.face=dy<0?-1:1;
  };
  // ход времени
  P.update = function (dt) {
    var W = this, p = W.player, sp = W.o.winter ? (p.pending ? 8.6 : 6.6) : 3.3, K = W.keys, kx = 0, ky = 0, mx = 0, my = 0;
    if (W.flat) { if (K.up) ky -= 1; if (K.down) ky += 1; if (K.left) kx -= 1; if (K.right) kx += 1; }
    else { if (K.up) { kx -= 1; ky -= 1; } if (K.down) { kx += 1; ky += 1; } if (K.left) { kx -= 1; ky += 1; } if (K.right) { kx += 1; ky -= 1; } }
    var ox=p.x, oy=p.y, arrived=null;
    if ((kx || ky || W.steer) && W.o.blocked && W.o.blocked()) { W.steer=null; W.keys={}; kx=ky=0; }
    if (W.steer && !kx && !ky) {
      var at=W.toScreen(p.x*W.TS,p.y*W.TS);
      var dx=W.steer[0]-at[0], dy=W.steer[1]-at[1]+20*W.zoom;
      var dist=Math.hypot(dx,dy);
      if (dist>8) {
        var step=Math.min(sp*dt,(dist-6)/(W.TS*W.zoom));
        W.moveBy(dx*step/dist,dy*step/dist);
      }
    } else if (kx || ky) {
      var stride=sp*dt/Math.hypot(kx,ky);
      W.moveBy(kx*stride,ky*stride);
    } else if (p.path && !(W.o.blocked && W.o.blocked())) {
      var left=sp*dt;
      while (p.path.length && left>0) {
        var tg=p.path[0], dx=tg[0]-p.x, dy=tg[1]-p.y, d=Math.hypot(dx,dy);
        if (d>left) {p.x+=dx/d*left; p.y+=dy/d*left; break;}
        p.x=tg[0]; p.y=tg[1]; left-=d; p.path.shift();
      }
      if (!p.path.length) { arrived=p.pending; p.path=p.pending=null; }
    }
    mx=p.x-ox; my=p.y-oy; p.moving=!!(mx||my);
    if (p.moving) {
      p.walk+=dt*11;
      var sx=W.flat ? mx : mx-my, sy=W.flat ? my : mx+my;
      if (Math.abs(sx)>1e-4) p.flip=sx>0?1:-1;
      p.face=sy < -1e-4 ? -1 : 1;
    }
    if (arrived) W.arrive(arrived);
    W.npcs.forEach(function (n) {
      if (!n.orbit) return;
      if (n===p.pending || n===W.speaker) {n.moving=false;return;}
      var o = n.orbit, ox = n.x, oy = n.y;
      n.ang = (n.ang || 0) + o.sp * dt;
      n.x = o.cx + Math.cos(n.ang) * o.rx; n.y = o.cy + Math.sin(n.ang) * o.ry;
      var sx2 = W.flat ? n.x - ox : (n.x - ox) - (n.y - oy), sy2 = W.flat ? n.y - oy : (n.x - ox) + (n.y - oy);
      n.flip = sx2 > 0 ? 1 : -1; n.face = sy2 < 0 ? -1 : 1; n.moving = true; n.walk = (n.walk || 0) + dt * 9;
    });
    var near = null, nd = 1e9;
    W.spots.forEach(function (s) { if (s.off) return; var d2 = Math.hypot(p.x - s.x, p.y - s.y); if (d2 < (s.r || 1.25) && d2 < nd && W.sameRoom(p.x,p.y,s.x,s.y)) { nd = d2; near = s; } });
    W.npcs.forEach(function (n) { if (!n.talkable) return; var ax=n.ax==null?n.x:n.ax, ay=n.ay==null?n.y:n.ay;
      var d3=Math.hypot(p.x-ax,p.y-ay);
      if (d3 < (n.ax==null ? 1.45 : .85) && d3 < nd && W.sameRoom(p.x,p.y,ax,ay)) { nd = d3; near = n; } });
    if (near !== W.near) { W.near = near; if (W.o.onNear) W.o.onNear(near); }
    if (W.o.onZone) W.o.onZone(p.x < 24 ? 'client' : p.x < 48 ? 'dvor' : 'agency');
    if (!W.objective) W.chatAt -= dt;
    if (W.chatAt <= 0) {
      W.chatAt = 6 + Math.random() * 6;
      var talkers = W.npcs.filter(function (n) { return n.lines && n.lines.length; });
      if (talkers.length) W.talk(talkers[Math.floor(Math.random() * talkers.length)]);
    }
    W.bubbles = W.bubbles.filter(function (b) { return b.until > W.t; });
    var portrait = W.speaker && W.spaceAbove > 105 && (!W.o.reduced || W.o.portraitOffset);
    if (W.baseZoom) {
      var targetZoom = W.baseZoom * (portrait && !W.o.reduced ? 1.24 : 1);
      W.zoom += (targetZoom-W.zoom)*(1-Math.exp(-dt*6));
    }
    var b = W.bounds, hw = W.vw / 2 / W.zoom, hh = W.vh / 2 / W.zoom, pp = W.iso(p.x, p.y, 0);
    var tx = (b.x1 - b.x0) <= 2 * hw ? (b.x0 + b.x1) / 2 : Math.max(b.x0 + hw, Math.min(b.x1 - hw, pp[0]));
    var ty = (b.y1 - b.y0) <= 2 * hh ? (b.y0 + b.y1) / 2 : Math.max(b.y0 + hh, Math.min(b.y1 - hh, pp[1] - (W.o.winter ? 88 : 20)));
    if (portrait) {
      var voice = W.iso(W.speaker.x,W.speaker.y, W.speaker.z || 0);
      tx = Math.max(b.x0+hw,Math.min(b.x1-hw,voice[0]));
      ty = Math.max(b.y0+hh,Math.min(b.y1-hh,voice[1]-20+(W.vh-W.spaceAbove)/(2*W.zoom)));
    }
    if (portrait && W.o.portraitOffset) {
      var offset = W.o.portraitOffset();
      tx = Math.max(b.x0+hw, voice[0]+offset[0]/W.zoom);
      ty = voice[1]-25+offset[1]/W.zoom;
    }
    if (W.pan) {
      tx = Math.max(b.x0+hw,Math.min(b.x1-hw,W.pan.x));
      ty = hh*2 > b.y1-b.y0 ? (b.y1+b.y0)/2 : Math.max(b.y0+hh,Math.min(b.y1-hh,W.pan.y));
    }
    if(W.o.cameraCue){W.o.cameraCue(dt);W.camInit=true;return;}
    if (W.camInit) { var q = W.o.reduced ? 1 : 1-Math.exp(-dt*(W.pan ? 22 : 6)); W.cam.x += (tx - W.cam.x) * q; W.cam.y += (ty - W.cam.y) * q; }
    else { W.cam.x = tx; W.cam.y = ty; W.camInit = true; }
  };

  P.draw = function () {
    var W = this, c = W.ctx, z = W.zoom, d = W.dpr, p = W.player;
    c.setTransform(d, 0, 0, d, 0, 0); c.fillStyle = W.o.bg || '#5E9B49'; c.fillRect(0, 0, W.vw, W.vh);
    c.setTransform(z * d, 0, 0, z * d, (W.vw / 2 - W.cam.x * z) * d, (W.vh / 2 - W.cam.y * z) * d);
    if (W.ground) c.drawImage(W.ground, W.gx, W.gy, W.gw, W.gh);
    W.spots.forEach(function (s) {
      if (s.off || s.hideRing || W.o.cameraCue) return;
      var q = (W.t * 0.8 + (s.seed || 0)) % 1, hot = s === W.near || s === W.hoverSpot;
      W.ell(s.x, s.y, 0, 0.35 + q * 0.35, null, 'rgba(255,255,255,' + (hot ? 0.9 : 0.55) * (1 - q) + ')', 2);
      W.ell(s.x, s.y, 0, 0.28, hot ? 'rgba(123,21,21,.35)' : 'rgba(255,255,255,.22)');
    });
    var shownPath=p.path || W.previewPath;
    if (W.o.winter && shownPath && shownPath.length) {
      c.save(); c.beginPath();
      var here=W.iso(p.x,p.y);c.moveTo(here[0],here[1]);
      shownPath.forEach(function(point){var next=W.iso(point[0],point[1]);c.lineTo(next[0],next[1]);});
      c.lineCap='round';c.setLineDash([1,12]);
      c.strokeStyle='#5d091ac9';c.lineWidth=8;
      if(!W.o.reduced)c.lineDashOffset=-W.t*18;c.stroke();
      c.strokeStyle='#ffdf93';c.lineWidth=5;
      if(!W.o.reduced)c.lineDashOffset=-W.t*18;c.stroke();c.restore();
    }
    if (W.tap && W.t - W.tap.t < 0.6) { var tq = (W.t - W.tap.t) / 0.6; W.ell(W.tap.x, W.tap.y, 0, 0.2 + tq * 0.3, null, 'rgba(255,255,255,' + (1 - tq) + ')', 2); }
    // Не рисуем мебель в соседних корпусах за пределами камеры.
    var list = [], half = W.vw / (2*z) + 140;
    W.props.forEach(function(it) {
      if (!W.flat) { list.push(it); return; }
      if (it.ay == null) {
        W.measure(it);
        it.layer = { k:it.k <= -100 || it.k >= 1e4 ? it.k : it.ay, d:it.d };
      }
      if (it.left<=it.right && (it.right < W.cam.x-half || it.left > W.cam.x+half)) return;
      list.push(it.layer);
    });
    W.npcs.forEach(function (n) { if (n.pose !== 'hidden') list.push({ k: (W.flat ? n.y : n.x + n.y) + (n.dk || 0), n: n }); });
    // Фигурка на переднем плане остаётся видна за ёлкой и за столами.
    if (p.pose !== 'hidden') list.push({ k: W.flat ? Infinity : p.x + p.y, n: p });
    list.sort(function (a, b) { return a.k - b.k; });
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      if (it.n) { var pp = W.iso(it.n.x, it.n.y, it.n.z || 0); W.person(c, pp[0], pp[1], it.n.look, { walk: it.n.walk, moving: it.n.moving, face: it.n.face, flip: it.n.flip, pose: it.n.pose, ring: it.n.me, cup: it.n.cup, phone: it.n.phone }); }
      else it.d(c, W);
    }
    c.setTransform(d, 0, 0, d, 0, 0);
    if (W.night) {
      c.globalCompositeOperation = 'multiply'; if (W.o.winter) {
        var wash = c.createLinearGradient(0,0,0,W.vh);
        wash.addColorStop(0,'#ad93b0'); wash.addColorStop(.46,'#fbebdf'); wash.addColorStop(1,'#a38bae');
        c.fillStyle = wash;
      } else c.fillStyle = '#6D74A6'; c.fillRect(0, 0, W.vw, W.vh);
      c.globalCompositeOperation = 'lighter';
      if (W.o.winter) c.globalAlpha=.48;
      W.lights.forEach(function (L) {
        var w = W.iso(L[0], L[1], L[2]), s = W.toScreen(w[0], w[1]), r = L[3] * z;
        if (s[0] < -r || s[0] > W.vw + r || s[1] < -r || s[1] > W.vh + r) return;
        var g = c.createRadialGradient(s[0], s[1], 0, s[0], s[1], r);
        g.addColorStop(0, L[4] || 'rgba(255,196,110,.5)'); g.addColorStop(1, 'rgba(255,196,110,0)');
        c.fillStyle = g; c.fillRect(s[0] - r, s[1] - r, 2 * r, 2 * r);
      });
      c.globalAlpha=1; c.globalCompositeOperation = 'source-over';
    }
    if (W.o.winter) {
      var yardLeft = W.toScreen(W.TS*24,0)[0], yardRight = W.toScreen(W.TS*48,0)[0];
      c.save();
      if (!W.o.reduced && yardLeft < W.vw && yardRight > 0) {
        c.beginPath(); c.rect(yardLeft,0,yardRight-yardLeft,W.vh); c.clip();
        for (var flake=0;flake<155;flake++) {
          var layer=hash(flake,7), speed=12+layer*32;
          var x=(hash(flake,1)*W.vw+Math.sin(W.t*.9+flake)*11 - W.cam.x*z*.13 + W.vw*3)%W.vw;
          var y=(hash(flake,4)*W.vh + W.t*speed - W.cam.y*z*.13 + W.vh*3)%W.vh;
          c.fillStyle='rgba(255,251,244,'+(.48+layer*.5)+')';dot(c,x,y,.55+layer*1.7);
        }
      }
      c.restore();
      if(W.o.cameraCue)return;
      var spot = W.iso(p.x,p.y,0), player = W.toScreen(spot[0],spot[1]);
      c.beginPath(); c.ellipse(player[0],player[1],16*z,8*z,0,0,Math.PI*2);
      c.strokeStyle='#fff2cd'; c.lineWidth=2; c.stroke();
      if(!p.moving && !W.speaker && !(W.near && W.near.look)){
        c.save();c.font="600 12px 'Onest Local',sans-serif";c.fillStyle='#5a0818';
        rr(c,player[0]-18,player[1]+11,36,20,10);c.fill();c.fillStyle='#fff5e3';
        c.textAlign='center';c.textBaseline='middle';c.fillText('Вы',player[0],player[1]+21);c.restore();
      }
      var aY = player[1]-z*59-(W.o.reduced?0:Math.sin(W.t*3)*2);
      c.beginPath();c.moveTo(player[0]-7,aY-10);c.lineTo(player[0]+7,aY-10);c.lineTo(player[0],aY);c.closePath();
      c.fillStyle='#a01825'; c.fill();c.stroke();
    }
    if (W.o.winter && !W.speaker) {
      var edge=c.createRadialGradient(W.vw/2,W.vh/2,W.vh*.25,W.vw/2,W.vh/2,Math.hypot(W.vw,W.vh)*.56);
      edge.addColorStop(0,'#24032100');edge.addColorStop(1,'#22041d4d');
      c.fillStyle=edge;c.fillRect(0,0,W.vw,W.vh);
    }
    if (W.speaker) {
      var v = W.iso(W.speaker.tx??W.speaker.x,W.speaker.ty??W.speaker.y,W.speaker.z || 0);
      var focus = W.toScreen(v[0],v[1]-22);
      var lit = c.createRadialGradient(focus[0],focus[1],0,focus[0],focus[1],100*z);
      lit.addColorStop(0,'#3a000000'); lit.addColorStop(.45,'#45121b14');lit.addColorStop(1,'#2605176e');
      c.fillStyle=lit; c.fillRect(0,0,W.vw,W.vh);
      return;
    }
    // Не перекрываем фигурку вывесками, когда она проходит под ними.
    function coversPlayer(x,y,w,h) {
      return player && player[0]+12*z>x && player[0]-12*z<x+w &&
        player[1]+4*z>y && player[1]-54*z<y+h;
    }
    // подписи мест
    var FONT = W.o.winter ? "'Onest Local', sans-serif" : W.o.font || "Onest, 'Segoe UI', sans-serif";
    W.spots.forEach(function (s) {
      if (s.off || s===W.objective) {s.rect=null;return;}
      if (!s.game && s.label && (s === W.near || s === W.hoverSpot || s.mark)) {
        var la = W.iso(s.tx != null ? s.tx : s.x, s.ty != null ? s.ty : s.y, s.tz || 40), ls = W.toScreen(la[0], la[1]);
        c.font = "700 11.5px " + FONT; var lw = c.measureText(s.label).width + (s.mark ? 34 : 18), lx = ls[0] - lw / 2, ly = ls[1] - 30 + Math.sin(W.t * 2.4 + (s.seed || 0) * 5) * 1.5;
        if (coversPlayer(lx,ly,lw,24)) ly=player[1]-64*z-28;
        c.fillStyle = "rgba(0,0,0,.2)"; rr(c, lx + 1, ly + 2, lw, 24, 12); c.fill();
        c.fillStyle = s.mark ? "#F3C969" : "#FAF7F2"; rr(c, lx, ly, lw, 24, 12); c.fill();
        c.fillStyle = "#1C1313"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText((s.mark ? s.mark + "  " : "") + s.label, ls[0], ly + 12.5);
        s.rect = [lx, ly, lw, 30];
        return;
      }
      if (!s.game) { s.rect = null; return; }
      var a = W.iso(s.tx, s.ty, s.tz), sc = W.toScreen(a[0], a[1]), hot = s === W.near || s === W.hoverSpot || !!s.mark;
      c.font = '600 ' + (W.vw < 600 ? 11 : 13) + 'px ' + FONT;
      var label = s.badge ? 'Достижения' : s.game;
      var compact = !hot && (W.vw<550 || W.zoom<.7 || W.objective && !W.objective.offer);
      if(compact){
        c.save();var cy=sc[1]-15;
        c.fillStyle='#650e1f';dot(c,sc[0],cy,15);c.strokeStyle='#ffd599';c.lineWidth=1.5;c.stroke();
        c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffdc95';
        c.fillText(s.badge?'★':'▶',sc[0]+1,cy+1);c.restore();
        s.rect=[sc[0]-18,cy-18,36,36];return;
      }
      var w = c.measureText(label).width + 38, h = 32, x = sc[0] - w / 2, y = sc[1] - h - 9;
      if (!W.o.reduced) y += Math.sin(W.t * 2 + (s.seed || 0) * 6) * 1.6;
      c.save();
      if (coversPlayer(x,y,w,h)) c.globalAlpha=.28;
      c.shadowBlur=10;c.shadowOffsetY=4;c.shadowColor='#23020c55';
      c.fillStyle = hot ? '#fff4e3' : '#640f20'; rr(c, x, y, w, h, 16); c.fill();
      c.shadowColor='transparent'; c.strokeStyle=hot?'#630b1b':'#ffd299';c.lineWidth=1;c.stroke();
      c.beginPath(); c.moveTo(sc[0]-5,y+h-1); c.lineTo(sc[0]+5,y+h-1); c.lineTo(sc[0],y+h+5); c.fill();
      c.fillStyle=hot?'#8b1925':'#ffcd83';c.textAlign='center';c.textBaseline='middle';
      c.fillText(s.badge ? '★' : s.mark ? '?' : '▶',x+15,y+h/2);
      c.fillStyle=hot?'#681324':'#fff6e9'; c.fillText(label,sc[0]+8,y+h/2); c.restore();
      s.rect = [x, y, w, h + 8];
    });
    // маркеры заданий над людьми
    W.npcs.forEach(function (n) {
      if (!n.mark || n===W.objective) { n.pin=null;return; }
      var a = W.lift(n, n.pose === "sit" ? 62 : n.pose === "hidden" ? 44 : 72), sc = W.toScreen(a[0], a[1]), by = sc[1] - 10 + (W.o.reduced ? 0 : Math.sin(W.t * 3 + (n.look && n.look.seed || 0)) * 2);
      if (coversPlayer(sc[0]-13,by-13,26,26)) by=player[1]-78*z-14;
      n.pin = [sc[0],by];
      if (W.o.winter) {
        c.fillStyle='rgba(255,216,138,.36)';
        c.beginPath();c.arc(sc[0],by,W.o.reduced ? 16 : 16+Math.sin(W.t*3)*1.8,0,7);c.fill();
      }
      c.fillStyle = "rgba(0,0,0,.25)"; c.beginPath(); c.arc(sc[0] + 1, by + 2, 11, 0, 7); c.fill();
      c.fillStyle = n.mark === '!' ? '#ffd58c' : '#fff7df'; c.beginPath(); c.arc(sc[0], by, 11, 0, 7); c.fill();
      c.strokeStyle = "#7B1515"; c.lineWidth = 2.5; c.stroke();
      c.fillStyle = "#7B1515"; c.font = "800 14px " + FONT; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(n.mark, sc[0], by + 1);
    });
    if (W.near && W.near.look && W.near.talkable && W.near!==W.objective) {
      var nn = W.near, na = W.lift(nn, nn.pose === "sit" ? 50 : 60), ns = W.toScreen(na[0], na[1]);
      c.font = "700 11px " + FONT; var nw = c.measureText(nn.name || "").width + 16;
      c.fillStyle = "rgba(28,19,19,.85)"; rr(c, ns[0] - nw / 2, ns[1] - (nn.mark ? 46 : 24), nw, 20, 10); c.fill();
      c.fillStyle = "#FFFFFF"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(nn.name || "", ns[0], ns[1] - (nn.mark ? 36 : 14));
    }
    if (W.o.placeOffer) W.o.placeOffer();
    // реплики
    W.bubbles.forEach(function (b) {
      var n = b.n, a = W.lift(n, n.pose === 'sit' ? 48 : n.pose === 'hidden' ? 30 : 58), sc = W.toScreen(a[0], a[1]);
      if (sc[0]<0 || sc[0]>W.vw || sc[1]<0 || sc[1]>W.vh) return;
      var lines = wrap(b.text, 26); c.font = '600 12px ' + FONT;
      var w = Math.max.apply(null, lines.map(function (l) { return c.measureText(l).width; })) + 18, h = lines.length * 15 + 12;
      var x = Math.max(6, Math.min(W.vw - w - 6, sc[0] - w / 2)), y = Math.max(44, sc[1] - h - 12);
      var fade = Math.min(1, (b.until - W.t) * 3);
      c.globalAlpha = fade;
      c.fillStyle = 'rgba(0,0,0,.16)'; rr(c, x + 1, y + 3, w, h, 10); c.fill();
      c.fillStyle = '#FFFFFF'; rr(c, x, y, w, h, 10); c.fill();
      c.beginPath(); c.moveTo(sc[0] - 5, y + h - 0.5); c.lineTo(sc[0] + 5, y + h - 0.5); c.lineTo(sc[0], y + h + 7); c.closePath(); c.fill();
      c.fillStyle = '#261717'; c.textAlign = 'left'; c.textBaseline = 'top';
      lines.forEach(function (l, i) { c.fillText(l, x + 9, y + 7 + i * 15); });
      if (n.name) {
        c.font = '700 10px ' + FONT;
        var nw = c.measureText(n.name).width + 10;
        c.fillStyle = 'rgba(56,12,19,.9)'; rr(c, x + 4, y - 16, nw, 15, 7); c.fill();
        c.fillStyle = '#FAF7F2'; c.fillText(n.name, x + 9, y - 13.5);
      }
      c.globalAlpha = 1;
    });
  };

  // ввод
  P.bind = function () {
    var W = this, cv = W.cv, down = null;
    function pos(e) { var r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    function release() {
      down = W.steer = null;
      cv.style.cursor='default';
    }
    function onHero(q) {
      var hero = W.toScreen(W.player.x*W.TS,W.player.y*W.TS);
      return Math.abs(q[0]-hero[0])<21 && q[1]>hero[1]-57*W.zoom && q[1]<hero[1]+11;
    }
    cv.addEventListener('pointerdown', function (e) {
      if (!e.isPrimary || e.button!==0 || (W.o.blocked && W.o.blocked())) return;
      var q=pos(e);
      down={x:q[0],y:q[1],time:performance.now(),camX:W.cam.x,camY:W.cam.y,hero:W.o.winter && onHero(q),drag:false};
      if (W.o.winter) cv.setPointerCapture(e.pointerId);
    });
    cv.addEventListener('pointercancel',release);
    cv.addEventListener('lostpointercapture',release);
    cv.addEventListener('pointerup', function (e) {
      if (!down || !e.isPrimary) return;
      var q=pos(e), click=!down.drag, held=performance.now()-down.time;
      var swipe=down.drag && down.hero && held<140;
      release();
      if (click || swipe) W.click(q[0],q[1],swipe || e.shiftKey || held>=450);
    });
    cv.addEventListener('pointermove', function (e) {
      var q=pos(e);
      if (W.o.winter && down && e.isPrimary) {
        if (W.o.blocked && W.o.blocked()) { release(); return; }
        var dx=q[0]-down.x, dy=q[1]-down.y;
        if (down.drag || Math.hypot(dx,dy)>(down.hero ? 5 : 12)) {
          down.drag=true;
          W.player.path = W.player.pending = null;
          if (down.hero) { W.pan=null; W.steer=q; }
          else W.pan = {x:down.camX-dx/W.zoom,y:down.camY-dy/W.zoom};
          W.hoverSpot=null;cv.style.cursor='grabbing';return;
        }
      }
      if (e.pointerType !== 'mouse') return;
      W.hoverSpot = W.spotAt(q[0],q[1]);
      cv.style.cursor = W.hoverSpot || W.npcAt(q[0], q[1]) ? 'pointer' :
        W.o.winter && onHero(q) ? 'grab' : 'default';
    });
    var MAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
    window.addEventListener('keydown', function (e) {
      if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || (W.o.blocked && W.o.blocked())) return;
      if (e.target.closest?.('button,a') && (e.code==='Space'||e.code==='Enter')) return;
      var dir=MAP[e.code];
      if (dir) {
        e.preventDefault();
        if (W.o.winter && !e.repeat && !W.keys[dir]) {
          W.moveBy(dir==='left'?-.32:dir==='right' ? .32 : 0,dir==='up'?-.32:dir==='down' ? .32 : 0);
        }
        W.keys[dir]=true;
      }
      if ((e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') && W.near) { e.preventDefault(); W.arrive(W.near); }
    });
    window.addEventListener('keyup', function (e) { if (MAP[e.code]) W.keys[MAP[e.code]] = false; });
    window.addEventListener('blur',function() { W.keys = {}; release(); });
  };
  P.signAt = function (sx,sy) {
    return this.spots.find(function(s) {
      var r=s.rect;
      return r && sx>=r[0] && sx<=r[0]+r[2] && sy>=r[1] && sy<=r[1]+r[3];
    });
  };
  P.spotAt = function (sx, sy) {
    var sign = this.signAt(sx,sy);
    if (sign) return sign;
    var t = this.toTile(sx, sy);
    // Вывеска запускает игру. Подходы, каток и пространство вокруг ёлки
    // остаются доступны для ходьбы, в том числе прямо у самой вывески.
    for (var i = 0; i < this.spots.length; i++) {
      var s = this.spots[i];
      if (s.off || (s.href && this.o.winter)) continue;
      var x = s.hx ?? s.tx ?? s.x, y = s.hy ?? s.ty ?? s.y;
      var r = this.o.winter ? .36 : (s.hr || .6);
      if (Math.hypot(t[0]-x,t[1]-y)<r) return s;
    }
    return null;
  };
  P.npcAt = function (sx, sy) {
    for (var i = 0; i < this.npcs.length; i++) {
      var n = this.npcs[i], a = this.iso(n.x, n.y, n.z || 0), s = this.toScreen(a[0], a[1]), h = (n.pose === 'sit' ? 46 : n.pose === 'hidden' ? 26 : 56) * this.zoom;
      if (n.mark && n.pin && Math.hypot(sx-n.pin[0],sy-n.pin[1]) <= 18) return n;
      if (Math.abs(sx - s[0]) < 13 * this.zoom + 4 && sy < s[1] + 4 && sy > s[1] - h) return n;
    }
    return null;
  };
  P.click = function (sx, sy, walkOnly) {
    if (this.o.blocked && this.o.blocked()) return;
    this.pan = null;
    var t = this.toTile(sx,sy);
    if (walkOnly) { this.goTo(t[0],t[1]); return; }
    var pin = this.npcs.find(function(n) {
      return n.offer && n.pin && Math.hypot(sx-n.pin[0],sy-n.pin[1]) <= 19;
    });
    if (pin) { this.goNpc(pin); return; }
    var sign = this.signAt(sx,sy);
    if (sign) { this.goSpot(sign); return; }
    var n = this.npcAt(sx, sy); if (n) { if (n.talkable) this.goNpc(n); else this.talk(n); return; }
    var s = this.spotAt(sx, sy); if (s) { this.goSpot(s); return; }
    this.goTo(t[0],t[1]);
  };
  P.start = function () {
    var W = this, last = performance.now();
    function f(now) {
      // За разговором карта остаётся живой, но рисовать её в 60 кадров не нужно.
      if (W.o.winter && W.o.blocked() && !W.o.cameraCue && now-last < (W.o.reduced ? 240 : W.speaker ? 28 : 65)) {
        requestAnimationFrame(f);return;
      }
      var dt = Math.min(.12, Math.max(0,(now - last) / 1000)); last = now;
      if (!W.paused) { W.t += dt; W.update(dt); }
      W.draw(); requestAnimationFrame(f);
    }
    requestAnimationFrame(f);
  };

  window.Iso = { World: World, shade: shade, hash: hash, TW: TW, TH: TH };
})();
