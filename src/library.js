import {danchi as originalDanchi} from './works/danchi/index.js';
import {works,validateWorks} from './works/index.js';

validateWorks(works);
const selected=new URLSearchParams(location.search).get('case')??document.body.dataset.startWork;
export const activeWork=selected==='danchi-v1'?originalDanchi:works.find(w=>w.id===selected);
const art={
  moon:'<rect width="600" height="340" fill="#142b37"/><circle cx="410" cy="106" r="62" fill="#ffe6a7"/><circle cx="437" cy="87" r="58" fill="#142b37"/><path d="M0 210h90v-40h85v86h40v-96h64v78h69v-39h80v-24h108v48h64v117H0" fill="#31505b"/><path d="M0 245H600M0 275H600" stroke="#e8ad5b" stroke-dasharray="12 19 15 37" stroke-width="9"/><path d="M0 309H600M10 0V340M269 0V340M590 0V340" stroke="#0a171e" stroke-width="23"/><path d="M0 250L158 211 290 340H0" fill="#182327"/><g transform="translate(43 195) rotate(-12)"><rect width="160" height="91" rx="4" fill="#e1d4b7"/><rect x="8" y="9" width="44" height="59" fill="#a78c6a"/><path stroke="#705843" stroke-width="5" d="M64 20H150M64 39H124M64 58H136"/><circle cx="130" cy="68" r="15" fill="none" stroke="#b2432c" stroke-width="4"/></g>',
  hall:'<rect width="600" height="340" fill="#152327"/><path d="M0 0L252 127H348L600 0M0 340L252 213H348L600 340" fill="#344442"/><path d="M0 0L252 127V213L0 340M600 0L348 127V213L600 340" fill="#506058"/><path d="M268 137H332V213H268Z" fill="#e6a45d"/><path d="M270 139H305V213H270Z" fill="#443c2e"/><path d="M308 213L489 340H379L295 213" fill="#d2b574" opacity=".65"/><path d="M192 17H408L365 62H235ZM260 92H340L322 108H278Z" fill="#ecdfae"/><path d="M12 11L92 60V294L12 334ZM150 90L194 112V240L150 265ZM565 26L498 60V290L565 322ZM427 102L392 119V236L427 254Z" fill="#192c2b"/><path d="M110 118L143 129V171H110Z" fill="#f0cf86"/><circle cx="124" cy="146" r="6" fill="#a73e18"/>'
};
function tag(parent,kind,text,cls){
  const el=document.createElement(kind);
  el.textContent=text||'';if(cls)el.className=cls;parent.append(el);return el;
}
export function library(){
  document.title='SAW ｜ 作品を選ぶ';
  const shelf=document.getElementById('library');
  shelf.hidden=false;
  document.body.classList.add('browsing');
  const display=()=>{
    const grid=shelf.querySelector('.shelf');grid.replaceChildren();
    for(const [n,work] of works.entries()){
      const link=tag(grid,'a');link.href='?case='+work.id;link.dataset.work=work.id;
      const poster=tag(link,'div','','poster');
      poster.innerHTML=work.cover?.() || '<svg viewBox="0 0 600 340" aria-hidden="true">'+(art[work.motif]||art.hall)+'</svg>';
      tag(poster,'span',String(n+1).padStart(2,'0'));
      const info=tag(link,'div','','info');
      tag(info,'small',work.category+'　／　'+work.subtitle);
      tag(info,'h2',work.name);tag(info,'p',work.description);
      let save=null;
      try {save=JSON.parse(localStorage.getItem(work.key));}catch{}
      const has=save?.version===1&&!!save?.location&&!!save?.flags;
      const status=tag(info,'div','','play-work');
      tag(status,'span',has?(save.flags.finished?'結末を見る':'続きから'):'はじめる');
      tag(status,'b','→');
    }
  };
  display();
  window.addEventListener('pageshow',display);
}
