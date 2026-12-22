import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Estate,restore} from '../src/works/danchi/engine.js';
import {DAY,WEEK,DOSE,crowd,hull,route,split,stamp,touches} from '../src/works/danchi/schedule.js';
import {restoreState} from '../src/core/validation.js';

const world=JSON.parse(fs.readFileSync(new URL('../data/danchi.json',import.meta.url)));
const load=raw=>restore(restoreState(world,JSON.stringify(raw)),raw);
function start(site=4){
  const e=new Estate(world);
  assert(!e.take());assert(!e.dose());
  assert(e.begin(1000));assert(e.travel(site));assert(e.turnBack());assert(!e.take());
  assert(e.travel(0));assert(e.take());assert(!e.take());return e;
}
function repeat(e){
  e.elapse(WEEK-e.s.time);assert.equal(e.panel,'loop');e.panel=null;
  assert.equal(e.place,0);assert(e.f.loop);assert.equal(e.s.lap,2);
}
test('estate time runs during inspection, movement, waiting and reload, but not twice after a system clock correction',()=>{
  const e=start(1),t=e.s.time;
  assert.equal(t,240);assert(e.dose());assert(!e.dose());
  e.inspect(true);e.sync(11000);assert.equal(e.s.left,DOSE-600);
  const next=new Estate(world);next.state=load(e.snapshot());
  next.sync(31000);assert.equal(next.s.left,900);
  next.sync(21000);next.sync(31000);assert.equal(next.s.left,900);
  assert(next.move('back'));assert.equal(next.s.left,840);
  next.elapse(839);assert(next.unseen);next.elapse(1);assert(!next.unseen);
  assert(next.dose());next.s.speed=5;next.sync(40000);assert(!next.unseen);
});
test('each of the 10080 minutes repeats weekly, motion crosses shared edges and duty windows have exact boundaries',()=>{
  const e=start(),walks=new Set();
  for(let t=0;t<WEEK;t+=60){
    const persons=crowd(world,t);
    assert.deepEqual(persons,crowd(world,t+WEEK));
    assert.equal(new Set(persons.map(p=>p.id)).size,persons.length);
    for(const p of persons)if(p.at!==p.to){
      assert.equal(route(world,p.at,p.to).length,2);walks.add(p.id);
    }
  }
  assert.equal(walks.size,4);
  for(const [at,days,from,to] of [[1,[2,5],1020,1080],[4,[0,3],420,480],[6,[4],1000,1018]]){
    for(let d=0;d<7;d++)for(const sec of [from*60-1,from*60,to*60-1,to*60]){
      e.s.time=d*DAY+sec;
      assert.equal(e.openAt(at),days.includes(d)&&sec>=from*60&&sec<to*60);
    }
  }
});
test('one week, exact jumps, repeated weeks and restricted locations',()=>{
  const e=start();
  assert.deepEqual(split(WEEK-1),{d:6,t:86399});assert.equal(stamp(WEEK),'月曜 00:00:00');
  assert(!e.jump(0,0,0,0));assert(e.travel(6));assert.equal(e.access(),'early');
  e.elapse(WEEK-e.s.time-1);assert(!e.f.loop);assert(e.dose());
  repeat(e);assert.equal(e.s.left,DOSE-1);assert(e.travel(1));
  const left=e.s.left;
  for(const t of [[7,1,2,3],[-1,1,2,3],[1,24,0,0],[1,1,60,0],[1,1,0,.1]])assert(!e.jump(...t));
  assert(e.jump(2,17,48,53));assert.equal(e.panel,'visitor');e.panel=null;
  assert.equal(e.place,1);assert.equal(e.s.left,left);assert.equal(stamp(e.s.time),'水曜 17:48:53');
  assert.equal(e.collect(4),'away');assert.equal(e.collect(1),'portrait');
  e.jump(0,0,0,0);assert.equal(e.panel,null);assert.equal(e.s.left,left);
  e.elapse(2*WEEK+40);assert.equal(e.s.lap,4);assert.equal(e.s.time,40);
  assert.equal(e.panel,'again');assert(e.f.portrait);assert(!e.unseen);
});
test('the first week is playable without jumping and neither evidence is enough on its own',()=>{
  const e=start(4);assert(e.travel(4));assert.equal(e.collect(4),'locked');
  e.elapse(7*3600-e.s.time);assert.equal(e.collect(4),'seen');
  assert(e.dose());e.elapse(DOSE);assert.equal(e.collect(4),'seen');
  assert(e.dose());assert.equal(e.collect(4),'glass');assert(!e.identify('left'));
  e.travel(1);e.elapse(2*DAY+17*3600-e.s.time);
  assert(!e.unseen);assert(e.dose());assert.equal(e.collect(1),'portrait');
  assert(e.identify('left'));assert(!e.finish(1));repeat(e);assert(e.f.solved);
});
test('all orders of the three locations and both endings work, including a miss in the spray',()=>{
  const locations={4:[3,7,11,59],1:[5,17,10,28],6:[4,16,41,5]};
  for(const order of ['146','164','416','461','614','641'])for(const choice of [1,2]){
    const e=start(choice===1?4:1);repeat(e);assert(e.dose());
    for(const at of [...order].map(Number)){
      assert(e.travel(at));assert(e.jump(...locations[at]));e.panel=null;
      if(at===6){assert.equal(e.collect(6,101,232),'miss');assert(!e.f.hatch);}
      assert.equal(e.collect(at,hull.x,hull.y),({1:'portrait',4:'glass',6:'hatch'})[at]);
      assert.deepEqual(load(e.snapshot()),e.snapshot());
    }
    assert(!e.identify('right'));assert(!e.finish(choice));assert(e.identify('left'));
    assert(e.travel(6));assert(e.finish(choice));assert(!e.move('forward'));assert(!e.dose());
    assert(!e.jump(0,0,0,0));assert(!e.finish(choice));
    const snap=e.snapshot();e.sync(1e9);assert.deepEqual(load(snap),e.snapshot());
    assert.equal(snap.estate.ending,choice);
  }
  assert(!touches(undefined,undefined));
});
test('reloading rejects invalid timers and impossible progress',()=>{
  const e=start(),snap=e.snapshot();
  for(const bad of [{left:-1},{left:DOSE+1},{time:WEEK},{lap:2},{speed:0},{ending:1},{witnesses:[4,0,0,0]}]){
    assert.throws(()=>load({...snap,estate:{...snap.estate,...bad}}));
  }
  for(const flag of ['solved','visitor','loop','hatch'])assert.throws(()=>load({...snap,flags:{...snap.flags,[flag]:true}}));
});
