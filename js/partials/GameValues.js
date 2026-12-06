import { $ } from '../vendor.js';
import { StackCommand } from './StackCommand.js';

const gameVersion = 0.6;
const creator = 'Hamilton Cline';
const creatorEmail = 'hamdiggy@gmail.com';
const creatorWebsite = 'http://www.hamiltondraws.com';

const entityIds = { deck: 0, dealer: 1, player: 2, discard: 3 };
const payouts = { loss: 0, win: 1, blackjack: 2, draw: -1 };
const animationDelays = { deal: 100, dealer: 200, immediate: 0 };
const initialMoney = 100;
const initialBet = 10;
const maxHands = 4;
const dealerStandPoints = 17;
const entityZIndexGap = 60;
const stackOffset = 2;

const stackModulo = 5;
const cardFontSize = 30;
const cardWidth = cardFontSize * 1.6666;
const cardHeight = cardFontSize * 2.3333;
const rowGap = 30;
const cardGap = 5;

const deckTop = rowGap;
const deckLeft = rowGap;
const dealerTop = deckTop + cardHeight + rowGap;
const dealerLeft = deckLeft / 2;
const playerTop = dealerTop + cardHeight + rowGap;
const playerLeft = deckLeft / 2;
const discardTop = playerTop + cardHeight + rowGap;
const discardLeft = 0;

const playerMoney = initialMoney;
const playerBet = initialBet;
const commandQueue = new StackCommand();
const viewGame = $('.view-game');
const viewCards = $('.view-cards');
const viewControls = $('.view-controls');
const viewStats = $('.view-stats');

export {
    gameVersion,
    creator,
    creatorEmail,
    creatorWebsite,
    entityIds,
    payouts,
    animationDelays,
    initialMoney,
    initialBet,
    maxHands,
    dealerStandPoints,
    entityZIndexGap,
    stackOffset,
    stackModulo,
    cardFontSize,
    cardWidth,
    cardHeight,
    rowGap,
    cardGap,
    deckTop,
    deckLeft,
    dealerTop,
    dealerLeft,
    playerTop,
    playerLeft,
    discardTop,
    discardLeft,
    playerMoney,
    playerBet,
    commandQueue,
    viewGame,
    viewCards,
    viewControls,
    viewStats,
};
