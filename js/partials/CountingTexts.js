const scenarios = {
    ready: 'Strategy: deal to begin.',
    dealing: 'Strategy: wait for the deal to finish.',
    dealer: 'Strategy: wait for the dealer to finish.',
    finished: 'Strategy: deal the next hand.',
};

const noMoreDeals = 'Strategy: start a new game.';

function moveName(move) {
    return move === 'stay' ? 'stand' : move;
}

function signed(value) {
    return value > 0 ? `+${value}` : String(value);
}

function basicAdvice(action) {
    return `Strategy: ${moveName(action)}.`;
}

function countAdvice({ basicAction, action, trueCountIndex, index }) {
    return `Strategy: ${moveName(action)} (basic: ${moveName(basicAction)}; Hi-Lo TC ${signed(trueCountIndex)}; index ${signed(index)}).`;
}

function agreementAdvice({ action, trueCountIndex, index }) {
    return `Strategy: ${moveName(action)}. Basic and Hi-Lo reference agree (TC ${signed(trueCountIndex)}; index ${signed(index)}).`;
}

export {
    scenarios,
    noMoreDeals,
    signed,
    basicAdvice,
    countAdvice,
    agreementAdvice,
};
