// Coordinates are native texels, relative to the planted sole. The far
// flight feathers, near shield, and sword occupy separate silhouette bands.
const palette = {
  K: '292634', D: '394355', M: '67788b', S: 'a1b1bd', I: 'dae2df',
  V: '4a414f', v: '766279', c: 'a49bad', p: 'cfc4c9', w: 'eae5da', W: 'fff5d8',
  b: '503441', h: '8d4e42', a: 'c58054', t: 'b47c69', s:'935e54', f: 'dfa688', F: 'f4c6a3',
  g: '87643f', G: 'c39a59', L: 'e9c887', r: '854658', R: 'bd6970',
  n: '344961', e: '46718e', E: '7898ab',
};

// A swept copper braid, narrow circlet and an uncovered three-quarter face.
const head = {
  at: [-5,-31],
  rows: [
    '....bhhb',
    '...bhhaahb',
    '..bhaLLahb',
    '.bhaGaLLgb',
    '.bhGhgtffF',
    '.bahhtffFK',
    '.bagbtsKfK',
    'bhahstffFFK',
    'bGahhtfFFK',
    '.hb.baffK',
    '..b..btfK',
    '......tg',
  ],
};
const torso = {
  at: [-6,-21],
  rows: [
    '....KggLb',
    '..KKgLLgGD',
    '.KSSGLGSIIG',
    'KMSIILGISISK',
    'KMSISLLSISDK',
    '.KDMSSLSSDK',
    '..KDMGLLMDK',
    '..KgGGgGgDK',
    '..KnEeLLegK',
    '.KnrRRReenDK',
    '.KSrRRGIISgK',
    'KSMrRRGISMgDK',
    'KSMrRrgSISMDK',
    'KDGK.rRgIMDK',
    '.KK..rRgGKDK',
    '......nK..K',
  ],
};

// The far wing is seen edge-on above the shoulder. The nearer wing sweeps
// back in a long curve with open air between three overlapping primaries.
const nearWing = {
  at: [-22,-28], hinge: [17,12], fold: 2, spread: 9, fallFold: -76,
  rows: [
    '...........Vvv',
    '.........Vcpwpcv',
    '........VpcWWwppcv',
    '.......VcpWWWwwppcv',
    '......VcpwWWWWwwppcv',
    '.....VcpwwwWWWWwwppcv',
    '....VcpwwwppwwwWWwpcv',
    '...VcpwwwpccppwwWwpcv',
    '..VcpwwwpccppwwwwppcV',
    '.VcpwwwpccppwwwwwpcvV',
    'Vcppwwpcvcppwwwwppcv',
    'VpppccvV.cppwwwppccv',
    'VcccvV..Vcppwwppccv',
    'vV.....Vcppwwppccv',
    '......Vcppwppcccv',
    '.....Vcppppcccv',
    '....Vvcccccv',
    '....vvVV',
  ],
};
const farWing = {
  at: [-12,-32], hinge: [8,15], fold: -4, spread: 7, fallFold: 40, openLength: 1.07,
  rows: [
    '.....Vv',
    '.....vcv',
    '.....vpcV',
    '.....vpcv',
    '.....vcpcv',
    '....Vvppcv',
    '....Vcppcv',
    '...Vvcppcv',
    '...vcpvccv',
    '..VcppvccV',
    '..VppcvvcV',
    '.VcpcvvvcV',
    '.VccvvvcV',
    'VvcvvvcV',
    'VvvVvvv',
    '.VV',
  ],
};
const arm = {
  axis: 2, elbow: 5, wrist: 9,
  rows: ['.KSLK', 'KSIISg', 'KMSIMK', '.KSMgK', '.KMDK', '.KEMK', '.gISK', '.KSMK', '.gLGK', '.bffh', '.bftb', '..hb'],
};
const leg = {
  axis: 2, knee: 4, ankle: 8,
  rows: ['.KDMK', '.KDMMD', '.KSSMD', '.KMSMK', '.gLSMK', '.KISMK', '.KSMgK', '.KMDK', '.KDbK', '.bhhK', '.bhahK', '.KKbbbK'],
};
const farLeg = {
  axis: 2, knee: 4, ankle: 8,
  rows: ['.KDDK', '.KDMD', '.KDMD', '.KDDMK', '.gMgDK', '.KMMgK', '.KDMgK', '.KDDK', '.KDbK', '.KbhK', '.KbhhK', '.KKbbbK'],
};
// Paint the edge along a straight native row. The grip supplies the raised
// guard angle, so the steel is rasterized just once as the wrist turns.
const sword = {
  grip: [3, 3], mountAngle: -55, restAngle: 55, restSquash: .9,
  rows: [
    '......GL',
    '.....LG',
    '.L...GIIIIIIIIIIIIIS',
    'GLahtGISSSSSSSSSSSSSI',
    '.gghhGMMMMMMMMMMMMMS',
    '.....gGDDDDDDD',
    '......gL',
  ],
};
const shield = {
  grip: [7,4], restAngle: -67, restSquash: .66,
  rows: [
    '..gGLLLGg',
    '.gLIIEEEGg',
    'gGEeeeeenG',
    'GLEneLennnG',
    'GEEwLLwennG',
    '.GELWLennG',
    '.GewLwennG',
    '.GeenLennG',
    '..GneLeeg',
    '..Gneeeng',
    '...Gneeg',
    '....Gng',
    '.....g',
  ],
};
// The playable cut starts at .5. She reaches out above the shield and
// clears the opponent with a descending edge. The elbow draws in before
// she turns the shortened, end-on blade back into her raised guard.
function action(t, main, angle, off, offAngle, lean, dip, weaponScaleX = 1) {
  // The sword is mounted 55 degrees above the resting forearm.
  return {t, main, angle: angle + 55, off, offAngle, lean, dip, weaponScaleX};
}
export default {
  name: 'Vesper Mantle', palette, head, torso, wings: [farWing,nearWing], arm, leg, farLeg,
  weapon: sword, offhand: shield,
  motion: {
    action: 'slash',
    mainShoulder: [2,-20], offShoulder: [-3,-20],
    mainHand: [7,-15], offHand: [-5,-14],
    nearHip: [2,-10], farHip: [-2,-10], nearFoot: 4, farFoot: -4,
    elbowSide: 1, offElbowSide: -1,
    stride: 4, lift: 2.3, bob: .52, breath: .37, sway: .34,
    attackKeys: [
      action(0,     [0,0],   -59, [0,0],    -5,  0, 0),
      action(.25,   [-1,-6], -92, [0,-1],    -7, -4, -.4),
      action(.435,  [0,-7],  -81, [-1,-1],  -11, -1, -.4),
      action(.5,    [3,-6],  -50, [-1,-1],  -14,  4, -.3),
      action(.556,  [5,-4],  -17, [-1,0],   -13,  6,  0),
      action(.612,  [5,-2],   19, [-1,0],   -11,  7, .6),
      action(.668,  [3,-1],   43, [-1,0],    -9,  5, .7),
      action(.724,  [0,-1],   54, [0,0],     -7,  3, .5, .84),
      action(.78,   [-2,0],   41, [0,0],     -6,  1, .2, .65),
      action(.836,  [-3,0],    9, [0,0],     -5,  0,  0, .48),
      action(.892,  [-2,0],  -27, [0,0],     -5,  0,  0, .65),
      action(.948,  [-1,0],  -48, [0,0],     -5,  0,  0, .88),
      action(1,     [0,0],   -59, [0,0],    -5,  0, 0),
    ],
    fallSide: -1, dropTime: .37, drop: [11,0], offDrop: [-10,0],
    soulAt: [0,-17],
  },
};
