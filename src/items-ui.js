import {icon,paper} from './item-art.js';
const $=id=>document.getElementById(id);
function node(tag,text,cls){
  const el=document.createElement(tag);
  if(text)el.textContent=text;
  if(cls)el.className=cls;
  return el;
}
function button(label,fn,id){
  const b=node('button',label);b.onclick=fn;
  if(id)b.id=id;
  return b;
}
export function inventoryUI(getEngine,render,adapter){
  const dialog=$('bagDialog'), grid=$('items'), tray=$('tray'), actions=$('itemActions');
  const backs=new Set();
  let first,other,stacked,last='';
  function tile(i,fn){
    const b=button('',fn);
    b.append(icon(i),node('span',i.name));b.dataset.item=i.id;return b;
  }
  function face(i){
    const back=backs.has(i.id);
    const el=node('section'),art=node('div',null,'itemArt');
    el.append(node('h3',i.name),art);
    const custom=!back&&adapter?.itemView?.(i);
    if(back){
      const note=node('div',null,'reverse');
      if(i.icon==='badge')note.append(node('b','行き　○ → ○ → ○ → ○'),node('b','帰り　○ ← ○ ← ○ ← ○'));
      note.append(node('p',i.back));art.append(note);
    }else if(custom instanceof Node)art.append(custom);
    else if(custom)art.innerHTML=custom;
    else if(i.paper)art.append(paper(i.paper));
    else if(i.icon==='slip'){
      const slip=node('div',null,'ticket');
      slip.append(node('strong',i.mark),node('b',i.place),node('span',i.time));art.append(slip);
    }else art.append(icon(i));
    if(!back)el.append(node('p',i.text));
    if(i.back)el.append(button(back?'表に戻す':'裏返す',()=>{if(back)backs.delete(i.id);else backs.add(i.id);show();},'flip-'+i.id));
    return el;
  }
  function show(){
    const e=getEngine();
    tray.replaceChildren();actions.replaceChildren();
    tray.classList.toggle('pair',Boolean(other&&!stacked));
    $('bagTitle').textContent=stacked?'守衛室の枠 ＋ 内線表の原紙':other?'見比べる':'アイテムを調べる';
    const pair=[first,other].filter(Boolean), mask=pair.find(i=>i.paper?.windows), sheet=pair.find(i=>i.paper?.matrix);
    if(stacked)tray.append(paper({...mask.paper,matrix:sheet.paper.matrix}));
    else {
      tray.append(face(first));
      if(other)tray.append(face(other));
    }
    const action=!e.state.flags.finished&&adapter?.itemAction?.(first,other);
    if(action)actions.append(button(action.label,()=>{dialog.close();action.run();},'itemAction'));
    if(other){
      if(mask&&sheet&&mask.paper.set===sheet.paper.set)actions.append(button(stacked?'離す':'重ねる',()=>{
        stacked=!stacked;backs.clear();show();
      },'overlay'));
      actions.append(button('一つに戻す',()=>{other=null;stacked=false;show();}));
    }else{
      if(first.tool&&!e.state.flags.finished)actions.append(button('手に持つ',()=>{
        e.equip(first.id);dialog.close();render({scene:false});
      },'equip'));
      if(adapter?.album&&['camera','photo'].includes(first.id))
        actions.append(button('カメラを開く',()=>{dialog.close();adapter.album();}));
      if(e.items.length>1)actions.append(button('見比べる',()=>{
        actions.replaceChildren(node('p','並べて見るアイテムを選ぶ'));
        for(const i of e.items)if(i.id!==first.id)actions.append(button(i.name,()=>{other=i;show();},'pair-'+i.id));
        actions.append(button('戻る',show));
      },'compareItems'));
    }
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
  }
  $('putAway').onclick=()=>{getEngine().equip(null);render({scene:false});};
  $('closeBag').onclick=()=>dialog.close();
  return ()=>{
    const e=getEngine(),items=e.items,held=items.find(i=>i.id===e.selected);
    const key=JSON.stringify([items.map(i=>i.id),e.selected]);
    $('inHand').hidden=!held;
    if(held)$('handName').textContent=held.name+' を使う場所を選択';
    $('inventory').hidden=!e.world.items?.length;
    if(last===key)return;
    last=key;
    grid.replaceChildren();
    $('itemCount').textContent=items.length+' 点';
    for(const i of items){
      const b=tile(i,()=>{first=i;other=null;stacked=false;backs.clear();show();});
      if(i===held)b.classList.add('held');
      grid.append(b);
    }
    for(let n=items.length;n<6;n++)grid.append(node('span',null,'vacant'));
  };
}
