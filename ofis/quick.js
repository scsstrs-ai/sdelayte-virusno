/* «До курантов» — короткая партия на той же карте. Индекс ответа сохраняется
   только после выбора. В этой версии данные старой кампании не меняются. */
(() => {
'use strict';
const $=id=>document.getElementById(id), K=Kit;
const params=new URLSearchParams(location.search);
const role=params.get('side'), factory=role==='client', hero=factory?'Саша':'Женя';
const other=factory?'agency':'client', otherName=factory?'Женю':'Сашу';
const threshold=70, key='quick:1:'+role;
const challenge=params.get('beat');
const rival=/^(?:[0-9]0|100)$/.test(challenge)?Number(challenge):null;
const rounds=factory?[
  {
    id:'danya', go:'К Дане', job:'Ведёт соцсети',
    line:'Саш, Ника звонила. В январе в этом канале реклама под запретом. Угадай, что я поставил на 3 января?',
    clue:'В очереди · Ролик «Росы» с промокодом ДАНЯ',
    options:[
      ['Убери слово «реклама»',0,'Убрал. А промокод переименовать в НЕ_РЕКЛАМА?'],
      ['Сними пост с таймера. Ролик пригодится в VK',20,'Снял. Пульс снова двузначный.'],
      ['Удали пост вместе с исходниками',10,'Удалил. А у нас запасной Даня есть? Этот плачет.']
    ]
  },
  {
    id:'veronika', go:'К Веронике', job:'Главный технолог',
    line:'Даня просил сказать в камеру «Этот крем — база». Я спросила, какая именно. Он лёг. Переснимаем?',
    clue:'Дубль № 1 · «Эмульсионная, что ли?»',
    options:[
      ['Оставим этот дубль вместе со смехом Дани',20,'У нас первый комментарий. «Можно ещё с этой женщиной?» Это Даня.'],
      ['Давайте по бумажке. «Нежность в каждом…»',10,'…тюбике. А можно я вернусь в лабораторию? Там я ещё личность.'],
      ['А давайте вы станцуете в костюме тюбика?',0,'Хорошо. А вы в костюме крышечки.']
    ]
  },
  {
    id:'zhanna', go:'К Жанне', job:'Юрист',
    line:'Мы просто подарили Миле крем. Почему она просит продлить дедлайн?',
    clue:'На открытке · «С Новым годом! Ждём три сторис до 18:00»',
    options:[
      ['Дадим ей до завтра',0,'А на день рождения мы ей что подарим? Испытательный срок?'],
      ['Предложим ей отдельную платную съёмку',10,'Она согласна. Осталось познакомить эту идею с бюджетом.'],
      ['Извинимся. Подарок её, постов не ждём',20,'Она обрадовалась. Крем уже у мамы. Мама тоже переживала за дедлайн.']
    ]
  },
  {
    id:'inna', go:'К Инне', job:'Финансовый директор',
    line:'Саш, сколько уже заплатили блогерам? Только быстро. Сейчас мой припев.',
    clue:'Блогеры · Лере 30 000 ₽, Косте 40 000 ₽. Караоке · 35 000 ₽.',
    options:[
      ['105 000 ₽',0,'Я польщена. Но пока я пою для души.'],
      ['70 000 ₽',20,'Всё верно. А теперь отойди от колонки.'],
      ['40 000 ₽',10,'Это только Костя. Леру ты забыла. Она сейчас на бэк-вокале.']
    ]
  },
  {
    id:'polina', go:'К директору', job:'Генеральный директор',
    line:'Сашенька, вижу, ролик разлетелся. А сколько тюбиков у нас купили?',
    clue:'1 200 просмотров · 70 в корзине · 18 оплачено',
    options:[
      ['Семьдесят. Уже в корзине!',0,'У меня в корзине яхта, Сашенька. Вы видите у меня яхту?'],
      ['Пока знаю только про 1 200 просмотров',10,'Я тоже посмотрела. Причём шесть раз.'],
      ['Восемнадцать. И все оплачены',20,'Уже девятнадцать. Сашенька, а промокод ДАНЯ ещё действует?']
    ]
  }
]:[
  {
    id:'alina', go:'К Алине', job:'Работает с блогерами',
    line:'Блогер снял распаковку нашего крема. В кадре он, ёлка и крем. Чужой. До выхода час.',
    clue:'Наш тюбик у него. Он перепутал коробки.',
    options:[
      ['Пусть натянет на тюбик носок с логотипом',0,'Носок от другого клиента. Я уже боюсь спросить, чья ёлка.'],
      ['Отменяем выход. Пусть отдыхает',10,'Сняла с публикации. Теперь у него два крема и ни одной работы.'],
      ['Пусть снимет, как открывает вторую коробку',20,'Он говорит «А вот за этот мне и заплатили». Смеёмся всей студией.']
    ]
  },
  {
    id:'margo', go:'К Марго', job:'Арт-директор',
    line:'Клиент просит сделать логотип ещё крупнее. Если я увеличу его ещё раз, он будет у тебя дома.',
    clue:'Саша из «Росы» · «На телефоне вообще не видно, чей крем»',
    options:[
      ['Покажи тюбик крупно в первом кадре',20,'Теперь видно даже «Хранить в сухом месте». Клиент доволен.'],
      ['Отправь им макет для большого экрана',10,'На телевизоре всё супер. Осталось всем раздать телевизоры.'],
      ['Напиши «Роса» на лбу у блогера',0,'Он выставил отдельный счёт за вторую бровь.']
    ]
  },
  {
    id:'timur', go:'К Тимуру', job:'Аналитик',
    line:'Жень, у нас деньги на один ролик. Какой крутим, если «Росе» нужны заказы?',
    clue:'Блогер — 500 лайков, 3 заказа. Технолог — 50 лайков, 19 заказов. Цена одинакова.',
    options:[
      ['Блогера. Пятьсот лайков!',0,'Три заказа. Два из них мама блогера готова подтвердить.'],
      ['Технолога. Она продаёт лучше',20,'Она уже просит гримёрку. Это у нас теперь лаборатория № 2.'],
      ['Пока придержим деньги',10,'Деньги на месте. Заказы, впрочем, тоже.']
    ]
  },
  {
    id:'nika', go:'К Нике', job:'Аккаунт-менеджер',
    line:'В январе здесь уже нельзя размещать рекламу. А Саша говорит, что всё оплачено. Что предложим?',
    clue:'Съёмка оплачена. Публикация ещё нет. У блогера есть VK.',
    options:[
      ['Согласуем перенос в VK',20,'Саша прислала сердечко. За полтора года у нас с ней это впервые.'],
      ['Скажем после каникул',0,'Она уже звонит. Ты на громкой. С Новым годом!'],
      ['Откажемся от публикации и вернём ролик',10,'Ролик у нас. Теперь Саша спрашивает, где ей его показывать. Родным?']
    ]
  },
  {
    id:'ira', go:'К Ире', job:'Руководит агентством',
    line:'Без одной минуты семь. «Роса» просит одну маленькую правку. Команда уже в пуховиках.',
    clue:'«Всё супер! Только в ссылке на магазин опечатка». Пост выйдет в полночь.',
    options:[
      ['Созвать всех на короткий созвон',10,'Ссылку поправили. Созвон назвали «Пять минут». Закончился он в следующем году.'],
      ['Написать «Увидела» и закрыть ноутбук',0,'Пост вышел. С Новым годом, магазин сантехники!'],
      ['Поправить ссылку и сделать тестовый заказ',20,'Заказ прошёл. Пуховики не сняты. Вот это я понимаю, управление проектами.']
    ]
  }
];

const previous=K.get(key,null);
let picks=Array.isArray(previous?.picks)&&previous.picks.length<=rounds.length&&
  previous.picks.every(i=>Number.isInteger(i)&&i>=0&&i<3)?previous.picks:[];
const done=()=>picks.length===rounds.length;
const reply=i=>rounds[i].options[picks[i]];
const total=()=>picks.reduce((sum,_,i)=>sum+reply(i)[1],0);
const current=()=>rounds[picks.length];
const stage=$('stage'), cv=$('cv'), layer=$('layer'), panel=$('panel');
const blocked=()=>!layer.hidden||K.bossOn()||K.cardOpen();
const {W,npcs,looks}=KV.quarter(stage,cv,{blocked,onTalk:talk,placeOffer:position});
const p=W.player;
p.look=looks[role];
W.spots.forEach(s=>s.off=true);
npcs.polina.name='Полина Викторовна';
const spawn=factory?[5.5,13]:[62,8.5];
const safe=pos=>Array.isArray(pos)&&pos.length===2&&pos.every(Number.isFinite)&&W.free(...pos);
[p.x,p.y]=safe(previous?.position)?previous.position:spawn;
const target=()=>done()?null:npcs[current().id];
const arrow='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>';
const closeButton='<button id="dismiss" aria-label="Вернуться на карту">×</button>';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const portrait=(el,id)=>{
  const c=el.getContext('2d');
  c.save(); c.scale(el.width/42,el.height/42);
  W.person(c,21,58,looks[id]||npcs[id].look,{face:1,flip:1});c.restore();
  KV.portrait(el,id);
};
$('places').outerHTML='<div id="scoreboard"><div><strong id="points"></strong><small>Повышение от 70</small></div><div id="meter"></div></div>';
$('guide').remove();
$('identity').setAttribute('aria-label','Меню игры и выбор роли');
$('identity').querySelector('span').innerHTML=hero+'<small>Меню ↓</small>';
const avatar=$('identity').querySelector('canvas');
avatar.width=avatar.height=360;portrait(avatar,role);
$('pins').innerHTML='<button class="beacon"><i>!</i><span></span><em>'+arrow+'</em></button>';
const pin=$('pins').firstChild;
$('follow').innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v4m0 12v4M2 12h4m12 0h4M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0M12 11v2"/></svg>';
$('tools').insertAdjacentHTML('beforeend','<button id="music"></button>');
$('world').querySelector('footer').innerHTML='<div id="report" role="status"></div><button id="objective"></button>';
const report=$('report'), next=$('objective');
const track=new Audio();
track.loop=true;track.volume=.18;
let music=K.get('music',true), started=false;
function sound(){
  const label=music?'Выключить музыку':'Включить музыку';
  $('music').title=label;$('music').setAttribute('aria-label',label);
  $('music').setAttribute('aria-pressed',music);
  $('music').innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l6-5v16l-6-5H3Z '+(music?'M16 8q4 4 0 8M19 5q7 7 0 14':'M16 9l6 6m0-6-6 6')+'"/></svg>';
  if(!music||document.hidden||K.bossOn()||!started){track.pause();return}
  if(!track.src)track.src='december.mp3';
  track.play().catch(()=>{});
}
$('music').onclick=()=>{music=!music;started=true;K.set('music',music);sound()};
function unlock(e){
  if(!started&&!e.target.closest?.('#music,#hideGame,#dialogBoss')&&e.key!=='Escape'){
    started=true;sound();
  }
}
addEventListener('pointerdown',unlock);
addEventListener('keydown',unlock);
document.addEventListener('visibilitychange',sound);
sound();
function save(){
  K.set(key,{picks,position:[p.x,p.y],summary:done()?total()+' из 100':'Встреча '+(picks.length+1)+' из 5',
    task:done()?'Посмотреть результат':current().go,end:done()});
  K.set('quick:1:last',role);
}
function position(){
  const n=target();
  if(!n||blocked())return;
  const [u,v]=W.iso(n.x,n.y,0);
  const [x,y]=W.toScreen(u,v-(n.pose==='sit'?61:75));
  const w=pin.offsetWidth,h=pin.offsetHeight;
  const top=clamp(y-h,10,W.vh-h-12);
  const tools=$('tools');
  const right=top<tools.offsetTop+tools.offsetHeight+8?tools.offsetLeft-10:W.vw-10;
  const left=clamp(x-w/2,10,right-w);
  const dx=x-left-w/2,dy=y-top-h;
  pin.classList.toggle('edge',Math.hypot(dx,dy)>20);
  pin.style.setProperty('--angle',Math.atan2(dy,dx)+'rad');
  pin.style.transform='translate3d('+Math.round(left)+'px,'+Math.round(top)+'px,0)';
}
function lineOfReply(){
  const i=picks.length-1;
  const [_,gain,line]=reply(i);
  return '<canvas width="140" height="140"></canvas><div><small><b>+'+gain+'</b> '+
    npcs[rounds[i].id].name+'</small><span>'+line+'</span></div>';
}
function paint(){
  const score=total();
  $('points').textContent=score+' / 100';
  $('meter').innerHTML=rounds.map((_,i)=>'<i'+(i<picks.length?' data-gain="'+reply(i)[1]+'"':'')+'></i>').join('');
  $('scoreboard').setAttribute('aria-label',score+' из 100. Решений принято '+picks.length+' из 5.');
  W.objective=target();
  pin.hidden=done();
  if(!done()){
    pin.dataset.target=current().id;
    pin.querySelector('span').textContent=target().name;
    pin.setAttribute('aria-label',current().go);
  }
  if(!picks.length){
    const lead=rival!==null?'Вызов от друга · '+rival+' из 100':(factory?'Завод «Роса»':'Агентство «Родные»')+' · 26 декабря';
    report.innerHTML='<div><small>'+lead+'</small><span>Ты '+hero+'. '+
      (factory?'Спаси запуск крема':'Спаси кампанию «Росы»')+' за пять решений.</span></div>';
  }else{
    report.innerHTML=lineOfReply();
    portrait(report.querySelector('canvas'),rounds[picks.length-1].id);
  }
  next.innerHTML='<span><small>'+(done()?'5 из 5':'Встреча '+(picks.length+1)+' из 5')+
    '</small><b>'+(done()?'Мой результат':current().go)+'</b></span>'+arrow;
  position();
}
function stop(){ W.keys={};W.steer=W.pan=p.path=p.pending=null }
function walk(){
  if(blocked())return;
  if(done())return result();
  cv.focus({preventScroll:true});
  if(!W.goNpc(target()))K.toast('Подойди со стороны двери.');
}
pin.onclick=next.onclick=walk;
function show(kind,html,n){
  stop();
  W.speaker=n||null;W.spaceAbove=W.vh;
  W.o.portraitOffset=n?()=>innerWidth<=760?[0,panel.offsetHeight/2-42]:[panel.offsetWidth/2,0]:null;
  panel.innerHTML=closeButton+html;
  $('dismiss').onclick=close;
  layer.className=kind;layer.hidden=false;$('world').inert=true;
  panel.scrollTop=0;panel.focus({preventScroll:true});
}
function close(){
  layer.hidden=true;W.speaker=null;W.o.portraitOffset=null;
  $('world').inert=false;cv.focus({preventScroll:true});position();
}
function talk(n){
  if(blocked())return;
  if(n!==target()){
    const aside=['У меня обед. С ноября.','Всё, что срочно, я уже загадала.','Можно я просто постою у ёлки?'];
    K.toast(aside[picks.length%3]+(done()?'':' Тебя ждёт '+target().name+'.'));return;
  }
  const q=current();
  show('question',
    '<div class="who"><canvas width="162" height="162"></canvas><div><strong>'+n.name+
    '</strong><small>'+q.job+' · '+(picks.length+1)+' из 5</small></div></div>'+
    '<h2 id="title">'+q.line+'</h2><div class="evidence">'+q.clue+'</div>'+
    '<div class="answers">'+q.options.map(([option],i)=>'<button data-pick="'+i+'"><i>'+(i+1)+'</i>'+option+'</button>').join('')+'</div>',n);
  portrait(panel.querySelector('canvas'),q.id);
  panel.querySelectorAll('[data-pick]').forEach((button,i)=>button.onclick=()=>{
    if(current()!==q||K.bossOn()||layer.hidden)return;
    picks.push(i);
    save();paint();
    if(done())result();
    else{
      close();
      next.focus({preventScroll:true});
      if(!K.reduced)report.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0)'}],{duration:240});
    }
  });
}

function award(){
  const score=total();
  if(score===100)return factory?['Богиня дедлайнов','Даже «срочно» ждёт, пока я допью кофе.']:
    ['Богиня согласований','Я получила «ок» с первого раза. Письменно.'];
  if(score>=threshold)return factory?['Королева запуска','Спасла январь. В феврале меня не ищите.']:
    ['Укротительница правок','Клиент сказал «всё супер». И поставил точку.'];
  if(factory&&picks[3]===0)return ['Продюсер караоке','Записала сольник финотдела в расходы на блогеров.'];
  if(!factory&&picks[4]===1)return ['Королева сантехники','Продвигала крем. Продала три смесителя.'];
  if(score>=40)return ['Святая покровительница созвонов','Могла бы стать письмом, но выбрала карьеру.'];
  return ['Богиня «после праздников»','Планы на январь есть. Сам январь пока не в курсе.'];
}
function verdict(){
  return total()>=threshold?(factory?'Повышение! Теперь ты глава маркетинга.':'Повышение! Теперь ты ведёшь «Росу».'):'В этот раз без повышения';
}
function duel(){
  return rival===null?'':total()===rival?'Ничья! По '+rival+' из 100.':
    total()>rival?'Ты впереди на '+(total()-rival)+'!':'До счёта друга ещё '+(rival-total)+'.';
}
// Одну и ту же открытку показываем в игре, сохраняем и отдаём через меню телефона.
function drawCard(canvas,title,motto){
  const ctx=canvas.getContext('2d');
  const cream='#fff6e2',gold='#ffca85',wine='#650c1a';
  const grad=ctx.createRadialGradient(540,240,8,540,300,790);
  grad.addColorStop(0,'#ae2426');grad.addColorStop(1,'#470518');
  ctx.fillStyle=grad;ctx.fillRect(0,0,1080,960);
  ctx.textAlign='center';ctx.textBaseline='middle';
  function type(s,x,y,size,color,max=985,display=false){
    ctx.fillStyle=color;
    ctx.font=(display?'400 ':'600 ')+size+'px '+(display?'"TT Ricks", Georgia':'"Onest Local", Arial');
    ctx.fillText(s,x,y,max);
  }
  function circle(x,y,r,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  }
  function star(x,y,r,color){
    ctx.beginPath();ctx.moveTo(x,y-r);
    for(const [a,b] of [[1,0],[0,1],[-1,0],[0,-1]])ctx.quadraticCurveTo(x,y,x+a*r,y+b*r);
    ctx.fillStyle=color;ctx.fill();
  }
  ctx.lineWidth=3;ctx.strokeStyle='#ffdba296';
  ctx.beginPath();ctx.roundRect(23,23,1034,914,54);ctx.stroke();
  for(const sign of [-1,1]){
    for(const [dx,h,r] of [[400,148,43],[279,249,32],[172,102,18]]){
      const x=540+dx*sign;
      ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();
      star(x,h,r,gold);
      circle(x+sign*37,h+74,6,cream);
    }
    star(540+sign*425,769,42,gold);
    star(540+sign*362,700,14,cream);
  }
  circle(540,187,144,gold);circle(540,187,136,wine);
  ctx.save();ctx.beginPath();ctx.arc(540,187,130,0,Math.PI*2);ctx.clip();
  ctx.drawImage(avatar,410,57,260,260);ctx.restore();
  type(hero+'  /  '+(factory?'Завод «Роса»':'Агентство «Родные»'),540,376,36,gold);
  type(title,540,489,135,cream,961,true);
  type(motto,540,600,41,cream,951);
  ctx.fillStyle=gold;ctx.beginPath();ctx.roundRect(326,661,428,111,63);ctx.fill();
  type(total()+' / 100',540,722,72,wine);
  type(verdict(),540,825,42,cream);
  type('СДЕЛАЙТЕ ВИРУСНО!   ✦   СЁСТРЫ',540,895,27,gold);
}
function result(){
  const [title,motto]=award();
  const duelLine=duel();
  show('result',
    '<div class="last">'+lineOfReply()+'</div>'+
    '<h2 id="title" class="sr">'+title+'. '+motto+' '+total()+' из 100. '+verdict()+'</h2>'+
    '<canvas id="card" width="1080" height="960" aria-hidden="true"></canvas>'+
    '<div id="status" role="status">'+duelLine+'</div>'+
    '<div class="share"><button id="send">Поделиться</button><button id="png">Скачать PNG</button></div>'+
    '<div class="again"><button id="replay">Ещё раз</button><a href="?side='+other+'">За '+otherName+' →</a></div>');
  portrait(panel.querySelector('.last canvas'),rounds.at(-1).id);
  const card=$('card'),status=$('status'),send=$('send'),png=$('png');
  drawCard(card,title,motto);
  const link='https://scsstrs-ai.github.io/sdelayte-virusno/ofis/?side='+role+'&beat='+total();
  const text='Я — '+title+'. '+total()+' из 100 в «Сделайте вирусно!». '+(total()===100?'Повторишь?':'Обгонишь меня?')+' '+link;
  let file;
  function render(){
    if(!card.isConnected)return;
    drawCard(card,title,motto);
    card.toBlob(blob=>{if(blob)file=new File([blob],'sdelayte-virusno.png',{type:'image/png'})});
  }
  document.fonts.ready.then(render);
  if(!avatar.dataset.photo){
    const observer=new MutationObserver(()=>{observer.disconnect();render()});
    observer.observe(avatar,{attributes:true,attributeFilter:['data-photo']});
  }
  png.onclick=()=>{
    const a=document.createElement('a');
    a.download='sdelayte-virusno.png';a.href=card.toDataURL();a.click();
  };
  if(!navigator.share)send.textContent='Скопировать ссылку';
  send.onclick=async()=>{
    if(navigator.share){
      try{
        const data={text};
        if(file&&navigator.canShare?.({files:[file]}))data.files=[file];
        await navigator.share(data);return;
      }catch(err){if(err.name==='AbortError')return}
    }
    try{
      await navigator.clipboard.writeText(text);
      status.textContent='Твой результат и ссылка на игру скопированы.';
    }catch{
      const field=document.createElement('textarea');field.readOnly=true;field.value=text;
      field.setAttribute('aria-label','Скопируй вызов другу');status.replaceChildren(field);
      field.focus();field.select();
    }
  };
  $('replay').onclick=restart;
}
function restart(){
  picks=[];[p.x,p.y]=spawn;W.camInit=false;
  save();close();paint();
}
function menu(){
  show('menu','<h2 id="title">До курантов</h2>'+
    '<p>Нажми на имя или иди стрелками. Чтобы заговорить, нажми E. За ответ — 0, 10 или 20 очков. С 70 тебя повысят.</p>'+
    '<nav><button id="back">Вернуться в игру</button>'+
    '<a href="?side='+other+'">Играть за '+otherName+'</a>'+
    '<a href="?side=dvor">Во двор к мини-играм</a>'+
    '<a href="?side='+role+'&mode=story">Длинная версия · пять дней</a>'+
    '<a href="../">На главную</a></nav>');
  $('back').onclick=close;
}
$('identity').onclick=menu;
$('follow').onclick=()=>{W.pan=null;cv.focus()};
function zoom(delta){W.zoomLevel=clamp((W.zoomLevel||0)+delta,-3,3);W.resize()}
$('zoomIn').onclick=()=>zoom(1);
$('zoomOut').onclick=()=>zoom(-1);
cv.addEventListener('wheel',e=>{e.preventDefault();zoom(-Math.sign(e.deltaY)*.35)},{passive:false});
addEventListener('keydown',e=>{
  if(layer.hidden||K.bossOn()||e.repeat||e.metaKey||e.ctrlKey||e.altKey)return;
  if(/^[123]$/.test(e.key))panel.querySelector('[data-pick="'+(Number(e.key)-1)+'"]')?.click();
  if(e.key==='Tab'){
    const items=[...layer.querySelectorAll('a,button:enabled,textarea')].filter(b=>b.offsetWidth);
    if(e.shiftKey&&(document.activeElement===panel||document.activeElement===items[0])){e.preventDefault();items.at(-1).focus()}
    else if(!e.shiftKey&&document.activeElement===items.at(-1)){e.preventDefault();items[0].focus()}
  }
});
const boss=K.boss;
K.boss=show=>{
  boss(show);W.paused=K.bossOn();W.keys={};
  $('world').inert=W.paused||!layer.hidden;layer.inert=W.paused;sound();
};
$('hideGame').onclick=()=>K.boss(true);
W.resize();W.bind();paint();W.start();save();
new ResizeObserver(()=>{W.resize();if(W.speaker)W.spaceAbove=W.vh}).observe(stage);
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
if(done())result();
else if(params.has('menu'))menu();
if(K.temporary)K.toast('Прогресс сохранится только до закрытия страницы.');
})();
