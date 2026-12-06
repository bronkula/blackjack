import { $ } from '../vendor.js';
import { getCount, hiLoValue } from './CardCounting.js';
import { getHandValue } from './HandValues.js';
import { getStrategy } from './BlackJackStrategy.js';
import {
    scenarios,
    noMoreDeals,
    signed,
    basicAdvice,
    countAdvice,
    agreementAdvice,
} from './CountingTexts.js';

function strategyText(strategy) {
    if (strategy.action !== strategy.basicAction) return countAdvice(strategy);
    return strategy.countAction
        ? agreementAdvice(strategy)
        : basicAdvice(strategy.action);
}

function renderLesson({
    hands, activeHandIndex, dealer, deck, phase, availableMoves,
}) {
    const hiddenCards = [dealer, ...hands].reduce(
        (total, hand) =>
            total + hand.cards.filter((card) => card.facedown).length,
        0,
    );
    const count = getCount(deck.cards.length + hiddenCards);
    const hand = hands[activeHandIndex];
    const visibleCards = hand?.cards.filter((card) => !card.facedown) ?? [];
    const handCount = visibleCards.reduce(
        (total, card) => total + hiLoValue(card.face),
        0,
    );
    const value = getHandValue(visibleCards);
    const handText = visibleCards.length
        ? `Hand: ${value.soft ? 'soft' : 'hard'} ${value.points}. Hand count (Hi-Lo): ${signed(handCount)}.`
        : 'Hand count (Hi-Lo): 0. No active hand.';
    let advice = scenarios[phase];
    if (phase === 'playing') {
        advice = strategyText(
            getStrategy({
                hand,
                upcard: dealer.cards[1].face,
                availableMoves,
                count,
            }),
        );
    } else if (
        (phase === 'finished' || phase === 'ready') && !availableMoves.deal
    ) {
        advice = noMoreDeals;
    }
    $('.count-lesson-dialogue').text([
        `Running count: ${signed(count.runningCount)}.`,
        handText,
        advice,
    ].join('\n\n'));
}

export { renderLesson };
