import { $ } from '../vendor.js';
import {
    gameVersion,
    cardFontSize,
    rowGap,
    cardHeight,
    cardGap,
    commandQueue,
    entityIds,
    deckLeft,
    deckTop,
    dealerLeft,
    dealerTop,
    playerLeft,
    playerTop,
    discardLeft,
    discardTop,
    maxHands,
} from './GameValues.js';
import { makeEntities, deck } from './GameMechanics.js';
import { gameMove, reset } from './BlackJackMechanics.js';
import { makeMoney, drawMoney } from './MoneyMechanics.js';
import { Deck } from './Deck.js';
import { Dealer } from './Dealer.js';
import { Player } from './Player.js';
import { Discard } from './Discard.js';

function init() {
    $('.game-version').html(`v${gameVersion}`);
    $('.view-cards').css({ 'font-size': `${cardFontSize}px` });
    $('.title-dealer').css({ top: `${rowGap + cardHeight + cardGap}px` });
    $('.title-player').css({ top: `${(rowGap + cardHeight) * 2 + cardGap}px` });

    $('.js-newgame').on('click', startGame);
    $('.js-dealinitial').on('click', () => {
        gameMove('deal');
    });
    $('.js-hitplayer').on('click', () => {
        gameMove('hit');
    });
    $('.js-stayplayer').on('click', () => {
        gameMove('stay');
    });
    $('.js-doubledown').on('click', () => {
        gameMove('double');
    });
    $('.js-splitcards').on('click', () => {
        gameMove('split');
    });

    $('body')
        .on('click', '.card', function () {
            console.log($(this).data('card'));
        })
        .on('keypress', (event) => {
            if (event.keyCode == 97) gameMove('deal');
            else if (event.keyCode == 115) gameMove('hit');
            else if (event.keyCode == 100) gameMove('stay');
        });
    startGame();
}

function startGame() {
    commandQueue.reset();
    const entities = [
        new Deck(entityIds.deck, 'Deck', deckLeft, deckTop).makeStacks(1),
        new Dealer(
            entityIds.dealer,
            'Dealer',
            dealerLeft,
            dealerTop,
        ).makeStacks(1),
        new Player(
            entityIds.player,
            'Player',
            playerLeft,
            playerTop,
        ).makeStacks(maxHands),
        new Discard(
            entityIds.discard,
            'Discard',
            discardLeft,
            discardTop,
        ).makeStacks(1),
    ];
    makeEntities(entities);
    makeMoney();
    drawMoney();
    $('.view-cards').empty();
    deck(0).freshDeck().drawDeck().shuffle();
    reset();
}

export { init };
