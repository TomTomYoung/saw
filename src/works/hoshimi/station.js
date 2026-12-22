import {EscapeEngine} from '../../core/engine.js';
import {moveLocation} from '../../core/geometry.js';

export const names=['','西','中央','東'];
export const times=['23:40','23:43','23:45','23:49','23:52','23:56'];
export const limit=35;
export const intro='明日、星見駅は取り壊される。祖父の形見のカメラで、最後に一枚撮っておこう。\n\nシャッターを切った。顔を上げたとき、廃駅に明かりが灯っていた。線路の向こう、改札の先にだけ、見覚えのある町の信号が見える。';
const fresh=()=>({phase:0,cart:1,unlocked:false,lap:1,left:limit});
export function doors({phase,cart},x){
  const freight=phase===1||(phase===5&&x!==2);
  const passengers=phase===3||(phase===5&&x!==1);
  return {freight,passengers,near:freight&&x===cart,far:passengers};
}
export function restore(state,raw){
  const {phase,cart,lap,left}=raw.trip||{}, {location:p,flags:f}=state;
  if(![1,2,3].includes(cart)||!Number.isInteger(phase)||!times[phase]||
    !Number.isSafeInteger(lap)||lap<1||!Number.isInteger(left)||left<1||left>limit||
    (p.y<=2&&!doors({phase,cart},p.y===1?3:p.x).near)||
    (p.y===1&&phase!==5)||(f.finished&&(p.y!==1||p.x!==2||p.facing!=='north')))
    throw Error('停車位置が正しくありません。');
  // Before the key existed a cart already moved away from the west was usable.
  const legacy=raw.trip.unlocked===undefined;
  const unlocked=legacy ? cart!==1 : raw.trip.unlocked;
  if(legacy&&unlocked&&!state.inventory.includes('cart_key'))state.inventory.push('cart_key');
  if(typeof unlocked!=='boolean'||(unlocked&&!state.inventory.includes('cart_key'))||(!unlocked&&cart!==1))
    throw Error('台車の錠前の状態が不正です。');
  return {...state,trip:{phase,cart,unlocked,lap,left}};
}
// Each rectangle is expressed in the same 800 x 400 plane as the scene.
export function objects(state){
  const {x,y,facing}=state.location,{phase,cart}=state.trip;
  const result=[];
  function put(id,label,l,t,w,h){
    const target={id,label};
    result.push({target,rect:[l,t,w,h],point:{x:(l+w/2)/800,y:(t+h/2)/400}});
  }
  if(state.flags.finished)return result;
  if(y===3&&facing==='north'){
    if(phase%2===0)put('view',['','丸時計','改札口','赤いポスト'][x],190,48,420,182);
    else put('train','車両を調べる',115,47,570,208);
    if(x===cart)put('cart','台車',275,258,288,112);
    put('pedal','踏み板',126,268,137,100);
  }
  if(y===3&&facing==='south')put('enter',['','西の荷扱所','海辺のベンチ','東の詰所'][x],200,75,400,260);
  if(y===4&&facing==='south'){
    if(x===1&&!state.inventory.includes('cart_key'))put('square_key','真鍮の角鍵',595,72,105,148);
    if(x===1)put('manifest','発送控',240,60,320,257);
    if(x===2)put('bench','ベンチ',170,175,460,170);
    if(x===3)put('timetable','望遠鏡',186,82,430,234);
  }
  if(y===2&&facing==='north')put('inside','車内の奥',175,65,450,270);
  if(y===1&&facing==='north')put(x===2?'exit':'view',['','丸時計','改札を抜ける','赤いポスト'][x],150,51,500,292);
  return result;
}
export class StationEngine extends EscapeEngine {
  constructor(world){super(world);this.state.trip=fresh();this.state.log=[intro];}
  visibleTargets(){return objects(this.state);}
  hitAt(point){
    if(!point)return null;
    const v=this.visibleTargets().find(({rect:[l,t,w,h]})=>point.x*800>=l&&point.x*800<=l+w&&point.y*400>=t&&point.y*400<=t+h);
    return v?{target:v.target,u:point.x,v:point.y}:null;
  }
  emit(type,target,meta){
    if(type==='use'){
      const {trip,location:p,flags}=this.state;
      if(meta.item!=='cart_key'||!this.owns(meta.item)||target.id!=='cart'||trip.phase%2||
        p.y!==3||p.x!==trip.cart||p.facing!=='north'||this.busy||flags.finished)return false;
      const text=trip.unlocked?'錠前はもう開いている。':'角鍵を回すと、荷台の錠前が外れた。';
      trip.unlocked=true;
      this.queue.push({op:'message',form:'cart',title:'台車',text});
      this.pump();return true;
    }
    if(type!=='click'||this.state.flags.finished)return false;
    const {trip,flags,location:{x}}=this.state;
    const {near,far}=doors(trip,x);
    const lines={
      view:['','時計の下に、風で舞い上がった切符が一枚。','改札の向こうで信号が青に変わった。線路は一本。跨線橋も地下道も見当たらない。','丸い赤いポストだ。足元の黒い台座に、潮が白くこびりついている。'][x],
      train:near?'手前の引き戸が開いている。敷居には二本の擦り傷がある。':far?'向こうで扉が開く音がした。こちらには、取っ手もない。':'車両の横腹には「荷」の文字。引き戸は閉まっている。',
      pedal:trip.cart===x?'前輪の下で板が沈んでいる。すぐ脇の白い灯が眩しい。':'小さな板が床から浮いている。すぐ脇の灯は消えている。',
      square_key:'発送控の脇の釘に、真鍮の角鍵が掛かっていた。革紐ごと外してポケットに入れた。',
      cart:trip.phase%2?'停車中は車輪に留め金が掛かっている。':!trip.unlocked?'押しても動かない。取っ手に四角い鍵穴と、荷扱所の焼き印。':'荷台には古い車輪の跡が二本。取っ手を持ち上げると、軽く動いた。',
      manifest:'油染みのある発送控。最後の二行だけは、まだインクが乾いていない。',
      timetable:'レンズの向こう、待合室の壁に時刻表がある。',
      bench:'潮風に混じって、遠くからレールの響きが伝わってくる。',
      inside:far?'戸口の向こうで、改札鋏が鳴っている。':'鉄板の向こうで足音がする。左右の車両に通じる戸もない。',
      exit:'改札をくぐった瞬間、シャッターの音の続きがした。\n\n目の前には錆びた線路。古い写真の端に、見覚えのある靴先が少しだけ写っている。\n\n今日、私が履いてきた靴だ。'
    };
    if(target.id==='square_key')this.give('cart_key');
    if(target.id==='enter'){this.inspect(false);return this.move('forward');}
    if(['manifest','timetable'].includes(target.id))flags[target.id]=true;
    if(target.id==='pedal')flags.wheel=true;
    if(target.id==='exit')flags.finished=true;
    this.queue.push({op:'message',form:target.id,title:target.label,text:lines[target.id]});
    this.pump();return true;
  }
  move(direction){
    const {location:p,trip,flags}=this.state;
    if(flags.finished||this.busy||this.state.mode!=='explore')return false;
    const to=moveLocation(p,direction);
    if(!to)return false;
    const block=hint=>{this.hint=hint;return false;};
    if(p.x!==to.x&&(p.y===2||p.y===4))return block('仕切りがある。横には抜けられない。');
    if(p.y===1&&to.y===2)return block('列車はもう動き始めた。');
    if(p.y!==to.y&&(p.y===2||to.y===2)){
      const d=doors(trip,p.x);
      if(Math.max(p.y,to.y)===3&&!d.near)return block(trip.phase%2?'こちらの扉は閉じている。':'足元は線路だ。ホームの端で足を止めた。');
      if(Math.min(p.y,to.y)===1&&(!d.far||!d.near))return block('ここからは通れない。');
    }
    if(p.y===1&&p.x===2&&to.y===0&&p.facing==='north')return this.emit('click',{id:'exit',label:'改札を抜ける'});
    if(!super.move(direction))return block(p.y===3?'ホームは柵で行き止まりだ。':'これ以上は進めない。');
    if(to.y!==p.y){
      if(to.y===2)this.note('金属の床が、靴の下でごとりと鳴った。');
      if(to.y===1)this.note('駅舎側に降り立った。町の音が聞こえる。');
      if(to.y===4)this.note(['','窓の下に古い帳面がある。','背後から波の音がする。','望遠鏡が待合室の方を向いている。'][to.x]);
    }
    return true;
  }
  push(x){
    const {location:p,trip}=this.state;
    if(!trip.unlocked||![1,2,3].includes(x)||p.y!==3||p.x!==trip.cart||p.facing!=='north'||trip.phase%2||this.busy||this.state.flags.finished)return false;
    const last=trip.cart;
    if(last===x)return false;
    trip.cart=x;p.x=x;this.state.flags.wheel=true;
    this.reveal();this.note(names[last]+'の灯が消えた。カチリ。'+names[x]+'の踏み板が沈み、白い灯がついた。');
    return true;
  }
  wait(){
    const {trip:t,location:p,flags}=this.state;
    if(this.busy||flags.finished||p.y<3)return false;
    this.inspect(false);
    if(t.phase===5){
      this.state.trip={...fresh(),unlocked:t.unlocked,lap:t.lap+1};this.state.location={...this.world.start};
      this.reveal();this.note('零時の鐘。腕時計は23時40分に戻った。カメラの写真は残っている。');
    }else{
      t.phase++;t.left=limit;
      this.note(['','貨車が停まった。どこかで重い引き戸が滑る。','貨車が去った。車輪の留め金が外れた。','旅客の足音が、線路の向こうに響く。','列車の最後尾の赤い灯が小さくなった。','長い汽笛。今夜最後の列車が到着した。'][t.phase]);
    }
    return true;
  }
  tick(){
    const {trip,location,flags,mode}=this.state;
    if(this.busy||mode!=='explore'||flags.relaxed||flags.finished||trip.phase!==5||location.y===1)return false;
    if(--trip.left>0)return false;
    if(location.y===2)this.state.location={...location,y:3,facing:'north'};
    trip.phase=4;trip.left=limit;this.inspect(false);this.reveal();
    this.note('発車のベルが遠ざかる。目を開けると、時計は最終列車が来る前に戻っていた。');return true;
  }
}
