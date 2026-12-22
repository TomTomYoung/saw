import {EscapeEngine} from '../../core/engine.js';
import {FACES} from '../../core/geometry.js';

export const intro='嵐が明けた朝、桟橋の下から歌が聞こえた。空鯨の仔が一頭、群れに置いていかれたのだ。\n\n私はこの島の鐘守。雲の向こうの母親に、親子の歌を届けるのが仕事だ。';
export const places=['北の鐘楼','東の楽器工房','南の桟橋','西の風車小屋'];
export const marks=['雫','月','太陽','星'];
export const pitch=[62,66,69,71];
export const compass=[3,2,0,1]; // crest at each point, clockwise from north
export const vanes=[1,2,0,3];    // left to right on the pipe organ
export const calf=[1,null,null,2,3,null];
export const stars=[[12,31],[30,11],[52,32],[73,21],[88,44]];
export const discs=[
  {name:'白波',points:[[12,31],[30,11],[52,32],[73,46],[88,22]],line:[null,0,1,null,null,3]},
  {name:'朝凪',points:stars.map(([x,y])=>[100-x,56-y]),line:[null,2,0,null,null,1]},
  {name:'夕立',points:[[12,31],[30,42],[52,24],[73,40],[88,14]],line:[null,3,2,null,null,0]}
];
export const family=1;
export const song=calf.map((v,i)=>v??discs[family].line[i]);
export const sounds=notes=>notes.map(n=>pitch[n]??null);
export const aligned=values=>vanes.every((mark,i)=>compass[values[i]]===mark);
export const site=({x,y})=>y===1?0:x===3?1:y===3?2:x===1?3:-1;
const valid=n=>Number.isInteger(n)&&n>=0&&n<4;
const sequence=(data,max)=>Array.isArray(data)&&data.length<=max&&data.every(valid);
const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);

export function restore(state,raw){
  const {vanes:dirs,disc,notes}=raw.sky??{}, f=state.flags;
  if(!sequence(dirs,4)||dirs.length!==4||!sequence(notes,6)||![-1,0,1,2].includes(disc)||
    f.disc!==(disc!==-1)||(f.disc&&!f.wind)||(f.wind&&!aligned(dirs))||
    (notes.length&&(!f.recorded||!f.disc))||
    (f.finished&&(!same(notes,song)||disc!==family||site(state.location)!==0||state.location.facing!=='north')))
    throw Error('空鯨の島の保存内容が壊れています。');
  return {...state,sky:{vanes:[...dirs],disc,notes:[...notes]}};
}

export class SkyEngine extends EscapeEngine {
  constructor(world){
    super(world);
    this.state.sky={vanes:[0,3,1,2],disc:-1,notes:[]};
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
    if(direction===-1?from===-1:from!==-1||!valid(direction))return false;
    this.inspect(false);
    p.facing=FACES[direction===-1?(from+2)%4:direction];
    return this.move('forward');
  }
  visibleTargets(){
    const p=this.state.location,place=site(p),facing=FACES.indexOf(p.facing),out=[];
    const put=(id,label,x,y,w,h)=>out.push({target:{id,label},rect:[x,y,w,h],point:{x:(x+w/2)/800,y:(y+h/2)/400}});
    if(this.state.flags.finished)return out;
    if(place===-1){
      put('rose','足元の方位盤',283,308,234,91);
      put('path',places[facing]+'へ',54,42,690,260);
    }else if((place+2)%4===facing){
      put('back','四つ辻へ',70,35,655,350);
    }else if(place!==facing)put('vista','雲の切れ間',40,44,720,305);
    else if(place===2){
      put('whale','仔クジラ',101,66,654,243);
      put('log','桟橋の杭',5,126,92,225);
    }else if(place===1){
      put('player','蓄音機',190,7,345,345);
      put('book','工房の記録',1,273,186,123);
    }else if(place===3)put('organ','風見鳥の送風機',176,34,592,363);
    else put('bells','四つの鐘',105,50,602,325);
    return out;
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
      if(meta?.item!=='shell'||target.id!=='whale'||!this.record())return false;
      this.panel='song';return true;
    }
    if(target.id==='path')return this.travel(FACES.indexOf(this.state.location.facing));
    if(target.id==='back')return this.travel(-1);
    if(target.id==='rose'&&!this.state.flags.compass){
      this.state.flags.compass=true;this.note('四つ辻の方位盤に紙を当て、拓本を取った。');
    }
    this.panel=target.id;
    return true;
  }
  trace(){
    if(!this.at(2))return false;
    if(!this.state.flags.traced)this.note('仔の胸びれにきらめく星を手帳に写した。');
    this.state.flags.traced=true;return true;
  }
  record(){
    if(!this.at(2)||!this.owns('shell'))return false;
    if(!this.state.flags.recorded)this.note('音貝に仔の歌が残った。鳴き声の合間に、何かを待っている。');
    this.state.flags.recorded=true;return true;
  }
  turn(i){
    if(!this.at(3)||!valid(i)||this.state.flags.wind)return false;
    const dirs=this.state.sky.vanes;
    dirs[i]=(dirs[i]+1)%4;return true;
  }
  pumpWind(){
    if(!this.at(3)||this.state.flags.wind||!aligned(this.state.sky.vanes))return false;
    this.state.flags.wind=true;
    this.note('風が四本の管を抜けた。工房と鐘楼に空気が流れていく。');
    return true;
  }
  borrow(index){
    if(!this.at(1)||!this.state.flags.wind||![0,1,2].includes(index))return false;
    const sky=this.state.sky;
    if(sky.disc!==index){
      sky.notes=[];sky.disc=index;this.state.flags.disc=true;
      this.note('工房で母鯨の音盤「'+discs[index].name+'」を借りた。');
    }
    return true;
  }
  strike(index){
    const {flags:f,sky}=this.state;
    if(!this.at(0)||!f.disc||!f.recorded||!valid(index)||sky.notes.length>=6)return false;
    sky.notes.push(index);return true;
  }
  undo(all=false){
    if(!this.at(0))return;
    if(all)this.state.sky.notes=[];else this.state.sky.notes.pop();
  }
  call(){
    const {flags:f,sky}=this.state;
    if(!this.at(0)||!f.recorded||!f.wind||!f.disc||sky.notes.length!==6)return false;
    if(!same(sky.notes,calf.map((v,i)=>v??discs[sky.disc].line[i])))return 'notes';
    if(sky.disc!==family)return 'family';
    f.finished=true;this.inspect(false);this.selected=null;
    this.note('七つ目の音は、雲の下から返ってきた。');return 'home';
  }
}
