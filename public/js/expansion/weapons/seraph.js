const id = 'seraph_sunwing_edge';

export default {
  id,
  weapon: {
    name: 'Sunwing Edge', icon: 'i_seraph_sunwing_edge', kind: id, directional: true,
    desc: 'Cleave toward the nearest foe, ahead first, and send two golden wings sweeping out to the flanks. Each foe can be cut once per swing; foes it kills do not count against its limit.',
    base: { dmg: 38, cd: 0.67, amount: 1, area: 1, speed: 1, kb: 0.8, wing: 0.62, spread: 1 },
    levels: [
      { dmg: 19, text: 'Damage {+19}.' },
      { area: 0.12, text: 'Sword and wings reach {+12%} farther.' },
      { amount: 1, spread: 0.15, text: 'Wings spread {15%} wider. Each swing can cut {1} more foe.' },
      { cd: -0.12, text: 'Swing {faster}.' },
      { dmg: 23, speed: 0.12, text: 'Damage {+23}. Wings sweep {12%} faster.' },
      { area: 0.15, amount: 1, spread: 0.15, text: 'Reach {+15%}, wings spread {wider}. {+1} foe per swing.' },
      { dmg: 26, wing: 0.06, text: 'Damage {+26}. Wings deal {68%} sword damage.' },
    ],
    evo: { into: 'seraph_aureole_sundering', with: 'area' },
  },
  evolution: {
    name: 'Aureole Sundering', icon: 'i_seraph_aureole_sundering', kind: id, directional: true, evolved: true,
    desc: 'A greater cleave splits into wider, faster wings of light that cut more foes.',
    base: { dmg: 245, cd: 0.46, amount: 6, area: 1.55, speed: 1.3, kb: 0.95, wing: 0.75, spread: 1.4 },
  },
};
