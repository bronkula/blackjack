define(['GameValues', 'GameMechanics', 'jquery'], function (
    gameValues,
    gameMechanics,
    $,
) {
    const moneyMechanics = {};

    moneyMechanics.changeMoney = function (payout, bet) {
        if (payout == gameValues.payouts.loss) {
            gameMechanics.player().money -= bet;
        }
        if (payout == gameValues.payouts.win) {
            gameMechanics.player().money += bet;
        }
        if (payout == gameValues.payouts.blackjack) {
            gameMechanics.player().money += Math.ceil(bet * 1.5);
        }
    };

    moneyMechanics.makeMoney = function () {
        gameMechanics.player().money = gameValues.initialMoney;
        gameMechanics.player().currentBet = gameValues.initialBet;
        gameMechanics.player().baseBet = gameValues.initialBet;
    };
    moneyMechanics.resetBet = function () {
        gameMechanics.player().currentBet = gameMechanics.player().baseBet;
    };

    moneyMechanics.drawMoney = function () {
        $('.db-money .db-value').html(gameMechanics.player().money);
        $('.db-bet .db-value').html(gameMechanics.player().currentBet);
    };

    return moneyMechanics;
});
