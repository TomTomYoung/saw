import {visibleTargetPoints} from '../src/core/inspection.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {restoreState,validateWorld} from '../src/core/validation.js';
import {buildFree,BuildingEngine} from '../src/works/building.js';
import {EscapeEngine} from '../src/core/engine.js';
import {nightWorld} from '../src/core/night.js';
import {StationEngine,restore} from '../src/works/hoshimi/station.js';
const map=name=>JSON.parse(fs.readFileSync(new URL('../data/'+name+'.json',import.meta.url)));
const world=buildFree(map('building'));
const station=map('hoshimi');
const read=(engine,raw)=>restoreState(engine.world,JSON.stringify(raw));
function touch(e,id){
  e.inspect(true);
  const {point}=(e.visibleTargets?.() ?? visibleTargetPoints(e.world,e.state)).find(o=>o.target.id===id);
  e.pointer('pointerdown',point);
  const hit=e.pointer('click',point);
  e.advance();e.inspect(false);return hit;
}
test('items are unique per work and use/require/pickup references are validated',()=>{
  assert.deepEqual(validateWorld(world),[]);
  for(const change of [
    w=>w.items.push(w.items[0]),
    w=>w.items[1].paper.windows[1]=3,
    w=>w.items[2].paper.matrix=['1'],
    w=>w.items[0].flag='unknown',
    w=>w.targets.find(t=>t.id==='east_notice').events.use[0].item='sheet',
    w=>w.targets.find(t=>t.id==='entrance_notice').events.click[0].actions[0].item='lost',
    w=>w.targets.find(t=>t.id==='staff_door').events.click[0].requires='absent'
  ]){
    const w=structuredClone(world);change(w);assert(validateWorld(w).length);
  }
});
test('legacy inventory, duplicate pickups, bad IDs and flag-linked items',()=>{
  const e=new BuildingEngine(world);
  assert(e.owns('torch'));assert(!e.give('torch'));assert(!e.give('absent'));
  assert(e.give('sheet'));assert(!e.give('sheet'));assert(!e.equip('sheet'));
  const old=e.snapshot();delete old.inventory;
  for(const inventory of [null,{},['sheet','sheet'],['torch'],['cart_key']])assert.throws(()=>read(e,{...old,inventory}));
  e.state=read(e,old);assert(e.owns('torch'));assert(!e.owns('sheet'));
  const night=new EscapeEngine(nightWorld(map('building')));
  assert(!night.give('east_window'));assert(night.owns('badge'));
  const saved=night.snapshot();delete saved.inventory;saved.flags.east_window=true;
  night.state=read(night,saved);assert(night.owns('east_window'));
});
test('a held key changes the ordinary door event and wrong tools do not trigger it',()=>{
  const e=new BuildingEngine(world);
  e.state.location={x:6,y:1,facing:'north'};
  assert(touch(e,'staff_door'));assert(!e.state.appearances.staff_door);
  assert(!e.dial('432'));assert(e.give('guard_key'));
  assert(e.equip('torch'));assert(!touch(e,'staff_door'));
  assert.equal(e.selected,null);assert(!e.state.appearances.staff_door);assert(e.owns('torch'));
  assert(touch(e,'staff_door'));assert.equal(e.state.appearances.staff_door,'open');
});
test('cart needs a key and remains unlocked across midnight, reload and legacy saves',()=>{
  const e=new StationEngine(station);
  assert(!e.equip('cart_key'));e.move('strafe_left');assert(!e.push(3));
  e.give('cart_key');e.wait();e.equip('cart_key');assert(!touch(e,'cart'));
  e.wait();assert(!e.push(3));e.equip('cart_key');assert(touch(e,'cart'));assert(e.push(3));
  const raw=e.snapshot();
  assert.throws(()=>restore(read(e,{...raw,inventory:[]}),raw));
  delete raw.inventory;delete raw.trip.unlocked;
  e.state=restore(read(e,raw),raw);
  assert(e.owns('cart_key'));assert(e.state.trip.unlocked);
  for(let n=0;n<4;n++)assert(e.wait());
  const saved=e.snapshot();e.state=restore(read(e,saved),saved);
  assert.equal(e.state.trip.lap,2);assert(e.state.trip.unlocked);assert(e.owns('cart_key'));
});
