import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {FACES,VECTORS} from '../src/core/geometry.js';
import {restoreState} from '../src/core/validation.js';
import {Week,restore} from '../src/works/hibari/engine.js';
import {build,upgradeSave,edges,ids,sites,position,lookup,direction,adjacent} from '../src/works/hibari/plan.js';
import {boundary,geometry,viewRay} from '../src/works/hibari/dungeon.js';
import {crossings} from '../src/works/hibari/schedule.js';
const world=build(JSON.parse(fs.readFileSync(new URL('../data/danchi.json',import.meta.url))));
function start(){
  const e=new Week(world);assert(e.startWalk(1000));assert.equal(e.s.guide,false);return e;
}
function reload(record){
  const raw=upgradeSave(record);
  const e=new Week(world);e.state=restore(restoreState(world,JSON.stringify(raw)),raw);return e;
}
// Only turns and one-cell steps. No path finder, teleport or direct state changes.
function walk(e,face,count=1){
  while(e.state.location.facing!==face)assert(e.move('right'));
  for(let i=0;i<count;i++)assert(e.move('forward'),e.place+' / '+face+' '+e.hint);
}
function getBox(e){
  assert(!e.travel('r503'));
  walk(e,'east',4);walk(e,'north');
  assert.equal(e.panel,'blocked');assert.equal(e.place,'r503');e.panel=null;
  assert(!e.move('forward'));assert.equal(e.place,'r503');
  assert(e.move('back'));walk(e,'west',4);walk(e,'north',3);
  assert(e.move('strafe_right'));assert.equal(e.place,'r502_work');assert(e.take());
  assert(e.move('strafe_left'));walk(e,'south',3);assert.equal(e.place,'c52');
}
test('All dungeon faces match their ray depth, physical neighbour and reverse edge',()=>{
  const e=start();assert.equal(lookup.size,335);
  const floors=new Map();
  for(const id of ids){
    const p=sites[id];e.state.location=position(id);
    if(!floors.has(p.level))floors.set(p.level,geometry(e));
    for(const face of FACES){
      const to=adjacent(id,face),type=boundary(e,id,face);
      const hit=viewRay(floors.get(p.level),position(id,face));
      assert(hit.boundary,id+'/'+face);assert.equal(hit.distance===.5,!!type,id+'/'+face);
      if(!to){assert.equal(type,'wall');continue;}
      assert.equal(adjacent(to,FACES[(FACES.indexOf(face)+2)%4]),id);
      if(type==='portal'||sites[to].level!==p.level)continue;
      const [dx,dy]=VECTORS[face];
      assert.deepEqual([sites[to].x,sites[to].y],[p.x+dx,p.y+dy]);
    }
    for(const edge of edges[id])if(edge.via!=='lift')assert.equal(adjacent(id,direction(id,edge.to)),edge.to);
  }
});
test('The same door opening changes visibility and access at all 19 other entrances',()=>{
  for(const [home,[slot]] of Object.entries(crossings)){
    const e=start();getBox(e);e.state.location=position(home,'north');
    const depth=()=>viewRay(geometry(e),e.state.location).distance;
    e.s.time=slot.start-1;
    assert.equal(depth(),.5);assert(!e.move('forward'));
    e.s.time=slot.start;assert(depth()>1);assert(!e.move('forward'));
    assert(e.dose());assert(e.move('forward'));assert.equal(e.place,home+'_in');
    e.s.time=slot.end;assert.equal(boundary(e,e.place,'south'),'door');
    assert(e.move('back'));assert.equal(e.place,home);
  }
  assert.equal(Object.keys(crossings).length,19);
});
test('Walk from 502 to the roof, restore power, open a shortcut and reach the monitor from behind',()=>{
  let e=start();getBox(e);
  walk(e,'west',4);assert(!e.move('strafe_left'));assert.match(e.hint,/屋上/);
  walk(e,'west',2);walk(e,'north');assert.equal(e.place,'roof');assert(e.operate());assert(!e.operate());
  walk(e,'south');walk(e,'east',2);walk(e,'south',2);assert.equal(e.place,'south5_3');
  assert(!e.travel('bin'));walk(e,'east',10);walk(e,'south');
  walk(e,'west',3);assert(!e.move('forward'));assert.match(e.hint,/水/);
  walk(e,'east',5);assert(e.operate());walk(e,'north');assert(!e.move('forward'));
  assert(e.operate());walk(e,'north');assert.equal(e.place,'c44');walk(e,'south',2);
  walk(e,'west',10);walk(e,'south');walk(e,'east',8);walk(e,'south');
  walk(e,'west',3);assert(!e.move('forward'));assert.match(e.hint,/電源/);
  walk(e,'east',3);walk(e,'north');walk(e,'east',2);assert(e.operate());
  const restored=reload(e.snapshot());assert.deepEqual(restored.s,e.s);e=restored;
  walk(e,'west',2);walk(e,'south');walk(e,'west',8);walk(e,'south');
  walk(e,'east',8);assert(!e.move('strafe_right'));assert(e.operate());walk(e,'south');
  assert.equal(e.place,'bin');assert(!e.collect());assert(e.dose());assert(e.collect());assert(e.f.glass);
  walk(e,'north');assert.equal(e.place,'south1_13');
});
test('Old apartment coordinates migrate once and invalid dungeon records are rejected',()=>{
  const e=start();getBox(e);
  const raw=e.snapshot();delete raw.week.grid;delete raw.week.walked;delete raw.week.unlocked;delete raw.week.guide;
  raw.location={x:5,y:1,facing:'north'};
  const migrated=reload(raw);assert.equal(migrated.place,'r503');assert(migrated.f.drug);
  assert.deepEqual(migrated.s.walked,['r503']);assert.equal(reload(migrated.snapshot()).place,'r503');
  for(const patch of [{unlocked:['invalid']},{walked:['c52','c52']},{grid:3},{guide:'no'}]){
    const invalid=e.snapshot();Object.assign(invalid.week,patch);assert.throws(()=>reload(invalid));
  }
});
