/* Decorative particle systems. Distances for the snow inside the bauble are
   normalised to its radius so that shaking also works during the camera move. */
function makeWinter() {
  const snow = document.getElementById('snow');
  const glass = document.getElementById('inside');
  const pixels = document.getElementById('pixels');
  const outside = snow.getContext('2d'), inside = glass.getContext('2d'), crt = pixels.getContext('2d');
  const random = Math.random, tau = Math.PI * 2;
  let width, height, flakes, wind = 0, energy = 0, lastPixel = -1;
  const tiny = Array.from({length:165}, () => {
    const a = random()*tau, r = Math.sqrt(random()) * .975;
    return {x: Math.cos(a)*r, y:Math.sin(a)*r, vx:0, vy:0, r:random()*.006+.0016, seed:a};
  });
  function resize(w,h) {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.6);
    width = w;
    height = h;
    snow.width = w*ratio;
    snow.height = h*ratio;
    outside.setTransform(ratio,0,0,ratio,0,0);
    const side = Math.min(880,Math.ceil(w*ratio));
    glass.width = glass.height = side;
    inside.setTransform(side/2,0,0,side/2,side/2,side/2);
    flakes = Array.from({length:Math.max(85,Math.min(430,w*h/5400))}, (_,i)=>{
      const size = random()**3, near = i%16===1;
      return {x:random()*w, y:random()*h,r:near ? 5+size*13 : .45+size*1.85,
        speed:near?45+size*42:8+size*32, seed:random()*tau, near,
        opacity:near?.12+random()*.27:.25+random()*.62};
    });
  }
  function shake() {
    energy=1;
    for (const f of tiny) {
      f.vx=(random()-.5)*4;
      f.vy= -1.6-random()*3.1;
    }
  }
  function globe(dt,t,tilt) {
    inside.clearRect(-1,-1,2,2);
    inside.fillStyle='#fff9ef';
    energy=Math.max(0,energy-dt*.26);
    for (const f of tiny) {
      const speed=f.r*19;
      f.vx+=(tilt*.018 + Math.sin(t*1.4+f.seed)*.1 - f.vx*2.2)*dt;
      f.vy+=(energy*3.2 + (speed-f.vy)*1.5)*dt;
      f.x+=f.vx*dt;
      f.y+=f.vy*dt;
      const dist=f.x*f.x+f.y*f.y;
      if (dist>.972) {
        if (energy>.14) {
          const dot=2*(f.vx*f.x+f.vy*f.y)/dist;
          f.vx=(f.vx-dot*f.x)*.68;
          f.vy=(f.vy-dot*f.y)*.68;
          const k=.98/Math.sqrt(dist);
          f.x*=k; f.y*=k;
        } else {
          f.x=random()*1.94-.97;
          f.y=-Math.sqrt(.965-f.x*f.x);
        }
      }
      inside.globalAlpha=.5+.25*Math.cos(f.seed+t)+energy*.2;
      inside.beginPath();
      inside.arc(f.x,f.y,f.r*(1+energy),0,tau);
      inside.fill();
    }
  }
  function field(dt,t,light,travel,mouse) {
    outside.clearRect(0,0,width,height);
    wind+=(mouse*16-wind)*dt;
    const color=light?'133,44,28':'255,244,214';
    for (const f of flakes) {
      f.x+=dt*(wind+Math.sin(t*.58+f.seed)*f.speed*.45)+travel*f.speed*.33;
      f.y+=dt*f.speed-travel*f.speed*1.6;
      if (f.x<-18) f.x+=width+36;
      if (f.x>width+18) f.x-=width+36;
      if (f.y>height+18) f.y-=height+36;
      if (f.y<-18) f.y+=height+36;
      outside.globalAlpha=f.opacity*(light?.36:.87)*(.81+.19*Math.sin(t*1.6+f.seed));
      if (f.near) {
        const fade=outside.createRadialGradient(f.x,f.y,0,f.x,f.y,f.r);
        fade.addColorStop(0,'rgba('+color+',.95)');
        fade.addColorStop(1,'rgba('+color+',0)');
        outside.fillStyle=fade;
        outside.fillRect(f.x-f.r,f.y-f.r,f.r*2,f.r*2);
      } else {
        outside.fillStyle='rgb('+color+')';
        outside.beginPath();
        outside.arc(f.x,f.y,f.r,0,tau);
        outside.fill();
      }
    }
  }
  // A tiny animated pixel-art New Year postcard on the CRT.
  function monitor(t) {
    const frame = Math.floor(t*7);
    if (frame===lastPixel) return;
    lastPixel=frame;
    crt.clearRect(0,0,168,112);
    function rect(x,y,w,h,c) {crt.fillStyle=c;crt.fillRect(x,y,w,h)}
    for(let i=1;i<=47;i++) rect((41*i)%166,(13*i+Math.floor(frame*(1+i%3)/3))%74,1,1,'#ffdfa5');
    for(let i=0;i<3;i++) {
      const r=5+i*2;
      for(let j=0;j<r;j++) {
        rect(82-j*3,16+i*13+j*3,4+j*6,3,j%2?'#74c590':'#88d693');
        if ((j+i)%3===1) rect(82-j*3,16+i*13+j*3,3,3,(frame+i)%5?'#ffe0ad':'#fff');
        if (j>1) rect(81+(j%3-1)*j*2,16+i*13+j*3,4,3,(frame+j)%6>2?'#ff7874':'#ffdf8a');
      }
    }
    rect(80,69,8,5,'#f9b476');
    rect(82,5,4,11,'#ffd574');
    rect(78,8,12,4,'#ffd574');
    for(const x of [42,110]) {
      rect(x,60,17,14,'#bf3741');
      rect(x-1,58,19,4,'#fa6655');
      rect(x+6,57,4,17,'#ffda81');
    }
  }
  return {resize,shake,globe,field,monitor};
}

// Synthesised one-shot glass and bell effects. Nothing starts before opt-in.
function makeFoley() {
  let audio,enabled=false;
  function strike(hz,volume,seconds,delay=0) {
    if (!enabled || document.hidden || Kit.bossOn()) return;
    const start=audio.currentTime+delay;
    const node=audio.createOscillator(), gain=audio.createGain();
    node.frequency.value=hz;
    gain.gain.setValueAtTime(0,start);
    gain.gain.linearRampToValueAtTime(volume,start+.004);
    gain.gain.exponentialRampToValueAtTime(.0001,start+seconds);
    node.connect(gain).connect(audio.destination);
    node.start(start); node.stop(start+seconds);
  }
  function effect(name) {
    if (!enabled) return;
    if (name==='phone') {
      for(let n=0;n<6;n++) {
        strike(n%2 ? 1286 : 1092,.026,.21,n*.07);
        strike(n%2 ? 2440 : 2927,.012,.12,n*.07);
      }
    } else if(name==='click') {
      strike(410,.023,.08);strike(870,.012,.06,.026);
    } else {
      strike(1435,.034,.77);strike(2680,.021,.59,.01);strike(3188,.012,.27,.018);
    }
  }
  function toggle() {
    const Audio=window.AudioContext || window.webkitAudioContext;
    if(!Audio) return false;
    audio ||= new Audio();
    enabled=!enabled;
    if(enabled) {audio.resume();effect('glass')}
    else audio.suspend();
    return enabled;
  }
  return {toggle,effect};
}
