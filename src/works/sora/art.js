import {assetUrl} from '../../resources.js';
import {FACES} from '../../core/geometry.js';
import {site,marks} from './engine.js';
import {atlas,exposure,voiceAt,directions,heading} from './sky.js';

export const images=['visits','whales','heights','tower','nocturne','horizons'].map(name=>'assets/sora/'+name+'.webp');
export const cover=()=>'<img class="sky-cover" alt="" src="'+assetUrl(images[4])+'">';
const symbols=[
  '<path d="M12 1C10 7 4 10 4 15a8 8 0 0 0 16 0C20 10 14 7 12 1Z"/>',
  '<path d="M15 1A11 11 0 1 0 23 17A10 10 0 0 1 15 1Z"/>',
  '<circle cx="12" cy="12" r="6"/><path stroke="currentColor" stroke-width="2.4" d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
  '<path d="M12 0L15.4 8L24 9L17 15L19 24L12 19L5 24L7 15L0 9L9 8Z"/>'
];
export const glyph=n=>'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">'+symbols[n]+'</svg>';
export const emblem=n=>'<span class="crest c'+n+'">'+glyph(n)+'<small>'+marks[n]+'</small></span>';
// Scenes in each sheet are framed at source resolution before filling the 2:1 canvas.
const cuts={9:[4,480],10:[488,957],11:[965,1530],12:[3,506],13:[514,1019],14:[1029,1530]};
function view(state){
  if(state.flags.finished)return 5;
  const pos=site(state.location),dir=FACES.indexOf(state.location.facing),dark=state.sky.night;
  if(pos===-1)return [0,11,dark?13:12,1][dir];
  if(pos===dir)return [dark?10:9,11,dark?13:12,1][dir];
  return (pos+2)%4===dir?4:8;
}
function drawScene(c,img,index,night){
  if(!img.naturalWidth)return;
  const h=img.naturalHeight/3,w=img.naturalWidth;
  const [a,b]=cuts[index]||[(index%3)*h+5,(index%3+1)*h-5];
  const height=Math.min(b-a,w/2),width=height*2;
  c.save();c.imageSmoothingQuality='high';
  const dim=night&&![10,13,14].includes(index);
  if(dim)c.filter='brightness(0.53) saturate(0.8)';
  c.drawImage(img,(w-width)/2,(a+b-height)/2,width,height,0,0,800,400);
  c.restore();
  if(dim){
    c.save();c.globalCompositeOperation='multiply';c.fillStyle='#7d95e9';c.fillRect(0,0,800,400);
    c.globalCompositeOperation='screen';
    const x=index===11?615:380,y=index===11?300:248;
    const halo=c.createRadialGradient(x,y,0,x,y,270);
    halo.addColorStop(0,'#fa922250');halo.addColorStop(1,'#ee794900');
    c.fillStyle=halo;c.fillRect(0,0,800,400);c.restore();
  }
}
export function picture(which,night=false){
  const sheet=new Image(),canvas=document.createElement('canvas');
  canvas.width=800;canvas.height=400;canvas.className='sky-picture';
  sheet.onload=()=>drawScene(canvas.getContext('2d'),sheet,which,night);
  sheet.src=assetUrl(images[Math.floor(which/3)]);return canvas;
}
export function painter(getEngine){
  const sheets=images.slice(0,5).map(path=>{const img=new Image();img.src=assetUrl(path);return img;});
  return function paint(canvas){
    const s=getEngine().state,which=view(s),img=sheets[Math.floor(which/3)];
    if(!img.complete){
      img.onload=()=>paint(canvas);
      img.onerror=()=>{document.getElementById('fatal').hidden=false;document.getElementById('fatal').textContent='島の風景を読み込めませんでした。';};
      return;
    }
    const c=canvas.getContext('2d');
    drawScene(c,img,which,s.sky.night&&!s.flags.finished);
    if(site(s.location)===-1){
      const d=FACES.indexOf(s.location.facing);
      c.save();c.translate(400,403);
      c.fillStyle='#132c3f';c.strokeStyle='#ffd284';c.lineWidth=4;
      c.beginPath();c.arc(0,0,96,0,Math.PI*2);c.fill();c.stroke();
      for(let j=-6;j<=6;j++){
        const a=j*Math.PI/12;
        c.lineWidth=j%3?1:3;c.beginPath();c.moveTo(87*Math.sin(a),-87*Math.cos(a));
        c.lineTo(78*Math.sin(a),-78*Math.cos(a));c.stroke();
      }
      c.fillStyle='#ffe3ac';c.font='bold 22px sans-serif';c.textAlign='center';
      c.fillText(directions[2*d],0,-50);c.font='bold 16px sans-serif';c.fillText('風の四つ辻',0,-20);
      c.restore();
    }
  };
}
export function drawMap(canvas,state){
  const g=canvas.getContext('2d');
  g.fillStyle='#102838';g.fillRect(0,0,260,240);
  g.strokeStyle='#a58a54';g.lineWidth=3;g.beginPath();g.moveTo(130,38);g.lineTo(130,202);
  g.moveTo(48,120);g.lineTo(212,120);g.stroke();
  g.textAlign='center';g.font='bold 14px sans-serif';
  const pos=site(state.location);
  [[130,38,'観測塔'],[212,120,'星図室'],[130,202,'桟橋'],[48,120,'風車'],[130,120,'四つ辻']].forEach(([x,y,label],i)=>{
    const here=pos===i||pos===-1&&i===4;
    g.fillStyle=here?'#ffda94':'#22465a';g.strokeStyle=here?'#fff1bd':'#63818d';g.lineWidth=1;
    g.beginPath();g.arc(x,y,33,0,Math.PI*2);g.fill();g.stroke();
    g.fillStyle=here?'#153445':'#e8ebe0';g.fillText(label,x,y+(here?-3:5));
    if(here){
      g.save();g.translate(x,y+13);g.rotate(FACES.indexOf(state.location.facing)*Math.PI/2);
      g.beginPath();g.moveTo(0,-9);g.lineTo(7,6);g.lineTo(0,3);g.lineTo(-7,6);g.fill();g.restore();
    }
  });
}
const circle=([x,y],r,color,alpha=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'" opacity="'+alpha+'"/>';
function star(p){
  return circle(p,11,'#94dcff',.08)+circle(p,6,'#ace1ff',.21)+circle(p,3.25,'#fffdf2');
}
function randomSource(seed){
  let n=seed+31;
  return ()=>{n=n*16807%2147483647;return n/2147483647;};
}
const cachedDust=[];
function dust(d){
  if(cachedDust[d])return cachedDust[d];
  const rand=randomSource(745+d*62);
  let out='';
  for(let i=0;i<510;i++){
    const x=rand()*480,y=i%2?rand()*270:238-.5*x+(rand()+rand()-1)*104;
    out+=circle([x|0,y|0],(.25+rand()*.95).toFixed(2),i%5?'#deecff':'#ffe3ae',(.2+rand()*.58).toFixed(2));
  }
  return cachedDust[d]=out;
}
const optic='<path stroke="currentColor" fill="none" stroke-width="1.2" d="M17 54V17H56M424 17H463V54M17 214V253H56M424 253H463V214M240 0V23M240 247V270M0 135H25M455 135H480"/>'+
  Array.from({length:37},(_,i)=>'<path stroke="currentColor" stroke-width=".9" d="M'+(60+10*i)+' 270v-'+(i%3?6:11)+'"/>').join('');
export function field(s,{chart=false,overlay=false,later=false}={}){
  const d=s.dir,sky=exposure(s.seed,d,later);
  const {name,path,stars}=atlas[d];
  let html=chart?'':dust(d);
  if(chart||overlay){
    html+='<g fill="none" stroke="#f7ce84" stroke-width="1.4" opacity=".95"><polyline points="'+path.join(' ')+'"/>'+
      stars.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="10"/>').join('')+'</g>';
  }
  if(chart)html+=stars.map(star).join('');
  else html+=sky.stars.map(star).join('')+sky.lights.map(star).join('');
  return '<svg class="glass" role="img" aria-label="'+heading(d)+(chart||overlay?'　'+name:'')+(chart?'の星図':'の夜空')+'" viewBox="0 0 480 270">'+html+optic+'</svg>';
}
export const landmarks=['雪の稜線','白い城','帆船の航路','石の尖塔','松林の島','風車の丘','花の滝','空の水道橋'];
export function daylight(s){
  const d=s.dir,frame=document.createElement('div');
  frame.className='sun-glass';
  const img=new Image();img.src=assetUrl(images[5]);img.alt=landmarks[d];
  img.style.left=d%2?'-102%':'0';img.style.top=(-102*Math.floor(d/2))+'%';
  frame.append(img);
  let plume='';
  if(voiceAt(s)){
    const rand=randomSource(d);
    for(let i=0;i<240;i++){
      const t=rand(),a=(rand()-.5)*t*t*93;
      plume+=circle([240+a,178-t*121+Math.abs(a)*.55],(rand()*2.6+.8).toFixed(1),'#fff',.71);
    }
  }
  frame.insertAdjacentHTML('beforeend','<svg viewBox="0 0 480 270"><g class="spray">'+plume+'</g>'+optic+'</svg>');
  return frame;
}
export function compass(s){
  let svg='<circle cx="100" cy="100" r="96" fill="#0f2538" stroke="#f7ca82" stroke-width="3"/><circle cx="100" cy="100" r="88" fill="none" stroke="#a18457"/>';
  for(let n=0;n<72;n++)svg+='<path d="M100 12v'+(n%9?5:11)+'" transform="rotate('+n*5+' 100 100)" stroke="#c5a573"/>';
  directions.forEach((name,i)=>{
    const a=Math.PI*i/4;
    svg+='<text x="'+(100+62*Math.sin(a))+'" y="'+(105-62*Math.cos(a))+'" text-anchor="middle" fill="'+(i===s.dir?'#ffda80':'#e5ede7')+'" font-size="15">'+name+'</text>';
  });
  if(s.pin>=0)svg+='<path transform="rotate('+s.pin*45+' 100 100)" fill="#ffa25c" d="M92 5H108L100 23Z"/>';
  svg+='<g transform="rotate('+s.dir*45+' 100 100)"><path d="M100 49L112 100H88Z" fill="#ffca6e"/><path d="M100 151L112 100H88Z" fill="#708ca0"/></g>';
  return '<svg viewBox="0 0 200 200" class="azimuth" aria-label="羅針盤　'+heading(s.dir)+'">'+svg+circle([100,100],6,'#ffeaba')+'</svg>';
}

// Replay the two exposures in telescope coordinates. The live sky, the chart
// and the reveal use the same bearings and the same six moving points.
export function transit(s){
  const d=s.dir,a=exposure(s.seed,d),b=exposure(s.seed,d,true);
  const [x,y]=a.center,[u,v]=b.center,sign=Math.sign(u-x);
  const stars=atlas[d].stars.map(p=>{
    const r=star(p);
    if(!a.hidden.includes(p)&&!b.hidden.includes(p))return r;
    const reveal=a.hidden.includes(p);
    return '<g opacity="'+(reveal?0:1)+'"><animate attributeName="opacity" values="'+(reveal?'0;0;1;1':'1;1;0;0')+'" keyTimes="0;.59;.7;1" dur="4.6s" fill="freeze"/>'+r+'</g>';
  }).join('');
  const points=a.lights.map(([px,py])=>[(px-x)*sign,py-y]);
  const outline='M-99 -5C-74 -6 -59 -19 -33 -24C-17 -26 -23 -36 -14 -32Q-7 -28 4 -29C41 -32 78 -27 80 -9Q83 5 63 17C32 36 -14 31 -51 13Q-79 0 -99 2Z';
  const fin='M17 14C5 24 -19 37 -43 59Q-46 63 -38 63C-18 62 20 45 29 21';
  const flukes='M-95 -4Q-114 -30 -142 -26C-129 -20 -127 -3 -112 0Q-122 5 -128 22C-108 16 -101 10 -95 1Z';
  const svg='<svg viewBox="0 0 480 270" class="glass transit" role="img" aria-label="鯨が空を横切り、隠れていた星がまた見える">'+
    '<defs><linearGradient id="moonlit" x2="0" y2="1"><stop stop-color="#4f7ea0"/><stop offset=".21" stop-color="#0f1d35"/><stop offset=".77" stop-color="#080f22"/><stop offset="1" stop-color="#344064"/></linearGradient></defs>'+
    dust(d)+stars+
    '<g><animateTransform attributeName="transform" type="translate" values="'+x+' '+y+';'+x+' '+y+';'+u+' '+v+'" keyTimes="0;.13;1" dur="4.6s" fill="freeze"/>'+
    '<g transform="scale('+sign+' 1)"><g stroke="#9ec6e2" stroke-width=".8" fill="url(#moonlit)" opacity="0">'+
    '<animate attributeName="opacity" values="0;0;1;1" keyTimes="0;.24;.8;1" dur="4.6s" fill="freeze"/>'+
    '<path d="'+flukes+'"><animateTransform attributeName="transform" type="rotate" values="12 -95 0;-15 -95 0;11 -95 0;0 -95 0" dur="4.6s" fill="freeze"/></path>'+
    '<path d="'+outline+'"/><path d="M30 6Q62 4 79 -9M30 10Q45 16 69 11M29 13Q46 21 61 17M28 16Q39 24 54 21" stroke="#63809b" fill="none"/>'+
    '<path d="'+fin+'"><animateTransform attributeName="transform" type="rotate" values="15 17 14;-14 17 14;0 17 14" dur="4.6s" fill="freeze"/></path>'+
    '<circle cx="34" cy="4" r="1.7" fill="#f8c97b"/></g>'+
    '<g>'+points.map(p=>circle(p,8,'#ffe492',.4)).join('')+'<animate attributeName="opacity" values="0;1;.3;0" dur="4.6s" fill="freeze"/></g>'+
    points.map(star).join('')+'</g></g>'+optic+'</svg>';
  const box=document.createElement('div');
  const whale=picture(14);
  if(sign<0)whale.style.transform='scaleX(-1)';
  box.className='sky-replay';box.innerHTML=svg;box.append(whale);return box;
}
