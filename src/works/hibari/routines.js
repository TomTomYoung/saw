import {addr} from './homes.js';
export const sleeping=act=>/^(就寝|仮眠|昼寝|二度寝|早寝|寝坊)$/.test(act);
// Quiet work, the last job before bed, and preparations for going out.
const habits=[
  ['映写機の焦点を合わせる','古いフィルムを巻き戻す','鍵束を当番表と照合する'],
  ['銭湯の券をしおりにして読む','美津に貸す本を包む','乾いた雑巾を鞄に詰める'],
  ['書店の伝票を整理する','妹の留守電を聞き直す','妹の合鍵を確かめる'],
  ['配達順をノートに写す','配達袋の紐を結び直す','折込用の紐をポケットに入れる'],
  ['小さなハンカチの縁を縫う','ミシンに下糸を巻く','畑の籠に布を掛ける'],
  ['車輪の振れを調べる','猫の鈴のばねを直す','出張修理の工具を選ぶ'],
  ['新作の配合を計算する','明日の取り置き札を書く','店の白い前掛けを畳む'],
  ['研修の資料を読む','病棟の勤務表に印をつける','洗った制服を鞄に詰める'],
  ['タオルのほつれを縫う','のれんの紐を結ぶ','番台の小銭を数える'],
  ['弱音器をつけて弓を引く','採譜した音を口ずさむ','楽器のケースを閉じる'],
  ['印画紙を水洗いする','暗室で写真を吊るす','カメラのフィルムを替える'],
  ['団地の模型に窓をはめる','模型のバスを車庫に入れる','運転手の制帽をブラシで払う']
];
const freeTime=[
  '将棋の棋譜を並べる','借りた小説を読み進める','妹からの電話を待つ','ラジオで野球を聴く',
  '編みかけの膝掛けを広げる','猫を膝に乗せる','料理番組を録画で見る','録画したドラマを見る',
  '古い映画を見返す','録音を聞きながら指で拍をとる','卓上に写真を並べて順番を考える','バス路線の古い地図を広げる'
];
const outside=[
  '朝顔のつるを支柱に巻く','洗った雑巾を日に透かす','水やりの後に五階を見上げる','配達袋を陰干し',
  'トマトの脇芽を摘む','古いチューブの空気漏れを探す','バジルの葉を摘む','洗った制服を取り込む',
  'タオルを両手で広げる','弓の毛を日差しに透かす','朝の光を露出計で測る','南門で曲がるバスを目で追う'
];
export function part(act){
  if(sleeping(act)||/起床|目覚まし|眠れず|毛布/.test(act))return 'bed';
  if(/風呂|洗濯/.test(act))return 'wash';
  if(/食|弁当|煮物|味噌|卵焼|晩酌|お茶/.test(act))return 'k';
  if(/帰宅/.test(act))return 'in';
  if(/写真|現像|額|展示|採譜|譜|課題|宿題|電話|予約|日記|留守電|縫|手紙|繕|のれん|帳簿|仕込み|売上|編み|袋作り|値札|台本|読書/.test(act))return 'work';
  return 'l';
}
export function expandDay(id,home,stop,next,budget){
  const extra=[];
  const add=(m,k,act)=>extra.push({start:stop.start+Math.round(m*60),at:addr(home,k),act,private:true,away:false});
  if(!stop.private||!stop.at.startsWith(home+'_')||budget<5)return extra;
  const [quiet,night,prep]=habits[id],act=stop.act;
  const asleep=sleeping(act),bedtime=next.private&&sleeping(next.act),leaving=!next.private;
  if(asleep&&bedtime)return extra;
  if(asleep){
    // A resident with no morning appointment at home still gets up, washes and dresses.
    if(budget>=31&&leaving){
      add(budget-26,'bed','寝具を整える');add(budget-21,'wash','顔を洗う');add(budget-15,'k',(stop.start/60+budget)%1440<600?'朝食をとる':'麦茶を飲む');
    }else if(budget>18&&next.at!==home+'_bed')add(budget-9,'wash','顔を洗う');
  }else{
    const rest=budget-(leaving?10:bedtime?14:3);
    if(/起床|目覚まし/.test(act)&&budget>=7){
      add(2,'wash','歯を磨く');
      if(budget>=9&&budget<14&&leaving)add(budget-2,'in','靴を履く');
      if(rest>20)add(10,'k','トーストを焼く');
    }
    if(/食|弁当|卵焼|味噌|煮物/.test(act)&&rest>26)add(22,'k','食器を洗う');
    if(rest>45){
      if(/洗濯/.test(act))add(32,'view','洗濯物を干す');
      else if(/食|味噌|弁当|起床|目覚まし|煮物|休憩/.test(act))add(32,'l','お茶を飲む');
      else add(35,'k','湯を沸かす');
    }
    if(rest>62)add(49,'work',quiet);
    if(rest>100){
      add(79,'l','ラジオを聴く');
      if(rest>122)add(102,'work',night);
    }
    if(rest>=145){
      add(126,'l',freeTime[id]);
      if(rest>=204){
        add(182,'k','夜食の支度をする');
        add(198,'l',id===9?'伴奏譜に運指を書き込む':id===10?'展示の配置図を描く':freeTime[id]);
      }
      if(rest>=268)add(251,'l','ラジオの深夜放送を聴く');
    }
    if(bedtime&&budget>=32){
      if(budget>66) add(budget-13,'k','明日の水を用意する');
      add(budget-8,'wash','歯を磨く');add(budget-3,'bed','目覚ましを合わせる');
    }
  }
  if(leaving&&budget>=14){
    add(budget-7,'work',prep);add(budget-2,'in','靴を履く');
  }
  // A short task in daylight before settling in to read or work.
  if(act!=='配達袋を陰干し'&&budget>=25){
    const pause=extra.find(n=>n.act==='お茶を飲む'||n.act==='ラジオを聴く');
    if(pause){
      const m=(pause.start/60)%1440;
      if(m>=360&&m<=1095&&pause.start+8*60<stop.start+budget*60){
        const i=extra.indexOf(pause),limit=extra[i+1]?.start??stop.start+budget*60;
        if(limit-pause.start>=9*60){
          pause.start+=6*60;add((pause.start-stop.start)/60-6,'view',outside[id]);
        }
      }
    }
  }
  return extra.sort((a,b)=>a.start-b.start);
}
