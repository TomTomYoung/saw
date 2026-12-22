import assert from 'node:assert/strict';
import {sites} from '../src/works/hibari/plan.js';
export async function checkWeek(browser,url,out){
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'ja-JP'});
  const p=await context.newPage(),errors=[];
  p.setDefaultTimeout(4000);
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message);});
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  const tap=selector=>p.locator(selector).tap();
  const press=id=>tap('#file [data-week="'+id+'"]');
  const main=id=>tap('#nearby [data-week="'+id+'"]');
  const close=()=>tap('#dismiss');
  const go=async id=>{await tap('#estateMap');await press('floor'+sites[id].level);await press('go-'+id);};
  const ready=()=>p.waitForFunction(()=>window.saw?.engine?.s?.takes);
  const shot=name=>p.screenshot({path:new URL('week-'+name+'.png',out).pathname});
  const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
    [...document.querySelectorAll('dialog[open]')].every(d=>d.clientWidth>=d.scrollWidth-1)));
  const dial=async(d,h,m,s=0)=>{
    for(const [i,n] of [d,h,m,s].entries())if(d!==null||i===1||i===2)await p.selectOption('#dial'+i,String(n));
    await press(d===null?'until':'jump');
  };
  const time=async(...args)=>{await tap('#watch');await dial(...args);};
  await p.goto(url);if(await p.locator('[data-work=danchi]').isVisible())await tap('[data-work=danchi]');await ready();
  await p.waitForLoadState('networkidle');await fit();
  // Play from the corridor using touch, turns and individual keyboard steps.
  const at=async id=>assert.equal(await p.evaluate(()=>saw.engine.place),id);
  const keys=async sequence=>{for(const key of sequence)await p.keyboard.press(key);};
  const touch=async(x,y)=>{
    const {width,height}=await p.locator('#dungeon').boundingBox();
    await p.locator('#dungeon').tap({position:{x:width*x,y:height*y}});
  };
  await press('walk');await at('c52');await fit();await shot('corridor');
  await tap('#estateMap');await press('floor1');assert.equal(await p.locator('#file [data-week^="go-"]').count(),0);await close();
  await touch(.5,.88);await at('pass5_8');await keys('www');await at('c53');
  await touch(.05,.54);assert.equal(await p.evaluate(()=>saw.engine.state.location.facing),'north');
  await touch(.5,.88);await at('r503');await close();await keys('w');await at('r503');
  await keys('sawwwwdwwwe');await at('r502_work');await main('look');await press('take');await close();
  await keys('qsssawwwwwwdw');await at('roof');await main('mechanism');await press('activate');await close();
  await keys('sdwwdww');await at('south5_3');
  await p.reload();await ready();await at('south5_3');
  assert.deepEqual(await p.evaluate(()=>saw.engine.s.unlocked),['release']);
  await tap('#resetButton');await tap('#resetYes');
  await press('begin');await press('first-bin');await press('retreat');await press('take');
  await press('startRide');await press('dose');await press('paper');await shot('lift');await press('witness');await shot('inside');await close();
  assert.equal(await p.evaluate(()=>saw.engine.s.takes[0][0]),0);
  await go('l5');await main('witness');assert.match(await p.locator('#fileTitle').innerText(),/閉じた/);await close();
  await go('office');await time(null,6,51);await main('p1');await press('follow');await press('shadow');
  await close();assert.equal(await p.evaluate(()=>saw.engine.place),'bin');
  await main('look');await press('enter');await close();
  await tap('#neighbors');await fit();await shot('neighbors');await press('person1');await close();
  await go('shop');await time(null,11,0);await main('p5');await press('bell');await close();
  await time(null,17,12);await main('meeting');await shot('meeting');await close();
  for(const width of [320,390,768,1280]){
    await p.setViewportSize({width,height:880});await fit();
    assert.equal(await p.locator('.dpad button').evaluateAll(ns=>new Set(ns.map(n=>n.getBoundingClientRect().top)).size),2);
    if(width===1280)await shot('desktop');
    await tap('#estateMap');await fit();if(width===390)await shot('estate');await close();
  }
  await p.setViewportSize({width:390,height:844});
  await time(null,16,55);await main('meeting');await close();assert.equal(await p.evaluate(()=>saw.engine.s.threads[0]),3);
  // Both scraps survive the exchange. Find them without replaying a meeting.
  await main('look');await press('find-docket');await close();
  await go('bike');await touch(154/800,326/400);await press('compare-clue');
  await fit();await press('clue-docket');await press('answer-0');
  assert.equal(await p.evaluate(()=>saw.engine.s.solved.length),0);
  await shot('compare');await fit();await press('answer-1');await close();
  await p.reload();await ready();
  assert.deepEqual(await p.evaluate(()=>saw.engine.s.solved),['wheel']);
  await tap('#diary');await press('casebook');await fit();await shot('casebook');await close();
  await go('shop');await main('p5');await press('ask-wheel');await close();
  await go('r503');await tap('#watch');await press('tomorrow');await time(null,17,8);
  await main('look');await press('enter');
  await tap('#estateMap');await fit();await shot('flat');await press('go-r503_work');
  await main('look');await press('record');await close();
  await main('go-r503');
  await p.reload();await ready();assert(await p.evaluate(()=>saw.engine.f.glass&&saw.engine.f.portrait&&saw.engine.unseen));
  for(let day=0;day<4;day++){await tap('#watch');await press('tomorrow');}
  await go('hall');await time(null,19,0);await main('album');await press('shutter');await shot('photo');await close();
  await tap('#watch');await press('tomorrow');
  await press('setClock');await dial(0,5,39);await press('who');await close();
  await go('l5');await time(0,5,40);await main('witness');await shot('outside');await press('compare');await press('tag');await close();
  for(const next of ['car5','l1','mail','entry','bike','tap','lane','bin','tower']){
    await main('sound');await press('ringWait');await press('go-'+next);
  }
  await main('sound');await close();
  assert.equal(await p.evaluate(()=>saw.engine.s.rings.length),10);
  await tap('#estateMap');await shot('plan');await close();
  await go('farm');await main('look');await press('water');await go('tower');await time(0,6,48);
  await main('sound');await press('tower');await press('dose');await shot('water');await tap('#file details summary');await press('reach2');await press('release');await shot('pods');
  await press('podA');await press('podB');await press('saveBoth');await close();
  await p.reload();await ready();assert.equal(await p.evaluate(()=>saw.engine.s.ending),2);
  await tap('#resetButton');await tap('#resetYes');await press('begin');await press('first-r503');await press('retreat');await press('take');
  assert(await p.evaluate(()=>saw.engine.s.first==='r503'&&!saw.engine.f.loop&&!saw.engine.s.solved.length&&!Object.keys(saw.engine.s.found).length));
  await close();
  await go('r201');await main('look');await press('ambush');await press('enter');
  assert.equal(await p.evaluate(()=>saw.engine.place),'r201_in');
  await tap('#estateMap');await press('go-r201_work');
  await main('look');await close();
  await tap('#diary');await press('book');assert.match(await p.locator('#fileBody').textContent(),/配達順/);await close();
  await main('go-r201');await go('shop');await time(null,17,12);
  await main('p3');await press('follow');await press('shadow');await shot('key');await press('enter');
  await tap('#estateMap');await press('go-r201_work');await time(null,18,55);
  assert.equal(await p.evaluate(()=>saw.engine.here[0].act),'宿題');await fit();await shot('homework');
  await p.reload();await ready();assert.equal(await p.evaluate(()=>saw.engine.place),'r201_work');
  await tap('#watch');await press('wait120');
  assert.equal(await p.evaluate(()=>saw.engine.s.alerts),1);await close();
  await main('ambush');await press('enter');await tap('#estateMap');await press('go-r201_bed');
  await time(null,21,50);await tap('#useDrug');await time(null,22,40);await shot('sleep');await main('p3');await close();
  assert(!await p.evaluate(()=>saw.engine.unseen));await main('go-r201');
  assert.deepEqual(errors,[]);await context.close();
  console.log('Hibari: physical follow, seven days, two perspectives, live encounters, tower and ending passed.');
}
