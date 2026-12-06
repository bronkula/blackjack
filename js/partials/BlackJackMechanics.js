define(['GameValues','GameMechanics','MoneyMechanics'],
    function(GV,GM,MM){

    var BM = {}, phase, hands, activeHand;

    function active() {
        return hands[activeHand];
    }

    function committedBet() {
        return hands.reduce(function(total, hand){ return total + hand.bet; }, 0);
    }

    function canMove(move) {
        var hand = active(), player = GM.player();
        if(move === 'deal') {
            return (phase === 'ready' || phase === 'finished') && player.money >= player.basebet;
        }
        if(phase !== 'playing') return false;
        if(move === 'hit' || move === 'stay') return true;
        if(move === 'double') {
            return hand.cards.length === 2 && player.money - committedBet() >= hand.bet;
        }
        if(move === 'split') {
            return hand.cards.length === 2 &&
                hand.cards[0].face.value === hand.cards[1].face.value &&
                hands.length < player.stacks.length &&
                player.money - committedBet() >= hand.bet;
        }
        return false;
    }

    function updateControls() {
        var moves = {
            deal: '.js-dealinitial',
            hit: '.js-hitplayer',
            stay: '.js-stayplayer',
            double: '.js-doubledown',
            split: '.js-splitcards'
        };
        Object.keys(moves).forEach(function(move){
            $(moves[move]).toggleClass('unavailable', !canMove(move));
        });
    }

    function updateDisplay() {
        var dealer = GM.dealer(0), hand = active();
        var dealerPoints = '';
        if(dealer.cards.length >= 2) {
            dealerPoints = dealer.firstCard().facedown ? dealer.cards[1].face.points : dealer.points;
        }
        $('.title-dealer .title-points').html(dealerPoints);
        $('.title-player .title-points').html(hand ? hand.points : '');
        $('.player-name').html(hands.length > 1 ? 'Hand ' + (activeHand + 1) + ' of ' + hands.length : 'Player');
        hands.forEach(function(playerHand, index){
            playerHand.cards.forEach(function(card){
                card.view.css('visibility', index === activeHand ? 'visible' : 'hidden');
            });
        });
        GM.player().currentbet = hand && phase !== 'finished' ? hand.bet : GM.player().basebet;
        MM.drawMoney();
        updateControls();
    }

    function setPhase(value) {
        phase = value;
        updateControls();
    }

    function drawTo(hand, faceUp) {
        if(!GM.deck(0).cards.length) {
            GM.discard(0).gatherCards(GM.deck(0));
            GM.deck(0).shuffle().shuffle();
        }
        if(!GM.deck(0).cards.length) {
            GM.writeMsg('No cards left to finish the round. Start a new game.');
            throw new Error('No cards left to finish the round');
        }
        var card = GM.deck(0).dealTo(hand);
        card.view.css('visibility', 'visible');
        if(faceUp) card.removeFaceDown();
        GM.setStackPosition(card);
        return card;
    }

    function score(hand) {
        var total = 0, aces = 0;
        hand.cards.forEach(function(card){
            if(card.face.value === 0) {
                total += 11;
                aces++;
            } else {
                total += card.face.points;
            }
        });
        while(total > 21 && aces) {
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
        var dealer = GM.dealer(0), dealerNatural = natural(dealer);
        var messages = [];
        dealer.firstCard().removeFaceDown();
        hands.forEach(function(hand, index){
            var result, type;
            if(hand.points > 21) {
                result = 'Bust! You lose';
                type = 0;
            } else if(dealerNatural) {
                result = natural(hand) ? 'Draw' : 'Dealer blackjack! You lose';
                type = natural(hand) ? -1 : 0;
            } else if(natural(hand)) {
                result = 'Blackjack! You win';
                type = 2;
            } else if(dealer.points > 21 || hand.points > dealer.points) {
                result = 'You win';
                type = 1;
            } else if(hand.points === dealer.points) {
                result = 'Draw';
                type = -1;
            } else {
                result = 'Dealer wins';
                type = 0;
            }
            if(type !== -1) MM.changeMoney(type, hand.bet);
            hand.result = result;
            messages.push((hands.length > 1 ? 'Hand ' + (index + 1) + ' ($' + hand.bet + '): ' : '') + result);
        });
        phase = 'finished';
        GM.writeMsg(messages.join('<br>'));
        if(GM.player().money < GM.player().basebet) GM.addMsg('<br>Not enough money to deal. Start a new game.');
        updateDisplay();
    }

    function dealerTurn() {
        var dealer = GM.dealer(0);
        dealer.firstCard().removeFaceDown();
        updateDisplay();
        if(hands.every(function(hand){ return hand.points > 21; }) || dealer.points >= 17) {
            finishRound();
            return;
        }
        GV.cmdStack.addCmd(function(){
            drawTo(dealer, true);
            score(dealer);
            dealerTurn();
        }, 200);
    }

    function nextHand() {
        if(activeHand + 1 < hands.length) {
            activeHand++;
            phase = 'playing';
            updateDisplay();
            if(active().points >= 21) nextHand();
        } else {
            phase = 'dealer';
            updateDisplay();
            dealerTurn();
        }
    }

    function discardHands() {
        GM.dealer(0).discardCards(GM.discard(0));
        GM.player().stacks.forEach(function(hand){
            hand.cards.forEach(function(card){ card.view.css('visibility', 'visible'); });
            hand.discardCards(GM.discard(0));
        });
    }

    function deal() {
        if(phase === 'finished') discardHands();
        hands = [GM.player(0)];
        activeHand = 0;
        hands[0].bet = GM.player().basebet;
        hands[0].isSplit = false;
        hands[0].result = null;
        hands[0].points = 0;
        GM.dealer(0).points = 0;
        setPhase('dealing');
        updateDisplay();
        GV.cmdStack.addCmd(function(){ drawTo(active(), true); }, 100)
            .addCmd(function(){ drawTo(GM.dealer(0), false); }, 100)
            .addCmd(function(){ drawTo(active(), true); }, 100)
            .addCmd(function(){ drawTo(GM.dealer(0), true); }, 100)
            .addCmd(function(){
                score(active());
                score(GM.dealer(0));
                if(natural(active()) || natural(GM.dealer(0))) {
                    finishRound();
                } else {
                    phase = 'playing';
                    updateDisplay();
                }
            }, 0);
    }

    function hit(doubleDown) {
        var hand = active();
        if(doubleDown) hand.bet *= 2;
        setPhase('dealing');
        updateDisplay();
        GV.cmdStack.addCmd(function(){
            drawTo(hand, true);
            score(hand);
            if(doubleDown || hand.points >= 21) {
                nextHand();
            } else {
                phase = 'playing';
                updateDisplay();
            }
        }, 100);
    }

    function split() {
        var hand = active(), next = GM.player().stacks.filter(function(stack){
            return hands.indexOf(stack) === -1;
        })[0];
        next.bet = hand.bet;
        next.isSplit = hand.isSplit = true;
        next.result = null;
        hand.tradeCard(next, 1);
        GM.setStackPosition(next.firstCard(), 0);
        hands.splice(activeHand + 1, 0, next);
        score(hand);
        score(next);
        setPhase('dealing');
        updateDisplay();
        GV.cmdStack.addCmd(function(){
            drawTo(hand, true);
            score(hand);
        }, 100).addCmd(function(){
            drawTo(next, true);
            score(next);
            next.cards.forEach(function(card){ card.view.css('visibility', 'hidden'); });
            phase = 'playing';
            updateDisplay();
            if(hand.points >= 21) nextHand();
        }, 100);
    }

    BM.reset = function(){
        phase = 'ready';
        hands = [];
        activeHand = 0;
        GM.writeMsg('&nbsp;');
        updateDisplay();
    };

    BM.gameMove = function(move){
        if(!canMove(move)) {
            GM.writeMsg('That action is not available now.');
            return;
        }
        GM.writeMsg('&nbsp;');
        if(move === 'deal') deal();
        else if(move === 'hit') hit(false);
        else if(move === 'double') hit(true);
        else if(move === 'stay') {
            setPhase('dealer');
            nextHand();
        }
        else if(move === 'split') split();
    };

    return BM;
});
