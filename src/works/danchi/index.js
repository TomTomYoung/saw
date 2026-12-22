import {Estate,restore,intro} from './engine.js';
import {attach} from './ui.js';
import {images,cover} from './art.js';
export const danchi={
  id:'danchi',name:'天窓の向こう',subtitle:'ひばり団地',category:'時間と目撃者',
  description:'天窓を破って落ちた女の人を、みんなが澪だと言った。その瞬間、澪の櫛は僕の耳に触れていた。',
  images,cover,map:'data/danchi.json',key:'saw.danchi.v1',customScene:true,Engine:Estate,restore,intro,attach
};
