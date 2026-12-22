import {homes,addr} from './homes.js';
import {roomText,recent,watching,homeSound} from './indoors.js';
import {sleeping} from './routines.js';
import {puzzles,clues} from './deductions.js';
import {intro} from '../danchi/engine.js';
import {art} from './art.js';
import {people} from './lives.js';
import {speeds} from './engine.js';
import {sites,edges,route,direction,controls} from './plan.js';
import {stories,lateLines} from './neighbors.js';
import {days,stamp,split,pad,DAY,WEEK,DOSE,morning,arrival} from './schedule.js';
const $=id=>document.getElementById(id);
const leftLabel=value=>{const n=Math.ceil(value);return pad(Math.floor(n/60))+':'+pad(n%60);};
const turns={north:'北',east:'東',south:'南',west:'西'};
function el(tag,cls='',text=''){
  const node=document.createElement(tag);node.className=cls;node.textContent=text;return node;
}
function group(cls,...nodes){const box=el('div',cls);box.append(...nodes);return box;}
const row=(...nodes)=>group('apt-row',...nodes);
const card=text=>el('p','apt-note',text);
const detail=(title,text)=>{
  const d=el('details');d.append(el('summary','',title),el('p','',text));return d;
};
const stills={
  mail:'五階の新聞受けに配達員のメモ。\n「上の階から順にお配りしています。五階は平日なら朝五時半過ぎ、土日は六時過ぎです。遅れる日はどうかご容赦を。航」',
  roof:'ざらざらした手すりに、赤い毛糸が一本。真下にゴミ捨て場の天窓が見える。五〇三の窓の外には足を掛けるところもない。遠くに給水塔。',
  entry:'ガラスに町内放送の紙が貼ってある。\n「三号棟は中央にエレベーター。屋上に出る方は西階段をご利用ください。自転車は東口へ」',
  path:'アジサイの葉から、ぽつ、ぽつ、と水が落ちる。西階段の下に畳んだ車椅子がある。',
  garage:'盗難防止のポスター。配達用の駐輪枠は隣の駐輪場にある。',
  bike:'コンクリートに平行な筋が二本。どちらも自転車のタイヤよりずっと細い。',
  shop:'カウンターの脇に、首輪から外した鈴が下がっている。\n「水曜定休。出張修理中は駐輪場か東の車庫まで。店主」',
  court:'ベンチの背に紙が結んである。\n「日曜の朝市は九時から。千代さんの畑の野菜と、凪さんの新作パン。集合写真は十時に」',
  park:'ブランコの鎖が風もないのに軋む。向こうには集会所の白い壁が見える。',
  hall:'日曜、夕方六時半から上映会。\n『ひばり団地ができた日』八ミリ・無声。伴奏は美津と律。壁に絹さんの撮った写真。\n水曜の午後は自転車の修理教室。',
  bakery:'「木曜休み。夜勤明けの方の取り置きは窓口まで」\n窓口には番号の振られた金具が並ぶ。',
  wash:'乾燥機の窓を、白いタオルの端が通り過ぎる。隣の台にはひばり湯の大きな籠。細い車輪が四つ付いている。',
  bath:'「木曜休み」。表戸の脇に、裏へ通じる細い路地がある。',
  lane:'パンの匂いと、湯を沸かす煙の匂い。坂の下のほうから、ときどき金属の擦れる音がする。',
  office:'「資源回収は月・木の朝。清掃員に鍵を渡すこと。今週は管理人が金曜の夕方に給水塔まで散水」\n下に梓さんの伝言。「妹の鉢植えは、私が早番の水・土に世話をします」',
  bus:'時刻表の下に鉛筆で「最終便のあと、風呂に入る時間がほしい」とある。',
  gate:'三号棟の案内図のすみに小さな手書きの矢印。「塔のそばの芝を踏まないで。水道管を調べています」',
  block:'向かいの棟の窓ガラスに三号棟が映っている。五〇三の理容椅子の向こうに、窓と向かい合う大きな鏡。ここから見ると、澪の店が二つ並んでいる。',
  farm:'千代さんの畝には支柱が二列。端の蛇口で水を汲める。'
};
export function attach({getEngine:E,render,save,audio,investigate}){
  const {paint,map,water,picture,portrait,incident,insert}=art(E);
  const file=$('file'),body=$('fileBody'),zone=$('shift');
  let active='',last='',savedAt=0,lastDoor='',lastChime='';
  document.body.classList.add('night','estate','week');
  document.title='天窓の向こう ｜ ひばり団地の七日間';
  document.querySelector('.edition').textContent='ひばり団地';
  document.querySelector('.floor-heading').hidden=true;
  document.querySelector('.map-card h2').textContent='現在地';
  document.querySelector('.map-legend').textContent='▲ 向き　／　歩いた場所を記録';
  document.querySelector('footer').textContent='天窓の向こう　／　ひばり団地の七日間';
  const classic=el('a','','初版を遊ぶ');classic.href='?case=danchi-v1';document.querySelector('footer').append(classic);
  $('prompts').hidden=zone.hidden=false;
  zone.innerHTML='<div class="mission"><div><h1>天窓の向こう</h1></div><button id="diary">手帳</button><button id="neighbors">住人</button><button id="estateMap">団地図</button><button id="watch">待つ</button></div><div class="apt-strip"><strong id="localTime"></strong><span id="round"></span><button id="pace" title="時間の進む速さを変える">×1</button><button id="useDrug">透明になる</button></div><div class="apt-meter" hidden><i></i></div><p id="objective"></p>';
  $('resetButton').textContent='この作品を最初から';
  $('resetConfirm').querySelector('p').textContent='ひばり団地の七日間の記録を消しますか？';
  $('help').replaceChildren(card('矢印キーか画面下のボタンで一歩ずつ進みます。景色の左右で旋回、下中央で前進、中央で調査できます。団地図は歩いた場所を記録します。西階段から屋上に出て、南外廊下への扉を探しましょう。住戸の前で鍵の音を待ち、住人が出入りする時に透明になって通れます。室内の間取り図にも歩いた場所が残ります。薬が切れた時、同じ部屋に起きている人がいると見つかります。周囲や室内に残った物証を調べ、手帳の「暮らしの謎」で二つ選んで照合できます。人物を押して話す。姿を消してから同じ人を押すと、独り言を聞けます。「後を追う」は出発直前まで待ち、次の行き先まで本人の通る道を歩きます。\n団地図の「案内移動を使う」を選ぶと、地図からも行き先を選べます。階段の上下とエレベーターの階は、現地のボタンで選べます。\n標準では実時間1秒が団地の30秒です。会話中も、ページを閉じても時計が進みます。倍率ボタンで低速にもできます。'));
  const live=[file,$('bagDialog'),$('audioSettings')].map(d=>{
    const t=el('div','apt-live');d.querySelector('.file-head').after(t);return t;
  });
  const paths=el('div','walkways');$('prompts').after(paths);
  const notice=el('div','local-news');$('scene').after(notice);
  const meter=zone.querySelector('.apt-meter');
  function action(fn){
    return ()=>{
      const e=E();e.sync();
      if(e.panel)render();else fn();
      save();updateTime();
    };
  }
  function btn(label,fn,id,cls=''){
    const b=el('button',cls,label);
    if(E().f.finished&&id?.startsWith('go-'))b.disabled=true;
    if(id)b.dataset.week=id;b.onclick=action(fn);return b;
  }
  function show(title,text='',tag='ひばり団地',mode=''){
    active=mode;
    $('fileTag').textContent=tag;$('fileTitle').textContent=title;$('fileText').textContent=text;
    body.replaceChildren();$('dismiss').hidden=mode==='opening';
    if(!file.open)file.showModal();file.scrollTop=0;
    $('fileTitle').focus({preventScroll:true});updateTime();
  }
  function hide(){active='';file.close();E().inspect(false);}
  function close(){if(active==='opening')return;hide();render();save();}
  const done=(title='戻る')=>btn(title,close,'close');
  $('dismiss').onclick=close;file.oncancel=ev=>{ev.preventDefault();close();};
  function go(id,look=false){
    const e=E();hide();const ok=e.travel(id);e.checkFirst();
    if(ok&&!e.panel&&look)e.panel='look';render();
  }
  function travel(id,label=sites[id].name,look=false){
    const e=E(),step=edges[e.place].find(n=>n.to===id);
    if((e.s.guide&&!sites[e.place].service&&!sites[id].service)||step||id===e.place||e.f.finished||e.place.startsWith('car')&&id.startsWith('car'))return btn(label,()=>go(id,look),'go-'+id);
    return btn('道順を確かめる　'+sites[id].name,()=>{
      const {steps}=route(e.place,id);
      const lead=steps.find(n=>n.via==='stairs'||n.via==='lift'||n.via==='exit');
      const dir=steps.length?direction(e.place,steps[0].to):null;
      show(sites[id].name+'への道順',sites[e.place].name+'から最初に'+(dir?turns[dir]+'へ。':'エレベーターを使う。')+
        (lead?'途中で'+sites[lead.from].name+'を通る。':'')+'目的地までの最短距離は'+steps.length+'歩。','捜索手帳');
      body.append(done('自分で歩く'));
    },'route-'+id);
  }
  const mapCard=$('map');mapCard.width=600;mapCard.height=400;mapCard.tabIndex=0;
  mapCard.onclick=action(()=>{if(!E().f.finished)atlas();});
  mapCard.onkeydown=ev=>{if(ev.key==='Enter')mapCard.click();};
  function atlas(level=E().flat?'flat':sites[E().place].level){
    const e=E(),guide=e.s.guide&&!sites[e.place].service;
    show(level==='flat'?homes[e.flat].n+'号室の間取り':'ひばり団地',guide?'案内移動中。目的地までの移動時間が進みます。':'明るいマスは歩いた場所。赤い線は通れない扉。外廊下は自分で歩いて調べます。','三号棟と南庭　／　現在地　'+sites[e.place].name,'atlas');
    const tabs=group('week-tabs',...[0,1,2,3,4,5].map(n=>btn(n?n+'階':'屋外',()=>atlas(n),'floor'+n,n===level?'active':'')));
    if(e.flat)tabs.prepend(btn('室内',()=>atlas('flat'),'floorflat',level==='flat'?'active':''));
    const c=el('canvas','apt-map');c.width=600;c.height=400;
    const geo=map(c,level,guide);
    c.onclick=actionPoint;
    function actionPoint(ev){
      if(!guide)return;
      const r=c.getBoundingClientRect(),x=(ev.clientX-r.left)*600/r.width,y=(ev.clientY-r.top)*400/r.height;
      const pair=Object.entries(geo).find(([,v])=>Math.max(Math.abs(x-v[0]),Math.abs(y-v[1]))<(level==='flat'||!level?36:16));
      if(pair)action(()=>go(pair[0]))();
    }
    const list=el('div','week-places');
    if(guide)for(const id of Object.keys(geo)){
      const sec=route(e.place,id).steps.reduce((sum,step)=>sum+(step.via==='door'?4:step.seconds),0);
      const b=travel(id,e.flat===id?'廊下に出る':sites[id].name);
      b.append(el('small','',sec?Math.floor(sec/60)+'分'+pad(sec%60)+'秒':'現在地'));
      b.disabled=!sec;list.append(b);
    }
    body.append(tabs,c);
    if(!sites[e.place].service)body.append(btn(guide?'案内移動をやめる':'案内移動を使う',()=>{e.s.guide=!guide;atlas(level);},'guide'));
    body.append(list,done('団地図をしまう'));
  }
  function opening(){
    show('天窓の向こう',intro+'\n\nガラスが割れたとき、澪は僕の髪を切っていた。階下の様子を見に行ったきり、まだ帰ってこない。','ひばり団地　／　日曜の夜','opening');
    body.append(insert(8,'散髪中に聞いたガラスの音'),btn('五階の廊下から歩き始める',()=>{
      E().startWalk();hide();render();
    },'walk','gold'),btn('回想から始める（案内移動あり）',()=>{
      show('右の耳の上だけ','夜九時十七分。隣に住む幼なじみの澪に、髪を切ってもらっていた。\n\nガラスが砕けた瞬間、鏡の中で澪と目が合った。耳に当たっていた櫛が、ぴたりと止まった。\n\n「下に誰かいる。救急車、お願い」\n\n澪は階段を駆け下りた。僕が救急隊を案内して戻ると、割れた天窓の下には誰もいなかった。','五〇三号室　／　昨夜','opening');
      body.append(card('午前零時。階下で瓶が一本割れた。二つ数えて、もう一本。\n警察に話せることは話した。澪はまだ帰ってこない。'),row(...['bin','r503'].map(id=>btn(id==='bin'?'ゴミ捨て場へ':'澪の部屋へ',()=>{
        E().begin(id);blocked();
      },'first-'+id,'gold'))));
    },'begin'));
  }
  function blocked(){
    const room=E().place==='r503';
    show(room?'五〇三のドア':'赤い封鎖テープ',room?'ノックの返事は澪の声じゃなかった。\n「ごめんなさい。今は誰も入れるなって」\n梓さんが細く開けた扉の向こうに、僕の切りかけの髪が落ちていた。':'鎖で閉じられた引き戸の前に、管理人の戸田さんがいる。\n「割れたガラスがある。鍵は朝、回収の立ち会いに来る人にしか渡せないんだよ」');
    if(!E().s.guide){
      body.append(card('銀の箱を思い出した。五階の自宅、502号室の机にしまったはずだ。'),done('歩いて戻る'));return;
    }
    body.append(card('いったん、家に帰ろう。手をポケットに突っ込んだとき、澪が僕に預けた銀の箱を思い出した。'),btn('自宅へ引き返す',()=>go('r502_work',true),'retreat','gold'),done('ここに残る'));
  }
  function home(){
    const e=E();
    if(!e.f.blocked){show('僕の机','澪の部屋はすぐ隣の503号室だ。天窓の様子も気になる。');body.append(done());return;}
    if(e.f.drug){
      show('五〇二の机',e.unseen?'鏡には、誰もいない部屋が映っている。':'鏡の中の僕は、右耳だけ出ている。\n澪の店が開いたら、続きから切ってもらおう。');
      body.append(row(btn('手帳',diary),btn('時計を見る',clock)),done());return;
    }
    show('預かりもの','土曜の夕方、呼び鈴が鳴った。ドアを開けても誰もいない。\n「私。手、握っててくれない？」\n\n澪の声だった。差し出した手を、温かい指が握った。足元には銀の箱があった。\n\n給水塔の下で拾い、蓋を開けた拍子に、小瓶から薬が一滴、手の甲に落ちたという。箱の時計が四十五分を刻んだところで、澪の姿が戻った。\n\n「うち、明日も子供が髪を切りに来るの。月曜に交番に届けるまで、預かってくれない？」','自宅　／　机の引き出し');
    body.append(insert(9,'銀の箱の小瓶と腕時計'),card('姿を消せば、誰かが戸を開けたとき、一緒に入れる。薬の効き目は四十五分。'),btn('箱を持ち出す',()=>{
      e.take();audio.phrase([57,64,69],.24,'glass');
      show('朝刊の配達','新聞受けに、折込の束を留めていた赤い紐が残っている。\n\nそういえば、澪が言っていた。\n「うちの新聞屋さんね、毎朝、空っぽのエレベーターにおじぎするの。今度一緒に乗ってみない？」','五〇二号室　／　玄関');
      body.append(card('平日の朝五時半過ぎ、航は五階に来る。階段で来るところを見たことがある。'),
        e.s.guide?btn('次の配達前に五階のかごで待つ',()=>deliveryWait(true),'startRide','gold'):card('玄関から廊下へ戻り、東へ二歩。南を向くとエレベーターだ。'),done('自分で調べる'));
    },'take','gold'));
  }
  function dose(){
    const e=E();if(!e.dose())return;
    audio.phrase([74,73,69,57],.22,'glass');render();save();
  }
  function proofCard(key){
    const sheet=el('div','apt-proof');
    const moon=side=>{
      const reverse=side==='左';
      return '<svg viewBox="0 0 136 98" role="img" aria-label="'+side+'耳に三日月"><g transform="'+(reverse?'translate(136 0) scale(-1 1)':'')+'"><path fill="#b4aca1" d="M14 94Q23 75 58 71L61 61 91 56 90 70Q114 82 122 94"/><path fill="#ebd9ba" d="M63 23L97 30 102 45 108 53 102 57Q106 75 84 70L83 80 59 72 53 45"/><path fill="#172532" d="M31 77Q13 11 62 6Q99 1 106 39L87 31 91 45 73 35Q62 48 60 64L51 57 54 77Z"/><ellipse cx="66" cy="51" rx="6" ry="9" fill="#dabba1"/><path d="M67 56A11 11 0 1 0 77 70Q63 70 67 56" fill="#fff4c2" stroke="#a58250" stroke-width="1.5"/></g></svg>';
    };
    if(key==='snap')sheet.innerHTML='<div><b>21:17:02</b>'+moon('右')+'先に映った人</div><div><b>21:18:36</b>'+moon('左')+'駆け込んだ人</div>';
    else sheet.innerHTML='<div><b>澪の横顔</b>'+moon('左')+'ひばり理容</div>';
    return sheet;
  }
  function lost(text='もうここにはいない。'){
    show('少し遅かった',text);body.append(btn('時計を見る',clock,'clock'),done());
  }
  function talk(id,knock=false){
    const e=E(),n=knock?e.local:e.here.find(p=>p.id===id);
    if(!n||n.id!==id||knock&&e.unseen){lost();return;}
    const p=people[id],hidden=e.unseen,first=lateLines[id][e.today];
    if(e.flat){
      e.observe(n,2);
      show(p.full,n.moving?'足音が遠ざかる。':watching(id,e.place,n.act),sites[e.place].name+'　／　'+n.act);
      if(!sleeping(n.act))body.append(btn('立ち去るところを追う',()=>follow(id),'follow','gold'));
      body.append(done('そっと離れる'));return;
    }
    e.observe(n,hidden?2:1);
    show(p.full,hidden?'足音を立てずに近づいた。\n\n「'+p.aside+'」':'「'+first+'」\n\n「'+p.speech+'」',
      (hidden?'聞き耳':'会話')+'　／　'+p.role);
    body.append(group('neighbor-card',portrait(id),el('span','',p.name+'　・　'+(knock?'玄関先':n.act)+'\n'+p.profile)));
    if(!hidden&&!n.moving)for(const p of puzzles)if(p.who===id&&e.s.solved.includes(p.id)){
      body.append(btn('「'+p.title+'」について聞く',()=>{
        if(e.unseen||!(knock?e.local?.id===id:e.here.some(r=>r.id===id&&!r.moving))){lost();return;}
        show(p.title,p.reply,people[id].full+'　／　暮らしの謎');
        body.append(row(portrait(id)),btn('手帳の推理を読む',()=>casebook(),'casebook'),done());
      },'ask-'+p.id));
    }
    if(id===5&&!hidden&&!e.f.bell)body.append(btn('鈴を借りたい',()=>{
      if(!e.borrow()){lost('佐久間さんをもう一度訪ねてみよう。');return;}
      show('迷子の鈴','「うちの猫がどこでも入り込むんでね。こいつを首輪に付けてるんだ。挟むだけだから、細い棒にでも付くよ」');
      body.append(card('指の中で振ると、チリン、と澄んだ音がした。'),done());audio.phrase([91,88],.16,'bell');
    },'bell','gold'));
    if(!knock)body.append(btn('立ち去るところを追う',()=>follow(id),'follow'));
    body.append(btn('これまでの目撃',()=>profile(id),'profile'),done());
  }
  function follow(id){
    const e=E(),p=people[id],result=e.follow(id);
    if(e.panel){render();return;}
    if(result.kind==='threshold'){render();threshold();return;}
    if(result.kind==='gone'){lost();return;}
    render();
    if(result.kind==='ready'||result.kind==='seen'){
      show(p.name+'が腰を上げた',result.kind==='ready'?'しばらく待つと、ようやく立ち去る気配がした。':'このままついていくと、振り返ったときに見つかってしまう。','尾行　／　'+sites[e.place].name);
      if(e.f.drug)body.append(btn(e.unseen?'距離を取って追う':'透明になって追う',()=>{
        if(!e.unseen)e.dose();follow(id);
      },'shadow','gold'));
      body.append(done('見送る'));return;
    }
    const texts={home:'玄関の閉まる音がした。',bus:'バスに乗って団地を出ていった。',lost:'指先に色が戻った。見つかる前に、曲がり角で立ち止まった。',arrived:'ここで足を止めた。'};
    show(p.name+'の行き先',texts[result.kind],'尾行　／　'+sites[e.place].name);
    if(result.steps?.length)body.append(card(result.steps.map(id=>sites[id].name).join(' → ')));
    if(result.kind==='arrived')body.append(btn('様子をうかがう',()=>talk(id),'listen'));
    if(e.encounter)body.append(btn('二人の話を聞く',meeting,'meeting','gold'));
    body.append(done('ここで調べる'));
  }
  function album(){
    const e=E();
    if(e.f.album){
      show('十三人目','「あれ、あなたが写ってないじゃない」\n\n絹さんが初めて、自分の写った集合写真を僕に差し出した。\n「来週は三脚を持ってくる。あなたと、澪ちゃんの分の椅子もね」','日曜　／　集会所');
      body.append(picture(),done());return;
    }
    if(!e.gathered){lost('もう何人か帰ってしまった。');return;}
    show('最後列の席','映画の合間に、絹さんが十一人を壁際に並べている。\n\n「梓ちゃん、もうちょっとこっち。あ、その椅子は、そのまま空けといて」','日曜　／　集会所');
    if(e.unseen)body.append(card('カメラを渡してもらうには、僕の手が見えないと。姿が戻ってから声を掛けよう。'));
    else body.append(btn('絹さんに代わって撮る',()=>{
      if(e.photo()){audio.phrase([81,86],.12,'bell');render();album();}
      else lost('人が動いてしまった。もう一度、みんながそろう頃に。');
    },'shutter','gold'));
    body.append(done());
  }
  function meeting(){
    const e=E(),a=e.encounter;
    if(!a){lost('二人はもう話し終えたらしい。');return;}
    e.s.threads[a.id]|=1<<a.part;
    const complete=e.s.threads[a.id]===3;
    show(a.title,a.text,people[a.a].name+' と '+people[a.b].name+'　／　'+stamp(e.s.time,true));
    body.prepend(row(portrait(a.a),portrait(a.b)));
    if(!a.part||complete)body.append(card(a.note));
    else body.append(card('前にも、二人はここに至る話をしていたらしい。'));
    if(complete&&a.id===0&&!e.f.bell&&!e.unseen)body.append(btn('鈴を借りる',()=>{if(e.borrow())close();else lost();},'bell','gold'));
    body.append(done());e.log('二人の会話を記録した。『'+a.title+'』');
  }
  function roster(){
    const e=E();
    show('三号棟の住人','表札と、僕がこの目で見たこと。','聞き込み　／　十二人');
    const grid=el('div','neighbors');
    for(const p of people){
      const b=btn('',()=>profile(p.id),'person'+p.id);
      b.append(portrait(p.id),el('b','',p.name),el('small','',p.home.slice(1)+'号室　'+e.s.notes.filter(n=>n.id===p.id).length+'件'));
      grid.append(b);
    }
    body.append(grid,btn('二人の会話を読み返す',threads,'threads'),done());
  }
  function observed(r){
    const {d}=split(r.time),p=people[r.id];
    const view=detail(stamp(r.time,true)+'　'+sites[r.at].name+'　'+['目撃','会話','聞き耳'][r.mode],
      r.act+(sites[r.at].home?'\n'+watching(r.id,r.at,r.act):r.mode===2?'\n「'+p.aside+'」':r.mode===1?'\n「'+lateLines[p.id][d]+'」\n「'+p.speech+'」':''));
    const flat=sites[r.at].home;
    view.append(flat&&flat!==E().flat?travel(flat,'この家の玄関前へ',true):travel(r.at,'この場所へ歩く'));
    if(E().f.loop&&!E().f.finished)view.append(btn('今いる場所でこの時刻へ',()=>jump(r.time)));
    return view;
  }
  function profile(id){
    const e=E(),p=people[id],records=e.s.notes.filter(r=>r.id===id).sort((a,b)=>a.time-b.time);
    show(p.full,'',p.home.slice(1)+'号室　／　'+p.role);
    body.append(group('neighbor-card',portrait(id),el('span','',p.profile)),travel(p.home,'玄関を訪ねる',true));
    if(!records.length)body.append(card('まだ見掛けていない。'));
    for(const r of records)body.append(observed(r));
    body.append(btn('名簿に戻る',roster),done());
  }
  function threads(){
    const e=E();
    show('団地の小さな出来事','以前に見た場面とつながると、その後の話まで読める。','住人手帳　／　'+e.s.threads.filter(n=>n===3).length+' 組の記録');
    stories.forEach(([title,a,b],i)=>{
      const mask=e.s.threads[i],node=detail((mask===3?'◆ ':mask?'◇ ':'○ ')+people[a[4]].name+' と '+people[a[5]].name+'　'+title,
        mask?'':'まだ二人が一緒にいるところを見ていない。');
      for(const [j,scene] of [a,b].entries())if(mask&(1<<j))node.append(card(days[scene[0]]+'曜　'+sites[scene[3]].name+'\n'+scene[6]+(!j||mask===3?'\n\n'+scene[7]:'')));
      if(mask!==3){
        const part=mask===1?b:a;
        if(part[0]>=0)node.append(detail('二人を探す手がかり',days[part[0]]+'曜の'+Math.floor(part[1]/100)+'時台、'+sites[part[3]].name+'を見に行く。'));
      }
      body.append(node);
    });
    body.append(btn('住人の名簿へ',roster),done());
  }
  function wait(seconds,then){
    const e=E();hide();e.s.speed=1;e.elapse(seconds);
    if(!e.panel)then?.();render();
  }
  function deliveryWait(inside){
    const e=E(),targetId=inside?'car5':'l5';
    if(!e.s.guide&&e.place!==targetId||sites[e.place].service){
      show('朝刊を待つ場所',inside?'五階の中央で南を向いて、エレベーターのかごに乗ろう。':'五階の廊下の中央で、エレベーターを調べよう。');
      body.append(travel(targetId),done());return;
    }
    hide();e.travel(targetId);
    if(e.panel){render();return;}
    let target=morning(e.today)-120;
    if(e.s.time>=target)target=e.today===6?WEEK:morning(e.today+1)-120;
    wait(target-e.s.time,()=>{e.panel='look';});
  }
  function jump(seconds){
    const {d,t}=split(seconds);hide();
    E().jump(d,Math.floor(t/3600),Math.floor(t/60)%60,t%60);
    audio.phrase([76,71,64,62,74],.12,'glass');render();
  }
  function clock(){
    const e=E(),s=e.s,{d,t}=split(s.time);
    show(e.f.loop?'七日間の針':'腕時計','標準では実時間1秒が団地の30秒。待つとそのぶん薬も減る。'+(e.f.loop?' 針で跳ぶと、場所と薬の残り時間はそのまま。':' 過ぎた時刻なら翌日まで待つ。'),'時間　／　'+sites[e.place].name,'clock');
    const form=el('div','apt-dials');
    const fields=[7,24,60,60].map((count,i)=>{
      const select=el('select');select.id='dial'+i;select.setAttribute('aria-label',['曜日','時','分','秒'][i]);
      for(let j=0;j<count;j++)select.add(new Option(i?pad(j):days[j]+'曜',String(j)));
      select.value=String([d,Math.floor(t/3600),Math.floor(t/60)%60,0][i]);
      if(e.f.loop||i===1||i===2){form.append(select);if(i)form.append(el('small','',['','時','分','秒'][i]));}
      return select;
    });
    body.append(form,btn(e.f.loop?'この瞬間に跳ぶ':'指定した時刻まで待つ',()=>{
      const [day,h,m,sec]=fields.map(f=>Number(f.value)),local=h*3600+m*60+sec;
      if(e.f.loop)jump(day*DAY+local);
      else{const delta=local-s.time%DAY;wait(delta>0?delta:delta+DAY);}
    },e.f.loop?'jump':'until','gold'));
    const next=arrival(s.time,e.place);
    if(next<DAY)body.append(btn('ここで次に誰かが立ち止まるまで待つ',()=>{
      const delta=arrival(s.time,e.place);if(delta<DAY)wait(delta);else clock();
    },'stake'));
    body.append(row(...[5,30,120].map(n=>btn(n===120?'2時間':n+'分',()=>wait(n*60),'wait'+n))),
      row(btn('明け方まで',()=>{const dur=5*3600-s.time%DAY;wait(dur>0?dur:dur+DAY);},'dawn'),
          btn('翌日まで',()=>wait(DAY-s.time%DAY),'tomorrow')));
    if(!e.f.loop&&e.f.drug)body.append(btn('翌日の同じ時刻まで過ごす',()=>wait(DAY),'day'));
    body.append(detail('時間の速さ','倍率は ×1、×5、×30、×120、×0.25 の順。倍率ボタンで変えられる。待機や時刻移動の後は標準に戻る。ページを閉じても時計は進む。'),done());
  }
  function loop(again){
    show(again?'月曜、また午前零時':'八日目に割れた瓶',again?'五〇二号室に戻った。手帳には見たことが残っている。':'階下で瓶が割れた。\n\n一つ、二つ。\n\n僕が小声で「もう一本」と言うのと、二本目が割れるのが同時だった。\n\n昨日、僕が捨てたはずの一週間分の新聞が、机の横から消えている。新聞受けには先週と同じ折込の赤い紐。右の耳の上だけ髪が短い。','五〇二号室　／　'+E().s.lap+'周目');
    if(!again)body.append(insert(9,'銀の箱の腕時計'),card('箱の七つの窓が一度に点いた。時計の針を回す。ベランダの向こうで、夜が明けて、また暮れる。\n\nこの一週間なら、いつにでも戻れる。'));
    body.append(btn('腕時計を合わせる',clock,'setClock','gold'),btn('手帳を開く',diary,'diary'),done('外へ出る'));
    audio.phrase([69,65,64,62,61,62],.28,'felt');
  }
  function visitor(){
    show('八日目の訪問者','「今、七日間の外へ出たね。ほんの一瞬だけ」\n\nすぐ後ろで声がした。振り返ると、目の高さに細い光が一本、浮いていた。\n\n「あなたの時計の信号を追って来た。私は地球の者じゃない」','最初の時刻移動');
    body.append(insert(11,'空からの訪問者'),btn('持ち主はどこに？',()=>{
      show('二人分の脈','「時計を落とした同僚を捜している。日曜の夜に船から落ちた。救命艇が拾ったのは二人。脈はどちらもある」\n\n「七日たっても救助が終わらないと、艇は事故後の最初の午前零時にこの一帯を戻す。その間、二人の体は眠ったままだ」\n\n「艇は薬と同じ仕組みで隠れている。外に出られるのは、落とし物を捜しに走る回収車が一台だけだ」','訪問者の話');
      body.append(card('「回収車が帰り着く瞬間に、近くでその時計を鳴らしてほしい。帰り道の信号を覚えさせれば、扉が開く」'),done('手帳に残す'));
    },'who','gold'));
    audio.phrase([48,57,72,76],.32,'glass');
  }
  const hasTake=e=>e.s.takes.findIndex(pair=>pair.some(n=>n!==null));
  function examineClue(k){
    const e=E(),taken=Object.hasOwn(e.s.found,k);
    if(!e.recordClue(k)){if(e.panel)render();else look();return;}
    if(!taken)audio.chime(true);
    show(clues[k][1],clues[k][2],sites[e.place].name+'　／　'+stamp(e.s.found[k])+' に記録');
    body.append(btn('手帳でほかの物証と照合する',()=>casebook(k),'compare-clue','gold'),done('探索を続ける'));
  }
  function clueButtons(box){
    for(const {key:k,known} of E().finds){
      box.append(btn((known?'記録済　':'調べる　')+clues[k][1],()=>examineClue(k),'find-'+k,known?'':'gold'));
    }
  }
  function localDetails(){
    const box=el('div','local-finds');
    body.append(box);updateLocal();
  }
  function updateLocal(){
    const box=body.querySelector('.local-finds');
    if(!box)return;
    const {text,evidence}=E().scene,key=text+evidence.join('/');
    if(box.dataset.key===key)return;
    box.dataset.key=key;box.replaceChildren();
    if(text)box.append(card(text));
    clueButtons(box);
    box.hidden=!box.childElementCount;
  }
  function clueCard(k){
    const [place,label,text]=clues[k],t=E().s.found[k];
    return group('clue-note',el('small','',stamp(t)+'　'+sites[place].name),el('b','',label),el('span','',text));
  }
  function casebook(first){
    const e=E(),{found,solved}=e.s,keys=Object.keys(found);
    show('暮らしの謎',first?'もう一つ、関係がありそうな物証を選ぶ。':
      '離れた場所で見つけた二つの物証を選び、何が起きたか考えてみよう。記録した物証は、時計を戻しても手帳に残る。',
      '捜索手帳　／　物証 '+keys.length+' 枚　解決 '+solved.length+' / '+puzzles.length);
    if(first)body.append(clueCard(first),btn('選び直す',()=>casebook(),'unselect'));
    if(keys.length>(first?1:0)){
      const grid=el('div','clue-grid');
      for(const k of keys)if(k!==first){
        const [at,label]=clues[k];
        const b=btn('',()=>first?compareClues([first,k]):casebook(k),'clue-'+k);
        b.append(el('small','',sites[at].name),el('b','',label),el('small','',stamp(found[k],true)));
        grid.append(b);
      }
      body.append(grid);
    }else body.append(card('「調べる」で気になったものを選ぶと、ここに書き留められる。'));
    body.append(el('h3','','調べたいこと'));
    for(const p of puzzles){
      const solvedIt=solved.includes(p.id);
      const page=detail((solvedIt?'解決　':'◇　')+p.title,solvedIt?p.reason:p.hint);
      if(!e.f.finished){
        if(solvedIt)page.append(travel(people[p.who].home,people[p.who].name+'の家を訪ねる',true));
        else page.append(travel(p.start,sites[p.start].name+'へ行く',true));
      }
      if(solvedIt)for(const k of p.pair)page.append(clueCard(k));
      body.append(page);
    }
    body.append(btn('手帳に戻る',diary),done());
  }
  function compareClues(keys){
    const e=E(),p=e.matchClues(keys),solved=p&&e.s.solved.includes(p.id);
    show(p?.title??'二つの物証',p?solved?p.reason:p.question:'この二つからは、まだ同じ出来事だと判断できない。場所や持ち主、物に残った印を手がかりにしよう。','捜索手帳　／　照合');
    body.append(...keys.map(clueCard));
    if(p&&!solved&&!e.f.finished){
      const feedback=el('p','clue-feedback');feedback.setAttribute('role','status');
      for(const [i,option] of p.options.entries()){
        body.append(btn(option,()=>{
          if(!e.deduce(keys,i)){
            feedback.textContent='その説明では、二つの物証のつじつまが合わない。もう一度見比べよう。';
            feedback.scrollIntoView({block:'nearest'});return;
          }
          audio.phrase([69,76,81],.15,'felt');
          show(p.title,p.reason,'暮らしの謎　／　解決 '+e.s.solved.length+' / '+puzzles.length);
          body.append(card('今度、'+people[p.who].name+'に会ったら、このことを聞いてみよう。'),
            btn('物証の一覧へ',()=>casebook(),'casebook'),done('探索に戻る'));
        },'answer-'+i));
      }
      body.append(feedback);
    }
    body.append(row(btn('二枚目を選び直す',()=>casebook(keys[0])),btn('一覧へ',()=>casebook(),'casebook')),done());
  }
  function diary(){
    const e=E(),f=e.f,s=e.s;
    show('僕の一週間','日曜の夜、九時十七分。澪の櫛が止まり、下でガラスの割れる音がした。','捜索手帳　／　三号棟');
    body.append(card(objective(e)),row(btn('住人の目撃記録',roster),btn('二人の会話',threads)));
    body.append(btn('暮らしの謎　物証を照合　'+s.solved.length+' / '+puzzles.length,()=>casebook(),'casebook'));
    if(f.album)body.append(btn('上映会の集合写真',album,'album'));
    if(Object.keys(s.rooms).length)body.append(btn('部屋で見たもの',roomBook,'book'));
    if(s.notice)body.append(detail('管理事務所の掲示',stills.office));
    if(f.glass||f.portrait)body.append(btn('事件の記録を開く',proof,'proof'));
    if(f.visitor)body.append(btn('訪問者の話を読み返す',visitor,'recall'));
    if(f.drug&&!f.finished){
      body.append(el('h3','','五階の朝刊'));
      if(hasTake(e)<0)body.append(row(btn('次の朝、かごで待つ',()=>deliveryWait(true),'inside'),btn('廊下で待つ',()=>deliveryWait(false),'outside')));
      for(const [d,pair] of s.takes.entries()){
        if(pair.every(n=>n===null))continue;
        const box=el('div','week-take');
        box.append(el('b','',stamp(morning(d),true)+'　五階'),el('p','',[
          pair[0]!==null?'かごの中。透明な僕の前で、航が戸を押さえた。':'かごの中からは見ていない。',
          pair[1]!==null?'廊下。僕が乗っていないかごに、航は声を掛けた。':'廊下側は見ていない。'].join('\n')));
        if(f.loop)box.append(btn('現在地でこの朝に跳ぶ',()=>jump(morning(d)),'repeat'+d));
        body.append(box);
      }
    }
    if(f.pair&&!f.finished)body.append(btn('同じ朝の二つの記録',compare,'compare'));
    if(s.tag>=0){
      body.append(card(days[s.tag]+'曜の朝、回収車に鈴を付けた。\n'+s.rings.map(r=>stamp(r.time,true)+'　'+sites[r.at].name).join('\n')));
    }
    if(f.finished){body.append(done());return;}
    const tips=el('details');tips.append(el('summary','','行き詰まったときの手がかり'));
    const clues=[
      ['回収の鍵','月曜か木曜、朝七時前の管理事務所。フミさんに声を掛けて出発を待つ。'],
      ['妹の部屋','水曜の夕方、猫の世話をしている梓さんを見つける。土曜なら午後の共同菜園。'],
      ['朝刊の配達','平日は五時半過ぎ。五階でかごの内側と外側を選ぶ。中で待つなら姿を消す。曜日と時間をそろえること。'],
      ['一週間の先へ','朝刊を見た後も団地を調べよう。「待つ」で翌日へ進むか倍率を上げて、日曜日の終わりを迎える。'],
      ['何かの帰り道','佐久間輪業で店主に会う。姿が見える状態で頼む。鈴は五階の戸が開く瞬間に使う。'],
      ['鈴を見失った','鈴を付けた曜日の配達時刻に戻れる。かごは一階に着く。音を聞いたら「動き出すまで待つ」で、音のした隣の場所を歩いて追う。'],
      ['姿を隠した船','回収車が着いた先で、時計に音を覚えさせる。中庭の水飲み場で試したことが、草地でもできるはずだ。']
    ];
    for(const [name,tip] of clues)tips.append(detail(name,tip));
    body.append(tips,done('手帳をしまう'));
  }
  function proof(){
    const {glass,portrait:photo}=E().f;
    show('二人を映したもの',photo&&glass?'看板も、奥の「資源」の文字も、僕の知っている向きで読める。':photo?'看板の文字が正しい向きで読める。':'奥の「資源」の文字が正しい向きで読める。','手帳　／　事件の夜');
    if(photo)body.append(proofCard('mio'));
    if(glass)body.append(proofCard('snap'));
    if(photo&&glass)body.append(card('鏡台の写真と駆け込んだ人は、三日月の向きが同じだ。もう一人は鏡に映したように逆になっている。'));
    body.append(done());
  }
  function evidence(room){
    show(room?'鏡台の裏':'一分三十四秒の差',room?'写真立ての裏に、姉の字で「開店祝い」。看板の横の澪は、左耳に三日月を着けている。\n\n窓から、鏡越しに向かいの一号棟が見えた。外からのぞけば、ちょうどこの椅子の後ろに立つ澪が映る。':'最初の映像。割れた天窓の下に澪がいる。\n\n九時十八分三十六秒。そこへもう一人、澪が駆け込んだ。二人が重なった瞬間、画面が白く飛ぶ。\n\n映像が戻ったとき、床のガラスの粉に、細い筋が二本、引き戸まで続いていた。','事件の記録');
    if(room)body.append(insert(10,'五〇三号室の鏡台'));
    body.append(proofCard(room?'mio':'snap'),done(room?'鏡台から離れる':'記録して外へ戻る'));
  }
  function chooseOpening(){
    const e=E();
    if(!e.nextOpening()){
      show('今週はもう足音がない','日曜の終わりを越えて、もう一度この戸を訪ねてみよう。');
      body.append(btn('時計を見る',clock,'clock'),done());return;
    }
    audio.phrase([57,69],.11,'felt');render();threshold();
  }
  function slip(){
    const e=E(),id=e.place,door=e.door;
    if(id!=='r502'&&(!door||door.end-e.s.time<4)){lost('戸が閉まった。次の出入りを待とう。');return;}
    if(id!=='r502'&&!e.unseen)e.dose();
    if(id!=='r502'&&e.s.left<=4){lost('指先に色が戻りかけている。今は通れそうにない。');return;}
    go(addr(id,'in'));
  }
  function threshold(){
    const e=E(),id=e.place,u=homes[id],n=e.door,local=e.local;
    if(!u)return;
    lastDoor=accessKey(e);
    const sound=n?(n.held?'ゴムのくさびで戸が押さえてある。奥で風が通る。':
      people[n.id].name+(n.entering?'が鍵を回した。荷物を抱えたまま背中で戸を押さえている。':'が出てきた。戸がゆっくり戻ってくる。')):
      id==='r502'?'自分の鍵で開けられる。':local?'鍵が掛かっている。中からかすかに物音がする。':'ノブを引いた。鍵が掛かっている。';
    show(u.n+'号室　'+u.name,sound,'三号棟　／　玄関前','threshold');
    if(id==='r502')body.append(btn('自宅に入る',slip,'enter','gold'),travel('r502_work','机まで行く',true));
    else if(e.f.drug){
      if(n){
        const left=el('p','door-clock');body.append(left);
        body.append(btn(e.unseen?(n.entering?'すぐ後ろから一緒に入る':'戸が閉まる前に入る'):'透明になって入り込む',slip,'enter','gold'));
      }else{
        body.append(btn('次に鍵が回るまで待つ',chooseOpening,'ambush','gold'),
          card('戸が動いたら、透明になって隙間を通れる。出入りを待つと時間が進み、鍵の音で時計が低速になる。'));
      }
      if(local&&!e.unseen)body.append(btn('呼び鈴を押す',()=>talk(local.id,true),'knock'));
      body.append(btn('時刻を選ぶ',clock,'clock'));
    }else body.append(travel('r502_work','自宅の机まで戻る',true));
    if(u.shared||id==='r503')body.append(card(id==='r503'?'貼り紙に「しばらくお休みします」。姉の梓さんが合鍵を持っている。':u.entry));
    localDetails();
    body.append(done('廊下に戻る'));updateTime();
  }
  function indoor(){
    const e=E(),p=sites[e.place],u=homes[e.flat];
    if(!e.examine()){render();return;}
    if(e.place==='r502_work'){home();return;}
    show(p.key==='work'?u.item:p.short,roomText(e.place,e.s.time),u.n+'号室　／　'+u.name);
    localDetails();
    const mark=recent(e.place,e.s.time);
    if(mark)body.append(card(mark));
    if(p.key==='work'){
      body.append(detail(u.extra,u.more));
      if(e.place==='r503_work'){
        body.append(btn(e.f.portrait?'写真を見返す':e.unseen?'鏡台の写真を記録する':'透明になって写真を記録する',()=>{
          if(!e.unseen&&!e.f.portrait)e.dose();
          if(e.f.portrait||e.collect()){audio.chime(true);evidence(true);}
        },'record','gold'));
      }
    }
    if(p.key==='in')body.append(travel(e.flat,'鍵を開けて外へ'));
    for(const n of e.here)body.append(btn(people[n.id].name+'の様子を見る',()=>talk(n.id),'p'+n.id));
    body.append(btn('間取りを見る',()=>atlas('flat'),'plan'),done());
  }
  function roomBook(){
    const e=E(),visits=Object.entries(e.s.rooms);
    show('部屋で見たもの','足を踏み入れ、実際に調べた場所だけを書いてある。','捜索手帳　／　室内');
    for(const [home,u] of Object.entries(homes)){
      const notes=visits.filter(([at])=>sites[at].home===home);
      if(!notes.length)continue;
      const page=detail(u.n+'号室　'+u.name+'　'+notes.length+'か所','');
      for(const [at,time] of notes){
        const p=sites[at];
        page.append(card(stamp(time,true)+'　'+(p.key==='work'?u.item:p.short)+'\n'+roomText(at,time)));
        if(p.key==='work')page.append(detail(u.extra,u.more));
      }
      if(!e.f.finished)page.append(travel(home,'玄関前へ歩く',true));
      body.append(page);
    }
    body.append(done());
  }
  function discovered(visit){
    for(const d of document.querySelectorAll('dialog[open]'))if(d!==file)d.close();
    show('「ちょっと、誰？」','声のした方を振り向いた。'+E().witness+'と目が合った。\n\n慌てて廊下に飛び出した。背中で鍵が掛かる音を聞いた。','透明薬の効き目が切れた');
    body.append(card('同じ部屋に起きている人がいると姿を見られる。別の部屋や、留守になった家なら薬が切れても探せる。'));
    if(visit)body.append(btn('振り返る',visitor,'whoNext','gold'));
    else body.append(btn('玄関を見直す',threshold,'again'),done('廊下へ'));
  }
  function door(){
    const e=E();
    if(e.f.glass){evidence(false);return;}
    if(!e.f.drug){show('自宅の机','澪から預かった銀の箱がある。');body.append(travel('r502_work','机の前へ',true));return;}
    lastDoor=accessKey(e);
    show('ゴミ捨て場の引き戸',e.s.unlocked.includes('hatch')?'開けておいた天窓の点検口から、防犯モニターの裏へ手が届く。':e.open?'フミさんが台車を外へ運び出す。引き戸の向こうに防犯モニターが見える。':
      '鎖には南京錠が掛かっている。戸の脇に、回収車が来る朝は清掃員が立ち会うとある。','ゴミ捨て場','door');
    if(e.open&&e.f.drug){
      if(e.unseen)body.append(btn('録画を調べる',()=>{
        if(!e.collect()){door();return;}
        audio.chime(true);evidence(false);
      },'enter','gold'));
      else body.append(btn('透明になる',dose,'dose','gold'));
    }else body.append(btn('ここで待つ',clock,'clock'));
    body.append(done('通路に戻る'));
  }
  function lift(){
    const e=E(),inside=e.place.startsWith('car'),n=sites[e.place].level;
    lastDoor=accessKey(e);
    show(n+'階　'+(inside?'かごの中':'エレベーター前'),e.greeting?'新聞を小脇に抱えた航が、階段のほうからやってきた。':
      inside?'閉じた扉に周りの景色がうすく映る。'+(e.unseen?' 僕の姿だけがない。':''):'敷居の溝に、濡れた線が二本。小さな車輪が通ったようだ。','三号棟　／　中央','lift');
    if(e.greeting){
      if(inside&&!e.unseen)body.append(btn('姿を消す',dose,'dose','gold'));
      body.append(btn(inside?'かごの中で耳を澄ます':'廊下で戸が開くのを見る',greeting,'witness','gold'));
      if(e.f.pair&&e.f.bell)tagButton();
    }
    if(n===5&&!e.greeting){
      body.append(btn('次の配達までここで待つ',()=>{
        const cur=e.s.time,t=morning(e.today);
        const next=cur<t?t:e.today===6?WEEK:morning(e.today+1);
        wait(next-cur,()=>{e.panel='look';});
      },'paper'));
      if(e.f.drug&&!e.unseen)body.append(btn('今、透明になる',dose,'dose'));
    }
    if(inside)body.append(row(...[1,2,3,4,5].map(i=>{
      const b=travel('car'+i,i+'階');b.disabled=i===n;return b;
    })),travel('l'+n,'廊下へ出る'));
    else body.append(travel('car'+n,'かごに乗る',true));
    body.append(done());
  }
  function greeting(){
    const e=E(),r=e.recordGreeting();
    if(r==='miss'){lost();return;}
    if(r==='late'){show('扉が閉じた','さっきの一言はもう終わった。あの瞬間を、別の場所から見ることができたら。');body.append(btn('手帳の記録',diary),done());return;}
    if(r==='seen'){show('「おはようございます」','航は僕に新聞を一部手渡すと、隣の家へ行った。');body.append(done());return;}
    const inside=e.vantage===0;
    show('「お先にどうぞ」',inside?'僕は息を止めた。\n\n航が「開」のボタンを押さえ、半歩、体をよける。僕のすぐ脇で、ゴトン、と音がした。\n\n足音を聞かれたのか。':'かごには誰もいない。僕は航の背中を見ている。\n\nそれでも航は戸を押さえ、誰かが通れるだけの隙間を空けた。敷居に残った水が、二本の細い線に分かれた。',stamp(morning(e.today),true)+'　／　'+(inside?'かごの中':'五階の廊下'));
    body.append(incident(inside));
    audio.phrase([48,null,48,79],.14,'felt');
    if(e.f.pair)body.append(btn('同じ朝を重ねて考える',compare,'compare','gold'));
    else body.append(card('手帳にこの朝の時刻と、僕のいた場所を書き留めた。'));
    body.append(done());
  }
  function compare(){
    show('戸を押さえた相手','僕が乗っていても、いなくても、航は同じところで同じだけ体をよけた。\n\n左右の車輪が敷居を越える。ゴトン。戸が閉まって、かごは下りていく。','手帳　／　二つの視点');
    body.append(row(incident(true),incident(false)),card('姿の見えない車輪を、行き先まで追うには？'));
    tagButton();body.append(done());
  }
  function tagButton(){
    const e=E();if(!e.f.bell||!e.greeting)return;
    body.append(btn(e.unseen?'見えない取っ手に鈴を留める':'透明になって鈴を留める',()=>{
      if(!e.unseen)e.dose();
      if(!e.tag()){lost('すでにかごが下りてしまった。手帳でこの朝を確かめよう。');return;}
      show('最初の一音','腰の高さに、冷たい棒があった。鈴のクリップを挟むと、鈴まで見えなくなった。\n\nそれでも、チリン、と鳴った。','五階　／　回収車');
      body.append(card('鈴を付けた曜日と時刻は手帳に残る。時計の針で同じ朝を何度でも辿れる。'),done('音を追う'));audio.phrase([87,91],.14,'bell');
    },'tag','gold'));
  }
  function sound(){
    const e=E(),ring=e.ringing;
    if(!ring){show('静かになった','鈴を付けた朝に戻ってみよう。');body.append(btn('手帳',diary),done());return;}
    if(ring.local&&!ring.moving){
      e.listen();audio.phrase([87,91],.14,'bell');
      if(e.f.track&&e.place==='tower'){
        show('草に沈む二本の筋','鈴の音に合わせて時計が一度だけ震えた。芝の上で轍がぷつんと途切れた。\n\nそこには、青い空が透けて見える。','回収車の帰る場所');
        body.append(btn('ここを調べる',tower,'tower','gold'),done());return;
      }
      show('チリン、チリン','すぐ近くにいる。止まっては動き、また止まる。','鈴を追う　／　'+sites[e.place].name);
      body.append(btn('動き出すまで待つ',()=>{
        const next=ring.end-e.s.time;
        if(next>0)wait(next);
        if(e.panel)return;
        const c=e.cart;
        if(c&&!e.ringing&&c.i===ring.i+1&&e.s.tag===e.today){
          const traces={
            car5:'扉が閉まる。階数表示の灯が順に下りて、一階で止まった。',
            l1:'西の廊下に曲がっていく。郵便受けの蓋が一枚、ぱたんと鳴った。',
            bike:'自転車屋の角を曲がると、水道の蛇口を叩くような音がした。'
          };
          show('足音を止める',traces[e.place]||'音のする方を振り返った。','鈴の行方');
          body.append(travel(c.at,'音を追って'+sites[c.at].name+'へ'),done());return;
        }
        sound();
      },'ringWait','gold'));
    }else{
      const near=ring.moving?ring.to:ring.at;
      show('遠ざかる鈴',sites[near].name+'の方から、かすかに聞こえる。','音の方向');
      body.append(travel(near,'音の方へ歩く'));
    }
    body.append(done());
  }
  function tower(){
    const e=E();
    if(e.f.dock){hatch();return;}
    lastDoor=accessKey(e);
    show('給水塔の芝生',e.open?'戸田さんのホースから水が降ってくる。水滴が途中で砕けている。':e.scene.text||'真ん中だけ、芝生が丸く寝ている。葉の上に小さな水玉が光る。','南庭　／　給水塔','tower');
    if(e.f.visitor){
      if(!e.open&&!e.f.water)body.append(card('芝生のそばに、共同菜園のじょうろを置いた跡がある。'),travel('farm','隣の菜園へ',true));
      else if(!e.unseen)body.append(btn('姿を消して柵をくぐる',dose,'dose','gold'));
      else{
        const c=el('canvas','estate-picture apt-water');c.width=800;c.height=400;
        const msg=el('p','apt-warn');msg.setAttribute('role','status');
        const reach=(x,y)=>{
          if(e.touch(x,y)){audio.chime(true);hatch();}
          else if(!e.unseen||!e.open&&!e.f.water)tower();
          else msg.textContent='指先は空を切った。水は足元まで落ちてくる。';
        };
        c.onclick=event=>{
          const r=c.getBoundingClientRect();
          action(()=>reach((event.clientX-r.left)*800/r.width,(event.clientY-r.top)*400/r.height))();
        };
        water(c);
        const alt=detail('手を伸ばす場所を言葉で選ぶ','左と中央では地面まで水が落ちる。右では細かい水の粒が丸い弧を描く。');
        alt.append(row(...['左','中央','右'].map((label,i)=>btn(label,()=>reach(144+i*256,232),'reach'+i))));
        body.append(c,el('small','',e.open?'散水の中、手を伸ばす位置を絵で選ぶ。':'じょうろを高く持ち上げて水をまいた。絵の中に手を伸ばす。'),msg,alt);
      }
    }
    if(e.ringing?.local)body.append(btn('鈴の音を聴く',sound,'sound'));
    body.append(done());
  }
  function hatch(){
    const e=E();
    show('透明な扉','掌がひやりとした。水の粒が指の形を浮かび上がらせる。その向こうに、手首と同じ大きさのくぼみがある。','救命艇');
    if(!e.f.track)body.append(card('針が回って空振りする。ここに回収車が帰ってくる瞬間の音を、時計に覚えさせなければ。'));
    else if(!e.f.glass||!e.f.portrait)body.append(card('生体反応が二つ。映った二人の顔は同じだ。天窓の下の記録と、澪の横顔が分かるもの。両方、手元に欲しい。'));
    else body.append(btn('時計をくぼみにはめる',release,'release','gold'));
    body.append(done());
  }
  function release(){
    show('眠る二人','どちらも同じ顔、同じ服装だった。二人とも目を閉じている。頭上にあるのは、担架ごとの小さなモニターだけだ。\n\n「片方を地上へ、もう片方を母船へ。あなたの幼なじみを地上へつなぎ直して」','救命艇　／　帰還先の選択');
    const left=proofCard('mio'),right=proofCard('snap');
    // Monitor A is mirrored. Its earring faces the same way as B on screen.
    const a=left.firstChild,b=right.lastChild;
    a.querySelector('b').textContent='Ａ　01';b.querySelector('b').textContent='Ｂ　02';
    a.lastChild.remove();b.lastChild.remove();
    const sign=el('span','mirror-sign','ひばり');a.append(sign);b.append(el('span','','ひばり'));
    const view=group('apt-proof',a,b);
    body.append(card('毛布の刺繍はどちらも「ひばり」。モニターには、毛布の端まで映っている。'),view,
      detail('記録を見返す','写真の看板は正しい向き。澪の三日月は左耳。天窓から落ちた人は右耳。同じ側に月が映っても、画面の文字はどうだろう。'));
    const msg=el('p','apt-warn');msg.setAttribute('role','status');
    body.append(row(btn('Ａを地上へ',()=>{msg.textContent='Ａの毛布の文字を指でなぞった。左右が逆だ。映像を元に戻すと、三日月はどちら側に来る？';},'podA'),
      btn('Ｂを地上へ',()=>{
        show('握った手','「Ｂの人です。Ａの画面は反転している。僕が見た鏡の中の澪と、同じ顔をした人が落ちたんだ」\n\n「あの子は箱を失って、窓越しに見た地球の人に姿を似せた。まさか、鏡をのぞき込んでいたなんて」\n\n警報が止んだ。澪の指が動いた。隣の担架の手を、まだ握っていた。','救命艇　／　地上への扉');
        body.append(btn('先に澪に声を掛ける',()=>finish(1),'saveMio','gold'),btn('二人の手を離さずに起こす',()=>finish(2),'saveBoth'));
      },'podB')),msg,done());
  }
  function finish(choice){if(E().finish(choice)){hide();render();ending();}}
  function ending(){
    const e=E(),both=e.s.ending===2;
    show(both?'二つの三日月':'切りかけの髪',both?
      '「あんた、鏡を見て覚えたの？」\n先に口をきいたのは澪だった。隣の澪がうなずく。\n\n次の日、ひばり理容の椅子に、目のところが一本だけ光るお客がいた。\n「今度は、あんたに似合う髪にしようね」':
      '「電話してくれた？」\n澪にとっては、あの夜の続きだった。\n\n「したよ。髪、まだ半分だよ」\n\n澪が、僕の左の耳に櫛を当てた。「ずいぶん待たせちゃったね」',
      '天窓の向こう　／　終幕');
    body.append(insert(12,'ひばり理容の澪'),card('日曜の夜。二人で日めくりを破いた。初めて見る日付の月曜日だった。'));
    if(e.f.album)body.append(picture(),card('絹さんの電話で目を覚ました。\n「三脚、借りてきたよ。澪ちゃんを連れておいで」'));
    for(const p of puzzles)if(e.s.solved.includes(p.id))body.append(detail('暮らしの謎　'+p.title,p.reason));
    for(const [i,m] of e.s.threads.entries())if(m===3)body.append(detail(stories[i][0],stories[i][2][7]));
    body.append(done('読み終える'));audio.phrase([62,65,69,74,76,74],.5,'felt');
  }
  function mechanism(){
    const e=E(),id=e.place,[key,title,text,after]=controls[id];
    const ok=e.s.unlocked.includes(key);
    show(title,ok?after:text,sites[id].name);
    if(!ok)body.append(btn(({release:'レバーを下げる',valve:'弁を閉める',power:'電源を入れる',hatch:'留め金を抜く'})[key]||'かんぬきを抜く',()=>{
      if(e.place===id&&e.operate()){audio.chime(true);render();mechanism();}
    },'activate','gold'));
    body.append(done('通路に戻る'));
  }
  function look(){
    const e=E(),id=e.place,p=sites[id];
    if(controls[id]&&id!=='roof'){mechanism();return;}
    if(e.flat){indoor();return;}
    if(homes[id]){threshold();return;}
    if(id==='bin'){door();return;}
    if(id==='tower'){tower();return;}
    if(p.art===10||p.art===11){lift();return;}
    if(e.greeting){greeting();return;}
    {
      let text=stills[id]||'手すり越しに干した布団が見える。時々、扉の開く音がする。';
      if(id==='tap')text=e.unseen?'水の粒が空中で割れた。そこに僕の手の甲がある。向こうが透けて見えても、水は僕の形に沿ってこぼれる。':'水を飲んだ。蛇口の水が僕の手の甲で弾け、足元に落ちた。';
      if(p.art===15)text=id[0]==='e'?'自転車置場に近い東階段。手すりに新聞のインクが薄く付いている。':'西階段は屋上まで続く。どこかの家から、醤油の焦げる匂いがする。';
      if(p.art===12)text=p.level===5?'五〇三号室からエレベーターの溝まで、埃が二本の帯になって途切れている。':'西と東の階段の間を、風が通り抜けていく。';
      if(p.service)text='非常階段は西と東に交互に付いている。各階の両端には共用廊下に戻る扉がある。';
      show(p.name,text);
      if(controls[id])body.append(btn(controls[id][1],mechanism,'mechanism','gold'));
      localDetails();
      if(id==='farm'&&!e.f.water)body.append(card('畝の端にじょうろが置いてある。'));
      if(id==='farm')body.append(btn(e.f.water?'じょうろの水を汲み直す':'じょうろに水を汲む',()=>{
        e.f.water=true;e.log('菜園でじょうろを借りた。');close();
      },'water'));
      if(id==='mail')body.append(btn('五階の朝刊を待つ',()=>deliveryWait(true),'startRide'));
      if(id==='office')body.append(btn('掲示を手帳に写す',()=>{e.log(stills.office);e.s.notice=true;close();},'copy'));
      if(id==='shop'&&e.here.some(n=>n.id===5))body.append(btn('店主のところへ',()=>talk(5),'owner'));
    }
    body.append(done());
  }
  function objective(e){
    const f=e.f;
    if(f.finished)return '七日間を抜けた。結末と住人の記録を読み返せます。';
    if(controls[e.place]&&!e.s.unlocked.includes(controls[e.place][0]))return controls[e.place][1]+'がある。目の前を調べよう。';
    if(sites[e.place].service)return '外廊下から天窓の裏へ。両端のかんぬきを外すと共用廊下に戻れる。';
    if(!f.blocked){
      if(e.place==='c52')return '東へ4歩、北へ1歩で澪の503号室。画面の左右で旋回、下の矢印で前進。';
      if(e.place==='c53')return '北へ1歩で澪の503号室だ。';
      return '5階の503号室か、地上のゴミ捨て場の天窓を確かめよう。';
    }
    if(e.flat){
      if(e.place==='r503_work'&&!f.portrait)return '鏡台の脇に写真が立ててある。';
      if(e.flat==='r502'&&!f.drug&&e.place==='r502_in')return '北の台所から東へ。僕の机に銀の箱がある。';
      if(e.place==='r502_k'&&!f.drug)return '東の部屋に僕の机がある。';
      if(e.flat==='r502')return f.drug?'自宅。玄関から共用廊下に戻れる。':'澪に預かった銀の箱は僕の机の中だ。';
      return e.unseen?'隣の部屋の音を聞き、薬が切れる前に距離を取ろう。':'姿が見えている。起きている人と同じ部屋に入ると見つかる。';
    }
    if(e.door&&f.drug)return '戸が動いた。今なら透明になって中に入れる。';
    if(!f.drug)return '5階の502号室へ。自宅の机に澪から預かった銀の箱がある。';
    if(e.greeting)return '朝刊の航だ。五階のエレベーターが開く。';
    if(e.encounter)return e.encounter.title+'　／　二人の話し声が聞こえる。';
    if(e.open&&e.place==='bin')return '戸が開いている。こちらの姿は見えているだろうか。';
    if(f.loop&&!f.visitor)return '銀の腕時計が動き始めた。時刻を選んで針を合わせてみよう。';
    if(!f.glass&&!f.portrait)return '天窓の下と澪の部屋。鍵を持つ人の足取りを追う。';
    if(!f.glass)return '清掃のフミさんが引き戸を開けるのは、どの朝だろう。';
    if(!f.portrait)return '澪の部屋の鍵は姉の梓さんが預かっている。';
    if(hasTake(e)<0)return '朝刊を配る航が、五階の誰かにおじぎをするらしい。';
    if(!f.loop)return '一週間の暮らしを見届ける。住人の目撃記録は手帳で読み返せる。';
    if(!f.pair)return '手帳に記した朝、同じ時刻。今度は別の場所から航を見る。';
    if(!f.bell)return '見えない車輪を音で追えないか。自転車屋に相談してみよう。';
    if(e.s.tag<0)return '五階で扉が開く瞬間に、鈴を試そう。';
    if(!f.track)return days[e.s.tag]+'曜の朝、見えない車輪を追う。鈴は隣の区画まで聞こえる。';
    if(!f.dock)return '鈴の途切れた所に触れてみたい。姿が消えても、水はどうだろう。';
    return '給水塔の芝生で、銀の時計を扉へ。';
  }
  function updateTime(){
    const e=E(),s=e.s,f=e.f;
    const now=f.finished?'翌週の月曜':stamp(s.time);
    $('localTime').textContent=now;
    $('round').textContent=f.loop&&!f.finished?s.lap+'周目':'';
    $('pace').textContent='×'+s.speed;
    $('watch').textContent=f.loop?'時刻移動':'待つ';
    $('useDrug').hidden=!f.drug||f.finished;$('useDrug').disabled=e.unseen;
    $('useDrug').textContent=e.unseen?'透明 '+leftLabel(s.left):'透明になる';
    meter.hidden=!e.unseen;meter.firstElementChild.style.width=s.left/DOSE*100+'%';
    document.body.classList.toggle('invisible',e.unseen);
    for(const n of live){
      n.hidden=!f.started||f.finished;
      if(!n.hidden&&n.closest('dialog').open)n.textContent=now+(e.unseen?'　透明 '+leftLabel(s.left):'')+'　×'+s.speed;
    }
    const countdown=body.querySelector('.door-clock');
    if(countdown&&e.door)countdown.textContent='戸が閉まるまで　'+leftLabel(e.door.end-s.time);
    const spray=body.querySelector('.apt-water');if(spray&&file.open)water(spray);
    const ring=e.ringing;
    const chime=ring?[e.s.pass,ring.i,ring.local].join('/'):'';
    if(chime&&lastChime!==chime&&!f.finished)audio.phrase(ring.local?[87,91]:[79],.16,'bell');
    lastChime=chime;
  }
  const accessKey=e=>[e.place,e.unseen,e.open,e.door?.start,e.greeting,e.s.tag].join('/');
  const sceneKey=e=>[accessKey(e),e.scene.text,e.scene.evidence.join(),Object.keys(e.s.found).length,e.ringing?.at,e.ringing?.to,e.encounter?.id,e.gathered,e.local?.id,e.today,
    e.sounds.map(n=>n.place+n.act).join(','),e.here.map(n=>n.id+n.act).join('/'),e.f.pair,e.f.bell,e.f.track,e.f.dock].join(':');
  function refresh(){
    const e=E(),f=e.f,p=sites[e.place],face=e.state.location.facing;
    const area=$('nearby');area.replaceChildren();notice.replaceChildren();paths.replaceChildren();
    $('sceneInstruction').textContent=e.state.mode==='inspect'?'中央で調べる':'左右で旋回';
    $('objective').textContent=objective(e);$('position').textContent=turns[face]+'向き';
    $('modeName').textContent=f.finished?'終幕':e.unseen?'透明':'探索中';
    $('estateMap').textContent=e.flat?'間取り':'団地図';
    document.querySelector('.map-card .card-title span').textContent=e.flat?homes[e.flat].n+'号室':p.level?'三号棟　'+p.level+'F':'屋外';
    $('route').textContent=e.hint||'';
    $('route').hidden=!e.hint;
    if(f.finished){
      $('zoneName').textContent='ひばり理容';$('position').textContent='翌週';
      area.append(btn('結末を読み返す',ending,'ending'));
      document.querySelectorAll('[data-move],#inspectButton').forEach(b=>b.disabled=true);
    }else{
      const focus=p.home?(p.key==='work'?homes[e.flat].item:p.short):homes[e.place]?'玄関':(p.art===10||p.art===11)?'エレベーター':e.place==='r502'?'自宅の机':e.place==='bin'?'引き戸':e.place==='r503'?'澪の玄関':e.place==='tower'?'芝生':e.place==='office'?'掲示板':'周囲';
      area.append(btn(focus+'を調べる',look,'look','week-primary'));
      const control=controls[e.place];
      if(control&&(e.place==='roof'||!e.s.unlocked.includes(control[0])))area.append(btn(control[1],mechanism,'mechanism','week-hot'));
      const novel=e.scene.evidence.filter(k=>!Object.hasOwn(e.s.found,k));
      if(novel.length)area.append(btn('気になるもの　'+novel.length,look,'evidence','week-hot'));
      if(homes[e.place]){
        if(e.place==='r502'||e.door&&f.drug)area.append(btn(e.unseen||e.place==='r502'?'中に入る':'透明になって入る',slip,'enter','week-hot'));
        else if(f.drug)area.append(btn('鍵の音を待つ',chooseOpening,'ambush','week-hot'));
      }
      if(e.flat){
        area.append(travel(e.flat,'廊下へ出る'));
        if(e.flat==='r502'&&!f.drug&&p.key!=='work')area.append(travel('r502_work','僕の机へ',true));
      }
      if(e.greeting)area.append(btn('航を見る',()=>e.vantage===0&&!e.unseen?lift():greeting(),'witness','week-hot'));
      if(e.f.pair&&e.f.bell&&e.greeting)area.append(btn('鈴を使う',compare,'clip','week-hot'));
      if(e.ringing)area.append(btn('♫ 鈴の音を追う',sound,'sound','week-hot'));
      if(e.gathered&&!e.f.album)area.append(btn('集合写真の輪に近づく',album,'album','week-hot'));
      if(e.encounter)area.append(btn('二人の話を聞く',meeting,'meeting','week-hot'));
      for(const n of e.here)area.append(btn(people[n.id].name+(e.flat?'の様子を見る':e.unseen?'に聞き耳':'と話す'),()=>talk(n.id),'p'+n.id));
      const resident=e.local;
      if(resident&&!e.unseen)area.append(btn('呼び鈴を押す',()=>talk(resident.id,true),'knock'));
      area.append(btn('ここで待つ',clock,'wait'));
      const here=e.here;
      if(here.length){
        notice.textContent=here.map(n=>people[n.id].name+'　'+n.act).join('　／　');
        if(!file.open&&!$('bagDialog').open)here.forEach(n=>e.observe(n));
      }
      for(const n of e.sounds)notice.append(el('span','bell','　'+sites[n.place].short+'から'+homeSound(n)));
      if(e.ringing)notice.append(el('span','bell',e.ringing.local?'　チリン、チリン。すぐ近い。':'　チリン……遠くで鈴が鳴った。'));
      if(p.art===11){
        paths.append(el('small','','行先階'));
        for(let i=1;i<=5;i++)paths.append(btn(i+'階',()=>go('car'+i),'car'+i,i===p.level?'active':''));
      }
      for(const step of edges[e.place]){
        if(step.via==='lift'||step.via==='door')continue;
        const target=sites[step.to],dir=direction(e.place,step.to);
        const label=e.blocked(step)?'施錠 '+turns[dir]+'　':step.via==='stairs'||step.via==='fire'?(dir==='north'?'上る　':'下りる　'):
          step.via==='exit'?'通り抜け　':turns[dir]+'　';
        paths.append(travel(step.to,label+target.short));
      }
    }
    for(const id of ['watch','pace','estateMap'])$(id).disabled=f.finished;
    last=sceneKey(e);
    const panel=e.panel;e.panel=null;
    if(!f.started&&!file.open)opening();
    else if(panel==='caught'||panel==='caughtVisitor')discovered(panel==='caughtVisitor');
    else if(panel==='blocked')blocked();
    else if(panel==='look')look();
    else if(panel?.startsWith('find-'))examineClue(panel.slice(5));
    else if(panel?.startsWith('p'))talk(Number(panel.slice(1)));
    else if(panel==='visitor')visitor();
    else if(panel==='loop'||panel==='again'){
      for(const d of document.querySelectorAll('dialog[open]'))if(d!==file)d.close();
      loop(panel==='again');
    }else if(file.open&&lastDoor!==accessKey(e)&&['door','lift','tower','threshold'].includes(active))({door,lift,tower,threshold})[active]();
    if(file.open)updateLocal();
    updateTime();
  }
  function tick(){
    const e=E();if(!e.f.started||e.f.finished)return;
    const now=Date.now();e.sync(now);
    if(e.panel||last!==sceneKey(e)){render();save();}
    else{paint($('dungeon'));updateTime();}
    if(now-savedAt>2500){savedAt=now;save();}
  }
  for(const [id,fn] of Object.entries({diary,neighbors:roster,estateMap:()=>atlas(),watch:clock,useDrug:dose,pace:()=>{
    const s=E().s;s.speed=speeds[(speeds.indexOf(s.speed)+1)%speeds.length];
  }}))$(id).onclick=action(fn);
  E().sync();setInterval(tick,200);
  document.addEventListener('visibilitychange',tick);window.addEventListener('pagehide',()=>{tick();save();});
  function itemAction(first,other){
    if(E().f.finished)return;
    if(other&&[first.id,other.id].sort().join(',')==='film,portrait')return {label:'見比べる',run:proof};
    if(other)return;
    if(first.id==='watch')return {label:'腕時計を合わせる',run:()=>$('watch').click()};
    if(first.id==='vial'&&!E().unseen)return {label:'透明薬を使う',run:()=>$('useDrug').click()};
    if(first.id==='bell')return {label:'鈴を確かめる',run:()=>{if(E().f.pair)compare();else diary();}};
  }
  return {refresh,paint,map,itemAction,itemView:i=>{
    if(i.id==='film'||i.id==='portrait')return proofCard(i.id==='film'?'snap':'mio');
    if(i.id==='case')return insert(9,'銀の箱');
    if(i.id==='album')return picture();
    if(i.id==='can')return '<svg viewBox="0 0 100 100"><g stroke="#d7efde" stroke-width="6" fill="none"><circle cx="44" cy="39" r="25"/><path d="M58 67L89 33M79 26L96 39"/><path fill="#579584" d="M17 42H68L64 86H22Z"/></g></svg>';
    if(i.id==='bell')return '<svg viewBox="0 0 100 100"><g fill="#d99d52" stroke="#ffe4a1" stroke-width="4"><circle cx="50" cy="17" r="10" fill="none"/><path d="M16 71Q28 60 28 44A22 22 0 0 1 72 44Q72 60 84 71Z"/><path d="M40 78Q50 97 60 78Z"/></g></svg>';
  },reset(){active=last=lastDoor=lastChime='';file.close();savedAt=0;}};
}
