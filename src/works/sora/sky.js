// The telescope and its glass atlas share one rectified field, 480 × 270.
// Coordinates are the printed stars. Only the rendered sky may hide them.
export const directions=['北','北東','東','南東','南','南西','西','北西'];
export const heading=d=>directions[d]+' '+String(45*d).padStart(3,'0')+'°';
export const atlas=[
  ['帆船座',[[90,157],[211,60],[211,157],[352,157],[302,210],[140,210],[90,157],[211,157]]],
  ['白鳥座',[[89,178],[152,101],[240,133],[319,78],[397,113],[319,78],[240,133],[274,205]]],
  ['鍵座',[[84,107],[142,63],[199,110],[143,164],[84,107],[143,164],[336,164],[336,210],[391,210],[391,164],[336,164]]],
  ['錨座',[[88,139],[143,193],[241,210],[344,191],[392,131],[344,191],[241,210],[241,67],[183,112],[305,112]]],
  ['山猫座',[[82,71],[148,111],[219,83],[273,130],[361,119],[393,61],[361,119],[330,196],[265,179],[149,196],[148,111]]],
  ['冠座',[[76,100],[153,142],[230,64],[308,139],[402,87],[349,203],[122,203],[76,100]]],
  ['鷹座',[[72,116],[166,83],[240,122],[340,65],[403,99],[320,143],[246,205],[143,158],[72,116]]],
  ['砂時計座',[[116,65],[359,65],[242,133],[355,203],[119,203],[242,133],[116,65]]]
].map(([name,path])=>({name,path,stars:[...new Map(path.map(p=>[p.join(),p])).values()]}));
// Marginalia on the eight glass plates, in compass order.
export const notes=[
  '雪山の上の帆船座。羅針盤が凍りつく北の海では、帆柱を下へたどって北を取る。',
  '白鳥の羽が城の真上に開くころ、城門に明かりがともる。夜便の目印だ。',
  '帆船乗りのあいさつに「鍵はあるか」がある。東の航路が晴れているかと聞いている。',
  '石の尖塔と錨座を取り違えた船があった。それ以来、塔の灯は二度ずつ瞬く。',
  '山猫の腹の下に、仔鯨の桟橋がある。見張り番の子供たちは、ここから星を覚える。',
  '風車番が描いた古い冠には、宝石が一列多かった。翌晩には余分な光が消えていたそうだ。',
  '花の滝が夕霧に沈んでも、鷹の翼を頼りに、西へ帰る船がある。',
  '北西の水道橋を渡る夜番は、砂時計のくびれが橋のアーチにかかると交替する。'
];
// Three adults rise vertically on the same thermals each evening. A fresh
// game rotates the feeding grounds. The observations, not the compass labels,
// must identify the family.
export const calf=[1,null,null,2,3,null];
export const voices=[
  [null,0,1,3,null,null],
  [null,2,0,null,null,1],
  [null,3,null,null,2,0]
];
export const compatible=line=>!!line&&calf.every((n,i)=>(n===null)!==(line[i]===null));
export const song=calf.map((v,i)=>v??voices.find(compatible)[i]);
export const pitch=[62,66,69,71];
export const sounds=notes=>notes.map(n=>pitch[n]??null);
export const adult=(seed,d)=>[0,3,5].indexOf((d-seed+8)%8);
export const voiceAt=(sky,d=sky.dir)=>voices[adult(sky.seed,d)];
export const distance=([x,y],[a,b])=>Math.hypot(x-a,y-b);

// A dark flank passes over a chart star. Occlusion and lights are both
// evaluated in whale coordinates. Points on the photographic plates move
// together. The surrounding stars have no detectable drift in six seconds.
// Displacements on the second plate keep moving points separated from the
// star field at phone scale. The whales climb as the organs light up.
const flight=[[104,-53],[94,-53],[140,-41],[104,-41],[116,-39],[136,-43],[102,-37],[140,-21]];
export function exposure(seed,d,later=false){
  const {stars}=atlas[d],who=adult(seed,d);
  if(who<0)return {stars,hidden:[],lights:[],center:null};
  const pool=stars.filter(([x,y])=>x>=142&&x<=325&&y>=72&&y<=198&&stars.every(([u,v])=>u===x||((u-x)/77)**2+((v-y)/34)**2>1));
  const [x,y]=pool[(seed+d*3)%pool.length];
  const sign=x>240?-1:1;
  const [run,rise]=flight[d];
  const center=later?[x+run*sign,y+rise]:[x,y];
  const hidden=stars.filter(([u,v])=>((u-center[0])/77)**2+((v-center[1])/34)**2<1);
  const dots=[
    [[-56,1],[-32,-12],[-7,21],[14,-15],[33,13],[64,-3]],
    [[-53,5],[-32,-17],[-15,17],[15,-17],[43,12],[62,-5]],
    [[-56,-5],[-27,13],[-11,-21],[15,19],[38,-12],[63,3]]
  ][who];
  const lights=dots.map(([dx,dy])=>[center[0]+sign*dx,center[1]+dy]);
  return {stars:stars.filter(p=>!hidden.includes(p)),hidden,lights,center};
}
export function closest(points,x,y,radius){
  let hit=null,best=radius;
  for(const p of points){
    const r=distance(p,[x,y]);
    if(r<=best){hit=p;best=r;}
  }
  return hit;
}
