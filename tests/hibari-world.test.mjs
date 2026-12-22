import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {restoreState} from '../src/core/validation.js';
import {build,sites,position} from '../src/works/hibari/plan.js';
import {DAY,WEEK,DOSE,tables,morning,personAt,crossings} from '../src/works/hibari/schedule.js';
import {Week,restore} from '../src/works/hibari/engine.js';
import {events,skipped,worldAt,trace} from '../src/works/hibari/traces.js';
import {effects} from '../src/works/hibari/effects.js';
import {timeline} from '../src/works/hibari/timeline.js';
import {puzzles,clues} from '../src/works/hibari/deductions.js';

const data=build(JSON.parse(fs.readFileSync(new URL('../data/danchi.json',import.meta.url))));
const load=raw=>restore(restoreState(data,JSON.stringify(raw)),raw);
const at=(d,h,m=0,s=0)=>d*DAY+h*3600+m*60+s;
const start=()=>{
  const e=new Week(data);e.begin('bin',1000);e.travel('r502_work');e.take();return e;
};
function visit(e,place,time){
  e.panel=null;e.state.location=position(place);e.s.time=time;
}
function snapshot(t){
  const {objects,fixtures,marks,location}=worldAt(t);
  return {objects,fixtures,marks,positions:Object.keys(objects).map(location)};
}

test('All residents affect the week. Every event boundary and expiration is reversible and periodic',()=>{
  assert.deepEqual(skipped,[]);
  assert.equal(new Set(events.map(n=>n.id)).size,12);
  const instants=new Set([0,WEEK-1]);
  for(const {time} of events){
    instants.add(time);instants.add(time-1);
    for(const mark of Object.values(worldAt(time).marks))instants.add(mark.until);
  }
  for(const t of [...instants].reverse()){
    const before=snapshot(t);
    assert.deepEqual(snapshot(t+WEEK),before);
    assert.deepEqual(snapshot(t-WEEK),before);
    const w=worldAt(t);
    for(const [id,v] of Object.entries(w.objects)){
      assert(Object.isFrozen(v));
      if(v.stage==='spent'){assert.equal(w.location(id),null);continue;}
      assert.notEqual(v.at==null,v.carrier==null,id);
      if(v.carrier!=null){
        const n=personAt(v.carrier,t);
        assert.equal(w.location(id),n.away?null:n.place);
      }else assert(sites[v.at],id);
    }
  }
});

test('The frame, borrowed bike and wheel separate, travel with the carrier and rejoin only on the test ride',()=>{
  const give=at(0,17,10),back=at(1,16,50);
  assert.equal(worldAt(give-1).objects.wheel.carrier,3);
  const wheel=worldAt(give).objects.wheel;
  assert.equal(wheel.at,'shop');assert.equal(wheel.owner,3);assert.equal(wheel.keeper,5);
  assert.equal(worldAt(give).objects.loan.owner,5);
  assert.equal(worldAt(give).objects.loan.carrier,3);
  assert.equal(worldAt(at(0,18,10)).objects.wheel.stage,'patched');
  const early=worldAt(at(1,6));
  assert.equal(early.location('loan'),'bike');assert.equal(early.location('frame'),'bike');
  assert.match(trace('bike',at(1,6)),/前輪を外した/);
  assert.equal(worldAt(back-1).objects.wheel.stage,'fixed');
  assert.equal(worldAt(back).objects.wheel.carrier,3);
  assert.equal(worldAt(back).location('loan'),'shop');
  assert.equal(worldAt(at(1,18)).location('wheel'),'bike');
  assert.equal(worldAt(at(1,18)).objects.wheel.stage,'mounted');
  assert.doesNotMatch(trace('bike',at(1,19)),/前輪を外した/);
  const expiry=worldAt(at(1,18)).marks.circles.until;
  assert(worldAt(expiry-1).marks.circles);assert(!worldAt(expiry).marks.circles);
  assert(worldAt(expiry).marks.fork);
});

test('Changing an appointment shifts its effects, a missed encounter produces neither handover nor downstream evidence',()=>{
  const edited=structuredClone(tables);
  const drop=edited[3].find(n=>n.effect==='drop'),old=drop.start;
  drop.start+=83;drop.act='作業台へ運ぶ';
  const changed=timeline(edited,effects);
  assert.deepEqual(changed.skipped,[]);
  assert(!changed.worldAt(old+82).marks.docket);
  assert.equal(changed.worldAt(old+83).marks.docket.since,old+83);
  const visit=edited[5].find(n=>n.effect==='accept');
  visit.end=drop.start;
  const missed=timeline(edited,effects);
  assert(missed.skipped.includes('drop 相手不在'));
  assert(!missed.worldAt(WEEK-1).marks.docket);
  assert(!missed.worldAt(WEEK-1).marks.fork);
  assert.equal(missed.worldAt(at(1,8)).objects.loan.stage,'free');
  const transfer=edited[7].find(n=>n.effect==='buy');transfer.at='park';
  const lost=timeline(edited,effects).worldAt(at(1,12));
  assert.equal(lost.objects.cream.stage,'held');assert(!lost.marks.carbon&&!lost.marks.wrapper);
  const noFruit=edited[4].find(n=>n.effect==='give');noFruit.effect=undefined;
  const sunday=timeline(edited,effects).worldAt(WEEK-1);
  assert(!sunday.objects.rolls&&!sunday.marks.crumb);
  assert.notEqual(sunday.fixtures.bakery.state,'sold');
});

test('One copy per real delivery, no midnight disappearance, only delivered issues are bundled',()=>{
  for(let d=0;d<7;d++){
    const id='paper'+d,t=tables[3].filter(n=>n.effect==='post')[d].start;
    assert.equal(worldAt(t-1).objects[id].stage,'bag');
    assert.equal(worldAt(t).objects[id].stage,'box');
    assert.equal(worldAt(t).location(id),'r504');
    assert.equal(worldAt(t).objects[id].owner,'文庫');
    assert(worldAt(morning(d)).marks.tracks);assert(!worldAt(morning(d)+600).marks.tracks);
  }
  assert.match(trace('r504',at(1,0)),/1部/);
  assert.match(trace('r504',at(2,9,9,59)),/3部/);
  assert.match(trace('r504',at(2,9,10)),/空っぽ/);
  assert.equal(worldAt(at(2,9,10)).objects.paper1.carrier,1);
  const end=worldAt(WEEK-1);
  assert.equal(Object.values(end.objects).filter(v=>v.stage==='bound').length,3);
  assert.equal(Object.values(end.objects).filter(v=>v.stage==='box').length,4);
  assert(!worldAt(WEEK).objects.paper0);
  const edited=structuredClone(tables);
  edited[3].find(n=>n.effect==='post').start+=97;
  const delayed=timeline(edited,effects).worldAt(morning(0)+720);
  assert.equal(delayed.objects.paper0.stage,'bag');
});

test('Counter sales, consumption, crops and market preparation leave distinct evidence',()=>{
  for(const [kind,d,h,m,h2,m2] of [['cream',1,8,50,9,20],['bean',5,9,0,9,40]]){
    const buy=at(d,h,m),eat=at(d,h2,m2);
    assert.equal(worldAt(buy-1).objects[kind].stage,'held');
    assert.equal(worldAt(buy).objects[kind].owner,7);
    assert.equal(worldAt(eat-1).objects[kind].carrier,7);
    assert.equal(worldAt(eat).objects[kind].stage,'spent');
    assert(!worldAt(eat).location(kind));
  }
  assert(!worldAt(at(1,9,19,59)).marks.wrapper);assert(worldAt(at(1,9,20)).marks.wrapper);
  assert.equal(worldAt(at(0,6)).objects.fruit.carrier,4);
  assert.equal(worldAt(at(0,7,10)).objects.fruit.owner,6);
  assert.equal(worldAt(at(3,1)).objects.fruit.stage,'preserved');
  assert.equal(worldAt(at(6,4)).objects.fruit.stage,'spent');
  assert.equal(worldAt(at(6,4)).objects.rolls.from,'fruit');
  assert.equal(worldAt(at(6,8,30)).location('rolls'),'court');
  assert(!worldAt(at(6,9)).marks.crumb);
  const sold=worldAt(at(6,13));
  assert.equal(sold.objects.rolls.stage,'spent');assert(sold.marks.crumb);
  assert.equal(sold.fixtures.bakery.state,'sold');
});

test('Timed doors, bath business, private service, sprinkling and projector are tied to work spans',()=>{
  for(const [home,list] of Object.entries(crossings))for(const n of list){
    assert(worldAt(n.start).door(home));assert(worldAt(n.end-1).door(home));
  }
  for(const n of tables[1].filter(n=>n.effect==='collect')){
    assert.equal(worldAt(n.start).objects.key.carrier,1);
    assert.equal(worldAt(n.start).fixtures.gate.state,'open');
    assert.equal(worldAt(n.end).fixtures.gate.state,'locked');
  }
  const missingKey=structuredClone(tables);
  missingKey[1].find(n=>n.effect==='key').effect=undefined;
  assert.notEqual(timeline(missingKey,effects).worldAt(at(0,7,10)).fixtures.gate?.state,'open');
  const bath=t=>worldAt(t).fixtures.bath.state;
  assert.equal(bath(at(0,14,50)),'filling');
  assert.equal(bath(at(1,22,10)),'closed');
  assert.equal(bath(at(3,17)),'holiday');
  assert.equal(bath(at(4,22,10)),'back');
  assert.equal(worldAt(at(4,22,29)).objects.water.stage,'waiting');
  assert.equal(worldAt(at(4,22,30)).objects.water.stage,'used');
  assert(worldAt(at(4,23,31)).marks.rim);
  assert.equal(worldAt(at(5,17,19)).objects.belt.carrier,5);
  assert.equal(worldAt(at(5,17,20)).location('belt'),'hall');
  assert.equal(worldAt(at(6,18,29,59)).fixtures.projector.state,'loaded');
  assert.equal(worldAt(at(6,18,30)).fixtures.projector.state,'running');
  assert.equal(worldAt(at(6,20,10)).fixtures.projector.state,'off');
  const noBelt=structuredClone(tables);noBelt[5].find(n=>n.effect==='fit').effect=undefined;
  assert.notEqual(timeline(noBelt,effects).worldAt(at(6,19)).fixtures.projector.state,'running');
  const spray=tables[0].find(n=>n.effect==='spray');
  assert.equal(worldAt(spray.start).fixtures.hose.state,'on');assert(worldAt(spray.end).marks.lawn);
});

test('All six deductions work after the events in either order. No remote, premature or wrong proof',()=>{
  for(const reverse of [true,false]){
    const e=start();
    assert(!e.recordClue('fork'));assert(!e.deduce(['fork','docket'],1));
    for(const p of puzzles){
      const pair=reverse?[...p.pair].reverse():p.pair;
      for(const key of pair){
        const time=worldAt(WEEK-1).marks[key].since;
        visit(e,clues[key][0],time-1);assert(!e.recordClue(key));
        visit(e,'office',time+1);assert(!e.recordClue(key));
        visit(e,clues[key][0],WEEK-2);assert(e.recordClue(key));
        e.elapse(1);assert(e.recordClue(key));assert.equal(e.s.found[key],WEEK-2);
      }
      assert(!e.deduce([pair[0],pair[0]],p.answer));
      assert(!e.deduce(pair,(p.answer+1)%3));
      assert(e.deduce(pair,p.answer));assert(e.deduce(pair,p.answer));
    }
    assert(!e.matchClues(['fork','rim']));
    assert.equal(e.s.solved.length,6);assert.equal(Object.keys(e.s.found).length,12);
    assert.equal(e.s.notes.length,0);assert(e.s.threads.every(n=>!n));
    e.elapse(1);e.panel=null;e.dose();e.jump(0,0,0,1);e.panel=null;
    assert.equal(e.s.left,DOSE);assert(!e.environment.marks.fork);
    assert.equal(load(e.state).week.solved.length,6);
    assert(!('objects' in e.s));
  }
});

test('World is the same after skipping, repeated seeks, a reload and offline time. Legacy diaries upgrade safely',()=>{
  const e=start();e.elapse(WEEK-e.s.time);e.panel=null;
  const legacy=structuredClone(e.state);delete legacy.week.solved;delete legacy.week.found;
  e.state=load(legacy);assert.deepEqual(e.s.found,{});assert.deepEqual(e.s.solved,[]);
  for(const d of [6,0,5,1,0,2,6,1]){
    e.jump(d,8,50,0);e.panel=null;
    const expected=worldAt(at(d,8,50));
    assert.deepEqual(e.environment.objects,expected.objects);assert.deepEqual(e.environment.marks,expected.marks);
    e.state=load(e.state);e.sync(e.s.saved+60000);
    assert.deepEqual(e.environment.objects,worldAt(at(d,9,20)).objects);
  }
  for(const bad of [{found:{bad:0}},{found:{fork:WEEK}},{found:null},{solved:['wheel']},{solved:['bogus']}])
    assert.throws(()=>load({...e.state,week:{...e.s,...bad}}));
});

test('One walkable first week suffices for all six mysteries without a single meeting or clock jump',()=>{
  const e=start();
  function wait(t){assert(t>=e.s.time);e.elapse(t-e.s.time);assert(!e.panel);}
  function find(k){
    const place=clues[k][0];
    assert(e.travel(place),place);
    assert(e.recordClue(k),k);
  }
  function enter(home){
    assert(e.travel(home));assert(e.nextOpening());assert(e.dose());
    assert(e.travel(home+'_in'));
  }
  wait(at(1,10));
  for(const k of ['fork','docket','carbon','stem'])find(k);
  enter('r402');find('wrapper');assert(e.travel('r402'));
  wait(at(2,9,30));find('spring');
  enter('r504');find('knot');assert(e.travel('r504'));
  wait(at(5,10));find('rim');find('roster');
  wait(at(6,12));find('strip');find('splice');find('crumb');
  for(const p of puzzles)assert(e.deduce(p.pair,p.answer));
  assert.equal(e.s.solved.length,6);assert.equal(e.s.pass,0);
  assert.equal(e.s.alerts,0);assert(e.s.threads.every(n=>!n));
});
