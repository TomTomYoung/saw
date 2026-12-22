import {EscapeEngine} from '../../core/engine.js';
import {moveLocation} from '../../core/geometry.js';
import {touches,DAY,WEEK,DOSE,stamp,site,places,route,crowd,present,people} from './schedule.js';

export const intro='日曜の夜、ひばり団地で女の人が飛び降りた。ゴミ捨て場の天窓を突き破って落ちたのは、五〇三号室の佐伯澪。\n\n向かいの棟から、窓の外に立つ澪を見た人がいた。日付が変わるころには、団地じゅうでそういう話になっていた。\n\n僕は、澪が飛び降りていないことを知っている。';
export const placesAction=['机の銀の箱','澪の玄関','階段の踊り場','水飲み場','引き戸','掲示板','フェンスの内側','待合ベンチ'];
const valid=(n,max)=>Number.isInteger(n)&&n>=0&&n<max;
export function restore(state,raw){
  const s=raw.estate,f=state.flags;
  if(!s||!Number.isFinite(s.time)||s.time<0||s.time>=WEEK||!Number.isFinite(s.left)||s.left<0||s.left>DOSE||
    !Number.isSafeInteger(s.lap)||s.lap<1||f.loop!==(s.lap>1)||!Number.isFinite(s.saved)||s.saved<0||
    ![1,5,30,120].includes(s.speed)||!valid(s.ending,3)||f.finished!==(s.ending>0)||
    !(s.retreat===-1||s.retreat===1||s.retreat===4)||f.blocked!==(s.retreat!==-1)||
    (!f.started&&(f.blocked||f.loop||s.time||s.saved||f.board||s.witnesses?.some(n=>n)))||
    (f.drug&&!f.blocked)||(s.left&&!f.drug)||(f.visitor&&!f.loop)||(f.glass||f.portrait)&&!f.drug||
    (f.hatch&&(!f.visitor||!f.drug))||(f.solved&&(!f.glass||!f.portrait))||
    (f.finished&&(!f.hatch||!f.solved||state.location.x!==1||state.location.y!==4))||
    !Array.isArray(s.witnesses)||s.witnesses.length!==4||s.witnesses.some(n=>!valid(n,4)))
    throw Error('ひばり団地の記録が不正です。');
  return {...state,estate:structuredClone(s)};
}
export class Estate extends EscapeEngine{
  constructor(world){
    super(world);
    this.state.estate={time:0,left:0,lap:1,speed:1,retreat:-1,witnesses:[0,0,0,0],ending:0,saved:0};
    this.panel=null;
  }
  get s(){return this.state.estate;}
  get f(){return this.state.flags;}
  get place(){return site(this.world,this.state.location);}
  get people(){return crowd(this.world,this.s.time);}
  get here(){return this.people.filter(n=>n.place===this.place);}
  get unseen(){return this.s.left>0;}
  log(line){this.note(stamp(this.s.time)+'　'+line);}
  begin(now=Date.now()){
    if(this.f.started)return false;
    this.f.started=true;this.s.saved=now;return true;
  }
  // Game seconds are independent of frame rate. Only a deliberate time jump
  // changes the local clock without consuming part of a dose.
  sync(now=Date.now()){
    const s=this.s;
    if(!this.f.started||this.f.finished||!Number.isFinite(now))return;
    const elapsed=Math.max(0,now-s.saved);s.saved=Math.max(now,s.saved);
    // After the first rollover even a suspended tab resumes at normal speed.
    const seconds=elapsed*.06,boundary=(WEEK-s.time)/s.speed;
    if(seconds>=boundary)this.elapse(WEEK-s.time+Math.max(0,seconds-boundary));
    else if(seconds)this.elapse(seconds*s.speed);
  }
  elapse(seconds){
    if(!this.f.started||this.f.finished||!Number.isFinite(seconds)||seconds<=0)return false;
    const s=this.s,old=s.time,active=this.unseen;
    const passed=Math.floor((old+seconds)/WEEK);
    s.time=(old+seconds)%WEEK;s.left=Math.max(0,s.left-seconds);
    if(active&&!this.unseen)this.log('指先に色が戻った。');
    if(passed){
      const first=!this.f.loop;
      this.f.loop=true;s.lap+=passed;s.speed=1;
      this.state.location={...this.world.start};this.inspect(false);this.selected=null;
      this.log('月曜、午前零時。五〇二の机の前に戻った。');
      this.panel=first?'loop':'again';
    }
    return true;
  }
  jump(d,h,m,sec){
    if(!this.f.loop||this.f.finished||!valid(d,7)||!valid(h,24)||!valid(m,60)||!valid(sec,60))return false;
    this.s.time=d*DAY+h*3600+m*60+sec;
    this.s.speed=1;this.inspect(false);this.equip(null);
    this.log(places[this.place]+'で時刻だけが変わった。');
    if(!this.f.visitor){this.f.visitor=true;this.panel='visitor';}
    return true;
  }
  travel(to){
    if(!valid(to,8)||!this.f.started||this.f.finished||this.busy)return false;
    this.inspect(false);this.equip(null);
    for(const dest of route(this.world,this.place,to).slice(1)){
      const p=this.state.location,[x,y]=this.world.zones[dest].rect;
      p.facing=x>p.x?'east':x<p.x?'west':y>p.y?'south':'north';
      if(!this.move('forward')||this.panel)return false;
    }
    return true;
  }
  move(direction){
    if(!this.f.started||this.f.finished)return false;
    const from=this.place,moved=super.move(direction);
    if(moved&&from!==this.place)this.elapse(60);
    if(!moved&&this.state.mode==='explore')this.hint='この先は通れない。団地図で道を確かめよう。';
    return moved;
  }
  get ahead(){
    return site(this.world,moveLocation(this.state.location,'forward'));
  }
  canPoint(type){return super.canPoint(type)||(!this.busy&&['click','pointerdown'].includes(type));}
  visibleTargets(){
    if(!this.f.started||this.f.finished)return [];
    const targets=this.here.map((n,i)=>({target:{id:'person'+n.id,label:people[n.id].name},rect:[(i+.5)*800/this.here.length-72,86,144,283]}));
    targets.push({target:{id:'look',label:placesAction[this.place]},rect:[0,0,800,400]});
    return targets.map(({target,rect:[x,y,w,h]})=>({target,rect:[x,y,w,h],point:target.id==='look'?{x:.5,y:.12}:{x:(x+w/2)/800,y:.55}}));
  }
  hitAt(point){
    const hit=point&&this.visibleTargets().find(({rect:[x,y,w,h]})=>point.x*800>=x&&point.x*800<x+w&&point.y*400>=y&&point.y*400<y+h);
    return hit?{target:hit.target,u:point.x,v:point.y}:null;
  }
  emit(type,target){
    if(type!=='click'||this.f.finished||!this.visibleTargets().some(o=>o.target.id===target.id))return false;
    this.panel=target.id;return true;
  }
  turnBack(){
    if(this.f.blocked||![1,4].includes(this.place))return false;
    this.f.blocked=true;this.s.retreat=this.place;
    this.log(places[this.place]+'で引き返した。澪から預かった銀の箱を思い出した。');return true;
  }
  take(){
    if(!this.f.blocked||this.f.drug||this.place!==0||this.f.finished)return false;
    this.f.drug=true;this.log('机の引き出しから、銀の箱を持ち出した。');return true;
  }
  dose(){
    if(!this.f.drug||this.f.finished||this.unseen)return false;
    this.s.left=DOSE;this.log('姿が消えた。足音は残る。');return true;
  }
  openAt(at=this.place){
    const job=at===4?'回収の立会い':at===1?'部屋の換気':at===6?'散水':null;
    return !!job&&present(this.world,this.s.time,at,job);
  }
  access(at=this.place){
    if(this.f.finished||this.place!==at||![1,4,6].includes(at))return 'away';
    if(at===6&&!this.f.visitor)return 'early';
    if(!this.openAt(at))return 'locked';
    return this.unseen?'inside':'seen';
  }
  collect(at,x,y){
    const result=this.access(at);
    if(result!=='inside')return result;
    if(at===6&&!touches(x,y))return 'miss';
    const key=({1:'portrait',4:'glass',6:'hatch'})[at];
    if(!this.f[key])this.log(({1:'澪の左耳に銀の三日月。',4:'カメラの写真に、同じ顔の女性が二人いる。',6:'水しぶきの中に、透明な船の輪郭を見つけた。'})[at]);
    this.f[key]=true;return key;
  }
  identify(side){
    if(!this.f.glass||!this.f.portrait||this.f.finished||!['left','right'].includes(side))return false;
    if(side!=='left')return false;
    if(!this.f.solved)this.log('天窓の下に駆け込んできたほうが、本物の澪だった。');
    this.f.solved=true;return true;
  }
  finish(choice){
    if(this.f.finished||!this.f.solved||!this.f.hatch||this.place!==6||!this.f.visitor||![1,2].includes(choice))return false;
    this.f.finished=true;this.s.ending=choice;this.s.left=0;this.s.speed=1;
    this.inspect(false);this.selected=null;
    this.log(choice===1?'救命艇の扉が開いた。':'澪と調査員を連れて、七日間の外へ出た。');return true;
  }
}
