/* Зимний квартал. Статичные детали рисуем один раз на земле и на фризе. */
window.KVWinter = function (W) {
  'use strict';
  const T = W.TS, random = Iso.hash, bulbs = [];
  function dot(c,x,y,r,col) {
    c.fillStyle=col; c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill();
  }
  function glow(c,x,y,r,col) {
    let g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col); g.addColorStop(1,'#ffd69000');
    c.fillStyle=g; c.fillRect(x-r,y-r,r*2,r*2);
  }
  function star(c,x,y,r,color) {
    c.save(); c.translate(x,y); c.fillStyle=color; c.beginPath();
    for(let i=0;i<8;i++){
      let a=i*Math.PI/4, l=i%2 ? .25*r : r;
      c.lineTo(Math.cos(a)*l,Math.sin(a)*l);
    }
    c.fill(); c.restore();
  }
  function lamp(c,x,y,size) {
    glow(c,x,y,size*7,'#ffac44bf');
    dot(c,x,y,size+1,'#df783b');dot(c,x,y,size,'#fff5bd');
    bulbs.push([x,y,size]);
  }
  function fir(c,x,y,angle,size) {
    c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);c.lineCap='round';
    for (let i=0;i<14;i++) {
      let v=i*.75;
      c.strokeStyle=['#244237','#3b6957','#558464','#264a46'][i%4];
      c.lineWidth=1.65; c.beginPath();c.moveTo(v,0);c.lineTo(v+7,(i%2?1:-1)*(8-i*.4));c.stroke();
    }
    c.restore();
  }
  W.bakeGround(function(w,c) {
    c.save();
    // Мягкий свет в дверных проёмах и тени от стен.
    Object.keys(W.edges).forEach(function(key) {
      const [axis,x,y]=key.split(':');
      c.save();c.translate(x*T,y*T);
      if(axis==='v') { c.rotate(-Math.PI/2); c.translate(-T,0); }
      const g=c.createLinearGradient(0,0,0,25);
      g.addColorStop(0,'#3208205c');g.addColorStop(1,'#42192500');
      c.fillStyle=g;c.fillRect(0,0,T,25);c.restore();
    });
    for (let off of [0,48]) {
      for(let i=0;i<8;i++){
        c.save();c.translate((off+1+i*3)*T,T);
        c.transform(1,0,.28,1,0,0);
        let g=c.createLinearGradient(0,0,0,205);
        g.addColorStop(0,'#fff1bb85'); g.addColorStop(1,'#ffcb8800');
        c.fillStyle=g;
        for(let u of [0,30]){ c.fillRect(u,0,26,89); c.fillRect(u,96,26,109); }
        c.restore();
      }
    }
    // Снег на границах дорожек, коньки на льду.
    for(let i=0;i<1300;i++) {
      let x=24+random(i,44,3)*24, y=3+random(i,22,5)*17;
      let bright=random(i,7,12);
      if (x>26 && x<46 && y<18.7 && bright<.84) continue;
      dot(c,x*T,y*T,1+1.5*bright,'#fffaff8c');
      if(bright>.978) star(c,x*T,y*T,5,'#fffaf5da');
    }
    c.save();c.beginPath(); c.rect(41*T,13*T,5*T,5*T);c.clip();
    for(let i=0;i<23;i++) {
      c.strokeStyle='#fffcfe66';c.lineWidth=.8;c.beginPath();
      c.ellipse((42+random(i,7,2)*4)*T,(13.5+random(i,8,13)*4)*T,34+i*3,55,i*.75,1,3.8);c.stroke();
    }
    c.restore();
    // Два сквозных прохода. Совпадают с двухклеточными разрывами стен.
    for(let [x,y,sign] of [[24,17,1],[48,8,-1]]) {
      c.save();c.translate(x*T,y*T);
      glow(c,0,0,110,'#ffce87ab');
      c.fillStyle='#811729'; c.fillRect(-60,-33,120,66);
      c.strokeStyle='#ffda9e';c.lineWidth=1.4;c.strokeRect(-55,-28,110,56);
      for(let i=0;i<2;i++) {
        c.fillStyle='#eed09c';c.fillRect(-60,-31+i*60,120,1);
        star(c,0,-19+i*38,5,'#ffc88d');
      }
      c.textAlign='center';c.textBaseline='middle'; c.fillStyle='#fff8dc';
      c.font='bold 13px "Onest Local", sans-serif';
      c.fillText(sign>0 ? 'Роса  ↔  Двор' : 'Двор  ↔  Родные',0,0,100);
      for(let i=0;i<9;i++){
        c.save();c.translate(sign*(69+i*11),Math.sin(i*.6)*5+(i%2?5:-5)); c.rotate(i%2?.4:-.4);
        c.fillStyle='#50335942';c.beginPath();c.ellipse(0,0,5,2.4,0,0,7);c.fill(); c.restore();
      }
      c.restore(); W.lights.push([x,y,0,112,'#ffbd687a']);
    }
    c.restore();
  });

  // Зимняя линия крыш за окнами. Сохраняем отдельной полосой над стенами.
  const strip=document.createElement('canvas');
  strip.width=T*W.cols; strip.height=188;
  const c=strip.getContext('2d');
  c.translate(0,120);
  let sky=c.createLinearGradient(0,-120,0,26);
  sky.addColorStop(0,'#271d40');sky.addColorStop(1,'#ca7576');
  c.fillStyle=sky;c.fillRect(0,-120,strip.width,95);
  for(let i=0;i<360;i++){
    let x=random(i,1,8)*strip.width,y=-115+random(i,8,9)*86;
    if(i%13===0)star(c,x,y,3,'#fff5c2');else dot(c,x,y,.9,'#fff9f3a6');
  }
  for(let i=0;i<67;i++){
    let x=i*48, y=-41-random(i,1,5)*52;
    c.fillStyle=i%2?'#51334b':'#40283d'; c.fillRect(x,y,48,-y-25);
    c.fillStyle='#fff2e3';c.fillRect(x,y,48,3);
    for(let a=0;a<4;a++)for(let b=0;y+9+b*11<-31;b++) {
      c.fillStyle=random(a+i,b,2)>.63?'#ffd394':'#231831';
      c.fillRect(x+5+a*11,y+8+b*11,5,6);
    }
  }
  for(let i=0;i<72;i++) {
    let x=i*T,y=i>=24&&i<48 ? -32 : -26;
    c.fillStyle='#fff4ee';c.fillRect(x,y,T,7);
    for(let j=0;j<5;j++) {
      fir(c,x+j*9,y+1,j%2?.62:-.35,1.04);
      if(j===1 || j===4) dot(c,x+j*9+4,y+3,3.8,i%3?'#b9222b':'#ffce81');
    }
    lamp(c,x+28,y+6,3);
  }
  W.prop(10001,function(ctx) {ctx.drawImage(strip,0,-120);});
  if (!W.o.reduced) W.prop(10002,function(ctx) {
    if (W.cam.y-W.vh/2/W.zoom>0) return;
    ctx.save();
    for(let [x,y,r] of bulbs) {
      if(Math.abs(x-W.cam.x)*W.zoom>W.vw/2+20)continue;
      ctx.globalAlpha=.45+.45*Math.sin(W.t*2+x);
      star(ctx,x,y,r*2.4,'#fffbd9');
    }
    ctx.restore();
  });
};
