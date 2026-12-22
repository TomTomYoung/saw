import {intro,cards,collected,objective,destination,nextMove,attemptOrder,solutionHint,depart,resume} from './core/night.js';
import {timeLabel} from './core/patrol.js';

const $=id=>document.getElementById(id);
const one=selector=>document.querySelector(selector);
const words={forward:'↑ 前へ',left:'↶ 左を向く',right:'↷ 右を向く',inspect:'調べる'};
function element(tag,text,cls='') {
  const el=document.createElement(tag);
  el.className=cls;
  el.textContent=text;
  return el;
}
function button(text,action,cls) {
  const b=element('button',text,cls);
  b.onclick=action;
  return b;
}
function ticket(card,found) {
  const slip=element('div','',found?'ticket':'ticket blank');
  slip.append(element('strong',found?card.mark:'？'),element('b',card.place),
    element('span',found?timeLabel(cards,card):card.zone+'・未回収'));
  if (found) slip.append(element('p',card.line));
  return slip;
}

export function attachNight({world,getEngine,investigate,save,render}) {
  const file=$('file'), body=$('fileBody'), guide=$('guide'), nearby=$('nearby');
  let guided=new URLSearchParams(location.search).get('guide')==='on', shownEnding=false;
  document.body.classList.add('night');
  document.title='最後の当直｜旧館探索';
  one('.edition').textContent='旧館探索';
  one('.floor-heading').hidden=true;
  one('.masthead nav').prepend($('caseLink'));
  $('caseLink').href='?case=free';
  $('caseLink').textContent='自由探索';
  $('shift').hidden=$('prompts').hidden=false;
  one('.field-note').replaceChildren(element('span','当直日誌','eyebrow'),element('p',intro));
  one('.map-legend').lastElementChild.textContent='■ 未回収　□ 回収済';
  one('.map-legend').lastElementChild.setAttribute('aria-label','塗りつぶしの四角は未回収、白抜きは回収済み');
  one('footer').replaceChildren(element('span','旧館探索　／　最後の当直'),element('span','自由探索とは別に保存します。'));
  $('resetConfirm').querySelector('p').textContent='この短編の巡回票と結末の記録を消して最初から始めますか？';
  $('help').prepend(element('p','巡回票を集めて管理室から退館します。進む方向に迷ったら「道案内」を押し、光ったボタンを順に押してください。目の前の設備は名前のボタンから直接調べられます。'));

  function show(title,text,tag='当直日誌') {
    $('fileTag').textContent=tag;
    $('fileTitle').textContent=title;
    $('fileText').textContent=text;
    body.replaceChildren();
    if (!file.open) file.showModal();
    file.scrollTop=0;
    $('fileTitle').focus({preventScroll:true});
  }
  function close() {
    const engine=getEngine();
    file.close();
    if (engine.busy) {
      engine.advance();
      if (!engine.busy) engine.inspect(false);
    }
    render();
    save();
    if (!file.open) $('dungeon').focus({preventScroll:true});
  }
  file.oncancel=e=>{e.preventDefault();close();};
  file.onkeydown=e=>{
    e.stopPropagation();
    if (e.target.tagName!=='BUTTON' && ['Enter',' '].includes(e.key)) {
      e.preventDefault();
      if (!e.repeat && !['order','return','depart'].includes(getEngine().message?.form)) close();
    }
  };
  $('dismiss').onclick=close;
  function showEnding() {
    const f=getEngine().state.flags;
    shownEnding=true;
    show(f.answered?'肩車':'留守番',f.answered?
      '明け方、守衛長が退館票を二枚受け取った。「お母さん、背が伸びたねえ」\n訂正しようとして、やめた。ガラスに映った私の肩で、小さな私が眠っていた。片目だけ、薄く開けて。':
      '夜が明けて、旧館の取り壊しが始まった。ポケットに紙の舟が一つ。開くと、裏に私の名前がひらがなで書いてある。\nいまも、電話を取るたびに、最初の一声は「お待たせ」になる。',
      '退館　／　結末 '+(Number(f.alone)+Number(f.together))+' / 2');
    body.append(button('鉄扉が開いた直後からやり直す',()=>{
      resume(getEngine());shownEnding=false;close();
    },'gold'),element('p','見つけた結末は手帳に残ります。'));
  }
  function book() {
    const f=getEngine().state.flags;
    show('巡回手帳',intro+'\n'+objective(f),'夜勤　／　18時から翌朝');
    const grid=element('div','','tickets');
    for (const c of cards) grid.append(ticket(c,f[c.id]));
    body.append(grid,element('p','退館の記録　'+(f.alone?'留守番':'未読')+'　／　'+(f.together?'肩車':'未読')));
    if (f.finished) body.append(button('今回の結末を読む',showEnding,'gold'));
    else body.append(button('探索に戻る',close,'gold'));
  }
  $('notebook').onclick=book;
  function departure() {
    const engine=getEngine(),f=engine.state.flags;
    body.append(button(f.answered?'二人で退館する':'一人で退館する',()=>{
      if (!depart(engine)) return;
      save();render();
    },'gold'));
    if (!f.answered) body.append(button('南側通路の内線へ向かう',()=>{
      guided=true;close();
    }));
  }
  function puzzle(form) {
    const back=form==='return', seq=[];
    const last=getEngine().lastEvent;
    if (!back && last?.type==='use' && last.target==='staff_door') seq.push(last.item);
    const display=element('div','','slots'), keys=element('div','','keys');
    const feedback=element('p','','feedback');
    feedback.setAttribute('role','status');
    const undo=button('一つ戻す',()=>{seq.pop();update();});
    const clear=button('並べ直す',()=>{seq.length=0;update();});
    const submit=button(back?'呼び出す':'照合する',()=>{
      const engine=getEngine();
      if (!attemptOrder(engine,seq)) {
        feedback.textContent=back?'「それじゃ、おうちに帰れないよ」　押す順を変えてみよう。':'四枚とも戻ってきた。日付が変わるところをもう一度確かめよう。';
        seq.length=0;
        update(true);
        return;
      }

      save();render();
      if (back) {
        show('受話器の下に','「遅いよ、おかあさん」\n私が幼いころ着ていた赤い上着。膝を曲げると、小さな手が背中にしがみついた。管理室から、二人で帰ろう。','内線　／　応答あり');
        body.append(button('子どもを背負う',close,'gold'));
      } else {
        show('鉄扉が開いた','冷たい夜風が吹き込む。南側通路で内線が鳴っている。退館票には、私の名が二行。片方は、ひらがなだ。','巡回完了');
        body.append(button('南側通路の内線へ向かう',()=>{guided=true;close();},'gold'),
          button('このまま鉄扉を調べる',()=>{close();const door=nearby.querySelector('[data-target="staff_door"]');door?.click();}));
      }
    },'gold');
    function update(keep=false) {
      display.replaceChildren(...cards.map((_,i)=>{
        const c=cards.find(card=>card.id===seq[i]);
        return element('span',c?(back?c.mark:c.place):String(i+1),c?'filled':'');
      }));
      for (const b of keys.children) b.disabled=seq.includes(b.dataset.card);
      undo.disabled=clear.disabled=!seq.length;
      submit.disabled=seq.length!==4;
      if (!keep) feedback.textContent=seq.length===4?'順番が決まったら「'+submit.textContent+'」を押してください。':'';
    }
    for (const c of cards) {
      const b=button('',()=>{seq.push(c.id);update();});
      b.dataset.card=c.id;
      b.append(element('strong',c.mark),element('b',c.place),element('span',timeLabel(cards,c)));
      keys.append(b);
    }
    const buttons=element('div','','choices');
    buttons.append(undo,clear,submit);
    const help=element('details','');
    const answer=element('details','');
    answer.append(element('summary','答えを見る'),element('p',solutionHint(form)));
    help.append(element('summary','ヒントを見る'),element('p',back?'集票機に差した最後の一枚を、最初に押します。':'23時50分の15分後は、翌日の0時05分です。'),answer);
    body.append(display,keys,buttons,feedback,help);
    update();
  }
  function openMessage(msg) {
    show(msg.title,msg.text,msg.form==='slip'?'巡回票を手帳に綴じた':'旧館　／　調査記録');
    if (['order','return'].includes(msg.form)) puzzle(msg.form);
    else if (msg.form==='depart') departure();
    else body.append(button('探索に戻る',close,'gold'));
  }
  function markMap() {
    const ctx=$('map').getContext('2d'), f=getEngine().state.flags;
    for (const t of world.targets) {
      if (!cards.some(c=>c.id===t.id)) continue;
      const {x,y,side}=t.wall;
      const cx=22+18*x, cy=21+18*y+(side==='north'?-9:9);
      ctx.fillStyle=f[t.id]?'#81b199':'#f5dc9a';
      ctx.fillRect(cx-5,cy-5,10,10);
      if (f[t.id]) {ctx.fillStyle='#162117';ctx.fillRect(cx-3,cy-3,6,6);}
    }
  }
  function refresh(visible) {
    const engine=getEngine(),f=engine.state.flags;
    markMap();
    $('count').textContent=collected(f).length+' / 4';
    $('objective').textContent=objective(f);
    if (!f.power && (engine.state.location.x!==6 || engine.state.location.y!==9 || engine.state.location.facing!=='north')) {
      $('objective').textContent='南側通路の配電盤を調べ、集票機に電気を通す。';
    }
    $('guide').disabled=f.finished;
    $('guide').setAttribute('aria-pressed',String(guided));
    const id=destination(f);
    const target=world.targets.find(t=>t.id===id);
    const inspect=engine.state.mode==='inspect';
    const step=target && guided ? nextMove(world,engine.state.location,target) : null;
    const here=visible.some(v=>v.target.id===id);
    for (const b of document.querySelectorAll('[data-move]')) {
      b.classList.toggle('suggested',!here && !inspect && b.dataset.move===step);
      if (f.finished) b.disabled=true;
    }
    if (f.finished) $('inspectButton').disabled=true;
    $('inspectHelp').textContent=inspect?'画面の設備を選択':'画面を直接調べる';
    const route=$('route');
    if (guided && target) route.textContent=target.label+'　'+(here?'今調べられます':inspect?'調査を終える':words[step]);
    else route.textContent=f.finished?'退館済み':engine.hint || (visible.length?'調べられるもの':'周囲を見回すか「道案内」を押してください。');
    nearby.replaceChildren();
    if (!f.finished) for (const v of visible) {
      const label=f[v.target.id]&&v.target.filedName?v.target.filedName+'（再読）':v.target.label;
      const b=button(label,()=>investigate(v.point));
      b.dataset.target=v.target.id;
      b.classList.toggle('suggested',guided && v.target.id===id);
      nearby.append(b);
    }
    if (f.finished) nearby.append(button('結末を読む',showEnding));
    if (f.finished && !shownEnding) showEnding();
    else if (engine.message && !file.open) openMessage(engine.message);
  }
  guide.onclick=()=>{guided=!guided;render();};
  return {refresh,reset(){guided=false;shownEnding=false;}};
}
