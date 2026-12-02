// Each drawing is registered on its own piece of the native model. A whole
// fold, bracer or stock has a light plane and an underside at card scale.
const panel = (x, y, ...rows) => ({x, y, rows, mix: 1});
const hunt = {
  archer: {
    palette: { k:'302333', c:'233c3c', s:'315949', m:'537d58', l:'88a874', h:'c8c89a',
      b:'533136', w:'90553b', g:'c98b53', n:'ead6a2', t:'e7a679', f:'fff0c7', e:'58343b' },
    dyes: { '47522c':'294c43','6b783d':'467052','949f56':'90af75','be4a2f':'a74732',
      'd77643':'dd8550','9e8c60':'c1a076','733e39':'633c36','d2c393':'ead6a2' },
    patches: [
      // Pale fletches behind the red-haired head and two bands of the quiver.
      panel(29,34,'khh','knnh','.gnn','.bwg','..bw'),
      panel(32,38,'..llmm','.lmmsc','lmmc..','msc...','sc....'),
      panel(27,42,'......lms','.....llms','....hlmss','...llmmsc','..llmmsc.','.lmmscc..','mmscc....','sc.......'),
      panel(34,39,'..bbwc','..wggw','...wwg','...swwg','..mscww','..lmscb'),
      panel(34,45,'...gnwg','..bwwww','..mscss','.mscc..'),
      panel(43,34,'..nnb','..ng.','..w.g','..w.g','.g..g','.w..w','.w..g','.g..g','g..ww','gtngw','wtgw.','wnwg.','n.w..','g.g..','wgw..','ng...','n....'),
      panel(32,50,'wg..','gb..','wb..','bc..'),panel(40,50,'.bw','.ww','..b','..b')
    ]
  },
  trailblazer: {
    palette:{ k:'293236',c:'2a443e',t:'d09c69',s:'244c47',m:'33745c',l:'619b75',h:'a9c59a',
      a:'63363a', b:'986042', f:'e8a963',g:'deb765',n:'e8d8a4',w:'895b3e',d:'51393a' },
    patches:[
      panel(29,34,'knn','knnn','..bn','..wb','...d'),
      panel(30,37,'...hhll','..hllms','.hllmss','.llms..','lms....'),
      // A brass cloak pin joins the two edges above the crossing baldric.
      panel(33,38,'...gd','..gngb','...gwb','....bw','.....b'),
      panel(25,41,'.......hll','......hlms','......llms','.....llmsc','....hllms.','...hllms..','..hllms...','.llmss....','lmmss.....','ms........'),
      panel(32,44,'..bgggwb','..dbwwb.','..mms...','.lmms...','lmsc....'),
      panel(44,35,'.nw','.gw','wwg','wb.g','w..g','n..g','g..w','...b','wtg.','wwg.','n.w.','g.w.','g.g.','w.g.','wgg.','ng..','n...')
    ]
  },
  rogue: {
    palette:{ k:'202135',s:'30394b',m:'435568',l:'748798',h:'99a6ad',
      d:'22454f',v:'337271',t:'56a99f',g:'957855',G:'d9b786',b:'635b72',a:'8b8397' },
    patches:[
      // The stole tumbles away to the left. A teal turnback and a cold
      // shoulder ridge distinguish it from the weapon arm in front.
      panel(25,35,'..........ssmllll','.......ssmllllmm.','.....smllllmms...','...ssmllmms......','..smllmmsvv......','.smllmssvttv.....','smllmsvttvd......','smmsvttvd........','msvttvd..........','svtv.............','dv...............'),
      panel(42,35,'...llmm','..llmm.','.llss..','.mGgk..','..gGk..','...ss..'),
      panel(36,41,'.........mmss','........mlmms','.......mlmlms','......mllmlms','.....mllmbms.','....mllmbms..','...mllmbms...','..mlmmbms....','.mlmmbms.....','mmmsbms......','mmsbms.......','ss...........'),
      panel(50,38,'..hh.','.llsm','..msk','...sk'),
    ]
  },
  wraith:{
    palette:{k:'282538',s:'443449',m:'704765',l:'a76e89',h:'c799a1',
      b:'3c3f56',c:'606881',d:'9496a7',g:'c9b5b3',t:'ddcbab',v:'69515e'},
    patches:[
      panel(30,33,'......ml..','.....mlhms','...mllmls.','..mlhmls..','.mlmlss...','.llms.....','mms.......'),
      panel(32,38,'......dcc','.....dccb','....dccb.','...dccbb.','...dccb..','..dccb...','.dccb....','.ccbb....','ccb......'),
      // A long mulberry outer panel sits behind the silver-black knife sleeve.
      panel(36,40,'.........mlms','........mlhms','........mlhms','.......mllms.','......mllmss.','.....mllmss..','....mllmss...','...mllmss....','..mllmss.....','.mllmss......','mlmss........','mms..........','ss...........'),
      panel(42,37,'.ccc.','cdtgc','..gd.','..cb.'),
      panel(51,40,'..dd.','.gdc.','.cbk.','..kk.')
    ]
  },
  berserker:{
    palette:{k:'272739', b:'594041',g:'97613e', t:'c98852',q:'e7b578',F:'f7dd9f', S:'40585e',M:'638183',L:'a1b6a8',H:'d8ddbf',
      s:'224c4c',m:'34766e',l:'69a68b',h:'abcf9c',D:'81533f',r:'c68e56',n:'efd09a',f:'f5d69f',v:'aa6f53',e:'49404a',a:'daa37a'},
    dyes:{'193c3e':'214d49','285657':'32776a','397773':'4c9a82','6fb8b0':'9bc499',
      '9e8c60':'ba8659','d2c393':'e9bd7a','ead4aa':'f4d296','c0cbdc':'bbc9bd'},
    patches:[
      // Hair is gathered at the back. A clean temple and jaw separate the
      // face from the blonde braid on the opposite value plane.
      panel(15,10,'.......kDDk','.....kDrrnrk','....kDrrnnrDk','...kDrrnFFnrDk','..kDrrnnnrDvvk',
        '.kDrrnnrrDvavk','.kDrrrDDvaefk','.krnnrD.vaffk','krnnrD..vaafk','krnrDD..vvaD'),
      // A split white wolf pelt hangs across the ribcage above a broad
      // ochre hide belt. Its teeth leave a dark notch between their tips.
      panel(17,20,'....MLHHM','...MLHLLM','..MLHHLLM','.MLHLLMMS','.MLLMLMSS','..LMSLMSS','..MSS.MS.','..MS.....'),
      panel(21,27,'...gqtb','..ggqtb','..gbggb','...lms.','..llms.','.llmss.'),
      panel(8,21,'.M...S','MLLMSM','MHHLLM','SHLLMS','.HLMSS','.LLMS.','.MM...','.S....'),
      panel(13,23,'..gb','..gt','...g','...gb','....g'),
      panel(31,22,'S....kk.','SM...MHM','SSSMMLHM','..SMMLHS','...SMLHS','....SMHS','.....SLS','......MM'),
      panel(17,14,'..qF','..FF','.qFg','.Fqg','qFg.','Fg..'),
    ]
  },
  witchhunter:{
    palette:{k:'2d252e',s:'522f3c',m:'803e4b',l:'aa605e',h:'cb8c71',
      d:'48353a',w:'845537',g:'c6935a',n:'f0cf88',f:'e8b48a',a:'667383',b:'a7aba7',c:'e5ddcb'},
    patches:[
      panel(31,34,'...hhll.','..hllmm.','.hllmms.','.llmms..','llmms...','mms.....'),
      panel(35,35,'...cck','..bcbk','..bcb.','...bb.'),
      panel(29,43,'....swgg','....mdwb','...lmmss','..llmms.','.hlmms..','.llmss..','lmmss...','mms....','ss.....'),
      panel(39,44,'smml.','smmll.','.smml.','.ssmm.','..ssm.'),
      // Tiller has one flat brass sight, pale steel limb and a stock below.
      panel(34,39,'.g...k......','gfwd..bbbb.','wfgwgggnnbb','dwdwwgggwwg','..kdddwwkk.'),
      panel(44,41,'..cbb','.bbbk','.bb.k','.b.k.','bk...')
    ]
  },
  marksman:{
    palette:{ k:'292331',s:'203c47',m:'30636c',l:'588e92',h:'97c0b3',b:'683638',
      w:'a25136',g:'ce8450',n:'f0c37f',f:'ecad80',a:'626775',c:'c7c7b5',t:'f6e1af'},
    patches:[
      panel(32,37,'.......ngg','.....ngggw','...ngggww.','.ggggwwb..','gggwwwb...','wwwwbb....'),
      panel(38,37,'...hhh.','..hllmc','.hllmms','llmms..','mms....'),
      panel(32,45,'.....wggg','.....wgb.','....hlms.','...hllms.','..hllmms.','.hllmss..','.llmss...','.mms.....','ss.......'),
      panel(40,46,'..mll.','..mllm','..sml.','...ss.'),
      panel(38,41,'...g.....aa..','..wggggncccc','ffwgggggwcc.','bbwggwwbbww.','..bbbbbb...'),
      panel(48,44,'....cca','...ccak','...cak.','..cak..'),
    ]
  },
  boltguard:{
    palette:{ k:'29303b',s:'353e54',m:'505f78',l:'788da0',h:'aabcc0',H:'d2d7c8',
      b:'5f453d',w:'9a6945',g:'cf9f63',n:'ebcb8a',f:'dba681',a:'77878e',c:'b3bfc0'},
    patches:[
      panel(33,34,'.....Hhll.','....Hhllm.','...Hhllmm.','..hhllmm..','.hllmms...','hllms.....','lms.......'),
      panel(34,38,'...mmll.','..lhHHhl','.lhhllll','hhlmmmm.','.mms....'),
      panel(31,44,'......bbg','.....bbwg','....lmmss','...llmmss','..hlmmms.','.hlmmss..','lhlmss...','lmms.....','.ms......'),
      panel(41,47,'..mlh.','..mlm.','..smm.','...ms.'),
      panel(38,41,'....h.....cc','...hc...cHHc','ffwwgggnnhhc.','wggwwggggwwbb','.bbbsbbwwbbbk','......ss....'),
      panel(48,44,'...Hhc','..hhc.','.hhc..','.hc...'),
    ]
  }
};

export function huntRefinements(specs) {
  return Object.fromEntries(Object.entries(hunt).map(([id, paint]) => [id, {
    ...specs[id],
    palette: paint.palette,
    dyes: { ...specs[id].dyes, ...paint.dyes },
    patches: paint.patches,
  }]));
}
