export const MARKSMAN_WEAPON = 'marksman_splitpin';

export default {
  id: MARKSMAN_WEAPON,
  weapon: {
    name: 'Splitpin Crossbow', icon: 'i_marksman_splitpin', kind: MARKSMAN_WEAPON,
    desc: 'A heavy bolt stops on impact and sheds two piercing splinters across its path. Foes a splinter kills do not count against its pierce.',
    base: { dmg: 41, cd: 0.81, amount: 1, area: 1, speed: 1, pierce: 2, kb: 0.8 },
    levels: [
      { dmg: 13, text: 'Damage {+13}.' },
      { area: 0.15, text: 'Splinter travel {+15%}.' },
      { amount: 1, text: '{+2} splinters.' },
      { dmg: 17, text: 'Damage {+17}.' },
      { cd: -0.15, text: 'Reload {0.15s} faster.' },
      { pierce: 1, speed: 0.2, text: 'Splinters pierce {+1} foe; all shots fly {+20%} faster.' },
      { dmg: 22, text: 'Damage {+22}.' },
    ],
    evo: { into: 'marksman_splinterline', with: 'projspeed' },
  },
  evolution: {
    name: 'Splinterline', icon: 'i_marksman_splinterline', kind: MARKSMAN_WEAPON, evolved: true,
    desc: 'Releases six piercing splinters in a wider pattern. Echo adds pairs, up to eight splinters.',
    base: { dmg: 231, cd: 0.54, amount: 3, area: 1.35, speed: 1.25, pierce: 4, kb: 1 },
  },
};
