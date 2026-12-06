let countedCards = new WeakSet();
let runningCount = 0;
let shoeSize = 0;
let reveals = [];

function hiLoValue(face) {
    if (face.value === 0 || face.points === 10) return -1;
    if (face.points >= 2 && face.points <= 6) return 1;
    return 0;
}

function resetCount(cardCount) {
    countedCards = new WeakSet();
    runningCount = 0;
    shoeSize = cardCount;
    reveals = [];
}

function observeReveal(card) {
    if (card.facedown || countedCards.has(card)) return;
    countedCards.add(card);
    const change = hiLoValue(card.face);
    runningCount += change;
    reveals.push({ rank: card.face.icon, change, count: runningCount });
}

function getCount(unseenCards) {
    const decksRemaining = unseenCards / 52;
    return {
        runningCount,
        shoeSize,
        exposedCards: reveals.length,
        decksRemaining,
        trueCount: unseenCards > 0 ? runningCount / decksRemaining : null,
        recentReveals: reveals.slice(-4),
    };
}

export { hiLoValue, resetCount, observeReveal, getCount };
