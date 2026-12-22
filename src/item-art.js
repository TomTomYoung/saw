const shapes={
  bell:'<g fill="#e2a454" stroke="#ffe4a1" stroke-width="3"><circle cx="40" cy="12" r="7" fill="none"/><path d="M14 51Q24 43 24 32A16 16 0 0 1 56 32Q56 43 66 51Z"/><path d="M31 57Q40 72 49 57Z"/></g>',
  can:'<g stroke="#d7efde" stroke-width="4" fill="none"><circle cx="34" cy="27" r="17"/><path d="M46 48L68 23M61 18L73 27"/><path fill="#579584" d="M14 31H52L49 63H18Z"/></g>',
  case:'<rect x="8" y="13" width="64" height="48" rx="7" stroke="#e0ddd2" fill="#789394" stroke-width="3"/><rect x="14" y="19" width="52" height="35" fill="#162c36"/><circle cx="47" cy="36" r="13" fill="#e6cd92"/><path d="M47 25V37L55 41M25 26V44" stroke="#4495b6" stroke-width="5"/>',
  mist:'<path d="M31 13H49V24L55 31V61H25V31L31 24Z" fill="#396978" stroke="#d3edee" stroke-width="2"/><path fill="#81e6f3" d="M28 38Q35 34 40 39T52 38V58H28Z"/><rect x="28" y="8" width="24" height="10" rx="2" fill="#ead8ac"/><path d="M35 27L32 34V53" stroke="#fff" stroke-width="3" fill="none"/>',
  watch:'<rect x="28" y="3" width="24" height="66" fill="#9c6c4b"/><circle cx="40" cy="36" r="23" fill="#f6dfae" stroke="#bf974d" stroke-width="4"/><path stroke="#233647" stroke-width="3" fill="none" d="M40 17V36L55 40"/>',
  portrait:'<rect x="14" y="6" width="52" height="60" fill="#f7ebc8"/><path fill="#354758" d="M22 56Q21 46 30 44L31 39Q18 14 42 13Q57 13 54 39L45 44L55 56Z"/><path d="M43 33A7 7 0 1 0 51 42Q42 42 43 33" fill="#f8f5db"/>',
  shell:'<path d="M27 60L7 36Q2 24 15 22Q13 11 26 14Q31 4 40 12Q50 4 55 14Q68 11 66 22Q79 24 73 36L53 60Z" fill="#f8dab1" stroke="#c99356" stroke-width="2"/><path d="M15 23L34 57L27 15M40 12V56M55 15L46 57L66 23" fill="none" stroke="#cb8055" stroke-width="3"/><path d="M28 60Q40 43 52 60L55 65H25Z" fill="#8ebfbb"/>',
  stars:'<path d="M7 35L24 12L39 41L56 28L73 56" stroke="#becbd3" stroke-width="2" fill="none"/><circle cx="7" cy="35" r="5" fill="#ffd779"/><circle cx="24" cy="12" r="4" fill="#fff"/><circle cx="39" cy="41" r="4" fill="#fff"/><circle cx="56" cy="28" r="4" fill="#fff"/><circle cx="73" cy="56" r="5" fill="#ffd779"/>',
  rose:'<circle cx="40" cy="36" r="28" fill="#2d6473" stroke="#d89e4d" stroke-width="4"/><path fill="#ffe4a2" d="M40 5L46 30L70 36L46 42L40 67L34 42L10 36L34 30Z"/><circle cx="40" cy="36" r="5" fill="#994b1f"/>',
  disc:'<circle cx="40" cy="36" r="31" fill="#102535" stroke="#f2b96d" stroke-width="2"/><circle cx="40" cy="36" r="23" fill="none" stroke="#477780" stroke-width="7"/><circle cx="40" cy="36" r="12" fill="#d89048"/><circle cx="40" cy="36" r="4" fill="#151f2a"/>',
  camera:'<rect x="9" y="21" width="62" height="40" rx="5" fill="#263039" stroke="#b9aa8c" stroke-width="2"/><path d="M10 30V21H24L28 14H48L54 21H70V30" fill="#d1bf99"/><path d="M15 17h8v4h-8zM56 24h9v4h-9z" fill="#766045"/><circle cx="39" cy="41" r="17" fill="#26323c" stroke="#d6bf91" stroke-width="3"/><circle cx="39" cy="41" r="11" fill="#10202a" stroke="#607884" stroke-width="2"/><circle cx="36" cy="37" r="4" fill="#9fc3c3"/><circle cx="62" cy="35" r="2" fill="#d49355"/>',
  torch:'<g transform="rotate(-36 40 38)"><path d="M9 29H44L56 22H70V54H56L44 47H9Z" fill="#9ca9a2"/><path d="M9 40H44L56 44H70V54H56L44 47H9" fill="#596665"/><path d="M12 28V48M18 28V48M40 28V48M58 22V54" stroke="#38474a" stroke-width="3"/><rect x="26" y="31" width="10" height="5" rx="2" fill="#c65833"/><ellipse cx="70" cy="38" rx="5" ry="16" fill="#ffeeac"/></g>',
  photo:'<g transform="rotate(-9 40 38)"><path fill="#eee2c2" d="M8 14H72V61H8Z"/><path fill="#b0956b" d="M12 18H68V52H12Z"/><circle cx="55" cy="27" r="6" fill="#ffe8ad"/><path fill="#5a5549" d="M12 42L29 23 48 43 60 33 68 44V52H12Z"/><path d="M12 46H68" stroke="#dbc195" stroke-width="2"/></g>',
  badge:'<g transform="rotate(-7 40 36)"><rect x="8" y="16" width="64" height="42" rx="3" fill="#e5d8b9"/><path d="M8 16H72V23H8Z" fill="#789490"/><path d="M14 27H32V51H14Z" fill="#ae9676"/><path d="M37 30H65M37 37H56M37 44H58" stroke="#635948" stroke-width="3"/><circle cx="61" cy="48" r="7" fill="none" stroke="#bc5035" stroke-width="2"/></g>',
  ledger:'<path fill="#9d5938" d="M7 19Q23 14 40 19Q57 14 73 19V60Q57 56 40 61Q23 56 7 60Z"/><path fill="#e6c894" d="M9 16Q24 11 40 16Q56 11 71 16V55Q56 51 40 56Q24 51 9 55Z"/><path d="M40 16V56M14 25H35M14 33H35M14 41H33M45 25H65M45 33H65M45 41H65" stroke="#936c4b" stroke-width="2"/><circle cx="58" cy="46" r="5" fill="none" stroke="#b13e28" stroke-width="2"/>',
  schedule:'<rect x="13" y="12" width="54" height="48" rx="2" fill="#295e5a" stroke="#daca9a" stroke-width="2"/><path d="M18 25H62M18 35H62M18 45H62M37 26V54" stroke="#eddfb0" stroke-width="2"/>',
  mask:'<path fill="#c9a46b" fill-rule="evenodd" d="M17 9H53L64 20V63H17ZM21 34H32V45H21ZM35 48H46V59H35ZM49 20H60V31H49Z"/>',
  sheet:'<path fill="#ece2c6" d="M17 9H53L64 20V63H17Z"/><path fill="none" stroke="#7a7f76" d="M21 20H59V58H21ZM34 20V58M47 20V58M21 33H59M21 46H59"/>',
  slip:'<g transform="rotate(9 40 36)"><path d="M19 7H61V65H19Z" fill="#ecdfba"/><path d="M25 16H54M25 22H46M25 53H54M25 58H54" stroke="#987b58" stroke-width="2"/><circle cx="40" cy="37" r="12" fill="none" stroke="#b54b34" stroke-width="2"/></g>'
};
function key(square){
  return '<g transform="rotate(-40 40 36)"><path d="M23 36H70V46H61V36M52 36V44" fill="none" stroke="#f4c671" stroke-width="7"/><circle cx="19" cy="36" r="12" fill="#19262d" stroke="#ddab54" stroke-width="6"/><path d="M30 34H71" stroke="#fff0bf" stroke-width="2"/>'+
    (square?'<rect x="60" y="27" width="13" height="18" fill="#efc674"/>':'<rect x="10" y="16" width="21" height="10" rx="2" fill="#538fa6"/>')+'</g>';
}
export function icon(i){
  const body=['key','square'].includes(i.icon)?key(i.icon==='square'):Object.hasOwn(shapes,i.icon)?shapes[i.icon]:shapes.sheet;
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 80 72');svg.setAttribute('aria-hidden','true');svg.innerHTML=body;
  if(i.icon==='slip') {
    const t=document.createElementNS(svg.namespaceURI,'text');t.setAttribute('x',40);t.setAttribute('y',43);
    t.setAttribute('text-anchor','middle');t.setAttribute('fill','#913a2e');t.textContent=i.mark;svg.append(t);
  }
  return svg;
}
export function paper({matrix,windows,title}){
  const kind=windows?(matrix?'overlay':'mask'):'sheet';
  const plate=document.createElement('div');plate.className='plate '+kind;
  const label=document.createElement('strong');label.textContent=title;plate.append(label);
  for(let row=0;row<3;row++)for(let col=0;col<3;col++){
    const cell=document.createElement('span');
    if(kind==='sheet'||windows[col]===row){
      cell.textContent=kind==='mask'?'':matrix[row][col];
      if(kind!=='sheet')cell.className='window';
      if(kind==='mask')cell.setAttribute('aria-label',(row+1)+'行'+(col+1)+'列の穴');
    }
    plate.append(cell);
  }
  return plate;
}
