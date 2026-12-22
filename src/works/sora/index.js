import {SkyEngine,restore,intro} from './engine.js';
import {attach} from './ui.js';
import {images,cover} from './art.js';

export const sora={
  id:'sora',name:'雲海の子守唄',category:'天体観測と謎解き',subtitle:'空鯨の島',cover,images,
  description:'昼は雲に潜り、夜は星に紛れる空鯨。桟橋に取り残された仔のため、望遠鏡で母親を捜す。',
  map:'data/sora.json',key:'saw.sora.v2',customScene:true,Engine:SkyEngine,restore,attach,intro
};
