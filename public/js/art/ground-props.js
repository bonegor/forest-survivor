// Discarded camp gear, scraps and broken fittings. These are low details
// baked into the surface, always behind feet, pickups and warning effects.
// Dots leave the original ground visible. The two shadow tones also let
// the surface show through.
import { fromRows, hexPack } from '../engine/pixels.js';

const palette = {
  k: '#292335', K: '#44303b', b: '#664039', d: '#86503d', w: '#a76b43',
  l: '#cb8d50', h: '#e8b972', p: '#f1d59a',
  u: '#37344b', s: '#4b4c63', m: '#717088', i: '#a6a6b0', L: '#dfd9c9',
  g: '#355447', a: '#547645', v: '#90a451', f: '#c4c778',
  t: '#255059', e: '#387677', T: '#6aa59c', J: '#a5d6be',
  B: '#385577', C: '#5e86a7', I: '#90bcd2', W: '#d9f3ed',
  r: '#813b3b', R: '#b65140', o: '#d67c4e', y: '#e7aa56',
  D: '#593850', M: '#a7516e', P: '#db8190', E: '#f9c4a4',
  V: '#68528d', q: '#9880b2', F: '#c4acda',
};
const ink = { _: hexPack('#170f24', 64), x: hexPack('#180f21', 115) };
for (const [key, hex] of Object.entries(palette)) ink[key] = hexPack(hex);
const detail = (...rows) => fromRows(rows, ink);
// The perspective of the folded blankets follows the slope of the trail.
const cloth = (...rows) => fromRows(rows.map((row, i) => '.'.repeat((rows.length - i) >> 2) + row), ink);

// A stack of split birch, the ends facing the light of the hearth.
const birch = detail(
  '.........KKKKKKKK......',
  '.......KKlhhlwhwlKK....',
  '.....KKhlwwdlbblphlK...',
  '...KKwlwdwdbdbKhplhdK..',
  '..KhllwdbddbbKlhwhwlK..',
  '.KlwwbdbbKKKKKlhlhldK..',
  '.KdbbddKKlhhhwKwlwdK...',
  '..KKKKKlhwwdlwlKKKKKK..',
  '.KwhlhwwdbddbdbKhplllK.',
  'KlhwddbbdwdddbKlhhlhwdK',
  'KwdbddKlhlhKbbKhlwdhwlK',
  'KdbbbbKphlhlKKKlhhlhwdK',
  '.KbbKKhlwwlhwKbKllwwdKx',
  '__KKKKwlhhlwdKbbKKKKKxx',
  '..xxxxKlwllwKxxxxxxxx__',
  '....___KKKKKxxxxx____..',
  '........._______.......',
);
const chips = detail(
  '.......wld.........',
  '.hh...bd......w....',
  '.wd.........wl.....',
  '...........db......',
  '......l......_.hlw.',
  '....lw...........d.',
  '...b...............',
);
// Cast iron pot, curled bail and a wooden spoon propped against the rim.
const pot = detail(
  '.....kkkkk.....',
  '....kiimmuk..hK',
  '...kiu...sk.hwd',
  '...km....skKlb.',
  '..KkmiiiiuKKwK.',
  '.kLmmssssmldmmk',
  '.kmKKbrdwwbKusk',
  'kikmibrowdbkukx',
  'kuksimmsssskukk',
  '.kmsuukkkkuusk.',
  '.kLmsuuuuusssk.',
  '.kiisssuussmuk.',
  '_xkmsuuuuuuskx_',
  'xxkssuuuuusukxx',
  '_xxkkkkkkkkkxx_',
  '.._xxxxxxxxx_..',
);
const mug = detail(
  '.KlllK..',
  'KhbbdwK.',
  'KlhwwwKK',
  'KphlldKb',
  'KllwwdKK',
  '.KbbbKx.',
  '_xxxxx_.',
);

// A wool blanket, rolled head, twin leather straps and a folded corner.
const bedroll = cloth(
  '....kkkkkkkkkkkkkkk...',
  '..kkgvgdKvffffdKavakk.',
  '.kgvffvlKvvvavlKvvvvgk',
  '.kvagavwKavvvvwKagggak',
  '.kvgkkaWKaaavaaWgkkagk',
  '.kagvgadKgggggdKgagggk',
  '.kggaggbKgggaabKggggkx',
  '.xkkkgKKkkkkkkKKgkkkxx',
  '..kgttemmmtttttttttkxx',
  '.xkgeTTJTTTTTTTeTeekx.',
  '..kgTeTeeeeeeTeettekxx',
  '..kgTeeeeeetteeeetekxx',
  '..kgTeteeteeeeetetekxx',
  '..kgtteeteeeteeeeTekxx',
  '..kgTTTTeeeteettetekxx',
  '..ktteTTTTTTTTTTteekxx',
  '.xkgtteeeeeeeeTJTJTkxx',
  '.xkvlhlhvlvhlhlhllhkxx',
  '.xkagggggggeeggggggkxx',
  'xxktteetteeeeteekJTkxx',
  'xxkkggtttttttttkTTkxx.',
  '_xxxkkkkkkkkkkkkkkxx_.',
  '..._x_xx_xxxx_x_x___..',
);
// Oak leaves and a windfall of twigs.
const windfall = detail(
  '..................g...',
  '.....v...........av..a',
  '.....aa...lh....ag.aa.',
  '......g...w...dbKbga..',
  '.........d..lwK...b...',
  '.......baKKKd.........',
  '...lKbbb....d...vw....',
  '.dbb...b..g......l....',
  '..aa......aag.........',
  '...gv.................',
);
const leaves = detail(
  '............vv...',
  '.....d.......a...',
  '...lll...........',
  '...w......g......',
  '.........aa..w...',
  '...a.........lll.',
  '...gv.........d..',
);

// The caravan's fringed kilim. The warp runs across the rolled end.
const kilim = cloth(
  '...dddddddddddwdldddwdd..',
  '.KwlhlhhhllhhhhhlllhlhlK.',
  'KlrwRooRoRoorRoolRRoRrwlK',
  'KlKKrrrrrrbrrrrrrrrbbKbK_',
  'KwrwwwwllllwwwwwllwwwrKx.',
  '.KrttltttlttttltttlttKxx.',
  '.KloRRoRooRooRoRooRRoKx..',
  '.KwRorRrRrrrRrRrRrRorKxx.',
  '.KhrtRorrRRRrrRorrtlrKx..',
  '.KlrtoRrrRRorrrRortorKx..',
  '.KhrRrRrRorrrRrRrRrlrKxx.',
  '.KwoRRorrRooRoRrrRolrKx..',
  '.KlhrrRrrRrrrRRRoRthrKx..',
  '.KlrtoRorrRRrroRortorKxx.',
  '.KwoRrRrrrRorrRrRrrlrKx..',
  '.KlrRRorooRRooRorroRrKx..',
  '.KrteltttleeteltttlteKxx.',
  '.KwwllwwwwwwllllwwllwKx..',
  '.KrrrRrrrrRrrRrrrrrrrKx..',
  '.xhhhhhlhhhllhlhhlllhxx..',
  '.xplxxhlxlhxlhlxlhxhl_x..',
  '..h...l..p..l.h.l..h.....',
);
// An empty, chipped water jar lying on its side.
const jar = detail(
  '......bbbbb........',
  '....bdllhlldb......',
  '...bllhloRllod.....',
  '..blhoRooowdlwbb...',
  '..blooowwddbbdlld..',
  '.blowwedddwdKphhwK.',
  '.bRoheTwddbbKwkbdK.',
  '.bwheTeolwbbKlKkdK.',
  '.xbTewwlddbbKwwdKx.',
  '..btelwdwwddbKKKxx.',
  '..xbllwdRddbdxxxx_.',
  '.xxbwdRddbbKxxxx_..',
  '..xxKKKKKKxxx__....',
  '..._xxxxxxx_.......',
);
const shards = detail(
  '.........ld...b...',
  '....hww..bd.......',
  '..dlodd...........',
  '...wdb......hd....',
  '....._....wdld..w.',
  '..........bb....b.',
);

// An abandoned pair of skis, with upturned ash tips, bindings and snow.
const skis = detail(
  '........lb..........',
  '.......lhwK.........',
  '.......llwK.........',
  '......dhld.....ld...',
  '......whwK....lhwK..',
  '......hld.....llwK..',
  '.....wllK....dhlb...',
  '.....hld.....whlK...',
  '....Blld.....hld....',
  '....CIIIB...wllK....',
  '....ClwK....hld.....',
  '....bmd....Blld.....',
  '...bssb....CIIIB....',
  '...wwdK....ClwK.....',
  '...ldd....Kmdw......',
  '..Klwb....bssb......',
  '..umiu....wddK......',
  '..Kskb....ldd.......',
  '..hld....Klwb.......',
  '.dlwK....umiu.......',
  '.hld.....Kskb.......',
  '.hld.....hld........',
  '.lwK....dlwK........',
  'dlw_....hld.........',
  'whd_....hld.........',
  'llK_...dlwK.........',
  'WIC....whd_.........',
  '.C.....llK_.........',
  '.......WIC..........',
);
const scarf = detail(
  '...._BBBCB...___..',
  '...BIIIIILBBBBB...',
  '..BiCorRooyllRrK..',
  '..BCrRRRrrrRrrrK..',
  '...BKKkKKRRrRrKx..',
  '.....BlrRRrKKxx_..',
  '...BBoRRrKx_......',
  '.BBoRRrylrK.......',
  '.BorrlyyrrK.......',
  'BrRyyrrrdKx.......',
  '.KloRoRKKx........',
  '..RRrroR..........',
  '..o.r..d..........',
);

// Cornflowers and wild roses in a willow basket.
const basket = detail(
  '.........KKKKKKK.........',
  '.......KKlhlllhlKK.......',
  '.......wlK.....Klw.......',
  '....gv.ld.PP....dl...F...',
  '...avvKd.EEyP.F.lK..qqV..',
  '..PPavga.PPM.FqFglg..Vgg.',
  '..PEyPgggggvaqqV.vagvv...',
  '...MPFqvagvavggvPP.EyP...',
  '.gvvaqFVgapLpgaPEyPMPr...',
  '..agvvggMPPLPalrPPvvg....',
  '...KhhllhhllhhllhhllKK...',
  '..KwwwwwwwwwwwwwwwwwwK...',
  '...KhlwdlhwlhwdhlwlhKx...',
  '...KwdllwdlhwdllwdlwKx...',
  '....KlhwlhwdhlwlhwdKxx_..',
  '..._KwdllwdlhwdllwdKxxx_.',
  '..._xKbbbbbbbbbbbbKxxx_..',
  '....__xxxxxxxxxxxxxx__...',
);
const flowers = detail(
  '...............P.......',
  '..........g..PEP..PP...',
  '..q.....g.va.PM....P...',
  '..Fq...aggag..a........',
  '.......vavgag..pL..Vq..',
  '...P..gl..gagv.lp..F...',
  '.......v....ga.........',
  '.......................',
  '................PP.....',
);

// A strip of torn pennant and a chain wrenched loose from an iron socket.
const pennant = detail(
  '....KKKKKKKKKKKKKKKK.....',
  '...KdroRRRryRRrrRorrKK...',
  '..KddrRRrrdyrrRRorrrwwK..',
  '..KrrRRrrrlrRrrrRrrwKKx..',
  '.KdRorrRrllrrRrrrdKxxx_..',
  '.KroRRrrryrrrRrrdKx..D...',
  'KdrRRrrrdlrRrrrdKx..r....',
  'KrRRrrrllrKrrrKwKx.......',
  '.KrKrRrdyrKKrKxKx........',
  '_xKrrrdlrKxxKKx_.........',
  '..KrrrdrKx...Kx..........',
  '._KrKrKKx................',
  '..KxKKxx.....rr..........',
  '..x_Kx......r............',
);
const chain = detail(
  '..kkkkkk..................',
  '.kmimmmsk.................',
  'ksiskkssk.................',
  'kmuikksmk.................',
  'kmsumiiKkk................',
  '.kskkkusuik.....kkk.......',
  '.xkkkkkksmkk..kkiimkk.....',
  '.xxxx__kkmsikkiukkkis.....',
  '........xkkmsuukk..ss.....',
  '..........xkkkkx__kkk.....',
  '...........xxxx...xxxx....',
  '..........................',
  '..................ik..mk..',
  '..................kikkmmk.',
  '...................kssuuk.',
  '...................xkkkkx.',
);
const slag = detail(
  '...K................',
  '...bb.......u.......',
  '....K.....msuu...K..',
  '.u......suuuk...b...',
  'smuk.....kkk_.......',
  '.kx..b...........d..',
  '........Kk......Kk..',
);

// The Crypt's extinguished candles, a water-damaged book and loose leaves.
const wax = detail(
  '....b...........',
  '...pLi..........',
  '...Lhi.b........',
  '...phiLph.b.....',
  '...hphphpiiL....',
  '..ilpihhpipm....',
  '.impilhipihmi...',
  '.ssmiiiiimmmsi..',
  '...imsssmsii....',
  '.....mi.........',
);
const book = detail(
  '....ii......imii...',
  '..KiphhimiiphhhlK..',
  '.KdpLlphmilppphhidK',
  '.KlphhldmilhllllhbK',
  '.KhhwddlmilddbdwhbK',
  '.KlphhhlliwhhphhldK',
  '.KiphddwliwwddhhlbK',
  '.KlihhlwhildwhlldbK',
  '.KllwllldllllhwddKK',
  '.bbdwwldKbhhlwdKKxx',
  '..KKbbbdlKbbKkkxxx_',
  '...xxxxKKKxxxxx_...',
);
const pages = detail(
  '...iilh............',
  '..mhphhll..........',
  '..ihlhhli...ilhi...',
  '.mlhhllm....ihlhll.',
  '...wllms...mlhilll.',
  '.....x_....lmwihl..',
  '............mmlm...',
);

// A rib cage half buried in the Catacombs, and a cracked skull.
const ribs = detail(
  '.....mi.h.i........',
  '...iiimiliiim......',
  '...h..ilmi..ih.....',
  '..ih.limmii..m.....',
  '..l.i..hli.ll......',
  '.m.l..ihi...l.m....',
  '....iilhiim..i.....',
  '...i..il...ih......',
  '......ii............',
  '.....ml..i.........',
  '.....i...ml........',
);
const skull = detail(
  '...iiiii....',
  '..mipphlm...',
  '.iLhhhlwhm..',
  '.iphhhhlhlm.',
  '.lhhhhhlwim.',
  '.lsushhuulm.',
  '.mukuhlkkis.',
  '..mmlkliim..',
  '.._shhlhmx..',
  '...mimiix...',
  '..._xxxx_...',
);
const splinters = detail(
  '..bm..........',
  '...lhw......l.',
  '...bhww....wl.',
  '....dlwd...w..',
  '.....wwdw.b...',
  '..l...wdww....',
  '...w..bbwlw...b',
  '......d..wwb..',
  '...bb.....bld.',
);
const ice = detail(
  '....I.............',
  '...WI......W......',
  '...WIIC...WI......',
  '..IWIIB...WIIC....',
  '..IWICB.I.IIIB....',
  '..IICBCWWCICCB....',
  '.CCICBIWICCBC.....',
  '.BCCCWIICBB...IC..',
  '..BBBCCBBC..WCCC..',
  '...I..BC.....BB...',
);

// Positions are relative to the centre of a clearing. Leave the area
// behind the standing hero and the first trail of pickups unobstructed.
export const CAMP_PROPS = {
  forest: [[-52, -13, bedroll], [-17, -36, leaves], [26, 11, windfall], [15, -34, leaves]],
  // The first chest and its upgrade prompt occupy the east shoulder.
  desert: [[-60, -31, kilim], [-47, -16, jar], [-41, 5, shards]],
  frozen: [[-45, -19, skis], [-39, 2, scarf], [32, -15, ice]],
  meadow: [[-43, 3, flowers], [-50, -16, basket], [15, -34, flowers]],
  hell: [[-48, -12, pennant], [-52, -18, chain], [24, 19, slag]],
};

// Keep the logs behind the fire and the pot on the front course of
// stones. The two nearest pairs of companions can stand on either side.
export const HEARTH_PROPS = [
  [-23, -40, chips], [-17, -52, birch], [1, 16, pot], [-8, 24, mug],
];

// The landing is kept clear for a returning staircase. Other large
// rooms keep a single object, on different sides of the room.
export const ROOM_PROPS = {
  crypt: [[-37, 10, book], [23, -15, wax], [-39, -6, pages]],
  catacombs: [[-37, 10, ribs], [22, -9, skull], [18, 17, splinters]],
  inferno: [[-40, 13, pennant], [12, 15, chain], [-40, -6, slag]],
  tomb: [[-36, 8, jar], [-28, 19, shards], [21, -7, pages]],
  icecave: [[-37, 10, ice], [21, -10, splinters], [-39, -13, scarf]],
};
