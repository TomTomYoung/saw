import {FACES} from '../../core/geometry.js';
import {intro,places,marks,vanes,calf,stars,discs,pitch,song,sounds,site} from './engine.js';
import {points,emblem,windRose,constellation,painter,drawMap} from './art.js';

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
  $('shift').innerHTML='<div class="mission"><div><h1>雲海の子守唄</h1></div><button id="journal">鐘守の手帳</button><button id="signpost">道標</button></div><p id="objective"></p>';
  $('resetButton').textContent='この作品を最初から';
  $('resetConfirm').querySelector('p').textContent='この島の進行と集めた記録を消しますか？';
  $('help').prepend(el('p','','「道標」で島の各所へ歩けます。目の前のものは景色の下の名前からも調べられます。音の高さには四つの絵が対応し、消音中も拍に合わせて光ります。'));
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
    stop();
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
  function opening(){
    state().flags.started=true;
    show('雲海の子守唄',intro,'南の桟橋　／　嵐の翌朝');
    body.append(action('仔のそばへ',close,'begin','gold'),action('音の設定',()=>$('musicButton').click(),'settings'));
  }
  function journal(){
    show('鐘守の手帳','師匠が手帳の表紙に書き残した言葉がある。','革の手帳　／　見返し');
    body.append(el('blockquote','sky-page','「仔が歌を切るのは、そこが母さんの番だからだ。親子で六拍。どの一拍にも、声はひとつ」'));
    body.append(el('p','','南の桟橋で親子を見送り、東の工房に母鯨の声を残す。霧で姿が見えない日には、北の鐘楼からその家族の歌を送る。'));
    const details=el('details');
    details.append(el('summary','','島の設備について'),el('p','','冬ごもりの前には、西の風車の送風機を止めておく。配管は工房と鐘楼に続いている。風見鳥の印は、四つ辻の方位盤を写したもの。'));
    body.append(details,action('手帳を閉じる',close,'return'));
  }
  function signpost(){
    show('風の四つ辻','石畳の道は四つ辻で交わり、島の端まで続いている。','島の道標');
    const links=el('div','sky-paths');
    places.forEach((name,i)=>{
      const b=action(name,()=>{
        const e=getEngine();
        if(site(e.state.location)!==-1)e.travel(-1);
        e.travel(i);close();
      },'go'+i);
      links.append(b);
    });
    links.append(action('四つ辻',()=>{getEngine().travel(-1);close();},'hub'));
    body.append(links);
  }
  function whale(){
    show('桟橋の小さな客','鳴いては耳を澄ませ、また鳴く。胸びれに、昼間でも消えない星が五つ光っている。','南の桟橋');
    body.insertAdjacentHTML('beforeend',constellation(stars));
    body.append(action(state().flags.traced?'星の写しを見る':'手帳に星を写す',()=>{
      getEngine().trace();save();
      show('胸びれの星','五つの星の位置を手帳に写した。島の人は、この星の並びで空鯨の家族を見分ける。');
      body.insertAdjacentHTML('beforeend',constellation(stars));
      body.append(action('仔のそばへ',whale,'again'));
    },'trace'),action(state().flags.recorded?'仔の歌を聴く':'音貝を仔に向ける',()=>{
      if(getEngine().record()){save();childSong();}
    },'record','gold'));
  }
  function childSong(){
    show('仔の歌','薄い貝殻が震え、内側の溝に小さな紋が浮かぶ。','南の桟橋　／　音貝');
    const score=row(calf,'仔');
    body.append(score,action('聴き直す',()=>listen(calf,score,'reed'),'replay'),action('仔のそばへ',whale,'again'));
    listen(calf,score,'reed');
  }
  function rose(){
    show('四つ辻の方位盤','北を示す針の周りに四つの風の紋章がある。紙を載せ、炭でこすって写した。','風の四つ辻');
    body.insertAdjacentHTML('beforeend',windRose());
    body.append(action('拓本をしまう',close,'return','gold'));
  }
  function organ(){
    if(state().flags.wind){
      show('歌う送風機','四本の管が低く鳴り、丘の向こうへ風を送っている。','西の風車小屋');
      body.append(action('風車を離れる',close));return;
    }
    show('風見鳥の送風機','風車は回っているのに、送風機は黙ったままだ。真鍮の台座に「四羽、それぞれの風上を向く」とある。','西の風車小屋');
    const grid=el('div','vanes'),feedback=el('p','feedback');
    feedback.setAttribute('role','status');
    vanes.forEach((mark,i)=>{
      const b=action('',()=>{getEngine().turn(i);update();feedback.textContent='';save();},'vane'+i);
      function update(){
        const dir=state().sky.vanes[i];
        b.setAttribute('aria-label',marks[mark]+'の風見鳥　'+points[dir]+'向き　右に回す');
        b.innerHTML=emblem(mark)+'<svg class="pointer" style="transform:rotate('+dir*90+'deg)" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="28"/><path d="M30 5L42 40L30 33L18 40Z"/><path d="M30 33L36 51L30 47L24 51Z"/></svg><span>'+points[dir]+'向き</span>';
      }
      update();grid.append(b);
    });
    body.append(grid,el('small','','風見鳥を押すと、右に四分の一回転します。'));
    if(state().flags.compass){
      const clue=el('details');clue.append(el('summary','','方位盤の拓本を広げる'));
      clue.insertAdjacentHTML('beforeend',windRose());body.append(clue);
    }
    body.append(feedback,action('赤いレバーを引く',()=>{
      if(!getEngine().pumpWind()){
        feedback.textContent='風が管の継ぎ目から漏れた。風見鳥の向きが合っていないようだ。';return;
      }
      save();show('風が通った','ふいごが大きく膨らみ、東の工房から針の擦れる音がした。少し遅れて、北の鐘楼の旗もはためきだした。');
      audio.phrase([50,57,62,66,69],.19,'harp');
      body.append(action('外に出る',close,'return','gold'));
    },'lever','gold'));
  }
  function book(){
    show('録音台帳','この春、島を訪れた三頭の母鯨。歌を音盤に刻み、胸びれの星を盤の中央に彫った。','東の楽器工房');
    body.append(el('blockquote','sky-page','母と仔の星の並びは同じ。泳ぐ向きは違っても、二つの金の星は、いつも白い三つの星を挟んでいる。'),action('台帳を閉じる',close));
  }
  function player(selected=Math.max(state().sky.disc,0),rotated=false){
    if(!state().flags.wind){
      show('蓄音機','「風力式」と彫られた回転盤。足踏みの蛇腹はなく、太い銅管が西の風車小屋まで伸びている。','東の楽器工房');
      body.append(action('録音台帳を読む',book,'read'));return;
    }
    show('三枚の音盤','工房に残された母鯨の声。盤の中央には、それぞれ星の印が彫ってある。','東の楽器工房');
    const shelf=el('div','records');
    discs.forEach((d,i)=>{
      const b=action('',()=>player(i,rotated),'disc'+i);
      b.innerHTML=constellation(d.points)+'<b>'+d.name+'</b>';
      b.setAttribute('aria-pressed',String(i===selected));shelf.append(b);
    });
    body.append(shelf);
    if(state().flags.traced){
      const print=el('div','matching');
      print.innerHTML=constellation(stars);
      print.firstChild.classList.toggle('reverse-stars',rotated);
      const turn=action('写しを半回転',()=>{
        rotated=!rotated;print.firstChild.classList.toggle('reverse-stars',rotated);
      },'rotate');
      print.append(turn);body.append(print);
    }
    const d=discs[selected],score=row(d.line,'母');
    body.append(score,action('「'+d.name+'」を再生',()=>listen(d.line,score,'reed'),'sample'),
      action('「'+d.name+'」を持っていく',()=>{
        if(getEngine().borrow(selected))close();
      },'borrow','gold'));
  }
  function bells(){
    const {flags:f,sky}=state();
    if(!f.wind||!f.disc||!f.recorded){
      show('四つの鐘',!f.wind?'鐘の下の風圧計はゼロ。銅管に「西風車」の刻印がある。':'風が通り、演奏台が目を覚ました。音貝のくぼみと、音盤を置く皿がある。','北の鐘楼');
      body.append(el('p','',!f.recorded?'音貝には、まだ仔の歌が残っていない。':!f.disc?'音盤の皿には東の工房の刻印がある。':'四つの鐘は静まり返っている。'),action('塔を出る',close));return;
    }
    show('雲へ送る歌','「親子で六拍。一拍に、ひとつの声」\n四本の綱に結ばれた札が、風に揺れる。','北の鐘楼　／　演奏台');
    const papers=el('div','duet');
    const mother=discs[sky.disc].line;
    for(const [label,line] of [['仔',calf],['母',mother]]){
      const score=row(line,label);papers.append(score);
    }
    const replay=el('div','music-choices');
    replay.append(action('仔の歌',()=>listen(calf,papers.firstChild,'reed'),'child'),
      action('母の歌・'+discs[sky.disc].name,()=>listen(mother,papers.lastChild,'reed'),'parent'));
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
      listen(sky.notes,input.firstChild);
      feedback.textContent=result==='family'?'雲の向こうから返事があった。けれど桟橋の仔は振り向かない。音盤の星は、あの仔と同じだっただろうか。':'二つの歌がかみ合わない。鐘の音は雲に吸い込まれた。';
    },'send','gold');
    function update(){
      input.replaceChildren(row(sky.notes,'鐘'));feedback.textContent='';
      for(const b of keys.children)b.disabled=sky.notes.length>=6;
      undo.disabled=clear.disabled=!sky.notes.length;send.disabled=sky.notes.length!==6;save();
    }
    const controls=el('div','music-choices');controls.append(undo,clear,send);
    body.append(papers,replay,input,keys,controls,feedback);update();
  }
  function ending(){
    show('七つ目の音','六つの音を送り終えて、綱から手を離した。\nすると雲の下から、島が震えるほど低い、七つ目の音が返ってきた。\n\n仔が尾びれをひと振りして、雲へ飛び込んだ。\n二頭が並ぶと、あんなに大きな仔が、母親の胸びれほどしかない。','雲海の子守唄　／　終幕');
    audio.phrase([...sounds(song),50],.55);
    body.append(action('二頭を見送る',close,'watch','gold'),action('作品選択に戻る',()=>{location.href='?';}));
  }
  function dispatch(id){
    const panels={whale,log:journal,song:childSong,rose,organ,book,player,bells,
      vista:()=>{show('雲の切れ間','滝の水が霧になって消える。まだ、鯨の群れは見えない。');body.append(action('島に戻る',close));}};
    panels[id]();
  }
  function refresh(visible){
    const e=getEngine(),{flags:f,location:p}=state(),i=site(p),near=$('nearby');
    near.replaceChildren();
    $('signpost').disabled=f.finished;
    $('objective').textContent=f.finished?'ふたつの影が、夕映えの向こうへ泳いでいく。':'鐘楼から親子の歌を響かせ、迷子の仔を母鯨に会わせよう。';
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
    if(i.id==='stars')return constellation(stars);
    if(i.id==='rose')return windRose();
    if(!['child','mother'].includes(i.id))return;
    const record=i.id==='mother'?discs[state().sky.disc]:null;
    const notes=record?record.line:calf,card=el('div','record-view'),staff=row(notes,record?'母':'仔');
    if(record)card.innerHTML=constellation(record.points);
    card.append(staff,action(record?'「'+record.name+'」を再生':'仔の歌を再生',()=>listen(notes,staff,'reed')));
    return card;
  }
  $('signpost').onclick=signpost;$('journal').onclick=journal;
  return {refresh,itemView,paint:sight,map:canvas=>drawMap(canvas,state()),reset:stop};
}
