import {SkyEngine,restore,intro} from './engine.js';
import {attach} from './ui.js';
import {images,cover} from './art.js';

export const sora={
  id:'sora',name:'雲海の子守唄',category:'音の謎解き',subtitle:'空鯨の島',cover,images,
  description:'空を泳ぐ仔クジラが、嵐のあとに一頭だけ残った。風を集め、鐘の音で雲の向こうの母親を呼ぼう。',
  map:'data/sora.json',key:'saw.sora.v1',customScene:true,Engine:SkyEngine,restore,attach,intro
};
