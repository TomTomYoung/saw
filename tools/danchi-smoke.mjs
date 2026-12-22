import assert from 'node:assert/strict';
export async function checkDanchi(browser,url,out){
  const context=await browser.newContext({viewport:{width:375,height:820},isMobile:true,hasTouch:true,locale:'ja-JP'});
  const p=await context.newPage(),errors=[];
  p.setDefaultTimeout(5500);
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message);});
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  const tap=selector=>p.locator(selector).tap();
  const press=id=>tap('#file [data-apt="'+id+'"]');
  const close=()=>tap('#dismiss');
  const go=async id=>{await tap('#estateMap');await press('go'+id);};
  const ready=()=>p.waitForFunction(()=>window.saw?.work==='danchi');
  const photo=name=>p.screenshot({path:new URL('danchi-'+name+'.png',out).pathname});
  const target=id=>tap('#nearby [data-target="'+id+'"]');
  const fit=async()=>{
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
      [...document.querySelectorAll('dialog[open]')].every(d=>d.clientWidth>=d.scrollWidth-1)));
  };
  const jump=async(d,h,m,s=0)=>{
    for(const [i,n] of [d,h,m,s].entries())await p.selectOption('#dial'+i,String(n));
    await press('jump');
  };
  await p.goto(url);
  await tap('[data-work=danchi]');await ready();
  await p.waitForLoadState('networkidle');
  await fit();await photo('opening');
  await press('begin');await press('first1');await press('retreat');await press('take');
  assert.equal(await p.evaluate(()=>saw.engine.f.drug),true);
  await go(4);await tap('#watch');assert.equal(await p.locator('#dial0').count(),0);
  await p.selectOption('#waitDial0','7');await p.selectOption('#waitDial1','6');await press('until');
  assert(await p.evaluate(()=>saw.engine.openAt()));
  await tap('[data-item=vial]');await tap('#itemAction');await target('person1');await close();
  assert(await p.evaluate(()=>saw.engine.s.witnesses[1]===2&&saw.engine.unseen));
  await tap('#watch');await press('week');
  await press('setClock');await fit();await jump(0,7,4,27);
  await photo('visitor');await press('who');await press('why');await close();
  await go(4);await target('person1');await close();
  for(const width of [320,375,768,1024,1366]){
    await p.setViewportSize({width,height:820});await fit();
    const rows=await p.locator('.dpad button').evaluateAll(ns=>new Set(ns.map(n=>n.getBoundingClientRect().top)).size);
    assert.equal(rows,2);
    if(width===1366)await photo('morning');
  }
  await p.setViewportSize({width:375,height:820});
  await target('look');await press('dose');await press('enter');await close();
  await tap('[data-item=snap]');
  const left=await p.evaluate(()=>saw.engine.s.left);
  await p.waitForTimeout(450);assert(await p.evaluate(()=>saw.engine.s.left)<left);
  await tap('#closeBag');
  await p.reload();await ready();assert(await p.evaluate(()=>saw.engine.f.glass&&saw.engine.unseen));
  await go(1);await tap('#watch');await jump(2,17,8,45);
  await target('look');await press('enter');await press('compare');
  await fit();await photo('evidence');
  await press('firstIn');assert(await p.locator('.apt-warn').innerText());
  await press('lastIn');await close();
  await tap('[data-item=mio]');await tap('#compareItems');await tap('#pair-snap');await fit();
  await tap('#itemAction');await close();
  await go(5);await target('look');await close();
  await tap('#watch');await press('wait60');
  assert(!await p.evaluate(()=>saw.engine.unseen));
  await tap('#estateMap');await fit();await photo('atlas');await press('go6');
  await tap('[data-item=watch]');await tap('#itemAction');await jump(4,16,41);
  await tap('#useDrug');await photo('water');await target('look');await photo('spray');
  const field=await p.locator('.apt-water').boundingBox();
  const reach=x=>p.touchscreen.tap(field.x+field.width*x,field.y+field.height*.62);
  await reach(.23);assert(!await p.evaluate(()=>saw.engine.f.hatch));
  await reach(.73);
  await press('saveBoth');await photo('ending');await close();
  await p.reload();await ready();
  assert(await p.evaluate(()=>saw.engine.s.ending===2&&saw.engine.f.finished));
  await tap('#nearby [data-apt=ending]');await close();
  await tap('#resetButton');await tap('#resetYes');
  await press('begin');await press('first4');await press('retreat');await press('take');
  assert(await p.evaluate(()=>saw.engine.s.retreat===4&&saw.engine.f.drug&&!saw.engine.f.loop));
  assert.deepEqual(errors,[]);await context.close();
}
