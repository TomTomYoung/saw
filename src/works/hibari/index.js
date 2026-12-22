import {Week,restore} from './engine.js';
import {build} from './plan.js';
import {images,cover} from './art.js';
import {intro} from '../danchi/engine.js';
import {attach} from './ui.js';
export const danchi={
  id:'danchi',name:'天窓の向こう',subtitle:'ひばり団地',category:'七日間の群像劇',
  description:'朝刊の配達員が、誰もいないエレベーターに頭を下げた。あの朝、かごの中にいたのは僕だけだろうか。',
  images,cover,map:'data/danchi.json',build,key:'saw.danchi.v2',customScene:true,Engine:Week,restore,intro,attach
};
