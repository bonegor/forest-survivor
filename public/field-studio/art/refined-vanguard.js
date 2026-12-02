// Local paint studies on the production idle poses. Each block follows its own piece of kit.
export const vanguardRefinements = {
  knight: {
    name: 'Fluted field plate',
    palette: { a:'333242', b:'596175', c:'8b98a7', d:'ccd0cd', e:'e1ddd0', f:'49404a', g:'93685b',
      A:'282433', B:'515466', C:'9aa7af', D:'d6d9ce', E:'886750', F:'c4a78b',
      R:'74323c', T:'b64140', U:'d9694b', q:'384753', Q:'718a99', I:'ece0bf', G:'a18564' },
    dyes: { 'e81f00':'bc3e31', '900200':'762a29', 'ff5b00':'de6241' },
    materialDyes: [
      // The visor, cuirass and blade share a cool steel ramp even when their planes turn.
      { from:'9085a3', to:'8592a1', tolerance:31 }, { from:'54496c', to:'4d5369', tolerance:32 },
      { from:'e2ccd9', to:'c5cace', tolerance:31 }, { from:'332638', to:'33313d', tolerance:24 },
      { from:'006ee0', to:'34465a', tolerance:17 }, { from:'ff901e', to:'c48b63', tolerance:18 },
      { from:'ffcc78', to:'dcc499', tolerance:18 },
    ],
    patches: [
      // The brow turns away from the light above the existing eye slit.
      { x:38, y:20, rows:['..cd','cdddc','..bcca','....ba'], mix:.81 },
      { x:33, y:29, rows:['...bc','..cdd','.cdbb','bcb.a'], mix:.90 },
      { x:38, y:30, rows:['cd..','bcdc.','abccd','.abcb','..abc'], mix:.87 },
      // A narrow rolled rim and raised boss belong to the shield, ahead of the sword.
      { x:44, y:30, rows:['.bc..','bbcc.','af.bc','agb.c','abf.c','.fb.b','.ab.b','..bb.'], mix:.91 },
      { x:34, y:41, rows:['.cd.','cdb.','bb..','bc..','c...'], mix:.84 },
      // Brow lip and recessed visor above the cheek.
      { x:39, y:22, rows:['.CDDD', 'BCBB.', '.AAAA', '..EFE', '..FF.'], mix:0.94 },
      // Shield liner behind the sword hand.
      { x:43,y:30,rows:['..BCCB.', '.BQCDBG', '.qTTUCB', '.qTTTCB', '.qTRTCB', '.qITICB',
        '.qIIICB', '.qTRTCB', '..qRTCB', '..qRTB.', '...qqB.'],mix:.99 },
      // Warm lining under the split mantle; a single continuous fold passes the elbow.
      { x:27,y:31,rows:['.......TU','......TUU','.....TUTT','....TUTTR','...TUTTRR',
        '..TUTTTRR','.TTUTTRRR','.TUTTRRTR','TTTTRRTTR','TTTRRTTR.','TTRRTTR..','TRRTTR...'],mix:.96 },
      // The return of the breastplate under the gorget follows the cape fastening.
      { x:32,y:29,rows:['...BCCQ.', '..CDDCBC', '.CDQQCBD', 'BCDqqCCD', 'BCqqBCCQ', '.BBqBQB.'],mix:.95 },
      // The blade leaves a dark guard before its single cutting edge.
      { x:35, y:36, rows:['EFA..', '.EDD.', '..BCD'], mix:0.88 },
    ],
  },
  archer: {
    name: 'Oiled trail leathers',
    palette: { a:'2b3028', b:'47553a', c:'758052', d:'a9a274', e:'634236', f:'966a49', g:'c39265', h:'d9c79b', i:'efddad', j:'384c3b',
      A:'333927', B:'687348', C:'a5ab73', D:'5a3b30', E:'bd815c', F:'e5b48a', G:'845839' },
    dyes: { '47522c':'394c39', '6b783d':'536c4e', '949f56':'889a70', 'd2c393':'e7d4a4' },
    materialDyes: [
      // Horn, oiled wood and rawhide share a restrained ramp in the released and grounded bow.
      { from:'9e8c60', to:'b8a37b', tolerance:17 }, { from:'3e2731', to:'46342e', tolerance:15 },
      { from:'733e39', to:'83553c', tolerance:19 }, { from:'b86f50', to:'ae8057', tolerance:17 },
      { from:'d77643', to:'c28758', tolerance:15 },
    ],
    patches: [
      // Stiff fletching and the stitched lip of the leather quiver.
      { x:29, y:34, rows:['.jj.','hij.','ghii','.jgh','.jbb'], mix:.98 },
      { x:35, y:37, rows:['.cc...','cbed..','.cgef.','..egfe','...efg','....ee'], mix:.93 },
      { x:37, y:42, rows:['...ff','eeeg.','.babe','cbb..'], mix:.88 },
      { x:28, y:42, rows:['...bc','..bcc','.bcda','bcdb.','bbb..','..a..'], mix:.86 },
      // Pale horn nocks catch light at the curve of the existing bow.
      { x:44, y:34, rows:['..h.','.hg.','.g..','.f..','g...'], mix:.86 },
      { x:32, y:50, rows:['ffg','eef','.ef','.ee'], mix:.80 },
      // Rolled edge across the brow; the warm cheek turns into hood shadow.
      { x:35, y:29, rows:['....BBB.', '..BBCCC.', '.BCCCBBB', 'BCCBAAA.', 'CBA.....', 'BA......'], mix:0.94 },
      // Leather wrist, short grip and horn nock stay separate.
      { x:43, y:42, rows:['...Gg..', '.GGBh.', 'EEGA..', 'FFDA..', '.DG...', '.g....', 'h.....', 'g.....'], mix:0.9 },
      // Turned seam and split in the outer cloak.
      { x:28, y:44, rows:['..BCC', '.BCBA', 'BCBA.', 'BBA..'], mix:0.8 },
    ],
  },
  mage: {
    name: 'Ivory travel mantle',
    palette: { a:'1b2a49', b:'354f72', c:'6984a0', d:'93a6b0', e:'b4a99b', f:'ddd1b7', g:'f3e7cb', h:'997849', i:'caa975',
      A:'33394e', B:'667186', C:'c0c5c1', D:'e7ded1', E:'937951', F:'c2a06c' },
    materialDyes: [
      { from:'0a1971', to:'293254', tolerance:40 },
      { from:'0e3aa6', to:'40587c', tolerance:49 },
      { from:'1359c3', to:'526d92', tolerance:43 },
    ],
    patches: [
      // Split hems of the ivory over-robe lap over an indigo under-tunic.
      { x:35, y:43, rows:['...df','..dgf','.dgg.','.ffg.','dff..','dfg..','ff...','fg...','fe...'], mix:.92 },
      { x:39, y:46, rows:['..aab','..aab','.aabd','.abc.','.abc.','abcf.','abg..','ab...'], mix:.96 },
      { x:46, y:44, rows:['f...','ef..','df..','bfg.','.df.','.dfg','..df','..bf','..bb'], mix:.85 },
      { x:35, y:35, rows:['.dgg.','dfgfa','ef.bh','.b..i'], mix:.83 },
      { x:37, y:40, rows:['...hii.','..ih.ih','.hf..hh','..a..a.'], mix:.87 },
      // An indigo bound hem turns across the light skirt, with a single line of old gold.
      { x:32, y:49, rows:['......ia','....iia.','..hhaa..','.bha....','.bb.....'], mix:.96 },
      { x:47, y:39, rows:['..ig','.iib','abc.','.fg.'], mix:.93 },
      { x:33, y:44, rows:['i.','he','h.','i.'], mix:.81 },
      // Bound ivory hood tips over the shoulder above a recessed collar.
      { x:39, y:26, rows:['.CDDD', 'CCBBC', 'BBAA.', 'BA...'], mix:0.84 },
      // A shadow under the beard separates it from the mantle.
      { x:41, y:32, rows:['...CD', '..DCC', '.CBBA', 'BAAA.'], mix:0.88 },
      // A brass fastening sits across the two cloth planes.
      { x:39, y:38, rows:['.FFEB', 'EFBA.', 'BA...'], mix:0.83 },
    ],
  },
  rogue: {
    name: 'Tideworn shroud',
    palette: { a:'222035', b:'36334b', c:'504b68', d:'706b83', e:'8a8797', f:'264955', g:'37676a', h:'578988', i:'67586e',
      A:'191925', B:'323246', C:'5c6477', D:'85889c', E:'79bdba', F:'3a888a' },
    materialDyes: [
      // Thread the same tide-grey, teal, and steel tones through twisting cloth and the abandoned blades.
      { from:'5f3766', to:'65516d', tolerance:37 }, { from:'44274b', to:'433b52', tolerance:32 },
      { from:'2e4e60', to:'30515a', tolerance:29 }, { from:'508e96', to:'609593', tolerance:36 },
      { from:'3a4466', to:'43485a', tolerance:20 }, { from:'5a6988', to:'667481', tolerance:26 },
      { from:'c0cbdc', to:'c1d2cb', tolerance:26 },
    ],
    patches: [
      // A cut-on hood, with the lining turned back from the eyes.
      { x:43, y:27, rows:['....cdd','...cddd','..cded.','.cdcb..','ddb....','b......'], mix:.87 },
      // The long pennants are fabric, lit on their upper fold and dark underneath.
      { x:29, y:36, rows:['........bcd','.....bccdc.','...ccddcb..','.cdccbb....','cfgff......','ghg........'], mix:.90 },
      { x:36, y:43, rows:['.....ic','...bcc.','..bcgg.','.cghgf.','bgg....'], mix:.83 },
      { x:40, y:46, rows:['......bci','.....bci.','...bccib.','..ccibb..','.cci.b...','cb..b....'], mix:.91 },
      { x:46, y:37, rows:['bcdd.','.cdeb','..bbc','...ab'], mix:.76 },
      // Under the turned hood the eye slits sit in charcoal lining.
      { x:48, y:29, rows:['CCDDB.', 'BBCBAA', 'BAAA.A', 'A.E..F', '..F..A'], mix:0.9 },
      // One moonlit knuckle marks the start of the dagger.
      { x:51, y:39, rows:['.CB..', 'BDC..', '.BB.A'], mix:0.88 },
      // A teal lower fold passes under a broad smoke-grey ridge.
      { x:30, y:36, rows:['.....CCD', '...CCBBA', '.BBBAAF.', 'BFFFA...'], mix:0.78 },
    ],
  },
  necromancer: {
    name: 'Mourning wool',
    palette: { a:'252231', b:'373448', c:'51495e', d:'6d6171', e:'86808c', f:'49314e', g:'6c476b', h:'94697e', i:'917257', j:'c8b391', k:'e1cfab',
      A:'332c34', B:'665348', C:'9f886d', D:'d5c5a0', E:'b78270', F:'dec0a3' },
    materialDyes: [
      // Heavy mourning wool and bone on the cane retain their colours as the coat turns.
      { from:'41385d', to:'51495d', tolerance:32 }, { from:'592b87', to:'674462', tolerance:39 },
      { from:'2d2842', to:'363345', tolerance:29 }, { from:'ce9b63', to:'bd9f7e', tolerance:31 },
      { from:'f9da9b', to:'dfc9a4', tolerance:30 },
    ],
    patches: [
      // Heavy wool drops from the shoulder in continuous, overlapping folds.
      { x:32, y:33, rows:['.......cd','.....ccde','...cdedc.','..cddcb..','.ccbb....','bb.......'], mix:.93 },
      { x:30, y:41, rows:['.....bc','....bcc','...bcdc','..bcdc.','.bccdc.','.bcdc..','bcdcb..','bccb...','bcc....','bc.....'], mix:.90 },
      { x:38, y:41, rows:['...h','..gh','..gf','..gf','.agh','.agh','.fgh','.fg.','fg..','gf..','f...'], mix:.88 },
      { x:38, y:28, rows:['....cd','...cde','..cde.','.cdc..','bcb...','bc....'], mix:.80 },
      // Carved bone over the existing cane and a rubbed highlight on its grip.
      { x:44, y:35, rows:['......','..jkk.','ji..jj','.....i'], mix:.86 },
      { x:44, y:43, rows:['i.','jh','ii','j.'], mix:.82 },
      // The book has a parchment block, leather cover and a dark clasp.
      { x:43, y:36, rows:['.CCDCCA', 'CCCDDEC', 'BBBBACB', '....ABC'], mix:0.95 },
      // Pale knuckles curl over the spine with a deep seam beneath them.
      { x:42, y:40, rows:['.EFF..', 'FFEB.A', 'EAABCC'], mix:0.9 },
      // The hood edge is darker than the bone cheek under it.
      { x:40, y:29, rows:['..BBA', '..BC.', '.BA..', 'BA...'], mix:0.8 },
    ],
  },
  paladin: {
    name: 'Pilgrim marshal',
    palette: { a:'4d3437', b:'793c3d', c:'a3514c', d:'c46e58', e:'674c34', f:'967444', g:'b99860', h:'dfc58a', i:'f1dba4', j:'746775', k:'a8a2a5', l:'dfd7c8',
      A:'49383a', B:'795743', C:'a98657', D:'d1b377', E:'e9d6a1', F:'6c6069', G:'aca4a0',
      n:'5e2939', r:'963f49', R:'bf5c51', I:'fff0c1', S:'e4ce94', t:'bd8452', T:'f2b489' },
    materialDyes: [
      { from:'f8c547', to:'c5a56b', tolerance:53 },
      { from:'bd7c27', to:'9c7950', tolerance:50 },
      { from:'f8e29c', to:'e0c999', tolerance:35 },
    ],
    patches: [
      { x:32, y:27, rows:['....cd.','...cdcb','..ccc..','.ccba..','.cb....','bb.....'], mix:.85 },
      { x:35, y:40, rows:['c....','dc...','ccb..','.dcb.','.ccb.','.bcdb','..cda','..ccb','..bca','...ba'], mix:.92 },
      { x:30, y:36, rows:['..ghh','ghhi.','hgfe.','.e...'], mix:.84 },
      // The shield's broad centre is a convex brass face bounded by a rolled rim.
      { x:42, y:36, rows:['.ghi.','gihi.','hhhgg','hgffg','gfeeg','hgffg','.gffg','.gff.','..gfg','..gg.','..g..'], mix:.85 },
      { x:30, y:49, rows:['.kl.','.ll.','.kj.','.jk.','kk..'], mix:.80 },
      // Shield crown, raised brass face, grip-side shadow and lower bevel.
      // Gilt pilgrim sun on a garnet field, enclosed by the existing brass bevel.
      { x:41,y:34,rows:['...CDDC.', '..CDSSDC', '..DrrrDC', '.ADrSrDC', '.ADrIrDC', '.ADSIDDC',
        '.BDSISDC','.ADrSrDC','..DrSrDC','..DrrrCC','..DrrnCB','..CrrnCB','...DnrC.','...CnC..','....CB..'],mix:1 },
      { x:30,y:31,rows:['...Rrrb','..rRdbb','.rrdcb.','rrdcb..','rccbn..','ccbn...'],mix:.97 },
      { x:32,y:34,rows:['..hEEi..','.CEEElGF','CEGCklll','DGDGllkF','CBGllkFF','.BBkGFF.'],mix:.96 },
      // Silver collar and a dark edge where the red coat meets the plate.
      { x:34, y:37, rows:['..GGE.', 'DFGA..', '.AB...'], mix:0.83 },
      // The silver waist turns into the red tabard. Its split hem lies over the cuisses.
      { x:34,y:40,rows:['.GGlGF.', '.FGGFF.', '.BBCBBA', 'BCDECCA', '.ABcbba', '.gfccba', 'gfhcdbA', 'gf.cdbA', 'f..cbba', '...cba.'],mix:.94 },
      // A leather cuff separates the sword from the brass shoulder.
      { x:29, y:41, rows:['.CD..', 'DCG..', 'BFG..', '.AB..'], mix:0.86 },
    ],
  },
  druid: {
    name: 'Alderwood traveller',
    palette: { a:'233528', b:'39503a', c:'566e43', d:'768952', e:'9caa6c', f:'b6bd85', g:'55382d', h:'81563c', i:'ae8058', j:'c5a57c',
      A:'293b2e', B:'586747', C:'819165', D:'a8af81', E:'958873', F:'d9caae', G:'f1e3c9',
      H:'ad7552', J:'d49d72', K:'845c48', L:'513e39' },
    materialDyes: [
      { from:'9bbd2c', to:'92a465', tolerance:50 },
      { from:'6d9724', to:'718951', tolerance:53 },
      { from:'397023', to:'496c43', tolerance:43 },
    ],
    patches: [
      // A sewn leaf edge follows the natural taper of the hood, clear of the face.
      { x:34, y:29, rows:['...bcc.','..cdee.','.bcccef','..ddcf.','.ccef..','cdef...','cef....','cf.....'], mix:.89 },
      { x:29, y:39, rows:['......cdde','.....cdeef','....cddeb.','...bddcb..','..bcceda..','.bcdeed...','..cdeeb...','.bcdda....','bcca......'], mix:.91 },
      // The hanging end of the garment rolls back on itself below the elbow.
      { x:29, y:47, rows:['..cde..','.cddfec','.cbdec.','bcbcc..','cbcb...','b.a....'], mix:.86 },
      { x:40, y:41, rows:['.hii.','hihhg','iihgg','hggg.','.gg..'], mix:.87 },
      { x:48, y:24, rows:['i....','gih..','.hig.','..ig.','..hh.','..ig.','..hg.'], mix:.87 },
      // Hood rolls over the temple and frames a separate light beard.
      { x:36, y:30, rows:['..BCCCB.', '.BCCCDCC', 'BCCCBDDD', 'CCBAAAAA', 'BBA....E', 'BA...EFF', 'A....GFF'], mix:0.9 },
      // A warm temple and cheek sit above the narrow shadow and the lit tip of the beard.
      { x:40, y:33, rows:['..LL', '.KLH', 'KHJJ', 'EHJJ', 'EFFF', '.FGF', '..EA'], mix:0.98 },
      // Reed-green upper fold over the dark rear cloak.
      { x:30, y:41, rows:['..BCDD', '.BCDBB', 'BCBBA.', 'BA....'], mix:0.86 },
    ],
  },
  berserker: {
    name: 'Ironbound twin axes',
    palette: { a:'303a45', b:'495a64', c:'78878b', d:'aab4af', e:'d8dbca', f:'5e4940', g:'876750', h:'b28b67', i:'3b5f58', j:'658378', k:'8f9e87',
      A:'3c3c44', B:'607076', C:'9baaaa', D:'d1d3bb', E:'997b55', F:'dabf90', G:'755842' },
    dyes: { '193c3e':'2c4542', '285657':'45645c', '3a4466':'38474b', '5a6988':'566a6b',
      '8b9bb4':'869b9a', 'c0cbdc':'adbcb7', 'f4f4e4':'d8dbca' },
    patches: [
      // Each axe has an iron cheek, a darker socket and a single broad polished edge.
      { x:8, y:21, rows:['.c....','decb.b','edccbc','.dbaa.','.dba..','.ca...','.c....','.b....'], mix:.91 },
      { x:32, y:23, rows:['b..c.de','acccdde','.bbbcdd','..abbcd','...abc.','....ab.','.....b.'], mix:.88 },
      { x:18, y:20, rows:['..cd...','.dedc..','cdcbcc.','bccdc..','.acb...','..bba..'], mix:.83 },
      { x:22, y:26, rows:['...fg','..ghi','.ghg.','gigg.','jjb..','jj...'], mix:.88 },
      { x:20, y:31, rows:['.bji.','..jkj','..i..','..i..'], mix:.80 },
      // Oiled steel at the socket, a cool bevel following the rear axe.
      { x:8, y:21, rows:['.C..BC', 'CDBBBC', 'DCBBAA', '.CBBA.', '.CBA..', '.CB...', '.B....'], mix:0.96 },
      // The front axe holds its bright edge outside the darker cheek.
      { x:32, y:22, rows:['..B....', 'BCBBCCD', 'ABBBCCD', '.AABBCD', '...ABCC', '....ABC', '.....BC'], mix:0.92 },
      // Warm tied hair behind a cooler fur shoulder.
      { x:17, y:16, rows:['.FE...', '.FFG..', 'FEG...', 'EGB...', 'GBC...', '.CCDB.'], mix:0.84 },
    ],
  },
  witchhunter: {
    name: 'Waxed riding coat',
    palette: { a:'34262b', b:'4f3430', c:'735041', d:'986e53', e:'b99466', f:'48434a', g:'67636b', h:'989194', i:'bdbaad', j:'a08056',
      A:'322731', B:'564039', C:'89654c', D:'b9966d', E:'dbbda0', F:'838590', G:'bfc2c5' },
    materialDyes: [
      { from:'71262b', to:'825340', tolerance:46 },
      { from:'42151f', to:'53382e', tolerance:32 },
      { from:'a3613a', to:'a87950', tolerance:34 },
    ],
    patches: [
      // A blocked felt crown and a rubbed brim around the original hatband.
      { x:34, y:27, rows:['.ghg.','.ghfg','..bcd'], mix:.79 },
      { x:30, y:30, rows:['..fgghiihg.','....ff....'], mix:.83 },
      { x:31, y:35, rows:['..cd..','.cddc.','cdcbb.','cbaa..','ba....'], mix:.85 },
      // Wax catches the light where the left coat skirt peels away from the boot.
      { x:29, y:44, rows:['....bc.','...ccd.','..cded.','.cdeda.','cddba..','caa....'], mix:.91 },
      { x:40, y:45, rows:['bc...','bcdc.','.cdd.','..cd.','..bb.'], mix:.85 },
      { x:40, y:40, rows:['.hii...','.jcdde.','bcbba..','..baa..'], mix:.89 },
      // Crossbow stock has a top rail and a leather-wrapped grip at the wrist.
      { x:37, y:40, rows:['...ABGGG', 'CBBABFFF', 'DDB.ACCC', 'BBA..BBB'], mix:0.93 },
      // The wrist emerges from a dark cuff.
      { x:32, y:40, rows:['DDB', 'ECA', 'CBA'], mix:0.92 },
      // The brim casts a compact shadow beside the nose.
      { x:37, y:31, rows:['.BBA.', 'AAB..', '.C.E.'], mix:0.78 },
    ],
  },
  footman: {
    name: 'Ashwood shield',
    palette: { a:'3c302f', b:'624a3a', c:'87674b', d:'ab8960', e:'c4a578', f:'3f4657', g:'627183', h:'909eaa', i:'bdc4c5', j:'dddccd',
      A:'433834', B:'73593f', C:'9c7b54', D:'bc9a69', E:'626a70', F:'9da7a6', G:'d1d1c4' },
    materialDyes: [
      // The darker ash boards and steel facings rotate with the boards on the fallen shield.
      { from:'562a19', to:'75583e', tolerance:32 }, { from:'6b361e', to:'906d4c', tolerance:32 },
      { from:'8f92b4', to:'8795a1', tolerance:31 }, { from:'574554', to:'505263', tolerance:27 },
      { from:'793e24', to:'9a7854', tolerance:28 },
      { from:'61311b', to:'806044', tolerance:23 },
      { from:'492417', to:'574233', tolerance:17 },
    ],
    patches: [
      // Two broad ash boards gently curve away from their steel binding.
      { x:49, y:34, rows:['..ihh...','.iccdg..','hcdcbdg.','hcdcbdcg','gcbcbcdg','gcbcbdcg','gcbcbdcg'], mix:.90 },
      { x:50, y:41, rows:['cbgijbg','cbhigbg','cbggbcg','ccbbbdg','cdbbcg.','.dbbcg.','.cbcg..','..bg...'], mix:.92 },
      { x:40, y:26, rows:['..iij.','.hijji','ghihii','ghb...'], mix:.82 },
      { x:34, y:33, rows:['..hi.','.hiji','hiihg','hggg.'], mix:.85 },
      { x:41, y:38, rows:['.giiig','ghiih.','gghgg.','.fgff.'], mix:.86 },
      { x:35, y:49, rows:['..gi.','.hih.','.hg..','ghg..','hg...'], mix:.80 },
      // Curved wood grain turns under a forged, shaded shield boss.
      { x:49, y:38, rows:['ECDCBBC', 'ECDCBBC', 'ECBCBBC', 'ECBFFBC', 'ECGGFBC', 'ECGGEBC', 'ECBEEBC', 'ECBCBBC', '.CBCCBC'], mix:0.98 },
      // A rolled steel lip picks up the light just above the visor.
      { x:39, y:27, rows:['.FFGG', 'FGGGF', 'FEAAA'], mix:0.86 },
    ],
  },
  marksman: {
    name: 'Indigo hunting jack',
    palette: { a:'2d3345', b:'425269', c:'596f88', d:'798fa0', e:'a4afb1', f:'603b33', g:'8c5541', h:'b17b55', i:'c8a06b', j:'b6a28b',
      A:'38303c', B:'56667a', C:'8b9aa0', D:'633e32', E:'9d6244', F:'bd8257' },
    // These source colours occur only in the jack's shoulder and tail. The fall
    // turns those same pixels on their sides, independently of the hat and crossbow.
    dyes: {
      '302e43':'28394d', '332849':'293950', '332946':'293950', '332c46':'293950',
      '37324c':'30445c', '38334f':'30445c', '423f58':'364e66', '443f59':'364e66',
      '46425b':'3b536c', '494463':'3b536c', '4a4a64':'3b566d', '4e4c68':'405b73',
      '4e4d67':'405b73', '505069':'415e77', '53526d':'45647c', '53526f':'45647c',
      '54546e':'45647c', '555470':'47667f', '676b87':'56778f', '6b6e8b':'5b7b93',
      '6c708d':'5b7b93', '6d718e':'5b7b93', '6e728f':'5e7e96', '6f728c':'5e7e96',
      '70758f':'618299', '71758f':'618299', '737692':'65859c', '737791':'65859c',
    },
    materialDyes: [
      // Keep the steel bow limb cool and the oiled stock warm when the crossbow drops.
      { from:'592b27', to:'6c4432', tolerance:24 }, { from:'94482e', to:'976847', tolerance:24 },
      { from:'6c647d', to:'667379', tolerance:27 }, { from:'a58a97', to:'9e9c99', tolerance:26 },
      { from:'dad3e0', to:'d4d5ca', tolerance:20 },
    ],
    patches: [
      // A pressed, flat band gathers the low crown without changing the brim.
      { x:38, y:28, rows:['..cc..','.bdcb.','.fghhg','fghhgf'], mix:.85 },
      { x:34, y:32, rows:['..bccddeedc','abb........'], mix:.80 },
      // A double-stitched shoulder and split indigo tail belong to the same coat.
      { x:39, y:37, rows:['..cd.','.cde.','bcdc.','bdba.','ba...'], mix:.91 },
      { x:33, y:45, rows:['....bbc','...bbcc','..bcccb','.bcccb.','bcccb..','bcbb...','bbb....','ba.....'], mix:.82 },
      { x:46, y:47, rows:['b.','bc','bb','ab'], mix:.66 },
      { x:46, y:42, rows:['.j...','..hig','...gg'], mix:.82 },
      // Dark felt underside separates the indigo brim and copper hair.
      { x:37, y:30, rows:['...BBBC.', '..CCCCBB', 'CCBBBAAA', 'BAAA....', 'DD......'], mix:0.9 },
      // Hair turns behind the raised blue shoulder.
      { x:35, y:36, rows:['...FFDA', '..FEEAB', '.FEEDA.', 'FEEDA..', 'EDDA...'], mix:0.86 },
      // A cold shoulder edge breaks away from the leather stock.
      { x:41, y:38, rows:['.CC.', 'CBB.', 'BA..'], mix:0.8 },
    ],
  },
  templar: {
    name: 'Linen campaign surcoat',
    palette: { a:'685747', b:'93856c', c:'b7af97', d:'d7cfb4', e:'ede5ca', f:'6d4040', g:'9a5e4f', h:'715b3c', i:'a48753', j:'ccb47a', k:'e7d29a', l:'5a6874',
      A:'665146', B:'96876f', C:'bbae90', D:'dcd4ba', E:'976451', F:'bc8f61', G:'ede4c9',
      s:'45515f', S:'83949d', w:'e5ded2' },
    materialDyes: [
      { from:'f9bf42', to:'c6a46e', tolerance:54 },
      { from:'eaa22b', to:'b58c55', tolerance:47 },
      { from:'fcf1d8', to:'e4d9bd', tolerance:28 },
    ],
    patches: [
      { x:34, y:36, rows:['.jjk.','jkkji','jiih.','hh...'], mix:.80 },
      { x:36, y:28, rows:['jjh..','kih..','ih...','h....'], mix:.83 },
      // A dark leather shield liner is held between two worn brass edges.
      { x:46, y:36, rows:['..jj.','.jkkh','jkdbi','jidhh','jikah','jikah','jikah','jikah','.ikah','.ijih','..ii.','..i..'], mix:.90 },
      { x:36, y:50, rows:['.jkc.','..cl.','.bll.','.c...','.bc..'], mix:.80 },
      // One folded facing follows the left edge. The broad linen surface
      // retains its baked shading as the hem turns during the idle breath.
      { x:35, y:42, rows:['...BCD', '..ECC.', '..ECD.', '.EDCD.', '.EDCD.', 'EFBCD.', 'EFBCD.', 'EBCDB.', 'AB....'], mix:.76 },
      // The shaded shield liner and slender antique rim remain visible
      // beside the ivory surcoat, including when the sword crosses them.
      { x:46,y:37,rows:['.ADGG','.ADCB','ABDCB','ABDCB','ABCCB','ABCCB','.BCCB','.BCB.','..BB.'],mix:.9 },
      // A cool steel ridge separates the low blade from the gold hilt.
      { x:26,y:46,rows:['....SwS','...SwSs','..SwSs.','..wSs..','.wSs...','wSs....','Ss.....'],mix:.91 },
    ],
  },
};
