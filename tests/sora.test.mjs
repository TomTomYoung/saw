import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {SkyEngine,restore,site,calf,discs,aligned,song,sounds} from '../src/works/sora/engine.js';
import {restoreState,validateWorld} from '../src/core/validation.js';
import {score} from '../src/score.js';
import {works} from '../src/works/index.js';

const world=JSON.parse(fs.readFileSync(new URL('../data/sora.json',import.meta.url)));
const load=raw=>restore(restoreState(world,JSON.stringify(raw)),raw);
const go=(e,i)=>{if(site(e.state.location)!==-1)assert(e.travel(-1));assert(e.travel(i));};
const setup=()=>{
  const e=new SkyEngine(world);
  assert(e.record());go(e,3);
  for(const [i,count] of [3,2,1,2].entries())for(let j=0;j<count;j++)assert(e.turn(i));
  assert(e.pumpWind());go(e,1);return e;
};
test('four individual loop scores have finite ordered events and the bell theme opens the sky score',()=>{
  const names=new Set();
  for(const work of works){
    const s=score(work.id);names.add(s.title);assert(s.seconds>40);
    for(const [i,e] of s.events.entries()){
      assert(e.at>=0&&e.at<s.seconds&&e.duration>0&&Number.isFinite(e.midi)&&e.level>0);
      if(i)assert(s.events[i-1].at<=e.at);
    }
  }
  assert.equal(names.size,4);
  assert.deepEqual(score('sora').events.filter(e=>e.voice==='reed').slice(0,6).map(e=>e.midi),sounds(song));
});
test('all four paths work in both directions, and a closed wind circuit blocks the workshop',()=>{
  assert.deepEqual(validateWorld(world,{customScene:true}),[]);
  const e=new SkyEngine(world);
  for(let i=0;i<4;i++){
    go(e,i);assert(e.at(i));assert(!e.move('forward'));assert(!e.travel(i));
    assert(!e.borrow(0));assert(!e.strike(2));assert(!e.call());
    assert(!e.pumpWind());
  }
  assert(!e.trace());assert(!e.record());
  assert.equal(e.state.flags.wind,false);
});
test('the four vanes have one setting among all 256 orientations',()=>{
  const choices=[];
  for(let n=0;n<256;n++){
    const dirs=[0,2,4,6].map(k=>(n>>k)&3);
    if(aligned(dirs))choices.push(dirs);
  }
  assert.deepEqual(choices,[[3,1,2,0]]);
});
test('only one disc and six-note phrase brings the parent back, even after swapping a wrong disc',()=>{
  const winner=[];
  for(const [disc,d] of discs.entries()){
    assert(calf.every((note,i)=>(note===null)!==(d.line[i]===null)));
    const e=setup();assert(e.borrow(disc));go(e,0);
    for(let n=0;n<4096;n++){
      for(let j=0;j<6;j++)assert(e.strike((n>>(2*j))&3));
      assert(!e.strike(0));
      const result=e.call();
      if(result==='home'){
        winner.push([disc,...e.state.sky.notes]);e.state.flags.finished=false;
      }else assert(['notes','family'].includes(result));
      e.undo(true);
    }
  }
  assert.deepEqual(winner,[[1,1,2,0,2,3,1]]);
  const e=setup();assert(e.borrow(2));go(e,0);
  calf.forEach((v,i)=>e.strike(v??discs[2].line[i]));
  assert.equal(e.call(),'family');
  go(e,1);assert(e.borrow(1));go(e,0);assert.equal(e.state.sky.notes.length,0);
  song.forEach(i=>e.strike(i));assert.equal(e.call(),'home');
  assert(load(e.snapshot()).flags.finished);assert(!e.travel(-1));assert(!e.move('back'));
});
test('sky saves keep partial notes and reject out-of-range, impossible and forged states',()=>{
  const e=setup();e.borrow(1);go(e,0);e.strike(1);e.strike(3);
  const raw=e.snapshot();assert.deepEqual(load(raw),raw);
  for(const sky of [{vanes:[]},{vanes:[0,0,0,0]},{notes:[4]},{notes:Array(7).fill(0)},{disc:3},{disc:-1}]){
    assert.throws(()=>load({...raw,sky:{...raw.sky,...sky}}));
  }
  assert.throws(()=>load({...raw,flags:{...raw.flags,finished:true}}));
});
