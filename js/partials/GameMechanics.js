define(['GameValues', 'jquery'], function (gameValues, $) {
    const gameMechanics = {};

    gameMechanics.makeEntities = function (entities) {
        gameValues.entities = [];
        while (entities.length) {
            gameValues.entities.push(entities.shift());
        }
    };

    gameMechanics.writeMsg = function (message) {
        $('.db-message').html(message);
    };
    gameMechanics.addMsg = function (message) {
        $('.db-message').append(message);
    };

    gameMechanics.getEntity = function (entityId, stackIndex) {
        if (stackIndex === undefined) return gameValues.entities[entityId];
        else return gameValues.entities[entityId].stacks[stackIndex];
    };

    // Omit the stack index to access the entity rather than an individual hand.
    gameMechanics.deck = function (stackIndex) {
        return gameMechanics.getEntity(gameValues.entityIds.deck, stackIndex);
    };
    gameMechanics.dealer = function (stackIndex) {
        return gameMechanics.getEntity(gameValues.entityIds.dealer, stackIndex);
    };
    gameMechanics.player = function (stackIndex) {
        return gameMechanics.getEntity(gameValues.entityIds.player, stackIndex);
    };
    gameMechanics.discard = function (stackIndex) {
        return gameMechanics.getEntity(
            gameValues.entityIds.discard,
            stackIndex,
        );
    };

    gameMechanics.setStackPosition = function (card, position) {
        position =
            position === undefined ? card.stack.cards.length - 1 : position;

        card.pos.z =
            gameValues.entityZIndexGap * card.entity().id +
            card.stack.cards.length;
        if (card.entity().name == 'Deck') {
            card.setPos(
                card.stack.pos.x +
                    Math.floor(position / gameValues.stackModulo) *
                        gameValues.stackOffset,
                card.stack.pos.y -
                    Math.floor(position / gameValues.stackModulo) *
                        gameValues.stackOffset,
            );
            card.pos.z = position;
        } else if (card.entity().name == 'Discard') {
            card.setPos(
                card.stack.pos.x +
                    (card.stack.cards.length - 1) *
                        (gameValues.cardWidth / 10 + gameValues.cardGap),
                card.stack.pos.y,
            );
        } else {
            card.setPos(
                card.stack.pos.x +
                    (card.stack.cards.length - 1) *
                        (gameValues.cardWidth + gameValues.cardGap),
                card.stack.pos.y,
            );
        }
        card.drawPos();
        return card;
    };

    return gameMechanics;
});
