import {assetUrl} from '../../resources.js';
import {FACES} from '../../core/geometry.js';
import {site,compass,marks} from './engine.js';
export const images=['visits','whales','heights'].map(name=>'assets/sora/'+name+'.webp');
export const cover=()=>'<img class="sky-cover" alt="" src="'+assetUrl(images[1])+'">';
export const points=['北','東','南','西'];
const symbols=[
  '<path d="M12 1C10 7 4 10 4 15a8 8 0 0 0 16 0C20 10 14 7 12 1Z"/>',
  '<path d="M15 1A11 11 0 1 0 23 17A10 10 0 0 1 15 1Z"/>',
  '<circle cx="12" cy="12" r="6"/><path stroke="currentColor" stroke-width="2.4" d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
  '<path d="M12 0L15.4 8L24 9L17 15L19 24L12 19L5 24L7 15L0 9L9 8Z"/>'
];
export const glyph=n=>'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">'+symbols[n]+'</svg>';
export const emblem=n=>'<span class="crest c'+n+'">'+glyph(n)+'<small>'+marks[n]+'</small></span>';
export const windRose=()=>'<div class="windrose">'+compass.map((mark,d)=>'<div><b>'+points[d]+'</b>'+emblem(mark)+'</div>').join('')+'</div>';
export function constellation(stars){
  const dots=stars.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(i===0||i===4?3.8:2.3)+'" fill="'+(i===0||i===4?'#ffc772':'#fbf7e5')+'"/>').join('');
  const alt=stars.map(([x,y],i)=>(i===0||i===4?'金':'白')+'の星 '+x+'、'+y).join('／');
  return '<svg class="starprint" viewBox="0 0 100 56" role="img" aria-label="左上を基準にした星の座標　'+alt+'"><path d="M3 9V3H9M91 3H97V9M97 47V53H91M9 53H3V47" fill="none" stroke="#a07e46" stroke-width=".6"/><polyline fill="none" stroke="#b5c8c8" stroke-width=".8" points="'+stars.map(p=>p.join(',')).join(' ')+'"/>'+dots+'</svg>';
}
function view(state){
  if(state.flags.finished)return 5;
  const pos=site(state.location),dir=FACES.indexOf(state.location.facing);
  if(pos===-1)return [0,2,3,1][dir];
  if(pos===dir)return [6,2,3,7][dir];
  return (pos+2)%4===dir?4:8;
}
export function painter(getEngine){
  const sheets=images.map(path=>{const img=new Image();img.src=assetUrl(path);return img;});
  return function paint(canvas){
    const s=getEngine().state,which=view(s),img=sheets[Math.floor(which/3)];
    if(!img.complete){
      img.onload=()=>paint(canvas);
      img.onerror=()=>{document.getElementById('fatal').hidden=false;document.getElementById('fatal').textContent='島の風景を読み込めませんでした。';};
      return;
    }
    if(!img.naturalWidth)return;
    const c=canvas.getContext('2d'),h=img.naturalHeight/3;
    const plaza=site(s.location)===-1;
    const pad=!plaza&&which===2?44:4;
    c.imageSmoothingQuality='high';
    c.drawImage(img,pad*2,h*(which%3)+pad,img.naturalWidth-pad*4,h-pad*2,0,0,800,400);
    if(plaza){
      const d=FACES.indexOf(s.location.facing);
      c.save();c.translate(400,403);
      c.fillStyle='#162f3c';c.strokeStyle='#ffd284';c.lineWidth=4;
      c.beginPath();c.arc(0,0,96,0,Math.PI*2);c.fill();c.stroke();
      for(let j=-6;j<=6;j++){
        const a=j*Math.PI/12;
        c.lineWidth=j%3?1:3;c.beginPath();c.moveTo(87*Math.sin(a),-87*Math.cos(a));
        c.lineTo(78*Math.sin(a),-78*Math.cos(a));c.stroke();
      }
      c.fillStyle='#ffe3ac';c.font='bold 22px sans-serif';c.textAlign='center';
      c.fillText(points[d],0,-50);c.font='bold 16px sans-serif';c.fillText('風の四つ辻',0,-20);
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
  [[130,38,'鐘楼'],[212,120,'工房'],[130,202,'桟橋'],[48,120,'風車'],[130,120,'四つ辻']].forEach(([x,y,label],i)=>{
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
