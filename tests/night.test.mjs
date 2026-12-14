import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {EscapeEngine} from '../src/core/engine.js';
import {validateWorld,restoreState} from '../src/core/validation.js';
import {visibleTargetPoints} from '../src/core/inspection.js';
import {cards,nightWorld,attemptOrder,depart,resume,nextMove,validateNightState} from '../src/core/night.js';
import {patrolOrder,clockTime,shiftMinute} from '../src/core/patrol.js';
const base=JSON.parse(await fs.readFile(new URL('../data/building.json',import.meta.url),'utf8'));
const world=nightWorld(base);
const solution=['office_window','east_notice','storage_vent','east_window'];
const steps=['power_panel',...solution,'staff_door'];
const restored=e=>{
  const next=new EscapeEngine(world);
  next.state=validateNightState(restoreState(world,JSON.stringify(e.snapshot())));
  return next;
};
function visit(e,id) {
  const target=world.targets.find(t=>t.id===id);
  if (e.state.mode==='inspect') e.inspect(false);
  for (let i=0;i<50;i++) {
    const move=nextMove(world,e.state.location,target);
    if (move==='inspect') break;
    assert.ok(e.move(move));
  }
  const sight=visibleTargetPoints(world,e.state).find(v=>v.target.id===id);
  assert.ok(sight,'target reachable: '+id);
  e.inspect(true);
  e.pointer('pointerdown',sight.point);
  assert.ok(e.pointer('click',sight.point));
  assert.ok(e.message);
}
function ready() {
  const e=new EscapeEngine(world);
  for (const id of steps) {
    visit(e,id);
    if (id!=='staff_door') e.advance();
  }
  return e;
}
test('night shift has its own validated world and save; exploration fixtures are unchanged',()=>{
  assert.deepEqual(validateWorld(world),[]);
  assert.deepEqual(base.flags,{power:false});
  assert.throws(()=>restoreState(world,JSON.stringify(new EscapeEngine(base).snapshot())));
  assert.throws(()=>restoreState(base,JSON.stringify(new EscapeEngine(world).snapshot())));
  const broken=structuredClone(world);
  broken.targets[0].events.click[0].actions.at(-1).form='other';
  assert.ok(validateWorld(broken).length);
});
test('overnight ordering resolves relative times without the local time zone',()=>{
  const result=patrolOrder(cards);
  assert.deepEqual(result.map(c=>c.id),solution);
  assert.deepEqual(result.map(c=>clockTime(c.minute)),['23:50','00:05','00:10','00:20']);
  assert.ok(shiftMinute('23:59')<shiftMinute('00:00'));
  assert.throws(()=>shiftMinute('24:00'));
  assert.throws(()=>patrolOrder([cards[0],cards[0]]));
  assert.throws(()=>patrolOrder([cards[1]]));
});
test('every walkable cell and heading has a terminating guide path to each fixture',()=>{
  for (const [y,row] of world.tiles.entries()) for (const [x,tile] of [...row].entries()) {
    if (tile!=='.') continue;
    for (const facing of ['north','east','south','west']) for (const t of world.targets) {
      const e=new EscapeEngine(world);
      e.state.location={x,y,facing};
      visit(e,t.id);
    }
  }
});
test('early door, duplicate slip and reloaded power cannot bypass collection',()=>{
  let e=new EscapeEngine(world);
  for (const id of ['staff_door','intercom',...solution.slice(0,3),solution[0],'power_panel','power_panel','staff_door']) {
    visit(e,id);
    assert.equal(attemptOrder(e,solution),false);
    assert.equal(depart(e),false);
    e.advance();
    e=restored(e);
  }
  assert.equal(e.state.flags.power,true);
  assert.equal(e.state.flags.east_window,false);
  assert.equal(e.state.flags.solved,false);
});
test('all 24 permutations admit only the correct ledger and the reverse call',()=>{
  const permutations=ids=>ids.length?ids.flatMap(id=>permutations(ids.filter(x=>x!==id)).map(t=>[id,...t])):[[]];
  for (const seq of permutations(solution)) {
    const e=ready();
    const right=seq.join()===solution.join();
    assert.equal(attemptOrder(e,seq),right);
    if (!right) assert.ok(attemptOrder(e,solution));
    assert.equal(e.state.appearances.staff_door,'open');
    visit(e,'intercom');
    assert.equal(attemptOrder(e,seq),[...seq].reverse().join()===solution.join());
  }
});
test('both endings survive reload, with a checkpoint before the call',()=>{
  let e=ready();
  assert.ok(attemptOrder(e,solution));
  visit(e,'staff_door');
  assert.ok(depart(e));
  e=restored(e);
  assert.ok(e.state.flags.alone && e.state.flags.finished);
  assert.ok(resume(e));
  visit(e,'intercom');
  assert.ok(attemptOrder(e,[...solution].reverse()));
  e=restored(e);
  visit(e,'staff_door');
  assert.ok(depart(e));
  e=restored(e);
  assert.ok(e.state.flags.together && e.state.flags.alone);
  assert.ok(resume(e));
  assert.equal(e.state.flags.answered,false);
  assert.equal(e.state.flags.finished,false);
});
test('inconsistent state cannot fabricate completed rounds',()=>{
  const state=new EscapeEngine(world).snapshot();
  state.flags.solved=true;
  assert.throws(()=>validateNightState(state));
});
