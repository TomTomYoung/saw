// Original scores. A bar has a bass, three inner voices and a melody in eighth
// notes. A dot is a rest. A dash extends the previous note.
const chords={
  D:[38,57,62,66], G:[43,55,59,62], A:[45,57,61,64], Bm:[35,54,59,62], Em:[40,55,59,64], DA:[45,54,57,62],
  Fm:[41,56,60,63], Ab:[44,55,60,63], Db:[37,53,56,60], Eb:[39,55,58,63], Cm:[36,55,58,63], Bbf:[34,53,56,61],
  Am:[33,52,57,60], F:[41,53,57,60], Es:[40,52,57,59], E:[40,52,56,59], C:[36,52,55,60], Dm:[38,53,57,62],
  Gm:[31,50,55,58], Bb:[34,53,58,62], Cs:[36,53,55,60], Fd:[38,53,57,60], As:[33,52,57,62]
};
const pieces={
  danchi:{title:'七日ぶんの夕立',bpm:68,beats:4,lead:'felt',bars:[
    'Dm 69 - 65 - . 64 65 -','Bb 62 - - . 65 - 69 -','Gm 67 - 62 - 65 - 62 .','A 61 - - - . . . .',
    'Dm 69 - 74 - 72 69 65 -','Bb 65 - . 69 70 - 69 -','F 67 69 65 - . . 64 -','A 61 - 64 - . . . .',
    'Gm 67 - 70 - 74 - 72 -','Dm 69 - - 65 64 65 62 -','Bb 62 - 65 69 70 - - .','A 73 - 69 - 64 - . .',
    'Dm 74 - - 69 . 65 64 -','F 60 - 65 - 69 - - .','Gm 70 69 67 - 65 - 62 -','A 64 - 61 - . . . .'
  ]},
  sora:{title:'風のゆりかご',bpm:86,beats:3,lead:'reed',bars:[
    'D 66 69 62 69 71 66','G 67 - - 66 62 -','Bm 66 - 69 71 - 74','A 76 - - 73 - -',
    'G 74 - 71 69 67 -','D 66 - 64 62 - -','Em 64 67 71 - 69 67','A 69 - - . . .',
    'Bm 71 73 74 - 78 -','G 79 - - 78 74 -','D 76 74 69 - 66 69','A 73 - - 76 - -',
    'G 74 - 71 - 67 69','DA 66 - - 64 - 62','Em 64 - 67 66 64 -','A 61 - - . . .',
    'D 66 69 62 69 71 66','G 67 - - 71 - 74','Bm 78 - 76 74 73 71','A 69 - - 64 - -',
    'G 67 - 66 64 - 62','DA 66 - - 69 - 66','A 64 - 61 64 - 69','D 62 - - - . .'
  ]},
  hoshimi:{title:'海を渡る切符',bpm:72,beats:4,lead:'glass',bars:[
    'Ab . . 72 - 75 - 77 79','Fm 80 - - 79 77 - 75 -','Db 72 - 68 - . 70 72 -','Eb 70 - - - . . . .',
    'Ab . 68 72 75 79 - 80 -','Cm 79 - 75 - 72 - - -','Bbf 73 - 77 80 82 - 80 -','Eb 79 - - - 75 - . .',
    'Fm 77 - 75 72 68 - 72 -','Db 73 - - 72 68 - 65 -','Ab 67 68 72 - . 75 79 -','Eb 82 - - 80 79 - 75 -',
    'Db 77 - 80 - 84 - 80 -','Cm 79 - 75 - 72 - 70 -','Bbf 68 - - 65 70 - 73 -','Eb 70 - - - . . . .'
  ]},
  night:{title:'午前零時の足音',bpm:63,beats:3,lead:'glass',bars:[
    'Am 76 - . 72 71 -','F 69 - - . . .','Dm . 65 69 - 72 -','Es 71 - - - . .',
    'Am 76 - 79 76 72 -','C 71 - 67 - . .','F 69 - - 72 - 76','E 80 - - . . .',
    'Dm 81 - - - 76 77','Am 76 - . 72 69 -','F 65 - - 69 71 72','C 67 - - . . .',
    'Dm 69 - 72 - 76 77','Am 76 - - 72 - -','Es 71 - . 69 - -','E 68 - - . . .'
  ]},
  free:{title:'壁の向こうの午後',bpm:56,beats:4,lead:'felt',bars:[
    'Dm 62 - - - . 65 69 -','Cs 67 - - - . . . .','Bb . . 65 - 64 - 62 -','As 64 - - - . . . .',
    'Gm 62 - 65 67 70 - - -','Fd 69 - - - 65 - . .','Cs . . 60 62 65 - 67 -','Dm 64 - - - . . . .',
    'Bb 70 - - - . 69 67 -','F 65 - - - 60 - - -','Gm . 62 65 - 69 - 70 -','As 69 - - - . . . .',
    'Dm 74 - . 72 69 - - -','Bb 65 - - - . . 62 -','Cs 67 - 65 - 64 - 60 -','As 62 - - - . . . .'
  ]}
};
export function score(id){
  const piece=pieces[id]??pieces.free, beat=60/piece.bpm, events=[];
  const put=(at,midi,length,level,voice,pan=0)=>events.push({at:at*beat,midi,duration:length*beat,level,voice,pan});
  piece.bars.forEach((bar,i)=>{
    const [name,...melody]=bar.split(' '), at=i*piece.beats, [bass,...chord]=chords[name];
    put(at,bass,piece.beats*.92,.14,'bass');
    if(id==='sora'){
      const pattern=i%2?[0,2,1,2,1]:[1,0,2,1,2];
      pattern.forEach((n,j)=>put(at+(j+1)/2,chord[n]+(j===2&&i%2?12:0),1.65,j%2?.047:.069,'harp',j%2?.38:-.4));
      if(i>=8&&i<16)put(at+1,bass+12,1.8,.07,'bass');
    }else if(id==='hoshimi'){
      [0,1,2,1,0,1,2].forEach((n,j)=>put(at+.5+j*.5+(j%2?0:.045),chord[n]+(j===6?12:0),1.7,.061,'felt',-.42+n*.32));
    }else{
      put(at+.5,chord[0],2.6,.065,'felt',-.38);
      put(at+1.5,chord[2],1.9,.055,id==='night'?'harp':'felt',.38);
      if(i%2)put(at+2,chord[1],1.6,.06,'felt',-.12);
    }
    if(i%8>=4||id!=='sora'){
      chord.forEach((m,n)=>put(at,m,piece.beats*1.23,.019,'strings',(n-1)*.58));
    }
    melody.forEach((m,j)=>{
      if(m==='-'||m==='.')return;
      let end=j+1;
      while(melody[end]==='-')end++;
      put(at+j/2,+m,piece.lead==='reed'?(end-j)*.48+.12:(end-j)*.5+1.48,
        (piece.lead==='reed'?.097:piece.lead==='glass'?.115:.15)*(j%2?.84:1),piece.lead,.08);
    });
  });
  return {title:piece.title,seconds:beat*piece.beats*piece.bars.length,events:events.sort((a,b)=>a.at-b.at)};
}

// Partial amplitudes and decay rates. Only the bells have inharmonic partials.
const colors={
  felt:[[1,1],[2,.29],[3,.14],[4,.08],[6,.03]],
  bass:[[1,.82],[2,.24],[3,.1]],
  strings:[[1,.63],[1.006,.43],[2,.24],[3,.15],[4,.06]],
  reed:[[1,.93],[2,.15],[3,.085],[4,.035]],
  harp:[[1,.94],[2,.36],[3,.19],[5,.082],[7,.03]],
  glass:[[1,.89],[2.004,.3],[3.01,.08],[4.13,.07],[5.45,.03]],
  bell:[[1,.9],[2.01,.33],[2.73,.15],[4.12,.09],[5.42,.05]]
};
export function tone(ctx,out,{midi,duration,voice,level,pan=0},start){
  const freq=440*Math.pow(2,(midi-69)/12);
  const stereo=ctx.createStereoPanner();stereo.pan.value=pan;stereo.connect(out);
  const bowed=voice==='strings'||voice==='reed'||voice==='bass';
  const attack=Math.min(duration*.3,({strings:.46,reed:.058,bass:.064,glass:.009})[voice]??.005);
  for(const [mul,gain] of colors[voice]){
    const osc=ctx.createOscillator(),env=ctx.createGain(),vol=gain*level;
    osc.frequency.value=freq*mul;
    if(voice==='reed'){
      osc.detune.setValueAtTime(-14,start);
      osc.detune.linearRampToValueAtTime(2,start+.08);
      osc.detune.linearRampToValueAtTime(-5,start+duration);
    }
    const span=bowed?duration:duration/Math.pow(mul,.34);
    env.gain.setValueAtTime(0,start);
    env.gain.linearRampToValueAtTime(vol,start+attack);
    if(bowed)env.gain.linearRampToValueAtTime(vol*.72,start+span*.68);
    env.gain.exponentialRampToValueAtTime(.00001,start+span);
    osc.connect(env).connect(stereo);osc.start(start);osc.stop(start+span+.01);
  }
}
export function room(ctx,destination){
  const input=ctx.createGain(),wet=ctx.createGain(),convolver=ctx.createConvolver();
  const tail=ctx.createBuffer(2,Math.round(ctx.sampleRate*1.9),ctx.sampleRate);
  let seed=8711;
  for(let c=0;c<2;c++){
    const channel=tail.getChannelData(c);
    for(let i=0;i<channel.length;i++){
      seed=seed*16807%2147483647;
      channel[i]=(seed/1073741824-1)*Math.exp(-i*4.6/ctx.sampleRate);
    }
  }
  convolver.buffer=tail;wet.gain.value=.28;
  input.connect(destination);
  input.connect(convolver).connect(wet).connect(destination);
  return input;
}
