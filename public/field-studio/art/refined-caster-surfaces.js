// Native painted planes for the six casters and the merchant. Each drawing
// follows its own piece of the original motion sheet (face, shoulder, tool,
// skirt). The fall rig cuts these same drawings from the standing figure.
const panel = (x, y, ...rows) => ({ x, y, rows, mix: 1 });

const surfaces = {
  mage: {
    // Indigo cloth and warm ivory, with silver hair and a brass-bound flame.
    palette: {
      0:'20233e', 1:'303f67', 2:'49698c', 3:'6d94b0', 4:'9dbec8',
      8:'747b8f', 9:'f5eede',
      P:'5d4540', Q:'b78445', R:'f2c87a', S:'aaa6a0', T:'e4d7b8',
      U:'622d20', V:'c18135',
    },
    patches: [
      // The silver runs over the crown. Its hem ends at the far temple,
      // leaving the warm cheek, dark brow and beard individually visible.
      panel(38,24,'....899','..8S99S','..SSSS8','..888'),
      panel(33,34,'....8STT0','...8TT991','..8STTSS1','..STTS1Q.','..SS11QR.','...10QRP.'),
      // The lapels open onto a large, uninterrupted blue inset from wrist to boot.
      panel(35,42,'...PPQQRQ.','..8TTTQQP.','..STTT801.','.8TTTS012.','.STTTS012.','.TTTS8012.','8TTTS0123.','STTS80123.','TTTS01232.','TTSP12320.','SPQ01220..','PQ00110...'),
      panel(44,42,'.PQT8','.0TT8','.0STT.','..0TT8','..0ST.','..0S.T8','...0S.T8','...08.TT','....8S.T','....0P.Q'),
      // The dark brass lip is below the gold-white flame in its socket.
      panel(30,26,'.....V','..VQUU','...UU'),
    ],
  },
  arcanist: {
    // The bent cap and doublet use different blues. Warm brass fastens the
    // hatband and sash; the nose and white beard stay under the cool brim.
    palette: {
      0:'201d35', 1:'303359', 2:'414f83', 3:'5b76a8', 4:'94aaca',
      5:'895747', 6:'ce8c62', 7:'ffd19a', 8:'9d968e', 9:'eee5cf',
      P:'6c493b', Q:'bc8549', R:'f1cc82', S:'58415f', T:'a57183',
    },
    patches: [
      panel(33,18,'.........00','.....0123.310','....012334..20','...012333233.20','..0..22112333.20','...10....12333.20','.........123332.P','.........122322.Q','........122221PQ.','.......122111PQQ1','......123333322211','.....233444433333211','....233332222222111.','...122211100000'),
      panel(38,30,'..1005556655','.1108560076..','.118856667.0','..18866777.0','...0888999.0','....08S99.0','.....08890'),
      panel(33,35,'....23310','...233210','..2343210','.23323210','.232.123Q','2321..1QR','221...1QP','21....1Q.'),
      panel(36,43,'..PPQQQQRQ','.1QQPPPPQQ','..12Q110SP','..123Q10SS','..123Q10ST','.1233Q1SST','.123Q10SST','1233Q10SST','123Q1PSST.','123QRQSS..','01QQP0....'),
      panel(46,45,'21..','32..','32..','232.','232.','123.','1232Q','.12.R','.0P.0'),
      panel(40,30,'.8555660','885560760','88567776.','.8867776.','..8999S0','...8998.','....880'),
    ],
  },
  necromancer: {
    // An ink-blue outer cape, aubergine lining and a pale, angular face.
    // The bound book has an oblique page edge above its oxblood covers.
    palette: {
      0:'1c1c2b', 1:'2c2f43', 2:'43495f', 3:'64677d', 4:'898c9b',
      5:'776076', 6:'b0929b', 7:'dfc6b6', 8:'8e7788', 9:'ece1c7',
      P:'48303d', Q:'825166', R:'b47b8c', S:'897b70', T:'cbbda3',
      U:'a68c61', V:'dfbc7d', W:'9ae2d0',
    },
    patches: [
      panel(37,26,'....0.....10','...0.23333.1','....233443.1','..12332211.0','0123215577.0','1221056076.0','1210056777.0','1100.06776.0','10....0660.','.......500'),
      // The rear scallop and broad shoulder are fabric, not a second face.
      panel(30,24,'..........0','......1232.','.....123...','....123.10','...1232.0','..122210','.122210','1.2110','1.0.'),
      panel(30,34,'.....01244321','....012333321','....123322110','...123221100','..12321100','0.222100'),
      panel(28,41,'......12210','.....123210','....1233210','...12333210','..123332210','..233322110','..23322110.','..2322110..','.1.22110...','..22110....','..1110.....'),
      panel(37,40,'....PQRQ','....PQRQ','...0PQRQ','...0PRQ0','...PQRQ0','...PQRQ0','..0PRRQ0','..0PRQ00','..PQRQ0.','.0PQRQ0.','.0PQR0..','.PQQ00..'),
      panel(43,35,'.PPPP...','PSTTTTS.','ST9TTTT.','QTTSSST.','PQQPPU.P','0PQQQV.0','..PQQQ.P','...PPQ.0','....P.0'),
      panel(41,29,'115650','156750','156W00','056765','016650','015600','001'),
      // The thumb crosses the near cover. The cover has a brass buckle,
      // whereas the three pale pages above it remain a single readable block.
      panel(43,36,'.QTT9TQ.','ST99TTT.','QSSSSSV.','PQQP0U.P','566PQQ.','675PQQ.P','6500PQ.'),
    ],
  },
  gravebinder: {
    // A mulberry hood cut back at the pale temple, a brass collar and a
    // double-faced stole under the crook. The gem has an inner green facet.
    palette: {
      0:'281d30', 1:'40273f', 2:'63405e', 3:'8c5c78', 4:'ba8292',
      5:'8b6571', 6:'c39a91', 7:'edcbb0', 8:'786f83', 9:'e4d8c6',
      P:'534139', Q:'ae8a5c', R:'e5c992', S:'4b344d', T:'96718a',
      U:'35473c', V:'639875', W:'c0e0a6',
    },
    materialDyes: [
      { from:'1ba01b', to:'4b8663', tolerance:72 },
      { from:'7ce154', to:'badea0', tolerance:75 },
      { from:'4df03d', to:'89bf86', tolerance:71 },
    ],
    patches: [
      panel(29,24,'........10','.....123.1','...0.23.20','....233.1','...23321.','..23321..','.123321..','.2..210..','..21.0...','1100.....'),
      panel(36,25,'........11','....1233.21.','...123444.2.','..1233443.2.','01233222.66.','12322156.77.','12210560.65.','210.0567.76.','10...056.60','.....089.0','......88.'),
      panel(32,32,'.....233321','...23343321','..234333210','..33322210.','.3332210QR.','.322110QRQ.','.2110QQRP..','.1000PP0...'),
      panel(32,41,'......PQQQQQP','....0QQQPPQQP','....1234T88..','...012334T8..','...123334T8..','..012333T80..','..123333T80..','.012333T80...','.123333T80...','123332T80....','123322T80....','.222200.0....'),
      panel(47,24,'.....P','..QQR.P','.QRRQQ.','.QPVVQ.','.QUWVU.P','.PUVVU.P','.QPQ..P.','.PQ.QP..'),
      panel(39,26,'.5667.','.67776.','056776.','05606.0','.5677.0','.5677.0','..555.'),
    ],
  },
  druid: {
    // A cool forest-green cloak turns over to lichen on the shoulder. The
    // face is warm beneath it, the white beard a separate tapered plane.
    palette: {
      0:'192c29', 1:'294638', 2:'405f47', 3:'66855a', 4:'99aa70',
      5:'89654e', 6:'c58a60', 7:'f4c593', 8:'a29d89', 9:'ece1c4',
      P:'604236', Q:'98704e', R:'cba275', S:'777e46', T:'b4bd73',
    },
    patches: [
      panel(34,29,'.........100','...123333.210','..12344443.21.','..123444333.10','.1234.33222.10','12343322105.5.','23433210.5.66.','2332210..56.7.','332110...66.7.','22110....89.8.','110.......99.'),
      panel(29,38,'.....0112333','....01233443','....12334432','...123443321','...123433210','..1234433210','..1234433210','.1234433210.','.1234332210.','.123332210..','123332210...','12332210....','1222210.....','122110......','..1.........'),
      panel(40,40,'..88PP.','.088QRP','088QRRQ','0PQRQQP','0QQPQQ.','PP....P','0PPQQP.','00PPQ..'),
      panel(49,23,'...0.3','..1ST.','..1T43','...33.1','..QP13.3','..QRP2.4','..Q..334','...P...3','..PQ..23'),
    ],
  },
  thornkeeper: {
    // The antler, ochre leaf mantle and cream beard give Rowan a different
    // silhouette and temperature from the other green-robed caster.
    palette: {
      0:'23332e', 1:'344a35', 2:'536840', 3:'7d8c4f', 4:'b4b96c',
      5:'714635', 6:'a96b47', 7:'da9f6b', 8:'a79e88', 9:'f0e2bf',
      P:'604234', Q:'92603d', R:'cb935b', S:'82652f', T:'d2a447',
      U:'f8d888', V:'fff0b0',
    },
    patches: [
      // The leaf mantle stays behind the native hair and antler silhouettes.
      // A warm chest and cuff turn forward underneath the narrow ivory beard.
      panel(29,33,'.....23321','....234321','...233221','..233221','.233221','123321','.2321','1221','11'),
      panel(35,37,'..55665','..566665','.0567765','..566665','...5555'),
      panel(43,37,'775','665','55P','PP'),
      panel(34,43,'.0QQQTTQP','.0PPSTUTP','..00PQQPP','..1234432','..2344321','.12343232','123432334','1233.2343','1.2.1.332','.2...2.1.'),
      panel(47,24,'.STUT','.TVUQ','.SUTQ','..QP'),
    ],
  },
  eanasir: {
    // Limestone is warm in the light and rose-grey in the recesses. Keep the
    // tiny almond eyes underneath an unbroken brow. Three stepped waves on
    // the beard and a long wool fold read from the size of the field card.
    palette: {
      0:'584c4b', 1:'75655d', 2:'a08c78', 3:'c5ae91', 4:'e8d1ad',
      5:'8d7465', 6:'cfb291', 7:'f0d7b0', 8:'a08d77', 9:'e3ccb0',
      P:'64483d', Q:'9c6346', R:'c98b59', S:'e4b47d', T:'527067',
      U:'899b87', V:'bcad8c',
    },
    // The braided leather also passes behind the hand and survives as a
    // separate piece when dropped. Give its two native inks the same patina.
    dyes: { '5b483a':'483634', '8d6c50':'875e47' },
    patches: [
      panel(33,13,'...1..22..1','...2334443..','.1234444433.','123444333332','123333233332','.22122322122','.26766366762','.25055355052','.22553635522','.23336633332','123336763332','..232555232','..123222321'),
      panel(34,24,'..1222232221','..2344334432','..1223223321','..012211221.','..1234434321','..1223332321','...011211210','...12343221','....1222210','.....01110'),
      panel(29,34,'......2342','....233210','..2.11100.','....0P0...'),
      panel(43,29,'..PP.P...','..QQR.P..','..QRSS.QP','.PQRSSR.QP','.PQQRRS.QP','.PQQQRRR.PP','..PPQQRR.P.','...PQQR.QP.','....PQQ.QP.','.......PP..'),
      panel(33,40,'.........2334','........23443','......2334432','....233443221','..233443221..','234443221....','4433221......'),
      panel(31,46,'..122332..12233','.1223432.122343','1234432..123432','123432..123432.','12332T..12332T.','122TU..122TU...','22UV..122UV....','.UV...22UV.....'),
    ],
  },
};

export function withCasterSurfaces(id, spec) {
  const design = surfaces[id];
  if (!design) return spec;
  return {
    ...spec,
    dyes: { ...spec.dyes, ...design.dyes },
    palette: { ...spec.palette, ...design.palette },
    materialDyes: [...(spec.materialDyes ?? []), ...(design.materialDyes ?? [])],
    patches: [...spec.patches, ...design.patches],
  };
}
