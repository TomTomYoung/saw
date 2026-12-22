import {route,sites} from './plan.js';
import {people,calendars,delivery} from './lives.js';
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
      const [,h,m,pos,act]=token.match(/^(\d\d)(\d\d)([@!a-z0-9]+)(.+)$/u)??[];
      const at=pos==='@'?people[id].home:pos==='!'?'bus':pos;
      if(!sites[at]||!act||h>=24||m>=60)throw Error('予定の書式 '+token);
      appointments.push({start:d*DAY+h*3600+m*60,at,act,private:pos==='@',away:pos==='!'});
    }
  });
  const spans=[];
  for(const [j,stop] of appointments.entries()){
    const next=appointments[j+1]??{...appointments[0],start:WEEK};
    const walk=route(stop.at,next.at,id===3||id===9&&next.at==='roof');
    let start=next.start-walk.seconds;
    if(start<=stop.start)throw Error(people[id].name+' '+stop.act+' → '+next.act+' の移動が間に合いません');
    spans.push({...stop,end:start,to:stop.at});
    for(const edge of walk.steps){
      const end=start+edge.seconds;
      spans.push({at:edge.from,to:edge.to,start,end,act:edge.via==='lift'?'エレベーターで移動':edge.via==='stairs'?'階段を歩く':'歩いている',moving:true});
      start=end;
    }
  }
  return spans;
}
export const tables=people.map((_,i)=>compile(i));
export function personAt(id,seconds){
  const clock=((seconds%WEEK)+WEEK)%WEEK,table=tables[id];
  let l=0,r=table.length;
  while(l+1<r){const mid=(l+r)>>1;if(table[mid].start>clock)r=mid;else l=mid;}
  const v=table[l],progress=(clock-v.start)/(v.end-v.start);
  return {...v,id,index:l,progress,place:progress<.5?v.at:v.to};
}
export const visible=n=>!n.private&&!n.away;
export const crowd=sec=>people.map(p=>personAt(p.id,sec)).filter(visible);
export function arrival(time,at){
  let best=Infinity;
  for(const table of tables)for(const s of table){
    if(!s.moving&&visible(s)&&s.at===at){
      const delta=s.start>time?s.start-time:WEEK-time+s.start;
      if(delta<best)best=delta;
    }
  }
  return best;
}
export const morning=d=>d*DAY+delivery[d]*60;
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
