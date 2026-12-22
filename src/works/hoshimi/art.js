import {names,doors} from './station.js';

const colors=`<defs>
<linearGradient id="night" x2="0" y2="1"><stop stop-color="#0b1936"/><stop offset="1" stop-color="#4a8288"/></linearGradient>
<linearGradient id="paving" x2=".12" y2="1"><stop stop-color="#25393d"/><stop offset="1" stop-color="#687567"/></linearGradient>
<linearGradient id="teak" x2="0" y2="1"><stop stop-color="#171f24"/><stop offset="1" stop-color="#66503d"/></linearGradient>
<radialGradient id="lamp"><stop stop-color="#fff6b4" stop-opacity=".6"/><stop offset="1" stop-color="#ffe499" stop-opacity="0"/></radialGradient>
<radialGradient id="shade" r=".75"><stop offset=".49" stop-color="#000e20" stop-opacity="0"/><stop offset="1" stop-color="#000e20" stop-opacity=".53"/></radialGradient></defs>`;
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const rect=(x,y,w,h,c,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}"/>`;
const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const path=(d,c)=>`<path d="${d}" fill="${c}"/>`;
const line=(d,c,w=2)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const group=(x,y,s,contents)=>`<g transform="translate(${x},${y}) scale(${s})">${contents}</g>`;
const text=(x,y,v,r=17,c='#fff2c9')=>`<text x="${x}" y="${y}" text-anchor="middle" font-size="${r}" fill="${c}" font-weight="bold" font-family="Noto Sans CJK JP, sans-serif">${v}</text>`;
const frame=(contents,box='0 0 800 400')=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" width="800" height="400" role="img" aria-label="星見駅の風景">${colors}${contents}</svg>`;
const sky=rect(0,0,800,245,'url(#night)')+repeat(85,i=>dot((i*i*23+17*i)%800,(i*37+2)%118,i%4===0?1.3:.65,'#fff1bb'))+dot(635,68,27,'url(#lamp)')+dot(635,68,18,'#ffe9ac')+path('M0 92L100 37 240 115 348 55 533 116 739 51 800 80V170H0Z','#244657')+path('M0 131L162 83 376 136 480 88 613 133 800 105V180H0Z','#1b3541');
const lamp=(x,y)=>dot(x,y,66,'url(#lamp)')+rect(x-12,y-7,24,13,'#fff2b1',5)+rect(x-16,y-11,32,6,'#49382a');
const post=path('M-18 0H18V-62H-18ZM-23 -62Q-18 -94 0 -94Q18 -94 23 -62Z','#c84328')+rect(-24,-65,48,6,'#7f2e26')+rect(-21,-3,42,6,'#42282a')+rect(-11,-52,22,5,'#3c1e21')+text(0,-20,'〒',20);
const clock=m=>rect(-5,-80,10,85,'#352f26')+dot(0,-76,31,'#243638')+dot(0,-76,26,'#fff5cd')+repeat(12,i=>dot(22*Math.sin(i*Math.PI/6),-76+22*Math.cos(i*Math.PI/6),1.4,'#6e583b'))+line('M-3 -89L0 -76L'+(19*Math.sin(m*Math.PI/30))+' '+(-76-19*Math.cos(m*Math.PI/30)),'#322c29',3);
const gate=rect(-86,-112,172,108,'#19333c')+rect(-61,-54,122,55,'#274956')+rect(-75,-51,42,53,'#122a2d')+rect(33,-51,42,53,'#122a2d')+rect(-62,-120,124,36,'#154546')+text(0,-94,'改　札',23)+dot(10,-64,13,'url(#lamp)')+dot(10,-64,5,'#80ffc3')+path('M-27 -3L-51 24H51L27 -3Z','#f2d187');
const windowpane=rect(-48,-90,96,54,'#473728')+rect(-44,-86,88,45,'#ffd994')+line('M-16 -86V-39M15 -86V-39M-45 -57H45','#65492f',4);
function opposite(st){
  const {x}=st.location;
  return sky+rect(0,109,800,111,'#bc9864')+rect(0,189,800,56,'#d3b57e')+rect(0,214,800,11,'#5d554a')+
    rect(0,102,800,20,'#203534')+rect(0,117,800,8,'#11272a')+
    repeat(5,i=>{
      const at=400+(i-x)*304;
      return group(at,195,1,
        group(-126,0,1,windowpane)+rect(94,-79,10,82,'#624a31')+
        (i===1?clock([40,43,45,49,52,56][st.trip.phase]):i===2?gate:i===3?post:group(0,0,1,windowpane))
      )+lamp(at+72,127);
    });
}
const box=rect(0,0,74,48,'#a68053')+line('M2 2L72 46M72 2L2 46M0 2H74M0 46H74','#725338',5);
function train(st,i){
  const d=doors(st.trip,i);
  let shell=rect(-149,37,298,207,'#142a30',12)+rect(-146,50,292,181,d.freight?'#316255':'#30576a',7)+rect(-146,175,292,8,'#d9aa66')+rect(-146,184,292,3,'#ffe8aa');
  if(!d.freight)return shell+repeat(3,k=>group(-91+k*91,0,1,rect(-40,82,80,68,'#182f38',4)+rect(-36,86,72,60,'#ffe2a3',3)+dot(0,116,14,'#726044')+path('M-21 146Q-13 117 0 124Q15 117 21 146Z','#726044')))+text(0,214,'星見鉄道',15);
  shell+=text(-121,101,'荷',21)+line('M-98 67H98V228H-98Z','#182e2c',7);
  if(!d.near)return shell+rect(-94,71,188,154,'#274844')+line('M-85 100H86M-85 141H86M-85 182H86','#46665a',5)+line('M67 125V159','#cfbb89',6);
  return shell+rect(-95,70,190,169,'#18282c')+
    (d.far?rect(-76,82,152,130,'#c9ab76')+group(0,184,.94,post)+path('M-76 212H76L95 242H-95Z','#e5c699'):
      group(-79,152,1,box)+group(0,152,1,box)+group(0,101,1,box))+
    line('M-95 218H95M-95 230H95','#bba982',4)+path('M-76 235L-123 273H123L76 235Z','#827664');
}
function deck(st){
  const {x}=st.location,{phase,cart}=st.trip;
  let s=opposite(st)+rect(0,226,800,174,'#142934')+
    repeat(25,i=>path('M'+(i*34-7)+' 228h17l4 26h-20Z','#534539'))+
    line('M0 230H800M0 247H800','#9ea497',4)+rect(0,255,800,145,'url(#paving)')+
    repeat(26,i=>rect(i*32,257,26,6,'#e4c98d'));
  for(let i=1;i<=3;i++){
    const at=400+304*(i-x);
    if(phase%2)s+=group(at,0,1,train(st,i));
    s+=group(at,0,1,path('M-109 279H109L145 400H-145Z','#384f4b')+line('M-144 385L-109 277H109L144 385','#abac87')+
      text(0,365,names[i],21)+dot(-96,305,17,'#132633')+dot(-96,305,12,i===cart?'#fffce0':'#687875')+
      (i===cart?dot(-96,305,41,'url(#lamp)')+line('M-48 318V258H-77','#172a2c',9)+rect(-59,298,149,22,'#bd9057',3)+rect(-59,318,149,7,'#1e2e2f')+dot(-36,330,11,'#14191b')+dot(68,330,11,'#14191b')+
       (st.trip.unlocked?'':rect(-60,269,24,24,'#ffce76',3)+rect(-53,276,10,10,'#493021')):''));
  }
  return s;
}
const waves=sky+rect(0,169,800,231,'#1c4150')+repeat(98,i=>rect(i*79%800,174+(i*23%214),8+i%55,1+i%3,i%6===0?'#b5a67c':'#2d5864'))+rect(0,222,800,10,'#4d4032')+repeat(9,i=>rect(i*104,208,11,160,'#283338'));
const bench=rect(172,254,456,18,'#96663c')+rect(172,225,456,22,'#9c754b')+rect(172,192,456,22,'#b28856')+line('M208 191V335M592 191V335','#243136',13);
function hook(){
 return rect(612,88,70,124,'#5f4129',5)+rect(615,90,62,118,'#95623b',4)+
   line('M646 107V135','#392817',5)+line('M646 143V191H658V182H646','#ffd575',9)+
   dot(646,132,17,'#ffd575')+dot(646,132,10,'#694224')+dot(646,107,6,'#ded1ad');
}
function south(x,inside){
 if(x===2)return waves+rect(0,292,800,108,'url(#paving)')+group(inside?-82:0,inside?-49:0,inside?1.2:1,bench);
 const sign=x===1?'荷 扱 所':'詰　所';
 if(!inside)return waves+rect(0,286,800,114,'url(#paving)')+rect(157,110,486,189,'#795839')+repeat(24,i=>rect(157+i*20,110,4,189,'#5c4736'))+rect(323,135,154,166,'#162e34')+path('M142 112L207 55H593L659 112Z','#243b39')+rect(294,84,212,49,'#e5d5ab')+text(400,117,sign,24,'#293634')+group(234,246,1,windowpane)+group(560,246,1,windowpane)+lamp(504,140);
 return rect(0,0,800,400,'url(#teak)')+repeat(21,i=>rect(i*40,0,5,400,'#292824'))+
  rect(120,51,560,195,'#0d2635')+rect(130,60,540,176,'#193b49')+
  repeat(7,i=>rect(134+i*76,61,6,176,'#142833'))+rect(0,248,800,152,'#422e25')+path('M0 248H800V323H0Z','#885c3c')+lamp(399,55)+
  (x===1?group(400,185,1,rect(-131,-82,262,166,'#f2ddaa',4)+line('M0 -80V80','#b18b47',5)+text(-66,-39,'発送控',24,'#403329')+repeat(6,i=>line('M18 '+(-60+22*i)+'h95','#966e43'))+text(65,49,'星見駅',17,'#ab462e'))+group(83,215,1.5,box):
    line('M400 187L313 307M400 187L483 307M400 187V310','#c6aa78',12)+
    '<g transform="translate(390 160) rotate(-16)">'+rect(-116,-21,239,42,'#bf9955',8)+rect(78,-36,90,72,'#d6b676',4)+rect(147,-44,23,88,'#203334')+rect(-137,-18,40,36,'#223439')+'</g>');
}
function side(st){
 const {x,y,facing:f}=st.location;
 if(y===4||y===2)return rect(0,0,800,400,'url(#teak)')+repeat(15,i=>rect(i*58,0,6,400,'#252725'))+lamp(400,80)+group(400,240,2.1,windowpane)+text(400,306,y===2?'車内　／　仕切り壁':'板張りの壁',22);
 const end=f==='west'?x===1:x===3;
 return sky+rect(0,160,800,240,'#27424a')+path('M368 159H430L803 400H0Z','url(#paving)')+
  repeat(7,i=>{const z=1/(1+i*.76);return group(400+(f==='east'?-1:1)*325*z,153+162*z,z,rect(-10,-291,20,300,'#172425')+rect(-44,-267,88,17,'#2c3632')+lamp(0,-245))})+
  (end?line('M0 232H800M0 263H800M151 208V364M646 208V364','#162929',13)+text(400,186,'ホーム端　立入禁止',21):text(400,135,(f==='east'?'東':'西')+'へ',24));
}
export function scene(st){
 const {x,y,facing:f}=st.location;
 let s;
 if(f==='east'||f==='west')s=side(st);
 else if(y===3)s=f==='north'?deck(st):south(x,false);
 else if(y===4)s=f==='south'?south(x,true)+(x===1&&!st.inventory.includes('cart_key')?hook():''):deck(st)+path('M0 0H800V400H686V53H114V400H0Z','url(#teak)');
 else if(y===1)s=f==='north'
   ?sky+rect(0,94,800,240,'#bc9864')+rect(0,95,800,20,'#163447')+rect(0,328,800,72,'url(#paving)')+group(117,293,1.8,windowpane)+group(687,293,1.8,windowpane)+lamp(222,140)+group(400,330,1.8,[null,clock(56),gate,post][x])
   :waves+rect(0,270,800,130,'url(#paving)')+line('M0 235H800M0 253H800','#b2aca0',5);
 else {
   const full=f==='north'&&doors(st.trip,x).far;
   s=rect(0,0,800,400,'url(#teak)')+rect(201,45,398,260,'#182a2f')+
     (f==='south'?group(0,51,1,south(x,false)):full?rect(210,48,380,233,'#c2a57a')+group(400,246,1.65,post):group(234,183,2.1,box)+group(398,87,2.1,box)+group(398,188,2.1,box))+
     path('M0 0H800V400H598V39H202V400H0Z','url(#teak)')+path('M204 279H596L706 400H94Z','#826546')+line('M178 310H622M161 334H639','#d6b982',6);
 }
 return frame(s+rect(0,0,800,400,'url(#shade)'));
}
export function cover(){
 const carriage=rect(0,0,177,76,'#e5d4af',8)+rect(0,49,177,18,'#1b7677')+repeat(7,i=>rect(10+i*23,14,17,29,'#193a47',2)+rect(12+i*23,16,13,19,'#ffcf6f'))+dot(24,77,9,'#172231')+dot(151,77,9,'#172231');
 return frame(waves+rect(0,274,800,23,'#0a1c25')+repeat(9,i=>rect(i*99,292,19,108,'#102635'))+repeat(4,i=>group(14+i*183,190,1,carriage))+lamp(743,239)+rect(0,0,800,400,'url(#shade)'),'47 0 706 400');
}
export function photograph(ending=false){
 return frame(rect(0,0,800,400,'#4c3a2b')+rect(198,0,404,325,'#b79a67')+
    group(400,285,2.4,post)+path('M0 0H207L255 319H0ZM600 0H800V320H553Z','#352e25')+
    path('M0 318H800V400H0Z','#79634b')+line('M0 324H800M0 353H800M164 0L212 317M633 0L593 317','#c2ae81',8)+
    group(-15,195,1.85,box)+dot(76,295,28,'#29251e')+dot(76,295,11,'#a18b68')+
    (ending?path('M519 400Q484 331 542 339Q584 343 594 400Z','#203543')+line('M520 371L570 359M522 383L572 373','#eee5c9',6):'')+rect(0,0,800,400,'url(#shade)'));
}
