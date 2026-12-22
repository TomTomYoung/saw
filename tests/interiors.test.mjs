import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {restoreState,validateWorld} from '../src/core/validation.js';
import {people} from '../src/works/hibari/lives.js';
import {ids,publicIds,sites,edges,route,position,placeOf,build} from '../src/works/hibari/plan.js';
import {homes,rooms} from '../src/works/hibari/homes.js';
import {roomText} from '../src/works/hibari/indoors.js';
import {Week,restore} from '../src/works/hibari/engine.js';
import {DAY,WEEK,DOSE,personAt,crowd,openAt,crossings,tables} from '../src/works/hibari/schedule.js';
const world=build(JSON.parse(fs.readFileSync(new URL('../data/danchi.json',import.meta.url))));
const load=raw=>restore(restoreState(world,JSON.stringify(raw)),raw);
const start=()=>{
  const e=new Week(world);e.begin('bin',1000);e.travel('r502_work');assert(e.take());return e;
};
function place(e,at,time){
  e.panel=null;e.s.time=time;e.state.location=position(at);
}
test('Each of 20 units has a unique reachable address, a single threshold, an interior and individual objects',()=>{
  assert.deepEqual(validateWorld(world,{customScene:true}),[]);
  assert.equal(Object.keys(homes).length,20);assert.equal(new Set(ids.map(id=>placeOf(position(id)))).size,335);
  const art=new Set();
  for(const [home,unit] of Object.entries(homes)){
    const e=start();e.travel(home);
    if(home!=='r502'){
      assert(!e.travel(home+'_in'));assert(!e.travel(home+'_work'));
      assert(!e.travel(home+'_in'));assert(!e.move('forward'));
      assert(e.nextOpening(),home);assert(e.dose());
    }
    assert(e.travel(home+'_in'),home);
    const interior=rooms(home);
    assert.equal(interior.length,unit.shared?5:7);
    assert.equal(interior.flatMap(s=>edges[s.id]).filter(edge=>edge.via==='door').length,1);
    assert.equal(route(home,home+'_work').steps[0].via,'door');art.add(unit.art);
    for(const {id} of interior){
      assert(e.travel(id),id);assert.equal(e.place,id);assert(e.examine());assert(roomText(id,e.s.time),id);
      assert.equal(load(e.state).week.rooms[id],Math.floor(e.s.time));
    }
    assert(e.travel(home));assert.equal(e.flat,undefined);
  }
  assert.equal(art.size,20);
});
test('Every opening is a resident crossing the very same threshold. No entry once it shuts, even when invisible',()=>{
  let count=0;
  for(const [home,list] of Object.entries(crossings)){
    const e=start();
    for(const n of list){
      if(n.held)continue;
      const t=n.start;
      assert.equal(personAt(n.id,t).door,home);
      assert.equal(personAt(n.id,t).entering,n.entering);
      assert(openAt(home,t));place(e,home,t);
      e.s.left=0;assert(!e.travel(home+'_in'));e.dose();
      assert(e.travel(home+'_in'));assert.equal(e.s.left,DOSE-4);
      place(e,home,n.end);if(!openAt(home,n.end))assert(!e.travel(home+'_in'));
      count++;
    }
  }
  assert(count>200);
});
test('Following the courier from the shop leads to a closing door. His private activities stay inside',()=>{
  const e=start();place(e,'shop',17*3600+12*60);
  assert.equal(e.follow(3).kind,'ready');e.dose();assert.equal(e.follow(3).kind,'threshold');
  assert.equal(e.place,'r201');assert(e.door.entering);assert.equal(e.s.speed,.25);
  assert(e.travel('r201_in'));e.elapse(62);
  assert(e.here.some(n=>n.act==='靴を脱ぐ'));
  assert.equal(e.follow(3).kind,'ready');assert.equal(e.follow(3).kind,'arrived');
  assert.equal(e.place,'r201_wash');assert.equal(e.here[0].act,'手を洗う');
  assert.equal(e.follow(3).kind,'ready');assert.equal(e.follow(3).kind,'arrived');
  assert.equal(e.place,'r201_work');assert.equal(e.here[0].act,'宿題');e.observe(e.here[0],2);
  assert(!crowd(e.s.time).some(n=>n.id===3));assert(e.travel('r201'));
  assert(!e.here.some(n=>n.id===3));assert.equal(e.local.id,3);
  assert(!e.travel('r201_in'));assert(!e.travel('r201_work'));
  assert(!e.s.notes.some(n=>n.act==='宿題'&&n.at==='r201'));
});
test('A sleeping resident stays asleep. Expiry, waiting, walking into sight and waking up follow the same rule',()=>{
  const e=start();place(e,'r201_bed',22*3600);
  e.dose();e.elapse(DOSE);assert(!e.unseen);assert.equal(e.place,'r201_bed');assert.equal(e.panel,null);
  e.elapse(8*3600);assert.equal(e.panel,'caught');assert.equal(e.place,'r201');
  place(e,'r201_work',18*3600+51*60);e.s.left=10;e.sync(1500);
  assert.equal(e.panel,'caught');assert.equal(e.place,'r201');
  place(e,'r201_k',18*3600+51*60);assert(!e.travel('r201_work'));assert.equal(e.panel,'caught');
  place(e,'r201_bed',18*3600+51*60);e.s.left=3;e.elapse(10);
  assert(!e.panel);assert(e.travel('r201'));assert.equal(e.s.alerts,3);
});
test('Leaving by the same door is always possible. Waiting in an empty apartment does not stop the next arrival',()=>{
  const e=start();e.travel('r201');e.nextOpening();assert(!e.door.entering);
  e.dose();assert(e.travel('r201_in'));e.elapse(DOSE);assert(!e.panel);
  assert(!e.travel('r102_in'));assert(!e.travel('r102_work'));assert(e.travel('r201_work'));assert(e.travel('r201_in'));
  e.elapse(5*3600);assert.equal(e.panel,'caught');assert.equal(e.place,'r201');
});
test('Jumping keeps the room and remaining dose, while weekly rollover always takes the player home',()=>{
  const e=start();e.elapse(WEEK-e.s.time);e.panel=null;
  e.travel('r201');e.jump(0,4,49,0);e.panel=null;e.dose();assert(e.travel('r201_in'));
  assert(e.travel('r201_work'));const left=e.s.left;
  assert(e.jump(0,18,55,5));assert.equal(e.place,'r201_work');assert.equal(e.s.left,left);
  assert.equal(e.here[0].act,'宿題');e.examine();assert(load(e.state).week.rooms.r201_work);
  e.elapse(WEEK-e.s.time);assert.equal(e.place,'r502');assert.equal(e.panel,'again');
  assert(e.s.rooms.r201_work);
});
test('Existing v2 saves without an indoor notebook are readable, modified notebook locations are rejected',()=>{
  const e=start();e.travel('entry');delete e.s.rooms;delete e.s.alerts;
  assert.deepEqual(load(e.state).week.rooms,{});
  for(const rooms of [{r999_k:1},{r201:10},{r201_in:WEEK},[]])assert.throws(()=>load({...e.state,week:{...e.s,rooms}}));
});
test('Across all seven days residents move through private rooms and visits without public map leaks',()=>{
  for(const {id,home} of people){
    const spans=tables[id].filter(n=>n.private&&!n.moving);
    const used=new Set(spans.map(n=>n.at));
    for(const key of ['in','k','bed','work','wash','l','view'])assert(used.has(home+'_'+key),id+' '+key);
    for(let d=0;d<7;d++)assert(spans.some(n=>Math.floor(n.start/DAY)===d));
    for(const n of spans){
      assert(!crowd(n.start).some(v=>v.id===id));assert(sites[n.at].home);
      if(sites[n.at].home!==home)assert(['r503','r404','r104','r204','r304','r501','r504'].includes(sites[n.at].home));
    }
  }
  assert(!publicIds.some(id=>sites[id].home));
});
