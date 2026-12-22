// The walkable graph is shared by the player, the residents and the two maps.
import {homes,rooms} from './homes.js';
export const sites={},edges={},ids=[];
function add(id,name,art,x,y,level,short=name){
  sites[id]={id,name,art,x,y,level,short};
  edges[id]=[];ids.push(id);
}
function link(a,b,seconds=18,via='walk'){
  edges[a].push({to:b,seconds,via});edges[b].push({to:a,seconds,via});
}
const line=(path,sec)=>path.slice(1).forEach((p,i)=>link(path[i],p,sec));
export const floors=[1,2,3,4,5];
export const corridor=n=>['w'+n,'c'+n+'1','c'+n+'2','l'+n,'c'+n+'3','c'+n+'4','e'+n];
export const room=n=>'r'+n;
export const doors=n=>[1,2,3,4].map(i=>room(n*100+i));
for(const n of floors){
  const y=2+3*(5-n);
  const path=corridor(n);
  path.forEach((id,i)=>{
    const label=['西階段','西端の廊下','西廊下','エレベーター前','東廊下','東端の廊下','東階段'][i];
    add(id,n+'階・'+label,[15,12,12,10,12,12,15][i],i+1,y,n,i===3?'EV前':label);
    if(i===0||i===6){
      if(n>1)link(id,id[0]+(n-1),38,'stairs');
    }
  });
  line(path,14);
  doors(n).forEach((id,i)=>{
    const no=n*100+i+1,x=[2,3,5,6][i];
    add(id,no+'号室'+(no===502?'・自宅':no===503?'・ひばり理容':'前'),no===503?1:no===502?0:13+(n+i)%2,x,y-1,n,''+no);
    link(id,path[x-1],6);
  });
  add('car'+n,n+'階・エレベーター内',11,4,y+1,n,'かご');
  link('car'+n,'l'+n,6);
  if(n>1)link('car'+n,'car'+(n-1),12,'lift');
}
add('roof','屋上・物干し場',17,1,1,5,'屋上');link('roof','w5',38,'stairs');
add('mail','集合ポスト',16,3,15,1,'ポスト');link('mail','c12');
export const grounds=[
  ['park','path','entry','bike','garage'],
  ['hall','court','tap','shop','bakery'],
  ['office','bin','lane','wash','bath'],
  ['farm','tower','gate','bus','block']
];
const exterior=[
  ['児童公園',26],['アジサイ坂',28],['三号棟玄関',18],['駐輪場',25],['東の自転車置場',25],
  ['集会所',24],['中庭のベンチ',3],['水飲み場',3],['佐久間輪業',23],['凪のパン屋',20],
  ['管理事務所',5],['ゴミ捨て場',4],['商店通り',28],['コインランドリー',21],['ひばり湯',22],
  ['共同菜園',27],['給水塔の芝生',6],['南門',28],['バス停',7],['向かいの一号棟',18]
];
grounds.forEach((row,j)=>row.forEach((id,i)=>{
  const [name,art]=exterior[j*5+i];add(id,name,art,1+i,16+j,0);
  if(i)link(row[i-1],id,32);
  if(j&&!(id==='bin'||id==='wash'))link(grounds[j-1][i],id,30);
}));
link('mail','entry',18,'exit');link('w1','path',25,'exit');link('e1','bike',25,'exit');

for(const [home,info] of Object.entries(homes)){
  const f=sites[home].level;
  const layout=rooms(home);
  for(const {key,id,values:[label,art,x,y]} of layout){
    add(id,info.n+'号室・'+label,art,10+(info.n%100-1)*5+x,2+(f-1)*6+y,f,label);
    Object.assign(sites[id],{home,key,col:x,row:y});
  }
  for(const {key,id,values:[,,x,y]} of layout){
    if(key==='in')link(home,id,60,'door');
    else{
      const next=layout.find(({values:[,,u,v]})=>x===1?u===1&&v===y+1:u===1&&v===y);
      link(id,next.id,6,'indoors');
    }
  }
}
// Keep a copy of the old storage coordinates for the one-time v2 save migration.
// The playable grid uses one 19 × 10 strip per floor, then the yard.
const legacy=new Map(ids.map(id=>[sites[id].x+','+sites[id].y,id]));
export const floorY=n=>6+(5-n)*10;
const put=(id,x,y)=>Object.assign(sites[id],{x,y});
const unlink=(a,b)=>{
  edges[a]=edges[a].filter(v=>v.to!==b);
  edges[b]=edges[b].filter(v=>v.to!==a);
};
export const gallery=(n,x)=>'south'+n+'_'+x;
export const controls={
  roof:['release','非常扉の解錠レバー','屋上の配電箱に「五階・西側」と彫られたレバーがある。小窓の下の図では、外廊下を抜けると非常階段が各階を交互につないでいる。','五階の西端、501号室の向かいで錠が外れた。'],
  south4_15:['valve','赤い止水弁','破れた配管が西へ伸びている。矢印の先に「四階外廊下」とある。','噴き出していた水音が遠のいた。四階の西へ渡れる。'],
  south3_15:['power','非常電源','下の階に延びる配線。「二階防火戸・手動復帰」。','階下で重い扉が持ち上がる音がした。'],
  south1_13:['hatch','天窓の点検口','鉄梯子の下に、割れた天窓の裏側が見える。脇の錠を外せば、引き戸の内側から防犯モニターを調べられる。','留め金が外れた。南の梯子を下りるとゴミ捨て場の裏だ。']
};
function locked(a,b,key,reason){
  for(const [from,to] of [[a,b],[b,a]])Object.assign(edges[from].find(e=>e.to===to),{lock:key,reason});
}
for(const n of floors){
  const y=floorY(n),path=corridor(n),xs=[1,3,7,9,11,15,17];
  path.forEach((id,i)=>put(id,xs[i],y));
  // Subdivide each existing segment, preserving its exact total time for NPC appointments.
  for(let i=1;i<path.length;i++){
    const count=xs[i]-xs[i-1];let prev=path[i-1];
    unlink(prev,path[i]);
    for(let k=1;k<=count;k++){
      const x=xs[i-1]+k,id=k===count?path[i]:'pass'+n+'_'+x;
      if(k!==count){
        add(id,n+'階・'+(x<9?'西':'東')+'通路',12,x,y,n,'通路');
        sites[id].passage=true;
      }
      link(prev,id,Math.floor(k*14/count)-Math.floor((k-1)*14/count));prev=id;
    }
  }
  for(const [i,home] of doors(n).entries()){
    const x=3+4*i;put(home,x,y-1);
    for(const {id} of rooms(home))put(id,x+sites[id].col-1,y-5+sites[id].row);
  }
  put('car'+n,9,y+1);
  for(let x=3;x<=15;x++){
    const id=gallery(n,x),label=controls[id]?.[1]??'南外廊下';
    add(id,n+'階・'+label,12,x,y+2,n,label);sites[id].service=true;
    if(x>3)link(gallery(n,x-1),id,5,'gallery');
  }
  for(const [x,end] of [[3,1],[15,4]]){
    const gate='gate'+n+'_'+x,from='c'+n+end,key=gate==='gate5_3'?'release':gate;
    add(gate,n+'階・'+(end===1?'西':'東')+'非常扉',12,x,y+1,n,'非常扉');
    sites[gate].service=true;
    link(from,gate,5,'gallery');link(gate,gallery(n,x),5,'gallery');
    locked(from,gate,key,key==='release'?'封鎖中。西階段を上がり、屋上の非常解錠レバーを探す。':'外廊下側にかんぬきが掛かっている。屋上の解錠レバーは五階西側の扉につながっている。');
    if(key!=='release')controls[gate]=[gate,'かんぬき','こちら側からなら、かんぬきを抜いて共用廊下へ通れる。','共用廊下と外廊下を行き来できるようになった。'];
  }
  if(n>1){
    const x=n%2?13:5;
    link(gallery(n,x),gallery(n-1,x),24,'fire');
  }
}
put('mail',7,floorY(1)+1);put('roof',1,floorY(5)-1);
grounds.forEach((row,j)=>row.forEach((id,i)=>put(id,7+i,52+j)));
link('south1_13','bin',18,'hatch');
locked('south1_13','bin','hatch','天窓の点検口は内側から留めてある。五階西側から南外廊下をたどろう。');
locked('south4_10','south4_9','valve','破裂した管から水が噴き出している。赤い管は四階の東端へ続く。');
locked('south2_10','south2_9','power','防火戸が下りている。非常電源の配線が三階の東端まで続いている。');
export const upgradeSave=raw=>{
  if(!raw.week||raw.week.grid!==undefined)return raw;
  const {x,y,facing}=raw.location,id=legacy.get(x+','+y);
  if(!id)throw Error('団地の旧座標に対応する地点がありません');
  return {...raw,location:position(id,facing),seen:[],week:{...raw.week,grid:1,walked:[id]}};
};
export const publicIds=ids.filter(id=>!sites[id].home);
export const lookup=new Map(ids.map(id=>[sites[id].x+','+sites[id].y,id]));
export function placeOf({x,y}){return lookup.get(x+','+y);}
export function position(id,facing='east'){const {x,y}=sites[id];return {x,y,facing};}
export function direction(a,b){
  const {x,y}=sites[a],other=sites[b];
  if(a===other.home)return 'north';
  if(b===sites[a].home)return 'south';
  if(a.startsWith('car')&&b.startsWith('car'))return null;
  const via=edges[a].find(e=>e.to===b)?.via;
  if(via==='hatch')return a==='bin'?'north':'south';
  if(via==='exit')return sites[a].level?'south':'north';
  return x===other.x?(other.y<y?'north':'south'):(other.x<x?'west':'east');
}
export function adjacent(id,face){
  return edges[id].find(e=>direction(id,e.to)===face)?.to;
}
const cache=new Map();
export function route(from,to,stairsOnly=false){
  if(!sites[from]||!sites[to])throw Error('不明な場所 '+from+' '+to);
  const key=[from,to,stairsOnly].join('/');
  if(cache.has(key))return cache.get(key);
  const pending=new Map([[from,0]]),best={[from]:0},prior={};
  while(pending.size){
    let at;
    for(const id of pending.keys())if(!at||best[id]<best[at])at=id;
    pending.delete(at);
    if(at===to)break;
    for(const step of edges[at]){
      if(stairsOnly&&step.via==='lift')continue;
      if(!sites[from].service&&!sites[to].service&&sites[step.to].service)continue;
      if(step.via==='door'&&sites[step.to].home&&sites[to].home!==at)continue;
      const dist=best[at]+step.seconds;
      if(dist<(best[step.to]??Infinity)){
        prior[step.to]={from:at,...step};best[step.to]=dist;pending.set(step.to,dist);
      }
    }
  }
  const steps=[];
  for(let a=to;a!==from;a=prior[a].from)steps.unshift(prior[a]);
  const path={steps,seconds:best[to]};
  cache.set(key,path);return path;
}
export function build(base){
  const tiles=Array.from({length:58},(_,y)=>Array.from({length:19},(_,x)=>lookup.has(x+','+y)?'.':'#').join(''));
  const zones=ids.map(id=>{const {name,x,y}=sites[id];return {name,rect:[x,y,1,1]};});
  return {schemaVersion:1,id:'hibari_week',name:'ひばり団地',tiles,zones,start:position('c52','east'),targets:[],
    flags:Object.fromEntries('started blocked drug glass portrait loop visitor pair bell water album track dock finished'.split(' ').map(k=>[k,false])),
    items:[
      {...base.items[0],back:'七つの小窓の下に、細い針が二本。箱には針金の取っ手が付いている。'},
      base.items[1],base.items.find(i=>i.id==='watch'),
      {id:'film',name:'防犯映像',flag:'glass',icon:'photo',text:'天窓の下に二人。引き戸の外へ、二本の細い筋が伸びている。',back:'同じ顔の二人。壁の「資源」の文字は正しい向き。落ちた人の月は右耳。'},
      {id:'portrait',name:'家族写真',flag:'portrait',icon:'portrait',text:'ひばり理容の看板と澪。裏に、梓さんが書いた日付がある。',back:'澪が片耳だけに穴を開けた日の記念写真。看板の文字は正しい向き。'},
      {id:'album',name:'集合写真',flag:'album',icon:'photo',text:'日曜の集会所。最後列の椅子がひとつ空いている。',back:'「撮影　五〇二号室。次は澪も一緒に」　絹さんの字だ。'},
      {id:'can',name:'じょうろ',flag:'water',icon:'can',text:'共同菜園の隅にあった、水の入ったじょうろ。',back:'「芝にまくときは高く持ち上げて」と持ち手に油性ペンで書いてある。'},
      {id:'bell',name:'真鍮の鈴',flag:'bell',icon:'bell',text:'佐久間さんがペットの首輪に付ける小さなクリップ式の鈴。何かが動けば音がする。',back:'輪っかにばねが付いている。何度でも留め直せる。'}
    ]};
}
