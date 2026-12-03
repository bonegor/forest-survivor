const id = 'sentinel_watchblade';
export function watchbladeBashReady(weapon) {
  return weapon.def.kind === id && (weapon.watchbladeCuts || 0) >= (weapon.evolved ? 1 : 2);
}

export default {
  id,
  weapon: {
    name: 'Watchblade', icon: 'i_sentinel_watchblade', kind: id, directional: true,
    desc: 'Face the horde. Cuts carry through kills. Land two cuts to drive a longer shield bash through the next rank and stagger ordinary foes.',
    base: { dmg: 100, cd: 0.9, amount: 2, area: 1, kb: 0.8, dur: 0.4 },
    levels: [
      { dmg: 32, text: 'Damage {+32}.' },
      { amount: 1, text: 'Cut {1} more foe.' },
      { area: 0.2, text: 'Reach {+20%}.' },
      { cd: -0.24, text: 'Strike {faster}.' },
      { dur: 0.16, dmg: 40, text: 'Stagger lasts {0.16s} longer. Damage {+40}.' },
      { amount: 1, area: 0.2, text: 'Hit {1} more foe. Reach {+20%}.' },
      { dmg: 66, text: 'Damage {+66}.' },
    ],
    evo: { into: 'sentinel_last_bastion', with: 'armor' },
  },
  evolution: {
    name: 'Last Bastion', icon: 'i_sentinel_last_bastion', kind: id, directional: true, evolved: true,
    desc: 'Each connected cut readies a long shield bash. It carries through kills and holds ordinary foes longer.',
    base: { dmg: 490, cd: 0.46, amount: 8, area: 1.85, kb: 1.1, dur: 0.75 },
  },
};
