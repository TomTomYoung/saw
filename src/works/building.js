import {EscapeEngine} from '../core/engine.js';

// The printed card and the telephone read the same three apertures.
export const matrix = ['812','479','536'];
export const windows = [1,2,0];
export class BuildingEngine extends EscapeEngine {
  dial(number) {
    if (this.message?.form !== 'dial' || !this.state.flags.power) return false;
    if (number !== windows.map((row,col)=>matrix[row][col]).join('')) return false;
    this.advance();
    this.give('guard_key');
    this.queue.push({op:'message',title:'守衛室',text:'「ああ、まだそこにいたのか。北の管理室を見てきてくれるかい」\n受話器の下で小箱が開いた。管理室の鍵が入っている。'});
    this.pump();
    return true;
  }
}

export function buildFree(base) {
  const world=structuredClone(base);
  world.items=[
    {id:'torch',name:'懐中電灯',icon:'torch',initial:true,tool:true,text:'電池はまだ使える。細い光がまっすぐに伸びる。'},
    {id:'mask',name:'守衛室の枠',icon:'mask',paper:{set:'directory',title:'守 衛 室　→',windows},text:'厚紙に三つの四角い穴。右上の角が斜めに切ってある。',back:'旧館内線表　／　東倉庫に原紙保管'},
    {id:'sheet',name:'内線表の原紙',icon:'sheet',paper:{set:'directory',title:'旧 館　内 線 表',matrix},text:'数字が九つ並んだ薄紙。右上の角が欠けている。',back:'夜間の連絡は南通路の内線から。'},
    {id:'guard_key',name:'管理室の鍵',icon:'key',tool:true,text:'小さな青い札に「北棟　管理室」とある。'}
  ];
  const target=id=>world.targets.find(t=>t.id===id);
  const msg=(title,text,form)=>({op:'message',title,text,...(form?{form}:{})});
  const pickup=(id,item,m)=>({id,once:true,actions:[{op:'item.give',item},m]});
  target('entrance_notice').events.click.unshift(pickup('find','mask',msg('掲示板','「夜間の鍵の貸出は、南通路から守衛室へお電話ください」\n貼り紙の裏に、穴のあいた厚紙が挟まっていた。')));
  const board=target('east_notice');
  board.events.click[0].actions=[msg('倉庫の掲示物','棚と壁の隙間に薄紙が貼り付いている。手元が暗く、紙の端が見えない。')];
  board.events.click.unshift({id:'empty',requires:'sheet',actions:[msg('倉庫の掲示物','古い糊の跡が四角く残っている。')]});
  board.events.use=[{...pickup('light','sheet',msg('倉庫の掲示物','隙間を照らすと、小さな画鋲が光った。そっと外し、内線表の原紙を拾い上げた。')),item:'torch'}];
  target('intercom').events.click=[
    {id:'off',when:{power:false},actions:[msg('内線','通電ランプが消えている。すぐ南の配電盤までコードが延びている。')]},
    {id:'empty',requires:'guard_key',actions:[msg('内線','「鍵なら、さっき渡したよ」')]},
    {id:'call',actions:[msg('夜間内線','鍵の貸出　守衛室まで。\n受話器の下に三桁の表示窓と、閉じた鍵箱がある。','dial')]}
  ];
  const door=target('staff_door');
  door.art.open='assets/fixtures/door-open.svg';
  door.events.click=[{id:'examine',actions:[msg('管理室の鉄扉','「鍵は守衛室へ」\n錠前の脇に、南通路の掲示板と同じ青い印がある。')]}];
  const opened=msg('管理室の奥','扉の先には、埃の積もった机と古い電話機。\n守衛室と書かれた受話器が外れている。コードは、根元から切れていた。');
  const actions=[{op:'appearance.set',target:door.id,value:'open'},opened];
  door.events.click.unshift({id:'enter',requires:'guard_key',actions});
  door.events.use=[{id:'unlock',item:'guard_key',actions}];
  return world;
}
