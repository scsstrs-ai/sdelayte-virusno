/* Игровое состояние отделено от оформления карты. В сохранении только данные.
   У обеих героинь свои дни, а огоньки, находки во дворе и эпилог общие. */
(() => {
'use strict';
const K=window.Kit, $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
const role=['client','agency'].includes(params.get('side'))?params.get('side'):'dvor';
const story=role!=='dvor', client=role==='client';
const heroines={client:'Саша',agency:'Женя',dvor:'Саша'};
const places={client:'Завод «Роса»',agency:'Агентство «Родные»',dvor:'Зимний двор'};
const start={client:[5.5,13],agency:[62,8.5],dvor:[34.5,10.5]};
const key='dec:1:', hero=heroines[role], slots=['Репутация','Команда','Энергия','Бюджет'];
const load=s=>K.get(key+s,null);
const saved=load(role);
// Старые сохранения проходят свои главы до конца. Новый старт включает пролог.
const sasha=client&&(!saved||saved.edition===2||(!saved.log.length&&!saved.day));
const state=saved||{day:0,f:{},bag:[],log:[],stats:[50,50,100,100],met:{},history:[],position:start[role]};
if(sasha){state.edition=2;KV.titles=KV.sasha.titles;}
if(client)for(const entry of state.log){
  if(entry.at==='desk_phone'&&/^Ника,\s*\d+\s+лет\./u.test(entry.body)){
    entry.body=entry.body.replace(/^Ника,\s*\d+\s+лет\.\s*Аккаунт-менеджер\./u,'Ника — аккаунт-менеджер.');
  }
}
let filmOpen=false,storyUI=null;
const yard=K.get(key+'yard',{deals:{},done:{...K.get('kv:prog:dvor',{}).done},letter:{},items:[]});
const errands=Object.values(KV.quests);
const games=['kontent-plan','pravki','kpi','soglasovanie','kommentarii','voronka'];
const counter=()=>errands.filter(q=>yard.done[q.id]).length;
function hasPlayed(id){
  const value=Math.max(K.best(id)||0,K.get('last:'+id,{v:0}).v);
  if(id==='kontent-plan')return value>=1500;
  if(id==='pravki')return value>0;
  return !!K.get('arcade:played',{})[id];
}
const stage=$('stage'),layer=$('layer'), panel=$('panel'),arcade=$('arcade'),cv=$('cv');
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const soundOff=()=>K.bossOn()||!arcade.hidden;
const blocked=()=>filmOpen||!layer.hidden||soundOff()||K.cardOpen();
const zone=x=>x<24?'client':x<48?'dvor':'agency';
const {W,npcs,spots,looks,defaults}=KV.quarter(stage,cv,{
  blocked,onTalk:interact,onSpot:interact,onNear:nearby,placeOffer:positionPins,
  onZone:s=>{if(currentZone!==s){currentZone=s;paintHUD();}}
});
const p=W.player;
let currentZone, focusBefore, pins=[], pending=[], primary=[], personal=[], groups=[], stepIndex=0;
let hint=0,lastKey='', photo=null,secondPhoto=null, pauseBefore=false, focusYard=state.errand||null;
const paths={
  phone:'M8 2h8q2 0 2 2v16q0 2-2 2H8q-2 0-2-2V4q0-2 2-2ZM11 18h2M10 5h4',
  bag:'M3 8h18v12H3zM9 8V5h6v3M3 12q9 4 18 0M12 12v4',
  follow:'M12 2v4m0 12v4M2 12h4m12 0h4M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0M12 11v2',
  mail:'M2 5h20v14H2zM2 5l10 8L22 5',paper:'M5 2h10l4 4v16H5zM14 2v5h5M9 11h6M9 15h6',
  star:'M12 1Q13 11 23 12 13 13 12 23 11 13 1 12 11 11 12 1Z',
  photo:'M2 7h5l2-3h6l2 3h5v13H2zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  close:'M5 5l14 14M5 19 19 5',check:'M4 12l5 5L20 6',
  arrow:'M4 12h16m-6-6 6 6-6 6',tree:'M12 2 5 11h3l-5 7h18l-5-7h3zM12 18v4'
};
const icon=name=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';
for(const id of ['phone','bag','follow'])$(id).insertAdjacentHTML('afterbegin',icon(id));
Object.assign(npcs.polina,{name:'Полина Викторовна',role:'генеральный директор'});
npcs.tamara.role='заведует столовой';npcs.nika.role='аккаунт-менеджер';npcs.denis.role='креативный директор';
npcs.igor.role='начальник производства';npcs.timur.role='продвижение и аналитика';
spots.c_pc.label='Компьютер Саши';spots.a_pc.label='Компьютер Жени';
W.prop(10001,ctx=>{
  const [x,y]=W.iso(3.12,11.25,39);
  ctx.save();ctx.translate(x,y);
  ctx.rotate(-.2+(!W.o.reduced&&client&&!state.f.call?Math.sin(W.t*28)*.07:0));
  ctx.fillStyle='#421221';W.rr(ctx,-6,-10,12,20,3);ctx.fill();
  ctx.fillStyle=client&&!state.f.call?'#ffcb76':'#d5ab94';ctx.fillRect(-4,-7,8,13);
  ctx.restore();
});
const phone=spots.desk_phone={id:'desk_phone',label:'Телефон',x:3.1,y:12.12,tx:3.15,ty:10.98,tz:43};
W.spots.push(phone);
const officeIra={...npcs.ira};
const lawyer={...npcs.zhanna};
if(sasha){
  const desk=spots.law_desk={id:'law_desk',label:'Стол Жанны',x:lawyer.ax,y:lawyer.ay,tx:lawyer.x,ty:lawyer.y+.6,tz:36};
  W.spots.push(desk);
}
const things={...npcs,...spots};
const clueRooms={
  bill:[8,5.4,'Финансы'],terms:[5.4,12.85,'Маркетинг'],
  dates:[60.15,14.2,'Продакшн'],export:[68,14.2,'Аналитика'],
  sample:[20.9,10.7,'Цех'],gift:[70.4,7.35,'Кухня'],
  oldfile:[51.7,18.1,'Бухгалтерия'],oldauto:[56.6,7.3,'Стратегия'],
  pin:[5.4,12.85,'Маркетинг'],source:[4.6,17.8,'Шоурум']
};
function searchArea(s){
  const room=s.key==='brief'?(client?[7.4,11.8,'Маркетинг']:[56.6,7.3,'Стратегия']):clueRooms[s.key];
  return hint<2&&room;
}
const nameOf=t=>t.name||t.label||t.game;
const markerPos=t=>[t.ax??t.x,t.ay??t.y];
p.look=looks[story?role:'client'];
function resetPosition(pos){
  if(!pos?.every(Number.isFinite)||!W.free(...pos))pos=start[role];
  if(!W.free(...pos))pos=W.path(34.5,10.5,...pos)?.at(-1)||[34.5,10.5];
  [p.x,p.y]=pos;currentZone=zone(p.x); W.camInit=false;
}
resetPosition(state.position);
const paintFace=(el,look,id)=>{
  const ctx=el.getContext('2d');ctx.clearRect(0,0,el.width,el.height);
  if(look){ctx.save();ctx.scale(el.width/42,el.height/42);W.person(ctx,21,58,look,{face:1,flip:1});ctx.restore();}
  KV.portrait(el,id);
};
paintFace($('identity').querySelector('canvas'),p.look,story?role:'client');
let leaving=false;
function store(){
  if(leaving)return;
  state.errand=focusYard;state.position=[p.x,p.y];
  K.set(key+role,state);K.set(key+'yard',yard);
  if(story)K.set(key+'last',role);
}
addEventListener('pagehide',store);
document.addEventListener('visibilitychange',()=>{if(document.hidden)store()});
function walk(obj){
  if(blocked())return;
  cv.focus({preventScroll:true});
  const moved=obj.look?W.goNpc(obj):W.goSpot(obj);
  if(!moved)K.toast('Путь занят. Попробуй зайти со стороны двери.');
}
function stop(){
  W.keys={};W.steer=W.pan=p.path=p.pending=null;
}
function gotoZone(s){
  close();stop();cv.focus({preventScroll:true});
  if(s==='dvor' && story && zone(p.x)!=='dvor')state.returnPoint=[p.x,p.y];
  if(!W.goTo(...start[s]))K.toast('Здесь нет прохода');
}
function lookAt(t){
  close();stop();
  const [x,y]=W.iso(t.x,t.y);
  W.pan={x,y:y-55};cv.focus({preventScroll:true});
}
function summary(){
  if(!story)return 'Прогулка по двору';
  if(sasha&&state.day===0){
    const f=state.f;
    return '26 декабря · '+(f.mark?'Вечер':f.law?'После обеда':f.payments?'До созвона':'Утро');
  }
  return state.end||KV.dates[state.day]+' декабря · '+(['Утро','Обед','После обеда','Вечер'][Math.min(3,Math.floor(stepIndex*4/groups.length))]);
}
function yardGoal(){
  if(!focusYard||yard.done[focusYard])return null;
  const q=KV.quests[focusYard];
  if(!q)return null;
  if(q.id==='d7'){
    const i=q.steps.findIndex(s=>!yard.letter[s.done]);
    return i<0?null:{at:q.hint(yard.letter)[0],goal:q.steps[i].t};
  }
  const g=games[errands.indexOf(q)];
  return hasPlayed(g)?{at:q.giver,goal:q.steps[1].t}:{at:g,goal:q.steps[0].t};
}
function compute(){
  const f=state.f;
  if(story){
    groups=sasha?KV.sasha.days[state.day](f).map(s=>[s]):KV.steps(role,state.day,f);
    stepIndex=groups.findIndex(g=>g.some(s=>!f[s.key]));
    if(stepIndex<0)stepIndex=groups.length;
    primary=(groups[stepIndex]||[]).filter(n=>!f[n.key]);
    personal=state.end?[]:KV.personal(role,f).filter(s=>!f[s.key]).slice(0,1);
  }
  if((role==='agency'&&state.day===0&&!f.meet)||(role==='client'&&state.day===0&&!f.call)){
    Object.assign(npcs.ira,{x:64.15,y:5.4,pose:'stand',ax:64.17,ay:6.36});
  }else{
    Object.assign(npcs.ira,officeIra);
  }
  phone.off=!client||!!f.call&&!primary.some(s=>s.at==='desk_phone');
  if(sasha){
    const lunch=state.day===0&&!f.law;
    Object.assign(npcs.zhanna,lunch?{x:16.3,y:11.2,ax:16.1,ay:10.45,pose:'sit',cup:true}:{...lawyer,cup:lawyer.cup});
    spots.law_desk.off=!lunch||!!f.postit;
    if(f.payments)state.stats[3]=Math.max(0,Math.round(100*KV.sasha.ledger(f).remaining/230));
  }
  if(state.trackPersonal&&!personal.length)state.trackPersonal=false;
  const yg=yardGoal();
  pending=yg?[yg]:state.trackPersonal?personal:primary;
  const id=pending.map(n=>n.at).join();
  if(lastKey!==id){lastKey=id;hint=0;}
  W.objective=things[pending[0]?.at]||null;
  W.lit=Math.min(6,counter());
  W.npcs.forEach(person=>{
    const sideJob=personal.some(n=>n.at===person.id)&&!primary.some(n=>n.at===person.id);
    const y=errands.find(q=>q.giver===person.id);
    person.offer=!!(sideJob||y&&!yard.done[y.id]&&(y.id!=='d7'||counter()>=6));
    person.mark=person.offer?'!':null;
  });
  drawPins();paintHUD();nearby(W.near);
  state.summary=summary();
  state.task=pending[0]?.goal||'Итоги дня';
}
function paintHUD(){
  const t=pending[0];
  const yardFocus=yardGoal();
  const onBreak=currentZone==='dvor'&&!yardFocus&&!(sasha&&t?.at==='voronka');
  $('identity').querySelector('span').innerHTML=hero+'<small>'+summary()+'</small>';
  document.querySelectorAll('[data-area]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.area===currentZone));
  let title=state.end?'Итоги декабря':t?.goal||'Закончить день';
  let label='День '+(state.day+1)+' из 5 · '+KV.titles[state.day];
  if(pending.length>1)title=pending.map(s=>s.goal).join(' · ');
  if(yardFocus)label='Поручение · '+KV.quests[focusYard].title;
  else if(onBreak||!story){
    title=story?'Вернуться к делу':currentZone==='dvor'?'Выбери игру или заговори с коллегой':'Начать историю здесь';
    label='Огоньки на ёлке · '+Math.min(6,counter())+' из 6';
  }else if(state.trackPersonal)label='Личное дело';
  $('mission').innerHTML='<small>'+esc(label)+'</small><b>'+esc(title)+'</b>';
  $('seal').innerHTML=icon(onBreak||yardFocus?'tree':t?'star':'check');
  $('bag').dataset.count=state.bag.length+yard.items.length||'';
  $('phone').classList.toggle('new',!!state.unread);
}
function nearby(o){
  const show=o && !o.off && !blocked() && !p.pending;
  $('use').hidden=!show;
  if(o&&!o.off)$('use').textContent=(o.look?'Поговорить · ':o.href?'Играть · ':'')+nameOf(o);
}
function drawPins(){
  $('pins').replaceChildren();
  pins=pending.map((s,i)=>{
    const t=things[s.at],button=document.createElement('button');
    button.className='beacon';
    button.dataset.target=s.at;
    const room=searchArea(s);
    const label=room?room[2]:nameOf(t);
    button.innerHTML='<i>'+icon(t===phone?'phone':t.look?'star':t.href?'tree':'paper')+'</i><span>'+esc(label)+'</span><em>'+icon('arrow')+'</em>';
    button.setAttribute('aria-label',s.goal);button.title=s.goal;
    button.onclick=()=>{
      if(room){
        const [x,y]=room;
        stop();cv.focus();
        if(Math.hypot(p.x-x,p.y-y)>1.45){
          W.goTo(x,y);
          K.toast(s.goal+' Ищи в отделе «'+room[2]+'».',2400);
          return;
        }
      }
      walk(t);
    };
    $('pins').append(button);
    return {t,button,i,room,s};
  });
}
function positionPins(){
  const used=[];
  for(const {button:b,t,room,s} of pins){
    const gone=!story&&!focusYard||currentZone==='dvor'&&zone(t.x)!=='dvor'&&!focusYard&&!sasha;
    b.hidden=!!gone;
    if(gone)continue;
    const entering=room&&Math.hypot(p.x-room[0],p.y-room[1])>1.45;
    if(room){
      const text=entering?room[2]:nameOf(t);
      if(b.querySelector('span').textContent!==text)b.querySelector('span').textContent=text;
      b.classList.toggle('searching',!!entering);
    }
    const [u,v]=entering?W.iso(room[0],room[1],0):W.iso(t.tx??t.x,t.ty??t.y,t.tz||0);
    const [x,y]=W.toScreen(u,v-(entering?20:t.look?(t.pose==='sit'?61:75):21));
    const hw=b.offsetWidth/2+8;
    const pinHeight=b.offsetHeight,topMin=pinHeight+8+(W.vw<=760&&innerHeight>520?53:0);
    let left=clamp(x,hw,W.vw-hw),top=clamp(y,topMin,W.vh-65);
    if(left+b.offsetWidth/2>W.vw-60&&top-pinHeight<$('tools').offsetTop+$('tools').offsetHeight)left=Math.max(hw,W.vw-60-hw);
    if(used.some(a=>Math.abs(a[0]-left)<a[2]+hw&&Math.abs(a[1]-top)<55))top+=top>W.vh-135?-58:58;
    used.push([left,top,hw]);
    const off=Math.hypot(x-left,y-top)>30;
    b.classList.toggle('edge',off);
    b.style.setProperty('--angle',Math.atan2(y-top,x-left)+'rad');
    b.style.transform='translate3d('+Math.round(left-b.offsetWidth/2)+'px,'+Math.round(top-pinHeight+1)+'px,0)';
  }
  $('use').hidden=!W.near||W.near.off||blocked()||!!p.pending;
}
const readFurther=$('readFurther');
function updateReading(){
  readFurther.hidden=layer.hidden||panel.scrollHeight-panel.clientHeight-panel.scrollTop<5;
}
readFurther.onclick=()=>panel.scrollBy({top:Math.max(80,panel.clientHeight-62),behavior:K.reduced?'instant':'smooth'});
panel.addEventListener('scroll',updateReading,{passive:true});
new ResizeObserver(updateReading).observe(panel);
new MutationObserver(updateReading).observe(panel,{subtree:true,childList:true,attributes:true,attributeFilter:['open','hidden']});
// Один слой для диалога и предметов. Состояние сцены фиксируется только на действии.
function close(){
  layer.hidden=true; W.speaker=null;W.o.portraitOffset=null; $('world').inert=false;
  delete panel.dataset.scene;
  panel.replaceChildren();photo=secondPhoto=null;
  if(focusBefore?.isConnected)focusBefore.focus({preventScroll:true});else cv.focus({preventScroll:true});
  nearby(W.near);
}
function open(title,eyebrow,body,buttons=[],subject=null,kind=''){
  delete panel.dataset.scene;delete panel.dataset.page;delete panel.dataset.view;
  W.o.portraitOffset=null;
  if(layer.hidden)focusBefore=document.activeElement;
  stop(); W.speaker=subject; W.spaceAbove=W.vh;
  $('world').inert=true;layer.hidden=false;
  panel.className=kind;
  panel.innerHTML='<button id="dismiss" aria-label="Закрыть">'+icon('close')+'</button>'+
    '<div class="byline">'+(subject?.look?'<canvas width="160" height="160"></canvas>':'')+
    '<span>'+esc(eyebrow)+'</span></div><h1 id="title">'+esc(title)+'</h1><div class="copy">'+body+'</div><div id="choices"></div>';
  if(subject?.look)paintFace(panel.querySelector('canvas'),subject.look,subject.id);
  $('dismiss').onclick=close;
  for(const [label,fn,cls] of buttons){
    const b=document.createElement('button');
    b.textContent=label;b.className=cls||'action';b.onclick=fn||close;
    $('choices').append(b);
  }
  panel.focus({preventScroll:true});panel.scrollTop=0;
  if(subject)W.o.portraitOffset=()=>{
    const bottom=W.vw<=760&&innerHeight>520;
    return bottom?[0,Math.min(W.vh*.34,(panel.offsetHeight-$('world').querySelector('footer').offsetHeight-52)/2)]:[panel.offsetWidth/2,0];
  };
}
const paras=s=>s?String(s).split('\n').map(x=>'<p>'+esc(x)+'</p>').join(''):'';
const slip=rows=>!rows?.length?'':'<div class="slip">'+rows.map(s=>'<div>'+esc(s)+'</div>').join('')+'</div>';
const bubbles=chat=>chat?.map(([from,msg])=>'<div class="bubble '+(from===hero?'me':'')+'"><small>'+esc(from)+'</small>'+esc(msg)+'</div>').join('')||'';
const speak=(t,txt,buttons)=>open(nameOf(t),t.role||places[zone(t.x)],paras(txt),buttons||[['Вернуться',close]],t);
const ledger=()=>'<div class="meters">'+slots.map((s,i)=>'<div>'+s+' <b>'+state.stats[i]+(sasha&&i===3?'%':'')+'</b><progress max="100" value="'+state.stats[i]+'"></progress></div>').join('')+'</div>'+
  (sasha&&state.f.payments?'<details><summary>'+esc(KV.sasha.ledger(state.f).rows.at(-1))+'</summary>'+slip(KV.sasha.ledger(state.f).rows.slice(0,-1))+'</details>':'');
function spend(act){
  const changes=[];
  (act.delta||[]).forEach((v,i)=>{
    const prev=state.stats[i];state.stats[i]=clamp(prev+v,0,100);
    const d=state.stats[i]-prev;
    if(d)changes.push(slots[i]+' '+(d>0?'+':'')+d);
  });return changes;
}
function finishScene(s,act){
  if(state.f[s.key])return;
  state.f[s.key]=act.value;
  if(act.revise)Object.assign(state.f,act.revise);
  const changes=spend(act);
  if(act.value==='team'||act.value==='share'){
    state.trusted=client?'danya':'margo';
  }
  const item=s.item||act.item;
  if(item&&!state.bag.includes(item)){state.bag.push(item);changes.push('В сумке — '+item);}
  if(act.drop)state.bag=state.bag.filter(x=>![act.drop].flat().includes(x));
  if(act.ach)K.unlock(act.ach);
  const mail=s.letter?KV.sashaScript.mail[s.letter]:null;
  const entry={day:state.day,at:s.at,key:s.key,letter:s.letter,title:s.title,
    body:[mail?.body,s.body].filter(Boolean).join('\n'),rows:s.rows,chat:s.chat,kind:s.kind,
    decision:act.draft?KV.sashaScript.mail[act.draft].body:act.label,echo:act.echo,after:act.after,
    changes,photo:photo||undefined,secondPhoto:secondPhoto||undefined};
  state.log.push(entry);state.unread=true;
  close();compute();store();
  const proceed=()=>{
    if(!layer.hidden)close();
    if(!primary.length&&!state.end&&groups.at(-1).some(n=>n.key===s.key))return dayEnd();
    if(sasha&&primary[0]?.at===s.at&&primary[0].key!==s.key&&!state.trackPersonal&&!focusYard){
      scene(primary[0]);return;
    }
    if(act.echo||changes.length||s.rows||s.chat){
      const msg=act.echo||changes.length&&changes.join(' · ')||'Сохранено в телефоне';
      K.toast(msg,3100);
    }
  };
  if(sasha&&act.after?.length)return storyUI.reaction(s,act,proceed);
  proceed();
}
function puzzle(s){
  const chosen=[];let source=-1;
  const root=$('work'),accept=$('choices').firstChild;
  accept.disabled=true;
  function refresh(){
    const ok=s.slots.every((_,i)=>chosen[i]!=null);
    root.innerHTML='<small>Выбери запись, затем место для неё</small><div class="pieces">'+
      s.rows.map((l,i)=>'<button data-row="'+i+'" aria-pressed="'+(source===i)+'">'+esc(l)+'</button>').join('')+
      '</div>'+s.slots.map((label,i)=>'<button class="slot" data-slot="'+i+'"><small>'+label+'</small>'+esc(s.rows[chosen[i]]||'Поместить сюда')+'</button>').join('')+
      '<p role="status"></p>';
    root.querySelectorAll('[data-row]').forEach((b,i)=>b.onclick=()=>{source=i;refresh();root.querySelector('[data-slot]').focus()});
    root.querySelectorAll('[data-slot]').forEach((b,i)=>b.onclick=()=>{
      if(source<0){chosen[i]=undefined;}else{
        const old=chosen.indexOf(source);if(old>=0)chosen[old]=undefined;
        chosen[i]=source;source=-1;
      }
      refresh();
    });
    accept.disabled=!ok;
    if(ok)accept.onclick=()=>{
      if(s.solution.every((r,i)=>r===chosen[i]))finishScene(s,s.actions[0]);
      else{root.querySelector('p').textContent=s.tip;root.querySelector('p').scrollIntoView({block:'nearest'});}
    };
  }
  refresh();
}
function scene(s){
  const t=things[s.at],type=s.kind;
  if(t.look)state.met[t.id]=true;
  if(sasha&&storyUI.custom(s,t))return;
  const who=t.look?t.name+' · '+t.role:type==='mail'?'Входящие  /  '+hero:nameOf(t);
  const body=paras(s.body)+bubbles(s.chat)+(s.slots?'<div id="work"></div>':slip(s.rows))+
    (type==='photo'?'<div class="viewfinder"><canvas id="frame" width="520" height="270"></canvas><button id="snap" aria-label="Снять кадр">'+icon('photo')+' Снять</button></div>':'');
  open(s.title,who,body,s.actions.map(a=>[a.label,()=>sasha&&a.draft?storyUI.sendDraft(s,a):finishScene(s,a)]),t,type);
  if(sasha)storyUI.decorate(s,t);
  if(s.slots)puzzle(s);
  for(const [i,a] of s.actions.entries()){
    const b=$('choices').children[i];
    if(a.disabled)b.disabled=true;
    if(a.delta?.[3]<-state.stats[3]){b.disabled=true;b.textContent+=' · не хватает средств';}
  }
  if(type==='photo'){
    const frame=$('frame'),g=frame.getContext('2d'),actions=$('choices');
    actions.hidden=true;
    function preview(){
      if(!frame.isConnected||photo&&(s.shots!==2||secondPhoto))return;
      const [x,y]=W.toScreen(...W.iso(t.tx??t.x,t.ty??t.y,30));
      const d=W.dpr;
      if(s.shots===2){
        const back=!!photo;
        g.fillStyle='#f6ddba';g.fillRect(0,0,520,270);
        g.save();g.translate(260,133);g.rotate(back ? .08 : -.08);g.fillStyle='#fffbeb';g.beginPath();
        g.moveTo(-80,-108);g.lineTo(80,-108);g.lineTo(59,89);g.lineTo(-59,89);g.closePath();g.fill();
        g.fillStyle='#681429';g.fillRect(-57,89,114,24);g.textAlign='center';
        g.font='bold 21px sans-serif';g.fillText(back?'СОСТАВ':'РОСА',0,-46);
        g.font='15px sans-serif';g.fillText(back?'Вода, глицерин,':'Крем для рук',0,-10);
        g.fillText(back?'масло ши':'Зимний уход',0,12);g.fillText('75 мл',0,54);g.restore();
      }else g.drawImage(cv,(x-115)*d,(y-60)*d,230*d,120*d,0,0,520,270);
      requestAnimationFrame(preview);
    }
    preview();
    if(s.shots===2)$('snap').textContent='Снять тюбик спереди';
    $('snap').onclick=()=>{
      const frameData=frame.toDataURL('image/jpeg',.72);
      if(photo)secondPhoto=frameData;else photo=frameData;
      if(s.shots===2&&!secondPhoto){$('snap').textContent='Снять оборот';preview();return;}
      $('snap').hidden=true;actions.hidden=false;actions.scrollIntoView({block:'nearest'});
    };
  }
}

// Сводка закрывает день только после подтверждения, чтобы можно было вернуться к личным делам.
function result(){
  if(sasha)return KV.sasha.ending(state.f,state.stats);
  const f=state.f,ready=f.plan!=='defer';
  if(ready&&f.result==='adapt')return ['Маркетинговый гений','Покупатели пересылают друг другу опыт с экраном. Двое уже спорят, чей телефон чище. Вероника Павловна требует второй сезон.'];
  if(ready&&state.stats[0]>=65)return ['Карьерный успех',client?'Полина протягивает ключ от кабинета. «С января запуск твой. И кабинет тоже. Только ёлку оставь».':'«С января ты ведёшь проект», — говорит Ира. И впервые за неделю не добавляет «до завтра».'];
  if(state.stats[1]>=65)return ['Любимчик команды','В январском плане напротив каждой задачи теперь чьё-то имя. Марго зачёркивает последнее свободное окно и пишет «гулять всем вместе».'];
  return ['Декабрь победил','Часть дел остаётся на январь. Зато сегодня ноутбук закрывается. Снизу кто-то кричит, что без тебя ёлка не зажжётся.'];
}
function secret(){
  const c=load('client'),a=load('agency');
  if(c?.end&&a?.end&&c.f.personal&&a.f.personal&&yard.done.d7){
    if(!yard.epilogue){yard.epilogue=c.f.test?'video':'dog';K.set(key+'yard',yard);}
  }
  return yard.epilogue;
}
function epilogue(){
  open('Мам, это мы','1 января  /  Личные сообщения',bubbles([['Мама Жени','Женечка, смотри, как классно придумали!'],
    ['Мама Жени',secret()==='video'?'Переслано видео. Вероника Павловна объясняет, как делают крем.':'Фото отдела. А этот в центре с четырьмя лапами кем у вас работает?'],
    ['Женя','Мам, я тебе про эту работу семь лет рассказываю.'],['Мама Жени','Я знаю. Я всем подругам уже разослала.']]),[['С Новым годом!',close]]);
}
function another(s){
  store();location.href='?side='+s+(story||params.get('mode')==='story'?'&mode=story':'');
}
function recap(){
  const end=state.end;
  const script=sasha&&storyUI.ending(end);
  open(end,hero+'  /  31 декабря',script?script.body+ledger():paras(state.ending)+ledger()+paras(state.f.promise==='share'?'Коллеги разобрали задачи. Сегодня домой вместе.':'На январь у тебя плотное расписание. Начни с завтрака.'),
    [...(script?[[script.label,storyUI.credits]]:[]),...(secret()?[['Открыть секретный эпилог',epilogue]]:[]),['Играть за '+(client?'Женю':'Сашу'),()=>another(client?'agency':'client')],['Выйти к ёлке',()=>gotoZone('dvor'),'quiet'],['Достижения',awards,'quiet']]);
}
function dayEnd(){
  if(state.end)return recap();
  const s=state.log.filter(x=>x.day===state.day&&x.at!==undefined);
  const done=s.filter(l=>l.echo).slice(-2);
  const pendingFavor=personal.length&&!state.f.personal;
  const last=state.day===4;
  open('Вечер '+KV.dates[state.day]+' декабря',KV.titles[state.day]+' / '+hero,
    (sasha?storyUI.evening():paras(done.map(l=>l.echo).join('\n')||s.at(-1)?.decision))+ledger()+
    paras(last?'После защиты останется только открыть финал.'+(pendingFavor?' Личное дело ещё можно закончить сегодня.':''):'Можно ещё прогуляться. Когда закончишь день, вернуться к его решениям уже не получится.'),
    [[last?'Узнать финал':'Закончить день',()=>{
      state.history.push({day:state.day,title:KV.titles[state.day]});
      K.unlock('first_step');
      if(last){
        [state.end,state.ending]=result();state.trackPersonal=false;
        K.unlock(client?'rosa_lead':'sisters_lead');
        if(load(client?'agency':'client')?.end)K.unlock('both_sides');
        compute();store();recap();
      }else{
        state.day++;state.stats[2]=100;state.trackPersonal=false;focusYard=null;state.returnPoint=null;
        resetPosition(start[role]);close();compute();store();
        K.toast(KV.dates[state.day]+' декабря. '+KV.titles[state.day]);
      }
    }],['Пока останусь',close,'quiet']]);
}
function awards(){
  open('Мои достижения','Зимний квартал','<div id="prizes"></div>',[['Вернуться',close,'quiet']]);
  K.renderAchievements($('prizes'),{inline:true});
}
function bag(){
  const list=state.bag.concat(yard.items);
  open('Сумка',hero+' / Вещи',list.length?slip(list)+paras('При встрече с нужным человеком вещь можно передать прямо в разговоре.'):paras('Пока здесь только мандариновая корка. Документы на бумаге и образцы появятся здесь, переписка и снимки — в телефоне.'),
    [['Заметки и снимки',()=>journal('all'),'quiet']]);
}
// Снимок сохраняется как факт, его можно заново отрисовать без копии в хранилище.
function teamPhoto(){
  const card=document.createElement('canvas');card.width=660;card.height=340;
  const c=card.getContext('2d'),grad=c.createLinearGradient(0,0,0,320);
  grad.addColorStop(0,'#410c21');grad.addColorStop(1,'#ad3943');c.fillStyle=grad;c.fillRect(0,0,660,340);
  c.fillStyle='#ffe5a8';c.textAlign='center';c.font="41px 'TT Ricks', Georgia";c.fillText('До курантов!',330,53);
  for(let j=0;j<82;j++){
    c.fillStyle=['#fff8ee','#ffd48d','#f9b462'][j%3];W.dot(c,(j*431)%660,13+(j*j*31)%230,1+j%3);
  }
  c.fillStyle='#fde7cd';c.fillRect(0,256,660,86);
  c.fillStyle='#780e19';c.font="18px 'Onest Local', sans-serif";c.fillText('«Роса»  +  «Родные»     /     декабрь 2026',330,319);
  const row=(looks,y,spacing)=>{
    looks.forEach((look,i)=>{
      c.save();c.translate(330+(i-(looks.length-1)/2)*spacing,y);c.scale(2.05,2.05);W.person(c,0,0,look,{face:1});c.restore();
    });
  };
  row(['igor','danya','veronika','denis','margo','alina','timur','nika'].map(k=>npcs[k].look),196,74);
  row([npcs.polina.look,npcs.inna.look,looks.client,npcs.albert.look,looks.agency,npcs.tamara.look,npcs.ira.look,npcs.zhanna.look],268,75);
  return '<img class="snap" alt="Общее фото коллег с Альбертом Михайловичем в первом ряду" src="'+card.toDataURL()+'">';
}
function journal(kind){
  const items=state.log.filter(x=>kind==='all'||kind==='photo'&&x.photo||kind==='chat'&&['call','chat','mail'].includes(x.kind)).reverse();
  open(kind==='photo'?'Галерея':kind==='all'?'Заметки':'Чаты и почта','Телефон / '+hero,
    (kind==='photo'&&yard.done.d7?teamPhoto():'')+
    (!items.length?paras('Пока ничего. Новые материалы появятся по ходу истории.'):'')+
    items.map((x,i)=>'<details '+(!i?'open':'')+'><summary>'+KV.dates[x.day]+' дек. · '+esc(x.title)+'</summary>'+
      (x.photo&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(x.photo)?'<img class="snap" alt="Твой кадр" src="'+x.photo+'">':'')+
      (x.secondPhoto&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(x.secondPhoto)?'<img class="snap" alt="Второй кадр" src="'+x.secondPhoto+'">':'')+
      paras(x.body)+bubbles(x.chat)+slip(x.rows)+paras(x.decision)+bubbles(x.after)+paras(x.echo)+'<small>'+esc(x.changes.join(' · '))+'</small></details>').join(''),
    [['В телефон',phoneMenu,'quiet']]);
}
function phoneMenu(){
  state.unread=false;paintHUD();store();
  open('Телефон',summary(),'',[
    ['Дела и календарь',yardGoal()?yardProgress:tasks],['Чаты и почта',()=>journal('chat')],['Заметки и документы',()=>journal('all')],['Галерея',()=>journal('photo')],['Контакты',contacts],['Двор и мини-игры',yardMenu],['Достижения',awards],['Героини и сохранения',profile]]);
}
function contacts(){
  const list=Object.keys(state.met).map(id=>npcs[id]).filter(Boolean);
  open('Контакты','Знакомые в квартале',paras('Нажми на имя, чтобы увидеть человека на карте. Список пополняется после знакомства.'),
    [...list.map(t=>[t.name+' · '+t.role,()=>lookAt(t),'quiet']),['В телефон',phoneMenu]]);
  list.forEach((t,i)=>{
    const button=$('choices').children[i],face=document.createElement('canvas');
    face.width=face.height=88;button.classList.add('contact');button.prepend(face);
    paintFace(face,t.look,t.id);
  });
}
function profile(){
  open(story?(client?'Саша Миронова':'Женя Соколова'):'Зимний двор',story?(client?'Маркетолог «Росы»':'Креатор «Родных»'):'Гость',
    story?paras(client?'Пришла вести соцсети. Теперь веду ещё подрядчиков, маркетплейсы и корпоратив. В январе хочу возглавить отдел. Осталось научиться говорить что-то кроме «я быстро сама».':'Семь лет в рекламе. Мечтаю, чтобы мама однажды прислала мне мой же проект со словами «Смотри, как классно!»')+ledger():paras('Можно просто играть во дворе или начать любую историю.'),
    [...(sasha?[['Посмотреть вступление',()=>{close();storyUI.intro(true)}]]:[]),
     ...['client','agency'].filter(s=>s!==role).map(s=>[(load(s)?'Продолжить':'Начать')+' · '+heroines[s],()=>another(s)]),
     ...(story?[[state.end?'Мой финал':'Дела на сегодня',tasks],['Начать эту историю заново',restart,'quiet']]:[]),
     ...(secret()?[['Секретный эпилог',epilogue]]:[]),['На главную',()=>{store();location.href='../'},'quiet']]);
  if(story){
    panel.classList.add('profile');
    const face=document.createElement('canvas');face.width=face.height=264;
    panel.querySelector('.byline').prepend(face);paintFace(face,p.look,role);
  }
}
function restart(){
  open('Начать сначала?',hero,paras('Текущие решения этой героини будут сброшены. Вторая история, двор и достижения останутся.'),
    [['Продолжить игру',close],['Сбросить эту историю',()=>{leaving=true;K.del(key+role);location.replace('?side='+role+'&mode=story')},'quiet']]);
}
function tasks(){
  if(!story)return yardMenu();
  if(state.end)return recap();
  const finished=groups.flat().filter(n=>state.f[n.key]);
  const h=hint>0?'<div class="hint">'+pending.map(n=>{
    const t=things[n.at];
    return '<p>'+esc(n.goal)+' — '+esc(searchArea(n)?.[2]||places[zone(t.x)])+(hint>1?' · '+esc(nameOf(t)):'')+'</p>';
  }).join('')+'</div>':'';
  const choices=[
    ...(!primary.length?[['Закончить день',dayEnd]]:[]),
    ...(pending.length?[['Показать на карте',()=>lookAt(things[pending[0].at])],...(hint<2?[[hint?'Уточнить место':'Подсказка',()=>{hint++;tasks()},'quiet']]:[])]:[]),
    ...(state.trackPersonal||focusYard?[['Вернуться к основной задаче',()=>track(false),'quiet']]:[]),
    ...(personal.length&&!state.trackPersonal?[['Личное дело · '+personal[0].goal,()=>track(true),'quiet']]:[]),
    ['Во двор',yardMenu,'quiet']
  ];
  open(KV.titles[state.day],summary(),'<div class="calendar">'+KV.dates.map((day,i)=>'<b class="'+(i===state.day?'today':'')+'">'+day+'</b>').join('')+'</div>'+
    pending.map(n=>'<p><b>'+esc(n.goal)+'</b></p>').join('')+h+
    (finished.length?'<details><summary>Уже сделано · '+finished.length+'</summary>'+finished.map(n=>'<div class="done">'+icon('check')+esc(n.goal)+'</div>').join('')+'</details>':''),choices);
}
function track(personalTodo){
  state.trackPersonal=personalTodo;focusYard=null;close();compute();store();
  if(pending.length)lookAt(things[pending[0].at]);
}
function guide(){
  open('Как играть','Квартал / Помощь',paras('Нажми на пол, человека или метку. Героиня сама дойдёт до места. Можно идти стрелками или WASD. Рядом с целью нажми Enter.\nПотяни карту, чтобы осмотреться. Прицел вернёт камеру к тебе. Названия мест наверху ведут через двор.\nВнизу — текущее дело. Открой его для подсказки. «!» отмечает личную просьбу. В телефоне хранятся переписка, снимки и записи.\nЧасы идут по событиям. Читать можно спокойно. Esc прячет игру за таблицей.'),
    [['На карту',close],['Героини и сохранения',profile,'quiet']]);
}

// Двор остаётся одной картой с офисами. Во время мини-игры основная сцена не выгружается.
function yardProgress(){
  const current=yardGoal(),q=KV.quests[focusYard];
  open(q.title,'Поручение во дворе',paras(current.goal),[
    ['Показать на карте',()=>lookAt(things[current.at])],
    ['Отложить поручение',()=>{focusYard=null;close();compute();store()},'quiet']
  ]);
}
function yardMenu(){
  const list=errands.filter(q=>q.id!=='d7'||counter()>=6);
  open('Зимний двор','На ёлке '+Math.min(6,counter())+' огоньков из 6',paras('Ищи значки «!» у жителей или выбери игру на карте. Здесь можно отдохнуть, пока рабочий день на паузе.'),
    [...(story?[['Вернуться к делу',backToWork]]:[]),
      ...list.map((q,i)=>[ (yard.done[q.id]?'✓ ':'')+(games[i]?spots[games[i]].game:q.title),()=>{
        const target=games[i]?spots[games[i]]:npcs.tamara;
        open(q.title,nameOf(target),paras(q.intro),[
          ...(games[i]?[['К игре',()=>{close();walk(target)}]]:[]),
          ['К персонажу · '+npcs[q.giver].name,()=>{close();walk(npcs[q.giver])},'quiet']]);
      },'quiet']),
      ['Достижения',awards,'quiet'],...(secret()?[['Секретный эпилог',epilogue]]:[])]);
}
function backToWork(){
  close();focusYard=null;state.trackPersonal=false;compute();
  const point=state.returnPoint||start[role];
  if(currentZone==='dvor'){W.goTo(...point);state.returnPoint=null;}
  else tasks();
}
function yardTalk(q,t){
  const i=errands.indexOf(q),id=q.id,g=games[i],flags=yard.letter;
  if(yard.done[id])return speak(t,q.endings.ok.text,id==='d7'?[['Посмотреть общее фото',()=>journal('photo')]]:undefined);
  if(id==='d7'&&counter()<6)return speak(t,'Для общего фото нужно зажечь все шесть огоньков. Коллеги ждут у игр.');
  const node=id==='d7'?q.nodes[q.talk[t.id]?.(flags)||'wait']:
    q.nodes[yard.deals[id]==null?'start':hasPlayed(g)?'back':'wait'];
  const txt=typeof node.text==='function'?node.text(id==='d7'?flags:{deal:yard.deals[id]}):node.text;
  const complete=()=>{
    yard.done[id]=true;focusYard=null;
    if(counter()===7)K.unlock('yard_helper');
    compute();store();
    open(q.endings.ok.title,'Зимний двор',(id==='d7'?teamPhoto():'')+paras(q.endings.ok.text),[...(secret()?[['Эпилог',epilogue]]:[]),['Вернуться',close]],t);
  };
  const opts=(node.choices||[]).map((choice,index)=>[choice.t,()=>{
    if(id==='d7'){
      Object.assign(flags,choice.set);
      if(choice.item?.startsWith('+'))yard.items.push(choice.item.slice(1));
      if(choice.item?.startsWith('-'))yard.items=yard.items.filter(x=>x!==choice.item.slice(1));
      if(choice.end){yard.items=[];return complete();}
    }else{
      if(node===q.nodes.back)return complete();
      if(node===q.nodes.start)yard.deals[id]=index;
    }
    focusYard=id;close();compute();store();
    if(g&&hasPlayed(g))return yardTalk(q,t);
    if(g&&node===q.nodes.wait)walk(spots[g]);
  }]);
  speak(t,txt,opts.length?opts:[['На карту',close]]);
}
function arcadeGame(t){
  store();stop();W.paused=true;arcade.hidden=false;$('world').inert=true;
  const frame=document.createElement('iframe');frame.title=t.game;
  const leave=()=>{
    if(arcade.hidden)return;
    arcade.hidden=true;arcade.replaceChildren();$('world').inert=false;W.paused=false;
    const q=errands[games.indexOf(t.id)];
    if(hasPlayed(t.id)&&yard.deals[q.id]!=null&&!yard.done[q.id])focusYard=q.id;
    compute();store();cv.focus();
  };
  frame.onload=()=>{
    const doc=frame.contentDocument,kit=frame.contentWindow.Kit;
    if(!kit)return;
    doc.addEventListener('click',e=>{
      if(e.target.closest('a[href^="../"]')){e.preventDefault();leave()}
    },true);
    const hide=kit.boss;
    kit.boss=show=>{hide(show);back.hidden=kit.bossOn()};
    const record=kit.played;
    kit.played=(...args)=>{record(...args);K.played(...args)};
    frame.contentWindow.focus();
  };
  frame.src=t.href;
  const back=document.createElement('button');back.textContent='← На карту';back.onclick=leave;
  arcade.replaceChildren(frame,back);
}
function interact(t){
  if(blocked()||!t||t.off)return;
  const [x,y]=markerPos(t);
  if(Math.hypot(p.x-x,p.y-y)>1.52||!W.sameRoom(p.x,p.y,x,y)){walk(t);return;}
  stop();
  if(t.look)state.met[t.id]=true;
  store();
  const main=primary.find(s=>s.at===t.id),side=personal.find(s=>s.at===t.id);
  const q=errands.find(q=>q.giver===t.id);
  const letter=yard.letter.took&&!yard.done.d7&&KV.quests.d7.hint(yard.letter)[0]===t.id;
  // Заранее найденный документ пригодится, даже если к автору задачи ещё не заходили.
  const early=!main && groups.slice(stepIndex+1).find(g=>g.length>1)?.find(s=>s.at===t.id&&!state.f[s.key]&&
    (state.day!==0||state.f.call||state.f.meet));
  const opts=[];
  if(early)opts.push([early.goal,()=>scene(early)]);
  if(main)opts.push([main.goal,()=>scene(main)]);
  if(side&&!(sasha&&main))opts.push([side.goal,()=>scene(side)]);
  if(letter)opts.push(['Передать папку Тамары Ивановны',()=>yardTalk(KV.quests.d7,t)]);
  if(opts.length>1)return speak(t,'С чего начнём?',opts);
  if(opts.length===1)return opts[0][1]();
  if(sasha&&t.id==='c_pc'){
    if(state.f.reply)return storyUI.desk();
    if(!state.f.call)return speak(t,'Ника звонит на рабочий телефон. Обычно она сначала пишет. Похоже, дело срочное.',[['Подойти к телефону',()=>{close();walk(phone)}]]);
  }
  if(q)return yardTalk(q,t);
  if(t.href)return arcadeGame(t);
  if(t.id==='board_ach')return awards();
  if(t.id==='albert'){
    K.unlock('lemon_drop');
    return speak(t,'Кто у нас целевая аудитория? Так я вам и по фамилиям могу. Они все через меня проходят.\nА если заблудились, давайте покажу дорогу.',
      [['Игры и поручения',yardMenu],['Как играть',guide,'quiet'],['Спасибо!',close,'quiet']]);
  }
  if(['c_cooler','a_coffee','c_fridge'].includes(t.id)){
    return speak(t,t.id==='c_fridge'?'Контейнер «Не трогать. Оля». Оля уволилась в феврале. Зато мандарины сегодняшние.':'Под кофе-машиной записка. «Зёрна закончились. Засыпали надежду».',[
      ['Передохнуть · +15 энергии',()=>{spend({delta:[0,0,15]});state.breaks=(state.breaks||0)+1;K.unlock('pine_raf');close();store();K.toast(state.breaks>=4?'Кофемашина предлагает поменяться местами.':'Энергия · '+state.stats[2])}]]);
  }
  if(!t.look)K.meme(t.id);
  const lines={
    polina:'Саша, зайди после обеда… За мандаринами. Всё хорошо. Дочка сказала, я этими точками людей пугаю.',
    veronika:state.f.personal?'Там одна женщина в комментариях написала, что мы воду в крем для веса добавляем. Вы сегодня до скольких?':'«Эффект с первого взгляда». А намазаться хотя бы можно?',
    margo:state.f.personal?'Сегодня в шесть уходим. Нет, в 17:59. Нам ещё до лифта идти.':'Снег на макете тёплый или холодный? Денис ответил «мокрый».',
    inna:state.hides>=2?'Открой ещё раз ту табличку, в которую играешь, когда я подхожу. У тебя там формула съехала.':'В бюджете есть статья «Прочее». Почему-то у нас там весь декабрь.',
    zhanna:'Настоящим уведомляю о намерении съесть последний мандарин. Возражения принимаются до 14:35.',
    ira:'Насчёт корпоратива решили одно. Ресторан должен быть открыт.',
    nika:'«Поиграть со шрифтами» я перевела как «ничего пока не трогать».',
    denis:'Слово «уникальный» у нас в презентации одиннадцать раз. Вот такая уникальная ситуация.',
    alina:'У меня тихий режим на телефоне. Не включаю, но иногда любуюсь.',
    timur:'За ресторан уже проголосовал 31 сотрудник из 18. Я изучаю выборку.',
    danya:'Научил бота отвечать за отдел. Он назначил созвон на обед, познакомился со мной поближе и отменил.',
    igor:'Вам снимать опять надо? Давайте я смену позову. А то всё руки, руки. У рук имена есть.',
    a_dog:'Дедлайн принёс договор. Не ваш. Но с подписью.'
  };
  if(t.id===state.trusted)lines[t.id]=client?'«Я очередь уже проверил. А ты иди, пожалуйста, поешь. Это говорит человек, который сегодня завтракал в четыре».':'«Можешь сегодня не заглядывать в макет. Я сама напишу Саше и отдам его в печать».';
  const fallback=t.lines||defaults[t.id]||'Здесь пока тихо.';
  speak(t,lines[t.id]||(Array.isArray(fallback)?K.rand(fallback):fallback));
}
// Локальное сохранение и управление камерой.
$('phone').onclick=phoneMenu;$('bag').onclick=bag;$('identity').onclick=profile;
$('use').onclick=()=>interact(W.near);$('guide').onclick=guide;
$('objective').onclick=()=>{
  if(yardGoal())return yardProgress();
  if(!story)return currentZone==='dvor'?yardMenu():another(currentZone);
  if(currentZone==='dvor'&&!(sasha&&primary[0]?.at==='voronka'))return backToWork();
  if(!primary.length&&!state.trackPersonal)return dayEnd();
  tasks();
};
document.querySelectorAll('[data-area]').forEach(b=>b.onclick=()=>gotoZone(b.dataset.area));
$('follow').onclick=()=>{W.pan=null;cv.focus()};
function zoom(level){
  W.zoomLevel=clamp(level,-3,3);
  W.resize();
}
$('zoomIn').onclick=()=>zoom((W.zoomLevel||0)+1);
$('zoomOut').onclick=()=>zoom((W.zoomLevel||0)-1);
cv.addEventListener('wheel',e=>{e.preventDefault();zoom((W.zoomLevel||0)-Math.sign(e.deltaY)*.35)},{passive:false});
let pinch;
cv.addEventListener('touchstart',e=>{
  if(e.touches.length===2){
    const [a,b]=e.touches;
    pinch={dist:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),level:W.zoomLevel||0};
    cv.dispatchEvent(new Event('pointercancel'));
  }
});
cv.addEventListener('touchmove',e=>{
  if(pinch&&e.touches.length===2){
    const [a,b]=e.touches;
    zoom(pinch.level+Math.log(Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)/pinch.dist)/Math.log(1.2));
  }
});
cv.addEventListener('touchend',()=>{pinch=null});
layer.onclick=e=>{if(e.target===layer)close()};
addEventListener('keydown',e=>{
  if(!layer.hidden&&!K.bossOn()&&!e.repeat){
    if(e.key==='Tab'){
      const items=[...panel.querySelectorAll('button:enabled,summary')].filter(b=>b.offsetWidth);
      if(e.shiftKey&&(document.activeElement===items[0]||document.activeElement===panel)){e.preventDefault();items.at(-1)?.focus()}
      else if(!e.shiftKey&&document.activeElement===items.at(-1)){e.preventDefault();items[0]?.focus()}
    }
    if(/^[1-9]$/.test(e.key)&&!$('choices').hidden)$('choices').children[Number(e.key)-1]?.click();
  }
});
const boss=K.boss;
K.boss=show=>{
  const before=K.bossOn();boss(show);
  if(before===K.bossOn())return;
  if(!before){pauseBefore=W.paused;W.paused=true;W.keys={};state.hides=(state.hides||0)+1;store()}
  else W.paused=pauseBefore;
  $('world').inert=filmOpen||K.bossOn()||!layer.hidden||!arcade.hidden;
  storyUI?.sound();
  layer.inert=arcade.inert=K.bossOn();
};
$('hideGame').onclick=()=>K.boss(true);
if(sasha)storyUI=KV.sashaUI({W,K,state,looks,npcs,things,open,store,paintFace,finishScene,esc,paras,slip,bubbles,stop,
  scene,compute,gotoZone,another,journal,setFilm:on=>{filmOpen=on;$('world').inert=on;},soundOff});
W.resize();W.bind();compute();W.start();store();
addEventListener('pageshow',e=>{ if(e.persisted)location.reload(); });
new ResizeObserver(()=>{W.resize();if(W.speaker)W.spaceAbove=W.vh;}).observe(stage);
if(K.temporary)K.toast('Хранилище отключено. Игра запомнит решения до закрытия страницы.',4800);
if(params.has('menu'))profile();
else if(sasha&&(!state.introduced||params.get('intro')==='1'))storyUI.intro(!!state.introduced);
else if(client&&!sasha&&!state.end)open('Продолжить прежнюю историю?','У Саши появился новый сценарий',paras('Твоё прохождение сохранено. В новой истории Саша представится, а от первого письма Нике будет зависеть весь декабрь.'),
  [['Начать новую историю с пролога',restart],['Продолжить прежнюю',close,'quiet']]);
})();
