import {EscapeEngine} from '../../core/engine.js';
import {FACES} from '../../core/geometry.js';
import {route,sites,position,placeOf,adjacent,direction} from './plan.js';
import {people} from './lives.js';
import {eventHere,stories} from './neighbors.js';
import {crowd,personAt,tables,visible,cartAt,soundAt,morning,split,stamp,DAY,WEEK,DOSE} from './schedule.js';
export const speeds=[.25,1,5,30,120];
export const hull={x:584,y:252,rx:127,ry:96};
const within=(n,size)=>Number.isInteger(n)&&n>=0&&n<size;
const time=n=>Number.isFinite(n)&&n>=0&&n<WEEK;
const atHome=n=>n.private&&!['就寝','仮眠','昼寝','二度寝','早寝','寝坊'].includes(n.act);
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
  return {...base,week:structuredClone(s)};
}
export class Week extends EscapeEngine{
  constructor(world){
    super(world);
    this.state.week={time:0,saved:0,left:0,speed:1,lap:1,pass:0,first:null,notes:[],threads:stories.map(()=>0),
      takes:Array.from({length:7},()=>[null,null]),tag:-1,rings:[],notice:false,ending:0};
    this.panel=null;
  }
  get s(){return this.state.week;}
  get f(){return this.state.flags;}
  get place(){return placeOf(this.state.location);}
  get unseen(){return this.s.left>0;}
  get here(){return crowd(this.s.time).filter(p=>p.place===this.place);}
  get local(){return people.map(p=>personAt(p.id,this.s.time)).find(p=>p.at===this.place&&atHome(p));}
  get gathered(){
    return this.place==='hall'&&this.today===6&&this.here.filter(n=>!n.moving).length===people.length;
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
    return this.vantage>=0&&this.cart?.i===0&&!this.cart.moving&&personAt(3,this.s.time).act==='五階の朝刊';
  }
  get open(){
    const act=({bin:'資源回収',r503:'換気',tower:'散水'})[this.place];
    return !!act&&this.here.some(n=>n.act===act&&!n.moving);
  }
  log(text){this.note(stamp(this.s.time,true)+'　'+text);}
  begin(to,now=Date.now()){
    if(this.f.started||!['bin','r503'].includes(to))return false;
    this.f.started=true;this.s.saved=now;this.travel(to);
    this.f.blocked=true;this.s.first=to;this.log(sites[to].name+'で引き返した。');return true;
  }
  take(){
    if(this.place!=='r502'||this.f.drug||!this.f.blocked)return false;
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
    const sum=s.time+seconds,passed=Math.floor(sum/WEEK),active=this.unseen;
    s.time=sum%WEEK;s.left=Math.max(0,s.left-seconds);
    if(active&&!this.unseen)this.log('指先に色が戻った。');
    if(passed){
      this.panel=this.f.loop?'again':'loop';this.f.loop=true;
      s.pass+=passed;s.lap+=passed;s.speed=1;this.inspect(false);this.state.location=position('r502','south');
      this.log('割れた瓶の音。七日前と同じ月曜だ。');
    }
    return true;
  }
  jump(d,h,m,sec){
    if(!this.f.loop||this.f.finished||!within(d,7)||!within(h,24)||!within(m,60)||!within(sec,60))return false;
    this.s.time=d*DAY+h*3600+m*60+sec;this.s.pass++;this.s.speed=1;this.inspect(false);
    if(!this.f.visitor){this.f.visitor=true;this.panel='visitor';}
    this.log(sites[this.place].name+'で時計の針を動かした。');return true;
  }
  stepTo(step){
    if(!step||this.place!==step.from)return false;
    this.state.location=position(step.to,direction(step.from,step.to)??this.state.location.facing);
    this.reveal();this.elapse(step.seconds);this.hint='';
    return !this.panel;
  }
  travel(to){
    if(!sites[to]||!this.f.started||this.f.finished||this.panel)return false;
    this.inspect(false);
    for(const step of route(this.place,to).steps)if(!this.stepTo(step))return false;
    return true;
  }
  move(key){
    if(!this.f.started||this.f.finished||this.state.mode!=='explore')return false;
    if(key==='left'||key==='right')return super.move(key);
    const j=FACES.indexOf(this.state.location.facing),shift={forward:0,back:2,strafe_left:3,strafe_right:1}[key];
    const to=adjacent(this.place,FACES[(j+shift)%4]);
    if(!to){this.hint='こちらには通路がない。';return false;}
    const face=this.state.location.facing;
    const ok=this.travel(to);if(ok)this.state.location.facing=face;return ok;
  }
  observe(n,mode=0){
    if(!n||n.away||n.moving||this.place!==n.place||this.f.finished)return;
    const notes=this.s.notes,act=n.private?'玄関で応対':n.act;
    const prior=notes.find(r=>r.id===n.id&&r.act===act&&r.at===n.place&&r.mode===mode&&split(r.time).d===this.today);
    if(prior)return;
    notes.unshift({time:Math.floor(this.s.time),id:n.id,act,at:n.place,mode});
    if(notes.length>2400)notes.pop();
  }
  follow(id){
    const now=this.here.find(n=>n.id===id);
    if(!now||this.f.finished)return {kind:'gone'};
    const table=tables[id],steps=[];
    let index=now.index;
    while(index<table.length&&visible(table[index])&&!table[index].moving)index++;
    if(index===table.length)return {kind:'home'};
    const leave=table[index].start;
    if(leave-this.s.time>60){
      this.elapse(leave-this.s.time-45);this.s.speed=1;
      return {kind:'ready'};
    }
    if(!this.unseen)return {kind:'seen'};
    if(leave>this.s.time)this.elapse(leave-this.s.time);
    // Going indoors or boarding at this stop can end a tail without a walk.
    if(!visible(table[index]))return {kind:table[index].away?'bus':'home',steps};
    while(table[index]?.moving){
      const leg=table[index++];
      if(!this.unseen||this.s.left<=leg.end-this.s.time){
        this.elapse(this.s.left);return {kind:'lost',steps};
      }
      this.elapse(leg.end-this.s.time);
      this.state.location=position(leg.to,direction(leg.at,leg.to)??this.state.location.facing);
      this.reveal();steps.push(leg.to);
    }
    const dest=personAt(id,this.s.time);
    if(visible(dest))this.observe(dest);
    this.log(people[id].name+'の後を追って'+sites[this.place].name+'へ。');
    return {kind:dest.away?'bus':dest.private?'home':'arrived',steps};
  }
  collect(){
    if(this.f.finished||!this.unseen||!this.open)return false;
    const field=({bin:'glass',r503:'portrait'})[this.place];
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
  canPoint(type){return super.canPoint(type)||['click','pointerdown'].includes(type);}
  visibleTargets(){
    if(!this.f.started||this.f.finished)return [];
    const all=this.here;
    const targets=all.map((n,i)=>{
      const w=800/all.length,x=w*(i+.5);
      return {target:{id:'p'+n.id,label:people[n.id].name},point:{x:x/800,y:.54},rect:[x-Math.min(w/2,86),53,Math.min(w,172),320]};
    });
    targets.push({target:{id:'look',label:'周囲を調べる'},point:{x:.5,y:.1},rect:[0,0,800,400]});
    return targets;
  }
  hitAt(p){
    const hit=p&&this.visibleTargets().find(({rect:[x,y,w,h]})=>p.x*800>=x&&p.x*800<x+w&&p.y*400>=y&&p.y*400<y+h);
    return hit?{target:hit.target,u:p.x,v:p.y}:null;
  }
  emit(type,target){
    if(type!=='click'||this.f.finished)return false;
    this.sync();if(!this.panel)this.panel=target.id;return true;
  }
}
