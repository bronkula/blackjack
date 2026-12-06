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
    reset();
    return {
        gameMechanics,
        blackjackMechanics,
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
    g.move('stay');
    assert.equal(g.gameMechanics.player().money, 110);
    assert.match(g.$('.db-message').content, /Hand 1 \(\$10\): You win/);
    assert.match(g.$('.db-message').content, /Hand 2 \(\$10\): Draw/);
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
