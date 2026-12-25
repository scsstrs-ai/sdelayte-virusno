/* Единый квестовый движок «Сделайте вирусно: до курантов» (карта 72x20: Роса · Двор · Сёстры).
   Поддерживает: 10 узлов решений с очками (+10 / +4 с риском / мгновенный провал с откатом −5),
   пятиуровневую прокачку на обеих сторонах, совет Альберта Михайловича на вахте, пасхалки и Доску достижений. */
(function () {
  'use strict';
  var K = window.Kit;
  var KV = window.KV = { quests: {}, sides: {} };
  var GRADES = ['Стажёр', 'Джуниор', 'Мидл', 'Сеньор', 'Лид'];
  var CFG = [
    null,
    { nerves: 95, ping: 48, hint: 2, cost: 3 },
    { nerves: 88, ping: 40, hint: 1, cost: 4 },
    { nerves: 82, ping: 34, hint: 1, cost: 4 },
    { nerves: 75, ping: 28, hint: 1, cost: 5 },
    { nerves: 70, ping: 24, hint: 0, cost: 5 }
  ];
  var BURNOUT = { stamp: 'Больничный', title: 'Нервы кончились', text: 'Телефон выключен, ноутбук закрыт. Задания подождут, а\u00A0вы отдохните с\u00A0мандаринами и\u00A0начните квест заново.' };
  var MEME_SPOTS = ['c_pc', 'c_printer', 'c_calendar', 'c_screen', 'c_coat', 'c_codes', 'a_pc', 'a_board', 'a_screen', 'a_gong', 'a_awards', 'a_flip', 'a_dog', 'a_gpu', 'a_chart', 'a_ledger', 'a_booth'];
  KV.GRADES = GRADES; KV.CFG = CFG;
  KV.quest = function (q) { KV.quests[q.id] = q; };
  KV.side = function (id, o) { o.id = id; KV.sides[id] = o; };

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function initials(n) { return String(n).split(/\s+/).map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase(); }
  function mmss(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  KV.boot = function (opts) {
    opts = opts || {};
    var qs = new URLSearchParams(location.search);
    var sideId = opts.side || qs.get('side') || 'dvor';
    var side = KV.sides[sideId] || KV.sides.dvor;
    var qid = qs.get('q');
    if (!qid && side.free) { var act = K.get('kv:active:dvor', null); if (act && K.get('kv:run:dvor:' + act, null)) qid = act; }
    var Q = qid && KV.quests[qid] ? KV.quests[qid] : null;
    if (Q && Q.side !== 'dvor') side = KV.sides[Q.side];

    var prog = {
      client: K.get('kv:prog:client', { done: {}, grade: 1 }),
      agency: K.get('kv:prog:agency', { done: {}, grade: 1 }),
      dvor: K.get('kv:prog:dvor', { done: {}, grade: 1 })
    };
    function progOf(s) { return prog[s] || prog.dvor; }
    function saveProg(s) { K.set('kv:prog:' + s, prog[s]); }
    function isFree() { return !!(side.free || (Q && Q.side === 'dvor')); }
    var YQ = KV.sides.dvor ? KV.sides.dvor.quests : [];
    var stage = document.getElementById('stage'), cv = document.getElementById('cv'), actBtn = document.getElementById('act');

    // ——— единая карта 72×20: Роса (0,1) · Двор (24,0) · Сёстры (48,1) ———
    var W = new Iso.World({
      canvas: cv, stage: stage, cols: 72, rows: 20, ext: 2, top: 130, start: [36.5, 15.2], flat: true, ts: 44, zk: 0.72,
      minZoom: window.innerWidth > 700 ? 0.88 : 0.56, maxZoom: 1.2, font: K.FONT,
      blocked: function () { return dlgOpen || K.cardOpen() || K.bossOn(); },
      onNear: function (s) {
        if (!s || dlgOpen) { actBtn.hidden = true; return; }
        actBtn.hidden = false;
        actBtn.innerHTML = '<kbd>E</kbd>' + (s.look ? 'Поговорить: ' + esc(s.name) : s.id === 'board_ach' ? 'Доска достижений' : s.href ? 'Играть: ' + esc(s.game) : esc(s.label || s.game || ''));
      },
      onTalk: onTalk, onSpot: onSpot
    });
    var F = window.KVF(W);

    function shiftObj(o, ox, oy) {
      ['x', 'ax', 'tx', 'hx'].forEach(function (k) { if (o[k] != null) o[k] += ox; });
      ['y', 'ay', 'ty', 'hy'].forEach(function (k) { if (o[k] != null) o[k] += oy; });
      if (o.orbit) { o.orbit.cx += ox; o.orbit.cy += oy; }
    }
    function shiftLights(from, ox, oy) {
      for (var i = from; i < W.lights.length; i++) W.lights[i] = [W.lights[i][0] + ox, W.lights[i][1] + oy].concat(W.lights[i].slice(2));
    }

    var nl0 = W.lights.length;
    W.ox = 0; W.oy = 1;
    var client = window.KVOffice.client(W, F);
    shiftLights(nl0, 0, 1);

    var nl1 = W.lights.length;
    W.ox = 24; W.oy = 0;
    var yard = window.KVOffice.dvor(W, F, { embedded: true, hub: true });
    shiftLights(nl1, 24, 0);

    var nl2 = W.lights.length;
    W.ox = 48; W.oy = 1;
    var agency = window.KVOffice.agency(W, F);
    shiftLights(nl2, 48, 1);

    W.ox = 0; W.oy = 0;
    // блокируем пустые полосы над/под корпусами
    W.block(0, 0, 23, 0); W.block(0, 19, 23, 19);
    W.block(48, 0, 71, 0); W.block(48, 19, 71, 19);

    Object.keys(client.npcs).forEach(function (k) { shiftObj(client.npcs[k], 0, 1); });
    Object.keys(client.spots).forEach(function (k) { shiftObj(client.spots[k], 0, 1); });
    Object.keys(yard.npcs).forEach(function (k) { shiftObj(yard.npcs[k], 24, 0); });
    Object.keys(yard.spots).forEach(function (k) { shiftObj(yard.spots[k], 24, 0); });
    Object.keys(agency.npcs).forEach(function (k) { shiftObj(agency.npcs[k], 48, 1); });
    Object.keys(agency.spots).forEach(function (k) { shiftObj(agency.spots[k], 48, 1); });

    var allNpcs = Object.assign({}, yard.npcs, client.npcs, agency.npcs);
    var allSpots = Object.assign({}, yard.spots, client.spots, agency.spots);
    var allDefaults = Object.assign({}, yard.defaults, client.defaults, agency.defaults);
    var office = { npcs: allNpcs, spots: allSpots, defaults: allDefaults };

    W.o.bg = '#CFDCE8';
    W.night = false;
    var startPos = side.id === 'client' ? [2.2, 12.6] : side.id === 'agency' ? [55.2, 7.6] : [36.5, 15.2];
    if (Q && Q.startPos) startPos = Q.startPos;
    W.player.look = (side.id === 'agency' ? agency.look : client.look);
    W.player.x = startPos[0]; W.player.y = startPos[1];
    (client.lights || []).forEach(function (L) { W.lights.push([L[0], L[1] + 1].concat(L.slice(2))); });
    (agency.lights || []).forEach(function (L) { W.lights.push([L[0] + 48, L[1] + 1].concat(L.slice(2))); });
    W.spots = Object.keys(allSpots).map(function (k) { return allSpots[k]; });
    Object.keys(allNpcs).forEach(function (k) { allNpcs[k].talkable = true; });

    // ——— состояние прохождения ———
    var runKey = Q ? 'kv:run:' + Q.side + ':' + Q.id : null, run = null;
    function maxScore() { return (Q && (Q.totalDecisions || 10) * 10) || 100; }
    function freshRun() {
      var c = CFG[Q.grade] || CFG[1], m = {};
      if (Q.meters) Object.keys(Q.meters).forEach(function (k) { m[k] = Q.meters[k].v; });
      return {
        f: { keep: Object.assign({}, progOf(Q.side).keep || {}), _t0: Date.now() },
        nerves: Q.nerves || c.nerves, meters: m, items: [],
        score: 0, decisions: 0, risks: 0, lastSnap: null,
        started: false, over: false, pt: 0, left: Q.timer ? Q.timer.sec : 0, cool: -99
      };
    }
    function save() { if (run && !run.over && runKey) K.set(runKey, run); }

    // ——— интерфейс ———
    var log = el('div', 'kv-log' + (window.innerWidth < 600 ? ' min' : '')); log.hidden = true; stage.appendChild(log);
    log.addEventListener('click', function () { log.classList.toggle('min'); });
    var dlg = el('div', 'kv-dlg'); dlg.hidden = true; stage.appendChild(dlg);
    var dlgOpen = false, curPick = null, curCount = 0, quiz = null, curNodeId = null;

    function who(id) {
      if (id === 'me') {
        var hName = (Q && Q.side === 'agency') || side.id === 'agency' ? 'Женя' : 'Саша';
        return { name: hName, role: Q && !isFree() ? 'вы, ' + GRADES[Q.grade - 1].toLowerCase() : 'вы', color: '#7B1515' };
      }
      if (id === 'phone') return { name: 'Телефон', role: 'сообщение', color: '#261717' };
      var n = allNpcs[id];
      if (n) return { name: n.name, role: n.role, color: !n.look || n.look.shirt === '#FFFFFF' ? '#5B6B80' : n.look.shirt };
      var sp = allSpots[id];
      if (sp) return { name: sp.label || sp.game || id, role: 'объект', color: '#6E5A56' };
      return (Q && Q.people && Q.people[id]) || { name: id, role: '', color: '#5B6B80' };
    }
    function render(w, text, choices, onPick) {
      dlg.innerHTML = '<div class="kv-ava" style="background:' + w.color + '">' + esc(initials(w.name)) + '</div>' +
        '<div class="kv-who"><b>' + esc(w.name) + '</b><span>' + esc(w.role || '') + '</span></div>' +
        '<div class="kv-text">' + esc(text) + '</div><div class="kv-ch"></div>';
      var box = dlg.querySelector('.kv-ch');
      choices.forEach(function (c, i) {
        var b = el('button', null, '<i>' + (i + 1) + '</i><span>' + esc(c.t) + (c.note ? '<small>' + esc(c.note) + '</small>' : '') + '</span>');
        b.type = 'button'; b.addEventListener('click', function () { onPick(i); }); box.appendChild(b);
      });
      dlg.hidden = false; dlgOpen = true; curPick = onPick; curCount = choices.length;
      W.keys = {}; actBtn.hidden = true; W.player.path = null;
      dlg.scrollTop = 0;
    }
    function close() { dlg.hidden = true; dlgOpen = false; curPick = null; quiz = null; curNodeId = null; update(); if (W.near && W.o.onNear) W.o.onNear(W.near); }
    function say(id, text) { render(who(id), text, [{ t: 'Понятно' }], close); }

    function showNode(id) {
      var n = Q && Q.nodes && Q.nodes[id];
      if (!n) { close(); return; }
      curNodeId = id;
      if (n.type === 'quiz') { startQuiz(n); return; }
      var text = typeof n.text === 'function' ? n.text(run.f, api) : n.text;
      var all = n.choices || [], list = [];
      all.forEach(function (c, i) { if ((!c.if || c.if(run.f, api)) && !(c.once && run.f['_' + id + i])) list.push({ c: c, i: i }); });
      if (!list.length) list = [{ c: { t: 'Дальше', go: n.next }, i: -1 }];
      render(who(n.who), text, list.map(function (x) { return x.c; }), function (k) { pick(list[k].c, id, list[k].i); });
    }

    function showFail(fail) {
      dlg.hidden = true; dlgOpen = false; curPick = null;
      var btns = [];
      if (run.lastSnap) {
        btns.push(['На\u00A0шаг назад (−5\u00A0очков)', function () {
          var s = run.lastSnap;
          run.f = clone(s.f); run.nerves = s.nerves; run.meters = clone(s.meters);
          run.items = clone(s.items); run.score = Math.max(0, s.score - 5);
          run.decisions = s.decisions; run.risks = s.risks; run.left = s.left;
          run.lastSnap = null; save(); update();
          K.toast('Возврат на\u00A0шаг назад (−5\u00A0очков)');
          showNode(s.nodeId);
        }]);
      }
      btns.push(['Начать заново', function () { K.del(runKey); location.reload(); }, 'ghost']);
      K.card({
        fail: true,
        stamp: 'Квест провален · ' + (fail.stamp || 'Ошибка'),
        title: fail.title || 'Так делать нельзя',
        text: esc(fail.text || ''),
        nums: [['Очки', run.score + ' / ' + maxScore()], ['Шаг', (Math.min(run.decisions + 1, Q.totalDecisions || 10)) + ' из\u00A0' + (Q.totalDecisions || 10)]],
        btns: btns
      });
    }

    function pick(c, nodeId, idx) {
      if (c.pts != null || c.fail) {
        run.lastSnap = {
          f: clone(run.f), nerves: run.nerves, meters: clone(run.meters),
          items: clone(run.items), score: run.score, decisions: run.decisions,
          risks: run.risks, left: run.left, nodeId: nodeId
        };
      }
      if (c.fail) { showFail(c.fail); return; }
      if (c.once) run.f['_' + nodeId + idx] = 1;
      if (c.set) Object.keys(c.set).forEach(function (k) { run.f[k] = c.set[k]; });
      if (c.pts != null) {
        run.score += c.pts;
        run.decisions += 1;
        if (c.risk) run.risks += c.risk;
        if (c.pts >= 10) K.toast('🟢 +' + c.pts + '\u00A0очков', 2000);
        else if (c.pts > 0) K.toast('🟡 +' + c.pts + '\u00A0очка · риск', 2400);
      }
      if (c.item) item(c.item);
      if (c.m) Object.keys(c.m).forEach(function (k) { meter(k, c.m[k]); });
      if (c.toast) K.toast(c.toast, 3000);
      if (c.time && Q.timer) { run.left = Math.max(0, run.left + c.time); K.toast(c.time < 0 ? 'Минус ' + mmss(-c.time) : 'Плюс ' + mmss(c.time)); hud(); }
      if (c.keep) keep(c.keep);
      if (c.fn) c.fn(run.f, api);
      if (c.n) nerves(c.n);
      save(); hud(); renderLog();
      if (run.over) return;
      if (c.end) { finish(c.end); return; }
      if (c.go) showNode(c.go); else close();
    }

    function startQuiz(n) { quiz = { n: n, i: 0, score: 0 }; quizStep(); }
    function quizStep() {
      var n = quiz.n, w = who(n.who);
      if (quiz.i >= n.items.length) {
        var ok = quiz.score >= (n.pass || n.items.length), res = (ok ? n.win : n.lose) || {};
        var sc = quiz.score, txt = ((ok ? n.winText : n.loseText) || 'Итог: {score} из\u00A0{total}.').replace('{score}', sc).replace('{total}', n.items.length);
        quiz = null;
        render(w, txt, [{ t: 'Дальше' }], function () { pick(res, 'quiz', 0); });
        return;
      }
      var it = n.items[quiz.i];
      render(w, (n.title ? n.title + ' · ' + (quiz.i + 1) + ' из\u00A0' + n.items.length + '\n\n' : '') + it.q, it.a.map(function (t) { return { t: t }; }), function (k) {
        var right = k === it.ok; if (right) quiz.score++; else if (n.miss) nerves(n.miss);
        if (run.over) return;
        render(w, (right ? 'Верно. ' : 'Мимо. ') + (it.why || ''), [{ t: 'Дальше' }], function () { quiz.i++; quizStep(); });
      });
    }

    // ——— шкалы ———
    function nerves(d) {
      if (!run) return;
      run.nerves = Math.max(0, Math.min(100, run.nerves + d));
      var b = document.getElementById('kst-nerves');
      if (b && d) { b.classList.remove('kv-up', 'kv-down'); void b.offsetWidth; b.classList.add(d > 0 ? 'kv-up' : 'kv-down'); }
      hud();
      if (run.nerves <= 0 && !run.over) finish('burnout');
    }
    function meter(k, d) {
      if (!run || run.meters[k] == null) return;
      run.meters[k] = Math.max(0, Math.min(100, run.meters[k] + d)); hud();
      if (run.meters[k] <= 0 && Q.meters[k].end && !run.over) finish(Q.meters[k].end);
    }
    function item(s) {
      var add = s.charAt(0) !== '-', name = s.replace(/^[+-]/, '');
      var i = run.items.indexOf(name);
      if (add && i < 0) { run.items.push(name); K.toast('В\u00A0руках: ' + name); }
      if (!add && i >= 0) run.items.splice(i, 1);
      renderLog();
    }
    function keep(o) {
      var P = progOf(Q.side); P.keep = P.keep || {};
      Object.keys(o).forEach(function (k) { P.keep[k] = o[k]; run.f.keep[k] = o[k]; });
      saveProg(Q.side);
    }
    var api = {
      set: function (k, v) { run.f[k] = v; save(); update(); }, n: nerves, m: meter, item: item,
      meter: function (k) { return run.meters[k]; }, nerves: function () { return run.nerves; },
      score: function () { return run.score; }, risks: function () { return run.risks; },
      game: function (k) { return K.get('last:' + k, null); },
      played: function (k, min) { var r = K.get('last:' + k, null); return !!(r && r.t >= (run.f._t0 || 0) && (min == null || r.v >= min)); },
      keep: function (k, v) { var o = {}; o[k] = v; keep(o); }, time: function (d) { if (Q.timer) { run.left = Math.max(0, run.left + d); hud(); } },
      has: function (s) { return run.items.indexOf(s) >= 0; }, toast: function (s) { K.toast(s, 3200); },
      end: function (id) { finish(id); }, show: function (id) { showNode(id); }, grade: function () { return Q.grade; }
    };

    function bar(v) { return '<span class="kv-bar' + (v < 30 ? ' low' : '') + '"><i style="width:' + Math.round(v) + '%"></i></span>' + Math.round(v); }
    function hud() {
      if (!Q || !run) {
        K.stat('done', K.achCount() + '/' + K.ACH_DEFS.length);
        return;
      }
      var nb = document.getElementById('kst-nerves'); if (nb) nb.innerHTML = bar(run.nerves);
      K.stat('score', run.score + ' / ' + maxScore());
      K.stat('step', Math.min(run.decisions, Q.totalDecisions || 10) + ' / ' + (Q.totalDecisions || 10));
      K.stat('grade', GRADES[Q.grade - 1]);
      K.stat('day', run.f.day || Q.day || Q.when);
      Object.keys(run.meters).forEach(function (k) { var e = document.getElementById('kst-m_' + k); if (e) e.innerHTML = bar(run.meters[k]); });
      if (Q.timer) K.stat('timer', mmss(run.left));
    }
    function stepDone(s) { return typeof s.done === 'function' ? !!s.done(run.f, api) : !!run.f[s.done]; }
    function renderLog() {
      if (!Q || !run || run.over) { log.hidden = true; return; }
      log.hidden = false;
      var html = '<div class="kv-when">' + esc(Q.tag || GRADES[Q.grade - 1]) + ' · ' + esc(who(Q.giver).name) + '</div><h4>' + esc(Q.title) + '</h4>';
      if (!isFree()) {
        html += '<div class="kv-meta"><span class="kv-pill">Очки: ' + run.score + '/' + maxScore() + '</span><span class="kv-pill">Шаг: ' + Math.min(run.decisions, Q.totalDecisions || 10) + '/' + (Q.totalDecisions || 10) + '</span>' + (run.risks ? '<span class="kv-pill risk">Риски: ' + run.risks + '</span>' : '') + '</div>';
      }
      if (!run.started) html += '<p class="kv-sub">Подойдите к\u00A0<b>' + esc(who(Q.giver).name) + '</b> (знак «!»).</p>';
      else {
        var open = -1;
        html += '<ul>' + (Q.steps || []).map(function (s, i) { var d = stepDone(s); if (!d && open < 0) open = i; return '<li class="' + (d ? 'done' : i === open ? 'cur' : '') + '">' + esc(s.t) + '</li>'; }).join('') + '</ul>';
        if (Q.tip) { var tp = Q.tip(run.f, api); if (tp) html += '<p class="kv-tip">' + esc(tp) + '</p>'; }
      }
      if (run.items.length) html += '<div class="kv-items">' + run.items.map(function (s) { return '<span>' + esc(s) + '</span>'; }).join('') + '</div>';
      log.innerHTML = html;
    }

    function update() {
      var f = run ? run.f : {}, list = [];
      Object.keys(allNpcs).forEach(function (id) {
        var n = allNpcs[id], vis = !n.hidden;
        if (Q && Q.show && Q.show[id]) vis = !!Q.show[id](f);
        n.mark = null; if (vis) list.push(n);
      });
      W.npcs = list;
      Object.keys(allSpots).forEach(function (id) { allSpots[id].mark = null; });
      if (Q && run && !run.over) {
        if (!run.started) { if (allNpcs[Q.giver]) allNpcs[Q.giver].mark = '!'; }
        else {
          if (Q.hint) (Q.hint(f, api) || []).forEach(function (id) { if (allNpcs[id]) allNpcs[id].mark = '?'; else if (allSpots[id]) allSpots[id].mark = '?'; });
          if (Q.albert && !f.albertVisited && allNpcs.albert) allNpcs.albert.mark = '🍋';
        }
      } else {
        // свободный режим: горит «!» у поручений двора и у следующего доступного уровня завода и студии
        YQ.forEach(function (id) { var q = KV.quests[id]; if (q && !prog.dvor.done[id] && allNpcs[q.giver]) allNpcs[q.giver].mark = '!'; });
        ['client', 'agency'].forEach(function (sd) {
          var nx = KV.sides[sd].quests.filter(function (id) { return KV.quests[id] && !prog[sd].done[id]; })[0];
          if (nx && allNpcs[KV.quests[nx].giver]) allNpcs[KV.quests[nx].giver].mark = '!';
        });
      }
      hud(); renderLog();
    }

    // ——— разговоры и предметы ———
    function ambient(n) {
      if (!n.lines || !n.lines.length) return;
      n.li = ((n.li == null ? -1 : n.li) + 1) % n.lines.length;
      render(who(n.id), n.lines[n.li], [{ t: 'Понятно' }], close);
    }
    function talkAlbert() {
      if (Q && !isFree() && run && run.started && !run.over && Q.albert) {
        var first = !run.f.albertVisited;
        var seenQ = K.get('albert:quests', {});
        if (first) {
          run.f.albertVisited = 1;
          nerves(5);
          item('+Лимонная карамелька');
          seenQ[Q.id] = 1;
          K.set('albert:quests', seenQ);
          if (Object.keys(seenQ).length >= 5) K.unlock('lemon_drop');
          save();
        }
        var msg = typeof Q.albert === 'function' ? Q.albert(run.f, api) : Q.albert;
        render(who('albert'), (first ? 'Держи лимонную карамельку (+5\u00A0нервов).\n\n' : '') + msg, [{ t: 'Спасибо, Альберт Михайлович' }], close);
        return true;
      }
      return false;
    }
    function onTalk(n) {
      if (dlgOpen || K.cardOpen()) return;
      if (n.id === 'albert' && talkAlbert()) return;
      if (!Q) {
        var pool = YQ.concat(KV.sides.client.quests, KV.sides.agency.quests);
        var offer = pool.map(function (id) { return KV.quests[id]; }).filter(function (q) {
          if (!q || q.giver !== n.id) return false;
          var p = progOf(q.side);
          if (p.done[q.id]) return false;
          return q.side === 'dvor' || q.grade <= (p.grade || 1);
        })[0];
        if (offer) { offerQuest(offer); return; }
      }
      if (!Q || !run || run.over) { ambient(n); return; }
      if (!run.started) {
        if (n.id === Q.giver) { run.started = true; save(); update(); showNode(Q.start); return; }
        ambient(n); return;
      }
      var r = Q.talk && Q.talk[n.id] ? Q.talk[n.id](run.f, api) : null;
      if (r) showNode(r); else ambient(n);
    }
    function offerQuest(q) {
      var isY = q.side === 'dvor';
      var href = '?side=' + q.side + '&q=' + q.id;
      K.card({
        stamp: isY ? 'Поручение во\u00A0дворе' : (q.side === 'client' ? 'Завод «Роса»' : 'Рекламное агентство') + ' · ' + GRADES[q.grade - 1],
        title: q.title,
        text: esc(q.intro) + '<br><br>Задание выдаёт <b>' + esc(who(q.giver).name) + '</b>.',
        btns: [['Взяться', function () { if (isY) K.set('kv:active:dvor', q.id); location.href = href; }], ['Позже']]
      });
    }
    function onSpot(s) {
      if (dlgOpen || K.cardOpen()) return;
      if (s.id === 'board_ach') { K.showAchievements(); return; }
      if (Q && run && run.started && !run.over && Q.use && Q.use[s.id]) { var r = Q.use[s.id](run.f, api); if (r) { showNode(r); return; } }
      if (s.id === 'c_cooler' || s.id === 'a_coffee') {
        if (run && W.t - run.cool < 45) { say('me', 'Вы\u00A0пили минуту назад. Кофемашина смотрит строго.'); return; }
        if (run) { run.cool = W.t; nerves(10); }
        K.unlock('pine_raf');
        say('me', s.id === 'a_coffee' ? 'Пихтовый фильтр и\u00A0тепло. Нервы +10.' : 'Стакан горячего чая. Нервы +10.');
        return;
      }
      if (s.id === 'c_fridge' || s.id === 'a_samples') {
        if (run && !run.f._mandarin) { run.f._mandarin = 1; nerves(5); save(); K.unlock('pine_raf'); say('me', 'Новогодний мандарин. Нервы +5.'); }
        else say('me', 'Написано: «По\u00A0одному!». Своё вы уже взяли.');
        return;
      }
      if (s.href) {
        var lab = K.get('label:' + s.id, null);
        K.card({
          stamp: s.place, title: s.game,
          text: esc(s.text || '') + (lab ? '<br><br>Ваш рекорд: <b>' + esc(lab) + '</b>' : '') + (run && run.started && !run.over ? '<br><br>Квест сохранится в\u00A0браузере.' : ''),
          btns: [['Играть', function () { location.href = s.href; }], ['Не\u00A0сейчас']]
        });
        return;
      }
      var d = allDefaults[s.id];
      if (Array.isArray(d)) { s.li = ((s.li == null ? -1 : s.li) + 1) % d.length; d = d[s.li]; }
      if (MEME_SPOTS.indexOf(s.id) >= 0) K.meme(s.id);
      say('me', d || s.label || '');
    }

    // ——— таймер и пинги ———
    setInterval(function () {
      if (!Q || !run || !run.started || run.over || K.cardOpen() || K.bossOn() || document.hidden) return;
      if (Q.timer && (Q.timer.live || !dlgOpen)) { run.left -= 1; hud(); if (run.left <= 0) { showFail({ stamp: 'Время вышло', title: 'Не\u00A0успели до\u00A0дедлайна', text: Q.timer.text || 'Дедлайн прошёл — вернитесь на\u00A0шаг назад или\u00A0переиграйте квест.' }); return; } }
      if (dlgOpen || isFree()) return;
      var c = CFG[Q.grade] || CFG[1];
      run.pt += 1;
      if (run.pt >= (Q.ping || c.ping)) {
        run.pt = 0;
        var msgs = Q.pings || ['Ну\u00A0что там?'];
        run.pi = ((run.pi || 0) + 1) % msgs.length;
        K.toast('📱 ' + who(Q.pingFrom || Q.giver).name + ': ' + msgs[run.pi], 3000);
        nerves(-(Q.pingCost || c.cost));
      }
      save();
    }, 1000);

    // ——— концовка ———
    function finish(endId) {
      if (run.over) return;
      run.over = true; dlg.hidden = true; dlgOpen = false;
      var e = endId === 'burnout' ? ((Q.endings && Q.endings.burnout) || BURNOUT) : (Q.endings && Q.endings[endId]);
      if (!e) e = { stamp: 'Готово', title: 'Квест завершён', text: 'Отличная работа!' };

      if (isFree()) {
        prog.dvor.done[Q.id] = { e: endId, stamp: e.stamp };
        saveProg('dvor');
        K.del(runKey); K.del('kv:active:dvor');
        var doneAll = YQ.every(function (id) { return !!prog.dvor.done[id]; });
        if (doneAll) K.unlock('yard_helper');
        var ft = typeof e.text === 'function' ? e.text(run.f) : e.text;
        var left = YQ.filter(function (id) { return KV.quests[id] && !prog.dvor.done[id]; }).length;
        ft += left ? '<br><br>Во\u00A0дворе осталось поручений: ' + left + '.' : '<br><br><b>Все 7\u00A0поручений во\u00A0дворе выполнены!</b>';
        K.card({
          stamp: e.stamp, title: e.title, text: ft,
          nums: [['Нервы', Math.round(run.nerves)], ['Двор', (YQ.length - left) + '/' + YQ.length]],
          btns: [['Во\u00A0двор', function () { location.href = '?side=dvor'; }], ['Доска достижений', function () { K.showAchievements(); }, 'gold']]
        });
        update(); return;
      }

      var passScore = Q.passScore || Math.round(maxScore() * 0.6);
      if (endId === 'burnout' || run.score < passScore) {
        K.del(runKey);
        K.card({
          fail: true,
          stamp: endId === 'burnout' ? BURNOUT.stamp : 'Не\u00A0хватило очков',
          title: endId === 'burnout' ? BURNOUT.title : 'Попробуйте ещё раз',
          text: endId === 'burnout' ? BURNOUT.text : ('Набрано ' + run.score + ' из\u00A0' + maxScore() + ', для\u00A0повышения нужно минимум ' + passScore + '.'),
          nums: [['Очки', run.score + '/' + maxScore()], ['Риски', run.risks]],
          btns: [['Переиграть', function () { location.reload(); }], ['К\u00A0списку квестов', function () { location.href = '?side=' + side.id + '&menu=1'; }, 'ghost']]
        });
        update(); return;
      }

      var isMaster = run.score >= Math.round(maxScore() * 0.9) && run.risks < 3;
      var p = prog[Q.side];
      var prev = p.done[Q.id] || {};
      p.done[Q.id] = { e: endId, stamp: isMaster ? 'Почерк мастера' : e.stamp, score: Math.max(prev.score || 0, run.score) };
      if (p.grade < Q.grade + 1) p.grade = Math.min(5, Q.grade + 1);
      saveProg(Q.side);
      K.del(runKey);

      K.unlock('first_step');
      if (isMaster) K.unlock('master_hand');
      if (e.ach) K.unlock(e.ach);
      if (Q.grade === 5 && Q.side === 'client') K.unlock('rosa_lead');
      if (Q.grade === 5 && Q.side === 'agency') K.unlock('sisters_lead');
      if (prog.client.done.k5 && prog.agency.done.a5) K.unlock('both_sides');

      var text = typeof e.text === 'function' ? e.text(run.f) : e.text;
      if (run.risks >= 3) text += '<br><br>Было ' + run.risks + '\u00A0риска — с\u00A0небольшими оговорками, но\u00A0уровень засчитан.';
      if (Q.grade < 5) text += '<br><br><b>Повышение!</b> Открыт уровень: ' + GRADES[Q.grade].toLowerCase() + '.';
      if (Q.grade === 5) text += '<br><br><b>Вы прошли все 5\u00A0уровней этого корпуса!</b>';
      var idx = KV.sides[Q.side].quests.indexOf(Q.id), next = KV.sides[Q.side].quests[idx + 1], btns = [];
      if (next && KV.quests[next]) btns.push(['Следующий уровень', function () { location.href = '?side=' + Q.side + '&q=' + next; }]);
      btns.push(['К\u00A0квестам', function () { location.href = '?side=' + Q.side + '&menu=1'; }, 'ghost']);
      btns.push(['Доска достижений', function () { K.showAchievements(); }, 'gold', true]);
      K.card({
        stamp: isMaster ? 'Почерк мастера · ' + e.stamp : e.stamp,
        title: e.title,
        text: text,
        nums: [['Очки', run.score + ' / ' + maxScore()], ['Риски', run.risks], ['Нервы', Math.round(run.nerves)]],
        btns: btns
      });
      update();
    }

    // ——— единое меню квестов обеих сторон ———
    function menu() {
      function colHtml(sd) {
        var s = KV.sides[sd], p = prog[sd];
        var doneN = Object.keys(p.done || {}).length;
        var items = s.quests.map(function (id, i) {
          var q = KV.quests[id], d = p.done[id];
          var unlocked = (i + 1) <= (p.grade || 1) || !!d;
          return '<li class="' + (d ? 'done' : unlocked ? 'open' : 'lock') + '">' +
            '<span class="kv-g">' + GRADES[i] + '</span>' +
            '<div><b>' + (q ? esc(q.title) : 'Скоро') + '</b><small>' + (q ? esc(q.when) + ' · ' + esc(who(q.giver).name) : '') + (d ? ' · ' + (d.score || 0) + '/100\u00A0очк.' : '') + '</small></div>' +
            (q && unlocked ? '<a class="kit-btn" href="?side=' + sd + '&q=' + id + '">' + (d ? 'Ещё раз' : 'Играть') + '</a>' : '') + '</li>';
        }).join('');
        return '<div class="kv-col"><h3>' + esc(s.name) + '<span>' + doneN + '/5</span></h3><ol class="kv-qs">' + items + '</ol></div>';
      }
      var ydone = YQ.filter(function (id) { return !!prog.dvor.done[id]; }).length;
      K.closeCard();
      var ov = el('div', 'kit-over kv-menu'); ov.id = 'kitOver';
      ov.innerHTML =
        '<div class="kit-card wide"><div class="kit-stamp">Челябинск · До\u00A0курантов\u00A02027</div><h2>Квесты завода и\u00A0агентства</h2>' +
        '<div class="kv-menu-cols">' + colHtml('client') + colHtml('agency') + '</div>' +
        '<p class="kv-note">Поручения во\u00A0дворе: ' + ydone + ' из\u00A0' + YQ.length + '. В\u00A0каждом квесте 10\u00A0решений — набирайте от\u00A060\u00A0очков, чтобы открыть следующий грейд. За\u00A0неочевидным советом заглядывайте к\u00A0Альберту Михайловичу на\u00A0вахту во\u00A0дворе.</p>' +
        '<div class="kit-card-btns"><button type="button" class="kit-btn" id="kvWalk">Гулять по\u00A0кварталу</button><button type="button" class="kit-btn gold" id="kvAch">Доска достижений</button><a class="kit-btn ghost" href="../">На\u00A0главную</a></div></div>';
      stage.appendChild(ov);
      ov.querySelector('#kvWalk').addEventListener('click', function () { K.closeCard(); });
      ov.querySelector('#kvAch').addEventListener('click', function () { K.showAchievements(); });
    }

    // ——— запуск ———
    var stats = Q && !isFree()
      ? [['score', 'Очки'], ['step', 'Шаг'], ['nerves', 'Нервы'], ['grade', 'Грейд'], ['day', 'Когда']]
      : isFree() && Q ? [['nerves', 'Нервы'], ['day', 'Когда']] : [['clock', 'Сезон', 'Декабрь 2026'], ['done', 'Достижения', K.achCount() + '/' + K.ACH_DEFS.length]];
    if (Q && Q.meters) Object.keys(Q.meters).forEach(function (k) { stats.push(['m_' + k, Q.meters[k].label]); });
    if (Q && Q.timer) stats.push(['timer', Q.timer.label || 'Осталось']);

    K.mount({
      room: Q ? (Q.side === 'client' ? 'Завод «Роса» · Саша' : Q.side === 'agency' ? 'Рекламное агентство · Женя' : 'Зимний двор') : 'Челябинск · Квартал у\u00A0Миасса',
      game: Q ? Q.title : '«Роса» · Двор · Агентство',
      back: { href: '../', label: 'Главная' },
      stats: stats
    });
    K.action('Квесты', function () { if (Q) location.href = '?side=' + side.id + '&menu=1'; else menu(); });

    actBtn.addEventListener('click', function () { if (W.near) W.arrive(W.near); });
    window.addEventListener('keydown', function (e) {
      if (!dlgOpen || K.bossOn() || K.cardOpen()) return;
      var d = parseInt(e.key, 10);
      if (d >= 1 && d <= curCount) { e.preventDefault(); curPick(d - 1); }
      else if ((e.key === 'Enter' || e.key === ' ') && curCount === 1) { e.preventDefault(); curPick(0); }
    });
    K.onPause = function () { W.keys = {}; };
    W.resize();
    if (window.ResizeObserver) new ResizeObserver(function () { W.resize(); }).observe(stage);
    W.bind(); W.start();

    window.__kv = {
      get run() { return run; }, W: W, office: office, Q: Q, talk: onTalk, use: function (id) { onSpot(allSpots[id]); },
      choose: function (i) { if (curPick) curPick(i); }, get dlg() { return dlgOpen ? dlg.querySelector('.kv-text').textContent : null; },
      get choices() { return dlgOpen ? Array.prototype.map.call(dlg.querySelectorAll('.kv-ch button span'), function (b) { return b.firstChild.textContent; }) : []; }
    };

    if (!Q) {
      update();
      if (qs.get('menu')) menu();
      else if (!K.get('kv:seenMap', false)) {
        K.set('kv:seenMap', true);
        K.card({
          stamp: 'Новогодний спецпроект «Сестёр»',
          title: 'Добро пожаловать в\u00A0Челябинск',
          text: 'Слева бьюти-завод «Роса», в\u00A0центре снежный двор с\u00A0ёлкой, проходной Альберта Михайловича и\u00A0Доской достижений, справа рекламное агентство. Ищите знак «!» над\u00A0коллегами или\u00A0откройте кнопку «Квесты».',
          btns: [['Понятно'], ['К\u00A0списку квестов', function () { menu(); }, 'gold']]
        });
      }
      return;
    }

    var saved = K.get(runKey, null);
    function begin(r) { run = r; update(); }
    var intro = esc(Q.intro) + (isFree() ? '' : '<br><br>10\u00A0решений · для\u00A0повышения нужно 60+\u00A0очков.') + '<br>Задание выдаёт <b>' + esc(who(Q.giver).name) + '</b>.';
    if (isFree()) {
      if (saved && saved.f && !saved.over) {
        run = saved; update(); K.toast('Поручение: ' + Q.title);
        if (Q.check) { var cm = Q.check(run.f, api); if (cm) setTimeout(function () { K.toast(cm, 3800); }, 700); }
      } else { run = freshRun(); run.started = true; K.set('kv:active:dvor', Q.id); save(); update(); setTimeout(function () { showNode(Q.start); }, 420); }
    } else if (saved && saved.f && !saved.over) {
      run = saved; update();
      K.card({ stamp: GRADES[Q.grade - 1] + ' · ' + Q.when, title: Q.title, text: intro, btns: [['Продолжить'], ['Начать заново', function () { K.del(runKey); begin(freshRun()); }, 'ghost']] });
    } else {
      begin(freshRun());
      K.card({ stamp: GRADES[Q.grade - 1] + ' · ' + Q.when, title: Q.title, text: intro, btns: [['Начать']] });
    }
  };
})();
