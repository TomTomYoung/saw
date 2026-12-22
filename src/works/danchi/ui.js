import {FACES} from '../../core/geometry.js';
import {art} from './art.js';
import {intro,placesAction} from './engine.js';
import {days,stamp,pad,split,DAY,WEEK,DOSE,people,places,route} from './schedule.js';
const $=id=>document.getElementById(id);
function el(tag,cls='',text=''){
  const node=document.createElement(tag);node.className=cls;node.textContent=text;return node;
}
function row(...buttons){const node=el('div','apt-row');node.append(...buttons);return node;}
const card=t=>el('p','apt-note',t);
const detail=(name,text)=>{const d=el('details');d.append(el('summary','',name),el('p','',text));return d;};
const jobs=[
  ['「うちは鍵を預かっていないよ。澪さんのお姉さんなら、水曜と土曜の夕方に部屋の風を通しに来る」','「あのホース、穴でも開いてるのかな。塔の下でだけ水が頭の上から戻ってくるんだよ」'],
  ['「月曜と木曜、朝七時から一時間だけ、業者が資源ごみを運び出すの。危ないから入口で待ってね」','「カメラの記録、業者が来る日だけここのモニターで確認できるって。事件の夜の分、保護しておこう」'],
  ['「澪は私の妹です。部屋は私が管理しています。あの晩のことを知っているなら、私にも教えてください」','「水曜と土曜は五時に上がれるから、六時まで部屋を開けておくわ。あの子の鉢、枯らしたくないの」'],
  ['「向かいの棟のうちから、五〇三の窓のすぐ外に澪さんが見えたんだ。落ちたあと、塔の草が丸く倒れた。風もないのに」','「変だよな。あそこ、窓の外にベランダなんてないのに。あの人、どこに立ってたんだ？」']
];
const boardText='資源回収　月・木　07:00〜08:00\n立ち会いは清掃のフミさん。\n\n散水当番　火・金　16:00から戸田さん\n火曜　中庭、バス停の順\n金曜　バス停、中庭、給水塔の順\n一区画20分。移動を含む。';
const clockLabel=s=>stamp(s.time)+(s.lap>1?'　'+s.lap+'周目':'');
const leftLabel=n=>{const sec=Math.ceil(n);return pad(Math.floor(sec/60))+':'+pad(sec%60);};
const logLine=e=>clockLabel(e.s)+(e.unseen?'　透明 '+leftLabel(e.s.left):'');
function nextTime(s,d,h,m){
  const t=d*DAY+h*3600+m*60;
  return t>s.time?t-s.time:WEEK-s.time+t;
}
export function attach({getEngine:E,render,save,audio,investigate}){
  const {paint,map,insert,water}=art(E);
  const file=$('file'),body=$('fileBody'),zone=$('shift');
  let active='',previous='',lastSave=0;
  document.body.classList.add('night','estate');
  document.title='天窓の向こう ｜ ひばり団地';
  document.querySelector('.edition').textContent='ひばり団地';
  document.querySelector('.floor-heading').hidden=true;
  document.querySelector('.map-card h2').textContent='団地図';
  document.querySelector('.map-card .card-title span').textContent='人の動き';
  document.querySelector('.map-legend').textContent='▲ あなた　● 住人';
  document.querySelector('footer').textContent='天窓の向こう　／　ひばり団地　　進行はこのブラウザーに保存されます。';
  $('prompts').hidden=zone.hidden=false;
  zone.innerHTML='<div class="mission"><div><h1>天窓の向こう</h1></div><button id="diary">手帳</button><button id="estateMap">団地図</button><button id="watch">待つ</button></div><div class="apt-strip"><strong id="localTime"></strong><span id="round"></span><button id="pace" title="時間の進む速さを変える">×1</button><button id="useDrug">透明になる</button></div><div class="apt-meter" hidden><i></i></div><p id="objective"></p>';
  $('resetButton').textContent='この作品を最初から';
  $('resetConfirm').querySelector('p').textContent='ひばり団地の記録をすべて消して始めますか？';
  $('help').querySelector('p').textContent='アイテムを押すと、使ったり、裏返したり、二つ並べて見比べたりできます。「手帳」には住人の話が残ります。';
  $('help').prepend(card('歩いて一つの区画を移ると団地の時計が1分進みます。団地図から目的地を選んでも同じ道を通ります。\n標準では実時間1秒で団地の1分。会話中も時計は進みます。上部の倍率で変更できます。\n姿が消えているときは会話の代わりに聞き耳を立てます。'));
  function btn(label,fn,id,cls=''){
    const b=el('button',cls,label);
    if(id)b.dataset.apt=id;
    b.onclick=()=>{
      const e=E();e.sync();
      if(e.panel){render();save();return;}
      fn();save();updateTime();
    };
    return b;
  }
  function show(title,text='',tag='ひばり団地',mode=''){
    active=mode;
    $('fileTag').textContent=tag;$('fileTitle').textContent=title;$('fileText').textContent=text;
    body.replaceChildren();
    if(!file.open)file.showModal();
    file.scrollTop=0;$('fileTitle').focus({preventScroll:true});
    $('dismiss').hidden=mode==='opening';
    updateTime();
  }
  function close(){
    if(active==='opening')return;
    active='';file.close();E().inspect(false);render();save();
  }
  $('dismiss').onclick=close;file.oncancel=ev=>{ev.preventDefault();close();};
  function go(at,look=false){
    const e=E();active='';file.close();e.travel(at);
    if(!e.panel&&look)e.panel='look';
    render();save();
  }
  const travel=(i,label=places[i],look=false)=>btn(label,()=>go(i,look),'go'+i);
  const done=(title='戻る')=>btn(title,close,'close');
  function opening(){
    show('天窓の向こう',intro,'ひばり団地　／　日曜の夜','opening');
    body.append(insert(8,'散髪中に聞いたガラスの音'),btn('音がしたときのこと',()=>{
      show('右の耳の上だけ','夜九時十七分。隣に住む幼なじみの澪に、髪を切ってもらっていた。\n\nガラスが砕けた瞬間、鏡の中で澪と目が合った。耳に当たっていた櫛が、ぴたりと止まった。\n\n「下に誰かいる。救急車、お願い」\n\n澪は階段を駆け下りた。僕が救急隊を案内して戻ると、割れた天窓の下には誰もいなかった。','五〇三号室　／　昨夜','opening');
      body.append(card('午前零時。階下で瓶が一本割れた。二つ数えて、もう一本。\n\n警察に話せることは話した。右の耳の上しか切っていない。澪はまだ帰ってこない。'),row(...[4,1].map(i=>btn(i===4?'ゴミ捨て場へ':'澪の部屋へ',()=>{
        E().begin();go(i,true);
      },'first'+i,'gold'))));
    },'begin','gold'));
  }
  function blocked(){
    const e=E(),room=e.place===1;
    e.turnBack();
    show(room?'五〇三のドア':'赤い封鎖テープ',room?
      '鍵が掛かっている。澪の姉の梓さんに、部屋には入れないと言われた。廊下で僕を見ていた人たちが、いっせいに目をそらす。':
      '引き戸に鎖が巻いてある。割れたガラスがまだ残っているらしい。管理室の張り紙に「関係者以外立入禁止」。',
      room?'五階の廊下':'ゴミ捨て場');
    body.append(card('いったん諦めて、家に帰ろう。\n\n自分の手を見たとき、澪が僕に預けた銀の箱を思い出した。'),btn('自宅へ引き返す',()=>go(0,true),'retreat','gold'),done('ここに残る'));
  }
  function home(){
    const e=E();
    if(!e.f.blocked){
      show('切りかけの髪','先に澪を捜そう。');body.append(row(travel(4,'ゴミ捨て場へ',true),travel(1,'澪の部屋へ',true)));return;
    }
    if(e.f.drug){
      show('五〇二の机',e.unseen?'鏡には、誰もいない部屋が映っている。':'鏡の中の僕は、右耳だけ出ている。\n澪の店が開いたら、続きから切ってもらおう。');
      body.append(row(btn('手帳',diary),btn('時計を見る',clock)),done());return;
    }
    show('預かりもの','土曜の夕方、呼び鈴が鳴った。ドアを開けても誰もいない。\n「私。手、握っててくれない？」\n\n澪の声だった。差し出した手を、温かい指が握った。足元には銀の箱があった。\n\n給水塔の下で拾い、蓋を開けた拍子に、小瓶から薬が一滴、手の甲に落ちたという。箱の時計が四十五分を刻んだところで、澪の姿が戻った。\n\n「うち、明日も子供が髪を切りに来るの。月曜に交番に届けるまで、預かってくれない？」','自宅　／　机の引き出し');
    body.append(insert(9,'銀の箱の小瓶と腕時計'),card('姿を消せば、誰かが戸を開けたとき、一緒に入れる。薬の効き目は四十五分。'),btn('箱を持ち出す',()=>{
      e.take();audio.phrase([57,64,69],.24,'glass');close();
    },'take','gold'));
  }
  function dose(){
    const e=E();if(!e.dose())return;
    audio.phrase([74,73,69,57],.22,'glass');render();save();
  }
  function board(){
    const e=E();if(!e.f.board)e.log('管理室の回収日と散水の順番を手帳に写した。');
    e.f.board=true;show('今週の当番','端に、団地の子が描いた傘の落書きがある。','管理室　／　自治会掲示板');
    body.append(card(boardText),btn('時計を見る',clock,'clock'),done('手帳に写して戻る'));
  }
  function look(){
    const e=E(),i=e.place;
    if(!e.f.blocked&&[1,4].includes(i)){blocked();return;}
    if(i===0){home();return;}
    if(i===5){board();return;}
    if([1,4,6].includes(i)){access(i);return;}
    const views={
      2:['階段の踊り場','五階から見下ろす。ゴミ捨て場の天窓には、給水塔の白い円筒と、雲が映っている。\n\n五〇三のドア脇に、梓さんのメモ。「水・土、午後五時から一時間、換気に来ます」'],
      3:['蛇口からひとしずく',e.unseen?'水の粒だけが宙で割れた。そこに僕の手の甲がある。姿が消えても、水は僕を素通りしない。':'手をかざす。水が手の甲で弾け、ズボンの裾を濡らした。'],
      7:['バス停のベンチ','「投書　晴れているのに給水塔のそばで雨が降りました。水道管を点検してください」\n\n管理人の返事はまだない。']
    };
    show(...views[i],places[i]);body.append(done());
  }
  function access(i){
    const e=E(),room=i===1,tower=i===6;
    doorState=e.access(i);
    if(!e.f.drug&&!tower){
      show('その前に','自宅に預けられた、あの箱を持ってこよう。');
      body.append(travel(0,'自宅の机へ',true));return;
    }
    if(tower&&e.f.hatch){hatch();return;}
    if(!tower&&((room&&e.f.portrait)||(!room&&e.f.glass))){evidence(i);return;}
    const state=e.access(i);
    const closed=room?'鍵が掛かっている。ドア脇に梓さんの字で「換気は水曜と土曜。午後五時から六時まで」。':
      tower?'柵は閉まっている。縁の草だけが丸く寝ている。根元にあったはずのホースが、今日は巻かれている。':
      '引き戸は施錠されている。「資源回収は月曜と木曜、朝七時から八時。立ち会いはフミまで」';
    const open=room?'梓さんが鉢に水をやっている。玄関は風を通すために開いている。':
      tower?'戸田さんが柵を開けて水をまいている。空中で水しぶきが弾けている。':
      'フミさんが袋を運び出すたびに、引き戸の隙間から奥のモニターが見える。';
    const line=state==='early'?'草が楕円形に寝ている。真ん中には足の裏の形に、二か所だけ芝が残っていた。':
      state==='locked'?closed:open+(state==='seen'?'\n姿が見えているうちは、呼び止められてしまう。':'');
    show(places[i],line,'ひばり団地　／　現地', 'door'+i);
    if(state==='inside'){
      if(tower){searchWater();return;}
      body.append(btn(room?'部屋に入って鏡台を調べる':'中に入って録画を調べる',()=>{
        const result=e.collect(i);
        if(['glass','portrait'].includes(result)){audio.chime(true);evidence(i);}
        else access(i);
      },'enter','gold'));
    }else if(state==='seen'&&e.f.drug)body.append(btn('透明になる',dose,'dose','gold'));
    else if(state==='locked')body.append(btn('時計を見る',clock,'clock'));
    body.append(done('外で様子を見る'));
  }
  function searchWater(){
    const c=el('canvas','estate-picture apt-water');
    c.width=800;c.height=400;c.setAttribute('aria-label','散水中の草地。水が何かに当たっているところに触れる');
    const feedback=el('p','apt-warn');feedback.setAttribute('role','status');
    function reach(x,y){
      const e=E();
      if(e.collect(6,x,y)==='hatch'){
        audio.phrase([45,64,65,69],.4,'glass');hatch();
      }else if(e.access()!=='inside')access(6);
      else feedback.textContent='手は空を切った。水はそのまま足元まで落ちてくる。';
    }
    c.onclick=event=>{
      const r=c.getBoundingClientRect(),e=E();e.sync();
      if(e.panel)render();
      else reach((event.clientX-r.left)*800/r.width,(event.clientY-r.top)*400/r.height);
      save();
    };
    const alt=detail('場所を言葉で選ぶ','左から右へ水が降り注ぐ。右手の茂みの上だけ、細かい水の粒が丸い弧を描く。');
    alt.append(row(...['左','中央','右'].map((label,i)=>btn(label,()=>reach(144+256*i,232),'reach'+i))));
    body.append(c,el('small','','柵の内側へ入った。手を伸ばす場所を絵の中で選ぶ。'),feedback,alt,done('外に戻る'));
    water(c);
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
  function evidence(i){
    const e=E(),room=i===1;
    if(room){
      show('鏡台の写真','澪が耳に穴を開けた日、僕が撮った写真だ。\n「片っぽだけでいい。こっち側を向いたときだけ月が出るでしょ」\n\n鏡台の脇には、昨日僕が座った椅子がまだある。','五〇三号室');
      body.append(insert(10,'鏡台と椅子'));
    }else{
      show('二人の澪','天窓の下に横たわる女性。そこへ誰かが駆け込んでくる。顔を上げた瞬間、二人の横顔が同じ画面に収まった。\n\n次の瞬間、画面が真っ白になった。','ゴミ捨て場　／　前の日曜');
    }
    body.append(proofCard(room?'mio':'snap'),el('small','','手帳に写した横顔。背景の文字は反転していない。'));
    if(e.f.glass&&e.f.portrait)body.append(btn('二つの記録を比べる',deduce,'compare','gold'));
    body.append(done('外へ戻る'));
  }
  function deduce(){
    const e=E();
    show('三日月の位置','澪がピアスを着ける耳は片方だけだ。僕が写真を撮った日から変わっていない。\n天窓の下で、僕の髪を切っていた澪はどちらだろう。','手帳　／　写真の照合');
    body.append(proofCard('mio'),proofCard('snap'));
    if(e.f.solved){
      body.append(card('あとから駆け込んだほうが澪だ。先に映った人の月は、鏡の中のように左右が逆だった。'),done());return;
    }
    const msg=el('p','apt-warn');msg.setAttribute('role','status');
    const decide=side=>{
      if(!e.identify(side)){msg.textContent='この人と、写真の澪。月を着けた耳は同じだろうか。';return;}
      show('鏡の向こうの顔','腕を伸ばし、倒れている人を抱き起こそうとしたのが澪だった。\n\n落ちた人の耳には、左右がそっくり入れ替わった三日月。僕が鏡越しに見ていた澪と同じだ。','手帳　／　確かめたこと');
      body.append(card(e.f.hatch?'二人のうち、どちらが澪かを回収係に伝えよう。':e.f.loop?'澪はあの人を助けに行った。二人はどこに消えたんだろう。':'日曜の夜に何かが起きた。今度の日曜まで、団地の様子を見届けよう。'),e.f.hatch&&e.place===6?btn('回収係に伝える',hatch,'tell','gold'):done());
    };
    body.append(row(btn('先に映った人',()=>decide('right'),'firstIn'),btn('駆け込んだ人',()=>decide('left'),'lastIn')),msg);
  }
  function talk(id){
    const e=E(),n=e.here.find(n=>n.id===id);
    if(!n){show('通り過ぎた','もうここにはいない。');body.append(done());return;}
    const hidden=e.unseen,p=people[id];
    const line=jobs[id][Number(hidden)];
    if(!(e.s.witnesses[id]&(hidden?2:1)))e.log(p.name+(hidden?'の独り言を聞いた。':'と話した。'));
    e.s.witnesses[id]|=hidden?2:1;
    show(p.title+'の'+p.name+(hidden?'の声':''),line,places[e.place]+'　／　'+n.job);
    body.append(el('small','',hidden?'姿を消して、聞き耳を立てた。':'手帳に話を記録した。'),done());
  }
  function diary(){
    const e=E(),f=e.f;
    show('聞き込み手帳','日曜 21:17　ガラスが割れた。澪の姿を最後に見たのは五〇三、鏡の前。','ひばり団地　／　手帳');
    if(f.glass&&f.portrait)body.append(btn('二枚の写真を照合',deduce,'compare','gold'));
    if(f.solved)body.append(card('あとから駆け込んだほうが澪だった。'));
    if(f.visitor)body.append(detail('あの訪問者の話','地球の外から来た回収係。調査員は銀の箱を失い、五階の窓越しに見た人の姿を写して転落した。二人を保護した救命艇は広い草地に着地する。姿を隠す仕組みは薬と同じ。自分の体で試せるだろうか。'),btn('訪問者の話を読み返す',visitor,'recall'));
    if(f.board)body.append(card(boardText));
    for(const [id,mask] of e.s.witnesses.entries()){
      if(mask)body.append(detail(people[id].name+'の話',jobs[id].filter((_,n)=>mask&(1<<n)).join('\n')));
    }
    if(!f.drug)body.append(card('ひばり理容の澪。土曜に僕に預けた箱は、自宅の机にある。'));
    else body.append(detail('澪から預かった銀の箱','給水塔の下で澪が拾った。小瓶の薬が手につくと、姿が服ごと四十五分消える。触れることはできる。元に戻ったらまた使える。'));
    body.append(detail('団地を調べる','管理室に作業の掲示がある。階段にも部屋の持ち主からの伝言が残る。姿を消せば、人に見とがめられずにそばに行ける。閉まった扉や壁は通り抜けられない。'),
      detail('時間について','標準速度では実時間の1秒が団地の1分。会話中も薬の効き目は減り続ける。「待つ」で早送りした時間も同じ。'+(f.loop?'時計の「跳ぶ」なら日付や時刻を直接選べる。':'時間は先に進む。日曜日の次は月曜日だ。')),
      row(btn('団地図',atlas),btn('時計',clock)),done('手帳を閉じる'));
  }
  function atlas(){
    const e=E();
    show('ひばり団地','行き先を選ぶと、道に沿って歩く。一区画につき一分。','三号棟　／　案内板','map');
    const panel=el('canvas','apt-map');panel.width=520;panel.height=480;map(panel);
    const list=el('div','apt-places');
    places.forEach((name,i)=>{
      const steps=route(e.world,e.place,i).length-1;
      const b=travel(i,name+'　'+(steps?steps+'分':'現在地'));b.disabled=!steps;list.append(b);
    });
    const wraps=el('div','apt-grid');wraps.append(panel,list);
    body.append(wraps,el('div','apt-locals'),done());livePeople();
  }
  function livePeople(){
    const e=E(),n=body.querySelector('.apt-locals');
    if(!n)return;
    const all=e.people;
    n.replaceChildren(...people.map((p,i)=>{
      const a=all.find(v=>v.id===i),line=el('div');
      const name=el('span','',p.name);name.style.color=p.color;
      line.append(name,el('span','',a?(a.to===a.at?places[a.at]+'　'+a.job:places[a.at]+'から'+places[a.to]+'へ'):'団地の外'));return line;
    }));
  }
  function stakeout(){
    const e=E();
    const form=el('div','apt-dials');
    const fields=[24,60].map((size,i)=>{
      const select=el('select');select.id='waitDial'+i;
      select.setAttribute('aria-label',i?'待ち合わせの分':'待ち合わせの時');
      for(let k=0;k<size;k++)select.add(new Option(pad(k),String(k)));
      select.value=String(i?0:(Math.floor(e.s.time/3600)+1)%24);
      form.append(select,el('small','',i?'分':'時'));return select;
    });
    form.append(btn('この時刻まで待つ',()=>{
      const t=Number(fields[0].value)*3600+Number(fields[1].value)*60;
      const delta=t-e.s.time%DAY;
      e.elapse(delta>0?delta:delta+DAY);
      e.s.speed=1;active='';file.close();e.inspect(false);render();save();
    },'until'));
    body.append(el('small','','ここで待つ。過ぎた時刻なら翌日まで。'),form);
  }
  function clock(){
    const e=E(),s=e.s;
    show(e.f.loop?'七つの曜日':'団地の時計',e.f.loop?'時刻を合わせると、今いる場所のまま一週間のどの瞬間にも移れる。':'会話中もページを閉じている間も時間が進む。待てば、その間に住人が動き、薬の効き目も減る。','時計','clock');
    const wait=delta=>{
      e.elapse(Math.max(0,delta));s.speed=1;active='';file.close();e.inspect(false);render();save();
    };
    const {d,t}=split(s.time);
    if(e.f.loop){
      const form=el('div','apt-dials');
      const fields=[days.map(a=>a+'曜'),24,60,60].map((size,i)=>{
        const select=el('select');select.id='dial'+i;select.setAttribute('aria-label',['曜日','時','分','秒'][i]);
        const items=i?Array.from({length:size},(_,k)=>pad(k)):size;
        items.forEach((text,k)=>select.add(new Option(text,String(k))));
        select.value=String([d,Math.floor(t/3600),Math.floor(t/60)%60,t%60][i]);
        form.append(select);if(i)form.append(el('small','',['','時','分','秒'][i]));return select;
      });
      body.append(form,btn('この瞬間に跳ぶ',()=>{
        if(e.jump(...fields.map(f=>Number(f.value)))){
          active='';file.close();audio.phrase([76,71,64,62,74],.16,'glass');render();save();
        }
      },'jump','gold'));
    }
    if(!e.f.loop)stakeout();
    body.append(row(...[10,60,360].map(n=>btn(n>=60?n/60+'時間':n+'分',()=>wait(n*60),'wait'+n))),
      row(btn('次の朝6時まで',()=>{
        const {d,t}=split(s.time);wait(nextTime(s,t>=21600?(d+1)%7:d,6,0));
      },'dawn'),btn('翌日の0時まで',()=>wait(DAY-(s.time%DAY)),'midnight')));
    if(!e.f.loop&&e.f.drug)body.append(btn('週明けまで過ごす',()=>wait(WEEK-s.time),'week'));
    body.append(detail('時計の進み方','倍率ボタンで標準、5倍、30倍、120倍に切り替えられる。標準は実時間1秒につき団地の1分。待ち終わったら標準速度に戻る。'),done('時計をしまう'));
  }
  function loop(again){
    if(again){
      show('また月曜が来た','机の上の時計が、また七日分巻き戻った。記憶と手帳は残っている。','自宅　／　'+E().s.lap+'周目');
    }else{
      show('八日目の月曜日','月曜、午前零時。階下で瓶が一本割れた。二つ数えて、もう一本。\n\n七日前と同じ音。同じ位置にある引き出しの傷。右の耳をなぞる。この一週間で伸びた分だけ、髪が短くなっている。\n\n先週の月曜日が、もう一度始まった。','五〇二号室');
      body.append(insert(9,'時刻の戻った銀の時計'),card('銀の箱の時計に触れた。針を動かすと、指の先で朝が来て、夕方になった。手を離すとまた夜だ。\n\n曜日も、時刻も、僕が選べる。'));
      audio.phrase([69,65,64,62,61,62],.3,'felt');
    }
    body.append(btn('腕時計を合わせる',clock,'setClock','gold'),done('部屋に戻る'));
  }
  function visitor(){
    show('最初の訪問者','「やっと、こちらからもあなたの時刻が分かった」\n\n声はすぐ後ろからした。振り向くと、背の高い、目のところに一本だけ光の走った人がいた。','ひばり団地　／　時刻の継ぎ目');
    body.append(insert(11,'星空のような上着の訪問者'),btn('あなたは誰ですか',()=>{
      show('回収係','「この星の外から来ました。銀の箱を落とした調査員を迎えに」\n\n「地上では、箱の薬で体を隠します。薬が切れると、私たちの体は最後に見た人の姿を写すんです。あの夜、箱を捜していた調査員は、五階の窓をのぞき込んで船から落ちました。救命艇が拾ったのは二人。どちらか一人は、そちらの住人です」\n\n「二人の区別がつかず、艇は救助を待っています」','訪問者の話');
      body.append(btn('なぜ一週間が戻るんですか',()=>{
        show('救難信号','「事故のあとの午前零時から、救命艇は七日間、周囲の時間を保存します。救助が済まなければ、そこから先へは進めません。私の仲間を地球に置き去りにしないためです」\n\n「時計の持ち主だけがその外へ出られる。あなたが初めて針を動かしたから、私もここに来られた」','訪問者の話');
        body.append(card('「救命艇は広い草地に降ります。艇は箱に入っていた薬と同じ仕組みで、姿を隠しています」'),done('手帳を閉じる'));
      },'why','gold'));
    },'who','gold'));
  }
  function hatch(){
    const e=E();
    show('地上二メートルの雨','水の筋が、何もない空で二つに分かれる。手のひらを押し当てると、冷たい曲面。指先でなぞった輪郭に沿って、扉が開いた。','給水塔下　／　救命艇');
    if(!e.f.solved){
      body.append(card('「二人の横顔が同じなのです。地上の人がどちらか、あなたには分かりますか」'),
        e.f.glass&&e.f.portrait?btn('二枚の写真を照合',deduce,'compare','gold'):done('記録を集めに戻る'));return;
    }
    body.append(card('「あなたの星の人はどちらですか」\n\n「あとから駆け込んだ人です。あなたの調査員は、理容室の鏡に映った姿を写したんだ」'),
      btn('澪を先に起こす',()=>finish(1),'saveMio','gold'),btn('二人を一緒に起こす',()=>finish(2),'saveBoth'));
  }
  function finish(choice){if(E().finish(choice)){close();ending();}}
  function ending(){
    const both=E().s.ending===2;
    show(both?'二つの三日月':'切りかけの髪',both?
      '「鏡、見て覚えたの？」\n最初に口をきいたのは澪だった。隣の澪が、申し訳なさそうにうなずいた。\n\n翌朝、ひばり理容の椅子には、目のところが一本だけ光るお客がいた。\n「今度は、あんたに似合う髪にしようね」':
      '「電話してくれた？」\n澪にとっては、あの夜の続きだった。回収係が仲間を連れて空へ帰るまで、僕たちは手を握っていた。\n\n次の日曜、澪が僕の左の耳に櫛を当てた。「ずいぶん待たせちゃったね」',
      '天窓の向こう　／　終幕');
    body.append(insert(12,'ひばり理容の澪'),card('日曜の夜、二人で午前零時を待った。やがて澪が日めくりを一枚破いた。初めて見る日付の月曜日だった。'),done('読み終える'));
    audio.phrase([62,65,69,74,76,74],.55,'felt');
  }
  let doorState='';
  const meter=zone.querySelector('.apt-meter');
  const live=[file,$('bagDialog'),$('audioSettings')].map(d=>{
    const t=el('div','apt-live');d.querySelector('.file-head').after(t);return t;
  });
  function updateTime(){
    const e=E(),s=e.s,f=e.f;
    $('localTime').textContent=f.finished?'翌週の月曜':stamp(s.time);
    $('round').textContent=f.loop&&!f.finished?s.lap+'周目':'';
    $('pace').textContent='×'+s.speed;
    $('watch').textContent=f.loop?'時刻移動':'待つ';
    $('useDrug').hidden=!f.drug||f.finished;
    $('useDrug').disabled=e.unseen;
    $('useDrug').textContent=e.unseen?'透明 '+leftLabel(s.left):'透明になる';
    meter.hidden=!e.unseen;
    meter.firstElementChild.style.width=s.left/DOSE*100+'%';
    document.body.classList.toggle('invisible',e.unseen);
    for(const node of live){
      node.hidden=!f.started||f.finished;
      if(node.closest('dialog').open&&!node.hidden)node.textContent=logLine(e);
    }
    const field=body.querySelector('.apt-water');
    if(field&&file.open)water(field);
    if(active==='map'&&file.open&&body.querySelector('.apt-map')){map(body.querySelector('.apt-map'));livePeople();}
  }
  function goal({f}){
    if(f.finished)return '七日間の外へ。物語の結末は何度でも読み返せます。';
    if(!f.blocked)return '昨夜の現場か、澪の部屋を訪ねる。';
    if(!f.drug)return '自宅の机に、澪から預かったものがある。';
    if(f.loop&&!f.visitor)return '腕時計の針を動かしてみよう。「時刻移動」で別の瞬間へ。';
    if(!f.glass&&!f.portrait)return 'ゴミ捨て場と五〇三号室。誰がいつ扉を開けるだろう。';
    if(!f.glass)return 'ゴミ捨て場に残された記録を調べる。';
    if(!f.portrait)return '五〇三号室。澪の顔がはっきり分かるものを探す。';
    if(!f.solved)return '手帳を開いて二人の横顔を見比べる。';
    if(!f.loop)return '日曜の夜が気になる。「待つ」で次の月曜を迎えよう。';
    if(f.hatch)return '給水塔の下で回収係に伝える。';
    return f.board?'晴れていても草地に水が降る時がある。':'管理室で団地の作業予定を確認しよう。';
  }
  const sceneKey=e=>[e.place,e.unseen,e.access(),...e.here.map(p=>p.id+p.job)].join('/');
  function refresh(targets){
    const e=E(),f=e.f;
    const area=$('nearby');area.replaceChildren();
    $('objective').textContent=goal(e);
    $('position').textContent='北東南西'[FACES.indexOf(e.state.location.facing)]+'向き';
    if(f.finished)$('position').textContent='翌週';
    $('modeName').textContent=f.finished?'終幕':e.unseen?'透明':'探索中';
    $('route').textContent=f.finished?'ひばり理容':e.hint||(
      e.here.length?e.here.map(n=>people[n.id].name+'・'+n.job).join('　'):
      e.ahead>=0?'正面は'+places[e.ahead]:'周囲を調べる');
    for(const {target,point} of targets){
      const label=target.id==='look'?(e.f.hatch&&e.place===6?'救命艇':target.label)+'を調べる':
        target.label+(e.unseen?'の声を聞く':'と話す');
      const b=btn(label,()=>investigate(point),target.id);
      b.dataset.target=target.id;area.append(b);
    }
    if(!f.finished&&e.ahead>=0)area.append(travel(e.ahead,places[e.ahead]+'へ'));
    if(f.finished){
      $('zoneName').textContent='ひばり理容';
      area.append(btn('結末を読み返す',ending,'ending'));
      document.querySelectorAll('[data-move],#inspectButton').forEach(b=>b.disabled=true);
    }
    for(const id of ['watch','pace','estateMap','diary'])$(id).disabled=f.finished;
    previous=sceneKey(e);
    const panel=e.panel;e.panel=null;
    if(!f.started&&!file.open)opening();
    else if(panel==='look')look();
    else if(panel?.startsWith('person'))talk(Number(panel.slice(6)));
    else if(panel==='visitor')visitor();
    else if(panel==='loop'||panel==='again'){
      for(const d of document.querySelectorAll('dialog[open]'))if(d!==file)d.close();
      loop(panel==='again');
    }else if(active==='door'+e.place&&doorState!==e.access())access(e.place);
    updateTime();
  }
  function tick(){
    const e=E();
    if(!e.f.started||e.f.finished)return;
    const now=Date.now();e.sync(now);
    if(e.panel||previous!==sceneKey(e)){render();save();}
    else{paint($('dungeon'));map($('map'));updateTime();}
    if(now-lastSave>=2000){lastSave=now;save();}
  }
  for(const [id,fn] of Object.entries({diary,estateMap:atlas,watch:clock,useDrug:dose,pace:()=>{
    const s=E().s,speeds=[1,5,30,120];s.speed=speeds[(speeds.indexOf(s.speed)+1)%speeds.length];
  }})){
    $(id).onclick=()=>{
      const e=E();e.sync();
      if(e.panel)render();else if(!e.f.finished)fn();
      updateTime();save();
    };
  }
  E().sync();
  setInterval(tick,200);
  document.addEventListener('visibilitychange',tick);
  window.addEventListener('pagehide',()=>{tick();save();});
  function itemAction(first,other){
    if(other){
      if([first.id,other.id].sort().join(',')==='mio,snap')return {label:'二人の横顔を照合する',run:deduce};
    }else if(first.id==='watch')return {label:'腕時計を合わせる',run:()=>$('watch').click()};
    else if(first.id==='vial'&&!E().unseen)return {label:'透明薬を使う',run:()=>$('useDrug').click()};
  }
  return {refresh,paint,map,itemAction,itemView:i=>{
    if(['snap','mio'].includes(i.id))return proofCard(i.id);
    if(i.id==='case')return insert(9,'銀の箱');
    if(i.id==='rota')return card(boardText);
  },reset(){
    active=previous=doorState='';file.close();lastSave=0;
  }};
}
