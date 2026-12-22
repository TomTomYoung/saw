import {addr} from './homes.js';
import {sleeping,expandDay,part} from './routines.js';
import {route,sites} from './plan.js';
import {people,calendars} from './lives.js';
export const DAY=86400,WEEK=DAY*7,DOSE=2700,days=Array.from('月火水木金土日');
export const pad=v=>String(v).padStart(2,'0');
export const split=seconds=>{const n=Math.floor((seconds%WEEK+WEEK)%WEEK);return {d:Math.floor(n/DAY),t:n%DAY};};
export function stamp(seconds,brief=false){
  const {d,t}=split(seconds);
  return days[d]+'曜 '+pad(Math.floor(t/3600))+':'+pad(Math.floor(t/60)%60)+(brief?'':':'+pad(t%60));
}
function compile(id){
  const appointments=[];
  calendars[id].forEach((row,d)=>{
    for(const token of row.split(' ')){
      const [line,effect,...extra]=token.split('#');
      if(extra.length||effect!==undefined&&!/^[a-z][a-zA-Z]*$/.test(effect))throw Error('生活動作の書式 '+token);
      const [,h,m,pos,act]=line.match(/^(\d\d)(\d\d)([@!a-z0-9_]+)(.+)$/u)??[];
      const at=pos==='@'?addr(people[id].home,part(act)):pos==='!'?'bus':pos;
      if(!sites[at]||!act||h>=24||m>=60)throw Error('予定の書式 '+token);
      appointments.push({start:d*DAY+h*3600+m*60,at,act,effect,private:!!sites[at].home,away:pos==='!'});
    }
  });
  const spans=[],expanded=[];
  const trip=(a,b)=>route(a.at,b.at,id===3||id===9&&b.at==='roof');
  for(const [j,stop] of appointments.entries()){
    const next=appointments[j+1]??{...appointments[0],start:WEEK};
    const budget=Math.floor((next.start-stop.start-trip(stop,next).seconds)/60);
    expanded.push(stop,...expandDay(id,people[id].home,stop,next,budget));
  }
  const anchored=[];
  for(const [j,stop] of expanded.entries()){
    const prev=expanded[j-1];
    if(prev&&!prev.private&&stop.private&&sites[stop.at].home===people[id].home){
      const spare=stop.start-prev.start-trip(prev,stop).seconds;
      if(spare>12*60)anchored.push(
        {start:stop.start-315,at:addr(people[id].home,'in'),act:'靴を脱ぐ',private:true},
        {start:stop.start-200,at:addr(people[id].home,'wash'),act:'手を洗う',private:true});
    }
    anchored.push(stop);
  }
  for(const [j,stop] of anchored.entries()){
    const next=anchored[j+1]??{...anchored[0],start:WEEK};
    const walk=trip(stop,next);
    let start=next.start-walk.seconds;
    if(start<=stop.start)throw Error(people[id].name+' '+stop.act+' → '+next.act+' の移動が間に合いません');
    spans.push({...stop,end:start,to:stop.at});
    for(const edge of walk.steps){
      const end=start+edge.seconds;
      const door=edge.via==='door'?(sites[edge.to].home||sites[edge.from].home):null;
      spans.push({at:edge.from,to:edge.to,start,end,door,entering:!!sites[edge.to].home&&!!door,
        private:edge.via==='indoors',act:door?(sites[edge.to].home?'鍵を開けて入る':'ドアを開けて出る'):edge.via==='lift'?'エレベーターで移動':edge.via==='stairs'?'階段を歩く':'歩いている',moving:true});
      start=end;
    }
  }
  return spans;
}
export const tables=people.map((_,i)=>compile(i));
// The same timed crossing drives the actor, the door, and the stakeout.
export function compileCrossings(tables){
  const crossings={};
  for(const [id,tab] of tables.entries())for(const row of tab)if(row.door){
    (crossings[row.door]??=[]).push({...row,id});
  }
  // When airing the salon, Azusa deliberately wedges the door open.
  for(const [i,n] of tables[2].entries())if(n.act==='換気'){
    const exit=tables[2].slice(i+1).find(v=>v.door==='r503');
    crossings.r503.push({door:'r503',id:2,start:tables[2].slice(0,i).findLast(r=>r.door==='r503').end,end:exit.start,held:true});
  }
  for(const list of Object.values(crossings))list.sort((a,b)=>a.start-b.start);
  return crossings;
}
export const crossings=compileCrossings(tables);
export const openAt=(home,time,source=crossings)=>source[home]?.find(n=>n.start<=time&&time<n.end);
export const nextDoor=(home,time)=>crossings[home]?.find(n=>n.start>time&&!n.held);
export function caught(at,from,until){
  const home=sites[at]?.home;if(!home||home==='r502')return;
  for(const [id,table] of tables.entries()){
    for(const r of table){
      if(r.start>until)break;
      if(r.end<=from||sleeping(r.act))continue;
      if(r.door){
        if(r.entering&&r.to===at)return people[id];
        continue;
      }
      const half=(r.end+r.start)/2;
      if((r.at===at&&(!r.moving||half>from))||(r.to===at&&half<=until))return people[id];
    }
  }
}
export function personAt(id,seconds,source=tables){
  const clock=((seconds%WEEK)+WEEK)%WEEK,table=source[id];
  let l=0,r=table.length;
  while(l+1<r){const mid=(l+r)>>1;if(table[mid].start>clock)r=mid;else l=mid;}
  const v=table[l],progress=(clock-v.start)/(v.end-v.start);
  return {...v,id,index:l,progress,place:v.door||(progress<.5?v.at:v.to)};
}
export const visible=n=>!n.private&&!n.away;
export const crowd=sec=>people.map(p=>personAt(p.id,sec)).filter(visible);
export function arrival(time,at){
  let best=Infinity;
  for(const table of tables)for(const s of table){
    if(!s.moving&&!s.away&&s.at===at){
      const delta=s.start>time?s.start-time:WEEK-time+s.start;
      if(delta<best)best=delta;
    }
  }
  return best;
}
const deliveries=tables[3].filter(n=>n.effect==='lift');
export const morning=d=>deliveries[d].start;
// The courier holds the door for one delivery. A separate, invisible cart
// uses the same graph, even on days when the player never visits this building.
const round=[['l5',0],['car5',10],['l1',14],['mail',21],['entry',28],['bike',36],['tap',44],['lane',51],['bin',58],['tower',66]];
export const stops=round.map(([id])=>id);
export function cartAt(time){
  const {d}=split(time),sec=time-morning(d);
  if(sec<0||sec>=80*60)return null;
  const i=round.findLastIndex(([,m])=>m*60<=sec),[at,m]=round[i],next=round[i+1];
  const end=next?next[1]*60:80*60;
  if(next){
    const trip=route(at,next[0]);
    let start=end-trip.seconds;
    for(const step of trip.steps){
      if(sec>=start&&sec<start+step.seconds)return {d,i,at:step.from,to:step.to,moving:true};
      start+=step.seconds;
    }
  }
  return {d,i,at,start:morning(d)+m*60,end:morning(d)+end};
}
export function soundAt(time,at){
  const c=cartAt(time);if(!c)return null;
  const distance=route(at,c.at);
  return distance.steps.length>1?null:{...c,local:at===c.at,from:distance.steps[0]?.to};
}
