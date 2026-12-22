import {EscapeEngine} from '../../core/engine.js';
import {FACES} from '../../core/geometry.js';
import {route,sites,position,placeOf,adjacent,direction,edges,controls,ids} from './plan.js';
import {people} from './lives.js';
import {eventHere,stories} from './neighbors.js';
import {worldAt,surroundings} from './traces.js';
import {clues,puzzles} from './deductions.js';
import {homes} from './homes.js';
import {sleeping} from './routines.js';
import {nextDoor,caught,personAt,tables,cartAt,soundAt,split,stamp,DAY,WEEK,DOSE} from './schedule.js';
export const speeds=[.25,1,5,30,120];
export const hull={x:584,y:252,rx:127,ry:96};
const within=(n,size)=>Number.isInteger(n)&&n>=0&&n<size;
const time=n=>Number.isFinite(n)&&n>=0&&n<WEEK;
const atHome=n=>n.private&&!n.moving&&!sleeping(n.act);
export function restore(base,raw){
  const s=raw.week,f=base.flags;
  if(!s||!placeOf(base.location)||!time(s.time)||!Number.isFinite(s.left)||s.left<0||s.left>DOSE||
    !speeds.includes(s.speed)||!Number.isFinite(s.saved)||s.saved<0||!Number.isSafeInteger(s.lap)||s.lap<1||
    !Number.isSafeInteger(s.pass)||s.pass<0||f.loop!==(s.lap>1)||f.visitor&&!f.loop||
    !within(s.ending,3)||f.finished!==(s.ending>0)||![-1,0,1,2,3,4,5,6].includes(s.tag)||
    ![null,'bin','r503'].includes(s.first)||f.blocked!==!!s.first||f.drug&&!f.blocked||
    !f.drug&&(s.left||f.glass||f.portrait)||(!f.started&&(f.blocked||s.saved||s.time||f.loop))||
    !Array.isArray(s.notes)||s.notes.length>2400||s.notes.some(r=>!time(r?.time)||!within(r.id,people.length)||!sites[r.at]||typeof r.act!=='string'||!within(r.mode,3))||
    !Array.isArray(s.takes)||s.takes.length!==7||s.takes.some((pair,d)=>!Array.isArray(pair)||pair.length!==2||pair.some(n=>n!==null&&(!within(n,s.pass+1))))||
    f.pair!==s.takes.some(([a,b])=>a!==null&&b!==null&&a!==b)||f.pair&&!f.loop||
    !Array.isArray(s.threads)||s.threads.length!==stories.length||s.threads.some(n=>!within(n,4))||
    !Array.isArray(s.rings)||s.rings.length>10||s.rings.some(r=>!time(r?.time)||!sites[r.at])||
    typeof s.notice!=='boolean'||s.tag>=0&&(!f.bell||!f.pair)||f.track&&s.tag<0||
    f.dock&&!f.visitor||f.finished&&(!f.track||!f.dock||!f.glass||!f.portrait||placeOf(base.location)!=='tower'))
    throw Error('団地の記録に矛盾があります');
  const {walked=[],unlocked=[]}=s;
  if(s.grid!==undefined&&s.grid!==1||s.guide!==undefined&&typeof s.guide!=='boolean'||!Array.isArray(walked)||new Set(walked).size!==walked.length||walked.some(k=>!ids.includes(k))||
    !Array.isArray(unlocked)||new Set(unlocked).size!==unlocked.length||unlocked.some(k=>!Object.values(controls).some(([v])=>v===k)))
    throw Error('探索記録が不正です');
  const rooms=s.rooms??{};
  if(!rooms||Array.isArray(rooms)||typeof rooms!=='object'||Object.entries(rooms).some(([id,v])=>!sites[id]?.home||!time(v))||
     s.alerts!==undefined&&(!Number.isSafeInteger(s.alerts)||s.alerts<0)||
     sites[placeOf(base.location)].home&&(!f.started||(!f.drug&&sites[placeOf(base.location)].home!=='r502')))throw Error('室内の記録が不正です');
  const {found={},solved=[]}=s;
  if(!found||typeof found!=='object'||Array.isArray(found)||
    Object.entries(found).some(([k,t])=>!Object.hasOwn(clues,k)||!time(t)||!Number.isInteger(t))||
    !Array.isArray(solved)||new Set(solved).size!==solved.length||
    solved.some(id=>!puzzles.find(p=>p.id===id)?.pair.every(k=>Object.hasOwn(found,k)))||
    (!f.started&&Object.keys(found).length))throw Error('物証の記録が不正です');
  return {...base,week:{grid:1,guide:false,walked:[],unlocked:[],alerts:0,rooms:{},found:{},solved:[],...structuredClone(s)}};
}
export class Week extends EscapeEngine{
  constructor(world){
    super(world);
    this.state.week={grid:1,guide:false,walked:[],unlocked:[],time:0,saved:0,left:0,speed:1,lap:1,pass:0,first:null,found:{},solved:[],notes:[],rooms:{},alerts:0,threads:stories.map(()=>0),
      takes:Array.from({length:7},()=>[null,null]),tag:-1,rings:[],notice:false,ending:0};
    this.panel=null;this.reveal();
  }
  reveal(){
    const {week,location:{x,y}}=this.state;
    if(!week)return;
    const id=placeOf({x,y});
    if(!week.walked.includes(id))week.walked.push(id);
    if(!this.state.seen.includes(x+','+y))this.state.seen.push(x+','+y);
  }
  startWalk(now=Date.now()){
    if(this.f.started)return false;
    this.f.started=true;this.s.saved=now;
    this.state.location=position('c52','east');this.reveal();
    this.log('五階の自宅前。東に澪の503号室がある。');return true;
  }
  operate(){
    const control=controls[this.place];
    if(!control||!this.f.started||this.f.finished||this.panel||this.s.unlocked.includes(control[0]))return false;
    this.s.unlocked.push(control[0]);this.log(control[3]);this.hint=control[3];return true;
  }
  blocked(step){
    if(step?.lock&&!this.s.unlocked.includes(step.lock))return step.reason;
    return '';
  }
  get s(){return this.state.week;}
  get f(){return this.state.flags;}
  get place(){return placeOf(this.state.location);}
  get unseen(){return this.s.left>0;}
  get flat(){return sites[this.place].home;}
  get environment(){
    const t=this.s.time;
    if(this._second!==t){this._world=worldAt(t);this._second=t;}
    return this._world;
  }
  get scene(){
    const world=this.environment,at=this.place;
    if(this._sceneWorld!==world||this._scenePlace!==at){
      this._scene=surroundings(at,world);this._sceneWorld=world;this._scenePlace=at;
    }
    return this._scene;
  }
  get door(){return this.environment.door(this.place);}
  recordClue(key){
    if(!this.f.started||this.f.finished||this.panel||!this.scene.evidence.includes(key)||this.noticeIntruder())return false;
    if(!Object.hasOwn(this.s.found,key)){
      this.s.found[key]=Math.floor(this.s.time);
      this.log('手帳に写した。'+clues[key][1]);
    }
    return true;
  }
  matchClues(keys){
    if(!Array.isArray(keys)||keys.length!==2||keys.some(k=>!Object.hasOwn(this.s.found,k)))return;
    return puzzles.find(p=>p.pair.every(k=>keys.includes(k)));
  }
  deduce(keys,choice){
    const puzzle=this.matchClues(keys);
    if(!puzzle||this.f.finished||this.panel||puzzle.answer!==choice)return false;
    if(!this.s.solved.includes(puzzle.id)){
      this.s.solved.push(puzzle.id);
      this.log('二つの物証がつながった。'+puzzle.title);
    }
    return true;
  }
  get here(){
    const place=this.place,site=sites[place];
    return people.map(p=>personAt(p.id,this.s.time)).filter(n=>!n.away&&
      (n.place===place||site.key==='in'&&n.door===site.home&&n.entering));
  }
  get local(){
    const owner=people.find(p=>p.home===this.place);
    if(!owner)return;
    const n=personAt(owner.id,this.s.time);
    if(atHome(n)&&sites[n.at].home===this.place)return n;
  }
  get sounds(){
    if(!this.flat)return [];
    const next=routeTo=>route(this.place,routeTo).steps;
    return people.map(p=>personAt(p.id,this.s.time)).filter(n=>sites[n.place].home===this.flat&&
      n.place!==this.place&&next(n.place).length===1&&!sleeping(n.act));
  }
  nextOpening(){
    if(!this.f.started||this.f.finished||this.panel||!homes[this.place]||this.place==='r502')return false;
    if(!this.door){
      const n=nextDoor(this.place,this.s.time);
      if(!n)return false;
      this.elapse(n.start-this.s.time);
    }
    this.s.speed=.25;return !!this.door;
  }
  noticeIntruder(from=this.s.time){
    if(!this.flat||this.unseen||this.f.finished)return false;
    const who=caught(this.place,from,this.s.time);
    if(!who)return false;
    this.state.location=position(this.flat,'south');this.reveal();this.s.alerts++;this.s.speed=1;
    this.hint='';this.inspect(false);this.witness=who.name;this.panel='caught';
    this.log(this.witness+'に見つかり、廊下へ出た。');return true;
  }
  examine(){
    if(!this.flat||this.panel||this.f.finished||this.noticeIntruder())return false;
    if(!Object.hasOwn(this.s.rooms,this.place)){
      this.s.rooms[this.place]=Math.floor(this.s.time);
      this.log(sites[this.place].name+'を調べた。');
    }
    return true;
  }
  get gathered(){
    return this.place==='hall'&&this.environment.fixtures.projector.state==='running'&&this.here.filter(n=>!n.moving).length===people.length;
  }
  photo(){
    if(!this.gathered||this.unseen||this.f.finished||this.f.album)return false;
    this.f.album=true;this.log('絹さんに代わってシャッターを切った。');return true;
  }
  get encounter(){return eventHere(this.s.time,this.place,this.here);}
  get today(){return split(this.s.time).d;}
  get cart(){return cartAt(this.s.time);}
  get ringing(){return this.s.tag===this.today&&this.cart?.i>=0?soundAt(this.s.time,this.place):null;}
  get vantage(){return this.place==='car5'?0:this.place==='l5'||this.place==='c52'||this.place==='c53'?1:-1;}
  get greeting(){
    return this.vantage>=0&&this.cart?.i===0&&!this.cart.moving&&personAt(3,this.s.time).effect==='lift';
  }
  get open(){
    if(this.door||this.place==='r502')return true;
    const {gate,hose}=this.environment.fixtures;
    return this.place==='bin'&&(gate?.state==='open'||this.s.unlocked.includes('hatch'))||this.place==='tower'&&hose?.state==='on';
  }
  log(text){this.note(stamp(this.s.time,true)+'　'+text);}
  begin(to,now=Date.now()){
    if(this.f.started||!['bin','r503'].includes(to))return false;
    this.f.started=true;this.s.guide=true;this.s.saved=now;this.travel(to);
    this.f.blocked=true;this.s.first=to;this.log(sites[to].name+'で引き返した。');return true;
  }
  take(){
    if(this.place!=='r502_work'||this.f.drug||!this.f.blocked)return false;
    this.f.drug=true;this.log('澪に預かった銀の箱を持ち出した。');return true;
  }
  dose(){
    if(!this.f.drug||this.unseen||this.f.finished)return false;
    this.s.left=DOSE;this.log('手の甲に一滴。姿が消えた。');return true;
  }
  sync(now=Date.now()){
    const s=this.s;
    if(!this.f.started||this.f.finished||!Number.isFinite(now)||now<=s.saved)return;
    const delta=(now-s.saved)*.03;s.saved=now;
    const boundary=(WEEK-s.time)/s.speed;
    this.elapse(delta<boundary?delta*s.speed:WEEK-s.time+(delta-boundary));
  }
  elapse(seconds){
    const s=this.s;
    if(!this.f.started||this.f.finished||!Number.isFinite(seconds)||seconds<=0)return false;
    const sum=s.time+seconds,passed=Math.floor(sum/WEEK),active=this.unseen,exposed=s.time+s.left;
    s.time=sum%WEEK;s.left=Math.max(0,s.left-seconds);
    if(active&&!this.unseen)this.log('指先に色が戻った。');
    if(passed){
      this.panel=this.f.loop?'again':'loop';this.f.loop=true;
      s.pass+=passed;s.lap+=passed;s.speed=1;this.inspect(false);this.state.location=position('r502','south');this.reveal();
      this.log('割れた瓶の音。七日前と同じ月曜だ。');
    }else if(!this.unseen)this.noticeIntruder(exposed);
    return true;
  }
  jump(d,h,m,sec){
    if(!this.f.loop||this.f.finished||!within(d,7)||!within(h,24)||!within(m,60)||!within(sec,60))return false;
    this.s.time=d*DAY+h*3600+m*60+sec;this.s.pass++;this.s.speed=1;this.inspect(false);
    const caughtNow=this.noticeIntruder();
    if(!this.f.visitor){this.f.visitor=true;this.panel=caughtNow?'caughtVisitor':'visitor';}
    this.log(sites[this.place].name+'で時計の針を動かした。');return true;
  }
  stepTo(step){
    if(!step||this.place!==step.from)return false;
    const actual=edges[this.place].find(v=>v.to===step.to);
    if(!actual)return false;
    const reason=this.blocked(actual);
    if(reason){this.hint=reason;return false;}
    const entry=actual.via==='door'&&sites[actual.to].home;
    if(entry&&entry!=='r502'){
      if(!this.door||!this.unseen||this.s.left<=4||this.door.end-this.s.time<4){
        this.hint=!this.door?'鍵が掛かっている。':'透明なうちに、戸が開いたところを通る。';return false;
      }
      this.s.speed=.25;
      this.log(homes[entry].n+'号室の戸が閉まる前に入り込んだ。');
    }
    this.state.location=position(step.to,direction(step.from,step.to)??this.state.location.facing);
    this.reveal();this.elapse(actual.via==='door'?4:actual.seconds);this.hint='';
    return !this.panel;
  }
  travel(to){
    if(!sites[to]||!this.f.started||this.f.finished||this.panel)return false;
    const lift=this.place.startsWith('car')&&to.startsWith('car');
    if(to===this.place)return true;
    if((!this.s.guide&&!lift)||sites[this.place].service||sites[to].service){
      const next=edges[this.place].find(n=>n.to===to);
      if(!next){this.hint='ここからは一歩ずつ進む。';return false;}
      this.inspect(false);return this.stepTo({from:this.place,...next});
    }
    const dest=sites[to].home;
    if(dest&&dest!==this.flat&&dest!=='r502'&&(this.place!==dest||sites[to].key!=='in')){
      this.hint='まず玄関前へ行き、戸が開いた時に入ろう。';return false;
    }
    this.inspect(false);
    for(const step of route(this.place,to).steps)if(!this.stepTo(step))return false;
    return true;
  }
  move(key){
    if(!this.f.started||this.f.finished||this.panel||this.state.mode!=='explore')return false;
    if(key==='left'||key==='right')return super.move(key);
    const j=FACES.indexOf(this.state.location.facing),shift={forward:0,back:2,strafe_left:3,strafe_right:1}[key];
    const to=adjacent(this.place,FACES[(j+shift)%4]);
    if(!to){this.hint='こちらには通路がない。';return false;}
    const face=this.state.location.facing;
    const edge=edges[this.place].find(v=>v.to===to);
    const ok=this.stepTo({from:this.place,...edge});
    if(ok){
      this.state.location.facing=face;
      this.checkFirst();
    }
    return ok;
  }
  checkFirst(){
    if(this.f.started&&!this.f.blocked&&!this.panel&&['r503','bin'].includes(this.place)){
      this.f.blocked=true;this.s.first=this.place;this.panel='blocked';
      this.log(sites[this.place].name+'で引き返した。');
    }
  }
  observe(n,mode=0){
    const knock=n?.private&&mode===1&&this.local?.id===n.id;
    if(!n||n.away||n.moving||this.place!==n.place&&!knock||this.f.finished)return;
    const notes=this.s.notes,act=knock?'玄関で応対':n.act,at=this.place;
    const prior=notes.find(r=>r.id===n.id&&r.act===act&&r.at===at&&r.mode===mode&&split(r.time).d===this.today);
    if(prior)return;
    notes.unshift({time:Math.floor(this.s.time),id:n.id,act,at,mode});
    if(notes.length>1800)notes.pop();
  }
  follow(id){
    const now=this.here.find(n=>n.id===id);
    if(!now||this.f.finished)return {kind:'gone'};
    const table=tables[id],steps=[];
    let index=now.index;
    while(index<table.length&&!table[index].away&&!table[index].moving)index++;
    if(index===table.length)return {kind:'home'};
    const leave=table[index].start;
    if(leave-this.s.time>60){
      this.elapse(leave-this.s.time-45);this.s.speed=1;
      return {kind:'ready'};
    }
    if(!this.unseen)return {kind:'seen'};
    if(leave>this.s.time)this.elapse(leave-this.s.time);
    // Going indoors or boarding at this stop can end a tail without a walk.
    if(table[index].away)return {kind:'bus',steps};
    while(table[index]?.moving){
      const leg=table[index++];
      if(leg.door&&leg.entering&&this.place===leg.door){
        this.s.speed=.25;
        return {kind:'threshold',steps};
      }
      if(!this.unseen||this.s.left<=leg.end-this.s.time){
        this.elapse(this.s.left);return {kind:'lost',steps};
      }
      this.elapse(leg.end-this.s.time);
      if(this.panel)return {kind:'lost',steps};
      this.state.location=position(leg.to,direction(leg.at,leg.to)??this.state.location.facing);
      this.reveal();steps.push(leg.to);
    }
    const dest=personAt(id,this.s.time);
    if(!dest.away)this.observe(dest);
    this.log(people[id].name+'の後を追って'+sites[this.place].name+'へ。');
    return {kind:dest.away?'bus':'arrived',steps};
  }
  collect(){
    if(this.f.finished||!this.unseen||this.panel)return false;
    const field=this.place==='bin'&&this.open?'glass':this.place==='r503_work'?'portrait':null;
    if(!field)return false;
    this.f[field]=true;this.log(field==='glass'?'天窓の下に二人と、二本の細い筋。':'鏡台の写真を記録した。');return true;
  }
  recordGreeting(){
    if(!this.greeting||this.f.finished)return 'miss';
    const i=this.vantage,s=this.s,pair=s.takes[this.today];
    if(i===0&&!this.unseen)return 'seen';
    if(pair[1-i]===s.pass&&!this.f.pair)return 'late';
    if(pair[i]===null)pair[i]=s.pass;
    this.log((i?'廊下から':'かごの中から')+'、航の「お先にどうぞ」を聞いた。');
    this.f.pair=s.takes.some(([a,b])=>a!==null&&b!==null&&a!==b);
    return this.f.pair?'pair':i?'hall':'inside';
  }
  borrow(){
    if(this.f.bell||this.f.finished||this.unseen||!(this.here.some(n=>n.id===5)||this.local?.id===5))return false;
    this.f.bell=true;this.log('佐久間から小さな鈴を借りた。');return true;
  }
  tag(){
    if(!this.f.pair||!this.f.bell||!this.unseen||!this.greeting||this.f.finished)return false;
    this.s.tag=this.today;this.s.rings=[];this.log('戸の隙間を横切る何かに鈴を留めた。');return true;
  }
  listen(){
    const r=this.ringing;
    if(!r?.local||r.moving||this.f.finished)return false;
    if(!this.s.rings.some(a=>a.at===this.place))this.s.rings.push({at:this.place,time:Math.floor(this.s.time)});
    if(this.place==='tower'){this.f.track=true;this.log('鈴が芝の上で止まった。時計に帰着の信号が残った。');}
    return true;
  }
  touch(x,y){
    if(this.place!=='tower'||!this.f.visitor||!this.unseen||this.f.finished||!(this.f.water||this.open))return false;
    if(!(((x-hull.x)/hull.rx)**2+((y-hull.y)/hull.ry)**2<=1))return false;
    this.f.dock=true;this.log('水の落ちないところに、救命艇の扉。');return true;
  }
  finish(choice){
    const f=this.f;
    if(!f.dock||!f.track||!f.glass||!f.portrait||f.finished||this.place!=='tower'||![1,2].includes(choice))return false;
    f.finished=true;this.s.ending=choice;this.s.left=0;this.s.speed=1;this.inspect(false);
    this.log('七日間の先に、新しい朝が来た。');return true;
  }
  canPoint(type){return super.canPoint(type)||['click','pointerdown','pointerup'].includes(type);}
  get finds(){
    return this.scene.evidence.map((key,i)=>({key,x:i?646:154,y:326,known:Object.hasOwn(this.s.found,key)}));
  }
  visibleTargets(){
    if(!this.f.started||this.f.finished)return [];
    const all=this.here;
    const targets=all.map((n,i)=>{
      const room=sites[this.place],seated=!n.moving&&['work','l'].includes(room.key);
      const w=800/all.length,x=seated?214:w*(i+.5);
      const half=seated?115:Math.min(w/2,86);
      return {target:{id:'p'+n.id,label:people[n.id].name},point:{x:x/800,y:.54},rect:[x-half,53,2*half,320]};
    });
    for(const {key,x,y} of this.finds){
      targets.unshift({target:{id:'find-'+key,label:clues[key][1]},point:{x:x/800,y:y/400},rect:[x-60,y-55,120,106]});
    }
    if(this.state.mode==='explore'){
      for(const [id,label,x,y,w,h] of [['left','左を向く',0,100,90,215],['right','右を向く',710,100,90,215],['forward','一歩進む',270,315,260,85]])
        targets.unshift({target:{id,label},point:{x:(x+w/2)/800,y:(y+h/2)/400},rect:[x,y,w,h]});
    }
    targets.push({target:{id:'look',label:'周囲を調べる'},point:{x:.5,y:.1},rect:[0,0,800,400]});
    return targets;
  }
  hitAt(p){
    const hit=p&&this.visibleTargets().find(({rect:[x,y,w,h]})=>p.x*800>=x&&p.x*800<x+w&&p.y*400>=y&&p.y*400<y+h);
    return hit?{target:hit.target,u:p.x,v:p.y}:null;
  }
  emit(type,target){
    if(type!=='click'||this.f.finished)return false;
    this.sync();
    if(!this.panel){
      if(['left','right','forward'].includes(target.id))this.move(target.id);
      else this.panel=target.id;
    }
    return true;
  }
}
