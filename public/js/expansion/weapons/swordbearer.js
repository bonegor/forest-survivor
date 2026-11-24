const id = 'swordbearer_marchsteel';

export default {
  id,
  weapon: {
    name: 'Marchsteel Greatsword', icon: 'i_swordbearer_marchsteel', kind: id, directional: true,
    desc: 'March to build momentum. A cut along your stride, or at the nearest foe, spends it to reach farther and hit more foes, and a backswing cuts the nearest foe on your other side. The outer edge strikes hardest. Foes it kills do not count against its limit.',
    // width: half the lane's breadth, 18 since the second balance round (23 November 2026; 14, and
    // Roadbreaker's 19, held to 20 by MAX_WIDTH, now 23): the slimelets of the Bog Slimes he cut
    // piled up at his sides.
    base: { dmg: 36, cd: 0.66, amount: 2, area: 1, kb: 0.85, stride: 1, chargeReach: 0.42, edge: 0.22, width: 18 },
    levels: [
      { dmg: 13, text: 'Damage {+13}.' },
      { stride: 0.12, text: 'Build momentum {12% faster}.' },
      { amount: 1, area: 0.1, width: 2, text: 'A {wider} cut that hits {1} more foe. Reach {+10%}.' },
      { cd: -0.12, text: 'Cuts {faster}.' },
      { dmg: 15, chargeReach: 0.05, text: 'Damage {+15}. Charged cut reaches {farther}.' },
      { amount: 1, stride: 0.13, width: 2, text: 'A {wider} cut that hits {1} more foe. Build momentum {faster}.' },
      { dmg: 17, edge: 0.08, text: 'Damage {+17}. The charged edge hits {harder}.' },
    ],
    evo: { into: 'swordbearer_roadbreaker', with: 'movespeed' },
  },
  evolution: {
    name: 'Roadbreaker', icon: 'i_swordbearer_roadbreaker', kind: id, evolved: true, directional: true,
    desc: 'Build momentum sooner. Its wider, longer charged cut carries a stronger outer edge through the horde.',
    base: { dmg: 154, cd: 0.43, amount: 7, area: 1.38, kb: 1.1, stride: 1.45, chargeReach: 0.59, edge: 0.37, width: 23 },
  },
};
