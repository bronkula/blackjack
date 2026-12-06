// Columns: dealer 2-10, A. H = hit, S = stand, D = double/hit,
// E = double/stand, P = split. Single deck, S17, DAS, no surrender.
const hardStrategy = {
    8: 'HHHDDHHHHH',
    9: 'DDDDDHHHHH',
    10: 'DDDDDDDDHH',
    11: 'DDDDDDDDDD',
    12: 'HSSSSHHHHH',
    13: 'SSSSSHHHHH',
    14: 'SSSSSHHHHH',
    15: 'SSSSSHHHHH',
    16: 'SSSSSHHHHH',
};

const softStrategy = {
    12: 'HHHDDHHHHH',
    13: 'HHDDDHHHHH',
    14: 'HHDDDHHHHH',
    15: 'HHDDDHHHHH',
    16: 'HHDDDHHHHH',
    17: 'DDDDDHHHHH',
    18: 'SEEEESSHHS',
    19: 'SSSSESSSSS',
    20: 'SSSSSSSSSS',
};

const pairStrategy = {
    2: 'PPPPPPHHHH',
    3: 'PPPPPPPHHH',
    4: 'HHHPPHHHHH',
    6: 'PPPPPPHHHH',
    7: 'PPPPPPPHSH',
    8: 'PPPPPPPPPP',
    9: 'PPPPPSPPSS',
    11: 'PPPPPPPPPP',
};

// Selected published Hi-Lo reference indices, not single-deck optimization.
// Use the high action at or above the index, otherwise hit.
const countDeviations = [
    { total: 16, dealer: 10, index: 0, action: 'stay' },
    { total: 15, dealer: 10, index: 4, action: 'stay' },
    { total: 16, dealer: 9, index: 5, action: 'stay' },
    { total: 12, dealer: 2, index: 3, action: 'stay' },
    { total: 12, dealer: 4, index: 0, action: 'stay' },
    { total: 12, dealer: 5, index: -2, action: 'stay' },
    { total: 12, dealer: 6, index: -1, action: 'stay' },
    { total: 13, dealer: 2, index: -1, action: 'stay' },
    { total: 13, dealer: 3, index: -2, action: 'stay' },
    { total: 10, dealer: 10, index: 4, action: 'double' },
    { total: 10, dealer: 11, index: 4, action: 'double' },
    { total: 9, dealer: 7, index: 3, action: 'double' },
];

export { hardStrategy, softStrategy, pairStrategy, countDeviations };
