// Coordinates on the first native idle pose. Transparent cells leave the cloth,
// outline and metal beneath a detail visible.
const patch = (x, y, rows, mix = 0.84) => ({ x, y, rows, mix });

// Small colour neighbourhoods keep the same material through separately drawn
// release and fall frames, even when an engraved detail turns out of sight.
const dye = (from, to, tolerance) => ({ from, to, tolerance });

export const companyRefinements = {
  trailblazer: {
    name: 'Waxed Wayfarer',
    palette: { a:'34483c', b:'527057', c:'7e966d', d:'b2b686', s:'463832', t:'89674e', u:'bb9d6f',
      A:'304638', B:'55745b', C:'839b72', D:'bdbe90', E:'735140', F:'c99463', G:'e7cb8f' },
    materialDyes: [
      dye('47522c', '414d36', 27), dye('6b783d', '67754f', 36), dye('949f56', '93a273', 35),
      dye('78a150', '829a6e', 38), dye('54823e', '5e7b5d', 34), dye('1a5538', '395c4a', 28),
      dye('113e2e', '324735', 24), dye('7a5731', '947454', 24), dye('6c2d1b', '764532', 21),
    ],
    patches: [
      // The short copper fastening catches the same warm light as her braid.
      patch(33, 38, ['CB.C..', 'BFGEC.', '.EFBC.', '..ACB.'], .93),
      // The returning cloak shows a second plane at the shoulder and split hem.
      patch(26, 44, ['.....a..','....cba.','...ccba.','..cdbba.','.cdbbaa.','bcbaba..','aa..a...']),
      patch(35, 44, ['bcdcbba','ccbbacb','aba..ab']),
      patch(44, 38, ['u.','t.','s.','u.','t.'], 0.72),
      // Back folds step down into a single shaded split.
      patch(26, 45, ['....BCC', '...BCDB', '..BCDB.', '.BCBA..', 'BBA....'], 0.86),
    ],
  },
  thornkeeper: {
    name: 'Willowbark Warden',
    palette: { a:'323e26', b:'556134', c:'818746', d:'ada560', u:'bc9b6a', t:'786541', s:'4b382c',
      A:'304331', B:'59683e', C:'8b9156', D:'b7ae78', E:'827063', F:'c5ad90', G:'e2d4b7', H:'b08842' },
    materialDyes: [
      dye('246329', '3b5735', 26), dye('4f8b24', '617743', 32), dye('72a52e', '88924d', 34),
      dye('908c3e', '8c8d55', 32), dye('68652b', '646a41', 28), dye('84452f', '88694d', 26),
      dye('723a2b', '74563e', 22),
    ],
    patches: [
      // Layered lance-shaped leaves form a short mantle around the beard.
      patch(30, 32, ['....d...', '...dcb..', '..dcbca.', '.dcbdcba', 'cbbdcbaa','a.ccb...','..aa....']),
      patch(34, 42, ['..dcbaa','..cbdcb','.dca.cba','dcb..bca','cba..acb','ba...acb','a....aba']),
      patch(40, 44, ['...d.','..dcb','..cba','..bcb','..acb','...ba']),
      // The druid binds the staff at its elbow with three overlapping willow strips.
      patch(47, 30, ['.u.','tt.','su.','.t.','us.','ts.'], 0.8),
      // Cream beard turns in front of the dark collar, one clean ochre leaf behind it.
      patch(36, 30, ['..FGG.', '..GFE.', '..EFF.', '.ABEFG', 'A..EFF', '....FE', '....AE'], 0.9),
      // Staff lantern has one core enclosed by amber and willow.
      patch(47, 23, ['.HC..', 'HDFH.', 'HGDH.', '.HCB.'], 0.77),
      // Overlap of two connected leaf clusters on the shoulder.
      patch(31, 33, ['...DCB', '..DCBA', '.CBA..', 'CB....'], 0.83),
    ],
  },
  wraith: {
    name: 'Sable Shroud',
    palette: { a:'26243b', b:'43465a', c:'616d7b', d:'89949e', v:'483850', p:'735470', l:'96718b',
      A:'232133', B:'3d3e52', C:'697783', D:'8c969f', E:'d9c6d4', F:'9a90ab' },
    materialDyes: [
      // Sable wool and moonlit steel follow the turning shape of the falling shroud and knives.
      dye('5d4074', '66546c', 43), dye('333358', '434556', 39),
      dye('462356', '4b364d', 33), dye('7e81a6', '889199', 34),
      dye('929bc0', '9ca5b0', 36), dye('3a3b63', '4f5367', 31),
    ],
    patches: [
      // A broken stripe turns down the cowl with the fabric, ending before the eye.
      patch(38, 27, ['......ccb..','....ccddcb.','..bcccbcccb','bcccbbaabcc','..baa.bc...','....bcba...','....cb.....']),
      patch(32, 34, ['...pplp..','..ppvpp..','..v..v...','.ppv.....','ppv......','vv.......']),
      // Pale inner folds follow the trailing, floating robe into its separate points.
      patch(37, 41, ['.......lp..','......lpv..','......pc...','.....lcb...','....lcb....','...pcba....','..pcb.pv...', '.pcc.pp....','pcb.ppv....','bv.pv......']),
      patch(41, 35, ['.cbb','dcba','cbaa','baa.'], 0.76),
      // Pale spectral eye catches beneath the double cowl.
      patch(43, 28, ['.CCDDC', 'CCCBB.', 'CBBAA.', 'BBAAAA', 'AA..EE', '....FA'], 0.98),
      // Silvery fold curves along a sleeve seam.
      patch(38, 36, ['..DC', '..CB', '.CBA', 'BA..'], 0.82),
    ],
  },
  gravebinder: {
    name: 'Barrow Cantor',
    palette: { a:'352334', b:'593750', c:'84556d', d:'a47e88', n:'4b403d', t:'8a7361', h:'bbab8e',
      A:'392737', B:'63425a', C:'966e80', D:'c5af9c', E:'e0cbb5', F:'947862' },
    materialDyes: [
      // The turned-back plum mantle and the worn wood of the fallen staff retain their own shade ramps.
      dye('882872', '86526e', 41), dye('551456', '56384f', 37),
      dye('4a395d', '54465b', 32), dye('6e3426', '76543f', 26),
    ],
    patches: [
      // An ash-grey rib crosses the raised mantle. The lining folds under it in plum.
      patch(30, 25, ['.....bb..','....ccb..','...ccba..','..dcbaa..','.cbbab..','bbaab...','aa.b....']),
      patch(34, 31, ['..dcccb.','.dcbbbca','cbbabbab','baabh...','a.bc....','..c.....']),
      // Interrupted rows of bone stitching and a deeper inner fold on the long tabard.
      patch(35, 42, ['..bcdh.','..bcct.','..bccn.','.bbct..','.bcdh..','bccch..','bcct...','bccn...','cct....','cb.....']),
      patch(27, 44, ['....b.','...cb.','..ccb.','.ccba.','ccbba.','bbaa..','..b...']),
      patch(47, 32, ['.h.','.t.','nt.','ht.','tn.'], 0.76),
      // A muted binding turns down the cowl, clear of the cheek.
      patch(37, 28, ['.BCCC.', 'CCBA..', 'BAA...', 'A..ED.'], 0.84),
      // Plum cuff ends before carved bone and the deeper staff grip.
      patch(44, 35, ['.BBBF', '.CCEF', '.DEEF', '.ABBF', '..AF.'], 0.96),
      // Three broad tiers of mantle lining replace scattered violet glints.
      patch(32, 31, ['..BCCC', 'BCCBBA', 'CBBA..', 'BA....'], 0.85),
    ],
  },
  arcanist: {
    name: 'Indigo Scholar',
    palette: { a:'292949', b:'3e4674', c:'586da5', d:'899abe', l:'c4bbb1', t:'9c7448',
      A:'29273c', B:'404b74', C:'607ba0', D:'929fb4', E:'b99569', F:'dcb484' },
    materialDyes: [
      dye('2b5dc7', '667da9', 52), dye('21379e', '434e80', 45), dye('1d2179', '30335d', 37),
      dye('1b1050', '272544', 25), dye('702a6b', '64415f', 33),
    ],
    patches: [
      // A pleat turns back toward the tip of the hat, above a woven, stepped band.
      patch(35, 19, ['....cbb....', '..bccddb...', '.bcbcccdb..','ba..bcccb..','....abbccb.','.....abbcca']),
      patch(38, 25, ['....bdc.', 'abccdlta','ccddlt..','abba....'], 0.75),
      patch(36, 28, ['....bcdddccba','..bcccbba....','bcbba........'], 0.78),
      // The dark robe opens from a fastened shoulder into two different silk facings.
      patch(34, 35, ['...dcba','..dcbac','.bcbaa.','bcbb...','cba....','ba.....']),
      patch(36, 47, ['...cbd','..bccd','.bccdc','.bcdcb','bcdlbt','cdtb..'], 0.82),
      patch(44, 46, ['.bcd.','.bcd.','abcda','bccda','ccldb','.cdtb'], 0.76),
      // A bound hat brim runs above the eyes; only the near bend catches light.
      patch(36, 27, ['....CCCCDDCB', '..CCDDDCCCBB', 'CCCBBAAAAA..', 'BBAA........'], 0.91),
      // The face sits in an indigo shadow on the far side of the brim.
      patch(39, 31, ['.BACEE', 'BA..FE', 'A...EF'], 0.69),
      // Old gold runs along the fastening; the hatband shades its lower edge.
      patch(43, 24, ['..BB.', '.CEEB', 'BBFE.', 'BBBB.'], 0.78),
    ],
  },
  praetorian: {
    name: 'Palatine Guard',
    // The sliver of burgundy fastening the plume to the helmet was exported
    // at alpha 70. This packed texel is unique to the knot in each drawing.
    opaqueTexel: 0x462c2150,
    palette: { a:'493e39', b:'796954', c:'ac946b', d:'dcc292', v:'4f5354', m:'818787', h:'b9bbad', r:'993d39', l:'d1684a',
      A:'493e38', B:'766750', C:'a88c62', D:'d4bc87', E:'53595a', F:'858d88', G:'b7beb2',
      n:'642e41', R:'ad423d', u:'db7652', s:'677482', S:'a2b3b6', I:'e5dcc3' },
    materialDyes: [
      dye('e89913', 'af966c', 45), dye('c6750f', '947851', 34), dye('a3600f', '71593d', 27),
      dye('d0b799', 'b0afa0', 37), dye('b89d88', '8d9288', 29), dye('24243f', '354147', 19),
      dye('e20101', 'b0493b', 52), dye('990002', '883730', 39), dye('600103', '55272c', 30),
    ],
    patches: [
      // The long scutum has a narrow bronze lip, a steel panel and a raised central rib.
      patch(42, 35, ['..cdd..','.cbbcc.','dbvmmb.','cbvmmbc','cbvmhbc','cbvmmbc','cbmhhbc','cbvmmbc']),
      patch(42, 43, ['cbvmmbc','cbvmmbc','cbvmhbc','cbvmmbc','cbmhmba','.bvmbba','..bccb.']),
      // Layered felt at the base of the plume and two joined lames below the gorget.
      patch(29, 26, ['...rrllr','..rrllra','.rrrlra.','rrlraa..','rrraa...','raa.....'], 0.75),
      patch(34, 39, ['..hhmma','hmvvmm.','vmmhhma','.vvvma.'], 0.72),
      // Single domed boss and turning metal face on the scutum.
      patch(42, 36, ['.CDDCC.', 'CDGFEFB', 'CDGEEFB', 'CDGEEFB', 'CDFEEFB', 'CDFGGFB', 'CDFGGFB', 'CDFEFEA', 'CDFEEEA', 'CDFEEEA', 'CBFEFEB', 'CBFEEFB', '.BCFFC.', '..BCCB.'], 0.95),
      // The lacquered red field recedes on either side of a single steel boss.
      patch(41,35,['..CDDDCC','..DRRrrC','.CDRIRnC','.CDRDrnC','.CDRRDnC','.CDRRrnC',
        '.CDsSGDC','.CDIISsC','.CDsSEsC','.CDnRrnC','.CDnDRnC','.CDDrRnC','.CDRrRnC',
        '.CCRrRnC','..CrrnCB','..CDDCC.'],1),
      // A stepped crest rooted in the brass band, a brow ridge and a strong cheek guard.
      patch(29,25,['...nrRRu','..nRRuuu','.nRRuurR','nRRuurnn','nRuurn..','nRrrn...','nrnn....'],.99),
      patch(33,28,['....SSSIIS','...sSIIISS','..sSGISSss','.BDDSsssEE','.BCDDDDCCB',
        '.AnEEEEnnA','..BCEsSB.C','..ABEsSD.C','...ABssCBD','....ABCCB.'],.97),
      // Beneath the helmet, gorget lames cast a short shadow.
      patch(35, 36, ['...GGF', '..FFEB', '..EBA.'], 0.82),
    ],
  },
  seraph: {
    name: 'Vesper Mantle',
    palette: { a:'66544b', b:'92795b', c:'c6aa78', d:'e3ce99', e:'f4e8c0', m:'9ba6a8', h:'cbd0cb',
      A:'4d4b4b', B:'827760', C:'b39d72', D:'e1c58c', E:'eee2bd', F:'969fa5', G:'d7dcd8' },
    materialDyes: [
      dye('e4ad3e', 'c6ac7a', 39), dye('9d7220', '957d54', 30), dye('644819', '665440', 26),
      dye('fde4b1', 'e3d6b4', 21), dye('795008', '78613c', 25),
    ],
    patches: [
      // Layered feather-shaped folds on the leading edge of the illuminated mantle.
      patch(23, 39, ['.......ba','......cdb','.....cdca','....cdeba','...cddba.','..cdeba..','.cddba...','cdedbc...','ddbcda...','b.cdba...']),
      patch(38, 45, ['.edc.', '.dcba','.dedb','ddcba','dcba.','cba..'], 0.74),
      // Hammered impressions follow the curve of the shield without crossing the sword.
      patch(47, 38, ['...ed.','..dcba','.dcccb','cbaaac','cbcecb','.bcdc.','.ccba.','.bcb..','..b...'], 0.85),
      patch(33, 33, ['.ehhm','ehhmc','mmcbc','.bc..'], 0.66),
      // A warm shield face sits in shadow beneath the silver blade.
      patch(47, 37, ['...ABCD', '..AABCD', '.AABCDC', 'AABCDCB', 'ABCCDBC', 'BCCDDCC', '.CCDCBC', '.BCDBB.', '..BCBB.', '..ABB..'], 0.94),
      // A cold blade edge leads to the guard above the shield.
      patch(42, 38, ['.....FG', '....FG.', '...FGA.', '..FGA..', '.FGA...', 'FGA....'], 0.86),
    ],
  },
  boltguard: {
    name: 'Greylock Arbalist',
    palette: { a:'303039', b:'4c4c57', c:'697586', d:'9299a1', s:'513b30', t:'88654b', u:'b29569', x:'72737d', h:'c5b798',
      A:'353440', B:'535663', C:'77818a', D:'9da8a7', E:'6b5549', F:'aa8e73', G:'d3b091' },
    materialDyes: [
      dye('464e6d', '606a77', 36), dye('353b57', '49545f', 28), dye('2a2f48', '383e49', 20),
      dye('704029', '947659', 26), dye('573124', '725943', 22), dye('757485', '9b998d', 24),
      dye('414966', '596572', 28),
    ],
    patches: [
      // Soft hat crown and a weathered, two-piece band above its downturned brim.
      patch(34, 28, ['....bccb...','...bccdcb..','...cbbccb..','.stttuttsss','bbuuttsbcbb'], 0.85),
      // A crossbowman's quilted jack, with the skirt falling open behind his left boot.
      patch(32, 44, ['....tutta','...bbcab.','..bccbab.','.bccbaba','.ccbab..','cccba...','bcbc....','..ab....']),
      patch(36, 38, ['.cdcb.', 'bcbbc.','abcbc.','.a.bt.','.ttus.'], 0.76),
      // Horn and steel sit flush on the original stock and leave its string visible.
      patch(44, 42, ['..t....','.uhxt..','btuxuh.','.sbtt..'], 0.85),
      // Low-value felt brim over a warm, readable cheek.
      patch(37, 31, ['..FFEE..', 'DCCBBBBA', 'BBAAAAA.', '.....FG.'], 0.9),
      // The grey locks turn warm in shadow along the edge of the cold jack.
      patch(34, 35, ['.DDCCB', 'DCCBE.', 'CBBE..', 'CBE...', 'BE....'], 0.89),
      // Separating shadow beneath the horn stock.
      patch(42, 42, ['...BCCC..', '.EABBBDDA', 'EBAEFFFFA', '.AAEEABBE', '....AB.CD', '.......D.'], 0.91),
    ],
  },
  swordbearer: {
    name: 'Fluted Man-at-Arms',
    palette: { a:'363749', b:'505266', c:'788696', d:'adb5ba', e:'e2e2d6', w:'bb9a65', t:'75553d',
      A:'343546', B:'586173', C:'818e9b', D:'b4c0c4', E:'d8dcd6',
      n:'23384c', r:'365573', R:'4d7490', g:'997648', G:'d6b479', I:'f4dfb2' },
    materialDyes: [
      // Turn the warm sheet highlights and violet half-tones into the same cool plate as the fluting.
      dye('cec5ca', 'b4c2c5', 42), dye('5e5a7c', '535f72', 41),
      dye('393045', '343747', 33), dye('7d7288', '727f8c', 40),
      dye('faf4e8', 'e3e4da', 36),
      dye('faedde', 'e9eeeb', 32), dye('9693b0', '8596a3', 36), dye('837f9f', '708291', 27),
      dye('676188', '586b7a', 30), dye('38344a', '394552', 21),
    ],
    patches: [
      // The breastplate and spaulder have broad convex ribs with shadows underneath.
      patch(29, 33, ['....edc.','..cddcbc','.dccdcbb','ddcbccba','cbaddcb.','..dcbba.','...ba...']),
      patch(37, 36, ['...dc.','..dccb','.dccdc','dcbccb','.cbccb','..cbb.']),
      patch(44, 36, ['.ddc..','cdbdc.','dbbcdb','dbccdb','dccbdb','dcbbdb','dccbdb','dcbbdb','dcbbdb','.ccbb.','.bba..']),
      // The fuller narrows towards the point, leaving a continuous cutting edge below it.
      patch(34, 44, ['.ddc..........', 'cbccddd.......', '.bccccdde.....', '....ccbccdde..', '.......ccbcdd.', '..........cbd.'], 0.72),
      patch(32, 42, ['.wt.', 'wt..','tw..','.t..'], 0.72),
      // A convex vertical shield panel with a shaded inner lip alongside the breastplate.
      // A pale chevron lies broadside on the blue heater. The silver rolled
      // edge stays outside the field and the lower point turns into shadow.
      patch(43,35,['..BCCDBB','..CDEDCB','.BCCRRrB','.BDRRrrC','.BDRRrrC','.BDRIGrC',
        '.BDIIGGC','.BDIrrGC','.BDRrrrC','.BDRrrnC','.BCRrrnC','..CRrnCB','..CCrCB.',
        '...BCCB.','....CB..'],1),
      patch(36,26,['....CEDC..','..CDEDDCA.','.CDEDDCBA.','BCDCCBBAA.','BCDEDDCBBA',
        '.BAAAnnAA.','..CCBBrBA.','..BCCnCBA.','...BCnCBA.','...BBnAB..'],.97),
      patch(30,34,['...CDEDC','..CDEEDD','.CDEDDDC','BCCDCBCC','BCBBACCB','.BB..BCC'],.96),
      // Flutes spread from one lit breastplate ridge over a shaded lower flange.
      patch(37, 37, ['..DEDC', '.CDECB', 'BCDCCB', 'BCCCBB', '.CBBA.', '.BAA..'], 0.89),
    ],
  },
  sentinel: {
    name: 'Ashwood Watchman',
    palette: { a:'37423c', b:'5a6959', c:'8c9476', d:'c0baa0', s:'454855', m:'717c84', h:'a3afb0', w:'d5d5c8', t:'896949',
      A:'3f413e', B:'5d6653', C:'899078', D:'b3b298', E:'57606a', F:'879298', G:'bcc4c2' },
    materialDyes: [
      dye('673c28', '596555', 22), dye('794930', '79806a', 19), dye('8c5435', '8c9278', 23),
      dye('674d4f', '5c6458', 23), dye('cbc3d6', 'c5ccca', 24),
    ],
    patches: [
      // An ashwood face within the original metal rim; the short transverse straps
      // turn around the curved boards rather than crossing the watchman's hand.
      patch(43, 35, ['wcdd.','mcbdm','mcbcm','mcabm','hddmh','mcbcm','mcbcm','mbacm','mcbcm','wcddh','mcbbm','.cba.']),
      patch(34, 27, ['....whmm.', '...whmhmm','..whmhmm.','.hmhwwhh.','mmms.....'], 0.66),
      patch(36, 37, ['.whmh.','whmhm.','mmshms','mshms.','shms..'], 0.76),
      patch(34, 41, ['.tt.dd.','ttddtt.','..tt...'], 0.72),
      // A leather liner separates the grip from the shield. Metal straps wrap around the ash boards.
      patch(43, 35, ['.FGGD.', 'AECCCB', 'AECDCB', 'AEBCCB', 'AEFGFE', 'AEBCCB', 'AECDCB', 'AECCCB', 'AEBCCB', 'AEFGFE', '.EBCC.', '.ABB..'], 0.93),
      // The shaded inner cuff frames the steel wrist.
      patch(32, 40, ['.FGG', 'FGE.', 'EBA.'], 0.82),
    ],
  },
  eanasir: {
    name: 'Ur Wool Merchant',
    palette: { a:'5c4b41', b:'90785e', c:'b59e7d', d:'d4c2a1', e:'ece1c6', v:'445c5a', l:'72847b',
      A:'594a41', B:'80705b', C:'a79578', D:'c6b393', E:'e4d2b0', F:'757f70',
      H:'dfb182', J:'c99162', K:'ad7852', L:'825a41' },
    materialDyes: [
      // Limestone stays warm on the lit face and cooler in the shadow under carved relief.
      dye('cfb59a', 'd1bda2', 26), dye('887360', '82725f', 24),
      dye('ad9178', 'ad967d', 23), dye('302b27', '3c342d', 15),
    ],
    patches: [
      // Carved rows turn under the beard; the forehead, eyes and nose are untouched.
      patch(36, 24, ['.dcdcdc.', '.bababab', '.cdcdcd.', '.ababab.', '.dcdcdc.', '..babab.', '..cdcdc.', '...baba.'], 0.68),
      // A folded wool sash crosses the wrapped kaunakes at the hip.
      patch(33, 38, ['..........bdc.', '........bdecb.', '......bdecba..','....bdecba....','..bdecba......','bdecba........','cbba..........'], 0.83),
      patch(32, 46, ['.dcb....dcb..dcb','dcbb...dcbb.dcbb','cbb....cbb..cbb.','.b....dcbb..b...'], 0.78),
      // A quietly coloured stepped hem runs over, then under, the broad vertical pleats.
      patch(31, 50, ['..dlv..dlv..dlv.', '.dlv..dlv..dlv..','blv..blv..blv...','bb..bb...bb...b.'], 0.86),
      patch(31, 28, ['.dd.','dcb.','cba.','bc..','b...'], 0.68),
      // Carved locks taper under the lighter mouth, leaving a shadow on the chest.
      patch(36, 24, ['.DDEED.', 'CCCBCCA', 'DCDDCDB', 'CBCBCCB', '.DCDDCA', '.CBCBBA', '..CDCBA', '..BBAA.'], 0.88),
      // The crossed wrist throws a shadow on the wool wrap.
      patch(33, 34, ['..DDECB', 'CDDCBA.', 'CCBBA..', 'BAA....'], 0.83),
      // Down the front of the tunic each raised pleat turns from warm stone into shadow.
      patch(33, 46, ['.DCC..DC', 'DCCB.CDC', 'DCB..DCB', 'CB...CB.', 'B....B..'], 0.86),
      // A shallow warm cut under the nose separates the face from the carved beard.
      patch(36, 20, ['...CD.', '..CDE.', '..BBC.', '...AB.'], 0.83),
      // The upper copper face catches warm light; its bottom edge shades the stone wrist.
      patch(43, 30, ['..KH...', '.KJJK..', '.JHKKL.', '.KKLLA.', '.LLAA..', '.ECBA..'], 0.89),
    ],
  },
};
