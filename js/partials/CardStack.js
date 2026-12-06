import { _ } from '../vendor.js';
import { Card } from './Card.js';
import { suits, faces } from './SuitFace.js';
import { viewCards } from './GameValues.js';
import { setStackPosition } from './GameMechanics.js';
import { resetCount } from './CardCounting.js';
/**
 * @typedef {Object} CardStackState
 * @property {import('./Card.js').CardState[]} cards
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
            setStackPosition(card, temp.length);
        }
        temp.push(card);
    }
    this.cards = temp;
    if (this.entity.name === 'Deck') resetCount(this.cards.length);
    return this;
};
CardStack.prototype.freshDeck = function () {
    this.cards = [];
    for (const suitIndex in suits) {
        for (const faceIndex in faces) {
            this.cards.push(new Card(suits[suitIndex], faces[faceIndex], this));
        }
    }
    if (this.entity.name === 'Deck') resetCount(this.cards.length);
    return this;
};
CardStack.prototype.drawDeck = function () {
    for (const index in this.cards) {
        viewCards.append(this.cards[index].view);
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
        setStackPosition(this.tradeCard(stack, 0).addFaceDown());
    }
    return this;
};
CardStack.prototype.discardCards = function (stack) {
    while (this.cards.length) {
        setStackPosition(this.tradeCard(stack, 0).removeFaceDown());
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

export { CardStack };
