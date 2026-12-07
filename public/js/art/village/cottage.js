// The village's cottage (game/village.js stands two, foot-anchored, their bottom 24 rows blocked). A
// small fieldstone cottage at dusk, 56 x 48 at world density: a weathered shingle roof gone green
// with moss in clumps and hanging off the eave, a
// stone chimney through its right side, a plank door under a stone arch with two iron bands and a ring
// pull, a round window with a wooden cross lit from within over a box of red and pink flowers, and a
// woodpile of split logs under a plank lean-to against the left wall. Only the window's glass glows
// (f Y y, used nowhere else in it); its centre (40, 34) sits under the village's warm light, 12 px
// right of the foot and 12 above it.
// The sprite builder adds the one-pixel outline round it.
export const v_cottage = {
  emissive: 'fYy',
  frames: [[
    '........................................VVVV............',
    '......................................GGGGGGGN..........',
    '......................................NNNNNNNn..........',
    '.......................................gggGGN...........',
    '............mmmmmmmmmmmmmmmmmmmmmmmmmmmnnnnnNmmh........',
    '............mBBBmBBBmBBBmBBBmBBBmBBBmBBGGGggNBBh........',
    '...........mmBBBmBBBmBBBmBBBmBBEbeeEmBBnnnnnNAAAh.......',
    '...........mmbbbmbbbmbbbmbbbmbEeeLLeEbbgggGGNaaah.......',
    '...........mmmmmmmmmmmmmmmmmmmmEeeeEEmmnnnnnNmhmh.......',
    '..........mAAeLeBBhAAAmBBBhAAAbtttbtttmGGGggNbmBBh......',
    '..........maaaEbbbmaaaEbbbmaaamBBBmBBBmnnnnnNmmbbh......',
    '..........mmhmmmmmmmEEeemmmmhmmmbmmmbmmhhhhhhmmmmh......',
    '.........mBBmBBBmBBBEeLeebbbmBBBhAAAmBBBmBBBmBBBmBh.....',
    '.........mbbmbbbmbbbmeeEEmmmmbbbmaaambbbmbbbmbbbmbh.....',
    '.........mmmmmmmmmmmmmbmmmhmmmmmmmhmmmmEmEmmmmmmmmmh....',
    '........mBmBBBmBBBhAAAbttthAAAhbbbmBBBmELemBBBmBBBmh....',
    '........mbmbbbmbbbmaaamBBBEaaammmmmbbbmEbbmbbbmbbbmh....',
    '.......mmmmmmmmmmmmmhmmEeeLeemmmhmmmmmmmmmmmmmmmmmmmh...',
    '.......mmBBBmBBBbtttmBBBEeeAhAAAhbbbhAAAmBBBmEEEmBBBh...',
    '.......mmbbbmbbEEEBBmbbbmaaamaaammmmmaaambbEEEeEEEbbh...',
    '......mmmmmmEEEeeeEEmmmmmmhmmmhmmmhmmmhmmmEEeLLLEeEmmh..',
    '......mAAAmEeeLeLeeEBBmBBBhAAAhAAAmBBBmBBBmEEeeeeBmBBh..',
    '......maEEEbbEeeeeeebbmbbbmEEeeeEEmbbbmbbbmbbbEEbbEEbh..',
    '.....mmmELEmmmEEEEEmmmmmmmeeeLLLeEEmmmmmmmmmmmmmmEeLemh.',
    '.....bmbbEEbmbbbbbmbbbbbmbEbEEeEeebbmbbbbbmbbbbbmbEEbbm.',
    '.........hhhhEEhhEhhhhhhhhhhEEhEhhhhhhhhhhhhhEEhhhhh....',
    '.........hhhnnEnnhhnhhnhnhnhhEnhhhhhnnhhnnnnhnnnhnnh....',
    '.........AAnNNNnNNNNggGGggNNNnNNNNNnNNNnNNNNNNnNNNnN....',
    '.........nnnnnnnnnGGGBbmBGGGnnnnnnnnnnnnnnnnnnnnnnnn....',
    '.........ZZZAnGGGggbmBbmBbmggGGGNnGGGNGGGGGGNnZZZZAN....',
    '........ttAAAnNNggmbmBbmBbmBggNNNnNNNGBBBBBGNnAAAAAN....',
    '.....ttBbmnnnnnnGGmbmBbmBbmBNNnnnnnnGBBYbYBBGnnnnnnN....',
    '...tBbmbhhZAnZZAGGmbmBbmBbmBNNnGGGNGBBYYbYYBBGnGGGGn....',
    'tBtmbhhhhhZAnZZAGGmWVWWVWWVWNNngggNGBYYfbfyyBGnggggN....',
    'mbbbhhbbhhAAnAAAnnmbmBbmBbmBnnnNNNNgbbbbmbbbbgnNNNNN....',
    'bbtTbbtTbbnnnnnnGGmbmBbmBbmBNNnnnnngbYYfbfyybgnnnnnN....',
    'mbdtbbdtbbGNnZZZGGmbmBbmBbmBNNZZAnGgbbYybyybbgGGNnGn....',
    'bhbbhhbbhhNNnAAAGGmbmBbmBQmBNNAAAnNNgbbybybbgNNNNnNN....',
    'bbhhbbhhbbnnnnnnnnmbmBbmQmQBnnnnnnnnngbbbbbgnnnnnnnN....',
    'btbbTtbbTtnZZZZAGGmbmBbmBQmBNNZZAnGGrGgiggrNiZZAnGGN....',
    'mdbbtdbbtdnZZZZAGGmbmBbmBbmBNNZZAngeRLEPELRLPeZAnggn....',
    'bbhhbbhhbbnAAAAAGGmWVWWVWWVWNNAAAnNBBBBBBBBBBBAAnNNN....',
    'bhbbhhbbhhnnnnnnnnmbmBbmBbmBnnnnnnnbbbbbbbbbbbnnnnnN....',
    'bbtTbbtTbbAnGGGGGGmbmBbmBbmBNNZZAnGhmmmmmmmmmhGGNnGN....',
    'mbdtbbdtbbAnNeNNGGmbmBbmBbmBNNAAAneNNeNnNNNNnNeNNnNn....',
    'bhbbhhbbhhEnEEnEGGmbmBbmBbmBNNnEEEEEnEnEnEnEEEEEnEnN....',
    'bmmEmEhEmhenNeenNGGGGGGGGGGGGNNennNNneneennnneeenneNn...',
    '..........vEEvEvNgNgNNgggggNNgvvvEvEvvEvEvvvEEEEvEvvv...',
  ]],
};
