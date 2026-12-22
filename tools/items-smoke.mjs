import assert from 'node:assert/strict';

// Walk the complete optional case using only player controls. Reopen the
// collected papers after a reload, then verify both the code and the key.
export async function checkItems(browser,url,out){
  const context=await browser.newContext({viewport:{width:375,height:820},hasTouch:true,isMobile:true,locale:'ja-JP'});
  const p=await context.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(5500);
  const tap=q=>p.locator(q).tap();
  const item=id=>tap('[data-item="'+id+'"]');
  const visit=id=>tap('#nearby [data-target="'+id+'"]');
  const walk=async keys=>{for(const k of keys)await p.keyboard.press(k);};
  const shot=name=>p.screenshot({path:new URL(name+'.png',out).pathname});
  const ready=()=>p.waitForFunction(()=>window.saw?.engine);
  await p.goto(url);await ready();
  await walk('a');await visit('entrance_notice');await tap('#advance');
  await item('mask');await tap('#flip-mask');
  assert.match(await p.innerText('#tray'),/東倉庫/);
  await walk('w');assert.equal(await p.evaluate(()=>saw.engine.state.location.y),9);
  await p.keyboard.press('Escape');
  await walk('dwd');await item('torch');await tap('#equip');await visit('power_panel');
  assert.match(await p.innerText('#messageText'),/使えそうにない/);
  assert.equal(await p.evaluate(()=>saw.engine.state.flags.power),false);
  await tap('#advance');await visit('power_panel');await tap('#advance');
  await walk('awwweeeeessssqdd');
  await item('torch');await tap('#equip');
  const board=await p.locator('#dungeon').boundingBox();
  await p.touchscreen.tap(board.x+board.width/2,board.y+board.height/2);
  await tap('#advance');
  await p.reload();await ready();
  await item('sheet');await tap('#compareItems');await tap('#pair-mask');
  await shot('papers');await tap('#overlay');await shot('overlay');
  assert.deepEqual(await p.locator('.window').allTextContents(),['2','4','3']);
  await tap('#closeBag');
  await walk('aaewwwwqqqqqssa');
  await visit('intercom');
  const input=p.locator('#dial input');
  await input.fill('123');await tap('#dial button');assert.match(await p.innerText('#dial p'),/応答/);
  await input.fill('432');await tap('#dial button');await tap('#advance');
  await walk('dwwwwww');
  await item('guard_key');await tap('#equip');await visit('staff_door');
  assert.match(await p.innerText('#messageTitle'),/管理室の奥/);await tap('#advance');
  await p.reload();await ready();
  assert.equal(await p.evaluate(()=>saw.engine.state.appearances.staff_door),'open');
  await visit('staff_door');await tap('#advance');
  await p.setViewportSize({width:1200,height:900});
  await shot('opened');
  await tap('#resetButton');await tap('#resetYes');
  assert.equal(await p.locator('#items button').count(),1);
  assert.deepEqual(errors,[]);await context.close();
  console.log('Items: wrong use, torch, both cards, overlay, keypad, unlock, reload and reset passed.');
}
