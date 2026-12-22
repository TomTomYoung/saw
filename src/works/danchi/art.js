import {assetUrl} from '../../resources.js';
import {people,places,split,site,hull} from './schedule.js';
import {FACES} from '../../core/geometry.js';

export const images=['estate','people','mirror'].map(name=>'assets/danchi/'+name+'.webp');
export const cover=()=>'<img class="estate-cover" alt="" src="'+assetUrl(images[2])+'">';
const points=[[40,32],[220,32],[130,32],[130,91],[40,149],[130,149],[40,211],[220,149]];
const crops=[[2,1,331,744],[347,1,307,741],[693,1,330,748],[3,770,330,763],[345,771,306,760],[635,770,388,762]];
export function art(getEngine){
  const sheets=images.map(src=>{const im=new Image();im.src=assetUrl(src);return im;});
  function scene(g,i){
    const image=sheets[i<8?0:2],k=i<8?i:i-8;
    if(!image.naturalWidth)return;
    const w=image.width/(i<8?2:1),h=image.height/(i<8?4:3);
    g.drawImage(image,(i<8?k%2*w:0)+4,(i<8?Math.floor(k/2):k)*h+4,w-8,h-8,0,0,800,400);
  }
  function actor(g,i,x,y,height,flip=false,alpha=1){
    const src=sheets[1];if(!src.naturalWidth)return;
    const [u,v,w,h]=crops[i],width=height*w/h;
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
      scene(g,i<11?i:i===11?getEngine().place:10);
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
  const back=document.createElement('canvas');back.width=800;back.height=400;
  let last='';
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
  function paint(canvas){
    const e=getEngine(),s=e.s,i=e.place,here=e.here;
    const g=canvas.getContext('2d'),hour=split(s.time).t/3600;
    const night=hour<5||hour>=19,dusk=hour<7||hour>=17;
    const look=e.f.finished?10:i;
    const key=[look,night,dusk,e.unseen,e.openAt()].join();
    if(key!==last){
      const b=back.getContext('2d');b.clearRect(0,0,800,400);scene(b,look);
      if(!e.f.finished){
        if(night||dusk){
          b.save();b.globalCompositeOperation='multiply';b.fillStyle=night?'#455386':'#ffc18a';b.fillRect(0,0,800,400);
          b.globalCompositeOperation='screen';
          const halo=b.createRadialGradient(225,145,0,225,145,280);
          halo.addColorStop(0,night?'#ffd07b4f':'#ffb14d36');halo.addColorStop(1,'#ffa06000');
          b.fillStyle=halo;b.fillRect(0,0,800,400);b.restore();
        }
        if(i===4&&!e.openAt()){
          b.save();b.lineWidth=5;b.strokeStyle='#1c2f3c99';b.beginPath();
          for(let x=-400;x<1200;x+=47){b.moveTo(x,0);b.lineTo(x+350,400);b.moveTo(x,0);b.lineTo(x-350,400);}
          b.stroke();b.fillStyle='#2c424c';b.fillRect(0,315,800,23);b.fillRect(376,0,21,400);b.restore();
        }
        if(e.unseen){
          const haze=b.createRadialGradient(400,200,50,400,200,443);
          haze.addColorStop(0,'#1efaf600');haze.addColorStop(1,'#70fff581');b.fillStyle=haze;b.fillRect(0,0,800,400);
        }
      }
      last=key;
    }
    g.drawImage(back,0,0);
    if(e.f.finished){actor(g,4,480,548,490,true);return;}
    if(i===6&&e.openAt())spray(g,s.time);
    here.forEach((n,k)=>{
      const center=800*(k+.5)/here.length,walk=n.at!==n.to;
      const offset=walk?92*(n.progress-.5):33*Math.sin(n.progress*6.28+n.id);
      const x=center+offset,y=363+(walk?2*Math.sin(s.time*.39):0);
      g.fillStyle='#08131969';g.beginPath();g.ellipse(x,y,65,8,0,0,Math.PI*2);g.fill();
      actor(g,n.id,x,y,277,walk?n.at>n.to:n.id%2===1);
      const a=people[n.id];
      g.font='bold 17px sans-serif';g.textAlign='center';g.fillStyle='#091e27ed';
      g.fillRect(x-43,53,86,28);g.fillStyle=a.color;g.fillText(a.name,x,74);
    });
    if(e.unseen){g.lineWidth=3;g.strokeStyle='#74ebdc';g.strokeRect(2,2,796,396);}
  }
  sheets.forEach(im=>im.addEventListener('load',()=>{last='';paint(document.getElementById('dungeon'));}));
  function map(canvas){
    const e=getEngine(),g=canvas.getContext('2d'),p=e.state.location;
    g.save();g.scale(canvas.width/260,canvas.height/240);g.fillStyle='#102526';g.fillRect(0,0,260,240);
    g.strokeStyle='#7b968c';g.lineWidth=3;
    for(const [i,{rect:[x,y]}] of e.world.zones.entries()){
      for(const [j,{rect:[u,v]}] of e.world.zones.entries())if(i<j&&Math.abs(x-u)+Math.abs(y-v)===1){
        g.beginPath();g.moveTo(...points[i]);g.lineTo(...points[j]);g.stroke();
      }
    }
    g.textAlign='center';g.font='bold 12px sans-serif';
    points.forEach(([x,y],i)=>{
      g.fillStyle=e.place===i?'#f7cf86':'#264746';g.beginPath();g.roundRect(x-34,y-14,68,28,5);g.fill();
      g.fillStyle=e.place===i?'#162326':'#eef7ed';g.fillText(places[i],x,y+4);
    });
    const [u,v]=points[site(e.world,p)];g.save();g.translate(u,v-21);g.rotate(FACES.indexOf(p.facing)*Math.PI/2);
    g.fillStyle='#ffcd88';g.beginPath();g.moveTo(0,-6);g.lineTo(6,6);g.lineTo(0,3);g.lineTo(-6,6);g.fill();g.restore();
    if(!e.f.finished)for(const n of e.people){
      const [x,y]=points[n.at],[a,b]=points[n.to];
      g.fillStyle=people[n.id].color;g.beginPath();g.arc(x+(a-x)*n.progress-16+n.id*11,y+(b-y)*n.progress+15,4.6,0,7);g.fill();
    }
    g.restore();
  }
  return {paint,map,insert,water};
}
