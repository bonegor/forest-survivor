export const BOLTGUARD_WEAPON = 'boltguard_ratchet';

export default {
  id: BOLTGUARD_WEAPON,
  weapon: {
    name: 'Ratchet Crossbow', icon: 'i_boltguard_ratchet', kind: BOLTGUARD_WEAPON,
    desc: 'Bolts at the nearest foe and at the nearest on your other side. Piercing ordinary foes cranks a bolt, adding 12% damage to later impacts; foes it kills do not count against its pierce. Stops on a strong foe.',
    base: { dmg: 23, cd: 0.7, area: 1.3, speed: 1, dur: 1, pierce: 2, kb: 0.7, crank: 0.12, crankCap: 0.36 },
    levels: [
      { dmg: 10, text: 'Damage {+10}.' },
      { pierce: 1, area: 0.28, text: 'Pierce {+1} foe. Bolts are {wider}.' },
      { speed: 0.15, text: 'Bolts fly {+15%} faster.' },
      { dmg: 17, text: 'Damage {+17}.' },
      { crank: 0.03, crankCap: 0.09, text: 'Crank {+15%} per pierce, up to {+45%}.' },
      { cd: -0.12, pierce: 1, area: 0.28, text: 'Reload {0.12s} faster; pierce {+1} foe with a {wider} bolt.' },
      { dmg: 21, text: 'Damage {+21}.' },
    ],
    evo: { into: 'boltguard_bastion_crank', with: 'hunter' },
  },
  evolution: {
    name: 'Bastion Crank', icon: 'i_boltguard_bastion_crank', kind: BOLTGUARD_WEAPON, evolved: true,
    desc: 'The heavy bolt cranks 18% per ordinary foe, up to 54%. Extra projectiles add penetration, up to eight impacts.',
    base: { dmg: 167, cd: 0.47, area: 1.95, speed: 1.28, dur: 1.1, pierce: 5, kb: 0.85, crank: 0.18, crankCap: 0.54 },
  },
};
