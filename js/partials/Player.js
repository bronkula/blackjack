import { Entity } from './Entity.js';
import { initialMoney, initialBet } from './GameValues.js';
const Player = function (id, name, x, y) {
    Entity.apply(this, arguments);
    this.id = id;
    this.name = name;
    this.stacks = [];
    this.pos = { x, y };
    this.money = initialMoney;
    this.bet = initialBet;
};

Player.prototype = Entity.prototype;
Player.prototype.constructor = Player;

export { Player };
