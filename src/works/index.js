import {danchi} from './danchi/index.js';
import {sora} from './sora/index.js';
import {BuildingEngine,buildFree} from './building.js';
// Register each work once. A plain JSON world needs no JS adapter.
import {nightWorld, NIGHT_KEY, validateNightState, intro} from '../core/night.js';
import {attachNight} from '../night-ui.js';
import {hoshimi} from './hoshimi/index.js';

export const works = [
  danchi,
  sora,
  hoshimi,
  {id:'night', name:'最後の当直', category:'短編脱出', motif:'moon', subtitle:'旧館・夜間勤務',
    description:'取り壊し前夜の旧館。最後の当直に来た私の机に、二十年前に亡くなった母の名札が置いてあった。',
    map:'data/building.json', key:NIGHT_KEY, build:nightWorld, intro, restore:validateNightState, attach:attachNight},
  {id:'free', related:'night', name:'旧館探索', category:'自由探索', motif:'hall', subtitle:'旧館・第一層',
    description:'入口の掲示板には、夜間の鍵の貸出についての貼り紙がある。古い懐中電灯を手に、静かな館内を歩く。',
    map:'data/building.json', key:'saw.escape.v1',Engine:BuildingEngine,build:buildFree}
];
export function validateWorks(list) {
  for(const field of ['id','key']) {
    if(new Set(list.map(w=>w[field])).size!==list.length) throw Error('作品の設定が重複しています。'+field);
  }
  for(const w of list) {
    if(!/^[a-z][a-z0-9_-]*$/.test(w.id)||!w.key||!w.name||!w.map) throw Error('不完全な作品設定です。');
  }
}
