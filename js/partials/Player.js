define(['Entity', 'GameValues'], function (Entity, gameValues) {
    const Player = function (id, name, x, y) {
        Entity.apply(this, arguments);
        this.id = id;
        this.name = name;
        this.stacks = [];
        this.pos = { x, y };
        this.money = gameValues.initialMoney;
        this.bet = gameValues.initialBet;
    };

    Player.prototype = Entity.prototype;
    Player.prototype.constructor = Player;

    return Player;
});
