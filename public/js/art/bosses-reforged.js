// Original detailed models with authored, connected animation rigs.
// See tools/boss-art/build.mjs for source, joints, complete pose cycles, and
// the conversion preserving each boss's pre-existing world size and AI scale.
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
