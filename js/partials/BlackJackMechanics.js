define(['GameValues', 'GameMechanics', 'MoneyMechanics', 'jquery'], function (
    gameValues,
    gameMechanics,
    moneyMechanics,
    $,
) {
    /**
     * @typedef {'ready'|'dealing'|'playing'|'dealer'|'finished'} RoundPhase
     * @typedef {CardStackState & {bet: number, isSplit: boolean, result: string|null}} PlayerHand
     */
    const blackjackMechanics = {};
    /** @type {RoundPhase} */
    let phase;
    /** @type {PlayerHand[]} */
    let hands;
    /** @type {number} */
    let activeHandIndex;
    const { payouts, animationDelays } = gameValues;

    function active() {
        return hands[activeHandIndex];
    }

    function committedBet() {
        return hands.reduce((total, hand) => total + hand.bet, 0);
    }

    function canMove(move) {
        const hand = active(),
            player = gameMechanics.player();
        if (move === 'deal') {
            return (
                (phase === 'ready' || phase === 'finished') &&
                player.money >= player.baseBet
            );
        }
        if (phase !== 'playing') return false;
        if (move === 'hit' || move === 'stay') return true;
        if (move === 'double') {
            return (
                hand.cards.length === 2 &&
                player.money - committedBet() >= hand.bet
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
        const dealer = gameMechanics.dealer(0),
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
        gameMechanics.player().currentBet =
            hand && phase !== 'finished'
                ? hand.bet
                : gameMechanics.player().baseBet;
        moneyMechanics.drawMoney();
        updateControls();
    }

    function setPhase(value) {
        phase = value;
        updateControls();
    }

    function drawTo(hand, faceUp) {
        if (!gameMechanics.deck(0).cards.length) {
            gameMechanics.discard(0).gatherCards(gameMechanics.deck(0));
            gameMechanics.deck(0).shuffle().shuffle();
        }
        if (!gameMechanics.deck(0).cards.length) {
            gameMechanics.writeMsg(
                'No cards left to finish the round. Start a new game.',
            );
            throw new Error('No cards left to finish the round');
        }
        const card = gameMechanics.deck(0).dealTo(hand);
        card.view.css('visibility', 'visible');
        if (faceUp) card.removeFaceDown();
        gameMechanics.setStackPosition(card);
        return card;
    }

    /** @param {CardStackState} hand */
    function score(hand) {
        let total = 0,
            aces = 0;
        hand.cards.forEach((card) => {
            if (card.face.value === 0) {
                total += 11;
                aces++;
            } else {
                total += card.face.points;
            }
        });
        while (total > 21 && aces) {
            total -= 10;
            aces--;
        }
        hand.points = total;
        hand.soft = aces > 0;
    }

    function natural(hand) {
        return !hand.isSplit && hand.cards.length === 2 && hand.points === 21;
    }

    function finishRound() {
        const dealer = gameMechanics.dealer(0),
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
            if (payout !== payouts.draw)
                moneyMechanics.changeMoney(payout, hand.bet);
            hand.result = result;
            messages.push(
                (hands.length > 1 ? `Hand ${index + 1} ($${hand.bet}): ` : '') +
                    result,
            );
        });
        phase = 'finished';
        gameMechanics.writeMsg(messages.join('<br>'));
        if (gameMechanics.player().money < gameMechanics.player().baseBet)
            gameMechanics.addMsg(
                '<br>Not enough money to deal. Start a new game.',
            );
        updateDisplay();
    }

    function dealerTurn() {
        const dealer = gameMechanics.dealer(0);
        dealer.firstCard().removeFaceDown();
        updateDisplay();
        if (
            hands.every((hand) => hand.points > 21) ||
            dealer.points >= gameValues.dealerStandPoints
        ) {
            finishRound();
            return;
        }
        gameValues.commandQueue.addCmd(() => {
            drawTo(dealer, true);
            score(dealer);
            dealerTurn();
        }, animationDelays.dealer);
    }

    function nextHand() {
        if (activeHandIndex + 1 < hands.length) {
            activeHandIndex++;
            phase = 'playing';
            updateDisplay();
            if (active().points >= 21) nextHand();
        } else {
            phase = 'dealer';
            updateDisplay();
            dealerTurn();
        }
    }

    function discardHands() {
        gameMechanics.dealer(0).discardCards(gameMechanics.discard(0));
        gameMechanics.player().stacks.forEach((hand) => {
            hand.cards.forEach((card) => {
                card.view.css('visibility', 'visible');
            });
            hand.discardCards(gameMechanics.discard(0));
        });
    }

    function deal() {
        if (phase === 'finished') discardHands();
        hands = [gameMechanics.player(0)];
        activeHandIndex = 0;
        hands[0].bet = gameMechanics.player().baseBet;
        hands[0].isSplit = false;
        hands[0].result = null;
        hands[0].points = 0;
        gameMechanics.dealer(0).points = 0;
        setPhase('dealing');
        updateDisplay();
        gameValues.commandQueue
            .addCmd(() => {
                drawTo(active(), true);
            }, animationDelays.deal)
            .addCmd(() => {
                drawTo(gameMechanics.dealer(0), false);
            }, animationDelays.deal)
            .addCmd(() => {
                drawTo(active(), true);
            }, animationDelays.deal)
            .addCmd(() => {
                drawTo(gameMechanics.dealer(0), true);
            }, animationDelays.deal)
            .addCmd(() => {
                score(active());
                score(gameMechanics.dealer(0));
                if (natural(active()) || natural(gameMechanics.dealer(0))) {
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
        gameValues.commandQueue.addCmd(() => {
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
            next = gameMechanics
                .player()
                .stacks.filter((stack) => hands.indexOf(stack) === -1)[0];
        next.bet = hand.bet;
        next.isSplit = hand.isSplit = true;
        next.result = null;
        hand.tradeCard(next, 1);
        gameMechanics.setStackPosition(next.firstCard(), 0);
        hands.splice(activeHandIndex + 1, 0, next);
        score(hand);
        score(next);
        setPhase('dealing');
        updateDisplay();
        gameValues.commandQueue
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
                phase = 'playing';
                updateDisplay();
                if (hand.points >= 21) nextHand();
            }, animationDelays.deal);
    }

    blackjackMechanics.reset = function () {
        phase = 'ready';
        hands = [];
        activeHandIndex = 0;
        gameMechanics.writeMsg('&nbsp;');
        updateDisplay();
    };

    blackjackMechanics.gameMove = function (move) {
        if (!canMove(move)) {
            gameMechanics.writeMsg('That action is not available now.');
            return;
        }
        gameMechanics.writeMsg('&nbsp;');
        if (move === 'deal') deal();
        else if (move === 'hit') hit(false);
        else if (move === 'double') hit(true);
        else if (move === 'stay') {
            setPhase('dealer');
            nextHand();
        } else if (move === 'split') split();
    };

    return blackjackMechanics;
});
