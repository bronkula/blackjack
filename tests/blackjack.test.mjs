import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath, URL } from 'node:url';

async function createGame() {
    const elements = new Map();
    const timers = new Map();
    let timerId = 0;
    const moduleCache = new Map();

    function element() {
        return {
            classes: new Set(),
            styles: {},
            content: '',
            css(key, value) {
                if (typeof key === 'object') Object.assign(this.styles, key);
                else this.styles[key] = value;
                return this;
            },
            html(value) {
                this.content = value;
                return this;
            },
            text(value) {
                this.content = value;
                return this;
            },
            append(value) {
                this.content += value;
                return this;
            },
            data() {
                return this;
            },
            addClass(name) {
                this.classes.add(name);
                return this;
            },
            removeClass(name) {
                this.classes.delete(name);
                return this;
            },
            toggleClass(name, on) {
                if (on) this.classes.add(name);
                else this.classes.delete(name);
                return this;
            },
        };
    }

    function $(selector) {
        if (selector.startsWith('<')) return element();
        if (!elements.has(selector)) elements.set(selector, element());
        return elements.get(selector);
    }

    const context = vm.createContext({
        jQuery: $,
        _: {},
        console,
        setTimeout(callback) {
            const id = ++timerId;
            timers.set(id, callback);
            return id;
        },
        clearTimeout(id) {
            timers.delete(id);
        },
    });
    function loadModule(url) {
        if (!moduleCache.has(url)) {
            moduleCache.set(
                url,
                new vm.SourceTextModule(
                    fs.readFileSync(fileURLToPath(url), 'utf8'),
                    { context, identifier: url },
                ),
            );
        }
        return moduleCache.get(url);
    }

    const root = new vm.SourceTextModule(
        `
        export * as gameValues from './js/partials/GameValues.js';
        export * as gameMechanics from './js/partials/GameMechanics.js';
        export * as moneyMechanics from './js/partials/MoneyMechanics.js';
        export * as blackjackMechanics from './js/partials/BlackJackMechanics.js';
        export * as cardCounting from './js/partials/CardCounting.js';
        export * as strategy from './js/partials/BlackJackStrategy.js';
        export { faces } from './js/partials/SuitFace.js';
        export { Deck } from './js/partials/Deck.js';
        export { Dealer } from './js/partials/Dealer.js';
        export { Player } from './js/partials/Player.js';
        export { Discard } from './js/partials/Discard.js';
    `,
        {
            context,
            identifier: new URL('../test-entry.js', import.meta.url).href,
        },
    );
    await root.link((specifier, referencingModule) =>
        loadModule(new URL(specifier, referencingModule.identifier).href),
    );
    await root.evaluate();
    const modules = root.namespace;
    const { gameValues, gameMechanics, moneyMechanics, blackjackMechanics } =
        modules;
    function reset() {
        gameValues.commandQueue.reset();
        gameMechanics.makeEntities([
            new modules.Deck(
                0,
                'Deck',
                gameValues.deckLeft,
                gameValues.deckTop,
            ).makeStacks(1),
            new modules.Dealer(
                1,
                'Dealer',
                gameValues.dealerLeft,
                gameValues.dealerTop,
            ).makeStacks(1),
            new modules.Player(
                2,
                'Player',
                gameValues.playerLeft,
                gameValues.playerTop,
            ).makeStacks(4),
            new modules.Discard(
                3,
                'Discard',
                gameValues.discardLeft,
                gameValues.discardTop,
            ).makeStacks(1),
        ]);
        moneyMechanics.makeMoney();
        gameMechanics.deck(0).freshDeck();
        blackjackMechanics.reset();
    }
    function rig(ranks) {
        const deck = gameMechanics.deck(0);
        const selected = ranks.map((rank) => {
            const index = deck.cards.findIndex(
                (card) => card.face.name === rank,
            );
            assert.notEqual(index, -1, 'not enough ' + rank + ' cards');
            return deck.cards.splice(index, 1)[0];
        });
        deck.cards.push(...selected.reverse());
    }
    function flush() {
        let count = 0;
        while (timers.size) {
            assert.ok(++count < 500, 'timer queue did not finish');
            const [id, callback] = timers.entries().next().value;
            timers.delete(id);
            callback();
        }
    }
    function visible(move) {
        const selectors = {
            deal: '.js-dealinitial',
            hit: '.js-hitplayer',
            stay: '.js-stayplayer',
            double: '.js-doubledown',
            split: '.js-splitcards',
        };
        return !$(selectors[move]).classes.has('unavailable');
    }
    function move(name) {
        blackjackMechanics.gameMove(name);
        flush();
    }
    function recommend(ranks, dealerRank, {
        trueCount = 0, shoeSize = 52, canDouble = true, canSplit = true,
    } = {}) {
        const face = (rank) => modules.faces.find((item) => item.name === rank);
        return modules.strategy.getStrategy({
            hand: { cards: ranks.map((rank) => ({ face: face(rank) })) },
            upcard: face(dealerRank),
            availableMoves: {
                double: canDouble && ranks.length === 2,
                split: canSplit,
            },
            count: { trueCount, shoeSize },
        });
    }
    reset();
    return {
        gameMechanics,
        blackjackMechanics,
        cardCounting: modules.cardCounting,
        recommend,
        $,
        reset,
        rig,
        flush,
        move,
        visible,
        context,
    };
}

test('only legal actions are visible and deal is blocked during animation', async () => {
    const g = await createGame();
    g.rig(['Eight', 'Ten', 'Eight', 'Seven', 'Two']);
    assert.equal(g.visible('deal'), true);
    assert.equal(g.visible('hit'), false);
    g.blackjackMechanics.gameMove('deal');
    assert.equal(g.visible('deal'), false);
    g.blackjackMechanics.gameMove('hit');
    g.flush();
    assert.equal(g.gameMechanics.player(0).cards.length, 2);
    for (const move of ['hit', 'stay', 'double', 'split'])
        assert.equal(g.visible(move), true);
    g.move('hit');
    assert.equal(g.visible('double'), false);
    assert.equal(g.visible('split'), false);
    g.move('stay');
    assert.equal(g.visible('deal'), true);
    assert.equal(g.visible('hit'), false);
});

test('split hands play in order, double once, and settle their own bets', async () => {
    const g = await createGame();
    g.rig(['Eight', 'Ten', 'Eight', 'Seven', 'Three', 'Two', 'Ten', 'Ten']);
    g.move('deal');
    g.move('split');
    const first = g.gameMechanics.player(0),
        second = g.gameMechanics.player(1);
    assert.equal(first.points, 11);
    assert.equal(second.points, 10);
    assert.equal(second.cards[0].view.styles.visibility, 'hidden');
    assert.equal(g.$('.player-name').content, 'Hand 1 of 2');
    g.move('double');
    assert.equal(first.cards.length, 3);
    assert.equal(first.bet, 20);
    assert.equal(first.cards[0].view.styles.visibility, 'hidden');
    assert.equal(second.cards[0].view.styles.visibility, 'visible');
    assert.equal(g.$('.player-name').content, 'Hand 2 of 2');
    g.move('hit');
    g.move('stay');
    assert.equal(g.gameMechanics.player().money, 130);
    assert.match(g.$('.db-message').content, /Hand 1 \(\$20\): You win/);
    assert.match(g.$('.db-message').content, /Hand 2 \(\$10\): You win/);
    g.rig(['Two', 'Ten', 'Three', 'Seven']);
    g.move('deal');
    assert.equal(second.cards.length, 0);
    assert.equal(g.gameMechanics.player(0).cards.length, 2);
});

test('split aces producing 21 are ordinary hands, not natural blackjacks', async () => {
    const g = await createGame();
    g.rig(['Ace', 'Ten', 'Ace', 'Six', 'King', 'Nine', 'Four']);
    g.move('deal');
    g.move('split');
    assert.equal(g.$('.player-name').content, 'Hand 2 of 2');
    assert.equal(g.visible('deal'), true);
    assert.equal(g.visible('stay'), false);
    assert.equal(g.gameMechanics.player().money, 110);
    assert.match(g.$('.db-message').content, /Hand 1 \(\$10\): You win/);
    assert.match(g.$('.db-message').content, /Hand 2 \(\$10\): Draw/);
});

test('split aces take one card each, cannot resplit, and reset for the next deal', async () => {
    const game = await createGame();
    game.rig(['Ace', 'Ten', 'Ace', 'Seven', 'Ace', 'Five']);
    game.move('deal');
    game.move('split');
    const hands = game.gameMechanics.player().stacks;
    assert.equal(hands[0].cards.length, 2);
    assert.equal(hands[1].cards.length, 2);
    assert.equal(hands[0].points, 12);
    assert.equal(hands[1].points, 16);
    assert.equal(hands.filter((hand) => hand.cards.length).length, 2);
    assert.equal(game.gameMechanics.player().money, 80);
    assert.equal(game.visible('deal'), true);
    for (const move of ['hit', 'stay', 'double', 'split']) {
        assert.equal(game.visible(move), false);
    }
    game.move('split');
    assert.equal(hands.filter((hand) => hand.cards.length).length, 2);
    game.rig(['Two', 'Ten', 'Three', 'Seven', 'Four']);
    game.move('deal');
    game.move('hit');
    assert.equal(hands[0].cards.length, 3);
    assert.equal(game.visible('hit'), true);
});

test('bankroll and matching rank restrict extra wagers, including after splitting', async () => {
    const g = await createGame();
    g.gameMechanics.player().money = 20;
    g.rig(['Eight', 'Ten', 'Eight', 'Seven', 'Eight', 'Two']);
    g.move('deal');
    assert.equal(g.visible('split'), true);
    g.move('split');
    assert.equal(g.visible('split'), false);
    assert.equal(g.visible('double'), false);
    g.blackjackMechanics.gameMove('double');
    assert.equal(g.gameMechanics.player(0).bet, 10);
    assert.match(g.$('.db-message').content, /not available/);

    const other = await createGame();
    other.rig(['Ten', 'Nine', 'King', 'Eight']);
    other.move('deal');
    assert.equal(other.visible('split'), false);
    assert.equal(other.visible('double'), true);
});

test('busted split hand does not end the round; remaining hand can win', async () => {
    const g = await createGame();
    g.rig(['Eight', 'Ten', 'Eight', 'Seven', 'King', 'Two', 'Five', 'Ten']);
    g.move('deal');
    g.move('split');
    g.move('hit');
    assert.equal(g.gameMechanics.player(0).points, 23);
    assert.equal(g.visible('hit'), true);
    assert.equal(g.$('.player-name').content, 'Hand 2 of 2');
    g.move('hit');
    g.move('stay');
    assert.equal(g.gameMechanics.player().money, 100);
    assert.match(g.$('.db-message').content, /Bust! You lose/);
    assert.match(g.$('.db-message').content, /Hand 2 \(\$10\): You win/);
});

test('natural blackjack and dealer blackjack settle before player actions', async () => {
    const win = await createGame();
    win.rig(['Ace', 'Nine', 'King', 'Seven']);
    win.move('deal');
    assert.equal(win.gameMechanics.player().money, 115);
    assert.equal(win.visible('hit'), false);
    assert.equal(win.visible('deal'), true);
    const push = await createGame();
    push.rig(['Ace', 'Ace', 'King', 'King']);
    push.move('deal');
    assert.equal(push.gameMechanics.player().money, 100);
    assert.match(push.$('.db-message').content, /Draw/);
    const lose = await createGame();
    lose.rig(['Ten', 'Ace', 'Nine', 'King']);
    lose.move('deal');
    assert.equal(lose.gameMechanics.player().money, 90);
    assert.match(lose.$('.db-message').content, /Dealer blackjack/);
});

test('resplitting is limited to four hands and settles each wager', async () => {
    const g = await createGame();
    g.rig([
        'Eight',
        'Ten',
        'Eight',
        'Seven',
        'Eight',
        'Two',
        'Eight',
        'Three',
        'Four',
        'Five',
    ]);
    g.move('deal');
    g.move('split');
    g.move('split');
    g.move('split');
    assert.equal(g.visible('split'), false);
    assert.equal(g.$('.player-name').content, 'Hand 1 of 4');
    assert.equal(
        g.gameMechanics.player().stacks.filter((hand) => hand.cards.length)
            .length,
        4,
    );
    for (let i = 0; i < 4; i++) g.move('stay');
    assert.equal(g.gameMechanics.player().money, 60);
    assert.match(g.$('.db-message').content, /Hand 4 \(\$10\): Dealer wins/);
});

test('new game cancels pending card animations', async () => {
    const g = await createGame();
    g.rig(['Eight', 'Ten', 'Eight', 'Seven', 'Two']);
    g.move('deal');
    g.blackjackMechanics.gameMove('hit');
    g.reset();
    g.flush();
    assert.equal(
        g.gameMechanics.player().stacks.filter((hand) => hand.cards.length)
            .length,
        0,
    );
    assert.equal(g.visible('deal'), true);
    assert.equal(g.$('.player-name').content, 'Player');
});

test('a double-down bust loses exactly twice the wager', async () => {
    const g = await createGame();
    g.rig(['Ten', 'Ten', 'Nine', 'Seven', 'Five']);
    g.move('deal');
    g.move('double');
    assert.equal(g.gameMechanics.player().money, 80);
    assert.equal(g.gameMechanics.player(0).cards.length, 3);
    assert.equal(g.gameMechanics.dealer(0).cards.length, 2);
    assert.match(g.$('.db-message').content, /Bust/);
});

test('insufficient funds prevent dealing another round', async () => {
    const g = await createGame();
    g.gameMechanics.player().money = 10;
    g.rig(['Ten', 'Ace', 'Nine', 'King']);
    g.move('deal');
    assert.equal(g.gameMechanics.player().money, 0);
    assert.equal(g.visible('deal'), false);
    assert.match(g.$('.db-message').content, /Not enough money/);
    assert.match(g.$('.count-lesson-dialogue').content, /Strategy: start a new game\./);
    assert.doesNotMatch(g.$('.count-lesson-dialogue').content, /not enough|unavailable/i);
});

test('ES modules do not create implicit globals', async () => {
    const game = await createGame();
    for (const name of [
        'GV',
        'GM',
        'Card',
        'CardStack',
        'Entity',
        'Player',
        'Dealer',
        'Deck',
        'Discard',
        'StackCommand',
    ]) {
        assert.equal(Object.hasOwn(game.context, name), false, name);
    }
    game.rig(['Eight', 'Ten', 'Eight', 'Seven', 'Three', 'Two']);
    game.move('deal');
    game.move('split');
    game.move('stay');
    game.move('stay');
    assert.equal(Object.hasOwn(game.context, 'result'), false);
});

test('the coach counts visible cards and withholds the dealer hole card', async () => {
    const game = await createGame();
    game.rig(['Two', 'King', 'Three', 'Seven']);
    game.move('deal');

    const count = game.cardCounting.getCount(49);
    assert.equal(count.runningCount, 2);
    assert.equal(count.exposedCards, 3);
    assert.ok(Math.abs(count.trueCount - 2 / (49 / 52)) < 0.000001);
    const lesson = game.$('.count-lesson-dialogue').content;
    assert.match(lesson, /Hand: hard 5\. Hand count \(Hi-Lo\): \+2/);
    assert.match(lesson, /Running count: \+2/);
    assert.match(lesson, /Strategy: hit/);
    assert.doesNotMatch(lesson, /Dealer shows|Estimated true count|Last reveals/);

    game.move('stay');
    assert.equal(game.cardCounting.getCount(48).runningCount, 1);
    assert.equal(game.cardCounting.getCount(48).exposedCards, 4);
    assert.match(game.$('.count-lesson-dialogue').content, /Running count: \+1/);
    assert.match(game.$('.count-lesson-dialogue').content, /Strategy: deal the next hand/);
});

test('discarding preserves the count between rounds', async () => {
    const game = await createGame();
    game.rig(['Two', 'King', 'Three', 'Seven']);
    game.move('deal');
    game.move('stay');
    game.rig(['Eight', 'Ten', 'Nine', 'Seven']);
    game.move('deal');

    assert.equal(game.cardCounting.getCount(45).runningCount, 1);
    assert.equal(game.cardCounting.getCount(45).exposedCards, 7);
    assert.match(game.$('.count-lesson-dialogue').content, /Hand count \(Hi-Lo\): 0/);
    game.move('stay');
    assert.equal(game.cardCounting.getCount(44).runningCount, 0);
});

test('split and double reveals count once, including previously exposed cards', async () => {
    const game = await createGame();
    game.rig(['Eight', 'Ten', 'Eight', 'Seven', 'Three', 'Two', 'Ten', 'Ten']);
    game.move('deal');
    game.move('split');
    assert.equal(game.cardCounting.getCount(47).runningCount, 2);
    assert.equal(game.cardCounting.getCount(47).exposedCards, 5);
    assert.match(game.$('.count-lesson-dialogue').content, /Hand: hard 11\. Hand count \(Hi-Lo\): \+1/);
    game.move('double');
    game.move('hit');
    game.move('stay');
    assert.equal(game.cardCounting.getCount(44).runningCount, -1);
    assert.equal(game.cardCounting.getCount(44).exposedCards, 8);
    const knownCard = game.gameMechanics.player(0).firstCard();
    knownCard.addFaceDown().removeFaceDown();
    assert.equal(game.cardCounting.getCount(44).exposedCards, 8);
});

test('deck shuffles reset the count and distinguish an incomplete shoe', async () => {
    const game = await createGame();
    game.rig(['Two', 'King', 'Three', 'Seven']);
    game.move('deal');
    const deck = game.gameMechanics.deck(0);
    deck.gatherCards(game.gameMechanics.discard(0));
    game.move('hit');

    const partial = game.cardCounting.getCount(deck.cards.length + 1);
    assert.equal(partial.shoeSize, 48);
    assert.equal(partial.exposedCards, 1);
    assert.match(game.$('.count-lesson-dialogue').content, /Strategy: (hit|stand|double|split)\./);
    assert.doesNotMatch(game.$('.count-lesson-dialogue').content, /paused|unavailable|partial shuffle|unseen cards/);
    assert.equal(game.cardCounting.getCount(0).trueCount, null);

    game.reset();
    const fresh = game.cardCounting.getCount(52);
    assert.equal(fresh.runningCount, 0);
    assert.equal(fresh.exposedCards, 0);
    assert.equal(fresh.shoeSize, 52);
});

test('basic advice uses single-deck hard, soft, and pair strategy', async () => {
    const game = await createGame();
    assert.equal(game.recommend(['Three', 'Five'], 'Six').action, 'double');
    assert.equal(game.recommend(['Ten', 'Two'], 'Three').action, 'stay');
    assert.equal(game.recommend(['Ace', 'Seven'], 'Nine').action, 'hit');
    assert.equal(game.recommend(['Ace', 'Seven'], 'Ace').action, 'stay');
    assert.equal(game.recommend(['Seven', 'Seven'], 'Ten').action, 'stay');
    assert.equal(game.recommend(['Three', 'Three'], 'Eight').action, 'split');
    const pair = game.recommend(['Eight', 'Eight'], 'Ten', { trueCount: 8 });
    assert.equal(pair.action, 'split');
    assert.equal(pair.index, undefined);
});

test('Hi-Lo deviations change at their exact thresholds, not for every high count', async () => {
    const game = await createGame();
    assert.equal(game.recommend(['Seven', 'Eight'], 'Ten', { trueCount: 3.999 }).action, 'hit');
    assert.equal(game.recommend(['Seven', 'Eight'], 'Ten', { trueCount: 4 }).action, 'stay');
    assert.equal(game.recommend(['Ten', 'Six'], 'Ten', { trueCount: -0.001 }).action, 'hit');
    assert.equal(game.recommend(['Ten', 'Six'], 'Ten', { trueCount: 0 }).action, 'stay');
    const negative = game.recommend(['Ten', 'Two'], 'Four', { trueCount: -0.1 });
    assert.equal(negative.basicAction, 'stay');
    assert.equal(negative.action, 'hit');
    assert.equal(game.recommend(['Ace', 'Seven'], 'Nine', { trueCount: 10 }).action, 'hit');
});

test('advice falls back when doubles or splits are unavailable', async () => {
    const game = await createGame();
    assert.equal(game.recommend(['Ace', 'Eight'], 'Six', { canDouble: false }).action, 'stay');
    assert.equal(game.recommend(['Six', 'Four'], 'Ten', { trueCount: 4 }).action, 'double');
    const blockedDouble = game.recommend(['Six', 'Four'], 'Ten', { trueCount: 4, canDouble: false });
    assert.equal(blockedDouble.action, 'hit');
    assert.equal(blockedDouble.countAction, undefined);
    assert.equal(game.recommend(['Two', 'Three', 'Five'], 'Ten', { trueCount: 4 }).action, 'hit');
    assert.equal(game.recommend(['Ace', 'Ace'], 'Five', { canSplit: false }).action, 'double');
    assert.equal(game.recommend(['Eight', 'Eight'], 'Ten', { canSplit: false, trueCount: -1 }).action, 'hit');
    assert.equal(game.recommend(['Seven', 'Eight'], 'Ten', { trueCount: 100, shoeSize: 48 }).action, 'hit');
    assert.equal(game.recommend(['Seven', 'Eight'], 'Ten', { trueCount: null }).action, 'hit');
});

test('the simplified coach contrasts basic and count advice during play', async () => {
    const game = await createGame();
    game.rig(['Two', 'Three', 'Four', 'Five', 'Six', 'Six', 'Six', 'Seven', 'Ten', 'Eight', 'Ten']);
    game.move('deal');
    game.move('hit');
    game.move('stay');
    game.move('deal');
    const text = game.$('.count-lesson-dialogue').content;
    assert.match(text, /Running count: \+6/);
    assert.match(text, /Hand: hard 15\. Hand count \(Hi-Lo\): 0/);
    assert.match(text, /Strategy: stand \(basic: hit; Hi-Lo TC \+7; index \+4\)/);
    assert.equal(text.split('\n\n').length, 3);
    assert.doesNotMatch(text, /Deck:|Discard:|Last reveals:/);
    assert.equal(game.visible('hit'), true);
    assert.equal(game.visible('stay'), true);
});

test('after a hit the coach uses hard and soft fallbacks without mentioning double', async () => {
    const hard = await createGame();
    hard.rig(['Two', 'Ten', 'Three', 'Six', 'Four']);
    hard.move('deal');
    hard.move('hit');
    assert.match(hard.$('.count-lesson-dialogue').content, /Strategy: hit/);
    assert.doesNotMatch(hard.$('.count-lesson-dialogue').content, /double|unavailable/i);
    assert.equal(hard.visible('double'), false);

    const soft = await createGame();
    soft.rig(['Ace', 'Ten', 'Two', 'Six', 'Five']);
    soft.move('deal');
    soft.move('hit');
    assert.match(soft.$('.count-lesson-dialogue').content, /Strategy: stand/);
    assert.doesNotMatch(soft.$('.count-lesson-dialogue').content, /double|unavailable/i);
});

test('count-based double advice is omitted after a hit, but stand deviations remain', async () => {
    const game = await createGame();
    game.rig(['Two', 'Three', 'Four', 'Five', 'Six', 'Six', 'Six', 'Two', 'Ten', 'Three', 'Ten', 'Five']);
    game.move('deal');
    game.move('hit');
    game.move('stay');
    game.move('deal');
    game.move('hit');
    const text = game.$('.count-lesson-dialogue').content;
    assert.match(text, /Running count: \+9/);
    assert.match(text, /Hand: hard 10/);
    assert.match(text, /Strategy: hit/);
    assert.doesNotMatch(text, /double|unavailable/i);
    assert.equal(game.recommend(['Ten', 'Two', 'Three'], 'Ten', { trueCount: 4 }).action, 'stay');
});

test('two-card hands recommend legal fallbacks without mentioning blocked wagers', async () => {
    for (const { ranks, action } of [
        { ranks: ['Six', 'Ten', 'Four', 'Six'], action: 'hit' },
        { ranks: ['Ace', 'Ten', 'Eight', 'Six'], action: 'stand' },
        { ranks: ['Eight', 'Ten', 'Eight', 'Ten'], action: 'hit' },
    ]) {
        const game = await createGame();
        game.gameMechanics.player().money = 10;
        game.rig(ranks);
        game.move('deal');
        const text = game.$('.count-lesson-dialogue').content;
        assert.match(text, new RegExp(`Strategy: ${action}\\.`));
        assert.doesNotMatch(text, /double|split|unavailable|instead|cannot/i);
        assert.equal(game.visible('double'), false);
        assert.equal(game.visible('split'), false);
    }
});

test('count-based doubles are mentioned only when the wager is available', async () => {
    for (const canDouble of [false, true]) {
        const game = await createGame();
        game.rig(['Two', 'Three', 'Four', 'Five', 'Six', 'Six', 'Six', 'Six', 'Ten', 'Four', 'Ten']);
        game.move('deal');
        game.move('hit');
        game.move('stay');
        if (!canDouble) game.gameMechanics.player().money = 10;
        game.move('deal');
        const text = game.$('.count-lesson-dialogue').content;
        assert.equal(game.visible('double'), canDouble);
        if (canDouble) {
            assert.match(text, /Strategy: double \(basic: hit; Hi-Lo TC \+9; index \+4\)/);
        } else {
            assert.match(text, /Strategy: hit\./);
            assert.doesNotMatch(text, /double|unavailable|instead|cannot/i);
        }
    }
});
