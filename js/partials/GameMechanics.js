import { $ } from '../vendor.js';
import {
    entityIds,
    entityZIndexGap,
    stackModulo,
    stackOffset,
    cardWidth,
    cardGap,
} from './GameValues.js';

let entities = [];

function makeEntities(newEntities) {
    entities = [];
    while (newEntities.length) {
        entities.push(newEntities.shift());
    }
}

function writeMsg(message) {
    $('.db-message').html(message);
}

function addMsg(message) {
    $('.db-message').append(message);
}

function getEntity(entityId, stackIndex) {
    if (stackIndex === undefined) return entities[entityId];
    else return entities[entityId].stacks[stackIndex];
}

// Omit the stack index to access the entity rather than an individual hand.
function deck(stackIndex) {
    return getEntity(entityIds.deck, stackIndex);
}

function dealer(stackIndex) {
    return getEntity(entityIds.dealer, stackIndex);
}

function player(stackIndex) {
    return getEntity(entityIds.player, stackIndex);
}

function discard(stackIndex) {
    return getEntity(entityIds.discard, stackIndex);
}

function setStackPosition(card, position) {
    position = position === undefined ? card.stack.cards.length - 1 : position;
    card.pos.z = entityZIndexGap * card.entity().id + card.stack.cards.length;
    if (card.entity().name == 'Deck') {
        card.setPos(
            card.stack.pos.x + Math.floor(position / stackModulo) * stackOffset,
            card.stack.pos.y - Math.floor(position / stackModulo) * stackOffset,
        );
        card.pos.z = position;
    } else if (card.entity().name == 'Discard') {
        card.setPos(
            card.stack.pos.x +
                (card.stack.cards.length - 1) * (cardWidth / 10 + cardGap),
            card.stack.pos.y,
        );
    } else {
        card.setPos(
            card.stack.pos.x +
                (card.stack.cards.length - 1) * (cardWidth + cardGap),
            card.stack.pos.y,
        );
    }
    card.drawPos();
    return card;
}

export {
    makeEntities,
    writeMsg,
    addMsg,
    getEntity,
    deck,
    dealer,
    player,
    discard,
    setStackPosition,
};
