define([
    'underscore',
    'jquery',
    'GameValues',
    'GameMechanics',
    'BlackJackMechanics',
    'MoneyMechanics',
    'Deck',
    'Dealer',
    'Player',
    'Discard',
], function (
    _underscore,
    $,
    gameValues,
    gameMechanics,
    blackjackMechanics,
    moneyMechanics,
    Deck,
    Dealer,
    Player,
    Discard,
) {
    function init() {
        $('.game-version').html(`v${gameValues.gameVersion}`);
        $('.view-cards').css({
            'font-size': `${gameValues.cardFontSize}px`,
        });
        $('.title-dealer').css({
            top: `${gameValues.rowGap + gameValues.cardHeight + gameValues.cardGap}px`,
        });
        $('.title-player').css({
            top: `${(gameValues.rowGap + gameValues.cardHeight) * 2 + gameValues.cardGap}px`,
        });

        $('.js-newgame').on('click', startGame);
        $('.js-dealinitial').on('click', () => {
            blackjackMechanics.gameMove('deal');
        });
        $('.js-hitplayer').on('click', () => {
            blackjackMechanics.gameMove('hit');
        });
        $('.js-stayplayer').on('click', () => {
            blackjackMechanics.gameMove('stay');
        });
        $('.js-doubledown').on('click', () => {
            blackjackMechanics.gameMove('double');
        });
        $('.js-splitcards').on('click', () => {
            blackjackMechanics.gameMove('split');
        });

        $('body')
            .on('click', '.card', function () {
                console.log($(this).data('card'));
            })
            .on('keypress', (event) => {
                if (event.keyCode == 97) blackjackMechanics.gameMove('deal');
                else if (event.keyCode == 115)
                    blackjackMechanics.gameMove('hit');
                else if (event.keyCode == 100)
                    blackjackMechanics.gameMove('stay');
            });
        startGame();
    }

    function startGame() {
        gameValues.commandQueue.reset();
        const { deck, dealer, player, discard } = gameValues.entityIds;
        const entities = [
            new Deck(
                deck,
                'Deck',
                gameValues.deckLeft,
                gameValues.deckTop,
            ).makeStacks(1),
            new Dealer(
                dealer,
                'Dealer',
                gameValues.dealerLeft,
                gameValues.dealerTop,
            ).makeStacks(1),
            new Player(
                player,
                'Player',
                gameValues.playerLeft,
                gameValues.playerTop,
            ).makeStacks(gameValues.maxHands),
            new Discard(
                discard,
                'Discard',
                gameValues.discardLeft,
                gameValues.discardTop,
            ).makeStacks(1),
        ];
        gameMechanics.makeEntities(entities);
        moneyMechanics.makeMoney();
        moneyMechanics.drawMoney();
        $('.view-cards').empty();
        gameMechanics.deck(0).freshDeck().drawDeck().shuffle();
        blackjackMechanics.reset();
    }

    return { init };
});
