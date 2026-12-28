// Координаты портретов по фактическим границам кадров в каждом альбоме.
(() => {
  const base=new URL('portraits/',document.currentScript.src);
  const portraits=new Map();
  function album(file,x,y,names){
    const image=new Image();
    const cols=x.length-1;
    let loaded;
    const load=()=>loaded??=new Promise(resolve=>{
      image.onload=()=>resolve(true);
      image.onerror=()=>resolve(false);
      image.src=new URL(file+'.webp',base);
    });
    names.split(' ').forEach((id,i)=>{
      const a=i%cols,b=Math.floor(i/cols);
      const size=Math.min(x[a+1]-x[a],y[b+1]-y[b])-6;
      const u=(x[a]+x[a+1]-size)/2,v=(y[b]+y[b+1]-size)/2;
      portraits.set(id,el=>{
        el.dataset.person=id;
        load().then(ok=>{
          if(!ok||el.dataset.person!==id)return;
          const ctx=el.getContext('2d');
          ctx.imageSmoothingQuality='high';
          ctx.drawImage(image,u,v,size,size,0,0,el.width,el.height);
          el.dataset.photo='ready';
        });
      });
    });
  }
  album('rosa',[0,407,814,1248],[0,420,840,1260],'client polina inna zhanna veronika igor ruslan danya lena');
  album('agency',[0,419,838,1258],[0,416,832,1250],'agency nika ira dasha denis margo alina timur lyuda');
  album('yard',[0,362,724,1086,1448],[0,362,724,1086],'albert ksusha dima sveta oleg tamara lesha tema lera kostya anya mila');
  KV.portrait=(el,id)=>portraits.get(id)?.(el);
})();
