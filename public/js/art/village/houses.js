// Architectural details shared by the houses. All positions are in the
// unoutlined drawing. Only the glass and firelight (fFY) stay lit at dusk.
export function chimney(b, x, y) {
  b.stamp(x - 4, y,
    '.NnnnnnK.',
    'GGggggNNn',
    'NNNNNnnnK',
    '.nNNnnnK.',
    '.gGNggNn.',
    '.NgnNnnK.',
    '.ngggnNn.',
    '.gNggnNn.',
    '.nNNnnnK.',
    '.gGNggNn.',
    '.NgnNnnK.',
    '.nNNnnnK.');
}

export function ivy(b, x, y) {
  b.stamp(x, y,
    '.....L....',
    '.e..eLe..e',
    'LeEeeEeEee',
    'eEeEELLeEv',
    '.vEeeveEv.',
    '.eEv..eE..',
    '..E..Le...',
    '..v...E...');
}

export function planter(b, x, y) {
  b.stamp(x - 6, y,
    '...P.....i...',
    '.Lire..Prie.e',
    'eEPELLePEEeLe',
    'vtTtTttttttbv',
    '.bBBBBbBbbbm.',
    '..mmmmmmmmm..');
}

// A recessed light with a rounded crown, lead strips and an oak sill.
export function windowLight(b, x, y) {
  b.stamp(x - 6, y - 6,
    '....mmbmm....',
    '..mbtTtttbm..',
    '.mBbFFFFobBm.',
    '.bboFFbFFobm.',
    '.bbFFFbFFobm.',
    '.bbFFfbFFobm.',
    '.bmbbbbbmbbm.',
    '.BbFYfbfFFbm.',
    '.BbFYfbfFFbm.',
    '.BbFFFbFFobm.',
    '.bbbmmmmmmbm.',
    'tTtttBBBBBBbm',
    '.bbbbbbbbbmm.');
}

export function archDoor(b, x) {
  b.stamp(x - 7, 26,
    '.....GgGgg.....',
    '...GGnnnNNgg...',
    '..ggnbbbbmnNn..',
    '.gNmbtBtBbbmNn.',
    '.gmbtbBbBbbmmn.',
    'gNmbBbbmbbbmKNn',
    'gmbDbbbbbbmmbKn',
    'gmBBBbBbbBbbmKn',
    'NmWQgQQWbbbmmnn',
    'gmBbbmBbBbmmmNn',
    'gmBbbmBbBbmmmNn',
    'gmBbbmBbbmDmmnn',
    'NmBbbmbbbCtmmnn',
    'gmBbbmBbbmDmmNn',
    'gmBbbmBbbBmmmNn',
    'gmWQggQWbbmmmnn',
    'gmBbbmBbbBmmmNn',
    'Nmbbbmbbbbbmmnn',
    'gmmmmmmmmmmmmnK',
    'NNGGGgggggNNNnK',
    'nggggNNNNNNNnnK',
    'nnnnnnnnnnnnnKK');
}

export function plinth(b, x, w) {
  b.rect(x, b.h - 4, w, 4, 'n');
  for (let i = x; i < x + w - 5; i += 6) b.stamp(i, b.h - 4, 'ggNNNn', 'NNNnnK', 'nKnNNN', 'KKnnnn');
}
