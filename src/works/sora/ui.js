import {FACES} from '../../core/geometry.js';
import {intro,places,marks,site} from './engine.js';
import {atlas,notes as margins,calf,voiceAt,pitch,song,sounds,directions,heading,exposure} from './sky.js';
import {emblem,painter,drawMap,picture,transit,field,daylight,landmarks,compass} from './art.js';
const $=id=>document.getElementById(id);
function el(tag,cls='',text=''){
  const node=document.createElement(tag);node.className=cls;node.textContent=text;return node;
}
function action(text,fn,id,cls=''){
  const b=el('button',cls,text);b.onclick=fn;if(id)b.dataset.sky=id;return b;
}
function row(notes,label){
  const group=el('div','staff');
  group.append(el('b','',label));
  for(let i=0;i<6;i++){
    const cell=el('span','beat');
    if(notes[i]!=null)cell.innerHTML=emblem(notes[i]);
    else cell.textContent=i>=notes.length?'·':'—';
    group.append(cell);
  }
  return group;
}

export function attach({audio,getEngine,investigate,save,render}){
  const file=$('file'),body=$('fileBody'),state=()=>getEngine().state;
  const sight=painter(getEngine);
  document.body.classList.add('night','sky');
  document.title='雲海の子守唄 ｜ 空鯨の島';
  document.querySelector('.edition').textContent='空鯨の島';
  document.querySelector('.floor-heading').hidden=true;
  document.querySelector('.map-card h2').textContent='空鯨の島';
  document.querySelector('.map-card .card-title span').textContent='島内図';
  document.querySelector('.map-legend').textContent='▲ 現在地と向き';
  document.querySelector('footer').textContent='雲海の子守唄　／　空鯨の島　　　進行はこの作品に保存されます。';
  $('prompts').hidden=$('shift').hidden=false;
  $('shift').innerHTML='<div class="mission"><div><h1>雲海の子守唄</h1></div><button id="journal">手帳</button><button id="clock"></button><button id="signpost">道標</button></div><p id="objective"></p>';
  $('resetButton').textContent='この作品を最初から';
  $('resetConfirm').querySelector('p').textContent='この島の進行と集めた記録を消しますか？';
  $('help').prepend(el('p','','「道標」で島を移動できます。昼夜は待つと交替し、何度でも観測できます。塔では羅針盤を動かし、昼の集音筒と夜の望遠鏡を使います。星は直接触れるか、矢印キーで選んで決定します。音の記録は目でも読めます。'));
  let flashes=[];
  function stop(){
    flashes.forEach(clearTimeout);flashes=[];
    document.querySelectorAll('.beat.ringing').forEach(c=>c.classList.remove('ringing'));audio.stopPhrase();
  }
  function listen(notes,staff,voice='bell'){
    stop();
    const cells=staff.querySelectorAll('.beat');
    audio.phrase(sounds(notes),.55,voice);
    cells.forEach((cell,i)=>{
      flashes.push(setTimeout(()=>cell.classList.add('ringing'),40+i*550),
        setTimeout(()=>cell.classList.remove('ringing'),515+i*550));
    });
  }
  function show(title,line,tag='空鯨の島'){
    stop();file.classList.remove('observatory');
    $('fileTag').textContent=tag;$('fileTitle').textContent=title;$('fileText').textContent=line;
    body.replaceChildren();
    if(!file.open)file.showModal();
    file.scrollTop=0;$('fileTitle').focus({preventScroll:true});
  }
  function close(){
    stop();file.close();
    const e=getEngine();
    if(e.message)e.advance();
    e.inspect(false);render();save();
  }
  $('dismiss').onclick=close;
  file.oncancel=ev=>{ev.preventDefault();close();};
  $('bagDialog').addEventListener('close',stop);
  function group(...children){
    const g=el('div','sky-actions');g.append(...children);return g;
  }
  function detail(label,text){
    const d=el('details');d.append(el('summary','',label),el('p','',text));return d;
  }
  function opening(){
    state().flags.started=true;
    show('雲海の子守唄',intro,'南の桟橋　／　嵐の翌朝');
    body.append(group(action('仔のそばへ',close,'begin','gold'),action('音の設定',()=>$('musicButton').click(),'settings')));
  }
  function travel(i){
    const e=getEngine();
    e.equip(null);e.inspect(false);
    if(site(e.state.location)!==-1)e.travel(-1);
    if(i!==-1)e.travel(i);
    close();
  }
  function signpost(){
    show('風の四つ辻','どこへ歩いていこう。','空鯨の島　／　道標');
    const links=el('div','sky-paths');
    places.forEach((name,i)=>links.append(action(name,()=>travel(i),'go'+i)));
    links.append(action('四つ辻',()=>travel(-1),'hub'));body.append(links);
  }
  const phase=s=>s.night?'宵':'昼';
  const next=s=>s.night?'朝まで待つ':'宵まで待つ';
  function wait(inScope=false){
    const e=getEngine();
    if(!e.wait())return;
    if(inScope){render();save();scope();}
    else close();
    audio.phrase(state().sky.night?[74,69,66]:[62,66,74],.32,'glass');
  }
  function clock(){
    const s=state().sky;
    show(s.night?'夜明けを待つ':'日暮れを待つ',s.night?'夜が明けると、空鯨は雲の下に戻る。':'日が沈むと、空鯨が雲の上へ出てくる。','島の時計　／　'+s.day+'日目の'+phase(s));
    body.append(el('p','','観測の記録と留め針は残る。望遠鏡は交替のたびに北へ戻す。'),action(next(s),()=>wait(),'change','gold'));
  }
  function journal(){
    const {sky:s,flags:f}=state();
    show('鐘守の手帳','春のあいだ、空鯨は何日も島のまわりに滞在する。ここで仔に飛び方を教えるのだ。','南の桟橋　／　見回りの記録');
    body.append(el('blockquote','sky-page','仔が黙ると、母が歌う。母が黙ると、仔が歌う。二頭で六拍。耳を澄ますと、一頭で歌っているように聞こえる。'));
    body.append(el('p','','昼は雲の下の声を集音筒で拾う。宵になると、鯨は歌をやめ、真上へ昇る。大人の鯨が昇るころ、親子の歌を塔の鐘で鳴らすと、二頭とも鐘を目がけてやって来る。'));
    if(f.logged)body.append(voiceBook());
    if(s.pin>=0)body.append(el('p','','留め針　'+heading(s.pin)+' ・ '+landmarks[s.pin]));
    if(f.sighted)body.append(el('p','','姿を確かめた鯨　'+s.found.map(d=>heading(d)).join('、')));
    body.append(detail('島の道具について','南の桟橋で仔の声を音貝に残す。北の観測塔には望遠鏡と集音筒がある。星図は東の星図室で借りられる。風のことなら西の風車番が詳しい。'),action('手帳を閉じる',close));
  }
  function whale(){
    const {sky:s,flags:f}=state();
    show('桟橋の仔',s.night?'すぐそこにいたはずの仔が見えない。星明かりの一つがまばたきをした。ランプを映した、あの仔の目だ。':'仔の黒い腹に、小さな光の粒がいくつも埋まっている。光が強まるたび、仔の体がふわりと浮く。光が弱まると、桟橋の板が顎の重みでぎしりと鳴る。','南の桟橋');
    body.append(picture(s.night?13:12),action(f.recorded?'仔の声を聴く':'音貝に声を録る',()=>{
      if(getEngine().record()){save();childSong();}
    },'record','gold'));
  }
  function childSong(){
    show('仔の声','ひと声。波の音。続いて、ふた声。音貝の溝に、声と一緒に沈黙が刻まれた。','南の桟橋　／　音貝');
    const score=row(calf,'仔');
    body.append(score,group(action('聴き直す',()=>listen(calf,score,'reed'),'replay'),action('北の観測塔へ',()=>travel(0),'tower','gold')));
    listen(calf,score,'reed');
  }
  function mill(){
    show('風車番の日誌','風車を止めた日の記録に、鯨の絵が添えてある。','西の風車小屋');
    body.append(el('blockquote','sky-page','朝から風がない。沖で三本、潮が上がった。あの下で昼寝とは、いいご身分だ。\n\n日暮れ。昼に潮を見たところから、まっすぐ三頭が昇った。腹の光が強くなると、あの巨体がふわりと浮く。'));
    body.append(el('p','','「黒い鯨なら通り過ぎたところだけ空が真っ暗になるはずだと、昔は思ったよ。下から見るとね、あいつの腹も、ちゃんと星空なんだ」'));
    body.append(action('道標を見る',signpost,'paths'));
  }
  function chartBook(){
    const s=state().sky,card=el('div','chart-book');
    let d=s.dir;
    const draw=()=>{
      const sky=el('div','chart-page');
      sky.innerHTML=field({...s,dir:d},{chart:true});
      card.replaceChildren(sky,group(action('‹',()=>{d=(d+7)%8;draw();},'prevchart'),
        el('strong','',heading(d)+'　'+atlas[d].name),action('›',()=>{d=(d+1)%8;draw();},'nextchart')),el('p','margin-note',margins[d]));
    };
    draw();return card;
  }
  function book(){
    show('宵の星図','望遠鏡の接眼部にぴたりとはまる、八枚の薄いガラス。星の位置に小さな金の輪が描いてある。','東の星図室');
    body.append(chartBook(),action(state().flags.charted?'星図をしまう':'星図を借りる',()=>{
      getEngine().takeAtlas();close();
    },'take','gold'));
  }
  function voiceBook(){
    const {sky:s,flags:f}=state(),book=el('div','record-view');
    if(f.recorded)book.append(row(calf,'仔'));
    for(const d of s.heard){
      const line=voiceAt(s,d),staff=row(line,'沖');
      book.append(action('▷　'+heading(d)+'　'+landmarks[d],()=>listen(line,staff,'reed')),staff);
    }
    return book;
  }
  function compassCard(){
    const s=state().sky,card=el('div','compass-card');
    card.innerHTML=compass(s);card.append(el('b','',heading(s.dir)),el('p','',s.pin<0?'留め針なし':'留め針　'+heading(s.pin)));
    return card;
  }

  function scope(overlay=false,play=false){
    const e=getEngine(),{sky:s,flags:f}=state(),d=s.dir,dark=s.night;
    const tracking=s.frames.includes(d),found=s.found.includes(d),noted=s.heard.includes(d);
    const tag='北の観測塔　／　'+s.day+'日目の'+phase(s);
    show((dark?'望遠鏡':'望遠鏡と集音筒')+'　'+heading(d),'',tag);
    file.classList.add('observatory');
    const headingBar=el('div','scope-bearings');
    const direction=dir=>{e.aim((8+dir)%8);save();scope(overlay);};
    const dial=el('div','mini-dial');dial.innerHTML=compass(s);
    const ticks=el('div','sky-ticks');
    directions.forEach((name,i)=>{
      const b=action(name,()=>direction(i),'dir'+i);
      b.setAttribute('aria-label',heading(i)+(i===s.pin?' 留め針':'')+(s.heard.includes(i)?' 集音済み':''));
      b.setAttribute('aria-pressed',String(i===d));b.classList.toggle('pinned',i===s.pin);
      b.classList.toggle('logged',s.heard.includes(i));ticks.append(b);
    });
    headingBar.append(dial,ticks);
    const lens=el('div','eyepiece');
    const caption=el('div','scope-caption');
    caption.append(action('‹',()=>direction(d-1),'ccw'),el('b','',dark&&f.charted?atlas[d].name:dark?'宵の空':landmarks[d]),
      action('›',()=>direction(d+1),'cw'));
    const feedback=el('p','feedback');feedback.setAttribute('role','status');
    const controls=el('div','scope-controls');
    body.append(headingBar,lens,caption,controls,feedback);
    if(!dark){
      lens.append(daylight(s));
      const call=action(noted?'もう一度聴く':'集音筒で聴く',()=>{
        if(!e.hear()){
          feedback.textContent='風の音と、遠くの羽音だけだ。';
          audio.phrase([46,null,47],.21,'reed');return;
        }
        save();scope(false,true);
      },'hear','gold');
      if(noted){
        const line=voiceAt(s),reply=row(line,'沖');
        if(f.recorded)controls.append(row(calf,'仔'));
        controls.append(reply);
        if(play)listen(line,reply,'reed');
      }
      const pin=action(s.pin===d?'留め針あり':'針を留める',()=>{e.pin();save();scope();},'pin');
      pin.disabled=s.pin===d;
      controls.append(group(call,pin));
      feedback.textContent=noted?(f.recorded?'仔と沖の声。仔が鳴き始めてからの六拍。':'沖の声を記録した。桟橋の仔はどう歌っていただろう。'):
        voiceAt(s)?'雲から白いしぶきが上がった。':'雲の切れ間を風が抜けていく。';
    }else{
      let before=false;
      const scene=()=>{lens.innerHTML=field(s,{overlay:f.charted&&overlay,later:tracking&&!before});};
      scene();
      if(f.charted){
        const glass=action('',()=>{
          overlay=!overlay;scene();sync();
        },'glass');
        const compare=action('',()=>{
          before=!before;scene();sync();
        },'blink');
        const sync=()=>{
          glass.textContent=overlay?'星図を外す':'星図を重ねる';
          glass.setAttribute('aria-pressed',String(overlay));
          compare.textContent=before?'今の空に戻す':'直前の乾板を見る';
          compare.setAttribute('aria-pressed',String(before));
          caption.querySelector('b').textContent=atlas[d].name+(tracking?(before?'　6秒前':'　現在'):'');
          feedback.textContent=found?'観測済み。黒い腹に散った光が星の間を進んでいる。':
            before?'六秒前に写した空。今と比べてみよう。':tracking?'六秒経った。今の空で、鯨の光を一つ捉えよう。':
            overlay?'金の輪は星図の星。気になる位置に触れる。':'この空に鯨はいるだろうか。';
        };
        sync();
        controls.append(group(glass,...(tracking?[compare]:[])));
        if(found)controls.append(action('見つけた鯨を見る',reveal,'reveal','gold'));
        else{
          lens.classList.add('can-aim');lens.tabIndex=0;
          lens.setAttribute('role','button');
          lens.setAttribute('aria-label','望遠鏡で位置を選ぶ。矢印で選択、Enterで決定');
          const choose=(x,y)=>{
            if(before){feedback.textContent='これは乾板だ。今の空に戻して、望遠鏡を向けよう。';return;}
            const result=e.sight(x,y);
            if(result==='found'){save();reveal();return;}
            if(result==='plate'){
              save();audio.phrase([77,72],.19,'glass');scope(false);return;
            }
            feedback.textContent=result==='fixed'?(tracking?'これは星図に載っている星だ。':'そこには星図どおりの星が光っている。'):
              (tracking?'光に焦点が合わなかった。':'そこに星の記載はない。');
            aimAt(x,y);
          };
          let index=-1;
          const plate=exposure(s.seed,d,true);
          const candidates=(tracking?[...plate.stars,...plate.lights]:[...atlas[d].stars]).sort((a,b)=>a[0]-b[0]);
          function aimAt(x,y){
            lens.querySelector('.crosshair')?.remove();
            const spot=el('span','crosshair');
            spot.style.left=x/4.8+'%';spot.style.top=y/2.7+'%';lens.append(spot);
          }
          lens.onclick=ev=>{
            const r=lens.querySelector('svg').getBoundingClientRect();
            choose(480*(ev.clientX-r.x)/r.width,270*(ev.clientY-r.y)/r.height);
          };
          lens.onkeydown=ev=>{
            if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter',' '].includes(ev.key))return;
            ev.preventDefault();
            if(ev.key==='Enter'||ev.key===' '){if(index>=0)choose(...candidates[index]);return;}
            const step=['ArrowLeft','ArrowUp'].includes(ev.key)?-1:1;
            index=(index+step+candidates.length)%candidates.length;aimAt(...candidates[index]);
          };
        }
      }else{
        controls.append(action('東の星図室へ',()=>travel(1),'fetch'));
        feedback.textContent='星を確かめたい。東の星図室に、ここから見た空の図がある。';
      }
    }
    const again=action(s.pin<0?'留め針なし':'針へ　'+heading(s.pin),()=>direction(s.pin),'recall');
    again.disabled=s.pin<0||s.pin===d;
    body.append(group(again,action(next(s),()=>wait(true),'wait')));
    if(!found)body.append(detail('観測当番の覚え書き',!dark?
      '昼、鯨の居場所は白いしぶきで分かる。方位を変えて雲海を見ること。仔と母が同時に鳴くことはない。夜番に替わると筒は北に戻るので、気になる方角に針を留めておく。':
      tracking?'「直前の乾板」と「今の空」を交互に見る。光の集まりが同じ形のまま動いたら、今のほうで、その一粒を追う。':
      '鯨が横切れば、その奥の星は見えない。星図を重ねて、光のない輪の中を押すと乾板に写せる。どの輪にも星があれば、方角を変えてみよう。'));
    if(f.logged)body.append(action('昼の集音記録を開く',()=>{
      show('昼の集音記録','仔の声を基準に、沖の声を書き留めた。','観測塔　／　記録帳');
      body.append(voiceBook(),action('望遠鏡へ戻る',()=>scope(overlay),'toScope'));
    },'records','text-link'));
  }
  function reveal(){
    const s=state().sky;
    show('星のあいだを泳ぐもの','光がひとまとまりになって動いた。その後ろで、さっき消えた星がまた灯る。\n雲が切れ、月の光が黒い背を縁取った。','北の観測塔　／　'+heading(s.dir));
    const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const replay=action('もう一度見る',()=>body.firstChild.replaceWith(transit(s)),'replayFlight');
    body.append(still?picture(14):transit(s),group(action('望遠鏡へ',()=>scope(),'toScope'),replay,action('塔の鐘へ',bells,'toBells','gold')));
    audio.phrase([45,52,54,57],.4,'reed');
  }
  function bells(){
    const e=getEngine(),{flags:f,sky:s}=state();
    if(!e.ready()){
      const why=!f.recorded?'桟橋の仔の声を、まだ音貝に残していない。':
        !s.night?'鯨はまだ雲の下だ。鐘を鳴らすのは、日が沈んで鯨が雲の上に出てからだ。':
        !s.found.includes(s.dir)?'望遠鏡の先に、まだ鯨の姿を確かめていない。':
        !s.heard.includes(s.dir)?'この方角の声を録っていない。昼にここへ集音筒を向けてみよう。':
        '二つの声が重なってしまう。仔の待っている相手は、ほかにいそうだ。';
      show('塔の鐘',why,'北の観測塔　／　'+heading(s.dir));
      if(f.recorded&&s.heard.includes(s.dir))body.append(row(calf,'仔'),row(voiceAt(s),'沖'));
      else body.append(picture(6,s.night));
      body.append(group(action('望遠鏡へ',()=>scope(),'toScope','gold'),action('手帳を開く',journal,'read')));return;
    }
    show('雲海の子守唄','二頭の歌を、塔の鐘で。四本の綱には、音の高さを表す絵札が下がっている。','北の観測塔　／　'+heading(s.dir));
    const papers=el('div','duet');
    const mother=voiceAt(s);
    for(const [label,line] of [['仔',calf],['母',mother]]){
      const score=row(line,label);papers.append(score);
    }
    const replay=el('div','music-choices');
    replay.append(action('仔の歌',()=>listen(calf,papers.firstChild,'reed'),'child'),
      action('母の歌',()=>listen(mother,papers.lastChild,'reed'),'parent'));
    const input=el('div','played'),keys=el('div','ropes'),feedback=el('p','feedback');
    feedback.setAttribute('role','status');
    marks.forEach((name,i)=>{
      const b=action('',()=>{
        if(getEngine().strike(i)){stop();audio.phrase([pitch[i]],.4);update();}
      },'key'+i);
      b.innerHTML=emblem(i);b.setAttribute('aria-label',name+'の鐘');keys.append(b);
    });
    const undo=action('一つ戻す',()=>{getEngine().undo();update();},'undo');
    const clear=action('消す',()=>{getEngine().undo(true);update();},'clear');
    const send=action('雲海に響かせる',()=>{
      const result=getEngine().call();
      if(!result)return;
      if(result==='home'){close();ending();return;}
      listen(s.notes,input.firstChild);
      feedback.textContent='二つの歌がかみ合わない。鐘の音は雲に吸い込まれた。';
    },'send','gold');
    function update(){
      input.replaceChildren(row(s.notes,'鐘'));feedback.textContent='';
      for(const b of keys.children)b.disabled=s.notes.length>=6;
      undo.disabled=clear.disabled=!s.notes.length;send.disabled=s.notes.length!==6;save();
    }
    const controls=el('div','music-choices');controls.append(undo,clear,send);
    body.append(papers,replay,input,keys,controls,feedback);update();
  }
  function ending(){
    show('七つ目の音','六つ目の鐘が鳴りやむ前に、七つ目の音が返ってきた。島の石畳が震えるほど低い声だった。\n\n桟橋のランプが一瞬、ふっと暗くなった。仔が飛び立ったのだ。\n\n夜が明けるまで、大小ふたつの星の群れが、島のまわりを何度も何度も回った。','雲海の子守唄　／　終幕');
    audio.phrase([...sounds(song),50],.55);
    body.append(picture(5),action('二頭を見送る',close,'watch','gold'),action('作品選択に戻る',()=>{location.href='?';}));
  }
  function dispatch(id){
    const panels={whale,log:journal,child:childSong,book,mill,scope,bells,overlay:()=>scope(true),
      vista:()=>{
        show('雲の切れ間',state().sky.night?'見上げているうちに、星が一つ消えた。次にまばたきしたときには、もう元の位置で光っていた。':'遠くで白いしぶきが上がった。波にしては、ずいぶん高い。');
        body.append(action('島に戻る',close));}};
    panels[id]();
  }
  function objective(){
    const {sky:s,flags:f}=state();
    if(f.finished)return '朝焼けの中を、母と仔が並んで泳いでいく。';
    if(!f.recorded)return '桟橋から、声がする。仔の声を音貝に残そう。';
    if(getEngine().ready())return '仔の待っていた声だ。二頭に港の場所を知らせよう。';
    if(!s.night&&!f.logged)return '北の観測塔から、雲の下にいる鯨の声を捜そう。';
    if(!f.charted)return '東の星図室で、今夜の観測に使う星図を借りよう。';
    if(!s.night)return '仔に返事をしたのはどの方角の鯨だろう。宵には鯨が雲の上に昇る。';
    if(!f.logged)return '星が出た。雲の下の声を記録できるのは昼のうちだ。';
    return '北の観測塔で、昼に聞いた声の主を星空から捜そう。';
  }
  function refresh(visible){
    const e=getEngine(),{flags:f,location:p,sky:s}=state(),i=site(p),near=$('nearby');
    near.replaceChildren();
    if(state().mode==='explore')$('sceneInstruction').textContent='景色に触れて調べる';
    document.body.classList.toggle('dusk',s.night&&!f.finished);
    audio.arrange(s.night&&!f.finished);
    $('clock').textContent=next(s);
    $('signpost').disabled=$('clock').disabled=f.finished;
    $('objective').textContent=objective();
    $('position').textContent=s.day+'日目　'+(f.finished?'夜明け':phase(s))+'　／　'+directions[FACES.indexOf(p.facing)*2]+'向き';
    $('route').textContent=f.finished?'雲海の子守唄　終':e.hint||(i===-1?'石畳の分かれ道':'目の前を調べる');
    if(f.finished){
      document.querySelectorAll('[data-move],#inspectButton').forEach(b=>b.disabled=true);
      near.append(action('結末を読む',ending,'end'));
    }else{
      for(const {target,point} of visible){
        const b=action(target.label,()=>investigate(point),target.id);b.dataset.target=target.id;near.append(b);
      }
      if(i!==-1&&!e.busy&&!visible.some(v=>v.target.id==='back')){
        near.append(action('四つ辻へ',()=>{e.travel(-1);render();save();},'cross'));
      }
      if(i!==-1&&p.facing!==FACES[i]&&!e.busy){
        near.append(action(places[i]+'を向く',()=>{e.inspect(false);p.facing=FACES[i];render();save();},'turn'));
      }
    }
    if(!f.started)opening();
    else if(e.message&&!file.open){show(e.message.title,e.message.text);body.append(action('戻る',close));}
    else if(e.panel){const id=e.panel;e.panel=null;dispatch(id);}
  }
  function itemView(i){
    if(i.id==='compass')return compassCard();
    if(i.id==='atlas')return chartBook();
    if(i.id==='voices')return voiceBook();
    if(i.id==='plates'){
      const card=el('div','chart-book'),s=state().sky;
      for(const d of s.found){
        const pair=el('div','plate-pair');
        pair.innerHTML=field({...s,dir:d})+field({...s,dir:d},{later:true});
        card.append(el('b','',heading(d)+'　'+atlas[d].name),pair);
      }
      return card;
    }
    if(i.id==='child'){
      const card=el('div','record-view'),staff=row(calf,'仔');
      card.append(staff,action('仔の声を再生',()=>listen(calf,staff,'reed')));return card;
    }
  }
  $('signpost').onclick=signpost;$('journal').onclick=journal;$('clock').onclick=clock;
  return {refresh,itemView,paint:sight,map:canvas=>drawMap(canvas,state()),reset:stop};
}
