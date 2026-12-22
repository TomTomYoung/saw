// A single lattice for walking, visibility and cartography. Stair flights and
// the lift terminate a ray even though the player may cross to another storey.
import {FACES,VECTORS} from '../../core/geometry.js';
import {traceDungeonRay} from '../../view/adv/raycast.js';
import {sites,edges,ids,direction,controls,floorY} from './plan.js';
import {homes} from './homes.js';
import {personAt,openAt,split} from './schedule.js';
import {people} from './lives.js';
const links={};
for(const id of ids){
  const p=sites[id];links[id]={};
  for(const edge of edges[id]){
    const side=direction(id,edge.to);
    if(!side)continue;
    if(links[id][side])throw Error('同じ方向に通路が二本 '+id+'/'+side);
    const q=sites[edge.to],portal=p.level!==q.level||edge.via==='stairs';
    links[id][side]={...edge,portal};
  }
}
export function boundary(e,id,face){
  const edge=links[id][face];
  if(!edge)return 'wall';
  if(e.blocked(edge))return 'locked';
  if(edge.portal)return 'portal';
  if(edge.via==='door'){
    const home=sites[id].home||id;
    if(!openAt(home,e.s.time))return 'door';
  }
  return null;
}
export function geometry(e){
  const boundaries={},walls={};
  for(const id of ids){
    const p=sites[id];
    if(p.level!==sites[e.place].level)continue;
    for(const face of FACES){
      const type=boundary(e,id,face);
      if(!type)continue;
      const k=p.x+','+p.y+'/'+face;
      boundaries[k]=true;walls[k]={p,face,type,edge:links[id][face]};
    }
  }
  return {geometry:e.world.tiles,boundaries,walls};
}
export function viewRay(space,loc,u=0){
  const [x,y]=VECTORS[loc.facing];
  return traceDungeonRay(space,loc.x+.5,loc.y+.5,x-y*u,y+x*u,22);
}
const wallW=640,wallH=512,focus=355;
const paint=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
function grad(g,y,h,...colors){
  const a=g.createLinearGradient(0,y,0,y+h);colors.forEach((c,i)=>a.addColorStop(i/(colors.length-1),c));return a;
}
function sign(g,x,y,w,h,word,c='#163634',ink='#fff3cb',size=28){
  paint(g,'#0a17259c',x+3,y+5,w,h);paint(g,c,x,y,w,h);
  g.strokeStyle=ink;g.lineWidth=1;g.strokeRect(x+4,y+4,w-8,h-8);
  g.textAlign='center';g.font='bold '+size+'px sans-serif';g.fillStyle=ink;g.fillText(word,x+w/2,y+h/2+size*.34,w-18);
}
function city(g,night,level){
  paint(g,night?grad(g,0,475,'#102447','#33506c','#947268'):grad(g,0,425,'#64abc9','#fcf6d2','#9bb8a2'),0,0,640,512);
  for(let i=0;i<7;i++){
    const x=i*110-20,h=100+((i*79+level*17)%120)+level*22;
    paint(g,night?'#26384e':'#b4c2ba',x,h,106,512-h);
    paint(g,night?'#182638':'#82968e',x+91,h,15,512-h);
    for(let r=0;r<10;r++)for(let j=0;j<4;j++)paint(g,night?((i*3+r*7+j*5)%6<2?'#fbd38e':'#0d2340'):'#69858f',x+6+j*22,h+7+r*28,13,16);
  }
  if(level<3)for(let i=0;i<30;i++){
    g.beginPath();g.arc(5+i*22,300+(i*71)%57,31+i%18,0,7);
    g.fillStyle=night?['#192f34','#173439','#203f41'][i%3]:['#518259','#619857','#356259'][i%3];g.fill();
  }
}
function railing(g,night,level){
  city(g,night,level);
  for(let i=0;i<20;i++){paint(g,'#1e343a',i*32,302,6,210);paint(g,'#9baea0',i*32,303,2,208);}
  paint(g,'#203540',0,290,640,16);paint(g,'#cbd1b3',0,288,640,5);
  paint(g,grad(g,440,72,'#9caa9e','#455964'),0,440,640,72);
  for(const x of [0,600])paint(g,grad(g,0,510,'#415453','#bdbea5','#4a6560'),x,0,40,512);
  paint(g,'#233937',0,0,640,46);
}
function plaster(g,p,face){
  const flat=!!p.home,service=!!p.service;
  paint(g,flat?grad(g,0,512,'#826d57','#f6e8c5','#a08664'):grad(g,0,512,'#5a726f','#dfdec4','#c0c4ae','#889d96'),0,0,640,512);
  paint(g,flat?'#916954':service?'#99543b':'#407971',0,317,640,195);
  paint(g,flat?'#bd9069':service?'#a14c2b':'#21605b',0,303,640,7);
  paint(g,'#19332ea3',0,483,640,29);paint(g,'#1f282a70',0,0,640,17);
  for(let x=0;x<640;x+=160){
    paint(g,'#252f321e',x,0,2,510);
    for(const y of [53,258,422]){g.beginPath();g.arc(x+16,y,3,0,7);g.fillStyle='#11232a4a';g.fill();}
  }
  if(!flat){
    const y=service?83:39;
    for(const dy of [0,23]){
      paint(g,'#0b241e55',0,y+dy+6,640,15);
      paint(g,grad(g,y+dy,14,service?'#662f20':'#394948',service?'#eb9164':'#acb6ab','#384745'),0,y+dy,640,14);
      for(const x of [39,536])paint(g,'#45524f',x,y+dy-3,10,20);
    }
    if(face==='north'&&p.level&&!p.service&&!p.id.startsWith('r')){
      paint(g,'#23363877',144,128,347,145);paint(g,'#285254',135,119,347,145);
      for(let x=146;x<477;x+=84){
        paint(g,grad(g,130,117,'#486566','#9cb8ad','#3f7678'),x,130,74,122);
        paint(g,'#ddedc354',x,132,4,115);paint(g,'#162d3066',x,232,74,19);
      }
      paint(g,'#334943',118,264,386,10);
    }
  }
}
function steelDoor(g,home,locked,p){
  const front=homes[home],color=locked?'#a45238':home==='r503'?'#766374':home==='r502'?'#346878':'#35635e';
  paint(g,'#19292a',165,63,310,449);paint(g,'#acb1a1',171,67,298,445);
  paint(g,grad(g,75,437,color,'#233b40'),181,76,277,436);
  paint(g,'#c3e2db88',183,77,3,433);paint(g,'#1c3030',450,81,5,431);
  if(locked){
    for(let i=0;i<9;i++)paint(g,'#222c2d88',194,121+i*40,250,6);
    sign(g,208,161,222,65,'非常扉','#783621','#ffe8b9',34);
    for(let i=0;i<11;i++)paint(g,i%2?'#e1b149':'#1e282f',187+24*i,330,24,23);
  }else{
    sign(g,228,143,185,64,front?String(front.n):'出 口','#e7e4cf','#173134',40);
    g.beginPath();g.arc(320,238,7,0,7);g.fillStyle='#dac186';g.fill();
    paint(g,'#0b1f26',229,350,176,29);paint(g,'#acafa2',226,348,182,9);
    if(front&&!p.home)sign(g,483,185,140,50,front.name,'#223f42','#f5e9c5',23);
    if(home==='r503'&&!p.home){
      for(let i=0;i<10;i++)paint(g,['#f4e1bd','#bc4f40','#ebe2c4','#426780'][i%4],100,191+i*17,29,17);
      sign(g,216,274,205,42,'しばらく休業','#ead9b2','#743d30',20);
    }
  }
  paint(g,'#e6bd7a',411,282,13,64);paint(g,'#f7dc9e',375,295,51,9);
}
function portal(g,p,face,edge,night){
  const dest=sites[edge.to],stairs=['stairs','fire','hatch'].includes(edge.via),up=face==='north';
  const label=stairs?(up?'▲  上る　':'▼  下りる　')+(dest.id==='roof'?'屋上':dest.level?dest.level+'階':'天窓裏'):dest.short;
  paint(g,'#243d42',79,43,482,469);
  if(stairs){
    paint(g,grad(g,45,466,'#1a343c','#5a807d','#243840'),91,54,458,457);
    for(let i=0;i<12;i++){
      const j=up?i:11-i,y=145+j*28,w=280+(up?j:11-j)*14;
      paint(g,grad(g,y,30,'#425657','#253a40'),320-w/2,y,w,30);
      paint(g,'#b0bca9',320-w/2,y,w,6);
    }
    for(const s of [-1,1]){
      g.beginPath();g.moveTo(320+s*130,143);g.lineTo(320+s*222,416);
      g.lineWidth=10;g.strokeStyle='#dfaf6d';g.stroke();
    }
  }else{
    if(p.level)city(g,night,p.level);
    else lift(g,dest);
    paint(g,'#455b59',0,420,640,92);
  }
  sign(g,149,97,342,62,label,'#145746','#fbf7d8',28);
}
function panel(g,key,active){
  const label=controls[key][1];
  paint(g,'#12282477',173,126,307,292);paint(g,'#3c4b48',164,118,307,292);
  paint(g,'#77817a',174,128,287,270);
  sign(g,180,135,275,55,label,'#203736','#fff3d2',25);
  if(key==='south4_15'){
    for(let a=0;a<4;a++){g.save();g.translate(320,285);g.rotate(a*Math.PI/4);paint(g,'#be432c',-65,-6,130,12);g.restore();}
    g.beginPath();g.arc(320,285,64,0,7);g.lineWidth=13;g.strokeStyle='#cf5037';g.stroke();
  }else{
    paint(g,'#233638',276,214,88,146);
    paint(g,'#a4a590',308,217,24,139);
    paint(g,active?'#63cead':'#d66038',254,active?317:223,132,32);
  }
  sign(g,241,365,158,33,active?'操作済':'操作可','#213432',active?'#72edc5':'#ffdb97',19);
}
function lift(g,p){
  paint(g,'#203739',85,37,470,475);
  for(const x of [103,322])paint(g,grad(g,55,460,'#5e746e','#c4c9af','#6c807b','#475653'),x,56,215,455);
  sign(g,250,98,140,61,'▲  '+p.level,'#162a2c','#ffb163',35);
  paint(g,'#2b403e',565,210,44,114);
  sign(g,570,216,34,45,'▲','#18342e','#ffd98a',21);
  sign(g,570,268,34,45,'▼','#18342e','#c4efe1',21);
}
function courtyard(g,p,face,night,scene){
  const garden=['court','farm','park','gate','tower','lane','tap','path','bike','garage'].includes(p.id);
  if(garden){
    g.clearRect(0,0,640,512);
    g.fillStyle=night?'#192f34':'#4a7051';g.fillRect(0,390,640,122);
    for(let i=0;i<24;i++){
      const shade=night?'#142e32':i%2?'#365f42':'#61865a';
      g.beginPath();g.arc(i*28,394+(i*13)%47,29+i%13,0,7);g.fillStyle=shade;g.fill();
    }
    for(let x=0;x<640;x+=32)paint(g,'#4f625d',x,342,6,170);
    for(const y of [340,454,486])paint(g,'#89968b',0,y,640,9);
    paint(g,'#484837',307,217,24,295);
    sign(g,150,191,340,78,p.name,'#17443b','#f5e9c5',36);
  }else{
    paint(g,night?'#435351':'#b6b9a3',0,0,640,512);
    for(let x=0;x<640;x+=80)paint(g,'#37484633',x,0,2,512);
    paint(g,'#31433d',44,142,552,370);
    g.save();g.translate(57,155);g.scale(526/800,342/400);scene(g,p.art,face==='west');g.restore();
    for(const x of [180,309,440])paint(g,'#4c554d',x,154,12,358);
    for(const y of [209,458,493])paint(g,'#38473d',48,y,544,11);
    for(let i=0;i<16;i++)paint(g,i%2?'#e3dab4':'#356258',i*40,119,40,55);
    sign(g,84,48,472,69,p.name,'#30433c','#ffe8b0',37);
    if(night)paint(g,'#0c1f4059',0,140,640,372);
  }
}
function texture(w,night,scene,e){
  const {p,type,face,edge}=w,id=p.id;
  const c=document.createElement('canvas');c.width=wallW;c.height=wallH;
  const g=c.getContext('2d');
  plaster(g,p,face);
  const ctrl=controls[id],inside=p.home;
  if(type==='portal')portal(g,p,face,edge,night);
  else if(type==='door')steelDoor(g,p.home||id,false,p);
  else if(type==='locked'){
    steelDoor(g,null,true,p);
    if(edge.lock==='hatch')sign(g,178,161,285,65,'天窓・点検口','#783621','#ffe8b9',32);
    if(edge.lock==='valve'||edge.lock==='power'){
      sign(g,178,176,285,60,edge.lock==='valve'?'漏水  •  通行止':'防火戸  •  停電','#7b3928');
      if(edge.lock==='valve')for(let i=0;i<75;i++)paint(g,'#8fddf5aa',(i*71)%630,300+(i*57)%210,5,17);
    }
  }else if(id.startsWith('car'))lift(g,p);
  else if(ctrl&&(id==='south1_13'||!p.service||face==='south'||face==='east')){
    panel(g,id,e.s.unlocked.includes(ctrl[0]));
  }else if(!p.level) courtyard(g,p,face,night,scene);
  else if(inside){
    const main=({work:p.col===0?'west':'east',bed:p.col===0?'west':'east',wash:p.col===0?'west':'east',view:'north'})[p.key]??(links[id].west?'east':'west');
    if(main===face){
      g.save();g.scale(.8,1.28);scene(g,p.art,face==='west');g.restore();
      sign(g,155,109,330,51,p.short,'#102f32e6','#ffe2a7',25);
    }else if(p.key!=='in'){
      for(let i=0;i<3;i++){
        paint(g,'#715944',21+i*205,82,201,391);paint(g,grad(g,87,382,'#c9ab80','#eddbb0','#c1a37b'),28+i*205,89,188,376);
        paint(g,'#534336',44+i*205,297,12,32);
      }
    }
  }else if(face==='south'||p.service&&face==='north')railing(g,night,p.level);
  else if(/^r\d/.test(id))sign(g,185,172,270,65,homes[id].n+'  '+homes[id].name);
  else if(/^[we]\d/.test(id))sign(g,177,130,286,196,p.level+'F','#285351','#f7e3b5',112);
  else if(face==='north'&&id.startsWith('l'))sign(g,146,137,348,88,'←  西　 '+p.level+'F　 東  →');
  else if(id==='mail')sign(g,183,169,274,69,'集合ポスト');
  else if(face==='north'&&p.passage&&p.x%4===1){
    const first=p.level*100+(p.x-1)/4;
    sign(g,144,141,352,81,'←  '+first+'　　'+(first+1)+'  →');
  }
  g.globalCompositeOperation='source-atop';
  const shade=g.createLinearGradient(0,0,640,0);
  for(const [v,col] of [[0,'#04142366'],[.12,'#102a3012'],[.55,'#ffe8b010'],[1,'#0a1d2955']])shade.addColorStop(v,col);
  paint(g,shade,0,0,640,512);
  return c;
}

function ground(g,p,loc,night){
  const pixels=g.createImageData(800,400),buf=pixels.data;
  const [vx,vy]=VECTORS[loc.facing],yard=!p.level||p.id==='roof',room=!!p.home;
  const base=room?[164,132,99]:p.service?[112,99,87]:yard?[103,111,103]:[107,127,119];
  for(let y=0;y<200;y++){
    const d=.40*focus/(y+.5),shade=1/(1+.117*d);
    const px=p.x+.5+d*vx,py=p.y+.5+d*vy;
    for(let x=0;x<800;x++){
      const across=(x-400)*d/focus,a=px-vy*across,b=py+vx*across;
      const u=a-Math.floor(a),v=b-Math.floor(b);
      const joint=(u*4%1<.024||v*(room?10:4)%1<.026);
      const sparkle=(Math.sin(a*1252+b*923)*5+Math.sin(b*452.321-a*281)*3);
      const glow=Math.max(0,1-2*Math.hypot(u-.5,v-.5));
      const floorLight=(.78+.24*glow+(Math.floor(u*4)+Math.floor(v*4))%2*.036)*(joint?.67:1)*shade*(night&&yard?.52:1);
      const ceiling=yard?0:shade*(.51+.15*glow)*(u<.045||v<.034?.62:1);
      const fixture=!yard&&Math.abs(v-.5)<.045&&Math.abs(u-.5)<.29;
      const i=((200+y)*800+x)*4,j=((199-y)*800+x)*4;
      for(let k=0;k<3;k++){
        buf[i+k]=base[k]*floorLight+sparkle+10;
        buf[j+k]=yard?(night?[20,38,62]:[117,176,193])[k]+(200-y)*.18:fixture?[255,251,203][k]:[163,177,157][k]*ceiling+8;
      }
      buf[i+3]=buf[j+3]=255;
    }
  }
  return pixels;
}

export function passageView(getEngine,scene,actor,actorId){
  const canvas=document.createElement('canvas');canvas.width=800;canvas.height=400;
  const g=canvas.getContext('2d'),depth=new Float32Array(800);
  const cache=new Map(),floors=new Map();let key='';
  const invalidate=()=>{key='';cache.clear();};
  function draw(ctx){
    const e=getEngine(),p=sites[e.place],loc=e.state.location,face=loc.facing;
    const hour=split(e.s.time).t/3600,night=hour<5||hour>=19;
    const open=Object.keys(homes).filter(id=>sites[id].level===p.level&&openAt(id,e.s.time)).join();
    const nextKey=[p.id,face,night,open,e.s.unlocked.join()].join('/');
    if(key!==nextKey){
      const space=geometry(e);
      const floorKey=[face,!!p.home,!!p.service,!p.level||p.id==='roof',night].join('/');
      if(!floors.has(floorKey)){
        if(floors.size>=5)floors.delete(floors.keys().next().value);
        floors.set(floorKey,ground(g,p,loc,night));
      }
      g.putImageData(floors.get(floorKey),0,0);
      if(!p.level){
        g.save();g.beginPath();g.rect(0,0,800,200);g.clip();g.scale(1.25,.54);city(g,night,0);g.restore();
      }
      const textures=new Map();
      for(let x=0;x<800;x++){
        const ray=viewRay(space,loc,(x+.5-400)/focus);
        depth[x]=ray.distance;if(!ray.boundary)continue;
        const wallKey=ray.x+','+ray.y+'/'+ray.side,w=space.walls[wallKey];
        let surface=textures.get(wallKey);
        if(!surface){
          const tag=[wallKey,w.type,night,e.s.unlocked.includes(controls[w.p.id]?.[0])].join('/');
          surface=cache.get(tag);
          if(!surface){
            surface=texture(w,night,scene,e);
            if(cache.size>=72)cache.delete(cache.keys().next().value);
            cache.set(tag,surface);
          }
          textures.set(wallKey,surface);
        }
        const u=ray.side==='west'||ray.side==='south'?1-ray.u:ray.u;
        const height=.80*focus/ray.distance;
        g.drawImage(surface,Math.min(639,Math.floor(640*u)),0,1,512,x,200-height/2,1,height);
        const dark=Math.min(.85,(1-1/(1+ray.distance*.13))+(ray.side==='east'||ray.side==='west'?.06:0)+(night?.08:0));
        g.globalAlpha=!p.level&&w.type==='wall'?0:dark;paint(g,'#071e29',x,Math.floor(200-height/2),1,Math.ceil(height)+1);g.globalAlpha=1;
      }
      const vignette=g.createRadialGradient(400,201,96,400,201,455);
      vignette.addColorStop(0,'#10201c00');vignette.addColorStop(1,'#000c17a0');
      paint(g,vignette,0,0,800,400);
      key=nextKey;
    }
    ctx.drawImage(canvas,0,0);
    const [vx,vy]=VECTORS[face],visible=[];
    // A resident ahead is clipped by the same depth buffer as the architecture.
    for(const person of people){
      const n=personAt(person.id,e.s.time),q=sites[n.place];
      if(n.away||n.place===p.id||q.level!==p.level||n.door===p.home&&p.key==='in')continue;
      let dx=q.x-p.x,dy=q.y-p.y;
      if(n.moving&&!n.door&&sites[n.to].level===sites[n.at].level){
        dx=sites[n.at].x+(sites[n.to].x-sites[n.at].x)*n.progress-p.x;
        dy=sites[n.at].y+(sites[n.to].y-sites[n.at].y)*n.progress-p.y;
      }
      const z=dx*vx+dy*vy;if(z<.55)continue;
      const x=400+focus*(dy*vx-dx*vy)/z;
      if(x<0||x>=800||depth[Math.floor(x)]<z-.01)continue;
      visible.push({z,x,n});
    }
    for(const {x,z,n} of visible.sort((a,b)=>b.z-a.z)){
      const h=Math.min(285,focus*.58/z),foot=200+focus*.40/z;
      ctx.save();ctx.beginPath();
      for(let col=Math.max(0,Math.floor(x-h*.45));col<Math.min(800,x+h*.45);col++)if(depth[col]>=z-.01)ctx.rect(col,0,1,400);
      ctx.clip();actor(ctx,actorId(n.id),x,foot,h,n.id%2===0);ctx.restore();
    }
  }
  return {draw,invalidate};
}

export function floorMap(canvas,e,level,guide=false){
  const g=canvas.getContext('2d'),flat=level==='flat',n=flat?sites[e.place].level:level;
  const local=canvas.id==='map'&&!flat&&n>0,here=sites[e.place];
  const yard=n===0,size=local?64:flat?72:yard?74:32;
  const seen=new Set([...e.s.walked,e.place]),geo={};
  const center=p=>local?[300+(p.x-here.x)*size,205+(p.y-here.y)*size]:[300+(p.x-(flat?sites[e.flat].x:9))*size,
    (flat?213:yard?212:205)+(p.y-(flat?sites[e.flat].y-2:yard?53.5:floorY(n)-1.5))*size];
  const points=ids.filter(id=>{
    const p=sites[id];
    if(local&&Math.abs(p.y-here.y)>2)return false;
    if(flat)return !!e.flat&&(p.home===e.flat||id===e.flat);
    return p.level===n&&(!p.home||seen.has(id));
  });
  g.save();g.scale(canvas.width/600,canvas.height/400);
  paint(g,'#0e2228',0,0,600,400);
  g.strokeStyle='#214047';g.lineWidth=1;
  for(let x=12;x<600;x+=16){g.beginPath();g.moveTo(x,52);g.lineTo(x,370);g.stroke();}
  for(let y=53;y<370;y+=16){g.beginPath();g.moveTo(12,y);g.lineTo(588,y);g.stroke();}
  g.textAlign='left';g.fillStyle='#eed5a8';g.font='bold 22px sans-serif';
  g.fillText(local?'現在地周辺　'+n+' 階':flat?homes[e.flat].n+'号室':yard?'南庭と商店街':'三号棟　'+n+' 階',20,31);
  g.textAlign='right';g.fillStyle='#bdd6cf';g.font='18px sans-serif';
  g.fillText('踏破 '+e.s.walked.length+' / '+ids.length+'　↑ 北',580,31);
  const known=id=>seen.has(id)||guide&&!sites[id].service;
  const show=points.filter(id=>known(id)||edges[id].some(edge=>seen.has(edge.to)&&!e.blocked(edge)&&!sites[id].home&&!links[id][direction(id,edge.to)]?.portal));
  const a=new Set(show);
  for(const id of show){
    const p=sites[id],[x,y]=center(p);
    if(!known(id)){paint(g,'#40575a',x-size*.23,y-size*.23,size*.46,size*.46);continue;}
    if(!p.service&&!p.passage)geo[id]=[x,y];
    const color=seen.has(id)?p.service?'#b86b45':'#39817c':'#2a484d';
    paint(g,color,x-size*.45,y-size*.45,size*.90,size*.90);
    for(const face of FACES){
      const edge=links[id][face],[dx,dy]=VECTORS[face];
      const block=boundary(e,id,face);
      if(edge&&!edge.portal&&a.has(edge.to)&&!block){
        paint(g,color,x-size*.24+dx*size*.37,y-size*.24+dy*size*.37,size*.48,size*.48);
      }else if(block&&block!=='portal'){
        g.strokeStyle=block==='locked'?'#ff855d':block==='door'?'#fdd191':'#b4cfbe';g.lineWidth=block==='wall'?1.5:4;
        g.beginPath();g.moveTo(x+size*(dx-dy)*.44,y+size*(dy+dx)*.44);
        g.lineTo(x+size*(dx+dy)*.44,y+size*(dy-dx)*.44);g.stroke();
      }
    }
  }
  g.textAlign='center';
  for(const id of show){
    if(!known(id))continue;
    const p=sites[id],[x,y]=center(p);
    const label=flat?(id===e.flat?'外':p.short):yard?p.short:homes[id]?id.slice(1):
      p.home?'':p.passage?'':id.startsWith('car')?'EV':id==='roof'?'屋':id==='mail'?'〒':
      /^[we]\d/.test(id)?'階':id.startsWith('l')?'EV':controls[id]&&!e.s.unlocked.includes(controls[id][0])?'◆':
      links[id].south?.via==='fire'?'↓':links[id].north?.via==='fire'?'↑':'';
    g.fillStyle='#f3f6dd';g.font='bold '+(local||flat||yard?18:14)+'px sans-serif';
    if(id!==e.place)g.fillText(label,x,y+6,size*.82);
    if(id===e.place){
      g.save();g.translate(x,y);g.rotate(FACES.indexOf(e.state.location.facing)*Math.PI/2);
      g.beginPath();g.moveTo(0,-14);g.lineTo(11,11);g.lineTo(0,6);g.lineTo(-11,11);g.closePath();
      g.fillStyle='#ffcf72';g.fill();g.strokeStyle='#0a1a1a';g.lineWidth=2;g.stroke();g.restore();
    }
  }
  g.font='17px sans-serif';g.fillStyle='#bad5c8';g.fillText(local?'押すと団地図を開きます':'▲ 現在地　　◆ 操作盤　　赤線 施錠　　橙色 外廊下',300,390);
  g.restore();return geo;
}
