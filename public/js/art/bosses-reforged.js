// tools/boss-guild/build.mjs paints native pixel costumes over the joined
// animation rigs in tools/boss-art/build.mjs. World size and AI scale stay fixed.
import butcher from '../../assets/art/bosses-reforged/butcher.js';
import lich from '../../assets/art/bosses-reforged/lich.js';
import pharaoh from '../../assets/art/bosses-reforged/pharaoh.js';
import frostgiant from '../../assets/art/bosses-reforged/frostgiant.js';
import thornqueen from '../../assets/art/bosses-reforged/thornqueen.js';
import pitlord from '../../assets/art/bosses-reforged/pitlord.js';
import { deltaBuffers } from './baked.js';

export const REFORGED_BOSS_ART={};
for(const[id,data]of Object.entries({butcher,lich,pharaoh,frostgiant,thornqueen,pitlord})){
  REFORGED_BOSS_ART[id]=reforgedBossDef(data);
}

export function reforgedBossDef(data){
  const {frames,palette,delta16,...meta}=data;let buffers;
  return {...meta,gen:()=>buffers??=deltaBuffers(data),outline:false};
}
