import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {restoreState} from '../src/core/validation.js';
import {build,ids,publicIds,sites,edges,route} from '../src/works/hibari/plan.js';
import {people,calendars} from '../src/works/hibari/lives.js';
import {stories,lateLines,eventHere} from '../src/works/hibari/neighbors.js';
import {DAY,WEEK,DOSE,personAt,crowd,morning,arrival,tables,stops} from '../src/works/hibari/schedule.js';
import {Week,restore,hull} from '../src/works/hibari/engine.js';
const world=build(JSON.parse(fs.readFileSync(new URL('../data/danchi.json',import.meta.url))));
const load=raw=>restore(restoreState(world,JSON.stringify(raw)),raw);
function start(to='bin'){
  const e=new Week(world);
  assert(!e.dose());assert(!e.take());assert(e.begin(to,1000));assert(!e.take());
  assert.equal(e.place,to);assert(e.travel('r502_work'));assert(e.take());return e;
}
const at=(d,m)=>d*DAY+Math.floor(m/100)*3600+m%100*60;
function repeat(e){
  e.elapse(WEEK-e.s.time);assert.equal(e.panel,'loop');e.panel=null;
  assert.equal(e.s.lap,2);assert.equal(e.place,'r502');
}
test('Hibari: 5 storeys, 20 doors, 2 stairwells, 207 public cells and 128 rooms connected in both directions',()=>{
  assert.equal(publicIds.length,207);assert.equal(ids.length,335);assert.equal(ids.filter(n=>/^r\d{3}$/.test(n)).length,20);
  for(const a of ids){
    for(const edge of edges[a])assert(edges[edge.to].some(b=>b.to===a&&b.seconds===edge.seconds));
    for(const b of sites[a].home?[sites[a].home,'entry']:publicIds){
      const path=route(a,b);assert(Number.isFinite(path.seconds));assert.equal(path.seconds,route(b,a).seconds);
    }
  }
  assert(route('l1','l5').steps.some(v=>v.via==='lift'));
  assert(route('l1','l5',true).steps.some(v=>v.via==='stairs'));
});
test('Hibari: every resident has seven authored days, continuous walking, private time and a weekly reset',()=>{
  assert.equal(people.length,12);assert.equal(new Set(people.map(p=>p.home)).size,12);
  for(const {id,home} of people){
    assert(sites[home]);assert.equal(new Set(calendars[id]).size,7);assert.equal(new Set(lateLines[id]).size,7);
    const tab=tables[id];assert.equal(tab[0].start,0);assert.equal(tab.at(-1).end,WEEK);
    for(const [i,n] of tab.entries()){
      assert(n.start<n.end);assert.equal(personAt(id,n.start).index,i);
      assert.equal(n.to,personAt(id,n.end).at);
      if(i)assert.equal(n.start,tab[i-1].end);
      if(n.moving)assert(edges[n.at].some(r=>r.to===n.to&&r.seconds===n.end-n.start));
      if(n.private)assert(sites[n.at].home);
      if(n.away)assert.equal(n.at,'bus');
    }
    for(let d=0;d<7;d++){
      const stops=tab.filter(n=>!n.moving&&Math.floor(n.start/DAY)===d);
      assert(stops.length>=6);assert(stops.some(n=>!n.private&&!n.away));
    }
  }
  for(let t=0;t<WEEK;t+=60)assert.deepEqual(crowd(t+WEEK),crowd(t));
  assert(personAt(7,at(0,2359)).away&&personAt(7,at(1,1)).away);
  assert.equal(personAt(7,at(1,900)).at,'bakery');assert.equal(personAt(7,at(1,1000)).act,'就寝');
  assert(!crowd(at(1,1000)).some(n=>n.id===7));
});
test('Hibari: six two-part meetings need both residents at the right location, for the entire advertised window',()=>{
  assert.equal(stories.length,6);
  for(const [id,[title,...parts]] of stories.entries())for(const [part,[d,a,b,site]] of parts.entries()){
    for(const t of [at(d,a),at(d,b)-1]){
      const here=crowd(t).filter(n=>n.place===site);
      const found=eventHere(t,site,here);assert.equal(found?.id,id,title);assert.equal(found.part,part);
      assert(!eventHere(t,site,here.filter(n=>n.id!==found.a)));
    }
    assert(!eventHere(at(d,b),site,crowd(at(d,b))));
  }
});
test('Hibari: real time advances under inspection and across reloads, skipped time consumes a dose, jumps preserve it',()=>{
  const e=start('r503');e.inspect(true);assert(e.dose());e.sync(11000);e.sync(10000);
  assert.equal(e.s.left,DOSE-300);assert(!e.dose());assert(!e.jump(0,0,0,0));
  e.state=load(e.state);e.sync(91000);assert(!e.unseen);
  e.s.speed=120;const remaining=WEEK-e.s.time;e.sync(91000+remaining/3.6+1000);
  assert(Math.abs(e.s.time-30)<.001);assert.equal(e.s.speed,1);assert(e.f.loop);e.panel=null;
  e.dose();assert(e.jump(6,23,59,59));assert.equal(e.s.left,DOSE);assert.equal(e.panel,'visitor');
  e.panel=null;e.elapse(1);assert.equal(e.s.lap,3);assert.equal(e.s.time,0);assert.equal(e.panel,'again');
  for(const invalid of [{time:WEEK},{threads:[]},{tag:5},{left:-1},{takes:[[1,2]]},{notes:[{at:'elsewhere'}]}])
    assert.throws(()=>load({...e.state,week:{...e.s,...invalid}}));
});
test('Hibari: stakeout and shadowing use the actual keyholder route, can fail mid-walk, and respect locked days',()=>{
  for(const fail of [true,false]){
    const e=start();e.travel('office');e.elapse(at(0,640)-e.s.time);
    e.elapse(arrival(e.s.time,e.place));assert.equal(e.s.time,at(0,650));
    assert.equal(e.follow(1).kind,'ready');assert.equal(e.follow(1).kind,'seen');
    e.dose();if(fail)e.s.left=55;
    const result=e.follow(1);assert.equal(result.kind,fail?'lost':'arrived');
    if(fail){assert(!e.unseen);assert(!e.collect());continue;}
    assert.equal(e.place,'bin');assert(e.collect());assert(e.f.glass);
    e.travel('r503');e.elapse(at(1,1708)-e.s.time);e.dose();assert(!e.collect());
    e.elapse(at(2,1621)-e.s.time);e.travel('court');assert.equal(e.follow(2).kind,'ready');
    e.dose();assert.equal(e.follow(2).kind,'threshold');assert.equal(e.place,'r503');assert(!e.collect());
    assert(e.travel('r503_in'));assert(e.travel('r503_work'));assert(e.collect());
    assert(e.f.portrait);assert(load(e.state).flags.glass);
  }
});
test('Hibari: every delivery can be witnessed in either order, with no same-pass or wrong-day substitute',()=>{
  for(let d=0;d<7;d++)for(const inside of [true,false]){
    const e=start();e.travel(inside?'car5':'l5');e.elapse(morning(d)-e.s.time);e.dose();
    assert.equal(e.recordGreeting(),inside?'inside':'hall');e.travel(inside?'l5':'car5');
    assert.equal(e.recordGreeting(),'late');assert(!e.f.pair);repeat(e);
    e.travel(inside?'l5':'car5');const other=(d+1)%7;e.jump(other,0,0,0);e.panel=null;e.elapse(morning(other)-e.s.time);e.dose();
    assert.notEqual(e.recordGreeting(),'pair');e.jump(d,0,0,0);e.elapse(morning(d)-e.s.time);e.dose();
    assert.equal(e.recordGreeting(),'pair');assert(load(e.state).flags.pair);
  }
});
test('Hibari: the whole return route can be walked by ear, both water sources and both endings work',()=>{
  for(const choice of [1,2]){
    const e=start();e.travel('car5');e.elapse(morning(0)-e.s.time);assert.equal(e.recordGreeting(),'seen');
    e.dose();assert.equal(e.recordGreeting(),'inside');repeat(e);
    e.travel('shop');e.jump(0,11,0,0);e.panel=null;assert(e.borrow());
    for(const [name,d,h,m] of [['r503',5,16,5],['bin',3,7,23]]){
      e.travel(name);e.jump(d,h,m,0);if(!e.unseen)e.dose();
      if(name==='r503'){assert(e.travel('r503_in'));assert(e.travel('r503_work'));}
      assert(e.collect());
    }
    e.travel('l5');e.jump(0,5,40,0);assert.equal(e.recordGreeting(),'pair');assert(e.tag());
    for(const id of stops){
      assert(e.travel(id));assert(e.listen(),id);
      if(id!=='tower')e.elapse(e.cart.end-e.s.time);
    }
    assert.equal(e.s.rings.length,stops.length);assert(e.f.track);assert(!e.finish(choice));
    assert(!e.touch(hull.x,hull.y));if(choice===1)e.jump(4,16,45,0);else e.f.water=true;
    e.dose();assert(!e.touch(0,0));assert(e.touch(hull.x,hull.y));assert(e.finish(choice));assert(!e.travel('entry'));
    const saved=load(e.state);assert.equal(saved.week.ending,choice);assert(!e.jump(0,0,0,0));
  }
});
test('Hibari: a resident group portrait is possible only with all twelve present and a visible photographer',()=>{
  const e=start();e.travel('hall');e.elapse(at(6,1750)-e.s.time);
  assert(!e.photo());e.dose();e.elapse(at(6,1832)-e.s.time);assert(e.gathered);assert(!e.photo());
  e.elapse(at(6,1900)-e.s.time);assert(e.photo());assert(!e.photo());assert(load(e.state).flags.album);
  e.elapse(at(6,2015)-e.s.time);assert(!e.gathered);
});
test('Hibari: nobody can be followed through a bus shift or called out of bed',()=>{
  const e=start();e.travel('bus');e.elapse(at(1,751)-e.s.time);
  assert.equal(e.follow(3).kind,'ready');e.dose();assert.equal(e.follow(3).kind,'bus');
  assert.equal(e.s.time,at(1,800));assert.equal(e.place,'bus');assert.equal(e.follow(3).kind,'gone');
  e.travel('r402');e.elapse(at(1,1030)-e.s.time);assert(!e.local);
});
