import assert from 'node:assert/strict';

export async function checkWorks(browser,base,out) {
  const context=await browser.newContext({viewport:{width:1200,height:900},hasTouch:true,locale:'ja-JP'});
  const p=await context.newPage(),errors=[];
  p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  p.setDefaultTimeout(4500);
  const tap=selector=>p.locator(selector).tap();
  const move=id=>tap('[data-move='+id+']');
  const target=id=>tap('#nearby [data-target='+id+']');
  const shot=async name=>{
    await p.waitForTimeout(160);
    await p.screenshot({path:new URL(name+'.png',out).pathname,fullPage:true});
  };
  const ready=()=>p.waitForFunction(()=>window.saw?.engine);
  const switchTo=async id=>{await tap('#chooseWork');await tap('[data-work='+id+']');await ready();};
  await p.goto(base);
  await p.locator('[data-work]').first().waitFor();
  assert((await p.locator('[data-work]').count())>=3);
  for(const width of [320,390,750,1200]){
    await p.setViewportSize({width,height:900});
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'library '+width);
  }
  await shot('library');
  await tap('[data-work=hoshimi]');await ready();
  await p.locator('#file').waitFor();await shot('opening');
  await tap('#dismiss');await shot('station');
  for(const width of [320,375,768,1000,1001,1920,1366,1280]){
    await p.setViewportSize({width,height:width===1366?768:800});
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'station '+width);
    const positions=await p.locator('.dpad button').evaluateAll(buttons=>buttons.map(b=>{
      const {x,y}=b.getBoundingClientRect();
      return [b.dataset.move,x,y];
    }));
    const xs=[...new Set(positions.map(b=>b[1]))].sort((a,b)=>a-b);
    const ys=[...new Set(positions.map(b=>b[2]))].sort((a,b)=>a-b);
    assert.deepEqual(positions.map(([id,x,y])=>[id,xs.indexOf(x),ys.indexOf(y)]),[
      ['strafe_left',0,0],['forward',1,0],['strafe_right',2,0],
      ['left',0,1],['back',1,1],['right',2,1]
    ],'direction pad '+width);
    if(width===1366)assert(await p.locator('.dpad').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight),'second row visible');
    if(width===375)await shot('phone');
  }
  await move('strafe_left');await target('turn');await move('forward');
  await shot('key-hook');
  await target('square_key');await tap('#dismiss');await target('manifest');await tap('#dismiss');await target('out');
  await move('strafe_right');await move('strafe_right');await target('turn');await target('enter');
  await target('timetable');await tap('#dismiss');await tap('#album');
  assert.equal(await p.locator('.document').count(),2);
  await p.getByText('今の風景と重ねる',{exact:true}).tap();
  await p.locator('#file input[type=range]').fill('70');
  await tap('#dismiss');
  await target('out');await move('strafe_left');await move('strafe_left');
  await tap('[data-item=manifest]');await tap('#compareItems');await tap('#pair-timetable');
  assert.equal(await p.locator('#tray .document').count(),2);await shot('documents');await tap('#closeBag');
  await target('cart');assert(await p.locator('[data-target=unlock]').isVisible());
  assert.equal(await p.locator('[data-target=push3]').count(),0);await tap('#dismiss');
  await tap('[data-item=cart_key]');await tap('#equip');
  await tap('#inspectButton');
  const box=await p.locator('#dungeon').boundingBox();
  await p.touchscreen.tap(box.x+box.width*.49,box.y+box.height*.76);
  await tap('[data-target=push3]');
  assert.equal(await p.evaluate(()=>saw.engine.state.trip.cart),3);
  await switchTo('free');await move('forward');await switchTo('night');await switchTo('hoshimi');
  assert.equal(await p.evaluate(()=>saw.engine.state.trip.cart),3);
  assert.equal(await p.evaluate(()=>saw.engine.state.flags.timetable),true);
  await tap('#wait');await move('forward');await move('forward');
  assert.equal(await p.evaluate(()=>saw.engine.state.location.y),2);
  await target('out');
  for(let i=0;i<4;i++)await tap('#wait');
  await tap('[data-item=photo]');
  const left=await p.evaluate(()=>saw.engine.state.trip.left);
  await p.waitForTimeout(1200);
  assert.equal(await p.evaluate(()=>saw.engine.state.trip.left),left);
  await tap('#closeBag');
  await shot('final-train');await move('forward');await shot('inside');
  await p.reload();await ready();assert.equal(await p.evaluate(()=>saw.engine.state.location.y),2);
  await move('forward');await move('strafe_left');await move('forward');
  await p.locator('#file').waitFor();assert.match(await p.innerText('#fileTitle'),/シャッター/);
  await tap('#dismiss');await p.reload();await ready();await p.locator('#file').waitFor();
  await tap('#dismiss');await tap('#resetButton');await tap('#resetYes');await tap('#dismiss');
  assert.equal(await p.evaluate(()=>saw.engine.state.trip.cart),1);
  assert.equal(await p.locator('[data-item=cart_key]').count(),0);
  await move('strafe_left');await target('turn');await move('forward');
  await target('square_key');await tap('#dismiss');await target('out');
  await target('cart');await tap('[data-target=unlock]');await tap('[data-target=push2]');
  assert.equal(await p.evaluate(()=>saw.engine.state.trip.cart),2);
  await switchTo('free');assert.equal(await p.evaluate(()=>saw.engine.state.location.y),8);
  await p.waitForFunction(()=>{
    const ctx=document.querySelector('#dungeon').getContext('2d');
    const pixels=ctx.getImageData(0,0,800,400).data;
    const colors=new Set();
    for(let i=0;i<pixels.length;i+=128)colors.add(pixels[i]+pixels[i+1]*256+pixels[i+2]*65536);
    return colors.size>100;
  });
  assert.deepEqual(errors,[]);await context.close();
}
