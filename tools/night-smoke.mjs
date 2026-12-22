import assert from 'node:assert/strict';

export async function checkNight(browser,url,out) {
  const errors=[];
  const context=await browser.newContext({viewport:{width:375,height:790},hasTouch:true,isMobile:true,locale:'ja-JP'});
  const p=await context.newPage();
  p.setDefaultTimeout(5000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  const tap=selector=>p.locator(selector).tap();
  const action=name=>p.getByRole('button',{name,exact:true}).tap();
  const follow=async()=>{
    for(let step=0;step<55;step++) {
      await tap('.suggested');
      if(await p.locator('#file').isVisible()) return;
    }
    throw Error('道案内で到達しませんでした。');
  };
  const photo=async name=>p.screenshot({path:new URL(name+'.png',out).pathname});
  const ordinary=()=>p.evaluate(()=>localStorage.getItem('saw.escape.v1'));
  await p.goto(url);
  await p.waitForFunction(()=>window.saw?.engine);
  await tap('[data-move=forward]');
  const before=await ordinary();
  assert.equal(JSON.parse(before).location.y,8);
  await tap('#caseLink');
  await p.locator('#shift').waitFor();
  assert.match(p.url(),/case=night/);
  await tap('#notebook');
  await p.keyboard.press('ArrowLeft');
  await p.keyboard.press('Escape');
  assert.match(await p.innerText('#position'),/北向き/);
  await tap('#guide');
  await follow();
  assert.match(await p.innerText('#fileTitle'),/配電盤/);
  await tap('#dismiss');
  for (let i=1;i<=4;i++) {
    await follow();
    assert.match(await p.innerText('#fileTag'),/手帳/);
    await tap('#dismiss');
    if (i===2) {
      await p.reload();
      await tap('#guide');
    }
    assert.equal(await p.innerText('#count'),i+' / 4');
  }
  await photo('06-slips');
  await tap('[data-item=badge]');await tap('#flip-badge');
  assert.match(await p.innerText('#tray'),/帰り/);
  await tap('#compareItems');await tap('#pair-east_notice');await tap('#flip-east_notice');
  assert.match(await p.innerText('#tray'),/掲示板/);
  await tap('#closeBag');await tap('[data-item=office_window]');await tap('#equip');
  await follow();
  assert.equal(await p.innerText('.slots span:first-child'),'西の窓');
  await action('一つ戻す');
  await photo('07-sort');
  const order=['office_window','east_notice','storage_vent','east_window'];
  const sort=async ids=>{
    for(const id of ids)await tap('[data-card="'+id+'"]');
    await tap('.choices .gold');
  };
  await sort([...order].reverse());
  assert.match(await p.innerText('.feedback'),/戻って/);
  await sort(order);
  await action('このまま鉄扉を調べる');
  await action('一人で退館する');
  await p.reload();
  await p.locator('#file').waitFor();
  assert.equal(await p.innerText('#fileTitle'),'留守番');
  await action('鉄扉が開いた直後からやり直す');
  await tap('#guide');
  await follow();
  assert.match(await p.innerText('#fileTitle'),/受話器/);
  await sort(order);
  assert.match(await p.innerText('.feedback'),/帰れない/);
  await sort([...order].reverse());
  await action('子どもを背負う');
  await follow();
  await action('二人で退館する');
  assert.equal(await p.innerText('#fileTitle'),'肩車');
  assert.match(await p.innerText('#fileTag'),/2 \/ 2/);
  await photo('08-departure');
  await tap('#dismiss');
  await tap('#resetButton');await tap('#resetYes');
  assert.equal(await p.innerText('#count'),'0 / 4');
  assert.equal(await ordinary(),before);
  for(const width of [320,375,768,1280]){
    await p.setViewportSize({width,height:780});
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  await tap('#caseLink');
  await p.waitForFunction(()=>window.saw?.engine);
  assert.match(await p.innerText('#position'),/06, 08/);
  assert.deepEqual(errors,[]);
  await context.close();
  console.log('Night shift: touch navigation, overnight ledger, retry, both endings, separate save and reset passed.');
}
