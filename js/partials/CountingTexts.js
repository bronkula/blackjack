const scenarios = {
    ready: 'Strategy: deal to begin.',
    dealing: 'Strategy: wait for the deal to finish.',
    dealer: 'Strategy: wait for the dealer to finish.',
    finished: 'Strategy: deal the next hand.',
};

const partialShuffle = 'Count deviations paused after a partial shuffle.';
const emptyShoe = 'Count deviations paused: no unseen cards remain.';
const noMoreDeals = 'Strategy: start a new game; there is not enough money to deal.';

function moveName(move) {
    return move === 'stay' ? 'stand' : move;
}

function signed(value) {
    return value > 0 ? `+${value}` : String(value);
}

function basicAdvice(action) {
    return `Strategy: ${moveName(action)}. Basic strategy; no count deviation listed here.`;
}

function countAdvice({ basicAction, action, trueCountIndex, index }) {
    return `Strategy: normally ${moveName(basicAction)}; the Hi-Lo reference suggests ${moveName(action)} (TC ${signed(trueCountIndex)}; index ${signed(index)}).`;
}

function agreementAdvice({ action, trueCountIndex, index }) {
    return `Strategy: ${moveName(action)}. Basic and Hi-Lo reference agree (TC ${signed(trueCountIndex)}; index ${signed(index)}).`;
}

function limitedAdvice(action, reason) {
    return `Strategy: ${moveName(action)}. Basic strategy. ${reason}`;
}

function unavailableAdvice(intended, action) {
    return `Strategy: normally ${moveName(intended)}, but it is unavailable; ${moveName(action)} instead.`;
}

function unavailableCountAdvice({ basicAction, countAction, action }) {
    return `Strategy: normally ${moveName(basicAction)}; the count suggests ${moveName(countAction)}, but it is unavailable. ${moveName(action)} instead.`;
}

export {
    scenarios,
    partialShuffle,
    emptyShoe,
    noMoreDeals,
    signed,
    basicAdvice,
    countAdvice,
    agreementAdvice,
    limitedAdvice,
    unavailableAdvice,
    unavailableCountAdvice,
};
