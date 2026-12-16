// The village's people, buildings and fittings join the props table
// (art/props.js PROP_ART) so they are built with the rest of the world.
import { CAMP_ART } from './village/camp.js';
import { v_canopy, v_flowers } from './village/market.js';
import { v_nanni } from './village/nanni.js';
import { v_kessa } from './village/kessa.js';
import { i_kessa } from './village/kessa-face.js';
import { v_stall } from './village/stall.js';
import { v_table } from './village/table.js';
import { v_tavern } from './village/tavern.js';
import { v_lodge } from './village/lodge.js';
import { v_cottage, v_cottage_east } from './village/cottage.js';
import { v_chest } from './village/chest.js';
import { v_hearth } from './village/hearth.js';
import { v_well } from './village/well.js';
import { v_gate, v_gateLeaf, v_gateTower, v_gatePier } from './village/gate.js';
import { v_fence } from './village/fence.js';
import { v_amberTree, v_hedge, v_lamp, v_bench, v_cart, v_cask } from './village/gardens.js';

export const VILLAGE_ART = {
  ...CAMP_ART,
  v_canopy, v_flowers, v_nanni, v_kessa, i_kessa, v_stall, v_table,
  v_tavern, v_lodge, v_cottage, v_cottage_east, v_chest, v_well, v_gate, v_gateLeaf, v_gateTower, v_gatePier, v_fence,
  v_amberTree, v_hedge, v_lamp, v_bench, v_cart, v_cask, v_hearth,
};
