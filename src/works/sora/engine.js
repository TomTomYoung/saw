import {EscapeEngine} from '../../core/engine.js';
import {FACES} from '../../core/geometry.js';
import {calf,compatible,voiceAt,exposure,closest,heading,song} from './sky.js';

export const intro='嵐が去った。桟橋の下で、空鯨の仔がひと声鳴いて、長いこと待った。もうふた声。\n\nいつもなら、あの間に母親の低い声が入る。\n\n私は島の鐘守だ。霧ではぐれた親子に、二頭の歌を鐘で聴かせて、ここが港だと知らせる。';
export const places=['北の観測塔','東の星図室','南の桟橋','西の風車小屋'];
export const marks=['雫','月','太陽','星'];
export const site=({x,y})=>y===1?0:x===3?1:y===3?2:x===1?3:-1;
const inRange=(x,max)=>Number.isInteger(x)&&x>=0&&x<max;
const bearing=d=>inRange(d,8);
const validList=(a,max,accept)=>Array.isArray(a)&&a.length<=max&&a.every(accept);
export function restore(state,raw){
  const s=raw.sky,f=state.flags;
  const active=a=>a.includes(s.dir);
  const observed=a=>validList(a,3,d=>bearing(d)&&!!voiceAt(s,d))&&new Set(a).size===a.length;
  if(!s||!bearing(s.seed)||!bearing(s.dir)||!inRange(s.day,1000000)||s.day<1||
    typeof s.night!=='boolean'||!(s.pin===-1||bearing(s.pin))||
    !observed(s.heard)||!observed(s.found)||!observed(s.frames)||
    s.found.some(d=>!s.frames.includes(d))||s.frames.length&&!f.charted||
    f.logged!==!!s.heard.length||f.sighted!==!!s.found.length||
    !validList(s.notes,6,n=>inRange(n,4))||
    s.notes.length&&(!s.night||!f.recorded||!active(s.heard)||!active(s.found)||!compatible(voiceAt(s)))||
    f.finished&&(s.notes.length!==6||song.some((v,i)=>s.notes[i]!==v)||site(state.location)!==0||state.location.facing!=='north'))
    throw Error('空鯨の島の保存内容が壊れています。');
  return {...state,sky:structuredClone(s)};
}

export class SkyEngine extends EscapeEngine {
  constructor(world,seed=Math.floor(Math.random()*8)){
    super(world);
    this.state.sky={seed,dir:0,day:1,night:false,pin:-1,heard:[],frames:[],found:[],notes:[]};
    this.panel=null;
  }
  at(i){
    const p=this.state.location;
    return site(p)===i&&p.facing===FACES[i]&&!this.state.flags.finished;
  }
  move(direction){
    if(this.state.flags.finished)return false;
    const moved=super.move(direction);
    if(!moved&&!this.busy&&this.state.mode==='explore')this.hint='足元は雲の海だ。';
    return moved;
  }
  travel(direction){
    if(this.state.flags.finished||this.busy)return false;
    const p=this.state.location,from=site(p);
    if(direction===-1?from===-1:from!==-1||!inRange(direction,4))return false;
    this.inspect(false);
    p.facing=FACES[direction===-1?(from+2)%4:direction];
    return this.move('forward');
  }
  visibleTargets(){
    const p=this.state.location,place=site(p),facing=FACES.indexOf(p.facing),out=[];
    const put=(id,label,x,y,w,h)=>out.push({target:{id,label},rect:[x,y,w,h],point:{x:(x+w/2)/800,y:(y+h/2)/400}});
    if(this.state.flags.finished)return out;
    if(place===-1)put('path',places[facing]+'へ',0,0,800,400);
    else if((place+2)%4===facing)put('back','四つ辻へ',0,0,800,400);
    else if(place!==facing)put('vista','雲の海',0,0,800,400);
    else if(place===2){
      put('whale','仔クジラ',77,36,723,340);
      put('log','桟橋の杭',0,135,77,260);
    }else if(place===1)put('book','星図台',0,10,800,390);
    else if(place===3)put('mill','風車番の日誌',0,20,800,380);
    else {
      put('scope','望遠鏡',170,0,630,400);
      put('bells','塔の鐘',0,0,170,400);
    }
    return out;
  }
  canPoint(type){
    return super.canPoint(type)||(!this.busy&&!this.state.flags.finished&&['pointerdown','click'].includes(type));
  }
  hitAt(point){
    if(!point)return null;
    const x=point.x*800,y=point.y*400;
    const obj=this.visibleTargets().find(({rect:[u,v,w,h]})=>x>=u&&y>=v&&x<u+w&&y<v+h);
    return obj?{target:obj.target,u:point.x,v:point.y}:null;
  }
  emit(type,target,meta){
    if(!['click','use'].includes(type)||this.busy||!this.visibleTargets().some(o=>o.target.id===target.id))return false;
    if(type==='use'){
      if(meta?.item==='shell'&&target.id==='whale'&&this.record()){this.panel='child';return true;}
      if(target.id!=='scope'||!['atlas','compass','shell'].includes(meta?.item))return false;
      this.panel=meta.item==='atlas'?'overlay':'scope';return true;
    }
    if(target.id==='path')return this.travel(FACES.indexOf(this.state.location.facing));
    if(target.id==='back')return this.travel(-1);
    this.panel=target.id;return true;
  }
  record(){
    if(!this.at(2)||!this.owns('shell'))return false;
    if(!this.state.flags.recorded)this.note('音貝に仔の声を残した。間を空けて、誰かが歌うのを待っている。');
    this.state.flags.recorded=true;return true;
  }
  takeAtlas(){
    if(!this.at(1))return false;
    if(!this.state.flags.charted)this.note('東の星図室で、望遠鏡に重ねる宵の星図を借りた。');
    this.state.flags.charted=true;return true;
  }
  wait(){
    if(this.busy||this.state.flags.finished)return false;
    const s=this.state.sky;
    s.night=!s.night;
    if(!s.night)s.day=Math.min(s.day+1,999999);
    s.dir=0;s.notes=[];this.selected=null;this.inspect(false);
    this.note(s.night?'日が沈み、海の底からかすかに光が昇ってくる。':'夜が明けた。鯨たちはまた雲の下へ潜った。');
    return true;
  }
  aim(d){
    if(!this.at(0)||!bearing(d))return false;
    const s=this.state.sky;
    if(s.dir!==d)s.notes=[];
    s.dir=d;return true;
  }
  pin(){
    if(!this.at(0)||!this.owns('compass'))return false;
    const s=this.state.sky;
    s.pin=s.dir;this.note('羅針盤に留め針を打った。'+heading(s.dir)+'。');return true;
  }
  hear(){
    const s=this.state.sky;
    if(!this.at(0)||s.night||!voiceAt(s))return false;
    if(!s.heard.includes(s.dir)){
      s.heard.push(s.dir);this.state.flags.logged=true;
      this.note(heading(s.dir)+'　昼の潮吹きと、雲の下の声を記録した。');
    }
    return true;
  }
  // First expose the plate at the missing star, then track the shifting lights.
  sight(x,y){
    const s=this.state.sky,d=s.dir;
    if(!this.at(0)||!s.night||!this.owns('atlas')||![x,y].every(Number.isFinite))return false;
    if(s.found.includes(d))return 'found';
    const tracking=s.frames.includes(d);
    const plate=exposure(s.seed,d,tracking);
    const points=tracking?[...plate.lights,...plate.stars]:[...plate.hidden,...plate.stars];
    const p=closest(points,x,y,tracking?16:20);
    if(!p)return 'outside';
    if(plate.stars.includes(p))return 'fixed';
    if(!tracking){
      s.frames.push(d);this.note(heading(d)+'　星が一つ見えない。望遠鏡に乾板を差し込んだ。');
      return 'plate';
    }
    s.found.push(d);this.state.flags.sighted=true;
    this.note(heading(d)+'　光の群れの中に、泳いでいる空鯨を見つけた。');
    return 'found';
  }
  ready(){
    const {sky:s,flags:f}=this.state;
    return this.at(0)&&s.night&&f.recorded&&s.heard.includes(s.dir)&&s.found.includes(s.dir)&&compatible(voiceAt(s));
  }
  strike(i){
    if(!this.ready()||!inRange(i,4)||this.state.sky.notes.length>=6)return false;
    this.state.sky.notes.push(i);return true;
  }
  undo(all=false){
    if(!this.ready())return;
    if(all)this.state.sky.notes=[];else this.state.sky.notes.pop();
  }
  call(){
    const {flags:f,sky:s}=this.state;
    if(!this.ready()||s.notes.length!==6)return false;
    if(!s.notes.every((v,i)=>v===(calf[i]??voiceAt(s)[i])))return 'notes';
    f.finished=true;this.inspect(false);this.selected=null;
    this.note('七つ目の音は、二頭がそろって海へ帰る合図になった。');return 'home';
  }
}
