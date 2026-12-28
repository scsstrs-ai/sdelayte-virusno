/* «До курантов» — короткая партия на той же карте. Индекс ответа сохраняется
   только после выбора. В этой версии данные старой кампании не меняются. */
(() => {
'use strict';
const $=id=>document.getElementById(id), K=Kit;
const params=new URLSearchParams(location.search);
const role=params.get('side'), factory=role==='client', hero=factory?'Саша':'Женя';
const other=factory?'agency':'client', otherName=factory?'Женю':'Сашу';
const script=factory?KV.quickSasha:KV.quickZhenya;
const threshold=30, maxScore=50, key='quick:2:'+role;
const company=factory?'Завод «Роса»':'Агентство «Родные»';
const challenge=params.get('beat');
const rival=/^-?(10|30|50)$/.test(challenge)?Number(challenge):null;
const number=n=>String(n).replace('-','−');
const delta=n=>(n>=0?'+':'')+number(n);
const rounds=script.rounds;
const previous=K.get(key,null);
let picks=Array.isArray(previous?.picks)&&previous.picks.length<=rounds.length&&
  previous.picks.every(i=>Number.isInteger(i)&&i>=0&&i<3)?previous.picks:[];
let introduced=picks.length>0||previous?.introduced===true;
let phase=previous?.phase==='reply'&&picks.length?'reply':'map';
const done=()=>picks.length===rounds.length;
const reply=i=>rounds[i].options[picks[i]];
const total=()=>picks.reduce((sum,_,i)=>sum+reply(i)[1],0);
const current=()=>rounds[picks.length];
const stage=$('stage'), cv=$('cv'), layer=$('layer'), panel=$('panel');
const blocked=()=>!layer.hidden||K.bossOn()||K.cardOpen();
const {W,npcs,looks}=KV.quarter(stage,cv,{blocked,onTalk:talk,onSpot:talk,placeOffer:position});
const p=W.player;
p.look=looks[role];
W.spots.forEach(s=>s.off=true);
npcs.polina.name='Полина Викторовна';
const spawn=factory?[5.5,13]:[62,8.5];
const safe=pos=>Array.isArray(pos)&&pos.length===2&&pos.every(Number.isFinite)&&W.free(...pos);
[p.x,p.y]=safe(previous?.position)?previous.position:spawn;
const phone={id:'desk_phone',name:'Телефон Саши',x:3.1,y:12.12,tx:3.15,ty:10.98,tz:43,hr:.58};
if(factory){
  W.spots.push(phone);
  // Алина заехала на завод за подарками. Подход у левого края стола.
  Object.assign(npcs.alina,{x:12.9,y:16.3,ax:11.9,ay:16.4,face:1,flip:-1});
  W.prop(10001,ctx=>{
    const [x,y]=W.iso(3.12,11.25,39);
    ctx.save();ctx.translate(x,y);
    ctx.rotate(-.2+(!K.reduced&&!phone.off?Math.sin(W.t*28)*.09:0));
    ctx.fillStyle='#421221';W.rr(ctx,-7,-12,14,24,3);ctx.fill();
    ctx.fillStyle=phone.off?'#d5ab94':'#ffcb76';ctx.fillRect(-5,-9,10,16);ctx.restore();
  });
  W.prop(10002,()=>{
    for(const [x,y,h,c] of [[13.45,17.25,15,'#a3232e'],[13.98,17.05,20,'#326651'],[14.45,17.36,11,'#a3232e']]){
      W.box(x,y,25,.39,.36,h,c);
      W.box(x,y,25+h,.42,.38,3,'#f9be70');
      W.box(x,y+.01,25,.075,.39,h+4,'#ffdfa2');
    }
  });
}
const target=()=>done()?null:current().spot?phone:npcs[current().id];
const arrow='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>';
const closeButton='<button id="dismiss" aria-label="Вернуться на карту">×</button>';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const portrait=(el,id)=>{
  const c=el.getContext('2d');
  c.save(); c.scale(el.width/42,el.height/42);
  W.person(c,21,58,looks[id]||npcs[id].look,{face:1,flip:1});c.restore();
  KV.portrait(el,id);
};
$('places').outerHTML='<div id="scoreboard"><div><strong id="points"></strong><small>Повышение от '+threshold+'</small></div><div id="meter"></div></div>';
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
  K.set(key,{picks,phase,introduced,position:[p.x,p.y],summary:done()?number(total())+' из '+maxScore:'Встреча '+(picks.length+1)+' из 5',
    task:done()?'Посмотреть результат':current().go,end:done()});
  K.set('quick:1:last',role);
}
function position(){
  const n=target();
  if(!n||blocked())return;
  const [u,v]=W.iso(n.tx??n.x,n.ty??n.y,n.tz||0);
  const [x,y]=W.toScreen(u,v-(n===phone?23:n.pose==='sit'?61:75));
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
function paint(){
  const score=total();
  $('points').textContent=number(score)+' / '+maxScore;
  $('meter').innerHTML=rounds.map((_,i)=>'<i'+(i<picks.length?' data-gain="'+reply(i)[1]+'"':'')+'></i>').join('');
  $('scoreboard').setAttribute('aria-label',number(score)+' из '+maxScore+'. Решений принято '+picks.length+' из 5.');
  phone.off=!factory||picks.length>0;
  W.objective=target();
  pin.hidden=done();
  if(!done()){
    pin.dataset.target=target().id;
    pin.querySelector('span').textContent=target().name;
    pin.setAttribute('aria-label',current().go);
  }
  if(!picks.length){
    const lead=rival!==null?'Вызов от друга · '+number(rival)+' из '+maxScore:company+' · 26 декабря';
    report.innerHTML='<div><small>'+lead+'</small><span>'+
      script.first+'</span></div>';
  }else{
    const i=picks.length-1;
    const [,gain]=reply(i);
    const line=done()?verdict():rounds[i].bridge[0][1];
    report.innerHTML='<div><small><b>'+delta(gain)+'</b> '+rounds[i].chapter+'</small><span>'+line+'</span></div>';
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
  if(!(target()===phone?W.goSpot(phone):W.goNpc(target())))K.toast('Подойди со стороны двери.');
}
pin.onclick=next.onclick=walk;
function show(kind,html,n){
  stop();
  W.speaker=n||null;W.spaceAbove=W.vh;
  W.o.portraitOffset=n?()=>innerWidth<=760&&innerHeight>560?
    [0,panel.offsetHeight/2]:[panel.offsetWidth/2,0]:null;
  panel.innerHTML=closeButton+html;
  $('dismiss').onclick=()=>{close();phase='map';save()};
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
    K.toast(aside[picks.length%3]+(done()?'':target()===phone?' У тебя телефон звонит!':' Тебя ждёт '+target().name+'.'));return;
  }
  ask(current(),n);
}

// Короткий пролог. Переходы идут по нажатию, камера не задерживает игрока.
let phoneAudio;
function ring(){
  if(!music||K.bossOn()||document.hidden||!window.AudioContext)return;
  try{
    phoneAudio??=new AudioContext();
    const ctx=phoneAudio;
    for(const offset of [.04,.33])for(const hz of [440,480]){
      const oscillator=ctx.createOscillator(),gain=ctx.createGain(),at=ctx.currentTime+offset;
      oscillator.frequency.value=hz;
      oscillator.connect(gain).connect(ctx.destination);
      gain.gain.setValueAtTime(0,at);
      gain.gain.linearRampToValueAtTime(.026,at+.025);
      gain.gain.setValueAtTime(.026,at+.13);
      gain.gain.linearRampToValueAtTime(0,at+.21);
      oscillator.start(at);oscillator.stop(at+.22);
    }
  }catch{ /* Значок входящего звонка виден и без звука. */ }
}
function startDay(){
  W.o.cameraCue=null;introduced=true;
  document.body.classList.remove('opening');
  close();save();paint();if(!picks.length&&factory)ring();
  next.focus({preventScroll:true});
}
function intro(index=0){
  const frame=script.intro[index];
  document.body.classList.add('opening');
  show('intro',
    '<div class="who"><canvas width="210" height="210"></canvas><div><strong>26 декабря · '+(factory?'09:00':'08:57')+'</strong>'+
    '<small>'+company+(factory?' · Маркетинг':' · Проект «Роса»')+'</small></div></div>'+
    '<h2 id="title">'+frame.title+'</h2>'+
    frame.copy.map(s=>'<p>'+s+'</p>').join('')+
    (index?'<div class="rules">'+script.rules+' Можно один раз ошибиться. Мы же все люди. Особенно в декабре.</div>':'')+
    '<div class="step"><button id="begin">'+frame.button+arrow+'</button></div>'+
    '<button id="introAlt">'+(index?'← Назад':'Пропустить знакомство')+'</button>');
  $('dismiss').hidden=true;
  portrait(panel.querySelector('canvas'),role);
  $('begin').onclick=index?startDay:()=>intro(1);
  $('introAlt').onclick=index?()=>intro():startDay;
  const from=index?[W.cam.x,W.cam.y]:W.iso(34.5,10.5);
  const to=factory?(index?W.iso(22,11.1):W.iso(5.4,12.7)):
    (index?W.iso(npcs.nika.x,npcs.nika.y):W.iso(58.6,10.3));
  let time=0;
  W.o.cameraCue=dt=>{
    time+=dt;
    const u=K.reduced?1:Math.min(1,time/(index?1.2:2.5));
    const eased=u*u*(3-2*u);
    W.zoom=W.baseZoom*(1+(index ? .34 : .1)*eased);
    const bottom=innerWidth<=760&&innerHeight>560;
    const offset=(panel.offsetWidth+32)/2/W.zoom;
    W.cam.x=from[0]+(to[0]-from[0]+(bottom?0:offset))*eased;
    W.cam.y=from[1]+(to[1]-from[1]+(bottom?panel.offsetHeight/2/W.zoom:0))*eased;
  };
}
const speaker=id=>id===role?hero:npcs[id].name;
function dialogue(lines){
  return lines.map(([id,text])=>id?
    '<p class="'+(id===role?'mine':'theirs')+'"><strong>'+speaker(id)+'</strong> — '+text+'</p>':
    '<p class="direction">'+text+'</p>').join('');
}
function byline(q,i){
  return '<div class="who"><canvas width="150" height="150"></canvas><div><strong>'+speaker(q.id)+
    '</strong><small>'+q.job+' · '+(i+1)+' из 5</small></div></div>';
}
function ask(q,n){
  show('question decision',byline(q,picks.length)+
    '<h2 id="title">'+q.chapter+'</h2>'+
    (q.lead?'<div class="lead">'+dialogue(q.lead)+'</div>':'')+
    '<p class="prompt">'+q.line+'</p>'+
    '<div class="answers">'+q.options.map(([option],i)=>'<button data-pick="'+i+'"><i>'+(i+1)+'</i>'+option+'</button>').join('')+'</div>'+
    (q.note?'<small class="note">'+q.note+'</small>':''),n);
  portrait(panel.querySelector('canvas'),q.id);
  panel.querySelectorAll('[data-pick]').forEach((button,i)=>button.onclick=()=>{
    if(current()!==q||K.bossOn()||layer.hidden)return;
    picks.push(i);phase='reply';save();paint();reaction();
  });
}
function reaction(){
  const i=picks.length-1,q=rounds[i];
  const [,gain,lines]=reply(i);
  const end=done(),person=q.spot?phone:npcs[q.id];
  const followup=end?(total()>=threshold?script.promoted:script.party):q.bridge;
  show('response',byline(q,i)+
    '<h2 id="title"><b class="'+(gain<0?'minus':'plus')+'">'+delta(gain)+'</b> '+number(total())+' из '+maxScore+'</h2>'+
    '<div class="speech">'+dialogue(lines)+'</div>'+
    '<div class="bridge">'+(end?'<div class="epilogue">Решение директора</div>':'')+dialogue(followup)+'</div>'+
    '<div class="step"><button id="continue">'+(end?'Мой результат':current().go)+arrow+'</button></div>',person);
  portrait(panel.querySelector('canvas'),q.id);
  $('continue').onclick=()=>{
    if(K.bossOn())return;
    phase='map';save();
    if(end)result();
    else{close();walk()}
  };
}

function verdict(){
  return total()>=threshold?(factory?'Повышение! Теперь ты глава маркетинга.':'Повышение! Теперь ты руководишь группой.'):'В этот раз без повышения';
}
function duel(){
  return rival===null?'':total()===rival?'Ничья! У обоих '+number(rival)+' из '+maxScore+'.':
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
  type(hero+'  /  '+company,540,376,36,gold);
  // Длинные подписи делим на строки, чтобы их было видно и на телефоне.
  ctx.font='600 40px "Onest Local", Arial';
  const two=ctx.measureText(motto).width>950;
  type(title,540,two?471:489,Math.min(135,2900/title.length),cream,961,true);
  if(two){
    const words=motto.split(' ');
    const breaks=words.slice(1).map((_,j)=>[words.slice(0,j+1).join(' '),words.slice(j+1).join(' ')]);
    ctx.font='600 40px "Onest Local", Arial';
    const width=pair=>Math.max(...pair.map(t=>ctx.measureText(t).width));
    const pair=breaks.sort((a,b)=>width(a)-width(b))[0];
    pair.forEach((s,j)=>type(s,540,571+j*46,40,cream,955));
  }else type(motto,540,600,41,cream,951);
  ctx.fillStyle=gold;ctx.beginPath();ctx.roundRect(326,661,428,111,63);ctx.fill();
  type(number(total())+' / '+maxScore,540,722,72,wine);
  type(verdict(),540,825,42,cream);
  type('СДЕЛАЙТЕ ВИРУСНО!   ✦   СЁСТРЫ',540,895,27,gold);
}
function result(){
  const [title,motto]=script.cards[total()];
  const duelLine=duel();
  show('result',
    '<div class="cardCaption">Твой результат</div>'+
    '<h2 id="title" class="sr">'+title+'. '+motto+' '+number(total())+' из '+maxScore+'. '+verdict()+'</h2>'+
    '<canvas id="card" width="1080" height="960" aria-hidden="true"></canvas>'+
    '<div id="status" role="status">'+duelLine+'</div>'+
    '<div class="share"><button id="send">Поделиться</button><button id="png">Скачать PNG</button></div>'+
    '<div class="again"><button id="replay">Ещё раз</button><a href="?side='+other+'">За '+otherName+' →</a></div>');
  const card=$('card'),status=$('status'),send=$('send'),png=$('png');
  drawCard(card,title,motto);
  const link='https://scsstrs-ai.github.io/sdelayte-virusno/ofis/?side='+role+'&beat='+total();
  const text='Я — '+title+'. '+number(total())+' из '+maxScore+' в «Сделайте вирусно!». '+(total()===maxScore?'Повторишь?':'Обгонишь меня?')+' '+link;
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
  picks=[];phase='map';[p.x,p.y]=spawn;W.camInit=false;
  save();close();paint();
}
function menu(){
  show('menu','<h2 id="title">До курантов</h2>'+
    '<p>Нажми на имя или иди стрелками. Чтобы заговорить, нажми E. '+script.rules+'</p>'+
    '<nav><button id="back">Вернуться в игру</button>'+
    '<button id="opening">Посмотреть знакомство</button>'+
    '<a href="?side='+other+'">Играть за '+otherName+'</a>'+
    '<a href="?side=dvor">Во двор к мини-играм</a>'+
    '<a href="?side='+role+'&mode=story">Длинная версия · пять дней</a>'+
    '<a href="../">На главную</a></nav>');
  $('back').onclick=close;
  $('opening').onclick=()=>intro();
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
  if(W.paused&&phoneAudio){phoneAudio.close().catch(()=>{});phoneAudio=null}
};
$('hideGame').onclick=()=>K.boss(true);
W.resize();W.bind();paint();W.start();save();
new ResizeObserver(()=>{
  W.resize();
  if(W.speaker)W.spaceAbove=W.vh;
  W.draw();
}).observe(stage);
const more=$('readFurther');
function checkScroll(){
  more.hidden=layer.hidden||panel.scrollHeight-panel.clientHeight-panel.scrollTop<5;
}
panel.addEventListener('scroll',checkScroll,{passive:true});
new ResizeObserver(checkScroll).observe(panel);
new MutationObserver(checkScroll).observe(panel,{childList:true});
more.onclick=()=>panel.scrollBy({top:Math.max(70,panel.clientHeight-52),behavior:K.reduced?'instant':'smooth'});
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
if(!introduced)intro();
else if(phase==='reply')reaction();
else if(done())result();
else if(params.has('menu'))menu();
if(K.temporary)K.toast('Прогресс сохранится только до закрытия страницы.');
})();
