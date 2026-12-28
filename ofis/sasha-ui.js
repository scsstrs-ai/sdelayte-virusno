/* Сцены Саши используют тот же мир, управление и сохранение, что и обычная прогулка. */
'use strict';
KV.sashaUI=function({W,K,state,looks,npcs,things,open,store,paintFace,finishScene,esc,paras,slip,bubbles,stop,setFilm,soundOff,scene,compute,gotoZone,another,journal}){
  const $=id=>document.getElementById(id),panel=$('panel');
  const track=new Audio('december.mp3');
  track.volume=.3;
  track.loop=true;
  let music=K.get('music',true),started=false,film=null,audioCtx,ringTimer;
  const musicButton=document.createElement('button');
  musicButton.id='music';
  $('tools').append(musicButton);
  function sound(){
    const pause=document.hidden||soundOff()||!music;
    if(film)film.inert=K.bossOn();
    if(pause)track.pause();
    else if(started&&track.paused)track.play().catch(()=>{started=false;});
    if(audioCtx){
      if(pause&&audioCtx.state==='running')audioCtx.suspend().catch(()=>{});
      if(!pause&&audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});
    }
    track.volume=film ? .34 : !state.f.call ? .11 : .21;
    for(const button of document.querySelectorAll('#music,[data-sound]')){
      const label=music?'Выключить звук':'Включить звук';
      button.title=label;button.setAttribute('aria-label',label);button.setAttribute('aria-pressed',music);
      button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l6-5v16l-6-5H3Z '+(music?'M16 8q4 4 0 8M19 5q7 7 0 14':'M16 9l6 6m0-6-6 6')+'"/></svg>';
    }
  }
  function unlock(){
    if(!music||soundOff()||document.hidden)return;
    started=true;
    try{audioCtx??=new AudioContext()}catch{}
    sound();
  }
  function toggle(){music=!music;K.set('music',music);if(music)unlock();else sound();}
  musicButton.onclick=toggle;
  document.addEventListener('click',ev=>{
    if(!ev.target.closest('#music,[data-sound]')&&!started)unlock();
  },true);
  document.addEventListener('keydown',ev=>{if(!started&&ev.key!=='Escape')unlock()});
  document.addEventListener('visibilitychange',sound);
  window.addEventListener('pagehide',()=>{track.pause();clearInterval(ringTimer)});
  new MutationObserver(sound).observe($('arcade'),{attributes:true,attributeFilter:['hidden']});
  sound();
  // Короткий сигнал рабочего телефона. После трёх звонков остаётся визуальная метка.
  function ring(){
    let count=0;
    function signal(){
      if(state.f.call||count>=3){clearInterval(ringTimer);return;}
      if(!music||!audioCtx||document.hidden||soundOff()||!$('layer').hidden||film)return;
      count++;
      const ctx=audioCtx;
      for(const offset of [0,.29]){
        for(const hz of [440,480]){
          const osc=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+.03+offset;
          osc.frequency.value=hz;osc.connect(g);g.connect(ctx.destination);
          g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.038,t+.02);
          g.gain.setValueAtTime(.038,t+.14);g.gain.linearRampToValueAtTime(0,t+.22);
          osc.start(t);osc.stop(t+.23);
        }
      }
    }
    clearInterval(ringTimer);signal();ringTimer=setInterval(signal,2900);
  }
  const introLines=KV.sashaScript.bonus.intro;
  const frames=[
    [36,10,1.2,introLines[0],introLines[1]+' '+introLines[2]+'\n'+introLines[3],'Дальше'],
    [5.5,12,1.45,'А на самом деле?',introLines[4]+'\n'+introLines[5],'Заглянуть на завод'],
    [21.5,7,1.72,'Всё это — наш крем.',introLines[6]+'\n'+introLines[7],'А когда старт?'],
    [6.8,16.5,1.75,'Старт продаж',introLines[8]+'\n'+introLines[9],'И как тебе?'],
    [6,12,1.62,'Между нами…',introLines[10]+' '+introLines[11]+'\n'+introLines[12],'Заглянуть в сообщения'],
    [3.6,12,1.88,'Только бы без точек.',introLines[14],'Начать рабочий день']
  ];
  function intro(replay=false){
    if(film)return;
    stop();setFilm(true);document.body.classList.add('cinema');
    film=document.createElement('section');film.id='prologue';film.tabIndex=-1;film.setAttribute('aria-label','Вступление Саши');
    film.innerHTML='<div class="cinema-top"><span>26 декабря 2026 <i></i> 08:57</span><button data-sound></button><button id="skip">Пропустить</button></div>'+
      '<div class="narration"><div class="nameplate"><canvas width="280" height="280"></canvas><div>Саша Миронова<small>Маркетинг · «Роса»</small></div></div>'+
      '<div id="frameCopy" aria-live="polite"></div><div class="film-foot"><button id="prevFrame" aria-label="Назад">←</button><button id="nextFrame"></button><div id="dots"></div></div></div>';
    document.body.append(film);
    paintFace(film.querySelector('canvas'),looks.client,'client');
    film.querySelector('[data-sound]').onclick=toggle;sound();
    let index=0,from,age=0;
    function move(i){
      from=i===0&&index===0?null:[W.cam.x,W.cam.y,W.zoom];age=0;index=i;
      const [,,,title,copy,next]=frames[i];
      const last=i===frames.length-1;
      $('frameCopy').innerHTML='<div class="film-line">'+(last?'<div class="directorPing"><strong>Полина Викторовна · генеральный директор</strong>'+esc(introLines[13])+'</div>':'')+'<h1>'+esc(title)+'</h1>'+paras(copy)+'</div>';
      $('dots').innerHTML=frames.map((_,j)=>'<i class="'+(j===i?'selected':'')+'"></i>').join('');
      $('prevFrame').hidden=!i;
      $('nextFrame').textContent=(replay&&last?'Вернуться к игре':next)+'\u00a0→';
    }
    function leave(){
      if(!film)return;
      state.introduced=true;
      W.o.cameraCue=null;W.pan=null;setFilm(false);
      film.remove();film=null;document.body.classList.remove('cinema');W.resize();
      stop();$('cv').focus({preventScroll:true});sound();store();
      if(!state.f.call)ring();
    }
    W.o.cameraCue=dt=>{
      const [u,v,z]=frames[index],pos=W.iso(u,v,30),portrait=W.vw<700&&W.vh>530;
      age+=dt;
      const target=z*(portrait ? .85 : 1);
      const amount=W.o.reduced||!from?1:Math.min(1,age/1.22);
      const k=amount*amount*(3-2*amount);
      const x=pos[0]-(portrait?0:W.vw*.20)/target, y=pos[1]+(portrait?W.vh*.219:0)/target;
      W.cam.x=x+(1-k)*((from?.[0]??x)-x);W.cam.y=y+(1-k)*((from?.[1]??y)-y);
      W.zoom=target+(1-k)*((from?.[2]??target)-target);
    };
    $('prevFrame').onclick=()=>move(index-1);
    $('nextFrame').onclick=()=>index<frames.length-1?move(index+1):leave();
    $('skip').onclick=leave;
    film.onkeydown=e=>{
      if(e.repeat)return;
      if(e.key==='ArrowRight'||e.key==='Enter'&&e.target===film){e.preventDefault();$('nextFrame').click();}
      if(e.key==='ArrowLeft'&&index){e.preventDefault();move(index-1);}
    };
    move(0);film.focus({preventScroll:true});W.resize();
  }
  const senders={apology:'anya',studio:'kostya',lera:'lera',kostya:'kostya',anya:'anya',mark:'anya',greeting:'mila',discount:'polina',missed:'nika',appointment:'nika',route:'agency',promise:'nika',recipients:'alina'};
  const {mail,bonus:B,epilogue}=KV.sashaScript;
  const f=state.f;
  state.readMail??={};
  const currentDate=id=>(id==='send'||id==='proof')&&f.mark!=='check'?'29 дек':mail[id].date;
  function person(id){
    if(!id||panel.querySelector('.byline canvas'))return;
    const face=document.createElement('canvas');face.width=face.height=160;
    panel.querySelector('.byline').prepend(face);
    paintFace(face,npcs[id]?.look||looks[id],id);
  }
  const details=(head,body)=>'<details class="enclosure"><summary>'+esc(head)+'</summary>'+body+'</details>';
  const source=([label,url])=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(label)+' ↗</a>';
  function attachment(id){
    switch(id){
      case 'fas':return paras(B.fas)+source(B.source);
      case 'sheet':return slip(B.sheet)+bubbles(B.comments);
      case 'guests':return slip(B.guests);
      case 'receipt':return slip(['Караоке «Вдох» · 23 декабря','Аренда зала «Космос»','Оплачено · 35 000 ₽']);
      case 'booking':return slip(['Студия · 27 декабря','Бронь на съёмку · 10 000 ₽','При отмене стоимость брони не возвращается.']);
      case 'video':return paras('Аня убирает варежку в карман, открывает тюбик одной рукой и показывает, сколько крема берёт. В последнем кадре варежка снова падает.');
      case 'post':return paras(B.post)+details('Открыть карточку товара',slip(['Крем для рук «Роса» · 75 мл','Начало продаж · 3 января','Промокод · ВАРЕЖКА']));
      case 'card':return paras(B.card);
      case 'mila':case 'sonya':case 'vera':return bubbles(B[id]);
      case 'front':case 'back':{
        const shot=state.log.find(x=>x.key==='catalog');
        const data=id==='front'?shot?.photo:shot?.secondPhoto;
        return data&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(data)?'<img class="snap" alt="Снимок для каталога" src="'+data+'">':paras('Крем для рук «Роса», 75 мл');
      }
      default:return '';
    }
  }
  function letter(id,full=true){
    const m=mail[id];
    const files=id==='toRuslan'?['front','back']:m.links;
    const label=(m.sender==='client'?'Отправитель и получатель':'От кого')+' · '+m.from;
    const head='<strong class="from">'+esc(label)+'<time>'+esc(currentDate(id))+'</time></strong>';
    let extra='';
    if(full)extra=(m.files||[]).map((name,i)=>files?.[i]?details(name,attachment(files[i])):slip([name])).join('');
    if(id==='prize')extra+=paras('Внешний отправитель. Изображения и ссылки заблокированы.');
    if(id==='proof')extra+=source(B.advertiser);
    if(id==='timur'&&f.compare&&f.route)extra+=slip([B.tests[['film','cafe','vk','club'].indexOf(f.route)]]);
    return '<article class="envelope">'+head+paras(m.body)+extra+'</article>';
  }
  function outbox(){
    return [f.promise,f.toRuslan&&'toRuslan',f.author&&'toAnya',f.toBoss&&'toBoss',
      ...(f.mila?KV.sasha.giftMail(f):[]),(f.msend||f.fixsend)&&'send',f.reply].filter(id=>id&&mail[id]);
  }
  function inbox(){
    return [f.checkLegal&&'duty',f.compare&&'timur',f.route&&'zhenya',f.price&&'price',f.recipients&&'alina',
      f.greeting&&'mila',f.fixproof&&'proof',f.mark&&'anya',f.mproof&&'proof',f.studio&&'studio',
      f.appointment&&'meeting','nika','menu','finance','prize',f.karaoke&&'karaoke'].filter(Boolean);
  }
  function notice(text){
    return '<p class="nudge">'+esc(text)+'</p>';
  }
  function calendar(){
    const booked=f.appointment||f.replacement||f.studio||f.conference;
    const rows=['26 декабря · 17:30 · Встреча с Полиной Викторовной','27 декабря · Репетиция корпоратива',
      '28 декабря · Отправка подарков','29 декабря · Проверить расписание на каникулы'];
    if(booked)rows.unshift('26 декабря · 12:00 · Экстренный созвон с «Родными» в «Миассе»');
    if(f.schedule)rows.push('30 декабря · 13:00 · Саша, обед. Без ноутбука. Я проверю');
    if(f.boss)rows.push('31 декабря · Защита плана до 14:00');
    if(f.lera==='vk')rows.push('Январь · Лера · '+(f.reply==='meet'?3:8)+' января');
    if(f.anya)rows.push('Январь · Аня · '+(f.anya==='later'?9:5)+' января');
    return slip(rows);
  }
  const nikaFiles='<div class="attachments"><button data-file="fas"><b>PDF</b> Разъяснения ФАС.pdf</button><button data-file="sheet"><b>XLS</b> Медиаплан_январь_финал_точно.xlsx</button></div>';
  function desk(){mailbox(null,things.c_pc)}
  function mailbox(s,t,back){
    const active=!!s?.inbox&&!f.reply;
    const tabs=['Почта','Календарь','Документы','Чаты'];
    let sent=false,selectedReply=null;
    // Сравнение ответов ничего не записывает в историю. Только отправка меняет ветку.
    function compose(){
      const context='В январе рекламу в Telegram и на YouTube размещать нельзя. Под вопросом обзор Леры и ролик Кости. У Ани публикация во ВКонтакте.';
      const options=s.actions.map((a,i)=>
        '<label class="reply-card"><input type="radio" name="nika-reply" value="'+i+'"'+(selectedReply===a?' checked':'')+'>'+
        '<span><strong>'+esc(mail[a.value].subject)+'</strong>'+esc(a.label)+'</span></label>'
      ).join('');
      const body=paras(context)+'<fieldset class="replies"><legend>Выбери ответ Саши</legend>'+options+'</fieldset>';
      open('Что делаем с рекламой в январе?','Кому — Ника из «Родных»',body,[
        ['← К письму',()=>show(0,'letter','nika'),'quiet'],
        ['Отправить Нике',()=>{if(selectedReply&&!f.reply)finishScene(s,selectedReply)}]
      ],t,'mail workstation composing');
      panel.dataset.scene='reply';panel.dataset.view='reply';person('nika');
      const send=$('choices').querySelector('.action');
      send.disabled=!selectedReply;
      panel.querySelector('.replies').onchange=e=>{
        selectedReply=s.actions[Number(e.target.value)];
        send.disabled=!selectedReply;
      };
      if(selectedReply)panel.querySelector('.reply-card:has(:checked)').scrollIntoView({block:'nearest'});
    }
    function show(tab=0,page='list',id='nika'){
      let title='',body='',buttons=[],face='';
      const list=sent?outbox():inbox();
      const go=(p,i=id)=>()=>show(0,p,i);
      const home=['← К письмам',go('list'),'quiet'];
      const files=page==='fas'||page==='sheet';
      if(page==='list'&&tab===0){
        title=sent?'Отправленные':'Входящие';
        if(active&&!sent)body=notice('Ника ждёт ответа по январскому запуску.');
        body+='<div class="inbox">'+list.map((id,i)=>{
          const m=mail[id];
          return '<button data-mail="'+i+'" data-id="'+id+'" class="'+(!sent&&!state.readMail[id]?'unread':'')+'"><strong>'+esc(m.from)+'</strong><span>'+esc(currentDate(id))+'</span><div>'+esc(m.subject)+'</div></button>';
        }).join('')+'</div>';
        if(!list.length)body+=paras('В этой папке пока пусто.');
        buttons.push([sent?'Во входящие':'Отправленные · '+outbox().length,()=>{sent=!sent;show()},'quiet']);
      }else if(page==='letter'){
        const m=mail[id];title=m.subject;face=m.sender;
        if(!sent){state.readMail[id]=true;store()}
        body=letter(id,id!=='nika');
        if(id==='nika'){
          body+=nikaFiles;
          if(active)buttons.push([selectedReply?'Вернуться к ответу →':'Выбрать ответ Нике →',compose]);
          else if(f.reply)body+=details('Мой ответ',letter(f.reply));
        }else if(id==='menu'){
          if(f.meal)body+=bubbles([...B.askIgor,...B.toTamara]);
          else if(!state.day&&!f.finance&&!f.menu)buttons.push(['Спросить Игоря',()=>{f.menu=true;store();compute();show(0,'letter',id)}]);
          else if(f.menu&&!f.finance)body+=notice('Записала. К Игорю зайду после ответа Нике.');
          else if(f.cliff)body+=bubbles(B.missedMeal);
        }else if(id==='finance'){
          if(state.receipt)body+=notice('Чек уже у Инны Борисовны.');
          else if(!state.day){
            buttons.push(['Найти «караоке» в почте',go('letter','karaoke')]);
            if(!state.helpFinance&&!f.payments)buttons.push(['Напомнить в финансах',()=>{state.helpFinance=true;store();show(0,'letter',id)},'quiet']);
            if(state.helpFinance)body+=notice('Напоминание сохранено. Оно появится в финансовом отделе.');
          }
        }else if(id==='karaoke'){
          f.karaoke=true;store();
          if(!state.receipt)buttons.push(['Переслать чек Инне Борисовне',()=>{sendReceipt();show(0,'letter',id)}]);
          else body+=bubbles(B.receipt)+notice('Переслано Инне Борисовне');
        }else if(id==='prize'){
          const spam=v=>()=>{f.spam=v;store();show(0,'letter',id)};
          if(!f.spam)buttons.push(['Переслать в ИТ',spam('IT')],['В спам',spam('spam'),'quiet']);
          else body+=bubbles(f.spam==='IT'?B.IT:B.spam);
        }else if(id==='timur')body+=notice('Сравнение сохранено в заметках.');
        if(id==='proof'||id==='send'){
          const entry=state.log.find(x=>x.letter===id);
          if(entry)body+=slip(entry.rows);
        }
        buttons.push(home);
      }else if(files){
        title=page==='fas'?'Разъяснения ФАС':'Медиаплан января';body=attachment(page);
        buttons=[['← Вернуться к письму',go('letter','nika')]];
      }else if(tab===1){
        title='Календарь';body=calendar();
      }else if(tab===2){
        title='Документы';body=nikaFiles;
        if(f.payments)body+=slip(KV.sasha.ledger(f).rows);
        if(f.law)body+=slip(B.contracts);
        if(f.price)body+=slip(mail.price.files);
      }else{
        title='Сообщения';
        body=bubbles(B.morning.slice(0,2))+notice(B.typing)+bubbles(B.morning.slice(2));
        if(f.spam)body+=bubbles(f.spam==='IT'?B.IT:B.spam);
        if(f.meal)body+=bubbles(B.toTamara);
        if(state.receipt)body+=bubbles(B.receipt);
        body+=state.log.filter(x=>x.chat?.length).slice(-5).reverse().map(x=>details(x.title,bubbles(x.chat))).join('');
      }
      if(back)buttons.push(['К текущей задаче',back]);
      const nav='<nav class="desktop">'+tabs.map((txt,i)=>'<button data-tab="'+i+'" aria-pressed="'+(i===tab)+'">'+txt+'</button>').join('')+'</nav>';
      open(title,face==='nika'?'От Ники · агентство «Родные»':'Роса / Саша Миронова',nav+body,buttons,t,'mail workstation');
      panel.dataset.scene=active?'reply':'desk';panel.dataset.view=page;
      if(face)person(face);
      for(const el of panel.querySelectorAll('[data-mail]'))el.onclick=go('letter',el.dataset.id);
      for(const el of panel.querySelectorAll('[data-file]'))el.onclick=go(el.dataset.file);
      for(const el of panel.querySelectorAll('[data-tab]'))el.onclick=()=>{sent=false;show(+el.dataset.tab)};
    }
    show();
  }
  function sendReceipt(){
    if(state.receipt)return;
    f.karaoke=true;state.receipt=true;
    state.stats[1]=Math.min(100,state.stats[1]+5);store();
  }
  function decorate(s,t){
    panel.dataset.scene=s.key;
    const copy=panel.querySelector('.copy');
    if(s.letter){
      const id=s.letter,letterHTML=letter(id);
      if(id==='meeting'||id==='price'||id==='toAnya')copy.insertAdjacentHTML('beforeend',letterHTML);
      else copy.insertAdjacentHTML('afterbegin',letterHTML);
      state.readMail[id]=true;
      if(id==='proof')copy.querySelector('.envelope').insertAdjacentHTML('beforeend',details('Письмо Ани и согласованная версия',letter('anya')));
      if(id==='send')copy.querySelector('.envelope').insertAdjacentHTML('beforeend',details('Свериться с письмом Ани',letter('anya')));
      if(id==='duty')for(const a of s.actions)copy.insertAdjacentHTML('beforeend',details(mail[a.draft].subject,letter(a.draft)));
    }
    if(s.key==='mila')copy.insertAdjacentHTML('afterbegin',details('Открыть переписки с авторами',letter('alina')));
    if(s.key==='metric')copy.insertAdjacentHTML('beforeend',details('Открыть письмо Тимура',letter('timur')));
    if(s.key==='finance'&&state.helpFinance&&!state.receipt&&panel.dataset.page==='0'){
      copy.insertAdjacentHTML('afterbegin','<button class="reminder" data-receipt>Напоминание · Найти чек из караоке</button>');
      copy.querySelector('[data-receipt]').onclick=()=>{
        f.karaoke=true;store();
        open(mail.karaoke.subject,'Результат поиска',letter('karaoke'),[
          ['Переслать чек Инне Борисовне',()=>{sendReceipt();scene(s)}],['К разговору',()=>scene(s),'quiet']],t,'mail');
      };
    }else if(s.key==='finance'&&state.receipt&&panel.dataset.page==='0'){
      copy.insertAdjacentHTML('afterbegin',bubbles(B.receipt));
    }
    if(s.key==='report')copy.insertAdjacentHTML('afterbegin',bubbles(B.announced));
    if(s.at==='c_pc'&&f.reply&&!s.pages){
      const switcher=document.createElement('button');
      switcher.className='desk-link';switcher.textContent='Открыть почту и календарь';
      switcher.onclick=()=>mailbox(null,t,()=>scene(s));copy.prepend(switcher);
    }
    const bio=KV.sasha.identity[t.id];
    if(bio&&!state.log.some(x=>x.at===s.at))copy.insertAdjacentHTML('afterbegin','<div class="bio">'+esc(bio)+'</div>');
    const speaker=s.speaker||mail[s.letter]?.sender||senders[s.key];
    if(speaker&&!t.look){
      person(speaker);if(npcs[speaker])state.met[speaker]=true;
    }
    if(s.actions.length>1)panel.classList.add('options');
    if(s.key==='call')clearInterval(ringTimer);
    if(s.needed)checklist(s);
    if(s.faq)questions(s);
  }
  function checklist(s){
    const wrap=panel.querySelector('.copy > .slip'),button=$('choices').firstChild;
    const picked=new Set();
    button.disabled=true;
    wrap.className='checklist';
    wrap.innerHTML=s.rows.map((txt,i)=>'<button data-check="'+i+'" aria-pressed="false">'+esc(txt)+'</button>').join('')+
      '<output></output><p role="status"></p>';
    const status=wrap.querySelector('p');
    wrap.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
      if(picked.has(i))picked.delete(i);
      else {if(s.needed.length===1)picked.clear();picked.add(i);}
      wrap.querySelectorAll('button').forEach((el,j)=>el.setAttribute('aria-pressed',picked.has(j)));
      button.disabled=!picked.size;status.textContent='';
      wrap.querySelector('output').textContent=s.sum?'Итого  '+([...picked].reduce((v,j)=>v+s.sum[j],0)*1000).toLocaleString('ru-RU')+' ₽':'';
    });
    button.onclick=()=>{
      if(picked.size===s.needed.length&&s.needed.every(i=>picked.has(i)))return finishScene(s,s.actions[0]);
      const error=s.sum?(picked.has(4)?B.cashError:picked.has(1)||picked.has(3)?B.unpaid:B.missing):
        s.key==='archive'?(picked.has(1)?B.greetingError:picked.has(0)||picked.has(4)?B.archiveError:null):
        s.key==='print'&&picked.has(2)?B.wrongMenu:null;
      if(error)status.innerHTML=bubbles(error);else status.textContent=s.tip;
      status.scrollIntoView({block:'nearest'});
    };
  }
  function questions(s){
    const copy=panel.querySelector('.copy'),ok=$('choices').firstChild;
    ok.disabled=!state.asked?.[2];
    const faq=document.createElement('div');copy.append(faq);faq.className='faq';
    s.faq.forEach(([ask,answer],i)=>{
      const el=document.createElement('details');
      el.innerHTML='<summary>'+esc(ask)+'</summary>'+paras(answer);
      el.ontoggle=()=>{
        if(!el.open)return;
        for(const other of faq.querySelectorAll('details'))if(other!==el)other.open=false;
        state.asked??={};state.asked[i]=true;store();
        if(i===3){f.askedLeave=true;store();K.unlock('legal_leave')}
        if(i===2)ok.disabled=false;
        el.scrollIntoView({block:'nearest'});
      };
      faq.append(el);
    });
    faq.insertAdjacentHTML('beforeend','<small>Узнай, что записано в договорах с авторами.</small>');
  }
  function calls(s,t){
    let page=0;
    function draw(){
      const start=s.pages.slice(0,page).reduce((v,n)=>v+n,0);
      const btn=page===s.pages.length-1?s.actions.map(a=>[a.label,()=>{finishScene(s,a);sound()}]):[['Дальше →',()=>{page++;draw()}]];
      open(s.title,(s.key==='call'?'Входящий · агентство «Родные»':t.name||s.title)+' · '+(page+1)+' из '+s.pages.length,(!page?paras(s.body):'')+bubbles(s.chat.slice(start,start+s.pages[page])),
        [...btn,...(page?[['← Назад',()=>{page--;draw()},'quiet']]:[])],t,'call');
      panel.dataset.page=String(page);decorate(s,t);
      if(page)panel.querySelector('.bio')?.remove();
    }
    draw();
  }
  function sendDraft(s,a){
    const id=a.draft;
    open(mail[id].subject,'Черновик письма',letter(id),
      [['Отправить',()=>finishScene(s,a)],['Изменить ответ',()=>scene(s),'quiet']],things.c_pc,'mail workstation');
    panel.dataset.scene='sendDraft';person('client');
  }
  function reaction(s,act,next){
    const chat=act.after;
    const headings={call:'После звонка',meal:'Тамара Ивановна',report:'Разговор с директором',contracts:'Условия договоров',pitch:'Защита плана',cliff:'Незнакомый номер',mila:'Два новых сообщения',draft:'Переписка с производством',checkLegal:'Посадочный талон'};
    const from=chat.find(x=>x[0]!=='Саша')?.[0]||'Саша';
    const src={'Саша':'client','Инна Борисовна':'inna','Жанна':'zhanna','Ника':'nika','Алина':'alina','Даня':'danya','Женя':'agency','Мила':'mila','Лера':'lera','Костя':'kostya','Аня':'anya','Полина Викторовна':'polina','Игорь':'igor','Тамара Ивановна':'tamara','Руслан':'ruslan'};
    const draw=page=>{
      const start=page*4,last=start+4>=chat.length;
      const buttons=[[last?s.followLabel||'Продолжить':'Дальше →',last?next:()=>draw(page+1)]];
      if(page)buttons.push(['← Назад',()=>draw(page-1),'quiet']);
      open(headings[s.key]||from,'Саша Миронова'+(chat.length>4?' / '+(page+1)+' из '+Math.ceil(chat.length/4):''),
        (!page?slip(s.followRows):'')+bubbles(chat.slice(start,start+4)),buttons,things[s.at],'call');
      panel.dataset.scene='reaction';person(src[from]);
    };
    draw(0);
  }
  function custom(s,t){
    if(s.inbox){mailbox(s,t);return true}
    if(s.pages){calls(s,t);return true}
    return false;
  }
  function evening(){
    const day=state.day;
    if(day===4)return paras(f.pitch==='show'&&f.plan!=='defer'?'Пора на корпоратив.':'К расчётам вернёмся в январе.');
    let html=paras(B.evening[day]);
    if(day===0){
      if(f.kostya==='crew')html+=paras(B.filmNote);
      if(!f.meal)html+=bubbles(B.missedMeal);
      html+=slip([f.lera==='vk'?'Лера · '+(f.reply==='meet'?'3':'8')+' января':f.lera==='rights'?'Лера · получили права на ролик':'Лера · съёмка без размещения',
        f.kostya==='crew'?'Костя · три ролика':f.kostya==='new'?'Костя · эфир':'Костя · вернул 30 000 ₽','Аня · '+(f.anya==='later'?'9':'5')+' января']);
    }
    if(day===1)html+=bubbles(B.tomorrow);
    if(day===3)html+=bubbles(B.lastChat);
    return html;
  }
  function ending(name){
    const end=epilogue[name];if(!end)return null;
    const career=name==='Карьерный успех',solo=f.promise==='alone';
    return {body:bubbles([...end.chat,...(career?solo?B.alone:B.shared:[])]),label:career&&!solo?B.hug:end.label};
  }
  function credits(){
    open('Всех с наступающим!','После титров',
      bubbles([...(f.meal?B.afterParty:[]),...B.tea]),[
        ['Посмотреть мой декабрь',()=>journal('all')],['Заглянуть во двор',()=>gotoZone('dvor')],
        ['Узнать, как всё было у Жени',()=>another('agency')],['На главную',()=>{store();location.href='../'},'quiet']]);
    person('mila');
  }
  return {intro,custom,decorate,sound,desk,evening,sendDraft,reaction,ending,credits};
};
