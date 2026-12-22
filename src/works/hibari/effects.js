import {days} from './schedule.js';
import {clues} from './deductions.js';

const parked=(at,keeper=null)=>({at,carrier:null,keeper});
const carried=carrier=>({at:null,carrier,keeper:carrier});
function leave(e,key){
  const [at,,text]=clues[key];
  e.require(at===e.at);
  e.mark(key,text,undefined,at,key);
}

function bicycles(on,{objects}){
  objects.frame={label:'井上の車体',owner:3,stage:'ready',...parked('bike'),text:'「井上」と白い字のある自転車。前輪の空気が少し抜けている。'};
  objects.wheel={label:'井上の前輪',owner:3,stage:'mounted',...parked('bike')};
  objects.loan={label:'配達用の代車',owner:5,stage:'free',...parked('shop',5),text:'店先に「代車」の札を下げた自転車。'};
  on('push','bike',e=>{
    e.change('frame','ready',{stage:'pushed',...carried(3),text:''});
    e.change('wheel','mounted',{stage:'pushed',...carried(3)});
  });
  on('drop','shop',e=>{
    e.change('frame','pushed',{stage:'bare'});
    e.change('wheel','pushed',{stage:'waiting',...parked('shop',5),text:'作業台に前輪が一つ。「井上」と書いた十七番の荷札がスポークに結ばれている。'});
    e.change('loan','free',{stage:'lent',...carried(3),text:''});
    leave(e,'docket');
  },{meet:'accept'});
  on('drop','shop',e=>{
    e.change('frame','bare',{stage:'parked',...parked('bike'),text:'前輪を外した自転車。フレームに「井上」と白い字がある。'});
    e.change('loan','lent',{stage:'parked',...parked('bike',3),text:'隣の一台には輪業店の「代車」の札。'});
    leave(e,'fork');
  },{via:'bike'});
  on('tube','shop',e=>{
    e.change('wheel','waiting',{stage:'patched',text:'十七番の前輪。古いチューブに石鹸の泡が残り、新しいチューブがリムに半分収まっている。'});
  });
  on('assemble','shop',e=>e.change('wheel','patched',{stage:'fixed',text:'十七番の前輪は空気が張り、まっすぐ回る。荷札に「済」の朱印。'}));
  on('returnLoan','bike',e=>e.change('loan','parked',{stage:'return',...carried(3),text:''}));
  on('pickup','shop',e=>{
    e.change('wheel','fixed',{stage:'return',...carried(3),text:''});
    e.change('loan','return',{stage:'free',...parked('shop',5),text:'配達用の代車が店に戻っている。'});
  },{meet:'finish'});
  on('ride','bike',e=>{
    e.change('wheel','return',{stage:'mounted',...parked('bike')});
    e.change('frame','parked',{stage:'ready',text:'井上の自転車。前輪だけ虫ゴムの色が新しい。'});
    e.mark('circles','小さな水たまりを通って、新しいタイヤの跡が駐輪場を三周している。',e.end+3600);
  });
  on('shopDayOff','garage',e=>e.set('shop','closed','シャッターに手書きの紙。「今日は集会所で自転車教室。パンクしたまま押してくること」','shop'));
  on('reopen','shop',e=>e.set('shop','open'));
  on('lesson','hall',e=>e.mark('soap','長机に自転車を逆さに載せ、子供たちがタイヤに石鹸水を塗っている。小さな泡が一つずつ膨らむ。',e.end),{meet:'pupil'});
}

function newspaper(on){
  on('sort','mail',e=>e.make('paper'+e.day,days[e.day]+'曜の朝刊',3,'bag',carried(3)));
  on('lift','l5',e=>{
    e.item('paper'+e.day,'bag');
    e.mark('tracks','油を差したばかりのような車輪の音。エレベーターの溝に、水が二本の線を引いた。',e.time+600,'c52');
  });
  on('post','r504',e=>{
    e.change('paper'+e.day,'bag',{stage:'box',...parked('r504'),owner:'文庫'});
  });
  // When Fumi opens the inside of the box, only papers actually delivered come out.
  on('papers','r504_work',e=>{
    const stack=Object.keys(e.objects).filter(k=>e.objects[k].stage==='box');
    e.require(stack.length);
    for(const k of stack)e.change(k,'box',{stage:'stack',...carried(1)});
    e.mark('spring',clues.spring[2],undefined,'r504','spring');
    e.mark('sorting','机で新聞を日付順に揃えている。',e.end);
  });
  on('tie','r504_in',e=>{
    const stack=Object.keys(e.objects).filter(k=>e.objects[k].stage==='stack');
    e.require(stack.length);
    for(const k of stack)e.change(k,'stack',{stage:'bound',...parked(e.at)});
    leave(e,'knot');
  });
}

function bakery(on){
  for(const [kind,name,start,reserve,buy,eat] of [
    ['cream','クリームパン','sweet','reserve','buy','eat'],
    ['bean','あんパン','dough','reserveBean','buyBean','eatBean']
  ]){
    on(start,'bakery',e=>e.make(kind,name,6,'batch',parked(e.at,6)));
    on(reserve,'bakery',e=>e.change(kind,'batch',{stage:'held',text:'棚の脇に'+name+'が一個。窓口の袋に「高井さん　夜勤明け」と鉛筆で書いてある。'}));
    on(buy,'bakery',e=>{
      e.change(kind,'held',{stage:'bought',owner:7,...carried(7),text:''});
      if(kind==='cream')leave(e,'carbon');
      e.mark('empty','窓口の取り置き棚から袋が消え、金具だけが揺れている。',e.time+1800);
    },{meet:reserve});
    on(eat,'r402_k',e=>{
      e.spend(kind,'bought');
      if(kind==='cream')leave(e,'wrapper');
      else e.mark('beanPaper','薄紙を開くと、黒ごまが二、三粒こぼれた。',e.time+7200);
    });
  }
  on('harvest','farm',e=>{
    e.make('fruit','小粒のトマト',4,'picked',carried(4));
    e.make('slices','大玉のトマト',4,'picked',carried(4));
    leave(e,'stem');
    e.mark('soil','まだ湿った土に、丸い籠の跡が二つ。',e.time+5400);
  });
  on('give','bakery',e=>{
    for(const k of ['fruit','slices'])e.change(k,'picked',{stage:'stock',owner:6,...parked(e.at,6)});
    e.mark('baskets','台の上に大玉と小粒のトマト。小さい方の籠だけ、保存用の瓶が添えてある。',e.end);
  },{meet:'receive'});
  on('sandwich','bakery',e=>{
    e.spend('slices','stock');
    e.change('fruit','stock',{stage:'preserved',text:'保存瓶の中で、小さなトマトがオイルに漬かっている。蓋には「朝市用」。'});
    e.make('sandwich','トマトサンド',6,'ready',parked(e.at,6),{from:'slices',text:'大玉を厚切りにしたサンドが並ぶ。'});
  });
  on('lunch','bakery',e=>e.spend('sandwich','ready'),{meet:'sandwich'});
  on('herb','farm',e=>e.make('basil','バジル',4,'picked',carried(4)));
  on('giveHerb','bakery',e=>e.change('basil','picked',{stage:'stock',owner:6,...parked(e.at,6),text:'調理台の水差しに、摘みたてのバジル。'}),{meet:'receiveHerb'});
  on('pizza','bakery',e=>{
    e.spend('basil','stock');
    e.make('pizza','バジルのピザ',6,'baked',carried(6),{from:'basil'});
    e.mark('scent','窯の前に焦げた葉が一枚。バジルの匂いがする。',e.end+1800);
  });
  on('serve','hall',e=>{
    e.spend('pizza','baked');
    e.mark('crust','工具袋の横に空のピザ箱。バジルの葉だけが一枚残った。',e.end+5400);
  });
  on('dayOff','r303_l',e=>e.set('bakery','closed','「定休日」。ドアのベルが内側から布でくるんである。','bakery'));
  on('restart','bakery',e=>e.set('bakery','open'));
  on('crop','farm',e=>{
    e.make('veg','朝市の野菜',4,'picked',carried(4));
  });
  on('bake','bakery',e=>{
    e.spend('fruit','preserved');
    e.make('rolls','赤い実のパン',6,'baked',parked(e.at,6),{from:'fruit',text:'空になった保存瓶の横に、小さなトマトを丸ごと包んだパンが並ぶ。'});
  });
  on('pack','bakery',e=>e.change('rolls','baked',{stage:'packed',...carried(6),text:''}));
  on('stall','court',e=>{
    e.change('rolls','packed',{stage:'selling',...parked(e.at,6),text:'千代さんの隣で、焼きたての赤い実のパンが売られている。'});
  },{meet:'market'});
  on('portrait','court',e=>{
    e.mark('tripod','三脚の足元に紙の花が三つ。',e.end);
    if(e.objects.rolls?.stage==='selling')e.change('rolls','selling',{text:'赤い実のパンは残り二個だ。'});
  });
  on('stall','court',e=>{
    e.spend('rolls','selling');
    leave(e,'crumb');
    e.mark('table','テーブルを畳んだ四角い跡。芝生に「売切」の札が落ちている。');
  },{leave:true});
  on('extra','bakery',e=>e.change('veg','picked',{stage:'stock',owner:6,...parked(e.at,6),text:'朝市の残り野菜に、明日の仕込み用の札。'}),{meet:'stock'});
  on('sold','bakery',e=>{
    e.require(e.objects.rolls?.stage==='spent');
    e.set('bakery','sold','ガラスの内側に「売り切れ」。その下に小さく「明日の取り置き、承ります」。');
  });
}

function bath(on,{objects,fixtures}){
  fixtures.bath={at:'bath',state:'closed',text:'表戸には閉店の札。釜の火は消えている。'};
  objects.cloth={label:'紺ののれん',owner:8,stage:'hung',...parked('bath',8)};
  on('fill','bath',e=>e.set('bath','filling','湯船に湯が落ちる音。窓の下半分が白く曇っている。'));
  const open=e=>e.set('bath','open','表戸が開いている。番台の向こう、タイルの上を桶の転がる音がする。');
  const close=e=>e.set('bath','closed','閉店の札が掛かり、湯船の底に排水口が見える。');
  on('open','bath',open);
  on('fill','bath',open,{leave:true});
  on('close','bath',close);
  on('remove','bath',e=>{
    e.change('cloth','hung',{stage:'taken',...carried(4)});
    e.mark('rod','のれんの代わりに、小さな「営業中」の札を掛ける紐が結んである。');
  },{meet:'hand'});
  on('sew','r103_work',e=>{
    e.change('cloth','taken',{stage:'hemmed'});
    e.mark('thread','足踏みミシンの下に紺色の切れ端。白い糸が波を打っている。');
  });
  on('bring','bath',e=>{
    e.change('cloth','hemmed',{stage:'hung',...parked('bath',8),text:'紺ののれんの裾に、新しい白い縫い目。'});
    e.erase('rod');
  },{meet:'hang'});
  on('drain','bath',close);
  on('late','bath',e=>{
    e.require(e.fixtures.bath.state==='closed');
    e.mark('towel','湯は抜かれ、脱衣籠にバスタオルが一枚、ぽつんと残っている。',e.end+3600);
  });
  on('holiday','bath',e=>e.set('bath','holiday','「本日休業」。湯を抜いた浴槽が、外の道からでもよく響く。'));
  on('clean','bath',e=>e.mark('brush','休業札の奥でブラシの音がする。タイルの溝を順に磨いている。',e.end));
  on('boiler','bath',e=>e.set('bath','test','釜の試運転中。まだ表戸には鍵が掛かっている。'));
  on('keep','bath',e=>{
    e.require(e.fixtures.bath.state==='open');
    e.make('water','一人分の湯',8,'saved',parked(e.at,8),{text:'番台の脇に蓋をした桶が一つ。'});
  });
  on('bucket','bath',e=>{
    e.change('water','saved',{stage:'waiting',text:'裏口が少し開いている。のれんを外した後なのに、桶から湯気が上がっている。'});
    e.set('bath','back','閉店札の掛かった表戸は動かない。');
  });
  on('bathe','bath',e=>{
    e.require(e.fixtures.bath.state==='back');
    e.change('water','waiting',{stage:'used',text:'裏口の桶から、かすかに湯気が上がっている。'});
  },{meet:'bucket'});
  on('bathe','bath',e=>{
    e.spend('water','used');
    leave(e,'rim');
  },{leave:true});
  on('last','bath',e=>{
    if(e.objects.water?.stage==='waiting')e.spend('water','waiting');
    close(e);
  },{leave:true});
  on('shift','bath',e=>e.set('bath','relief','番台は交代中。脇に楽譜の形にだけ埃が積もっていない場所がある。'));
  on('back','bath',open);
  on('bus','bus',e=>{e.set('timetable','revised','時刻表が新しい。終バスの欄に定規で線を引いた跡がある。');leave(e,'roster');});
}

function cinema(on,{objects,fixtures}){
  objects.screen={label:'映写幕',owner:'自治会',stage:'stored',...parked('r104_work'),text:'丸めたスクリーンが戸棚の上に寝かせてある。'};
  fixtures.projector={at:'hall',state:'idle',text:''};
  on('screen','r104_work',e=>{
    e.change('screen','stored',{stage:'moving',...carried(0),text:''});
    e.mark('shelf','戸棚の上。長い筒の幅だけ埃が積もっていない。');
  });
  on('install','hall',e=>e.change('screen','moving',{stage:'up',...parked('hall'),text:'白い映写幕が正面の壁に張られている。'}));
  on('practice','hall',e=>e.mark('chord','扉を開ける前から低いピアノの音がした。四つ数えると、また最初の音に戻る。',e.end),{meet:'bow'});
  on('cut','shop',e=>e.make('belt','映写用のベルト',5,'cut',carried(5)));
  on('order','shop',e=>{
    e.change('belt','cut',{stage:'sized'});
    leave(e,'strip');
  },{meet:'cut'});
  on('fit','hall',e=>{
    e.change('belt','sized',{stage:'installed',owner:'自治会',...parked('hall')});
    e.set('projector','fitted','映写機の蓋が開いている。新しいゴムがぴんと張っている。');
    leave(e,'splice');
  });
  on('adjust','hall',e=>{
    e.item('belt','installed');
    e.set('projector','tested','映写機の試運転。何も映っていない白い四角が少しずつ小さくなる。');
  },{meet:'fit'});
  on('adjust','hall',e=>{if(e.fixtures.projector.state==='tested')e.set('projector','ready','映写機に「調整済」の紙。');},{leave:true});
  on('photos','hall',e=>e.set('display','up','絹さんの写真が壁一面に並ぶ。'));
  on('curtain','hall',e=>e.set('curtain','drawn','黒い布が窓をふさいでいる。最前列に「運転手の森さんの席です」。'));
  on('film','office',e=>e.make('film','古いフィルム缶','自治会','found',carried(0)));
  on('load','hall',e=>{
    e.require(e.fixtures.projector.state==='ready');
    e.change('film','found',{stage:'loaded',...parked('hall')});
    e.set('projector','loaded','フィルムの先が巻き取り軸に引っ掛けてある。');
  });
  on('play','hall',e=>e.set('music'+e.id,'ready'));
  on('play','hall',e=>e.set('music'+e.id,'off'),{leave:true});
  on('show','hall',e=>{
    e.item('screen','up');e.item('film','loaded');e.item('belt','installed');
    e.require(e.fixtures.curtain?.state==='drawn'&&e.fixtures.projector.state==='loaded');
    e.set('projector','running','壁一面に昔のひばり湯が映る。最後列、梓さんの隣に一席だけ、誰も座っていない。');
  });
  on('snap','hall',e=>e.mark('camera','絹さんが客席へレンズを向けている。',e.end));
  on('clear','hall',e=>{
    e.require(e.fixtures.projector.state==='running');
    e.change('screen','up',{stage:'rolled',text:'壁際に巻き取ったスクリーン。'});
    e.change('film','loaded',{stage:'rewound'});
    e.set('projector','off','白い壁に四角く跡が残った。古いフィルムの缶から、かすかに酢のような匂いがする。');
    e.set('curtain','open');
  });
}

export function effects(on,seed){
  bicycles(on,seed);newspaper(on);bakery(on);bath(on,seed);cinema(on,seed);
  seed.objects.key={label:'引き戸の鍵',owner:'管理室',stage:'hook',...parked('office'),text:'鍵掛けに「資源回収」と彫った鍵。'};
  on('key','office',e=>e.change('key','hook',{stage:'lent',...carried(1),text:''}));
  on('collect','bin',e=>{
    e.item('key','lent');
    e.set('gate','open');
  });
  on('collect','bin',e=>e.set('gate','locked'),{leave:true});
  on('returnKey','office',e=>e.change('key','lent',{stage:'hook',...parked('office'),text:'「資源回収」の鍵が戻っている。'}));
  on('spray','tower',e=>e.set('hose','on'));
  on('spray','tower',e=>{
    e.set('hose','off');
    e.mark('lawn','芝はまだ濡れている。真ん中だけ、傘を差したみたいに丸く乾いている。',e.time+2700);
  },{leave:true});
  on('notice','mail',e=>e.mark('poster','ポストの上に梓さんの貼り紙。「佐伯澪を探しています」。四隅を何度も留め直してある。'));
  on('sweep','c52',e=>{e.erase('tracks');e.mark('shine','濡れた床にワックスの匂い。窓から差し込む光がまっすぐ手前まで伸びている。',e.end+900);});
  on('paint','park',e=>e.mark('bench','ベンチを通せんぼするように、ビニールひもが巡らせてある。「ペンキぬりたて　戸田」',e.end+14400));
  on('cat','court',e=>e.mark('cat','白い猫がベンチから何度も飛び降りては、梓さんの膝に乗り直す。',e.end));
  on('read','hall',e=>e.mark('tickets','机の端にしおりが三枚。どれも銭湯の古い回数券だ。',e.end));
}
