import {tables} from './schedule.js';
import {people} from './lives.js';
import {effects} from './effects.js';
import {timeline} from './timeline.js';

export const {worldAt,events,skipped}=timeline(tables,effects);

// Only expose what can be seen here. The diary stores discoveries, never this projection.
export function surroundings(place,world){
  const {objects,fixtures,marks,location}=world;
  const lines=[],evidence=[],hands=new Map();
  for(const v of Object.values(fixtures))if(v.at===place&&v.text)lines.push(v.text);
  for(const [key,item] of Object.entries(objects)){
    if(item.stage==='spent')continue;
    if(item.at===place&&item.text)lines.push(item.text);
    if(item.carrier!=null&&location(key)===place){
      if(!hands.has(item.carrier))hands.set(item.carrier,[]);
      hands.get(item.carrier).push(item.label);
    }
  }
  for(const [id,items] of hands)lines.push(people[id].name+'が持っているのは、'+items.join('と')+'。');
  for(const v of Object.values(marks))if(v.at===place){
    if(v.clue)evidence.push(v.clue);
    else lines.push(v.text);
  }
  if(place==='r504'){
    const stack=Object.values(objects).filter(v=>v.stage==='box');
    lines.push(stack.length?'新聞受けに'+stack.length+'部。'+stack.at(-1).label+'の角がのぞく。脇には配達袋の赤い糸。':'新聞受けは空っぽ。中で小さなばねが光っている。');
  }
  if(place==='hall'&&fixtures.projector.state==='running'&&fixtures.music8?.state==='ready'&&fixtures.music9?.state==='ready')
    lines.push('ピアノと弓の四拍。下駄の音のところで客席がどっと笑った。');
  if(place==='garage')lines.push('作業場の壁に配達袋のフック。赤い塗装が剥がれて、新聞店の名前がかすれている。');
  return {text:lines.join('\n'),evidence};
}
export const trace=(place,time)=>surroundings(place,worldAt(time)).text;
