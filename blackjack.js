(function () {
    const BJ = {};
    const entityIds = { deck: 0, dealer: 1, player: 2, discard: 3 };
    const payouts = { loss: 0, win: 1, blackjack: 2 };
    const animationDelays = {
        deal: 100,
        discard: 150,
        dealer: 200,
        gather: 300,
        choice: 10,
        immediate: 0,
    };
    BJ.suits = [
        { name: 'Spades', value: 0, color: 'black', icon: '&spades;' },
        { name: 'Hearts', value: 1, color: 'red', icon: '&hearts;' },
        { name: 'Clubs', value: 2, color: 'black', icon: '&clubs;' },
        { name: 'Diamonds', value: 3, color: 'red', icon: '&diams;' },
    ];
    BJ.faces = [
        { name: 'Ace', value: 0, points: 11, icon: 'A' },
        { name: 'Two', value: 1, points: 2, icon: '2' },
        { name: 'Three', value: 2, points: 3, icon: '3' },
        { name: 'Four', value: 3, points: 4, icon: '4' },
        { name: 'Five', value: 4, points: 5, icon: '5' },
        { name: 'Six', value: 5, points: 6, icon: '6' },
        { name: 'Seven', value: 6, points: 7, icon: '7' },
        { name: 'Eight', value: 7, points: 8, icon: '8' },
        { name: 'Nine', value: 8, points: 9, icon: '9' },
        { name: 'Ten', value: 9, points: 10, icon: '10' },
        { name: 'Jack', value: 10, points: 10, icon: 'J' },
        { name: 'Queen', value: 11, points: 10, icon: 'Q' },
        { name: 'King', value: 12, points: 10, icon: 'K' },
    ];
    BJ.stackModulo = 5;
    BJ.cardFontSize = 30;
    BJ.cardWidth = BJ.cardFontSize * 1.6666;
    BJ.cardHeight = BJ.cardFontSize * 2.3333;

    BJ.rowGap = 30;
    BJ.cardGap = 5;

    BJ.deckTop = BJ.rowGap;
    BJ.deckLeft = BJ.rowGap;

    BJ.dealerTop = BJ.deckTop + BJ.cardHeight + BJ.rowGap;
    BJ.dealerLeft = BJ.deckLeft / 2;

    BJ.playerTop = BJ.dealerTop + BJ.cardHeight + BJ.rowGap;
    BJ.playerLeft = BJ.deckLeft / 2;

    BJ.discardTop = BJ.playerTop + BJ.cardHeight + BJ.rowGap;
    BJ.discardLeft = 0;

    BJ.playerMoney = 100;
    BJ.playerBet = 10;

    BJ.deck = function () {
        return BJ.stacks[entityIds.deck];
    };
    BJ.dealer = function () {
        return BJ.stacks[entityIds.dealer];
    };
    BJ.player = function () {
        return BJ.stacks[entityIds.player];
    };
    BJ.discard = function () {
        return BJ.stacks[entityIds.discard];
    };

    BJ.init = function () {
        BJ.cmdStack = new StackCommand();

        BJ.cardTemplate = _.template($('#Card').html());

        $('.view-cards').css({ 'font-size': BJ.cardFontSize + 'px' });
        $('.title-dealer').css({
            top: BJ.rowGap + BJ.cardHeight + BJ.cardGap + 'px',
        });
        $('.title-player').css({
            top: (BJ.rowGap + BJ.cardHeight) * 2 + BJ.cardGap + 'px',
        });

        BJ.viewGame = $('.view-game');
        BJ.viewCards = $('.view-cards');
        BJ.viewControls = $('.view-controls');
        BJ.viewStats = $('.view-stats');

        $('h1').on('click', BJ.startGame);
        $('.js-dealcards').on('click', function () {
            BJ.deck().freshDeck(BJ.suits, BJ.faces).shuffle();
        });
        $('.js-newgame').on('click', BJ.startGame);
        $('.js-gathercards').on('click', function () {
            BJ.gatherCards();
        });
        $('.js-discardhands').on('click', function () {
            BJ.discardHands();
        });
        $('.js-shuffledeck').on('click', function () {
            BJ.deck().shuffle();
        });
        $('.js-dealplayer').on('click', function () {
            if (BJ.deck().cards.length) {
                BJ.deck()
                    .dealTo(BJ.player())
                    .removeFaceDown()
                    .setStackPosition();
                BJ.deck()
                    .dealTo(BJ.player())
                    .removeFaceDown()
                    .setStackPosition();
            }
        });
        $('.js-dealdealer').on('click', function () {
            if (BJ.deck().cards.length) {
                BJ.deck().dealTo(BJ.dealer()).setStackPosition();
                BJ.deck()
                    .dealTo(BJ.dealer())
                    .removeFaceDown()
                    .setStackPosition();
            }
        });
        $('.js-dealinitial').on('click', function () {
            BJ.gameMove('deal');
        });
        $('.js-hitplayer').on('click', function () {
            BJ.gameMove('hit');
        });
        $('.js-stayplayer').on('click', function () {
            BJ.gameMove('stay');
        });
        $('.js-doubledown').on('click', function () {
            BJ.gameMove('double');
        });
        $('.js-splitcards').on('click', function () {
            BJ.gameMove('split');
        });

        $('body')
            .on('click', '.card', function () {
                console.log($(this).data('card'));
            })
            .on('keypress', function (e) {
                if (e.keyCode == 97) BJ.dealInitial();
                else if (e.keyCode == 115) BJ.hitPlayer();
                else if (e.keyCode == 100) BJ.stayPlayer();
            });

        BJ.makeGameDB();
        BJ.drawGameDB();

        BJ.startGame();
    };

    BJ.resetStacks = function () {
        BJ.stacks = [
            new CardStack(entityIds.deck, 'Deck', [], BJ.deckLeft, BJ.deckTop),
            new CardStack(
                entityIds.dealer,
                'Dealer',
                [],
                BJ.dealerLeft,
                BJ.dealerTop,
            ),
            new CardStack(
                entityIds.player,
                'Player',
                [],
                BJ.playerLeft,
                BJ.playerTop,
            ),
            new CardStack(
                entityIds.discard,
                'Discard',
                [],
                BJ.discardLeft,
                BJ.discardTop,
            ),
        ];
        BJ.writeMsg('&nbsp;');
    };
    BJ.startGame = function () {
        BJ.resetStacks();
        $('.view-cards').empty();
        BJ.deck().freshDeck(BJ.suits, BJ.faces).shuffle();
    };

    BJ.makeGameDB = function () {
        BJ.playerMoney = 100;
        BJ.playerBet = 10;
    };
    BJ.drawGameDB = function () {
        $('.db-money .db-value').html(BJ.playerMoney);
        $('.db-bet .db-value').html(BJ.playerBet);
    };

    BJ.changeMoney = function (payout) {
        if (payout == payouts.loss) {
            BJ.playerMoney -= BJ.playerBet;
        }
        if (payout == payouts.win) {
            BJ.playerMoney += BJ.playerBet;
        }
        if (payout == payouts.blackjack) {
            BJ.playerMoney += Math.ceil(BJ.playerBet * 1.5);
        }
    };

    BJ.drawDeckInStats = function () {
        const $div = $("<div class='row'>");
        for (const index in BJ.deck().cards) {
            const card = BJ.deck().cards[index];
            $div.append(card.view, ' ');
        }
        BJ.viewStats.append($div);
    };

    BJ.gatherCards = function () {
        BJ.dealer().gatherCards(BJ.deck());
        BJ.player().gatherCards(BJ.deck());
        BJ.discard().gatherCards(BJ.deck());
        BJ.deck().drawStack();
    };
    BJ.discardHands = function () {
        BJ.dealer().discardCards(BJ.discard());
        BJ.player().discardCards(BJ.discard());
        if (!BJ.deck().cards.length) BJ.gatherDiscard();
    };
    BJ.gatherDiscard = function () {
        BJ.discard().gatherCards();
        BJ.deck().shuffle().shuffle();
        BJ.cmdStack.delay(animationDelays.gather);
    };
    BJ.dealerScore = function () {
        return BJ.dealer().firstCard().facedown
            ? BJ.dealer().cards[1].face.points
            : BJ.dealer().points;
    };
    BJ.playerScore = function () {
        return BJ.player().points;
    };
    BJ.writeScores = function () {
        $('.title-dealer .title-points').html(BJ.dealerScore());
        $('.title-player .title-points').html(BJ.playerScore());
    };

    BJ.checkHand = function (hand) {
        hand.points = 0;
        hand.soft = false;
        const cardCount = hand.cards.length;
        for (let index = 0; index < cardCount; index++) {
            BJ.checkCard(hand, hand.cards[index]);
        }
    };
    BJ.checkCard = function (hand, card) {
        if (card.face.value == 0) {
            if (hand.points + 11 <= 21) {
                hand.points += 11;
                hand.soft = true;
            } else if (hand.soft && hand.points + 1 < 21) {
                hand.points += 1;
                hand.soft = true;
            } else {
                hand.points++;
                hand.soft = false;
            }
        } else {
            hand.points += card.face.points;
        }

        if (hand.soft && hand.points > 21) {
            hand.points -= 10;
            hand.soft = false;
        }
    };
    BJ.checkScenario = function () {
        const dealer = BJ.dealer(),
            player = BJ.player();
        let result = false;

        if (dealer.points == 21) {
            if (player.points == 21) {
                BJ.writeMsg("It's a Draw!");
            } else if (dealer.cards.length == 2) {
                BJ.writeMsg('Dealer Blackjack! You Lose!');
                BJ.changeMoney(payouts.loss);
            } else {
                BJ.writeMsg('Dealer 21! You Lose!');
                BJ.changeMoney(payouts.loss);
            }
        } else if (player.cards.length == 2 && player.points == 21) {
            BJ.writeMsg('Blackjack! You Win!');
            BJ.changeMoney(payouts.blackjack);
        } else if (dealer.points > 21) {
            BJ.writeMsg('Dealer Busts! You Win!');
            BJ.changeMoney(payouts.win);
        } else if (player.points > 21) {
            BJ.writeMsg('Player Busts! You Lose');
            BJ.changeMoney(payouts.loss);
        } else if (dealer.points > 16 && !dealer.firstCard().facedown) {
            if (dealer.points > player.points) {
                BJ.writeMsg('Dealer Wins! You Lose!');
                BJ.changeMoney(payouts.loss);
            } else if (dealer.points == player.points) {
                BJ.writeMsg("It's a Draw!");
            } else {
                BJ.writeMsg('You Win!');
                BJ.changeMoney(payouts.win);
            }
        } else if (player.points == 21 && !dealer.firstCard().facedown) {
            BJ.writeMsg('21!');
            result = true;
        } else {
            result = true;
        }

        if (!result) {
            dealer.firstCard().removeFaceDown();
            BJ.drawGameDB();
        }
        BJ.writeScores();
        return result;
    };

    BJ.playDealer = function () {
        BJ.dealer().cards[0].removeFaceDown();
        BJ.cmdStack.addCmd(BJ.makeDealerChoice, animationDelays.choice);
    };
    BJ.makeDealerChoice = function () {
        if (!BJ.deck().cards.length) {
            BJ.gatherDiscard();
        }
        if (BJ.checkScenario()) {
            BJ.deck().dealTo(BJ.dealer()).removeFaceDown().setStackPosition();
            BJ.checkCard(BJ.dealer(), BJ.dealer().lastCard());
            BJ.cmdStack.addCmd(BJ.makeDealerChoice, animationDelays.dealer);
        }
    };

    BJ.gameMove = function (move) {
        if (
            !BJ.deck().cards.length &&
            !BJ.dealer().cards.length &&
            !BJ.player().cards.length &&
            !BJ.discard().cards.length
        ) {
            BJ.deck().freshDeck(BJ.suits, BJ.faces).shuffle().shuffle();
        }
        if (!BJ.deck().cards.length) {
            BJ.gatherDiscard();
        }

        BJ.writeMsg('&nbsp;');

        switch (move) {
            case 'deal':
                BJ.dealInitial();
                break;
            case 'hit':
                BJ.hitPlayer();
                break;
            case 'stay':
                BJ.stayPlayer();
                break;
        }
    };
    BJ.dealInitial = function () {
        if (BJ.dealer().cards.length || BJ.player().cards.length) {
            if (BJ.dealer().firstCard().facedown) {
                BJ.writeMsg('Finish the hand first');
                return;
            } else {
                BJ.cmdStack.addCmd(BJ.discardHands, animationDelays.discard);
            }
        }
        if (BJ.deck().cards.length || BJ.discard().cards.length) {
            if (BJ.deck().cards.length < 4) {
                BJ.gatherDiscard();
            }
            BJ.cmdStack
                .addCmd(function () {
                    BJ.deck()
                        .dealTo(BJ.player())
                        .removeFaceDown()
                        .setStackPosition();
                }, animationDelays.deal)
                .addCmd(function () {
                    BJ.deck().dealTo(BJ.dealer()).setStackPosition();
                }, animationDelays.deal)
                .addCmd(function () {
                    BJ.deck()
                        .dealTo(BJ.player())
                        .removeFaceDown()
                        .setStackPosition();
                }, animationDelays.deal)
                .addCmd(function () {
                    BJ.deck()
                        .dealTo(BJ.dealer())
                        .removeFaceDown()
                        .setStackPosition();
                }, animationDelays.deal)
                .addCmd(function () {
                    BJ.checkHand(BJ.player());
                    BJ.checkHand(BJ.dealer());
                    BJ.checkScenario();
                }, animationDelays.immediate);
        }
    };
    BJ.hitPlayer = function () {
        if (!BJ.dealer().firstCard().facedown) {
            BJ.writeMsg('Game Over<br>Deal a New Hand');
            return;
        }
        if (BJ.deck().cards.length || BJ.discard().cards.length) {
            BJ.cmdStack.addCmd(function () {
                BJ.deck()
                    .dealTo(BJ.player())
                    .removeFaceDown()
                    .setStackPosition();
                BJ.checkHand(BJ.player());
                BJ.checkScenario();
            }, animationDelays.deal);
        }
    };
    BJ.stayPlayer = function () {
        if (!BJ.dealer().firstCard().facedown) {
            BJ.writeMsg('Game Over<br>Deal a New Hand');
            return;
        }
        if (BJ.deck().cards.length || BJ.discard().cards.length) {
            BJ.playDealer();
        }
    };

    BJ.writeMsg = function (msg) {
        $('.db-message').html(msg);
    };
    BJ.addMsg = function (msg) {
        $('.db-message').append(msg);
    };

    BJ.init();

    window.BJ = BJ;
})();
