import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {SkyEngine,restore,site} from '../src/works/sora/engine.js';
import {atlas,exposure,compatible,voiceAt,calf,song,sounds,distance} from '../src/works/sora/sky.js';
import {restoreState,validateWorld} from '../src/core/validation.js';
import {score} from '../src/score.js';
import {works} from '../src/works/index.js';

const world=JSON.parse(fs.readFileSync(new URL('../data/sora.json',import.meta.url)));
const load=raw=>restore(restoreState(world,JSON.stringify(raw)),raw);
const go=(e,i)=>{if(site(e.state.location)!==-1)assert(e.travel(-1));assert(e.travel(i));};
test('individual loop scores have finite ordered events and the bell theme opens the sky score',()=>{
  const names=new Set();
  for(const work of works){
    const s=score(work.id);names.add(s.title);assert(s.seconds>40);
    for(const [i,e] of s.events.entries()){
      assert(e.at>=0&&e.at<s.seconds&&e.duration>0&&Number.isFinite(e.midi)&&e.level>0);
      if(i)assert(s.events[i-1].at<=e.at);
    }
  }
  assert.equal(names.size,works.length);
  assert.deepEqual(score('sora').events.filter(e=>e.voice==='reed').slice(0,6).map(e=>e.midi),sounds(song));
});
const bearings=atlas.map((_,d)=>d);
const target=s=>bearings.find(d=>compatible(voiceAt(s,d)));
const see=(e,d)=>{
  const s=e.state.sky;
  assert(e.aim(d));
  if(!s.frames.includes(d))assert.equal(e.sight(...exposure(s.seed,d).hidden[0]),'plate');
  assert.equal(e.sight(...exposure(s.seed,d,true).lights[1]),'found');
};
test('locations enforce tool use, tower controls and hours, with a return path to all sites',()=>{
  assert.deepEqual(validateWorld(world,{customScene:true}),[]);
  const e=new SkyEngine(world,0);
  for(let i=0;i<4;i++){
    go(e,i);assert(e.at(i));assert(!e.move('forward'));assert(!e.travel(i));
    assert.equal(e.aim(0),i===0);assert.equal(e.pin(),i===0);
    assert.equal(e.takeAtlas(),i===1);assert.equal(e.record(),i===2);
    assert(!e.strike(2));assert(!e.call());assert(!e.sight(100,100));
  }
  go(e,0);assert(!e.aim(-1));assert(!e.aim(8));assert(!e.aim(null));
  assert(e.wait());assert(!e.hear());
  const bare=new SkyEngine(world,0);go(bare,0);bare.wait();
  assert(!bare.sight(...exposure(0,0).hidden[0]));
});
test('each of 8 rotations has three rising adults, exactly one interlocking voice, and a single missing chart star per whale',()=>{
  const bearingsSeen=new Set();
  for(const seed of bearings){
    const e=new SkyEngine(world,seed),s=e.state.sky;
    assert(e.record());go(e,1);assert(e.takeAtlas());go(e,0);
    const matching=[];
    for(const d of bearings){
      assert(e.aim(d));
      const line=voiceAt(s);
      assert.equal(e.hear(),!!line);
      if(!line)continue;
      assert(e.hear());
      if(calf.every((v,i)=>(v===null)!==(line[i]===null)))matching.push(d);
    }
    assert.equal(s.heard.length,3);assert.equal(matching.length,1);
    const [mother]=matching;bearingsSeen.add(mother);
    assert(e.aim(mother));assert(e.pin());assert(e.wait());assert.equal(s.pin,mother);
    for(const d of bearings){
      assert(e.aim(d));
      const a=exposure(seed,d),b=exposure(seed,d,true);
      assert.equal(a.hidden.length,voiceAt(s)?1:0);
      assert.equal(a.stars.length+a.hidden.length,atlas[d].stars.length);
      for(const p of a.stars)assert.equal(e.sight(...p),'fixed');
      assert(!s.frames.includes(d));assert(!e.ready());
      if(!voiceAt(s))continue;
      assert.equal(e.sight(...a.hidden[0]),'plate');
      assert(b.stars.includes(a.hidden[0]),'the covered star reappears');
      assert.deepEqual(load(e.snapshot()),e.snapshot());
      for(const p of b.stars)assert.equal(e.sight(...p),'fixed');
      for(const [i,p] of b.lights.entries()){
        assert(distance(p,a.lights[i])>80);
        assert(p[1]<a.lights[i][1]);
        assert([...b.stars,...a.lights].every(q=>distance(p,q)>14));
        assert(p[0]>10&&p[0]<470&&p[1]>10&&p[1]<260);
        const clone=new SkyEngine(world);clone.state=load(e.snapshot());
        assert.equal(clone.sight(...p),'found');
      }
      see(e,d);assert.equal(e.ready(),d===mother);
    }
    assert.deepEqual(load(e.snapshot()),e.snapshot());
    assert.equal(s.found.length,3);
  }
  assert.equal(bearingsSeen.size,8);
});
test('observations before recording, overnight waits, and visiting sites in every order preserve the solution',()=>{
  function orders(a){return a.length?a.flatMap(v=>orders(a.filter(u=>u!==v)).map(rest=>[v,...rest])):[[]];}
  for(const seed of bearings)for(const order of orders(['listen','find','calf'])){
    const e=new SkyEngine(world,seed),d=target(e.state.sky);
    for(const task of order){
      if(task==='find'){
        go(e,1);assert(e.takeAtlas());go(e,0);
        if(!e.state.sky.night)e.wait();
        see(e,d);
      }else if(task==='listen'){
        go(e,0);if(e.state.sky.night)e.wait();
        e.aim(d);assert(e.hear());
      }else{go(e,2);assert(e.record());}
      e.state=load(e.snapshot());
    }
    go(e,0);if(!e.state.sky.night)e.wait();e.aim(d);
    assert(e.ready());song.forEach(n=>assert(e.strike(n)));
    assert.equal(e.call(),'home');assert(!e.wait());assert(!e.travel(-1));assert(!e.move('back'));
    assert(load(e.snapshot()).flags.finished);
  }
});
function setup(){
  const e=new SkyEngine(world,4);
  e.record();go(e,1);e.takeAtlas();go(e,0);
  const d=target(e.state.sky);e.aim(d);e.hear();e.wait();see(e,d);return e;
}
test('only one of 4096 bell sequences completes the call',()=>{
  const e=setup(),winner=[];
  for(let n=0;n<4096;n++){
    for(let j=0;j<6;j++)assert(e.strike((n>>(2*j))&3));
    assert(!e.strike(0));
    const result=e.call();
    if(result==='home'){winner.push([...e.state.sky.notes]);e.state.flags.finished=false;}
    else assert.equal(result,'notes');
    e.undo(true);
  }
  assert.deepEqual(winner,[[1,2,0,2,3,1]]);
});
test('saves preserve the compass, plates, and partial song but reject impossible combinations',()=>{
  const e=setup();e.strike(1);e.strike(3);
  const raw=e.snapshot();assert.deepEqual(load(raw),raw);
  for(const sky of [{night:false},{dir:8},{day:0},{pin:9},{frames:[]},{heard:[0,0]},{found:[]},{notes:[4]},{notes:Array(7).fill(0)},{seed:-1},{heard:['1']}]){
    assert.throws(()=>load({...raw,sky:{...raw.sky,...sky}}));
  }
  assert.throws(()=>load({...raw,flags:{...raw.flags,finished:true}}));
  assert(e.wait());assert.deepEqual(e.state.sky.notes,[]);
});
