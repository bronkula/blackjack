define(['GameValues','GameMechanics'],function(GV,GM){

    const MM = {};

    MM.changeMoney = function(type, bet) {
        if(type==0){
            GM.player().money -= bet;
        }
        if(type==1){
            GM.player().money += bet;
        }
        if(type==2){
            GM.player().money += Math.ceil(bet * 1.5);
        }
    };

    MM.makeMoney = function(){
        GM.player().money = 100;
        GM.player().currentbet = 10;
        GM.player().basebet = 10;
    };
    MM.resetBet = function() {
        GM.player().currentbet = GM.player().basebet;
    };

    MM.drawMoney = function(){
        $(".db-money .db-value").html(GM.player().money);
        $(".db-bet .db-value").html(GM.player().currentbet);
    };

    return MM;
});