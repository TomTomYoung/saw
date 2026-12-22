// Standalone production reference. Do not ship the omniscient view in play.
import fs from 'node:fs/promises';
import {people} from '../src/works/hibari/lives.js';
import {sites} from '../src/works/hibari/plan.js';
import {tables,days} from '../src/works/hibari/schedule.js';
import {stories} from '../src/works/hibari/neighbors.js';
const dest=process.argv[2]||'SAW-Hibari-Residents.html';
const spans=tables.map(tab=>tab.map(n=>[n.start,n.end,n.at,n.to,n.act,n.door?4:n.moving?3:n.private?1:n.away?2:0]));
const names=Object.fromEntries(Object.entries(sites).map(([id,s])=>[id,s.name]));
const portraits=await Promise.all(['people','residents'].map(k=>fs.readFile(new URL('../assets/danchi/'+k+'.webp',import.meta.url),'base64')));
const count=spans.flat().filter(row=>row[5]!==3&&row[5]!==4).length;
const script=JSON.stringify({people,spans,names,days,portraits,stories:stories.flatMap(([title,...parts])=>parts.map(p=>[title,...p.slice(0,6)]))}).replace(/</g,'\\u003c');
await fs.writeFile(dest,`<!doctype html><html lang="ja"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>三号棟の十二人 ｜ ひばり団地・生活時刻表</title>
<style>
*{box-sizing:border-box}body{margin:auto;background:#f3efdf;color:#233d37;font:15px/1.6 system-ui,sans-serif;max-width:1270px;padding:28px 4% 64px}
header{display:flex;align-items:center;gap:20px;justify-content:space-between;border-top:5px solid;border-bottom:1px solid;padding:16px 0}
h1,h2{font-family:serif;margin:0;letter-spacing:.1em}h1{font-size:clamp(25px,3.1vw,42px)}h2{font-size:22px}
small,summary{color:#745633;font-size:13px}button,input{font:inherit;accent-color:#a54933}button{color:inherit;background:#fffdf5;cursor:pointer;border:1px solid #a6b6ac;border-radius:4px;padding:7px}
button:hover,button:focus-visible{border-color:#b26a32;outline:2px solid #eab484}button[aria-pressed=true]{background:#1b4944;color:white}
p{margin:8px 0 14px}#days{display:grid;grid-template-columns:repeat(7,1fr);gap:5px}#days button{font-weight:bold}
#people{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin:18px 0}#people button{display:flex;align-items:center;text-align:left;gap:4px;font-size:13px;line-height:1.5;padding:2px 6px 0}
canvas{width:50px;height:60px;flex:none}#people span{font-size:12px}#people b{display:block;font-size:15px}
section{display:grid;grid-template-columns:1.15fr 1fr;align-items:start;gap:24px;margin-top:24px}
article{background:#fffdf5;border:1px solid #d1c7af;padding:20px}#events{display:flex;flex-wrap:wrap;gap:7px}#events button{font-size:13px;background:#f3e4c4}
#times button,#all button{border:0;border-radius:0;border-top:1px solid #e0ded2;display:grid;grid-template-columns:55px 1fr 1.1fr;text-align:left;align-items:center;width:100%;gap:6px;font-size:14px;padding:8px 2px}
#all button{grid-template-columns:65px 1fr 1.1fr}#times button[aria-pressed=true],#all button[aria-pressed=true]{color:#773520;background:#fae6cf}
#times button.unlock{color:#8e461b;background:#fff2c9}#times button.moving{font-size:12px;color:#486c67}#times i{font-style:normal;font-variant-numeric:tabular-nums}#times time{font-variant-numeric:tabular-nums;font-size:13px}
input[type=range]{width:100%;margin:12px 0}input[type=time]{color:#873c26;font-weight:bold;border:1px solid #c9bfa3;background:#fffdf5;font-size:19px;width:147px}
#head{display:flex;justify-content:space-between;align-items:center}label{display:block;margin:6px 0;font-size:13px}
@media(max-width:945px){#people{grid-template-columns:repeat(4,1fr)}section{grid-template-columns:1fr;gap:12px}article{padding:13px}}
@media(max-width:620px){body{padding:12px 3% 28px;font-size:13px}header{display:block}#people{grid-template-columns:repeat(3,1fr);gap:4px}#people b{font-size:13px}#people button{padding:0;gap:0}canvas{width:40px;height:50px}#times button,#all button{font-size:12px}#head h2{font-size:18px}#days button{padding:7px 0}#events button{font-size:12px}h2{font-size:20px}}
</style>
<header><div><small>SAW　／　天窓の向こう　 制作資料</small><h1>三号棟の十二人</h1></div><div>ひばり団地の生活時刻表<br><small>12人 × 7日　・　${count}件の予定</small></div></header>
<p>住人と曜日を選ぶと一日の予定が開きます。予定や二人の会話を押すと、同じ瞬間の全員の居場所を照合できます。黄色の行は住戸の開閉です。調査前に読むと住人の居場所や出入りの時刻が分かります。</p>
<nav id="people" aria-label="住人"></nav><nav id="days" aria-label="曜日"></nav>
<section><article><h2 id="person"></h2><small id="role"></small><p id="desc"></p><label><input id="walk" type="checkbox"> 室内の移動・階段・廊下も表示</label><div id="times"></div></article>
<article><div id="head"><h2 id="day"></h2><input type="time" step="1" id="time" aria-label="時刻"></div>
<input id="slider" type="range" min="0" max="86399" step="1" aria-label="一日の時刻を動かす"><div id="all"></div>
<h3>この日の二人の会話</h3><div id="events"></div></article></section>
<script>
const data=${script};
(${app.toString()})(data);
</script></html>`);
console.log(dest,count);
function app({people,spans,names,days,portraits,stories}){
  const $=id=>document.getElementById(id);
  let selected=3,d=0,t=17*3600+10*60;
  const clock=v=>[Math.floor(v/3600)%24,Math.floor(v/60)%60,v%60].map(n=>String(n).padStart(2,'0')).join(':');
  function button(parent,fn,html,active){
    const b=document.createElement('button');b.onclick=fn;b.innerHTML=html;
    if(typeof active==='boolean')b.setAttribute('aria-pressed',active);
    $(parent).append(b);return b;
  }
  function label(n){
    if(n[5]===1)return names[n[2]];
    if(n[5]===2)return '団地外';
    if(n[5]===4)return '🔑 '+names[n[2].split('_')[0]];
    return names[n[2]]+(n[5]===3?' → '+names[n[3]]:'');
  }
  const crops=[[2,1,331,744],[347,1,307,741],[693,1,330,748],[3,770,330,763],[1,92,301,520],[304,1,305,609],[615,30,315,582],[936,4,318,606],[1,633,305,620],[309,618,315,635],[622,630,311,622],[934,624,318,629]];
  const sheets=portraits.map(s=>{const i=new Image();i.src='data:image/webp;base64,'+s;return i;});
  for(const p of people){
    const b=button('people',()=>{selected=p.id;draw();},'<span><b>'+p.name+'</b>'+p.home.slice(1)+'号室</span>');
    const c=document.createElement('canvas');c.width=100;c.height=120;b.prepend(c);
    const [x,y,w,h]=crops[p.id],sheet=sheets[Number(p.id>=4)];
    sheet.decode().then(()=>c.getContext('2d').drawImage(sheet,x,y,w,h,50-w*124/h,4,w*248/h,248));
  }
  days.forEach((name,i)=>button('days',()=>{d=i;draw();},name+'曜'));
  const active=(name,i)=>Array.from($(name).children).forEach((b,k)=>b.setAttribute('aria-pressed',k===i));
  const hhmm=n=>Math.floor(n/100)*3600+n%100*60;
  function draw(){
    active('people',selected);active('days',d);
    const offset=d*86400,p=people[selected];
    $('person').textContent=p.full+'　'+days[d]+'曜日';$('desc').textContent=p.profile;
    $('role').textContent=p.home.slice(1)+'号室　／　'+p.role;
    $('times').replaceChildren();$('events').replaceChildren();
    for(const n of spans[selected]){
      if(n[0]<offset||n[0]>=offset+86400||n[5]===3&&!$('walk').checked)continue;
      const b=button('times',()=>{t=n[0]-offset;sync();},'<time>'+clock(n[0]).slice(0,n[5]>=3?8:5)+'</time><span>'+label(n)+'</span><b>'+n[4]+'</b>');
      if(n[5]===3)b.className='moving';
      if(n[5]===4)b.className='unlock';
      b.dataset.start=n[0];b.dataset.end=n[1];b.title=clock(n[0])+' 〜 '+clock(n[1]);
    }
    for(const [name,day,from,to,site,a,b] of stories.filter(v=>v[1]===d).sort((x,y)=>x[2]-y[2])){
      button('events',()=>{selected=a;t=hhmm(from);draw();},clock(hhmm(from)).slice(0,5)+'　'+name+'　'+people[a].name+'・'+people[b].name);
    }
    if(!$('events').childElementCount)$('events').textContent='二人の会話の収録はありません。';
    sync();
  }
  function sync(){
    const now=d*86400+t;
    $('time').value=clock(t);$('slider').value=t;$('day').textContent=days[d]+'曜の団地';
    for(const b of $('times').children)b.setAttribute('aria-pressed',now>=+b.dataset.start&&now<+b.dataset.end);
    $('all').replaceChildren();
    for(const p of people){
      const n=spans[p.id].find(v=>v[0]<=now&&now<v[1]);
      button('all',()=>{selected=p.id;draw();},'<b>'+p.name+'</b><span>'+label(n)+'</span><span>'+n[4]+'</span>',p.id===selected);
    }
  }
  $('walk').onchange=draw;$('slider').oninput=e=>{t=Number(e.target.value);sync();};
  $('time').onchange=e=>{if(!e.target.value)return;const [h,m,s=0]=e.target.value.split(':').map(Number);t=h*3600+m*60+s;sync();};
  draw();
}
