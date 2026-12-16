// The worn part of a path under the player's starting position. Unlike
// the gear at the edges, these marks can run under a pair of boots. Let
// the grain of the existing surface come through even the lightest chips.
import { fromRows, hexPack } from '../engine/pixels.js';

function relief(tones, rows) {
  const ink = { x: hexPack('#1b1126', 75) };
  for (const [k, color] of Object.entries(tones)) ink[k] = hexPack('#' + color, 194);
  return fromRows(rows, ink);
}

// Pieces of the old causeway, sunk into the trail. The upper faces
// catch more light than the narrow edges against the earth.
const causeway = [
  '........................................aa.g...',
  '..................................lddd..gg.a...',
  '.........................a........lmmmd..g.....',
  '.......................g.g...dd....dmddx...l...',
  '......................ag...dlhlldd..xxx.....d..',
  '..........................dlmmmlmmd..gdld......',
  '...............dddlld.....dmmlmmmmdx..gmdx.....',
  '............ddlhhllmmd.....ddmmddkxx...x.......',
  '..........g.dlmmlmmmmdx......xxxx....a.........',
  '.......a....dmmmmmdmddx..alllld..d.gga.........',
  '......g.....xdddmdldx...dlmmlmmd....g..........',
  '..............xx...g....dmmlmmdkx..............',
  '.....glldd......ddllllldxddddxxx....dh.........',
  '....adllmmd....dlmllmmlmd.x.....a....d.........',
  '.....dmmmddx..dlmmmmmmmdkx...g.................',
  '......ddkkx...gddmmdmmddxx.....................',
  '.......xx...g..xxdddkxx.......ld...............',
  '...d....a...gg...x.x....a....dmmd..............',
  '......ddlllldd......dhlldd...xddx..............',
  '...g.dlmmmlmmdx.....dmmlmd....xx...............',
  '..g..dmmmmmddkx.....gddkkx.....................',
  '.....ddddkdxx..d....xxxxg......................',
  '..a...xxx...g...........a......................',
  '....ld....gga....d.............................',
  '..dmmmdx..g....................................',
  '...ddkx........................................',
];
const steppingStones = relief({ k: '332831', d: '514238', m: '827362', l: '9e8d70', h: 'b6a281', g: '435334', a: '849240' }, causeway);
const missingTiles = relief({ k: '171622', d: '242434', m: '47495e', l: '565c75', h: '70789b', g: '2a303f', a: '52534d' }, causeway);

// Sand covering a band of cracked sandstone and turquoise tesserae.
// Small islands of glaze survive along one ragged edge.
const sandstone = relief({ k: '794529', d: '9d6133', m: 'c38a50', l: 'eab974', h: 'ffe2a2', g: '2d7371', a: '5ea395' }, [
  '.......d.........................ld.................',
  '...d......l....g......d.........dlld......l.........',
  '.........lld...ag..hhllll......lllllhl.....d...l....',
  '.........ldd...gg..lllmdlll...dllllmdll..g.....d....',
  '.......d..kxd.....dmlmmdmdll..lmlmmdmdl.agg.........',
  '....h.........h...dmdmmmlddd.dmmmmdmmdd..dk...d.....',
  '....dd...lhhhlllll..dmdmmd.x..ddmdmmd.....x.........',
  '..........lmlllmmdld.....d...g...xdd...lhhl.........',
  '...ag..llmmlmmmdllld........agg.......llmmd.........',
  '...gg..dlmmdmmmldmd...ag..d.ggd...d..dmlmdx...dl...',
  '.....d.dmmmdmmmmd...gaag...x.xd...ll..dd....d.......',
  '...h....dmmdm....dg.ggdk.....lhhlllll.....l.........',
  '..hd....dk....aggga..x.....ldllmmmlmdl..............',
  '..d...ag....d.agggk.....hllmmlmmddmdmd..............',
  '.....gagk.d..xx.......d.lmmdmmmdllmdx....h..........',
  '...d.ggkxx.........dh....dmmdmmdmdx.......d.........',
  '...gxx......d......ddx.....d..xd.......d............',
  '............dl..........d.............dl............',
  '.....................d.................d............',
]);

// A wolf has crossed the packed snow. The light edge is on the bottom
// of each impression. Vary the stride along the bend.
const snow = { d: '627e9e', m: '7d9bb5', l: 'b5cddb', h: 'e5f4fd' };
const paw = relief(snow, [
  '.....m.....',
  '...d.dl....',
  '...mlmm..m.',
  '.d..h....dl',
  '.ml..dd..ml',
  '..h.dmdm.h.',
  '...dmmmdm..',
  '..dmmlllm..',
  '..lll.hhh..',
  '...h.......',
]);
const snowDust = relief(snow, [
  '...............h.....',
  '...........h.lm..l...',
  '..........lm.l....h..',
  '........hh.......m...',
  '.......lm....lh......',
  '.....lh....lml.......',
  '.....m..lll..........',
  '...h.................',
  '.hl....h.............',
]);

// Wheat tied up with a ribbon, laid on the remaining stubble.
const sheaf = relief({ k: '70482b', d: 'a46e30', m: 'd09437', l: 'edb94e', h: 'ffdb75', g: '933f46', a: 'ca5860' }, [
  '......h...l......................',
  '.....ld..hm...................hl.',
  '...l.hml.lhd..l...............d..',
  '...dlhlm..lmhld..................',
  '.hl.hdhlh.hld..m.......m.........',
  '..llmlmhlmlmd.hld....h...........',
  '...dmhldmlmhlm.lh...l............',
  '.hhlmlmlmhlmldlmd................',
  '..dldhlmldhmlmlm..g.........d....',
  '....hmlmhlmlmhlmaga..g...........',
  '..dh..dmmlmlmlhaggaag............',
  '......hlhdlmldagahgmdhll.........',
  '........xdddlaggmlmlmlhmhllm.....',
  '...h....d.xdgggmlmmmlmllmmhll....',
  '....m.....xkgagmldmldmmdmlddm....',
  '..........xxdggddhlmlmdlmlld.....',
  '...............xxxddddlmdmdhl....',
  '.............l.....xxxddldmlm....',
  '..........l...d........xxdmm..h..',
  '..........................x......',
]);

// The basalt gave way along a fault. A few chips lie on the two lips.
const fault = [
  '...............................................k....',
  '...........................................kkkd.....',
  '...................d...............m......kdl.......',
  '...................kd..............dl...kkd.........',
  '....................k.............l.dkkkd....h......',
  '...................dk......g..dkkdmkkdl.....mdx.....',
  '....................kd......dkklmkkd...kd...........',
  '.......dmh...........kd...kkkmkkdd...l..ddd.........',
  '.......lldx...........kkdkkdkkdd..........dkkd......',
  '........x...d.......dkkkgkkdl..dd............k......',
  '.............kd..kkkdmkkd...d..dkxx.................',
  '..............kkkdkkkddl........x..h................',
  '.............dklkkdd..l.............d...............',
  '..........dkkkkkd..md....d..........................',
  '.......ddkkgkdd...ddx........kd.....................',
  '....ddkkdkkdd..d................d...................',
  '..kkdkddd...d.......................................',
  '.kd.............l...................................',
  'd...................................................',
];
const basalt = relief({ k: '191521', d: '31212b', m: '704039', l: '734841', h: '895742', g: 'b66137' }, fault);
const frost = relief({ k: '193051', d: '2e4871', m: '4a84b5', l: '70a8d1', h: '9bd9e9', g: '5f92bc' },
  fault.map(row => [...row].reverse().join('')));

// A rotten lid in the Catacombs, one nail still holding the slats.
const timber = relief({ k: '231922', d: '442929', m: '704436', l: '875943', h: 'b27e55', i: '9e9276' }, [
  '..l...d..................................',
  '...lldkd.....h..k........................',
  '..dmmllhhd...dlhmm..................h....',
  '...dillmmll...khmhll...............d.....',
  '...dmdmmmmmlllddhmmlhh.............k.....',
  '....kkkdmdmmllhlkmmllldx.................',
  '......xkkddmmmlllhkmdkkxx...l............',
  '.....l...xkkdmmdmmlll...xx...d...........',
  '............xkkkdmmlhlhlxx....x...m......',
  '....m...d......xxkkdmmdllhl..............',
  '.......xx.....dl...kkdmmmlllld...........',
  '..........h..h..d..dlxkkdmdllhlhd........',
  '...........d..d...d....xkkdmmmlmlllh.....',
  '...................x..h..dkkdmmdmmmi....',
  '........................d...kkddmmmdd....',
  '.............................xkkkdkxx.d..',
  '................................xxx....m.',
  '...............................d......x..',
]);

export const CAMP_DETAILS = {
  forest: [[-23, -12, steppingStones]],
  desert: [[-27, -10, sandstone]],
  frozen: [[9, -34, paw], [-3, -23, paw], [0, -6, paw], [-14, 5, paw], [-8, 24, paw],
    [-25, -12, snowDust], [3, 10, snowDust]],
  meadow: [[-14, -11, sheaf]],
  hell: [[-26, -9, basalt]],
};

export const ROOM_DETAILS = {
  crypt: [-23, -12, missingTiles],
  catacombs: [-20, -9, timber],
  inferno: [-26, -9, basalt],
  tomb: [-27, -10, sandstone],
  icecave: [-26, -9, frost],
};
