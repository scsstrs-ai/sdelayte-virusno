/* Общий набор для спецпроекта «Сделайте вирусно: до курантов» — агентство «Сёстры» */
(function () {
  'use strict';
  var PFX = 'sv:ny27:';
  var K = {};

  K.get = function (k, d) { try { var v = localStorage.getItem(PFX + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  K.set = function (k, v) { try { localStorage.setItem(PFX + k, JSON.stringify(v)); } catch (e) {} };
  K.del = function (k) { try { localStorage.removeItem(PFX + k); } catch (e) {} };
  K.best = function (k) { return K.get('best:' + k, null); };

  var ARCADE_IDS = ['kontent-plan', 'pravki', 'kpi', 'soglasovanie', 'kommentarii', 'voronka'];
  K.record = function (k, v, label, lowerIsBetter) {
    K.set('last:' + k, { v: v, t: Date.now() });
    var b = K.best(k);
    var isNew = b == null || (lowerIsBetter ? v < b : v > b);
    if (isNew) { K.set('best:' + k, v); if (label) K.set('label:' + k, label); }
    var played = K.get('arcade:played', {});
    if (ARCADE_IDS.indexOf(k) >= 0) {
      played[k] = 1; K.set('arcade:played', played);
      if (ARCADE_IDS.every(function (id) { return !!played[id]; })) K.unlock('arcade_all');
    }
    return { best: isNew ? v : b, isNew: isNew };
  };

  K.fmt = function (n) { return Math.round(n).toLocaleString('ru-RU'); };
  K.tok = function (name) { return getComputedStyle(document.documentElement).getPropertyValue('--' + name).trim(); };
  K.rand = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  K.shuffle = function (a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  K.reduced = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)').matches : false;
  K.FONT = "Onest, 'Segoe UI', system-ui, sans-serif";
  K.onTheme = function (fn) { try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', fn); } catch (e) {} };

  // ——— Достижения и пасхалки ———
  K.ACH_DEFS = [
    { id: 'first_step', ico: '🎄', t: 'Первый рабочий декабрь', d: 'Пройти любой новогодний квест' },
    { id: 'rosa_lead', ico: '💄', t: 'Директор по\u00A0красоте', d: 'Пройти все 5\u00A0уровней завода «Роса»' },
    { id: 'sisters_lead', ico: '🧵', t: 'Лид агентства', d: 'Пройти все 5\u00A0уровней рекламного агентства' },
    { id: 'both_sides', ico: '🌉', t: 'По\u00A0обе стороны двора', d: 'Дойти до\u00A0лида на\u00A0заводе и\u00A0в\u00A0агентстве' },
    { id: 'master_hand', ico: '✨', t: 'Почерк мастера', d: 'Набрать 90+\u00A0% очков без\u00A0трёх рисков' },
    { id: 'clean_pin', ico: '🧹', t: 'Чистый закреп\u00A02027', d: 'Снять рекламные хвосты без\u00A0единого штрафа' },
    { id: 'no_logo', ico: '🖋️', t: 'Узнали без\u00A0логотипа', d: 'Сохранить почерк бренда в\u00A0текстах' },
    { id: 'gift_love', ico: '🎁', t: 'Подарок без\u00A0условий', d: 'Отправить сургучные боксы без\u00A0бартера' },
    { id: 'no_six_fingers', ico: '✋', t: 'Шестой палец не\u00A0прошёл', d: 'Поймать нейробрак до\u00A0публикации' },
    { id: 'bot_vacation', ico: '🤖', t: 'Бот отправлен в\u00A0отпуск', d: 'Обезвредить ИИ-дежурного 30\u00A0декабря' },
    { id: 'weekend_safe', ico: '⛸️', t: 'Выходные целы', d: 'Не\u00A0сорвать вечер команды перед праздником' },
    { id: 'smart_budget', ico: '📊', t: 'Формула 60/20/10/10', d: 'Защитить взвешенный план на\u00A02027\u00A0год' },
    { id: 'lemon_drop', ico: '🍋', t: 'Лимонная долька мудрости', d: 'Заглянуть к\u00A0Альберту Михайловичу в\u00A05\u00A0квестах' },
    { id: 'pine_raf', ico: '☕', t: 'Пихтовый перерыв', d: 'Восстановить нервы кофе или\u00A0мандарином' },
    { id: 'boss_near', ico: '📉', t: 'Олег, ты\u00A0где?', d: 'Спрятать игру таблицей «Шеф рядом» (Esc)' },
    { id: 'meme_hunter', ico: '🕵️', t: 'Мемолог Урала', d: 'Найти 8\u00A0пасхалок на\u00A0заводе и\u00A0в\u00A0агентстве' },
    { id: 'yard_helper', ico: '⛄', t: 'Душа квартала', d: 'Выполнить все 7\u00A0поручений во\u00A0дворе' },
    { id: 'arcade_all', ico: '🎮', t: 'Чемпион перерыва', d: 'Сыграть во\u00A0все 6\u00A0мини-игр двора' }
  ];
  K.achMap = function () { return K.get('ach', {}); };
  K.achCount = function () { return Object.keys(K.achMap()).length; };
  K.unlock = function (id) {
    var m = K.achMap();
    if (m[id]) return false;
    var def = K.ACH_DEFS.filter(function (a) { return a.id === id; })[0];
    if (!def) return false;
    m[id] = Date.now();
    K.set('ach', m);
    K.toast(def.ico + ' Достижение: ' + def.t, 3600);
    K.syncAchBtn();
    return true;
  };
  K.meme = function (id) {
    var seen = K.get('memes', {});
    if (seen[id]) return Object.keys(seen).length;
    seen[id] = 1;
    K.set('memes', seen);
    var n = Object.keys(seen).length;
    if (n === 8) K.unlock('meme_hunter');
    else if (n < 8) K.toast('Пасхалка найдена (' + n + '/8)', 2200);
    return n;
  };
  K.totalPoints = function () {
    var total = 0;
    ['client', 'agency'].forEach(function (side) {
      var p = K.get('kv:prog:' + side, { done: {} });
      Object.keys(p.done || {}).forEach(function (qid) { total += (p.done[qid] && p.done[qid].score) || 0; });
    });
    return total;
  };
  K.syncAchBtn = function () {
    var cnt = K.achCount(), tot = K.ACH_DEFS.length, pts = K.totalPoints();
    var b = document.getElementById('kitAchBtn');
    if (b) b.textContent = 'Достижения ' + cnt + '/' + tot;
    var hb = document.getElementById('homeAchBtn');
    if (hb) hb.textContent = 'Значки: ' + cnt + '/' + tot + ' · ' + pts + '\u00A0очк.';
    var mount = document.getElementById('homeAchMount');
    if (mount) K.renderAchievements(mount, { inline: true });
  };
  K.renderAchievements = function (box, opts) {
    if (!box) return;
    opts = opts || {};
    var m = K.achMap(), cnt = Object.keys(m).length, pts = K.totalPoints();
    var memes = Object.keys(K.get('memes', {})).length;
    var items = K.ACH_DEFS.map(function (a) {
      var on = !!m[a.id];
      return '<div class="ach-item' + (on ? ' on' : '') + '"><span class="ach-ico">' + (on ? a.ico : '▫️') + '</span><div><b>' + a.t + '</b><small>' + a.d + '</small></div></div>';
    }).join('');
    var head = opts.inline ? '' :
      '<div class="ach-head"><div><div class="kit-stamp">Квартал у\u00A0Миасса · Доска достижений</div><h2>Ваши значки и\u00A0итоги\u00A02026</h2></div></div>';
    var closeBtn = opts.inline ? '' : '<button type="button" class="kit-btn ghost" id="achClose">Закрыть</button>';
    box.innerHTML =
      head +
      '<div class="kit-nums">' +
      '<div class="kit-num"><span>Достижения</span><b>' + cnt + ' / ' + K.ACH_DEFS.length + '</b></div>' +
      '<div class="kit-num"><span>Очки квестов</span><b>' + K.fmt(pts) + ' / 1\u00A0000</b></div>' +
      '<div class="kit-num"><span>Пасхалки</span><b>' + Math.min(memes, 8) + ' / 8</b></div>' +
      '</div>' +
      '<div class="ach-grid">' + items + '</div>' +
      '<div class="ach-cta"><b>Новогодний спецпроект агентства «Сёстры»</b><br>Гайд по\u00A0правилам соцсетей\u00A02027, кейсы и\u00A0новости\u00A0— в\u00A0<a href="https://t.me/sistersagency" target="_blank" rel="noopener">Telegram-канале «Сестёр»</a> и\u00A0на\u00A0<a href="https://sisters.team" target="_blank" rel="noopener">sisters.team</a>.</div>' +
      '<div class="kit-card-btns">' +
      '<button type="button" class="kit-btn' + (opts.inline ? '' : ' gold') + '" id="' + (opts.inline ? 'achShareInline' : 'achShare') + '">Скопировать свой результат</button>' +
      closeBtn +
      '</div>';
    var shareBtn = box.querySelector(opts.inline ? '#achShareInline' : '#achShare');
    if (shareBtn) {
      shareBtn.addEventListener('click', function () {
        var txt = 'Я прошёл спецпроект агентства «Сёстры» — «Сделайте вирусно: до курантов» (Челябинск, декабрь 2026). Очки: ' + pts + '/1000, достижения: ' + cnt + '/' + K.ACH_DEFS.length + '. Попробовать: https://scsstrs-ai.github.io/sdelayte-virusno/';
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(function () { K.toast('Результат скопирован — отправьте коллегам'); }, function () { K.toast('Скопируйте вручную из адресной строки'); });
        } else K.toast('Очки: ' + pts + ', значки: ' + cnt + '/' + K.ACH_DEFS.length);
      });
    }
    var cb = box.querySelector('#achClose');
    if (cb) cb.addEventListener('click', function () { K.closeCard(); });
  };
  K.showAchievements = function () {
    K.closeCard();
    var ov = document.createElement('div');
    ov.className = 'kit-over'; ov.id = 'kitOver';
    var card = document.createElement('div');
    card.className = 'kit-card wide';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    K.renderAchievements(card, { inline: false });
    ov.appendChild(card);
    document.body.appendChild(ov);
    ov.addEventListener('click', function (e) { if (e.target === ov) K.closeCard(); });
  };

  // ——— Снег на фоне ———
  K.snow = function () {
    if (K.reduced || document.querySelector('.kit-snow')) return;
    var box = document.createElement('div'); box.className = 'kit-snow'; box.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < 24; i++) {
      var f = document.createElement('i');
      f.style.left = ((i * 4.3 + (i % 3) * 1.7) % 100) + '%';
      f.style.setProperty('--s', (2.5 + (i % 4) * 1.2) + 'px');
      f.style.setProperty('--o', (0.28 + (i % 5) * 0.1).toFixed(2));
      f.style.setProperty('--d', (11 + (i % 7) * 2.4) + 's');
      f.style.setProperty('--dl', (-(i * 1.9) % 16) + 's');
      f.style.setProperty('--sw', ((i % 2 ? 1 : -1) * (12 + (i % 5) * 6)) + 'px');
      box.appendChild(f);
    }
    document.body.insertBefore(box, document.body.firstChild);
  };

  // ——— Шапка ———
  K.mount = function (o) {
    var top = document.getElementById('kitTop');
    var back = o.back || { href: '../ofis/?side=dvor', label: 'Во\u00A0двор' };
    var assetBase = back.href.indexOf('../') === 0 ? '../' : '';
    top.innerHTML =
      '<a class="kit-logo" href="' + back.href + '" aria-label="Сёстры — на главную"><img src="' + assetBase + 'kit/assets/img/logo-oval-ivory.svg" alt="Сёстры"></a>' +
      '<div class="kit-room"><span>' + o.room + '</span><b>' + o.game + '</b></div>' +
      '<div class="kit-actions">' +
      '<button class="kit-btn gold" type="button" id="kitAchBtn">Достижения ' + K.achCount() + '/' + K.ACH_DEFS.length + '</button>' +
      '<button class="kit-btn ghost" type="button" id="kitBossBtn" title="Клавиша Esc">Шеф рядом</button>' +
      '<a class="kit-btn" href="' + back.href + '">' + back.label + '</a></div>';
    document.getElementById('kitBossBtn').addEventListener('click', function () { K.boss(true); });
    document.getElementById('kitAchBtn').addEventListener('click', function () { K.showAchievements(); });
    if (o.stats) K.stats(o.stats);
  };
  K.stats = function (defs) {
    var box = document.getElementById('kitStats');
    if (!box) return;
    box.innerHTML = defs.map(function (d) {
      return '<div class="kit-stat"><span>' + d[1] + '</span><b id="kst-' + d[0] + '">' + (d[2] == null ? '—' : d[2]) + '</b></div>';
    }).join('');
  };
  K.stat = function (k, v) { var el = document.getElementById('kst-' + k); if (el) el.textContent = v; };
  K.action = function (label, fn) {
    var box = document.getElementById('kitStats');
    var b = document.createElement('button'); b.type = 'button'; b.className = 'kit-btn ghost'; b.textContent = label;
    b.addEventListener('click', fn); box.appendChild(b); return b;
  };

  // ——— Тосты ———
  K.toast = function (text, ms) {
    var box = document.querySelector('.kit-toasts');
    if (!box) { box = document.createElement('div'); box.className = 'kit-toasts'; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    var t = document.createElement('div'); t.className = 'kit-toast'; t.textContent = text; box.appendChild(t);
    while (box.children.length > 3) box.removeChild(box.firstChild);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 300); }, ms || 2400);
  };

  // ——— Карточки поверх сцены ———
  K.card = function (o) {
    K.closeCard();
    var stage = o.global ? document.body : (document.querySelector('.kit-stage') || document.body);
    var ov = document.createElement('div'); ov.className = 'kit-over'; ov.id = 'kitOver';
    var h = '<div class="kit-card' + (o.wide ? ' wide' : '') + (o.fail ? ' fail' : '') + '" role="dialog" aria-modal="true">';
    if (o.stamp) h += '<div class="kit-stamp">' + o.stamp + '</div>';
    if (o.title) h += '<h2>' + o.title + '</h2>';
    if (o.text) h += '<p>' + o.text + '</p>';
    if (o.nums) h += '<div class="kit-nums">' + o.nums.map(function (n) { return '<div class="kit-num"><span>' + n[0] + '</span><b>' + n[1] + '</b></div>'; }).join('') + '</div>';
    h += '<div class="kit-card-btns">';
    (o.btns || []).forEach(function (b, i) {
      var cls = b[2] ? (' ' + b[2]) : (i ? ' ghost' : '');
      h += '<button type="button" class="kit-btn' + cls + '" data-i="' + i + '">' + b[0] + '</button>';
    });
    h += '</div></div>';
    ov.innerHTML = h; stage.appendChild(ov);
    Array.prototype.forEach.call(ov.querySelectorAll('[data-i]'), function (el) {
      el.addEventListener('click', function () {
        var b = o.btns[+el.getAttribute('data-i')];
        if (!b[3]) K.closeCard();
        if (b[1]) b[1]();
      });
    });
    var first = ov.querySelector('.kit-btn'); if (first) setTimeout(function () { first.focus(); }, 30);
  };
  K.closeCard = function () { var ov = document.getElementById('kitOver'); if (ov) ov.parentNode.removeChild(ov); };
  K.cardOpen = function () { return !!document.getElementById('kitOver'); };

  // ——— Пауза ———
  K.onPause = null;
  function pause(why) { if (typeof K.onPause === 'function') K.onPause(why); }
  document.addEventListener('visibilitychange', function () { if (document.hidden) pause('hidden'); });
  window.addEventListener('blur', function () { pause('blur'); });

  // ——— «Шеф рядом» (таблица Excel с пасхалкой про Олега) ———
  var bossEl = null, oldTitle = '';
  function buildBoss() {
    var cols = ['', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'];
    var rows = [
      ['Показатель', 'Q1', 'Q2', 'Q3', 'Q4', 'План', '% плана', 'Отв.', ''],
      ['Охват, тыс.', '1\u00A0284', '1\u00A0412', '1\u00A0377', '1\u00A0640', '1\u00A0600', '103%', 'SMM', ''],
      ['Переходы на\u00A0сайт', '18\u00A0420', '19\u00A0930', '17\u00A0860', '22\u00A0180', '22\u00A0000', '101%', 'SMM', ''],
      ['Заказы (зимний дроп)', '412', '448', '431', '548', '520', '105%', 'Продажи', ''],
      ['Доля VK\u00A0Шопсов, %', '8', '11', '15', '24', '20', '120%', 'Трафик', ''],
      ['CPL, руб.', '1\u00A0940', '1\u00A0870', '2\u00A0010', '1\u00A0790', '1\u00A0800', '99%', 'Маркетинг', ''],
      ['Бюджет, тыс. руб.', '780', '820', '832', '905', '900', '101%', 'Маркетинг', ''],
      ['ROMI, %', '146', '151', '139', '162', '160', '101%', 'Маркетинг', ''],
      ['', '', '', '', '', '', '', '', ''],
      ['Пропорция\u00A02027', '60%', '20%', '10%', '10%', '100%', 'Ок', 'Стратегия', ''],
      ['Комментарий', 'Докупить органический охват к\u00A031.12', '', '', '', '', '', 'Олег (не\u00A0в\u00A0сети с\u00A0корпоратива)', '']
    ];
    var html = '<div class="kb-title"><span>Отчёт_2026_финал_до_курантов.xlsx</span><span>Сохранено</span></div>' +
      '<div class="kb-menu"><span>Файл</span><span>Главная</span><span>Вставка</span><span>Разметка</span><span>Формулы</span><span>Данные</span><span>Рецензирование</span><span>Вид</span></div>' +
      '<div class="kb-fx"><b>F5</b><span>=СУММ(B5:E5)/4</span></div><div class="kb-grid"><table><colgroup><col style="width:36px"><col style="width:170px">';
    for (var c = 0; c < 8; c++) html += '<col style="width:98px">';
    html += '</colgroup><tr>';
    cols.forEach(function (c) { html += '<th>' + c + '</th>'; });
    html += '</tr>';
    for (var r = 0; r < 40; r++) {
      var row = rows[r] || ['', '', '', '', '', '', '', '', ''];
      html += '<tr' + (r === 0 ? ' class="h"' : '') + '><th>' + (r + 1) + '</th>';
      row.forEach(function (v, i) { html += '<td' + (i === 0 || i === 7 || (r === 10 && i === 1) ? ' class="l"' : '') + '>' + v + '</td>'; });
      html += '</tr>';
    }
    html += '</table></div><div class="kb-tabs"><span class="on">Свод</span><span>Каналы\u00A02027</span><span>Бюджет</span><button type="button" id="kbBack">Лист1</button></div>';
    bossEl = document.createElement('div'); bossEl.className = 'kit-boss'; bossEl.hidden = true; bossEl.innerHTML = html;
    document.body.appendChild(bossEl);
    bossEl.querySelector('#kbBack').addEventListener('click', function () { K.boss(false); });
  }
  K.boss = function (show) {
    if (!bossEl) buildBoss();
    if (show === undefined) show = bossEl.hidden;
    if (show === !bossEl.hidden) return;
    if (show) {
      pause('boss'); oldTitle = document.title; document.title = 'Отчёт_2026_финал_до_курантов.xlsx'; bossEl.hidden = false;
      K.unlock('boss_near');
    } else {
      bossEl.hidden = true; document.title = oldTitle;
    }
  };
  K.bossOn = function () { return !!bossEl && !bossEl.hidden; };
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { e.preventDefault(); K.boss(); }
  });

  window.Kit = K;
})();
