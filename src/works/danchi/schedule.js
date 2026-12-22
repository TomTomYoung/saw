export const DAY=86400,WEEK=DAY*7,DOSE=45*60;
export const days=Array.from('月火水木金土日');
export const places=['自宅','503号室','階段','中庭','ゴミ捨て場','管理室','給水塔','バス停'];
export const people=[
  {name:'戸田',title:'管理人',color:'#93d7ff'},
  {name:'フミ',title:'清掃員',color:'#ffcb62'},
  {name:'梓',title:'澪の姉',color:'#b6e6b0'},
  {name:'航',title:'新聞配達',color:'#ff9887'}
];
export const pad=n=>String(n).padStart(2,'0');
export function split(time){
  const value=Math.floor(time)%WEEK;
  return {d:Math.floor(value/DAY),t:value%DAY};
}
export function stamp(time){
  const {d,t}=split(time);
  return days[d]+'曜 '+[Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(pad).join(':');
}
export const site=(world,p)=>world.zones.findIndex(({rect:[x,y]})=>x===p.x&&y===p.y);
export function route(world,a,b){
  if(a===b)return [a];
  const pending=[[a]],seen=new Set([a]);
  for(const path of pending){
    const [x,y]=world.zones[path.at(-1)].rect;
    for(const [i,{rect:[u,v]}] of world.zones.entries()){
      if(seen.has(i)||Math.abs(x-u)+Math.abs(y-v)!==1)continue;
      const next=[...path,i];
      if(i===b)return next;
      seen.add(i);pending.push(next);
    }
  }
  throw Error('団地の通路がつながっていません');
}
// Minute of arrival, minute of departure, location, activity, and purpose.
// A resident outside the estate has no map marker. Every trip between two
// stops uses the same walkable links as the player, including the stairs.
const visit=(start,end,at,job)=>[start,end,at,job];
function agenda(id,d){
  const v=visit,weekend=d>=5,emergency=d===0;
  if(id===0){
    const rows=[
      ...(emergency?[v(0,55,4,'現場の見張り'),v(65,95,5,'事情聴取')]:[]),
      v(380,410,3,'植栽の見回り'),v(420,520,5,'窓口当番'),v(535,550,4,'分別の確認'),
      v(560,585,6,'水位の点検'),v(600,720,5,'窓口当番'),v(730,770,3,'昼休み'),
      v(780,935,5,'事務仕事')
    ];
    if(d===1||d===4){
      const circuit=d===1?[3,7]:[7,3,6];
      circuit.forEach((at,i)=>rows.push(v(960+20*i,978+20*i,at,'散水')));
    }else rows.push(v(960,1010,2,'電球の点検'));
    rows.push(v(1030,1080,5,'引き継ぎ'),v(1090,1110,7,'帰りのバス待ち'));
    return rows;
  }
  if(id===1)return [
    v(369,380,7,'出勤'),v(390,407,5,'道具の準備'),
    v(420,480,[0,3].includes(d)?4:3,[0,3].includes(d)?'回収の立会い':'落ち葉掃き'),
    v(500,540,2,'階段の掃除'),v(550,570,1,'廊下の水拭き'),
    v(590,630,3,'花壇の手入れ'),v(640,655,7,'帰りのバス待ち')
  ];
  if(id===2)return [
    ...(emergency?[v(0,65,1,'警察の立会い'),v(80,95,7,'タクシー待ち')]:[]),
    v(weekend?505:455,weekend?545:480,7,'出勤前'),
    v(970,995,7,'帰宅'),v(1002,1010,3,'猫の世話'),
    ...([2,5].includes(d)?[v(1020,1080,1,'部屋の換気')]:[v(1020,1040,5,'掲示板を確認')]),
    v(1090,1100,7,'バス待ち')
  ];
  const shift=weekend?30:0;
  return [[285,300,7,'朝刊の仕分け'],[310,324,5,'管理室へ配達'],[330,338,3,'自転車を押す'],
    [342,355,2,'五階へ配達'],[358,367,1,'朝刊を配る'],[380,400,7,'配達を終える'],
    ...(d!==6?[[905,930,5,'夕刊の配達'],[944,970,3,'休憩'],[984,1000,7,'店へ戻る']]:[])
  ].map(([a,b,p,j])=>v(a+shift,b+shift,p,j));
}
const cache=new WeakMap();
function week(world){
  if(cache.has(world))return cache.get(world);
  const table=days.map((_,d)=>people.map((_,id)=>{
    const visits=agenda(id,d),spans=[];
    for(const [i,[a,b,at,job]] of visits.entries()){
      if(i){
        const [,last,from]=visits[i-1],gap=a-last;
        // Long gaps denote shifts off site, not a slow walk through a wall.
        if(gap<=35){
          const path=route(world,from,at),steps=path.length-1;
          const length=Math.min(gap,steps*2);
          if(!steps&&gap)spans.push({start:last*60,end:a*60,at,to:at,job:'ひと休み'});
          if(steps&&gap>length)spans.push({start:last*60,end:(a-length)*60,at:from,to:from,job:'移動の準備'});
          for(let j=0;j<steps;j++)spans.push({start:(a-length+j*length/steps)*60,end:(a-length+(j+1)*length/steps)*60,at:path[j],to:path[j+1],job:'移動中'});
        }
      }
      spans.push({start:a*60,end:b*60,at,to:at,job});
    }
    return spans;
  }));
  cache.set(world,table);return table;
}
export function crowd(world,time){
  const {d,t}=split(time);
  return week(world)[d].flatMap((spans,id)=>{
    const s=spans.find(v=>v.start<=t&&t<v.end);
    if(!s)return [];
    const progress=(t-s.start)/(s.end-s.start);
    return [{...s,id,progress,place:progress<.5?s.at:s.to}];
  });
}
export const present=(world,time,place,job)=>crowd(world,time).some(n=>n.place===place&&n.job===job);

// The craft is fixed relative to the grass. Water, touch and keyboard use
// the same projection in the original 800 x 400 scene.
export const hull={x:584,y:252,rx:127,ry:96};
export function touches(x,y){
  return Number.isFinite(x)&&Number.isFinite(y)&&((x-hull.x)/hull.rx)**2+((y-hull.y)/hull.ry)**2<=1;
}
