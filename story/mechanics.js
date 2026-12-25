// The brass bezel has a single coordinate system, from the edge of the
// bauble to the telephone dial and the moving aperture of the camera.
function createMechanism(canvas) {
  const ctx=canvas.getContext('2d'), tau=Math.PI*2;
  const scale=canvas.width/1000;
  ctx.setTransform(scale,0,0,scale,canvas.width/2,canvas.height/2);

  function paint(g,colors) {
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  const brass=paint(ctx.createConicGradient(-1.2,0,0),
    ['#b36926','#f7c278','#ffedbb','#ac571a','#7d3508','#e9b066','#ffeec6','#ba661b','#fcce75','#fff7d2','#b36926']);
  const lip=paint(ctx.createLinearGradient(-160,-350,80,315),['#fffed9','#ffa836','#7b3509','#fce2a2','#b76618','#ffe9bb']);
  const edge=paint(ctx.createLinearGradient(0,-450,0,450),['#451702','#de8d38','#f7cf94','#5e210a','#350e02']);
  const red=paint(ctx.createRadialGradient(-100,-145,15,0,0,245),['#cf4030','#910d0b','#760907','#670400','#380300']);
  const glass=paint(ctx.createRadialGradient(-48,-105,5,0,0,442),['#291c22','#110d19','#160e16','#35171b','#080608','#211516','#050203']);
  const bevel=paint(ctx.createLinearGradient(-173,-121,99,223),['#91553b','#30232a','#0e0d17','#30232a','#93613f']);
  const blade=paint(ctx.createLinearGradient(-180,-196,250,-32),['#76513a','#4a302a','#26191d','#170e14']);
  let previous='';

  function circle(r,fill,x=0,y=0) {
    ctx.fillStyle=fill;
    ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
  }
  function rim(r,width,stroke) {
    ctx.strokeStyle=stroke; ctx.lineWidth=width;
    ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.stroke();
  }
  function star(r) {
    for(let i=0;i<8;i++) {
      ctx.rotate(tau/8);
      const height=i%2?r:r*.65;
      ctx.fillStyle=lip;
      ctx.beginPath();ctx.moveTo(0,1);ctx.lineTo(-r*.18,-r*.18);ctx.lineTo(0,-height);ctx.fill();
      ctx.fillStyle=brass;
      ctx.beginPath();ctx.moveTo(0,1);ctx.lineTo(r*.18,-r*.18);ctx.lineTo(0,-height);ctx.fill();
    }
  }
  function rotary(amount,rotation,cap) {
    const width=224*amount;
    const r=458-width;
    ctx.save();
    ctx.rotate(rotation);
    rim(478,30,edge);rim(485,10,lip);rim(463,6,'#591906');
    if(amount>0) {
      rim(458-width/2,width+4,brass);
      rim(r,10,edge);rim(r+5,4,lip);
      // The sockets are machined out of the rotating ring as it widens.
      for(let i=0;i<10;i++) {
        const a=-(.57+.492*i);
        const x=Math.cos(a)*(r+width*.55),y=Math.sin(a)*(r+width*.55);
        const h=amount*82;
        circle(h,lip,x,y);circle(h*.93,edge,x,y);circle(h*.84,'#241207',x,y);
        ctx.save();
        ctx.translate(x,y);
        ctx.fillStyle='#fff0c9';
        ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.font='500 '+(h*1.32)+'px "Onest Local",sans-serif';
        ctx.fillText(String((i+1)%10),0,3);
        ctx.restore();
      }
    }
    if(cap>0) {
      ctx.globalAlpha=cap;
      circle(r-4,red);
      star(93);
    }
    ctx.restore();
  }
  function lens(closed,rotation,amount) {
    ctx.save();
    ctx.globalAlpha=amount;
    circle(466,glass);
    for(let j=0;j<9;j++) rim(452-j*9,j%3===0?4:2,j%3===0?brass:bevel);
    rim(353,4,'#ffcf8666');
    // Ten overlapping blades. Their inner edges are tangent to the central
    // opening. The pivot moves with the scroll position in either direction.
    ctx.save();
    ctx.beginPath();ctx.arc(0,0,336,0,tau);ctx.clip();
    ctx.rotate(rotation);
    const radius=318*(1-closed)+4;
    for(let j=0;j<10;j++) {
      ctx.rotate(tau/10);
      const a=-tau/10;
      const x=radius*Math.cos(a),y=radius*Math.sin(a);
      ctx.beginPath();
      ctx.moveTo(radius,0);ctx.quadraticCurveTo(radius+15,-197,317,-358);
      ctx.lineTo(550,-130);ctx.lineTo(430,152);
      ctx.quadraticCurveTo(radius+32,82,radius,0);
      ctx.fillStyle=blade;ctx.fill();
      ctx.strokeStyle='#cf966c66';ctx.lineWidth=1.4;ctx.stroke();
      ctx.beginPath();ctx.moveTo(radius,0);ctx.lineTo(x,y);ctx.lineTo(316,-355);ctx.closePath();
      ctx.fillStyle='#281a21';ctx.fill();
    }
    ctx.restore();
    const glassRadius=Math.max(2,radius*.98);
    circle(glassRadius,'#0b050b');
    rim(glassRadius*.9,3,'#d5846133');
    ctx.save();
    ctx.rotate(-rotation*.29);
    ctx.textAlign='center';
    ctx.fillStyle='#ffdfa1';
    ctx.font='500 24px "Onest Local",sans-serif';
    const inscription='С Ё С Т Р Ы   ✦   Д О   К У Р А Н Т О В   ✦   ';
    for (let k=0;k<2;k++) for (const char of inscription) {
      ctx.rotate(Math.PI/inscription.length);
      ctx.fillText(char,0,-391);
    }
    ctx.restore();
    if(closed>.7) {
      ctx.save();
      ctx.rotate(rotation*.7);
      star((closed-.7)*115);
      ctx.restore();
    }
    const shine=paint(ctx.createRadialGradient(-109,-123,6,-109,-123,200),['#ffe4b966','#ffb77f10','#e8a99c00']);
    circle(362,shine);
    ctx.rotate(rotation*.15);
    ctx.beginPath(); ctx.arc(0,0,288,3.64,4.35);
    ctx.strokeStyle='#fffce32e';ctx.lineWidth=32;ctx.stroke();
    ctx.restore();
  }
  return function render(amount,rotation,cap,optic,closed) {
    const key=[amount,rotation,cap,optic,closed].map(x=>Math.round(x*480)).join(',');
    if(key===previous) return;
    previous=key;
    ctx.clearRect(-500,-500,1000,1000);
    rotary(amount,rotation,cap);
    if(optic>0) lens(closed,rotation,optic);
  };
}
