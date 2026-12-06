import { $ } from '../vendor.js';
import { payouts, initialMoney, initialBet } from './GameValues.js';
import { player } from './GameMechanics.js';

function changeMoney(payout, bet) {
    if (payout == payouts.loss) {
        player().money -= bet;
    }
    if (payout == payouts.win) {
        player().money += bet;
    }
    if (payout == payouts.blackjack) {
        player().money += Math.ceil(bet * 1.5);
    }
}

function makeMoney() {
    player().money = initialMoney;
    player().currentBet = initialBet;
    player().baseBet = initialBet;
}

function resetBet() {
    player().currentBet = player().baseBet;
}

function drawMoney() {
    $('.db-money .db-value').html(player().money);
    $('.db-bet .db-value').html(player().currentBet);
}

export { changeMoney, makeMoney, resetBet, drawMoney };
