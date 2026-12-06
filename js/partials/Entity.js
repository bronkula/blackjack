define(['CardStack'], function (CardStack) {
    const Entity = function (id, name, x, y) {
        this.id = id;
        this.name = name;
        this.stacks = [];
        this.pos = { x, y };
    };
    Entity.prototype.makeStacks = function (count) {
        this.stacks = [];
        for (let index = 0; index < count; index++) {
            this.stacks[index] = new CardStack(
                this,
                index,
                this.pos.x,
                this.pos.y,
            );
        }
        return this;
    };
    Entity.prototype.cards = function () {
        return this.stacks[0];
    };

    return Entity;
});
