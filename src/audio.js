import {score,room,tone} from './score.js';

const key='saw.audio.v1';
const $=id=>document.getElementById(id);
export function soundDesk(work,legacyMute=false){
  const song=score(work.music??work.id);
  const options={music:36,effect:58,muted:legacyMute};
  try{
    const saved=JSON.parse(localStorage.getItem(key));
    for(const k of ['music','effect'])if(Number.isFinite(saved?.[k]))options[k]=Math.min(100,Math.max(0,saved[k]));
    if(typeof saved?.muted==='boolean')options.muted=saved.muted;
  }catch{}
  const button=$('musicButton'),dialog=$('audioSettings');
  $('track').textContent=song.title;
  let ctx,music,effect,duck,part,loopStart,index=0,timer,failed=false;
  let evening=false;
  // Change timbre on the next notes, leaving the player's volume and the bar intact.
  function arrange(value){
    if(evening===value)return;
    evening=value;$('track').textContent=song.title+(evening?'　／　宵の演奏':'');
  }
  function instrument(event){
    if(!evening)return event;
    if(event.voice==='reed')return {...event,voice:'glass',duration:event.duration+1.4,level:event.level*.76};
    if(event.voice==='harp')return {...event,voice:'felt',level:event.level*.73};
    return {...event,level:event.level*.74};
  }
  function gain(node,v){node.gain.setTargetAtTime(v,ctx.currentTime,.025);}
  function apply(){
    if(music){
      gain(music,options.muted?0:options.music/100);
      gain(effect,options.muted?0:options.effect/100);
    }
    const silent=options.muted||(!options.music&&!options.effect);
    button.textContent=silent?'音なし':'♫ 音';
    button.setAttribute('aria-label',silent?'音の設定　消音中':'音の設定');
    $('muteAll').textContent=options.muted?'音を戻す':'すべて消音';
    $('muteAll').setAttribute('aria-pressed',String(options.muted));
    $('audioState').textContent=failed?'音声を使えない環境です。画面表示だけで遊べます。':
      options.muted?'消音中':options.music?'再生中':'BGM 停止中';
    for(const k of ['music','effect']){
      $(k+'Level').value=options[k];$(k+'Value').textContent=options[k]+'%';
    }
  }
  function schedule(){
    if(!ctx||ctx.state!=='running')return;
    const until=ctx.currentTime+.55;
    while(loopStart+song.events[index].at<until){
      const event=song.events[index++],at=loopStart+event.at;
      if(at>=ctx.currentTime-.05&&options.music&&!options.muted)tone(ctx,music,instrument(event),Math.max(at,ctx.currentTime));
      if(index===song.events.length){index=0;loopStart+=song.seconds;}
    }
  }
  function start(){
    if(failed||document.hidden)return;
    try{
      if(!ctx){
        ctx=new AudioContext();
        const master=room(ctx,ctx.destination);
        music=ctx.createGain();duck=ctx.createGain();effect=ctx.createGain();
        music.connect(duck).connect(master);effect.connect(master);
        music.gain.value=effect.gain.value=0;
        loopStart=ctx.currentTime+.08;apply();
        ctx.onstatechange=schedule;timer=setInterval(schedule,140);
      }
      if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().then(schedule).catch(()=>{failed=true;apply();});
      else schedule();
    }catch{failed=true;apply();}
  }
  function change(){
    try{localStorage.setItem(key,JSON.stringify(options));}catch{}
    apply();start();
  }
  function stopPhrase(){
    if(!part)return;
    gain(part,0);part=null;
    duck.gain.cancelScheduledValues(ctx.currentTime);duck.gain.setTargetAtTime(1,ctx.currentTime,.19);
  }
  function phrase(notes,beat=.42,voice='bell'){
    start();
    if(!ctx||failed||!options.effect||options.muted)return;
    stopPhrase();
    const now=ctx.currentTime;
    duck.gain.cancelScheduledValues(now);duck.gain.setTargetAtTime(.13,now,.035);
    duck.gain.setTargetAtTime(1,now+beat*notes.length+.3,.32);
    part=ctx.createGain();part.connect(effect);
    notes.forEach((midi,i)=>{
      if(midi!=null)tone(ctx,part,{midi,voice,duration:voice==='reed'?beat*.92:1.7,level:.22},now+.04+i*beat);
    });
  }
  function chime(high=false){phrase(high?[76,81,85]:[69,64],.19,'glass');}
  for(const k of ['music','effect']){
    $(k+'Level').oninput=e=>{options[k]=Number(e.target.value);options.muted=false;change();};
  }
  $('effectLevel').onchange=()=>chime();
  $('muteAll').onclick=()=>{options.muted=!options.muted;change();};
  button.onclick=()=>{start();dialog.showModal();};
  $('audioClose').onclick=()=>dialog.close();
  document.addEventListener('pointerdown',start,true);
  document.addEventListener('keydown',start,true);
  document.addEventListener('visibilitychange',()=>{
    if(!ctx||failed)return;
    if(document.hidden){stopPhrase();ctx.suspend().catch(()=>{});}
    else start();
  });
  window.addEventListener('pagehide',()=>{
    clearInterval(timer);if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{});
  });
  apply();
  return {phrase,chime,stopPhrase,arrange};
}
