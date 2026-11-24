// Six cursed slots, with one Phoenix-forged fate apiece. They share a name and
// base behaviour, but stable ids let each slot level and evolve independently.
export const COPPER_IDS = Object.freeze(['pqc1', 'pqc2', 'pqc3', 'pqc4', 'pqc5', 'pqc6']);
export const COPPER_EVOLUTIONS = Object.freeze([
  'copper_furnace', 'copper_crown', 'copper_return',
  'copper_hail', 'copper_arc', 'copper_foundry',
]);
export const GOOD_COPPER_ID = 'goodcopper';
// Keep the old private-stock id so existing item/source references stay valid.
export const HIGH_COPPER_ID = 'highcopper';
export const WHIP_ID = 'merchantwhip', WHIP_EVOLUTION = 'lionslash';
const IDS = new Set([GOOD_COPPER_ID, HIGH_COPPER_ID, ...COPPER_IDS, ...COPPER_EVOLUTIONS]);
export const isCopper = (value) => typeof value === 'string' ? IDS.has(value)
  : !!value && (!!value.copper || !!value.def?.copper || IDS.has(value.id) || IDS.has(value.baseId));
// Keep the merchant's own stock out of curse/unlock accounting, including after
// it morphs into a form also available to a cursed disc.
export const isCursedCopper = value => isCopper(value) &&
  (typeof value === 'string' ? value !== GOOD_COPPER_ID && value !== HIGH_COPPER_ID
    : value.baseId !== GOOD_COPPER_ID && value.id !== GOOD_COPPER_ID && value.id !== HIGH_COPPER_ID);

const forms = [
  ['Furnace Halo', 'copper_area', 'A circle of Phoenix heat melts every foe nearby.', { dmg: 24, tick: 0.5, eternal: 1 }],
  ['Copper Crown', 'copper_orbit', 'Three burning copper discs circle you and cut through the horde.', { dmg: 30, tick: 0.35, eternal: 1 }],
  ['Honest Return', 'copper_return', 'Great copper discs cut outward and return for a second payment.', { dmg: 32, dur: 3 }],
  // WB-12 (22 November 2026): Hail and Arc were duds (0.44 and 0.12 of the anchors beside Foundry
  // Burst's 1.40); they grow by the foes they reach, not by bigger blows.
  ['Copper Hail', 'copper_shoot', 'A rapid burst of piercing copper shots seeks the nearest foe.', { dmg: 30, cd: 0.48, pierce: 12 }],
  ["Merchant's Arc", 'copper_chain', 'Conductive copper arcs from the nearest foe through fourteen more.', { dmg: 90, cd: 0.6, chains: 14 }],
  ['Foundry Burst', 'copper_burst', 'Molten copper discs burst on impact, burning a wide circle.', { dmg: 28, blast: 1 }],
];

export const COPPER_WEAPONS = {};
for (let i = 0; i < COPPER_IDS.length; i++) {
  const [name, kind, desc, extra] = forms[i];
  COPPER_WEAPONS[COPPER_IDS[i]] = {
    name: 'Poor Quality Copper', icon: 'i_copper', kind: 'copper', copper: true, special: true, copperSlot: i + 1,
    desc: `Cursed copper disc ${i + 1}/6, thrown at the nearest foe. Only the Phoenix Heart can forge it anew.`,
    base: { dmg: 8, cd: 1.5, amount: 1, area: 1, speed: 1, pierce: 0, kb: 0.2 },
    levels: [
      { dmg: 2, text: 'Damage {+2}.' },
      { cd: -0.15, text: 'Throws {faster}.' },
      { dmg: 3, text: 'Damage {+3}.' },
      { speed: 0.2, text: 'Disc speed {+20%}.' },
      { dmg: 3, text: 'Damage {+3}.' },
      { pierce: 1, area: 0.2, text: 'Pierces {+1} foe, disc size {+20%}.' },
      { dmg: 3, cd: -0.15, text: 'Damage {+3}, throws {faster}.' },
    ],
    evo: { into: COPPER_EVOLUTIONS[i], with: 'phoenix', onlyPartner: true },
  };
  COPPER_WEAPONS[COPPER_EVOLUTIONS[i]] = {
    name, icon: 'i_' + COPPER_EVOLUTIONS[i], kind, desc, evolved: true, copper: true, special: true, copperSlot: i + 1,
    base: { dmg: 24, cd: 1.05, amount: 3, area: 1.5, speed: 1.4, pierce: 3, kb: 0.45, ...extra },
  };
}

COPPER_WEAPONS[GOOD_COPPER_ID] = {
  name: 'Medium Quality Copper', icon: 'i_mediumcopper', kind: 'copper',
  copper: true, goodCopper: true, special: true,
  desc: 'Discs seek the nearest foe, even in crypts. A whip seal breaks for 50% extra damage. Rank 8 + Phoenix Heart + a chest refines the discs.',
  // WB-11 (22 November 2026): a sidekick of its own, no longer the cursed disc's table.
  base: { dmg: 30, cd: 1.1, amount: 1, area: 1, speed: 1, pierce: 2, kb: 0.35 },
  levels: [
    { dmg: 5, text: 'Damage {+5}.' },
    { cd: -0.15, text: 'Throws {faster}.' },
    { dmg: 6, text: 'Damage {+6}.' },
    { speed: 0.2, text: 'Disc speed {+20%}.' },
    { dmg: 7, text: 'Damage {+7}.' },
    { pierce: 1, area: 0.2, text: 'Pierces {+1} foe, disc size {+20%}.' },
    { dmg: 8, cd: -0.15, text: 'Damage {+8}, throws {faster}.' },
  ],
  evo: { into: HIGH_COPPER_ID, with: 'phoenix', onlyPartner: true },
};

COPPER_WEAPONS[HIGH_COPPER_ID] = {
  name: 'High Quality Copper (not for sale)', icon: 'i_highcopper', kind: 'copper_shoot',
  copper: true, goodCopper: true, special: true, evolved: true,
  desc: 'Three fast, piercing discs from the private stock. The first to strike a whip seal breaks it for 50% extra damage.',
  base: { dmg: 85, cd: 0.7, amount: 3, area: 1.5, speed: 1.5, pierce: 4, kb: 0.5 },
};

COPPER_WEAPONS[WHIP_ID] = {
  name: 'Whip', icon: 'i_merchantwhip', kind: 'merchant_whip', special: true,
  desc: 'A long lash cracks foes and boxes, and a backlash the nearest foe on your other side. It seals one surviving foe for the next private copper disc. Rank 8 + Gauntlets of Might + a chest opens Phoenix Heart.',
  // WB-11 and HB-6 (22 November 2026): a signature's strength, rank 8 at 56 damage every 0.85 s;
  // it was 1.29 / 0.74 of the anchors and its evolution 0.62. The lash's width: merchant-whip.js.
  // Its backlash (23 November 2026) took level 1 to 2.65 and Lion's Lash to 3.06: 15 and 165 bring
  // them back under the band's top, level 8 unchanged.
  base: { dmg: 15, cd: 1.25, area: 1, kb: 0.7 },
  levels: [
    { dmg: 13, text: 'Damage {+13}.' },
    { cd: -0.2, text: 'Cracks {faster}.' },
    { area: 0.2, text: 'Reach {+20%}.' },
    { dmg: 12, text: 'Damage {+12}.' },
    { cd: -0.2, text: 'Cracks {faster}.' },
    { area: 0.2, text: 'Reach {+20%}.' },
    { dmg: 16, text: 'Damage {+16}.' },
  ],
  evo: { into: WHIP_EVOLUTION, with: 'might' },
};
COPPER_WEAPONS[WHIP_EVOLUTION] = {
  name: "Lion's Lash", icon: 'i_lionslash', kind: 'merchant_whip', special: true, evolved: true,
  desc: 'A longer, copper-studded lash tears through foes and seals one survivor for a copper disc. Phoenix Heart can now be offered.',
  base: { dmg: 165, cd: 0.7, area: 1.6, kb: 1.2 },
};
