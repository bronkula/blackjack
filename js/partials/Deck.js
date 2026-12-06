import { Entity } from './Entity.js';
const Deck = function (id, name, x, y) {
    Entity.apply(this, arguments);
    this.id = id;
    this.name = name;
    this.stacks = [];
    this.pos = { x, y };
};

Deck.prototype = Entity.prototype;
Deck.prototype.constructor = Deck;

export { Deck };
