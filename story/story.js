(() => {
  'use strict';
  const $ = (q, root=document) => root.querySelector(q);
  const all = (q, root=document) => [...root.querySelectorAll(q)];
  const film=$('#film'), chapters=all('.chapter'), anchors=all('.scroll-track > div');
  const track=all('.track button'), hint=$('.scroll-hint'), dialog=$('#sheet');
  const ball=$('.bauble'), orbit=$('.orbit'), swing=$('.swing'), sound=$('.sound');
  const paper=$('.paper'), glow=$('.glow'), sky=$('.sky'), scenery=$('.scenery');
  const phone=$('.phone'), gift=$('.gift'), mac=$('.computer'), dial=$('#dial');
  const iris=createMechanism(dial);
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const snow=makeWinter(), foley=makeFoley();
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b));
  const lerp=(x,y,t)=>x+(y-x)*t;
  const ease=x=>x*x*(3-2*x);
  const ramp=(p,a,b)=>ease(clamp((p-a)/(b-a)));
  const mix=(p,a,b,x,y)=>lerp(x,y,ramp(p,a,b));
  const envelope=(p,a,b,c,d)=>ramp(p,a,b)*(1-ramp(p,c,d));
  const setAlpha=(node,x)=>{
    node.style.visibility=x<=0?'hidden':'visible';
    node.style.opacity=clamp(x);
  };
  const shift=(x,y)=>'translate3d('+x+'px,'+y+'px,0)';
  const stop=[0,1.1,2.8,4.65,6.5,8.25];
  const last=stop.length-1;
  const size={};
  let progress=0,target=0,current=-1,raf=0,lastTime=0,lastDraw=-1;
  let pointer=0,cursor=0,tilt=0,speed=0,kick=0,flight=null;
  const parts={
    heading:$('.cover h1'),label:$('.cover .eyebrow'),play:$('.cover .primary'),thread:$('.thread'),
    halo:$('.halo'),first:$('.note-one'),second:$('.note-two'),cord:$('.cord path'),
    where:$('.where'),law:$('.law'),roles:$('#roles-title'),either:$('.either'),
    brand:$('.brand-side p'),agency:$('.agency-side p'),brief:$('.brief'),
    reels:all('.reels div'),break:$('.break-copy'),boss:$('.secret'),flash:$('.exposure'),
    invitation:$('.invitation'),pins:all('.pin'),screen:$('.screen')
  };
  // Keep each word together while choreographing individual letterforms.
  const letters=all('[data-letters]').map(el=>{
    const title=el.textContent.trim();
    el.setAttribute('aria-label',title);
    el.textContent='';
    title.split(' ').forEach((word,k)=>{
      const group=document.createElement('span');
      group.className='word';
      group.setAttribute('aria-hidden','true');
      for(const char of word) {
        const glyph=document.createElement('i');
        glyph.textContent=char;
        group.append(glyph);
      }
      if(k) el.append(' ');
      el.append(group);
    });
    return {el,chars:all('i',el)};
  });
  parts.reels.forEach(row=>{
    const phrase=row.textContent;
    row.textContent='';
    for(let j=0;j<5;j++) {
      const span=document.createElement('span');
      span.textContent=phrase;
      row.append(span);
    }
  });
  function refresh() {
    if(!raf) raf=requestAnimationFrame(frame);
  }
  function position() {
    const distance=clamp(scrollY/size.unit,0,stop[last]);
    const index=stop.findIndex(point=>point>distance);
    if(index<2) return distance;
    const length=stop[index]-stop[index-1];
    const unit=(distance-stop[index-1])/length;
    // Spend more of a continuous gesture in the legible portion of a shot.
    // Positive slope everywhere keeps very slow scrolling reversible.
    return distance-length*.072*Math.sin(unit*Math.PI*2);
  }
  function measure() {
    size.w=film.clientWidth;
    size.h=film.clientHeight;
    size.portrait=size.w<=size.h;
    size.unit=anchors[last].offsetTop/stop[last];
    size.ball=orbit.offsetWidth;
    size.x=orbit.offsetLeft+size.ball/2;
    size.y=orbit.offsetTop+size.ball/2;
    size.prop=phone.offsetWidth;
    snow.resize(size.w,size.h);
    target=progress=position();
    flight=null;
    lastDraw=-1;
    refresh();
  }
  function activate(i) {
    if(i===current) return;
    if(current!==-1 && !motion.matches) foley.effect(i===2?'phone':i===5?'glass':'click');
    film.dataset.scene=i;
    current=i;
    chapters.forEach((chapter,j)=>chapter.inert=j!==i);
    track.forEach((b,j)=>{
      if(j===i) b.setAttribute('aria-current','step');
      else b.removeAttribute('aria-current');
    });
    ball.inert=i>1;
    mac.inert=i!==4;
    $('.current').textContent='0'+(i+1);
    $('.direction').textContent=i===last?'В начало':i===0?'Листайте вниз':'Дальше';
    hint.dataset.go=String((i+1)%stop.length);
  }

  // Rotate and scale a rigid object about a real feature of the artwork.
  // The lens, dial and glass share the same screen-space pivot between shots.
  function place(node,x,y,span,fx=.5,fy=.5,turn=0) {
    const base=size.prop;
    node.style.transform=shift(x,y)+' rotate('+turn+'deg) scale('+span/base+') '+shift(-base*fx,-base*fy);
  }
  function word(i,x,dir,tilt=0) {
    const {el,chars}=letters[i];
    el.style.opacity=x<=0?0:1;
    if(x<=0) return;
    for(let k=0;k<chars.length;k++) {
      const f=(dir<0?k:chars.length-k-1)/chars.length;
      const v=1-ramp(x,.24*f,.76+.24*f);
      const char=chars[k];
      char.style.opacity=1-v;
      char.style.transform=v===0?'none':
        'translate3d('+v*dir*35+'%,'+v*(106+Math.sin(k*.8)*26)+'%,0) rotate('+v*tilt+'deg)';
    }
  }
  function phrase(el,k,dx=0,dy=38) {
    el.style.opacity=k;
    el.style.transform=shift((1-k)*dx,(1-k)*dy);
  }
  function type(p) {
    const {w,h,portrait}=size;
    const leave=ramp(p,0,.61);
    const cover=chapters[0];
    setAlpha(cover,1-ramp(p,.22,.57));
    if(leave<1) {
      const tx=portrait?0:-w*.21;
      parts.heading.style.transform=shift(tx*leave,-h*.42*leave)+' rotate('+(-7*leave)+'deg) scale('+(1+leave*.28)+')';
      parts.label.style.transform=shift(tx*leave,-h*.56*leave);
      parts.play.style.translate=tx*leave+'px '+-h*.22*leave+'px';
    }
    const live=(i,a,b)=>{const on=p>a&&p<b;chapters[i].style.visibility=on?'visible':'hidden';return on};
    if(live(1,.29,1.98)) {
      const t=envelope(p,.32,.98,1.38,1.89);
      const u=envelope(p,.48,1.07,1.49,1.97);
      word(0,t,-1,-14);
      word(1,u,1,18);
      letters[0].el.style.translate=((-1+t)*36+(p-1.1)*7)+'vw '+((1.1-p)*3)+'vh';
      letters[1].el.style.translate=((1-u)*34+(1.1-p)*7)+'vw '+((p-1.1)*3)+'vh';
      phrase(parts.first,envelope(p,.48,.91,1.46,1.72),65,0);
      phrase(parts.second,envelope(p,.65,1.04,1.39,1.76),-50,20);
      parts.halo.style.opacity=envelope(p,.5,.91,1.37,1.77);
      parts.halo.style.transform='rotate('+((p-1.1)*84)+'deg) scale('+(1+.18*(p-1.1))+')';
    }
    if(live(2,2,3.59)) {
      word(2,envelope(p,2.38,2.64,3.04,3.28),-1,-14);
      parts.cord.style.strokeDashoffset=1-ramp(p,2.06,2.77)-ramp(p,3.04,3.58);
      phrase(parts.where,envelope(p,2.41,2.65,3.04,3.25),-66,40);
      phrase(parts.law,envelope(p,2.46,2.7,3.01,3.22),55,35);
    }
    if(live(3,3.87,5.45)) {
      phrase(parts.roles,envelope(p,3.99,4.39,4.96,5.34),0,-50);
      word(3,envelope(p,4.28,4.54,4.97,5.17),-1,-16);
      word(4,envelope(p,4.19,4.56,5,5.27),1,14);
      phrase(parts.brand,envelope(p,4.34,4.56,4.94,5.1),-66,6);
      phrase(parts.agency,envelope(p,4.28,4.56,5.02,5.2),66,6);
      phrase(parts.either,envelope(p,4.25,4.58,4.96,5.36));
    }
    if(live(4,5.51,7.36)) {
      word(5,envelope(p,5.78,6.28,6.79,7.25),-1,-20);
      const k=envelope(p,5.5,5.99,6.88,7.35);
      parts.reels.forEach((row,j)=>{
        row.style.opacity=k;
        row.style.transform=shift((-1+(p-6.5)*(j===1?.32:-.32))*w,0);
      });
      phrase(parts.break,envelope(p,5.95,6.32,6.86,7.22),-44,26);
      phrase(parts.boss,envelope(p,6.12,6.49,6.94,7.3),44,26);
    }
    if(live(5,7.46,9)) {
      phrase(parts.invitation,ramp(p,7.48,8.01),0,-h*.12);
      parts.pins.forEach((el,j)=>phrase(el,ramp(p,7.66+j*.08,8.05+j*.09),0,62));
    }
  }
  function paint(p) {
    const {w,h,portrait}=size,unit=Math.min(w,h);
    const nearest=stop.reduce((i,v,n)=>Math.abs(v-p)<Math.abs(stop[i]-p)?n:i,0);
    activate(nearest);
    track.forEach((button,i)=>button.style.setProperty('--part',i===0?1:clamp((p-stop[i-1])/(stop[i]-stop[i-1]))));
    type(p);

    // A common optical path, in physical pixels. The centre follows a continuous
    // curve, even when the pointer stops in the middle of a transition.
    const cx=w/2,cy=h/2;
    const move=ramp(p,.02,.96);
    const noteY=portrait?h*.48:cy;
    const noteD=portrait?Math.min(w*.54,h*.272):Math.min(w*.337,h*.544);
    const dialD=portrait?Math.min(w*.83,h*.56):Math.min(w*.55,h*.77);
    const callW=portrait?Math.min(h*.267,w*.58):Math.min(w*.372,h*.564);
    const boxW=portrait?Math.min(h*.24,w*.52):Math.min(w*.335,h*.565);
    const monitorW=portrait?Math.min(w*.56,h*.276):Math.min(w*.357,h*.577);
    const phoneX=cx-callW*.145,phoneY=portrait?h*.396:h*.582;
    const giftX=cx+boxW*.264,giftY=(portrait?h*.48:h*.505)+boxW*.283;
    const phoneDial=callW*.398,giftLens=boxW*.267;
    const swell=ramp(p,1.27,1.94);
    const settle=ramp(p,1.91,2.65);
    let x=lerp(lerp(size.x,cx,move),phoneX,settle);
    let y=lerp(lerp(lerp(size.y,noteY,move),cy,swell),phoneY,settle);
    let d=lerp(lerp(lerp(size.ball,noteD,move),dialD,swell),phoneDial,settle);
    const daylight=Math.max(envelope(p,1.68,2.22,3.53,3.75),envelope(p,5.47,5.6,7.4,7.7));
    paper.style.opacity=daylight;
    film.classList.toggle('light',daylight>.57 && p<7.42 && (p<3.51||p>5.8));
    film.style.setProperty('--shade',Math.max(envelope(p,1.76,1.92,2.24,2.44),
      envelope(p,3.18,3.41,4.28,4.47),envelope(p,5.11,5.37,5.91,6.12),envelope(p,7.22,7.54,7.8,8)));
    sky.style.opacity=1-Math.max(envelope(p,.6,.92,1.51,1.91),envelope(p,1.96,2.36,3.1,3.52),ramp(p,5.2,5.55));
    glow.style.transform=shift(portrait?0:-.189*w*move,0);
    parts.flash.style.opacity=envelope(p,5.34,5.57,5.62,5.93);

    const conversion=ramp(p,1.48,1.97);
    const bauble=1-ramp(p,1.93,2.015);
    setAlpha(orbit,bauble);
    if(bauble) {
      orbit.style.transform=shift(x-size.x,y-size.y)+' scale('+d/size.ball+')';
      parts.thread.style.opacity=1-ramp(p,.25,.68);
      const trim=ramp(p,.4,.87);
      ball.style.clipPath=trim?'circle('+(69-26*trim)+'% at 50% 58.8%)':'none';
      ball.style.setProperty('--ink-shadow',envelope(p,.5,.93,1.47,1.72)*.75);
    }
    if(p>=2.65 && p<3.82) {
      const advance=ramp(p,3.02,3.79);
      x=lerp(phoneX,cx,advance);
      y=lerp(phoneY,cy,advance);
      d=phoneDial*Math.pow(1.21*Math.hypot(w,h)/phoneDial,advance);
    }
    const phoneVisible=envelope(p,1.74,1.94,3.47,3.63);
    setAlpha(phone,phoneVisible);
    if(phoneVisible>0) {
      const open=ramp(p,1.74,2.19);
      const turn=mix(p,1.75,2.65,-31,0)+mix(p,3.02,3.66,0,28);
      place(phone,x,y,d/.398,.355,.524,turn);
      phone.style.clipPath=open===1?'none':'circle('+(18+66*open)+'% at 35.5% 50.8%)';
    }

    // Passing through the aperture hides the change of environment inside
    // the shutter. Its diameter exceeds the viewport diagonal at the join.
    if(p>=3.82) {
      const focus=ramp(p,3.83,4.54);
      const closeup=ramp(p,4.94,5.64);
      x=lerp(cx,giftX,focus*(1-closeup));
      y=lerp(cy,giftY,focus*(1-closeup));
      d=giftLens*Math.pow(1.21*Math.hypot(w,h)/giftLens,1-focus)*Math.pow(unit*1.24/giftLens,closeup);
    }
    const giftVisible=envelope(p,3.98,4.14,5.37,5.57);
    setAlpha(gift,giftVisible);
    if(giftVisible>0) place(gift,x,y,d/.267,.764,.783,mix(p,3.89,4.56,32,-3)+mix(p,4.67,5.6,0,-18));

    const assembly=envelope(p,1.29,1.53,4.1,4.42);
    const exposure=envelope(p,5.1,5.38,5.57,5.65);
    const metal=Math.max(assembly,exposure);
    setAlpha(dial,metal);
    if(metal>0) {
      const lens=Math.max(ramp(p,3.2,3.51),exposure);
      const closed=envelope(p,3.38,3.78,3.85,4.19)+envelope(p,5.23,5.49,5.53,5.7);
      const spin=mix(p,1.28,2.14,-2.8,0)+mix(p,3.04,4.52,0,4.2)+mix(p,5,5.57,0,1.87);
      place(dial,x,y,d*1.012);
      iris(conversion,spin,ramp(p,1.73,1.95),lens,closed);
    }

    const tune=ramp(p,5.56,6.28), enter=ramp(p,6.93,7.89);
    const tvX=cx;
    const tvY=lerp(lerp(cy,(portrait?h*.378:h*.574)-monitorW*.148,tune),cy,enter);
    const tvWidth=monitorW*Math.pow(Math.max(w/.58,h/.4)/monitorW,1-tune+enter);
    const computerVisible=envelope(p,5.56,5.64,7.8,7.9);
    setAlpha(mac,computerVisible);
    if(computerVisible>0) place(mac,tvX,tvY,tvWidth,.481,.352,(1-tune)*12);
    const inside=ramp(p,7.09,7.35);
    parts.screen.style.opacity=1-ramp(p,7.03,7.22);
    setAlpha(scenery,inside);
    if(inside>0) {
      const cutX=Math.max(0,cx-tvWidth*.305);
      const cutY=Math.max(0,tvY-tvWidth*.211);
      const cutB=Math.max(0,h-tvY-tvWidth*.211);
      const radius=Math.min(tvWidth*.05,Math.max(cutX,cutB));
      scenery.style.clipPath='inset('+cutY+'px '+cutX+'px '+cutB+'px round '+radius+'px)';
      scenery.firstElementChild.style.transform='scale('+(1+.18*(1-enter))+')';
    }
  }

  function frame(ms) {
    raf=0;
    if(document.hidden || Kit.bossOn() || dialog.open) return;
    const dt=clamp((ms-lastTime)/1000,.001,.06),t=ms/1000;
    lastTime=ms;
    if(flight) {
      const r=clamp((ms-flight.start)/flight.duration);
      window.scrollTo({top:lerp(flight.from,flight.to,ease(r)),behavior:'instant'});
      target=position();
      if(r===1) flight=null;
    }
    const old=progress;
    progress+= (target-progress)*(1-Math.exp(-dt*10.4));
    if(Math.abs(target-progress)<.0002)progress=target;
    if(motion.matches) progress=stop.reduce((best,v)=>Math.abs(v-target)<Math.abs(best-target)?v:best,0);
    if(progress!==lastDraw) {paint(progress);lastDraw=progress}
    const travel=progress-old;
    if(!motion.matches) {
      cursor+=(pointer-cursor)*(1-Math.exp(-dt*4.5));
      speed+=((-tilt+cursor*2+Math.sin(t*1.4)*.88)*18-speed*3.6)*dt;
      speed=clamp(speed+travel*22,-80,80);
      tilt=clamp(tilt+speed*dt,-11,11);
      if(progress<2.02) swing.style.transform='rotate('+(tilt*(1-ramp(progress,.3,1.2)))+'deg)';
      sky.style.translate=cursor*-14+'px 0';
      if(progress>3.92&&progress<5.57) gift.style.translate=cursor*12*envelope(progress,4.25,4.54,4.94,5.14)+'px 0';
    }
    if(progress<2.02) snow.globe(dt,t,tilt);
    if(progress>5.56 && progress<7.87) snow.monitor(t);
    snow.field(dt,t,film.classList.contains('light'),travel,cursor);
    if(!motion.matches || flight) refresh();
  }
  function go(n) {
    n=clamp(n,0,last);
    if(dialog.open) dialog.close();
    const to=anchors[n].offsetTop;
    if(motion.matches || Math.abs(n-current)>1) {
      // A direct shortcut does not race the visitor through the entire film.
      const jump=()=>{
        window.scrollTo({top:to,behavior:'instant'});
        progress=target=position();
        paint(progress);
        lastDraw=progress;
      };
      flight=null;
      if(!motion.matches && document.startViewTransition) document.startViewTransition(jump);
      else jump();
    } else {
      flight={from:scrollY,to,start:performance.now(),duration:clamp(Math.abs(to-scrollY)/size.unit*864,600,1580)};
      refresh();
    }
  }
  // Wheel, touch, scrollbar and trackpad are native. Navigation buttons alone
  // use a timed flight and any manual scrolling immediately takes over.
  window.addEventListener('scroll',()=>{target=position();refresh()},{passive:true});
  for(const event of ['wheel','touchstart','pointerdown']) {
    window.addEventListener(event,()=>{flight=null},{passive:true});
  }
  motion.addEventListener('change',measure);

  const pages={menu:'Меню',rules:'Как играть',games:'Мини-игры',achievements:'Достижения'};
  function openPage(name) {
    if(!pages[name]) return;
    $('#sheet-title').textContent=pages[name];
    for(const id of Object.keys(pages)) $('#'+id).hidden=id!==name;
    dialog.dataset.page=name;
    if(name==='achievements') Kit.renderAchievements($('#achievements'),{inline:true});
    if(!dialog.open) dialog.showModal();
    dialog.scrollTop=0;
    $('.close').focus({preventScroll:true});
  }
  dialog.addEventListener('close',refresh);
  document.addEventListener('click',e=>{
    const nav=e.target.closest('[data-go]');
    const page=e.target.closest('[data-open]');
    if(nav) {e.preventDefault();go(+nav.dataset.go)}
    else if(page) openPage(page.dataset.open);
    else if(e.target===dialog || e.target.closest('.close')) dialog.close();
  });
  // A modal consumes Escape before the game's global boss shortcut.
  document.addEventListener('keydown',e=>{
    if(dialog.open) {
      if(e.key==='Escape') {e.preventDefault();e.stopPropagation();dialog.close()}
      return;
    }
    if(Kit.bossOn() || e.altKey || e.ctrlKey || e.metaKey) return;
    const jump={Home:0,End:last,PageDown:current+1,ArrowDown:current+1,PageUp:current-1,ArrowUp:current-1};
    if(Object.hasOwn(jump,e.key)) {e.preventDefault();go(jump[e.key])}
  },true);

  $('.boss').onclick=()=>Kit.boss(true);
  // Reuse the very same spreadsheet and saved achievement as the game.
  const boss=Kit.boss;
  Kit.boss=function(show) {
    boss(show);
    const active=Kit.bossOn();
    film.inert=active;
    if(active) {
      const back=$('#kbBack');
      back.textContent='Лист1 ↩';
      back.title='Вернуться к игре (Esc)';
      back.setAttribute('aria-label',back.title);
      back.focus({preventScroll:true});
    } else refresh();
  };
  sound.onclick=()=>{
    const enabled=foley.toggle();
    sound.setAttribute('aria-pressed',String(enabled));
    $('.sound-state').textContent=enabled?'Звук вкл.':'Звук выкл.';
  };
  ball.onclick=()=>{
    if(!motion.matches) {snow.shake();speed=(++kick%2?1:-1)*65}
    else go(current+1);
    foley.effect('glass');
  };
  window.addEventListener('pointermove',e=>{
    if(e.pointerType==='mouse') pointer=2*e.clientX/size.w-1;
  },{passive:true});
  document.documentElement.addEventListener('pointerleave',()=>pointer=0);
  window.addEventListener('resize',measure);
  window.addEventListener('pageshow',measure);
  document.addEventListener('visibilitychange',refresh);
  const deepLink={rules:'rules',games:'games',achievements:'achievements',cast:'rules'};
  function readLink() {
    const panel=deepLink[location.hash.slice(1)];
    if(panel) openPage(panel);
  }
  window.addEventListener('hashchange',readLink);
  if(!scrollY && !location.hash && !motion.matches) {
    film.classList.add('play-in');
    tilt=-7;
  }
  // Возврат с карты в том же браузере не должен сбрасывать выбор роли.
  function showSaves(){
    const last=Kit.get('quick:1:last',null);
    const play=$('.cover .primary');
    play.firstChild.textContent='Начать игру ';
    play.dataset.go='5';
    play.removeAttribute('title');
    play.querySelector('.resume-details')?.remove();
    for(const [side,cls,hero] of [['client','factory','Саша'],['agency','agency','Женя']]){
      const save=Kit.get(side==='client'?'quick:2:client':'quick:1:agency',null);
      if(!save?.summary)continue;
      const pin=$('.pin.'+cls);
      pin.querySelector('small').textContent=hero+' · '+save.summary;
      pin.title=save.task;
      if(side===last&&!save.end){
        play.firstChild.textContent='Продолжить · '+hero+' ';
        const detail=document.createElement('small');
        detail.className='resume-details';
        detail.textContent=save.summary+' — '+save.task;
        play.append(detail);
        play.href='ofis/?side='+side;
        play.removeAttribute('data-go');
        play.title=save.task;
      }
    }
  }
  showSaves();
  window.addEventListener('pageshow',showSaves);
  measure();
  paint(progress);
  document.fonts.ready.then(measure);
  readLink();
})();
