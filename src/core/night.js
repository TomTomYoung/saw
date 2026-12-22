import {FACES, VECTORS} from './geometry.js';
import {patrolOrder, timeLabel, clockTime} from './patrol.js';

export const NIGHT_KEY = 'saw.night.v1';
export const cards = [
  {id:'east_window', place:'東の窓', zone:'東側事務室', mark:'月', time:'00:20',
    line:'「窓の外に月が二つ。ひとつは、娘がガラスに貼った紙の月」'},
  {id:'storage_vent', place:'西倉庫', zone:'西側倉庫', mark:'舟', relative:'east_window', offset:-10,
    line:'「換気口の下に、退館票で折った舟。今夜はこれで帰るんだそうだ」'},
  {id:'office_window', place:'西の窓', zone:'西側事務室', mark:'鳥', time:'23:50',
    line:'「娘が眠った。窓の外の鳥が気になるらしく、片目だけ薄く開けている」'},
  {id:'east_notice', place:'東倉庫', zone:'東側倉庫', mark:'魚', relative:'office_window', offset:15,
    line:'「娘にねだられて、掲示板に魚を描いた。私の絵でも魚だと分かってくれた」'}
];
const order = patrolOrder(cards);
export const intro = '明朝、旧館が取り壊される。最後の当直に来た私の机に、二十年前に亡くなった母の名札が置いてあった。';
const all = Object.fromEntries(cards.map(c=>[c.id,true]));
const set = key => ({op:'flag.set',key,value:true});
const message = (title,text,form) => ({op:'message',title,text,...(form?{form}:{})});
const event = (id,when,...actions) => ({id,when,actions});

export function nightWorld(base) {
  const world = structuredClone(base);
  world.id = 'night_shift';
  world.flags = {...Object.fromEntries(cards.map(c=>[c.id,false])), power:false, posted:false,
    solved:false, answered:false, finished:false, alone:false, together:false};
  world.items = [
    {id:'badge',name:'母の名札',initial:true,icon:'badge',text:'安全ピンの針が少し曲がっている。裏に何か彫ってある。',back:'母の字の横に、子どもの私が刻んだ二本の矢印。'},
    ...cards.map(c=>({id:c.id,name:c.mark+'の巡回票',icon:'slip',flag:c.id,tool:true,
      mark:c.mark,place:c.place,time:timeLabel(cards,c),text:'旧館　夜間巡回票　／　'+c.zone,back:c.line}))
  ];
  const target = id=>world.targets.find(t=>t.id===id);
  for (const c of cards) {
    const t = target(c.id);
    t.filedName=t.label;
    t.label = c.place+'の巡回票';
    t.art = {default:'assets/fixtures/patrol.svg',filed:t.art.default};
    t.rect = {x:.36,y:.33,width:.28,height:.34};
    t.events = {click:[event('collect',{},set(c.id),{op:'appearance.set',target:t.id,value:'filed'},
      message(c.place+'　／　'+c.mark+'の印',timeLabel(cards,c)+'\n'+c.line,'slip'))]};
  }
  target('entrance_notice').events = {click:[event('read',{},set('posted'),
    message('夜間の引き継ぎ','四隅の部屋で巡回票を回収すること。夜勤は18時から翌朝まで。管理室の鉄扉に、早い順に四枚を差し込むこと。\n欄外に、母の筆跡で「帰り道は、来た道の反対」。'))]};
  target('corridor_sign').events = {click:[event('read',{},
    message('廊下の略図','北は管理室。東西の廊下の奥で、北へ入ると事務室、南へ入ると倉庫。巡回票は窓と倉庫の奥にある。'))]};
  const panel = target('power_panel');
  panel.events.click = [
    event('lit',{power:true},message('古い配電盤','表示灯が点いたままだ。管理室の集票機と南側通路の内線に電気が通っている。')),
    event('on',{},set('power'),{op:'appearance.set',target:panel.id,value:'on'},
      message('古い配電盤','表示灯が点いた。北の管理室で、紙を送るローラーの回る音がした。東西の事務室と倉庫から、巡回票を集めよう。'))
  ];
  panel.events.pointerenter=[event('hover',{}, {op:'hint',text:'古い配電盤を調べる'})];
  const door = target('staff_door');
  door.art.open='assets/fixtures/door-open.svg';
  door.events = {click:[
    event('ready',{answered:true},message('開いた鉄扉','背中で、小さな手が私の襟を握っている。','depart')),
    event('bell',{solved:true},message('開いた鉄扉','冷たい夜風が吹き込む。南側通路で内線が鳴っている。退館票には、私の名が二行。片方は、ひらがなだ。','depart')),
    event('dark',{power:false},message('管理室の鉄扉','集票機の灯りが消えている。南側通路の配電盤を確かめよう。')),
    event('file',{...all,power:true},message('管理室の集票機','夜勤は18時から翌朝まで。巡回の早い順に四枚を差し込む。','order')),
    event('empty',{},message('管理室の鉄扉','集票口が四つ。東西の事務室と倉庫に、まだ巡回票が残っている。'))
  ]};
  door.events.use = cards.map(c=>({...door.events.click.find(h=>h.id==='file'),
    id:c.id,item:c.id,when:{...all,power:true,solved:false}}));
  target('intercom').events = {click:[
    event('child',{answered:true},message('内線','もう誰も出ない。背中で子どもが寝息を立てている。')),
    event('ring',{solved:true},message('受話器の向こう','「おかあさん、迎えに来て。帰りのしるし、押して」\n子どもの頃の私の声だ。ダイヤルに並んだ絵に見覚えがある。母の名札の裏にも、小さな傷があった。','return')),
    event('on',{power:true},message('内線','幼い頃、母の当直の夜にはここで迎えを待っていた。母の名札の裏に、二人だけの帰り道を彫った。')),
    event('off',{},message('内線','受話器は冷たい。隣の配電盤の表示灯も消えている。'))
  ]};
  return world;
}

export function collected(flags) {
  return cards.filter(c=>flags[c.id]);
}
export function destination(flags) {
  if (flags.finished) return null;
  if (flags.solved) return flags.answered ? 'staff_door' : 'intercom';
  if (!flags.power) return 'power_panel';
  return ['office_window','storage_vent','east_notice','east_window'].find(id=>!flags[id]) || 'staff_door';
}
export function objective(flags) {
  if (flags.finished) return '退館しました。巡回手帳で結末を読み返せます。';
  if (flags.answered) return '管理室へ戻り、子どもと二人で退館する。';
  if (flags.solved) return '南の内線に応じるか、管理室の鉄扉から一人で出る。';
  if (!flags.power) return '右手にある古い配電盤を調べて、集票機に電気を通す。';
  if (collected(flags).length<4) return '東西の事務室と倉庫で巡回票を集める。';
  return '北の管理室で、鉄扉の集票機に巡回票を入れる。';
}

export function attemptOrder(engine, ids) {
  const form = engine.message?.form;
  const flags = engine.state.flags;
  if (!['order','return'].includes(form) || !flags.power || collected(flags).length!==4 ||
      flags.finished || flags.answered || (form==='return')!==flags.solved) return false;
  const expected = form==='return' ? [...order].reverse() : order;
  if (!Array.isArray(ids) || ids.length!==4 || !expected.every((card,i)=>card.id===ids[i])) return false;
  if (form==='order') {
    flags.solved=true;
    engine.state.appearances.staff_door='open';
    engine.note('鉄扉が開いた。南側通路の内線が鳴っている。');
  } else {
    flags.answered=true;
    engine.note('受話器の下に、小さな私がいた。子どもを背負って管理室に戻る。');
  }
  engine.advance();
  engine.inspect(false);
  return true;
}
export function depart(engine) {
  const f = engine.state.flags;
  if (engine.message?.form!=='depart' || !f.solved || f.finished) return false;
  f.finished=true;
  f[f.answered?'together':'alone']=true;
  engine.advance();
  engine.inspect(false);
  return true;
}
export function resume(engine) {
  const f=engine.state.flags;
  if (!f.finished) return false;
  f.finished=false;
  f.answered=false;
  engine.note('鉄扉が開いた直後に戻った。南側通路の内線が鳴っている。');
  return true;
}
export function validateNightState(state) {
  const f=state.flags;
  if ((f.solved && (!f.power || collected(f).length!==4)) ||
      (!f.solved && (f.answered || f.finished || f.alone || f.together)) ||
      (f.finished && !(f.answered?f.together:f.alone))) throw Error('巡回の進行が不正です。');
  state.appearances = {};
  state.enabled = {};
  if (f.power) state.appearances.power_panel='on';
  if (f.solved) state.appearances.staff_door='open';
  for (const c of collected(f)) state.appearances[c.id]='filed';
  return state;
}
export function solutionHint(form) {
  if (form==='return') return [...order].reverse().map(c=>c.mark).join(' → ');
  return order.map(c=>clockTime(c.minute)+' '+c.place).join(' → ');
}

// The guide gives one move at a time. It never moves or inspects for the player.
export function nextMove(world, location, target) {
  const {x,y,side}=target.wall;
  const todo=[{...location,first:null}], seen=new Set();
  for (const p of todo) {
    const key=p.x+','+p.y;
    if (seen.has(key)) continue;
    seen.add(key);
    if (p.x===x && p.y===y) {
      const delta=(FACES.indexOf(p.first||side)-FACES.indexOf(location.facing)+4)%4;
      if (delta===0 && !p.first) return 'inspect';
      return ['forward','right','right','left'][delta];
    }
    for (const dir of FACES) {
      const [dx,dy]=VECTORS[dir],nx=p.x+dx,ny=p.y+dy;
      if (world.tiles[ny]?.[nx]==='.') todo.push({x:nx,y:ny,first:p.first||dir});
    }
  }
  throw Error('巡回先へ到達できません。');
}
