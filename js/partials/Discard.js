import { Entity } from './Entity.js';
const Discard = function (id, name, x, y) {
    Entity.apply(this, arguments);
    this.id = id;
    this.name = name;
    this.stacks = [];
    this.pos = { x, y };
};

Discard.prototype = Entity.prototype;
Discard.prototype.constructor = Discard;

export { Discard };
