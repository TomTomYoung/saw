import {assetUrl} from '../../resources.js';
import {people} from './lives.js';
import {sites,adjacent,edges} from './plan.js';
import {passageView,floorMap} from './dungeon.js';
import {sleeping} from './routines.js';
import {hull} from './engine.js';
export const images=['estate','people','mirror','floors','street','residents','homes','workrooms','annex','atdesk','asleep'].map(name=>'assets/danchi/'+name+'.webp');
export const cover=()=>'<img class="estate-cover" alt="" src="'+assetUrl(images[2])+'">';
const crops=[[2,1,331,744],[347,1,307,741],[693,1,330,748],[3,770,330,763],[345,771,306,760],[635,770,388,762]];
export function art(getEngine){
  const sheets=images.map(src=>{const im=new Image();im.src=assetUrl(src);return im;});
  function scene(g,i,flip=false){
    if(i>=30){
      const src=sheets[i<40?6:i<60?7:8];if(!src.naturalWidth)return;
      const k=i-(i<40?30:i<60?40:60),w=src.width/3,h=src.height/(i>=40&&i<60?4:3);
      g.drawImage(src,(k%3)*w+3,Math.floor(k/3)*h+3,w-6,h-6,0,0,800,400);
      return;
    }
    if(i>=10&&i<=18||i>=20&&i<=28){
      const image=sheets[i<20?3:4],k=i%10;if(!image.naturalWidth)return;
      const w=image.width/3,h=image.height/3;
      g.save();if(flip){g.translate(800,0);g.scale(-1,1);}
      g.drawImage(image,(k%3)*w+4,Math.floor(k/3)*h+5,w-8,h-10,0,0,800,400);g.restore();
      return;
    }
    if(i===9.5)i=10;
    const image=sheets[i<8?0:2],k=i<8?i:i-8;
    if(!image.naturalWidth)return;
    const w=image.width/(i<8?2:1),h=image.height/(i<8?4:3);
    g.drawImage(image,(i<8?k%2*w:0)+4,(i<8?Math.floor(k/2):k)*h+4,w-8,h-8,0,0,800,400);
  }
  function actor(g,i,x,y,height,flip=false,alpha=1){
    const src=sheets[i>=6?5:1];if(!src.naturalWidth)return;
    const extra=[[1,92,301,520],[304,1,305,609],[615,30,315,582],[936,4,318,606],[1,633,305,620],[309,618,315,635],[622,630,311,622],[934,624,318,629]];
    const [u,v,w,h]=i<6?crops[i]:extra[i-6],width=height*w/h;
    g.save();g.translate(x,y);g.scale(flip?-1:1,1);g.globalAlpha=alpha;
    // The visitor's coat and the hairdresser's shoes share a row of the atlas.
    if(i===4||i===5){
      g.beginPath();
      const edges=i===4?[[346,771],[631,771],[630,1435],[650,1460],[650,1512],[346,1520]]:[[634,774],[1023,774],[1023,1536],[670,1536],[667,1442],[634,1429]];
      for(const [px,py] of edges)g.lineTo((px-u)/w*width-width/2,(py-v)/h*height-height);
      g.closePath();g.clip();
    }
    g.drawImage(src,u,v,w,h,-width/2,-height,width,height);
    g.restore();
  }
  function insert(i,label){
    const c=document.createElement('canvas');c.width=800;c.height=400;c.className='estate-picture';c.setAttribute('aria-label',label);
    const draw=()=>{
      const g=c.getContext('2d');
      scene(g,i===11?sites[getEngine().place].art:i>=10?9.5:i);
      if(i===11){
        g.fillStyle='#091032b8';g.fillRect(0,0,800,400);
        const halo=g.createRadialGradient(421,187,5,421,187,253);
        halo.addColorStop(0,'#74d8f477');halo.addColorStop(1,'#3256c300');g.fillStyle=halo;g.fillRect(0,0,800,400);
        actor(g,5,425,549,540);
      }
      if(i===12)actor(g,4,471,595,571,true);
    };
    draw();for(const im of sheets)if(!im.complete)im.addEventListener('load',draw,{once:true});
    return c;
  }

  function spray(g,time){
    const {x:cx,y:cy,rx,ry}=hull;
    g.save();g.lineWidth=2.4;g.strokeStyle='#e1ffffdf';g.fillStyle='#f6ffff';
    g.shadowColor='#226b95';g.shadowBlur=2;
    g.beginPath();
    for(let n=0;n<256;n++){
      const x=16+(n*153)%772,y=55+((n*91+time*1.7)%310);
      const edge=Math.abs(x-cx)/rx;
      if(edge<1&&y>=cy-ry*Math.sqrt(1-edge*edge))continue;
      g.moveTo(x-1,y-8);g.lineTo(x+1,y+6);
    }
    g.stroke();
    for(let n=0;n<136;n++){
      const a=Math.PI*(1+n/136),r=(n*19+time*1.2)%20;
      const x=cx+(rx+r)*Math.cos(a),y=cy+(ry+r)*Math.sin(a);
      g.globalAlpha=.95-r/26;g.fillRect(x,y,3.4,3.4);
    }
    g.restore();
  }
  function water(canvas){
    const g=canvas.getContext('2d');
    scene(g,6);g.fillStyle='#112f4b7a';g.fillRect(0,0,800,400);
    spray(g,getEngine().s.time);
  }
  function actorId(id){return id<4?id:id+2;}
  function label(g,text,x,y,size=14,color='#f9ebca',fill='#10242be0'){
    g.save();g.font='600 '+size+'px sans-serif';g.textAlign='center';
    const w=g.measureText(text).width+20;
    g.fillStyle=fill;g.beginPath();g.roundRect(x-w/2,y-size-3,w,size+12,4);g.fill();
    g.fillStyle=color;g.fillText(text,x,y);g.restore();
  }
  function incident(inside){
    const c=document.createElement('canvas');c.className='estate-picture';c.width=800;c.height=400;
    const g=c.getContext('2d');
    scene(g,inside?11:10);actor(g,3,inside?530:235,371,320,inside);
    g.fillStyle='#28477133';g.fillRect(0,0,800,400);
    if(!inside){
      for(let x=0;x<2;x++)for(let j=0;j<18;j++){
        g.fillStyle='rgba(23,49,55,'+(.32-j*.012)+')';g.fillRect(387+x*(72+j*3)-j*2,306+j*5,5,4);
      }
    }
    label(g,'「お先にどうぞ」',inside?325:435,74,23);
    return c;
  }
  function picture(){
    const c=document.createElement('canvas');c.className='estate-picture';c.width=800;c.height=400;
    c.setAttribute('aria-label','上映会の記念写真。絹さんも一緒に、十二人。');
    const draw=()=>{
      const g=c.getContext('2d');scene(g,24);
      g.fillStyle='#352e225e';g.fillRect(0,0,800,400);
      [0,3,7,5,11,9,1,4,6,2,10,8].forEach((id,i)=>{
        const x=i%6*122+(i<6?68:120),h=i<6?392:429;
        const top=(i<6?27:166)+[6,22,5,21,5,22][i%6]+(id===4?16:0);
        actor(g,actorId(id),x,top+h,h,x>400);
      });
      g.strokeStyle='#ffeecc';g.lineWidth=22;g.strokeRect(0,0,800,400);
      g.fillStyle='#fac77919';g.fillRect(0,0,800,400);
      label(g,'ひばり団地　日曜上映会',400,371,17);
    };
    draw();for(const im of sheets)if(!im.complete)im.addEventListener('load',draw,{once:true});return c;
  }
  function portrait(id){
    const c=document.createElement('canvas');c.width=144;c.height=144;
    const draw=()=>{const g=c.getContext('2d');g.clearRect(0,0,144,144);actor(g,actorId(id),72,334,323,id%2===1);};
    const sheet=sheets[id<4?1:5];draw();if(!sheet.complete)sheet.addEventListener('load',draw,{once:true});return c;
  }
  function domestic(g,n,p,time){
    const asleep=sleeping(n.act),sheet=sheets[asleep?10:9];
    if(!sheet.naturalWidth)return false;
    if(!asleep&&!['work','l'].includes(p.key))return false;
    const col=n.id%4,row=Math.floor(n.id/4),w=sheet.width/4,h=sheet.height/3;
    const width=asleep?570:244,height=width*h/w;
    const x=asleep?387:214,y=asleep?370+Math.sin(time/4)*1.7:365;
    g.save();
    if(asleep)g.filter='brightness(68%)';
    g.fillStyle='#14172055';g.beginPath();g.ellipse(x,y-6,width*.43,13,0,0,7);g.fill();
    g.drawImage(sheet,col*w+2,row*h+2,w-4,h-4,x-width/2,y-height,width,height);
    g.restore();label(g,people[n.id].name+'　'+n.act,x,Math.max(54,y-height-5),16,'#ffe8bb');return true;
  }
  // Small objects appear only while the corresponding trace is physically present.
  function find(g,{key,x,y,known}){
    g.save();g.translate(x,y);
    const glow=g.createRadialGradient(0,0,10,0,0,54);
    glow.addColorStop(0,known?'#10182699':'#ffdc7999');glow.addColorStop(1,'#ffcf5a00');
    g.fillStyle=glow;g.fillRect(-54,-54,108,108);
    g.fillStyle='#101726a8';g.beginPath();g.ellipse(0,10,41,10,0,0,7);g.fill();
    g.rotate(-.19);
    if(key==='stem'){
      g.fillStyle='#b44229';g.beginPath();g.ellipse(0,-7,23,19,0,0,7);g.fill();
      g.strokeStyle='#476438';g.lineWidth=6;g.beginPath();g.moveTo(-10,-32);g.lineTo(0,-21);g.lineTo(9,-33);g.stroke();
    }else if(key==='strip'||key==='splice'){
      g.strokeStyle='#202733';g.lineWidth=11;g.beginPath();g.ellipse(0,0,34,12,0,0,7);g.stroke();
      g.fillStyle='#f9e9c6';for(let i=0;i<3;i++)g.fillRect(i*6-8,6,2,10);
    }else if(key==='spring'){
      g.strokeStyle='#ff745d';g.lineWidth=5;g.beginPath();g.moveTo(-31,7);g.bezierCurveTo(26,-32,-17,32,32,-8);g.stroke();
    }else{
      for(let i=0;i<(key==='knot'?4:1);i++){
        g.fillStyle='#b6a688';g.fillRect(-31,6-i*5,62,6);
        g.fillStyle=key==='carbon'?'#97b2d6':'#f8e7be';g.fillRect(-31,-17-i*5,62,27);
      }
      g.fillStyle='#666353';for(let i=0;i<3;i++)g.fillRect(-24,-11+i*6,40+i*4,2);
      g.fillStyle='#bf4537';
      if(key==='knot'){g.fillRect(-3,-32,5,44);g.fillRect(-31,-18,62,4);}
      else g.fillRect(15,-14,11,7);
    }
    g.restore();
    if(!known)label(g,'調べる',x,y+39,16,'#ffdfa2');
  }
  const view=passageView(getEngine,scene,actor,actorId);
  function paint(canvas){
    const e=getEngine(),p=sites[e.place],s=e.s,face=e.state.location.facing,here=e.here;
    const g=canvas.getContext('2d'),sleeper=here.find(n=>sleeping(n.act));
    if(e.f.finished){scene(g,9.5);actor(g,4,460,552,490,true);return;}
    view.draw(g);
    if(p.id==='tower'&&e.open)spray(g,s.time);
    if(sleeper){
      g.fillStyle='#10163796';g.fillRect(0,0,800,400);
    }
    if(e.door)label(g,e.door.held?'換気中':e.door.entering?'鍵が回る　帰宅':'ドアが開く　外出',400,41,18,'#f9e7bf');
    const group=here.length;
    here.forEach((n,k)=>{
      const w=800/group,center=w*(k+.5),walk=n.moving;
      if(!walk&&p.home&&domestic(g,n,p,s.time))return;
      const height=Math.min(279,1.85*w)*(n.id===4?.85:1);
      const x=center+(walk?Math.min(w*.33,123)*(n.progress-.5):7*Math.sin(n.progress*6+n.id));
      const y=347+(walk?2*Math.sin(s.time*.74):0);
      g.fillStyle='#0b162d66';g.beginPath();g.ellipse(x,y,height*.23,9,0,0,7);g.fill();
      actor(g,actorId(n.id),x,y,height,walk?sites[n.at].x>sites[n.to].x:n.id%2===1);
      label(g,people[n.id].name,x,y-height-9,group>5?14:18,'#ffdc98');
    });
    for(const item of e.finds)find(g,item);
    if(e.unseen){g.lineWidth=4;g.strokeStyle='#8ff6d8';g.strokeRect(2,2,796,396);}
    const next=sites[adjacent(e.place,face)],step=edges[e.place].find(v=>v.to===next?.id);
    if(e.state.mode==='explore'){
      label(g,'‹',38,223,39);label(g,'›',762,223,39);
      if(next){
        const icon=e.blocked(step)?'施錠中':step.via==='fire'||step.via==='stairs'?face==='north'?'上る':'下りる':step.via==='door'?'扉':'↑';
        label(g,icon+'　'+next.short,400,360,20,e.blocked(step)?'#ffc2a2':'#e6f0ed');
      }
    }
  }
  for(const im of sheets)im.addEventListener('load',()=>{view.invalidate();paint(document.getElementById('dungeon'));});
  function map(canvas,level=getEngine().flat?'flat':sites[getEngine().place].level,guide=false){
    return floorMap(canvas,getEngine(),level,guide);
  }
  return {paint,map,water,picture,portrait,incident,insert};
}
