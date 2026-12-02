// From the Ashwood guard: open steel sallet, braided hair, articulated
// greaves and a painted ash shield with two iron battens. Coordinates
// are native pixels relative to the soles.
const palette = {
  K:'292733', D:'404653', M:'687581', S:'9ba8ac', H:'c4cec9', I:'e2e4d7',
  b:'523b3a', r:'885345', a:'b97854', F:'efbd91', f:'d69c78', s:'b27c65', e:'464640',
  d:'32473f', m:'586950', l:'739373', h:'b3bd8f', t:'97764f', g:'c2a16b', L:'ddd7a6',
};
const head = { at:[-5,-31],rows:[
  '....KDDK', '...KDMSSK', '..KDMHHSMK', '.KDMHHSSMMK', '.KDMSMMDMMK',
  '.KSMHHHSSSDK', '.KbrraaeffK', '.KarabfeFfK', '.KrrabsfFFK', '..KabKbsfK', '...KrKbMK',
]};
const torso = { at:[-5,-22],rows:[
  '...KDSHDK', '..KMSHSSDK', '.KSHIHHSMK', 'KSMHHSSSMD', 'KSMMMSSSDK', '.KDMMSMDK',
  '.KDMMMDgK', '.KbtgLttK', '.KDdmlDKK', 'KMSdmlhDMK', 'KDMdmlmMDK', 'KDDdmdmMDK',
  '.KKdmmdKK', '...KdK',
]};
const arm = {axis:2,elbow:4,wrist:8,rows:[
  '.KMMK', 'KSHSMK', 'KMSMDK', '.KMDK', '.KDbK', '.KSMDK', '.KHSMK', '.KMDK', '.KbbK', '.KarK', '..bK',
]};
const leg = {axis:2,knee:4,ankle:8,rows:[
  '.KDMK', 'KMMMDK', 'KMSMDK', '.KMDK', '.KSHMK', '.KSMDK', '.KHMDK', '.KMDK', '.KbbK', '.KrrK', '.KbaabK', '.KKbbbK',
]};
const farLeg = {axis:2,knee:4,ankle:8,rows:[
  '.KDDK', 'KDDMDK', 'KDMDK', '.KDDK', '.KMDK', '.KDDMK', '.KDMSK', '.KMDK', '.KbbK', '.KbbK', '.KbrrbK', '.KKbbbK',
]};
const sword = {grip:[2,2],mountAngle:144,restAngle:20,rows:[
  '....g', '....gtKDDMMMMM', 'gbrbgSHIIIIIIIIIHSM', '.bbtgMSSSSSSSMMMDK', '....tKDDDDDDDKK', '....t',
]};
const shield = {grip:[1,6],restAngle:68,restSquash:.55,rows:[
  '..KMMMDK', '.KSHHHSMDK', 'KDmlllmmDK', 'KDmlhLmmdK', 'KDmhhLhmdK', 'KSMhLLhSDK',
  'KDmlhLhmdK', 'KDmlhLmmdK', 'KDmllmmdDK', '.KmmlmmdDK', '.KMSSSSDK', '..KmlmdDK',
  '..KDmmdK', '...KDdK', '....KK',
]};
// The sword guards her hip as the near shoulder puts the boss into the
// target. The elbow gives on contact and carries the shield home.
function bash(t,main,angle,off,offAngle,lean,dip) {
  return {t,main,angle,off,offAngle,lean,dip};
}
const maera = {
  name:'Ashwood Watchman',palette,head,torso,arm,leg,farLeg,weapon:sword,offhand:shield,
  motion:{
    action:'thrust',mainBehind:true, mainShoulder:[-3,-20],offShoulder:[3,-20],
    mainHand:[-7,-11],offHand:[5,-16], elbowSide:1, offElbowSide:1,
    nearHip:[-2,-10],farHip:[2,-10],nearFoot:-3,farFoot:3,
    stride:4.7,lift:2.6,bob:.8,sway:.5,breath:.66,
    attackKeys:[
      bash(0,[0,0],0,[0,0],0,0,0),
      bash(.26,[-1,-1],-6,[-2,1],-9,-3,.5),
      bash(.36,[-1,-1],-9,[0,0],-5,0,.4),
      bash(.44,[-1,-1],-9,[3,-1],-2,3,.6),
      bash(.50,[-1,-1],-7,[5,-2],4,6,1),
      bash(.57,[0,-1],-3,[6,-2],9,7,1),
      bash(.66,[0,0],3,[5,-1],6,5,.8),
      bash(.78,[0,0],4,[3,0],3,3,.5),
      bash(.90,[0,0],2,[1,0],1,1,.2),
      bash(1,[0,0],0,[0,0],0,0,0),
    ],
    fallSide:1,dropTime:.43,drop:[-12,0],offDrop:[10,0],soulAt:[0,-17],
  },
};
export default maera;

// Her shield leads the charged bash. For normal Watchblade cuts the near
// arm crosses the breastplate, bringing the short blade around its edge.
const cut = (t,main,pitch,off,lean,dip) => ({t,main,angle:pitch-144,off,offAngle:0,lean,dip});
export const maeraCut = { ...maera, motion:{
  ...maera.motion, action:'slash', mainBehind:false,
  attackKeys:[
    cut(0,[0,0],144,[0,0],0,0),
    cut(.16,[1,1],95,[-1,1],0,0),
    cut(.25,[5,0],39,[-2,1],0,0),
    cut(.33,[11,-1],-8,[-2,1],0,0),
    cut(.40,[13,-6],-52,[-3,1],1,0),
    cut(.50,[16,-5],-14,[-3,1],4,0),
    cut(.63,[16,-2],25,[-2,1],5,.5),
    cut(.73,[12,1],52,[-1,0],3,.5),
    cut(.85,[6,2],86,[0,0],1,0),
    cut(1,[0,0],144,[0,0],0,0),
  ],
} };

// Both clips share the original timing and foot phases. Only the attack
// drawings need a second cel; idle, walk and the final recovery are shared.
const bashSheets = new WeakMap();
export function watchbladeSheet(source) {
  if (bashSheets.has(source)) return bashSheets.get(source);
  const first = source.frames?.length ?? source.gen().length;
  const extras = [], bashFrames = {};
  const carry = new Set([...source.idle, ...source.walk]);
  for (const index of new Set([...source.attack, ...source.attackWalk.flat()])) {
    if (carry.has(index)) continue;
    bashFrames[index] = first + extras.length;
    extras.push({sourceIndex:index});
  }
  const sheet = {first, extras, bashFrames};
  bashSheets.set(source,sheet);
  return sheet;
}
