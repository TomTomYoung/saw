import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {restoreState,validateWorld} from '../src/core/validation.js';
import {works,validateWorks} from '../src/works/index.js';
import {StationEngine,restore,limit} from '../src/works/hoshimi/station.js';
const world=JSON.parse(fs.readFileSync(new URL('../data/hoshimi.json',import.meta.url)));
const station=()=>new StationEngine(world);
const read=raw=>restore(restoreState(world,JSON.stringify(raw)),raw);
function at(x,phase=0){
  const e=station();
  e.move('strafe_left');
  assert(!e.push(3));
  const touch=id=>{
    const {point}=e.visibleTargets().find(o=>o.target.id===id);
    e.inspect(true);e.pointer('pointerdown',point);assert(e.pointer('click',point));e.advance();e.inspect(false);
  };
  e.move('back');e.move('right');e.move('right');touch('square_key');
  e.move('back');e.move('right');e.move('right');assert(e.equip('cart_key'));touch('cart');
  if(x!==1)assert(e.push(x));
  for(let i=0;i<phase;i++)assert(e.wait());
  return e;
}
test('menu and per-work keys are stable and cannot collide',()=>{
  validateWorks(works);
  assert.throws(()=>validateWorks([...works,works[0]]));
  assert.throws(()=>validateWorks([...works,{...works[0],id:'four'}]));
  assert.equal(works.find(w=>w.id==='night').key,'saw.night.v1');
  assert.equal(works.find(w=>w.id==='free').key,'saw.escape.v1');
  assert.deepEqual(validateWorld(world,{customScene:true}),[]);
});
test('only one of 18 cart/phase combinations permits crossing, even with lateral movement',()=>{
  const ok=[];
  for(let phase=0;phase<6;phase++)for(let cart=1;cart<=3;cart++)for(let x=1;x<=3;x++){
    const e=at(cart,phase);
    e.state.location.x=x;
    if(!e.move('forward'))continue;
    assert.equal(e.state.location.y,2);assert.equal(x,cart);
    assert(!e.move('strafe_left'));assert(!e.move('strafe_right'));assert(!e.wait());
    if(e.move('forward'))ok.push([phase,cart,x]);
  }
  assert.deepEqual(ok,[[5,3,3]]);
});
test('no clue flags required and the exit is only at the ticket gate',()=>{
  const e=at(3,5);
  assert(!e.state.flags.manifest&&!e.state.flags.timetable);
  assert(e.move('forward'));assert(e.move('forward'));assert(!e.move('forward'));
  assert(!e.state.flags.finished);assert(e.move('strafe_left'));assert(e.move('forward'));
  e.advance();assert(read(e.snapshot()).flags.finished);
  assert(!e.move('right'));assert(!e.wait());
});
test('photographs survive midnight and movement cannot cross during inspection',()=>{
  const e=at(1,5);e.state.flags.manifest=true;e.inspect(true);
  assert(!e.move('forward'));e.tick();assert.equal(e.state.trip.left,limit);
  assert(e.wait());assert.equal(e.state.trip.lap,2);assert(e.state.flags.manifest);
  assert.deepEqual(e.state.location,world.start);
});
test('last train retry never strands player and can be untimed',()=>{
  const e=at(3,5);e.move('forward');e.state.flags.relaxed=true;
  for(let i=0;i<limit+1;i++)e.tick();assert.equal(e.state.trip.left,limit);
  e.state.flags.relaxed=false;
  for(let i=0;i<limit;i++)e.tick();
  assert.equal(e.state.trip.phase,4);assert.equal(e.state.location.y,3);assert.equal(e.state.trip.cart,3);
  e.wait();assert(e.move('forward'));assert(e.move('forward'));
});
test('station saves reject impossible locations, clocks and modified endings',()=>{
  const e=at(2,3);const raw=e.snapshot();
  assert.deepEqual(read(raw),raw);
  for(const trip of [{phase:40},{cart:0},{left:0},{lap:-1}])assert.throws(()=>read({...raw,trip:{...raw.trip,...trip}}));
  assert.throws(()=>read({...raw,location:{...raw.location,y:1}}));
  assert.throws(()=>read({...raw,flags:{...raw.flags,finished:true}}));
});
