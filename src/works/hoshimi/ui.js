import {names,times,intro,doors} from './station.js';
import {scene,photograph} from './art.js';
const $=id=>document.getElementById(id);
const docs={
  manifest:['星見駅　発送控',['23:43','鮮魚　六箱'],['23:56','郵袋　二袋']],
  timetable:['星見駅　発車時刻',['23:49','月見町行'],['23:56','中央行']]
};
function card(id){
  const [title,...rows]=docs[id];
  return '<div class="document '+id+'"><strong>'+title+'</strong>'+rows.map(([a,b])=>'<div><b>'+a+'</b>'+b+'</div>').join('')+'</div>';
}
function button(parent,label,fn,id){
  const b=document.createElement('button');b.textContent=label;b.onclick=fn;
  if(id)b.dataset.target=id;
  parent.append(b);return b;
}
function chime(){
  let ctx;
  return (high=false)=>{
    if(!window.AudioContext)return;
    try{
      ctx??=new AudioContext();
      if(ctx.state==='suspended')ctx.resume().catch(()=>{});
      for(const [i,n] of (high?[523,659,784]:[370,277]).entries()){
        const o=ctx.createOscillator(),a=ctx.createGain(),t=ctx.currentTime+i*.18;
        o.type='sine';o.frequency.value=n;a.gain.setValueAtTime(.001,t);a.gain.linearRampToValueAtTime(.075,t+.025);a.gain.exponentialRampToValueAtTime(.0001,t+.75);
        o.connect(a);a.connect(ctx.destination);o.start(t);o.stop(t+.8);
      }
    }catch{/* Audio is optional. */}
  };
}
export function attach({getEngine,investigate,save,render,doMove}){
  const el=q=>document.querySelector(q),state=()=>getEngine().state;
  const file=$('file'),body=$('fileBody'),play=chime();
  let shot=0,ending=false;
  document.body.classList.add('night','station');
  document.title='向こうの改札 ｜ 星見鉄道';
  el('.edition').textContent='星見鉄道';
  el('.floor-heading').hidden=true;
  $('shift').hidden=$('prompts').hidden=false;
  $('shift').innerHTML='<div class="mission"><div><span class="eyebrow">星見鉄道　／　短編脱出</span><h1>向こうの改札</h1></div><button id="album">カメラ</button><button id="wait"></button></div><div class="railtime"><strong id="time"></strong><span id="phase"></span><span id="remaining"></span><button id="pace"></button><button id="sound"></button></div>';
  el('.map-card h2').textContent='星見駅';
  el('.map-card .card-title span').textContent='構内図';
  el('.map-legend').textContent='▲ 現在地　　● 台車';
  el('.field-note').innerHTML='<span class="eyebrow">カメラの裏蓋に刻まれた日付</span><p>昭和四十二年　七月七日<br>星見駅勤務　第一日</p>';
  el('footer').textContent='星見鉄道　／　向こうの改札　　　この作品の進行を自動保存します。';
  $('resetButton').textContent='この作品を最初から';
  el('#resetConfirm p').textContent='「向こうの改札」の進行と撮影記録を消しますか？';
  $('help').prepend(Object.assign(document.createElement('p'),{textContent:'正面の物は画面下の名前からも調べられます。海側の建物に入るには、南を向いて前へ。時間は待つ操作で進みます。最終停車中はカメラ・調査中に時計が止まります。'}));
  const resume=()=>{
    const e=getEngine();
    if(file.open)file.close();
    if(e.message)e.advance();
    e.inspect(false);render();save();
  };
  $('dismiss').onclick=resume;
  file.oncancel=ev=>{ev.preventDefault();resume();};
  function show(tag,title,line){
    $('fileTag').textContent=tag;$('fileTitle').textContent=title;$('fileText').textContent=line;
    body.replaceChildren();
    if(!file.open)file.showModal();
    file.scrollTop=0;$('fileTitle').focus({preventScroll:true});
  }
  function opening(){
    state().flags.started=true;
    show('星見駅　／　23:40','向こうの改札',intro);
    body.innerHTML='<div class="print-photo">'+photograph()+'</div><small>カメラケースに挟まった一枚。裏に「星見駅　配属初日」とある。</small>';
    button(body,'ホームに立つ',resume);
  }
  function end(){
    ending=true;
    show('星見鉄道　／　終幕','シャッターの続き','改札をくぐった瞬間、シャッターの音の続きがした。\n目の前には錆びた線路。祖父の写真の端に、小さく靴先が写っている。\n\n今日、私が履いてきた靴だ。');
    body.innerHTML='<div class="print-photo">'+photograph(true)+'</div>';
    button(body,'作品選択に戻る',()=>{resume();location.href='?';});
    button(body,'写真を見返す',()=>{resume();album();});
  }
  function album(){
    const {flags:f}=state();
    show('記録　／　星見駅','カメラケース','「星見駅　配属初日」　祖父の字だ。');
    body.innerHTML='<div class="print-photo">'+photograph(f.finished)+'</div>'+
      (f.manifest?card('manifest'):'')+(f.timetable?card('timetable'):'')+
      (f.wheel?'<small>踏み板の脇に、白い表示灯。</small>':'');
    button(body,'今の風景と重ねる',()=>{
      const preview=document.createElement('div');preview.className='compare';
      preview.innerHTML=scene(state())+'<div class="overlay-photo">'+photograph(f.finished)+'</div>';
      const range=document.createElement('input');range.type='range';range.value=48;range.setAttribute('aria-label','古い写真の濃さ');
      range.oninput=()=>preview.lastChild.style.opacity=range.value/100;
      body.replaceChildren(preview,range);range.oninput();
      button(body,'写真の一覧へ',album);
    });
    button(body,'あの日のこと',()=>{show('覚え書き','廃駅にて',intro);button(body,'一覧へ',album);});
  }
  function action(fn){
    const e=getEngine();
    if(file.open)file.close();
    if(e.message)e.advance();
    e.inspect(false);fn(e);render();save();
  }
  const wait=()=>action(e=>{if(e.wait()&&!state().flags.muted)play(state().trip.phase%2===1);});
  function message(m){
    const {trip}=state();
    if(m.form==='exit'){getEngine().advance();getEngine().inspect(false);save();end();return;}
    show('星見駅　／　'+times[trip.phase],m.title,m.text);
    if(docs[m.form])body.innerHTML=card(m.form)+'<small>写真をカメラに記録した。</small>';
    if(m.form==='cart'&&trip.phase%2===0&&!trip.unlocked&&getEngine().owns('cart_key')){
      button(body,'角鍵を差し込む',()=>{
        resume();
        const cart=getEngine().visibleTargets().find(o=>o.target.id==='cart');
        if(cart&&getEngine().equip('cart_key'))investigate(cart.point);
      },'unlock');
    }
    if(m.form==='cart'&&trip.phase%2===0&&trip.unlocked){
      for(const x of [1,2,3])if(x!==trip.cart)button(body,names[x]+'まで押す',()=>action(e=>{e.push(x);if(!state().flags.muted)play();}),'push'+x);
    }
    if(m.form==='bench')button(body,'ここで待つ',wait);
    if(m.form==='train'&&doors(trip,state().location.x).near)button(body,'車内へ進む',()=>action(e=>e.move('forward')));
    if(m.form==='inside')button(body,'車内を歩く',resume);
    if(!body.querySelector('button'))button(body,'探索に戻る',resume);
  }
  function paint(canvas){
    const id=++shot, image=new Image();
    image.onload=()=>{if(shot===id)canvas.getContext('2d').drawImage(image,0,0);};
    image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(scene(state()));
  }
  function map(canvas){
    const g=canvas.getContext('2d'),{location:p,trip}=state();
    const stopped=trip.phase%2 && p.y>1;
    g.fillStyle='#102132';g.fillRect(0,0,260,240);g.textAlign='center';
    g.font='13px "Noto Sans CJK JP",sans-serif';
    for(let y=1;y<=4;y++)for(let x=1;x<=3;x++){
      const u=x*80-30,v=y*57-35;
      const label=[null,['時計','改札','ポスト'],['','',''],['西','中央','東'],['荷扱所','ベンチ','詰所']][y][x-1];
      g.fillStyle=y===2?stopped?'#42605b':'#182d3b':y===4?'#414644':'#294756';
      g.fillRect(u-38,v-17,76,50);
      g.fillStyle='#f1e9d6';g.fillText(y===2?(stopped?'車両':'線路'):label,u,v);
      if(y===3&&x===trip.cart){g.fillStyle='#f8f9db';g.beginPath();g.arc(u+22,v+17,5,0,Math.PI*2);g.fill();}
      if(x===p.x&&y===p.y){
        g.save();g.translate(u,v+17);g.rotate(['north','east','south','west'].indexOf(p.facing)*Math.PI/2);
        g.beginPath();g.moveTo(0,-10);g.lineTo(9,8);g.lineTo(-9,8);g.closePath();g.fillStyle='#ffca6a';g.fill();g.restore();
      }
    }
  }
  $('album').onclick=album;
  $('wait').onclick=wait;
  $('pace').onclick=()=>{const f=state().flags;f.relaxed=!f.relaxed;render({scene:false});save();};
  $('sound').onclick=()=>{const f=state().flags;f.muted=!f.muted;if(!f.muted)play(true);render({scene:false});save();};
  function clock(){
    const {trip,location,flags}=state();
    $('remaining').textContent=trip.phase===5&&location.y>1&&!flags.relaxed?'発車まで '+trip.left+'秒':'';
  }
  function refresh(visible){
    const e=getEngine(),{flags:f,trip:t,location:p,mode}=state();
    const stop=t.phase%2===1;
    $('time').textContent=times[t.phase];
    $('phase').textContent=f.finished?'帰還':(p.y===1?'駅舎側':stop?'停車中':'第'+t.lap+'周');
    $('wait').disabled=p.y<3||f.finished;
    $('wait').textContent=p.y===1?'駅舎に到着':stop?'発車を見送る':'次の列車を待つ';
    $('pace').textContent=f.relaxed?'時間制限なし':'時間制限あり';
    $('pace').setAttribute('aria-pressed',String(f.relaxed));
    $('sound').textContent=f.muted?'音なし':'音あり';
    $('sound').setAttribute('aria-pressed',String(!f.muted));
    clock();
    const area=$('nearby');area.replaceChildren();
    const surroundings=p.y===3&&p.facing==='north'&&stop
      ? (doors(t,p.x).near?'引き戸が開いた。':'ホームに列車が停まっている。')
      : visible.length?'目の前を調べる':'左右を見回す';
    $('route').textContent=f.finished?'あの町へ戻った。':e.hint||surroundings;
    for(const {target,point} of visible)button(area,target.label,()=>investigate(point),target.id);
    if(!f.finished&&mode==='explore'){
      if(p.y===2||p.y===4)button(area,'ホームへ戻る',()=>{
        e.state.location.facing='north';doMove(p.y===2?'back':'forward');
      },'out');
      if(p.y===3)button(area,p.facing==='north'?'海側を向く':'線路を向く',()=>{
        e.state.location.facing=p.facing==='north'?'south':'north';e.cancelPointer();render();save();
      },'turn');
    }
    if(f.finished){
      document.querySelectorAll('[data-move],#inspectButton').forEach(b=>b.disabled=true);
      button(area,'結末を読む',end);
    }
    if(!f.started)opening();
    else if(e.message&&!file.open)message(e.message);
    else if(f.finished&&!ending&&!file.open)end();
  }
  setInterval(()=>{
    if(document.hidden||file.open||$('bagDialog').open||!$('resetConfirm').hidden||!$('help').hidden)return;
    const e=getEngine(),old=e.state.trip.left;
    if(e.tick()){if(!state().flags.muted)play();render();}
    if(old!==e.state.trip.left){clock();save();}
  },1000);
  return {refresh,paint,map,album,
    itemView(item) {
      if(item.id==='photo')return '<div class="print-photo">'+photograph(state().flags.finished)+'</div>';
      if(docs[item.id])return card(item.id);
    },
    reset(){ending=false;}};
}
