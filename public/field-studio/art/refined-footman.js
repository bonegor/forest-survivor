// Garran's kettle hat, oxblood gambeson and ashwood buckler, drawn at the
// native field scale. The forearm and sword occupy the open side of the hat.
const palette = {
  K:'262332', D:'414154', M:'677989', S:'9aaab0', H:'c3d1cc', W:'e5e4e8',
  r:'65343b', c:'97413e', C:'bd5c47', l:'d28559', b:'503734', B:'825644',
  t:'ab7750', T:'dcab77', f:'d29875', F:'f2bf8e', o:'aa8658', O:'d7b47c',
};
const head = {at:[-5,-31], rows:[
  '....KKKK', '...KMSHDK', '..KMSHHMMK', '..KMSHSMMDK', '.KDMSMSMMDK',
  'KMSHHHHHSSMDK', '.KKDDDDDDDK', '..KDrftKbFK', '..KDcfbfFFK',
  '...KDcffTK', '....KDrfbK', '.....KDMK',
]};
const torso = {at:[-6,-21], rows:[
  '...KDDMDK', '..KMSHSMSDK', '.KSHHHSSMMDK', 'KSMSSMHHSMMDK',
  'KMDMMSSSSMDK', '.KDMMSSMMDK', '.KDDMMSMDK', '..KbttTBbK',
  '..KrccCrDK', '.KrccCCcrDK', '.KrccCccrDK', 'KDrcCrccrMDK',
  'KMMccrrcDMDK', '.KDcrKrrKDK', '..KKK.KKK',
]};
const arm = {axis:2,elbow:4,wrist:8,rows:[
  '.KMMK','KSHHMDK','KMSMMDK','.KDDDK','.KcrK','.KMSK','.KHSK','.KMDK','.KbtK','.KtTBK','..KbK',
]};
const leg = {axis:2,knee:4,ankle:8,rows:[
  '.KDMK','.KMSSK','.KMSDK','.KMDK','.KSHMK','.KMSMK','.KHMDK','.KMDK','.KbbK','.KtBK','.KBtBBK','.KKbbbK',
]};
const farLeg = {axis:2,knee:4,ankle:8,rows:[
  '.KDDK','.KMDK','.KMDK','.KDDK','.KMMK','.KDMK','.KDMK','.KDDK','.KbbK','.KBBK','.KbBBbK','.KKbbbK',
]};
// The lower bevel carries a dark continuous edge against snow. The bright
// ridge narrows into the point and the ferrules flank a leather grip.
const weapon = {grip:[3,3], mountAngle:23, restAngle:-12, rows:[
  '.....K', '.....tTKDDDMMMMM', '.....BTKHHWWWWWWWWHHSS',
  'KtBbBtTKSSSSHHHHHHHSSMMK', '.BbbKBTKSSSMMMMMMMMMDKK',
  '.....BtKDDDDDDDDKK','......BK',
]};
const offhand = {grip:[5,6],restAngle:75,restSquash:.63,rows:[
  '...KMMMDK','..KSHSSSMDK','.KSMOOootMDK','KSMOOOootBMK',
  'KSMOCttTcrMK','KMSCTBHStDMK','KMScOSHMDcDK','KMSotMMDcoDK',
  'KSMooBBootDK','.KSMooootMK','.KSHMootMDK','..KSHMMDMK','...KMSSMK','.....KK',
]};
const cut = (t,main,pitch,off,lean,dip) => ({t,main,angle:pitch-23,off,offAngle:0,lean,dip});
export default {
  name:'Ashwood Man-at-Arms', palette, head, torso, arm, leg, farLeg, weapon, offhand,
  motion:{
    action:'slash', mainShoulder:[3,-20],offShoulder:[-4,-20],
    mainHand:[7,-14],offHand:[-8,-14], elbowSide:1,offElbowSide:-1,
    nearHip:[2,-10],farHip:[-2,-10],nearFoot:4,farFoot:-4,
    stride:4.5,lift:2.4,bob:.58,sway:.4,breath:.4,
    attackKeys:[
      cut(0,[0,0],23,[0,0],0,0),cut(.25,[-1,-3],-43,[0,0],-2,0),
      cut(.375,[0,-6],-67,[0,-1],-2,0),
      cut(.5,[2,-7],-61,[0,-1],1,-.3),
      cut(.583,[5,-4],-22,[-1,-1],4,0),
      cut(.667,[6,0],16,[-1,0],6,.6),
      cut(.75,[4,2],44,[-1,0],5,.7),
      cut(.833,[1,2],49,[0,0],3,.5),
      cut(.917,[-1,1],36,[0,0],1,.2),cut(1,[0,0],23,[0,0],0,0),
    ],
    fallSide:-1,dropTime:.43,drop:[11,0],offDrop:[-10,0],soulAt:[0,-17],
  },
};
