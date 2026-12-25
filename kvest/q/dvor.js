/* 7 зимних поручений во дворе Челябинска. Привязаны к 6 мини-играм и связи между заводом «Роса» и студией «Сёстры». */
(function () {
  function q(o) { o.side = 'dvor'; o.grade = 1; o.tag = 'Зимний двор'; o.when = 'перерыв у\u00A0ёлки'; KV.quest(o); }

  // 1. Ксюша, беседка: «Контент-план»
  q({
    id: 'd1', title: 'Охват до\u00A0курантов', giver: 'ksusha', start: 'start',
    intro: 'У\u00A0Ксюши не\u00A0сходится сетка на\u00A0неделю 28.12–03.01. Таблица открыта на\u00A0ноутбуке в\u00A0беседке.',
    steps: [
      { t: 'Поговорить с\u00A0Ксюшей в\u00A0беседке', done: 'took' },
      { t: 'Набрать 1500 в\u00A0«Контент-плане»', done: function (f, api) { return api.played('kontent-plan', 1500); } },
      { t: 'Вернуться к\u00A0Ксюше', done: 'fin' }
    ],
    hint: function (f, api) { return !f.took || api.played('kontent-plan', 1500) ? ['ksusha'] : ['kontent-plan']; },
    talk: { ksusha: function (f, api) { return api.played('kontent-plan', 1500) ? 'back' : 'wait'; } },
    nodes: {
      start: { who: 'ksusha', text: 'Выручай: не\u00A0складывается сетка на\u00A0новогоднюю неделю. Наберёшь 1500\u00A0охвата? 31-е декабря даёт двойной!', choices: [
        { t: 'Погнали, сейчас разложу.', set: { took: 1 } },
        { t: 'С\u00A0тебя пихтовый раф в\u00A0«Воронке».', set: { took: 1, deal: 1 } }
      ] },
      wait: { who: 'ksusha', text: 'Ноутбук прямо тут, в\u00A0беседке. Закрывай строки и\u00A0дни целиком.' },
      back: { who: 'ksusha', text: 'Полторы тысячи! Можно спокойно идти резать оливье.', choices: [
        { t: 'С\u00A0наступающим!', set: { fin: 1 }, end: 'ok' }
      ] }
    },
    endings: {
      ok: { stamp: 'План на\u00A0неделю', title: 'Отложка готова', text: function (f) { return 'Сетка ушла в\u00A0публикацию.' + (f.deal ? ' Пихтовый раф уже ждёт в\u00A0«Воронке».' : ''); } }
    }
  });

  // 2. Света, зимняя веранда: «Правки»
  q({
    id: 'd2', title: 'Правки на\u00A0веранде', giver: 'sveta', start: 'start',
    intro: 'Свете накидали предновогодних правок: «снежинок больше, но\u00A0не\u00A0зимне». Помогите разобрать один созвон.',
    steps: [
      { t: 'Поговорить со\u00A0Светой на\u00A0веранде', done: 'took' },
      { t: 'Пройти созвон в\u00A0«Правках»', done: function (f, api) { return api.played('pravki'); } },
      { t: 'Вернуться к\u00A0Свете', done: 'fin' }
    ],
    hint: function (f, api) { return !f.took || api.played('pravki') ? ['sveta'] : ['pravki']; },
    talk: { sveta: function (f, api) { return api.played('pravki') ? 'back' : 'wait'; } },
    nodes: {
      start: { who: 'sveta', text: 'Прислали: «увеличьте лого, уберите промокод из\u00A0закрепа, добавьте снежинок». Разберёшь?', choices: [
        { t: 'Да, выпей пока чаю.', set: { took: 1 } }
      ] },
      wait: { who: 'sveta', text: 'Правки на\u00A0веранде. Три одинаковые сгорают разом.' },
      back: { who: 'sveta', text: 'Свобода! С\u00A0меня открытка без\u00A0единого QR-кода.', choices: [
        { t: 'Ловлю на\u00A0слове.', set: { fin: 1 }, end: 'ok' }
      ] }
    },
    endings: {
      ok: { stamp: 'Макет принят', title: 'Правки разобраны', text: 'Света закрыла Фигму и\u00A0впервые за\u00A0декабрь улыбнулась.' }
    }
  });

  // 3. Дима, корт: «Три KPI в ряд»
  q({
    id: 'd3', title: 'Квартал на\u00A0корте', giver: 'dima', start: 'start',
    intro: 'Дима сторожит перегретые ставки и\u00A0просит закрыть IV\u00A0квартал на\u00A0табло у\u00A0зимнего корта.',
    steps: [
      { t: 'Поговорить с\u00A0Димой', done: 'took' },
      { t: 'Сыграть партию в\u00A0«Три KPI в\u00A0ряд»', done: function (f, api) { return api.played('kpi'); } },
      { t: 'Вернуться к\u00A0Диме', done: 'fin' }
    ],
    hint: function (f, api) { return !f.took || api.played('kpi') ? ['dima'] : ['kpi']; },
    talk: { dima: function (f, api) { return api.played('kpi') ? 'back' : 'wait'; } },
    nodes: {
      start: { who: 'dima', text: 'Ставки в\u00A0декабре улетели. Закрой показатели на\u00A0корте, пока год не\u00A0закрыли.', choices: [
        { t: 'Иду, держи бюджет.', set: { took: 1 } }
      ] },
      wait: { who: 'dima', text: 'Табло прямо у\u00A0корта. Четыре в\u00A0ряд сносят строку и\u00A0столбец.' },
      back: { who: 'dima', text: 'Красиво! Теперь можно двигаться без\u00A0суеты.', choices: [
        { t: 'До\u00A0января!', set: { fin: 1 }, end: 'ok' }
      ] }
    },
    endings: {
      ok: { stamp: 'Q4\u00A0закрыт', title: 'Показатели сошлись', text: 'Дима выдохнул и\u00A0пошёл на\u00A0перерыв за\u00A0пуншем.' }
    }
  });

  // 4. Лёша, дорожка у клумбы: «Змейка согласований»
  q({
    id: 'd4', title: 'Визы вокруг ёлки', giver: 'lesha', start: 'start',
    intro: 'Лёша наматывает круги с\u00A0новогодним макетом — проведите документ через отделы в\u00A0«Змейке согласований».',
    steps: [
      { t: 'Поговорить с\u00A0Лёшей', done: 'took' },
      { t: 'Сыграть в\u00A0«Змейку согласований»', done: function (f, api) { return api.played('soglasovanie'); } },
      { t: 'Вернуться к\u00A0Лёше', done: 'fin' }
    ],
    hint: function (f, api) { return !f.took || api.played('soglasovanie') ? ['lesha'] : ['soglasovanie']; },
    talk: { lesha: function (f, api) { return api.played('soglasovanie') ? 'back' : 'wait'; } },
    nodes: {
      start: { who: 'lesha', text: 'Хожу кругами, как\u00A0наш макет! Собери визы отделов, пока ноги не\u00A0замёрзли.', choices: [
        { t: 'Беру макет.', set: { took: 1 } }
      ] },
      wait: { who: 'lesha', text: 'Табличка «Согласования →» прямо у\u00A0клумбы.' },
      back: { who: 'lesha', text: 'Есть подпись! Мой шагомер в\u00A0восторге.', choices: [
        { t: 'Отдыхай.', set: { fin: 1 }, end: 'ok' }
      ] }
    },
    endings: {
      ok: { stamp: 'Все визы', title: 'Документ прошёл круг', text: 'Ни\u00A0один отдел не\u00A0потерял макет.' }
    }
  });

  // 5. Тёма, лавочка под пледом: «Комментарии»
  q({
    id: 'd5', title: 'Новогодняя модерация', giver: 'tema', start: 'start',
    intro: 'Стажёр Тёма греется под\u00A0пледом, а\u00A0под\u00A0постом «Росы» набежали спам-боты.',
    steps: [
      { t: 'Разбудить Тёму на\u00A0лавочке', done: 'took' },
      { t: 'Сыграть в\u00A0«Комментарии»', done: function (f, api) { return api.played('kommentarii'); } },
      { t: 'Вернуться к\u00A0Тёме', done: 'fin' }
    ],
    hint: function (f, api) { return !f.took || api.played('kommentarii') ? ['tema'] : ['kommentarii']; },
    talk: { tema: function (f, api) { return api.played('kommentarii') ? 'back' : 'wait'; } },
    nodes: {
      start: { who: 'tema', text: 'Я\u00A0не\u00A0сплю, я\u00A0думаю о\u00A0концепции… Спрячь, пожалуйста, спамеров под\u00A0постом у\u00A0ёлки.', choices: [
        { t: 'Хорошо, спи дальше.', set: { took: 1 } }
      ] },
      wait: { who: 'tema', text: 'Сапёр «Комментарии» — у\u00A0большой ёлки.' },
      back: { who: 'tema', text: 'Спасибо! Пять минут — и\u00A0я\u00A0стажёр месяца.', choices: [
        { t: 'Точно.', set: { fin: 1 }, end: 'ok' }
      ] }
    },
    endings: {
      ok: { stamp: 'Чистый пост', title: 'Хейтеры и\u00A0боты спрятаны', text: 'Под\u00A0постом остались только добрые поздравления.' }
    }
  });

  // 6. Олег, кофейня «Воронка»: «Воронка»
  q({
    id: 'd6', title: 'До\u00A0сделки за\u00A0один раф', giver: 'oleg', start: 'start',
    intro: 'Олег скрывается у\u00A0кофейни от\u00A0таблицы Excel и\u00A0спорит, что\u00A0показы не\u00A0долетают до\u00A0покупки.',
    steps: [
      { t: 'Поговорить с\u00A0Олегом у\u00A0«Воронки»', done: 'took' },
      { t: 'Сыграть в\u00A0«Воронку»', done: function (f, api) { return api.played('voronka'); } },
      { t: 'Вернуться к\u00A0Олегу', done: 'fin' }
    ],
    hint: function (f, api) { return !f.took || api.played('voronka') ? ['oleg'] : ['voronka']; },
    talk: { oleg: function (f, api) { return api.played('voronka') ? 'back' : 'wait'; } },
    nodes: {
      start: { who: 'oleg', text: 'Тсс, в\u00A0таблице я\u00A0«не\u00A0в\u00A0сети». Скинешь пару показов в\u00A0«Воронку»?', choices: [
        { t: 'Без\u00A0вопросов, никому не\u00A0скажу.', set: { took: 1 } }
      ] },
      wait: { who: 'oleg', text: 'Вход в\u00A0«Воронку» прямо за\u00A0моей спиной.' },
      back: { who: 'oleg', text: 'Ого, реальные заказы. Ладно, возвращаюсь в\u00A0Excel.', choices: [
        { t: 'Удачи!', set: { fin: 1 }, end: 'ok' }
      ] }
    },
    endings: {
      ok: { stamp: 'Воронка сошлась', title: 'Олег вернулся в\u00A0строй', text: 'Договорились, что\u00A0на\u00A0корпоративе об\u00A0этом никто не\u00A0вспомнит.' }
    }
  });

  // 7. Тамара Ивановна: курьерский квест между заводом «Роса» и рекламным агентством!
  q({
    id: 'd7', title: 'Акт через сугробы', giver: 'tamara', start: 'start',
    intro: 'Тамара Ивановна просит занести годовой акт из\u00A0бухгалтерии «Росы» (слева) в\u00A0бухгалтерию агентства (справа) через зимний двор.',
    steps: [
      { t: 'Взять годовой акт у\u00A0Тамары Ивановны', done: 'took' },
      { t: 'Заверить у\u00A0Инны Борисовны на\u00A0заводе «Роса» (слева)', done: 'rosa' },
      { t: 'Передать Людмиле Сергеевне в\u00A0агентстве (справа)', done: 'sisters' },
      { t: 'Вернуться к\u00A0Тамаре Ивановне во\u00A0двор', done: 'fin' }
    ],
    hint: function (f) { return !f.took ? ['tamara'] : !f.rosa ? ['inna'] : !f.sisters ? ['lyuda'] : ['tamara']; },
    talk: {
      tamara: function (f) { return f.sisters ? 'back' : 'wait'; },
      inna: function (f) { return f.took && !f.rosa ? 'inna1' : null; },
      lyuda: function (f) { return f.rosa && !f.sisters ? 'lyuda1' : null; }
    },
    nodes: {
      start: { who: 'tamara', text: 'Прогуляйся, пока тепло: возьми акт, подпиши у\u00A0Инны на\u00A0заводе слева и\u00A0отнеси Люде в\u00A0агентство справа.', choices: [
        { t: 'Беру папку, заодно посмотрю оба корпуса.', set: { took: 1 }, item: '+Годовой акт' }
      ] },
      wait: { who: 'tamara', text: 'Сначала к\u00A0Инне на\u00A0завод слева, потом к\u00A0Люде в\u00A0агентство справа.' },
      inna1: { who: 'inna', text: 'О, бумага с\u00A0полями! Подписываю не\u00A0глядя. Неси теперь через двор к\u00A0Людмиле.', choices: [
        { t: 'Бегу через ёлку в\u00A0агентство!', set: { rosa: 1 }, item: '+Подписанный акт' }
      ] },
      lyuda1: { who: 'lyuda', text: 'Ну\u00A0наконец-то нормальный человек с\u00A0бумагой. Ставлю печать — Тамаре привет!', choices: [
        { t: 'Спасибо, бегу обратно во\u00A0двор!', set: { sisters: 1 }, item: '-Годовой акт' }
      ] },
      back: { who: 'tamara', text: 'Принято! Вот теперь точно можно встречать 2027\u00A0год.', choices: [
        { t: 'С\u00A0наступающим!', set: { fin: 1 }, end: 'ok' }
      ] }
    },
    endings: {
      ok: { stamp: 'Связной квартала', title: 'Оба корпуса сошлись', text: 'Годовой акт закрыт до\u00A0боя курантов — бухгалтерии обоих зданий довольны.' }
    }
  });
})();
