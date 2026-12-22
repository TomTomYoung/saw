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
link('mail','entry');link('w1','path',25,'exit');link('e1','bike',25,'exit');
export const publicIds=ids.slice();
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
export const lookup=new Map(ids.map(id=>[sites[id].x+','+sites[id].y,id]));
export function placeOf({x,y}){return lookup.get(x+','+y);}
export function position(id,facing='east'){const {x,y}=sites[id];return {x,y,facing};}
export function direction(a,b){
  const {x,y}=sites[a],other=sites[b];
  if(a===other.home)return 'north';
  if(b===sites[a].home)return 'south';
  if(a.startsWith('car')&&b.startsWith('car'))return null;
  if(edges[a].find(e=>e.to===b)?.via==='exit')return sites[a].level?'south':'north';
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
  const tiles=Array.from({length:32},(_,y)=>Array.from({length:31},(_,x)=>lookup.has(x+','+y)?'.':'#').join(''));
  const zones=ids.map(id=>{const {name,x,y}=sites[id];return {name,rect:[x,y,1,1]};});
  return {schemaVersion:1,id:'hibari_week',name:'ひばり団地',tiles,zones,start:position('r502','south'),targets:[],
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
