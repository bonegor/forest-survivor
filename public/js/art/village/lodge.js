// The heroes' lodge in the village (game/village.js): the house the hero steps out of before a run.
// A longhouse of low log walls under a steep hipped roof of old straw, its long side to the street.
// Over the wide double door a timber gable rises through the ridge under a lip of thatch, its
// bargeboards crossed above the apex as two carved horns, and in the gable hang a round shield over
// a crossed sword and axe: the company's sign. To the right of the door one window burns warm at
// dusk; to the left the shutters are closed for the night, a thread of light between them. A rain
// barrel stands at the right corner, the walls sit on a footing of field stones and the door on a
// broad flat step.
//
// 56 x 48 art px at world density, one frame, foot-anchored at the bottom centre (the door's middle).
// The sprite builder adds the one-pixel ink outline. The window's glass and the shutters' crack are
// the only emissive keys (f, F), drawn unlit so they keep glowing under the village's dusk. The lit
// window's centre is 12 px right of the foot and 14 px above it, by the lodge's warm light in
// game/village.js (town px (84, 324) against the foot's (72, 336)). The straw is drawn in the
// bronze ramp (C D H I J) so it reads apart from the warm brown logs.
export const v_lodge = {
  emissive: 'fF',
  frames: [[
    '.........................tb..BB.........................',
    '...........................bB...........................',
    '...........DHDDHDDHDDHDDHDCBbDDIDHDDHDDHDDHDD...........',
    '..........IJIIIJIIGgIIIHDCBBbbHDIIIJIIIJIIIJII..........',
    '...........CCDCDDGNNnDCHCCtBbBDDICDDDDDCDCHHH...........',
    '..........CCDDHDGNNNnCHCCtBhmbBHDIDDDDDDHDDHHH..........',
    '..........CCDDDDGNNnbbCCtBmhmmbBDHIwDDDHDDHHHH..........',
    '.........DDHDDHHGNNnHCCtBmGGGGhbBDwgHDDDHDDHIII.........',
    '.........CCDCDDCDGNnHCbmGGGrrGGGBGgIDDDDDCCDHHH.........',
    '........CCDDDDHDCHGHCDtGGrrrRRRGGgDDIDDDHDCCDHHH........',
    '........CCDCDDHCDDHCDtBGrrrRRRRRGbBHDIDDHDDCDHHH........',
    '.......DDHHHDHeHDHHDCtGGrrRGgRRRGGBDDIHHDHHHDDIII.......',
    '.......CCCDDDCDDDHDCtBNTTTGGggtttNbBHDICDCDCCDHHH.......',
    '......CCDDHDDDHCHDCtBhNTTTggggtttNmbBDHICDHCHEeHHH......',
    '......CCDDCDCHHHDCtBbhNNRRRggRRRNNmbbBDDIDDHDHeHHH......',
    '.....DDHHHDHDDHHCCtBbhmnRRRRRRRRnhmbbBDHIHDDHDHHIII.....',
    '.....CCDDCDDDDHCCtBmbhmnnRRRRRRnnhmbhbBDDIDCCDDCHHH.....',
    '....CCDDDDCDDHCCtBDmbhmbnnnRRnnnmhmbhmbBHDIDDDDCDHHH....',
    '....CCHDDDHCHCCtBbhDbhmGgmnnnnhmbmmbhmbbBDHIDDHDDHHH....',
    '...DDDDHHDDHHCDtBbhmDhGghmbhmbhmbbmbhmbbBHDIHHHDDHIII...',
    '...CCDDCCeDHCDtBmbhmbDgbhmbhmbhmbhbmhmbhbBDHIDDDCCHHH...',
    '..CCCDDHeEHCDtBhmbhbbhDbhmbhmbhmbhmbmmbhmbBDDIHDHCDHHH..',
    '..CCCHHDDDHDCtBhmbYbbbbbbbbbbbbbbbbbbmbhmbBDHIDHDDDHHH..',
    '.DDDDDHHHHDCtBbhmbhBtBBBtBBBtBBBtBBBtmbhmbbBDDIDHDDeIII.',
    '.CCDDeDDHDCtBmbhmbhmtBbmmmmhhbmmmmBbhmbhmbhbBHDIDCeDHHH.',
    'DDDDHDDHDCtBhmbhmbhmBhbmmmmhhbmmmmhbhmbhmbhmbBDHIDDHDHHD',
    'HIHIHIHHCCHIHIHIHIHIBhbmmmmhhbmmmmhbHIHIHIHIHIHDIIHIHIHI',
    '.ttmJmmJmmJmmJmmJmmJtnNnnnnhhnnnnNnbbJmmJmmJmmJmmJmmJttJ',
    'tTdtbbmbbbbbbbbmbbbbBhbmmmmhhbmmmmhbbbbbbbbbbmbbbbbmtTdt',
    '.ddmmmmmmmmmmmmmmmmmBhbmmmmhhbmmmmhbmBBBBBBBBmmmmmmmmdd.',
    '.ttBBbbBBBBBBBBBBBBbthbmmmmhhbmmmmhbBbbbbbbbbBBBBBBBbtt.',
    'tTdtbbbbBnHIHHnBbbbbBhbmmmmhhbmmmmhbbbFFbFFFbbbbbmbbtTdt',
    '.ddmmmmmBHHFJHIBmmmmBhbmmmmhhbmmmmhbmbFfbfFFbmmmmmmmmdd.',
    '.ttBBBBBBHHFJHIBBBBbthbmmmmhhbmmmmhbbbbbbbbbbBBBBBBbBtt.',
    'tTdtbbmbBHHFJHIBbbbbBhbmmDmhhbDmmmhbbbFfbfFFbmbbbbbmtTdt',
    '.ddmmmmmBHHFJHIBmmmmBhbmDmHhhDmHmmhbmbFFbFFFbmmmmmmmmdd.',
    '.ttBbBBBBnHIHHnBBBBBthbmmHmhhbHmmmhbBbFFbFFFbBbBBbBBBtt.',
    'tTdtbbbbBBBBBBBBbbbbBhbmmmmhhbmmmmhbbbbbbbbbbbbmbbbbtTdt',
    '.ddmmmmttttttttttmmmBhbmmmmhhbmmmmhbttttttttttbuuuubmdd.',
    '.ttBBBBBBBBBbbBBBbBBthbmmmmhhbmmmmhbBBBBBBBBBBBbbbbmbtt.',
    'tTdtbmbbbbbbbbbbbbbbBhbmmmmhhbmmmmhbbbbbbbbbmbNnnnnKtTdt',
    '.ddmmmmmmmmmmmmmmmmmBnNnnnnhhnnnnNnbmmmmmmmmmmBbbbbmmdd.',
    '.ttBBBBBBbBbBbBBBBbBthbmmmmhhbmmmmhbBBBBBBBBBbBbbbbmBtt.',
    'tTdtbbbbbbbbbbmmbbbbBhbmmmmhhbmmmmhbbmbbbbbbbbBbbbbmtTdt',
    '.ddmmmmmmmmmmmmmmmmmBhbmmmmhhbmmmmhbmmmmmmmmmmNnnnnKmdd.',
    '.gNggNggNNNNggggggNNNgNgNNgggggNggNNNNNgNNNNggBbbbbmgNN.',
    '.EKKnKnnKKnnnKKnKnKNggggggggggggggggnnnnKKnKnKKnKnnnKne.',
    'eKeKKKeKKKKKKKKKKKKNNNNNNNNNNNNNNNNNNKKKKKKKeEKKKKKKKeKE',
  ]],
};
