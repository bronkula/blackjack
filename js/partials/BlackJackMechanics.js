import { $ } from '../vendor.js';
import {
    payouts,
    animationDelays,
    dealerStandPoints,
    commandQueue,
} from './GameValues.js';
import {
    deck as getDeck,
    dealer as getDealer,
    player as getPlayer,
    discard as getDiscard,
    setStackPosition,
    writeMsg,
    addMsg,
} from './GameMechanics.js';
import { changeMoney, drawMoney } from './MoneyMechanics.js';
import { renderLesson } from './CountingCoach.js';
import { getHandValue } from './HandValues.js';
/**
 * @typedef {'ready'|'dealing'|'playing'|'dealer'|'finished'} RoundPhase
 * @typedef {import('./CardStack.js').CardStackState & {bet: number, isSplit: boolean, splitAces: boolean, result: string|null}} PlayerHand
 */
/** @type {RoundPhase} */
let phase;
/** @type {PlayerHand[]} */
let hands;
/** @type {number} */
let activeHandIndex;

function active() {
    return hands[activeHandIndex];
}

function committedBet() {
    return hands.reduce((total, hand) => total + hand.bet, 0);
}

function canMove(move) {
    const hand = active(),
        player = getPlayer();
    if (move === 'deal') {
        return (
            (phase === 'ready' || phase === 'finished') &&
            player.money >= player.baseBet
        );
    }
    if (phase !== 'playing' || hand.splitAces) return false;
    if (move === 'hit' || move === 'stay') return true;
    if (move === 'double') {
        return (
            hand.cards.length === 2 && player.money - committedBet() >= hand.bet
        );
    }
    if (move === 'split') {
        return (
            hand.cards.length === 2 &&
            hand.cards[0].face.value === hand.cards[1].face.value &&
            hands.length < player.stacks.length &&
            player.money - committedBet() >= hand.bet
        );
    }
    return false;
}

function updateControls() {
    const moves = {
        deal: '.js-dealinitial',
        hit: '.js-hitplayer',
        stay: '.js-stayplayer',
        double: '.js-doubledown',
        split: '.js-splitcards',
    };
    Object.keys(moves).forEach((move) => {
        $(moves[move]).toggleClass('unavailable', !canMove(move));
    });
}

function updateDisplay() {
    const dealer = getDealer(0),
        hand = active();
    let dealerPoints = '';
    if (dealer.cards.length >= 2) {
        dealerPoints = dealer.firstCard().facedown
            ? dealer.cards[1].face.points
            : dealer.points;
    }
    $('.title-dealer .title-points').html(dealerPoints);
    $('.title-player .title-points').html(hand ? hand.points : '');
    $('.player-name').html(
        hands.length > 1
            ? `Hand ${activeHandIndex + 1} of ${hands.length}`
            : 'Player',
    );
    hands.forEach((playerHand, index) => {
        playerHand.cards.forEach((card) => {
            card.view.css(
                'visibility',
                index === activeHandIndex ? 'visible' : 'hidden',
            );
        });
    });
    getPlayer().currentBet =
        hand && phase !== 'finished' ? hand.bet : getPlayer().baseBet;
    drawMoney();
    updateControls();
    updateLesson();
}

function updateLesson() {
    renderLesson({
        hands,
        activeHandIndex,
        dealer: getDealer(0),
        deck: getDeck(0),
        phase,
        availableMoves: {
            deal: canMove('deal'),
            hit: canMove('hit'),
            stay: canMove('stay'),
            double: canMove('double'),
            split: canMove('split'),
        },
    });
}

function setPhase(value) {
    phase = value;
    updateControls();
}

function drawTo(hand, faceUp) {
    if (!getDeck(0).cards.length) {
        getDiscard(0).gatherCards(getDeck(0));
        getDeck(0).shuffle().shuffle();
    }
    if (!getDeck(0).cards.length) {
        writeMsg('No cards left to finish the round. Start a new game.');
        throw new Error('No cards left to finish the round');
    }
    const card = getDeck(0).dealTo(hand);
    card.view.css('visibility', 'visible');
    if (faceUp) card.removeFaceDown();
    setStackPosition(card);
    updateLesson();
    return card;
}

/** @param {import('./CardStack.js').CardStackState} hand */
function score(hand) {
    const { points, soft } = getHandValue(hand.cards);
    hand.points = points;
    hand.soft = soft;
}

function natural(hand) {
    return !hand.isSplit && hand.cards.length === 2 && hand.points === 21;
}

function finishRound() {
    const dealer = getDealer(0),
        dealerNatural = natural(dealer);
    const messages = [];
    dealer.firstCard().removeFaceDown();
    hands.forEach((hand, index) => {
        let result, payout;
        if (hand.points > 21) {
            result = 'Bust! You lose';
            payout = payouts.loss;
        } else if (dealerNatural) {
            result = natural(hand) ? 'Draw' : 'Dealer blackjack! You lose';
            payout = natural(hand) ? payouts.draw : payouts.loss;
        } else if (natural(hand)) {
            result = 'Blackjack! You win';
            payout = payouts.blackjack;
        } else if (dealer.points > 21 || hand.points > dealer.points) {
            result = 'You win';
            payout = payouts.win;
        } else if (hand.points === dealer.points) {
            result = 'Draw';
            payout = payouts.draw;
        } else {
            result = 'Dealer wins';
            payout = payouts.loss;
        }
        if (payout !== payouts.draw) changeMoney(payout, hand.bet);
        hand.result = result;
        messages.push(
            (hands.length > 1 ? `Hand ${index + 1} ($${hand.bet}): ` : '') +
                result,
        );
    });
    phase = 'finished';
    writeMsg(messages.join('<br>'));
    if (getPlayer().money < getPlayer().baseBet)
        addMsg('<br>Not enough money to deal. Start a new game.');
    updateDisplay();
}

function dealerTurn() {
    const dealer = getDealer(0);
    dealer.firstCard().removeFaceDown();
    updateDisplay();
    if (
        hands.every((hand) => hand.points > 21) ||
        dealer.points >= dealerStandPoints
    ) {
        finishRound();
        return;
    }
    commandQueue.addCmd(() => {
        drawTo(dealer, true);
        score(dealer);
        dealerTurn();
    }, animationDelays.dealer);
}

function nextHand() {
    if (activeHandIndex + 1 < hands.length) {
        activeHandIndex++;
        if (active().points >= 21 || active().splitAces) {
            nextHand();
            return;
        }
        phase = 'playing';
        updateDisplay();
    } else {
        phase = 'dealer';
        updateDisplay();
        dealerTurn();
    }
}

function discardHands() {
    getDealer(0).discardCards(getDiscard(0));
    getPlayer().stacks.forEach((hand) => {
        hand.cards.forEach((card) => {
            card.view.css('visibility', 'visible');
        });
        hand.discardCards(getDiscard(0));
    });
}

function deal() {
    if (phase === 'finished') discardHands();
    hands = [getPlayer(0)];
    activeHandIndex = 0;
    hands[0].bet = getPlayer().baseBet;
    hands[0].isSplit = false;
    hands[0].splitAces = false;
    hands[0].result = null;
    hands[0].points = 0;
    getDealer(0).points = 0;
    setPhase('dealing');
    updateDisplay();
    commandQueue
        .addCmd(() => {
            drawTo(active(), true);
        }, animationDelays.deal)
        .addCmd(() => {
            drawTo(getDealer(0), false);
        }, animationDelays.deal)
        .addCmd(() => {
            drawTo(active(), true);
        }, animationDelays.deal)
        .addCmd(() => {
            drawTo(getDealer(0), true);
        }, animationDelays.deal)
        .addCmd(() => {
            score(active());
            score(getDealer(0));
            if (natural(active()) || natural(getDealer(0))) {
                finishRound();
            } else {
                phase = 'playing';
                updateDisplay();
            }
        }, animationDelays.immediate);
}

function hit(doubleDown) {
    const hand = active();
    if (doubleDown) hand.bet *= 2;
    setPhase('dealing');
    updateDisplay();
    commandQueue.addCmd(() => {
        drawTo(hand, true);
        score(hand);
        if (doubleDown || hand.points >= 21) {
            nextHand();
        } else {
            phase = 'playing';
            updateDisplay();
        }
    }, animationDelays.deal);
}

function split() {
    const hand = active(),
        next = getPlayer().stacks.filter(
            (stack) => hands.indexOf(stack) === -1,
        )[0];
    next.bet = hand.bet;
    next.isSplit = hand.isSplit = true;
    next.splitAces = hand.splitAces = hand.firstCard().face.value === 0;
    next.result = null;
    hand.tradeCard(next, 1);
    setStackPosition(next.firstCard(), 0);
    hands.splice(activeHandIndex + 1, 0, next);
    score(hand);
    score(next);
    setPhase('dealing');
    updateDisplay();
    commandQueue
        .addCmd(() => {
            drawTo(hand, true);
            score(hand);
        }, animationDelays.deal)
        .addCmd(() => {
            drawTo(next, true);
            score(next);
            next.cards.forEach((card) => {
                card.view.css('visibility', 'hidden');
            });
            if (hand.points >= 21 || hand.splitAces) {
                nextHand();
            } else {
                phase = 'playing';
                updateDisplay();
            }
        }, animationDelays.deal);
}

function reset() {
    phase = 'ready';
    hands = [];
    activeHandIndex = 0;
    writeMsg('&nbsp;');
    updateDisplay();
}

function gameMove(move) {
    if (!canMove(move)) {
        writeMsg('That action is not available now.');
        return;
    }
    writeMsg('&nbsp;');
    if (move === 'deal') deal();
    else if (move === 'hit') hit(false);
    else if (move === 'double') hit(true);
    else if (move === 'stay') {
        setPhase('dealer');
        nextHand();
    } else if (move === 'split') split();
}

export { reset, gameMove };
