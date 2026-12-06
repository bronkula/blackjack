import { getHandValue } from './HandValues.js';
import {
    hardStrategy,
    softStrategy,
    pairStrategy,
    countDeviations,
} from './StrategyTables.js';

function resolveCell(cell, availableMoves) {
    if (cell === 'H') return 'hit';
    if (cell === 'S') return 'stay';
    if (cell === 'D' || cell === 'E') {
        return availableMoves.double ? 'double' : cell === 'E' ? 'stay' : 'hit';
    }
    throw new Error(`Unknown basic strategy cell: ${cell}`);
}

function getStrategy({ hand, upcard, availableMoves, count }) {
    const { points, soft } = getHandValue(hand.cards);
    const hasTwoCards = hand.cards.length === 2;
    const column = upcard.points - 2;
    const totalCell = points >= 21 ? 'S' : soft
        ? softStrategy[points][column]
        : points < 8 ? 'H' : points >= 17 ? 'S' : hardStrategy[points][column];
    const pairCell =
        hasTwoCards &&
        hand.cards[0].face.value === hand.cards[1].face.value
            ? pairStrategy[hand.cards[0].face.points]?.[column]
            : undefined;
    const tableCell =
        pairCell === 'P'
            ? availableMoves.split ? 'P' : totalCell
            : pairCell ?? totalCell;
    const cell = !hasTwoCards && (tableCell === 'D' || tableCell === 'E')
        ? tableCell === 'D' ? 'H' : 'S'
        : tableCell;
    const basicAction = cell === 'P' ? 'split' : resolveCell(cell, availableMoves);
    const intendedBasicAction =
        pairCell === 'P' ? 'split'
            : cell === 'D' || cell === 'E' ? 'double' : basicAction;
    const limited = count.shoeSize !== 52 || count.trueCount === null;
    const deviation =
        !limited && !soft && basicAction !== 'split'
            ? countDeviations.find(
                (row) =>
                    row.total === points &&
                    row.dealer === upcard.points &&
                    (row.action !== 'double' || hasTwoCards),
            )
            : undefined;
    const trueCountIndex = count.trueCount === null ? null : Math.floor(count.trueCount);
    const countAction =
        deviation
            ? trueCountIndex >= deviation.index ? deviation.action : 'hit'
            : undefined;
    const action =
        countAction === 'double' && !availableMoves.double
            ? 'hit'
            : countAction ?? basicAction;
    return {
        basicAction,
        intendedBasicAction,
        countAction,
        action,
        index: deviation?.index,
        trueCountIndex,
        limited,
    };
}

export { getStrategy };
