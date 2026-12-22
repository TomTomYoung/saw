import {StationEngine,restore,intro} from './station.js';
import {attach} from './ui.js';
import {cover} from './art.js';
export const hoshimi={
  id:'hoshimi',name:'向こうの改札',category:'短編脱出',subtitle:'星見鉄道',cover,
  description:'閉ざされたホームと、日付が変わるたびに戻る時計。祖父のカメラを手に、線路の向こうに見える町へ帰ろう。',
  key:'saw.hoshimi.v1',map:'data/hoshimi.json',customScene:true,Engine:StationEngine,restore,attach,intro
};
