// Compile an observer-independent week once. A seek selects a frame, never replays
// mutations against the player's save. All intervals are [start, end).
import {DAY,WEEK,openAt,personAt,tables as weekTables,crossings,compileCrossings} from './schedule.js';
import {sites} from './plan.js';

export function timeline(tables,script){
  const doors=tables===weekTables?crossings:compileCrossings(tables);
  const byTag=new Map(),events=[],skipped=[],used=new Set();
  for(const [id,rows] of tables.entries())for(const n of rows)if(n.effect){
    if(!byTag.has(n.effect))byTag.set(n.effect,[]);
    byTag.get(n.effect).push({...n,id});
  }
  // Two-party exchanges occur at the first instant both parties are present.
  // A route stop can also trigger a drop-off without interrupting a tail.
  function on(tag,at,run,{meet,leave=false,via}={}){
    used.add(tag);
    if(meet)used.add(meet);
    for(const row of byTag.get(tag)??[]){
      if(row.at!==at||row.away||row.moving){skipped.push(tag+' 地点不一致');continue;}
      let start=row.start,end=row.end;
      if(meet){
        const other=byTag.get(meet)?.find(n=>n.id!==row.id&&!n.away&&!n.moving&&n.at===at&&n.start<end&&start<n.end);
        if(!other){skipped.push(tag+' 相手不在');continue;}
        start=Math.max(start,other.start);end=Math.min(end,other.end);
      }
      if(via){
        const leg=tables[row.id].find(n=>n.start>=end&&(n.to===via||!n.moving));
        if(!leg?.moving||leg.to!==via){skipped.push(tag+' 経路外');continue;}
        start=leg.end;
      }
      events.push({tag,at:via??at,id:row.id,time:leave?end:start,end,leave,run});
    }
  }
  const seed={objects:{},fixtures:{},marks:{}};
  script(on,seed);
  for(const tag of byTag.keys())if(!used.has(tag))throw Error('未定義の生活動作 '+tag);
  const freeze=dict=>{
    for(const v of Object.values(dict))Object.freeze(v);
    return Object.freeze(dict);
  };
  const frames=[],applied=[];
  function commit(time,{objects,fixtures,marks}){
    for(const [key,v] of Object.entries(objects)){
      const placed=v.at!=null,held=v.carrier!=null;
      if((v.stage==='spent'?placed||held:placed===held)||placed&&!sites[v.at]||held&&!tables[v.carrier])
        throw Error('物品の所在が不正です '+key);
    }
    for(const v of [...Object.values(fixtures),...Object.values(marks)])
      if(!sites[v.at])throw Error('設備・痕跡の地点が不正です '+v.at);
    frames.push(Object.freeze({time,objects:freeze(objects),fixtures:freeze(fixtures),marks:freeze(marks)}));
  }
  commit(0,seed);
  // Exit actions precede the next arrival at the same second.
  events.sort((a,b)=>a.time-b.time||Number(b.leave)-Number(a.leave));
  const unmet=Symbol('precondition');
  for(const event of events){
    const {time,at,tag}=event,prev=frames.at(-1);
    const objects={...prev.objects},fixtures={...prev.fixtures},marks={...prev.marks};
    function require(ok){if(!ok)throw unmet;}
    function item(id,stage){
      const v=objects[id];
      require(v&&v.stage!=='spent'&&(!stage||v.stage===stage));
      return v;
    }
    function make(id,label,owner,stage,location,extra={}){
      require(!objects[id]);
      objects[id]={label,owner,stage,...location,...extra,changed:time};
    }
    function change(id,stage,patch){
      const old=item(id,stage);
      objects[id]={...old,...patch,changed:time};
    }
    function spend(id,stage){
      change(id,stage,{stage:'spent',at:null,carrier:null,keeper:null,text:''});
    }
    function set(key,state,text='',place=at){
      fixtures[key]={at:place,state,text,since:time};
    }
    function mark(key,text,until=WEEK,place=at,clue=null){
      marks[key]={at:place,text,clue,since:time,until:Math.min(WEEK,until)};
    }
    try{
      event.run({...event,day:Math.floor(time/DAY),objects,fixtures,require,item,make,change,spend,set,mark,
        erase:key=>delete marks[key]});
      commit(time,{objects,fixtures,marks});
      applied.push({time,tag,id:event.id,at});
    }catch(error){
      if(error!==unmet)throw error;
      // Discard the entire exchange, including any dependent traces.
      skipped.push(tag+' 前提未成立');
    }
  }
  function worldAt(seconds){
    const t=(seconds%WEEK+WEEK)%WEEK;
    let l=0,r=frames.length;
    while(l+1<r){const m=(l+r)>>1;if(frames[m].time<=t)l=m;else r=m;}
    const {objects,fixtures,marks}=frames[l];
    return Object.freeze({objects,fixtures,marks:Object.freeze(Object.fromEntries(Object.entries(marks).filter(([,v])=>t<v.until))),
      door:home=>openAt(home,t,doors),
      location:id=>{
        const v=objects[id];
        if(!v||v.stage==='spent')return null;
        if(v.carrier==null)return v.at;
        const n=personAt(v.carrier,t,tables);
        return n.away?null:n.place;
      }});
  }
  return {worldAt,skipped,events:applied};
}
