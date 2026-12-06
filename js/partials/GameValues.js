define(['jquery', 'StackCommand'], function ($, StackCommand) {
    const gameValues = {};

    gameValues.gameVersion = 0.6;
    gameValues.creator = 'Hamilton Cline';
    gameValues.creatorEmail = 'hamdiggy@gmail.com';
    gameValues.creatorWebsite = 'http://www.hamiltondraws.com';

    gameValues.entityIds = { deck: 0, dealer: 1, player: 2, discard: 3 };
    gameValues.payouts = { loss: 0, win: 1, blackjack: 2, draw: -1 };
    gameValues.animationDelays = { deal: 100, dealer: 200, immediate: 0 };
    gameValues.initialMoney = 100;
    gameValues.initialBet = 10;
    gameValues.maxHands = 4;
    gameValues.dealerStandPoints = 17;
    gameValues.entityZIndexGap = 60;
    gameValues.stackOffset = 2;

    gameValues.stackModulo = 5;
    gameValues.cardFontSize = 30;
    gameValues.cardWidth = gameValues.cardFontSize * 1.6666;
    gameValues.cardHeight = gameValues.cardFontSize * 2.3333;

    gameValues.rowGap = 30;
    gameValues.cardGap = 5;

    gameValues.deckTop = gameValues.rowGap;
    gameValues.deckLeft = gameValues.rowGap;

    gameValues.dealerTop =
        gameValues.deckTop + gameValues.cardHeight + gameValues.rowGap;
    gameValues.dealerLeft = gameValues.deckLeft / 2;

    gameValues.playerTop =
        gameValues.dealerTop + gameValues.cardHeight + gameValues.rowGap;
    gameValues.playerLeft = gameValues.deckLeft / 2;

    gameValues.discardTop =
        gameValues.playerTop + gameValues.cardHeight + gameValues.rowGap;
    gameValues.discardLeft = 0;

    gameValues.playerMoney = gameValues.initialMoney;
    gameValues.playerBet = gameValues.initialBet;

    gameValues.entities = [];

    gameValues.commandQueue = new StackCommand();

    gameValues.viewGame = $('.view-game');
    gameValues.viewCards = $('.view-cards');
    gameValues.viewControls = $('.view-controls');
    gameValues.viewStats = $('.view-stats');

    return gameValues;
});
