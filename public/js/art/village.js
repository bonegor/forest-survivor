// The village's own art (game/village.js, ui/village.js): its people, buildings and fittings, one
// sprite a file under art/village/, each drawn in code by its own artist. Spread into the props'
// table (art/props.js PROP_ART), so the sprites are built with the rest and no new art table is
// needed. Everything else the village shows (the heroes, trees, lanterns, the campfire, the chest)
// is the game's art as it is.
import { v_canopy, v_flowers } from './village/market.js';
import { v_nanni } from './village/nanni.js';
import { v_kessa } from './village/kessa.js';
import { i_kessa } from './village/kessa-face.js';
import { v_stall } from './village/stall.js';
import { v_table } from './village/table.js';
import { v_tavern } from './village/tavern.js';
import { v_lodge } from './village/lodge.js';
import { v_cottage } from './village/cottage.js';
import { v_well } from './village/well.js';
import { v_gate } from './village/gate.js';
import { v_fence } from './village/fence.js';

export const VILLAGE_ART = { v_canopy, v_flowers, v_nanni, v_kessa, i_kessa, v_stall, v_table, v_tavern, v_lodge, v_cottage, v_well, v_gate, v_fence };
