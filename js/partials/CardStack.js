define([
    'Card',
    'SuitFace',
    'GameValues',
    'GameMechanics',
    'underscore',
], function (Card, suitFace, gameValues, gameMechanics, _) {
    /**
     * @typedef {Object} CardStackState
     * @property {CardState[]} cards
     * @property {number} points
     * @property {boolean} soft Whether an ace currently counts as eleven.
     * @property {{x: number, y: number}} pos
     */
    const CardStack = function (entity, id, x, y) {
        this.cards = [];
        this.id = id;
        this.entity = entity;
        this.pos = {
            x,
            y,
        };
        this.points = 0;
        this.soft = false;
    };
    CardStack.prototype.shuffle = function () {
        const temp = [];
        while (this.cards.length) {
            const card = this.cards.splice(
                Math.floor(Math.random() * this.cards.length),
                1,
            )[0];
            if (!this.id) {
                gameMechanics.setStackPosition(card, temp.length);
            }
            temp.push(card);
        }
        this.cards = temp;
        return this;
    };
    CardStack.prototype.freshDeck = function () {
        this.cards = [];
        for (const suitIndex in suitFace.suits) {
            for (const faceIndex in suitFace.faces) {
                this.cards.push(
                    new Card(
                        suitFace.suits[suitIndex],
                        suitFace.faces[faceIndex],
                        this,
                    ),
                );
            }
        }
        return this;
    };
    CardStack.prototype.drawDeck = function () {
        for (const index in this.cards) {
            gameValues.viewCards.append(this.cards[index].view);
        }
        return this;
    };
    CardStack.prototype.orderBy = function (property) {
        this.cards = _.sortBy(this.cards, (card) => card[property].value);
        return this;
    };
    CardStack.prototype.reOrder = function () {
        this.orderBy('face').orderBy('suit');
        return this;
    };
    CardStack.prototype.gatherCards = function (stack) {
        while (this.cards.length) {
            gameMechanics.setStackPosition(
                this.tradeCard(stack, 0).addFaceDown(),
            );
        }
        return this;
    };
    CardStack.prototype.discardCards = function (stack) {
        while (this.cards.length) {
            gameMechanics.setStackPosition(
                this.tradeCard(stack, 0).removeFaceDown(),
            );
        }
        return this;
    };

    CardStack.prototype.tradeCard = function (stack, cardIndex) {
        const card = this.cards.splice(cardIndex, 1)[0];
        stack.cards.push(card);
        card.stack = stack;
        return card;
    };
    CardStack.prototype.sneakCard = function (stack, cardIndex) {
        const card = this.cards.splice(cardIndex, 1)[0];
        stack.cards.unshift(card);
        card.stack = stack;
        return card;
    };
    CardStack.prototype.dealTo = function (stack) {
        return this.tradeCard(stack, this.cards.length - 1);
    };

    CardStack.prototype.drawStack = function () {
        const cardCount = this.cards.length;
        for (let index = 0; index < cardCount; index++) {
            this.cards[index].setStackPosition(index);
        }
    };

    CardStack.prototype.lastCard = function () {
        return this.cards[this.cards.length - 1];
    };
    CardStack.prototype.firstCard = function () {
        return this.cards[0];
    };

    return CardStack;
});
