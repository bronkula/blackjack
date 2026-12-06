blackjack
=========

A BlackJack Game in Javascript

## Running the game

Serve this directory with any static HTTP server and open
[the local game](http://127.0.0.1:8080/blackjack.html). For example, if Python
is installed:

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

The current application starts through [js/main.js](./js/main.js), using
native ES modules in [js/partials](./js/partials). No package manager,
dependency installation, or build step is required.
Browser module loading requires HTTP: opening the HTML with `file://` is
no longer supported. Any static HTTP server can serve the game.

Only available actions are shown, with their button slots reserved to avoid
layout shifts. Lowercase `a`, `s`, and `d` deal, hit, and stay respectively.
Double down takes one card and ends the active hand. Matching ranks can be
split into up to four hands, including resplits; split aces may be hit or
doubled. Split 21 is not a natural blackjack. Each hand has its own wager and
settlement, and extra wagers require enough money to cover all committed bets.
Currently, only the active player hand is displayed.

## Counting coach

The fixed-height teaching panel below the credit explains Hi-Lo counting:
2-6 add one, 7-9 are neutral, and tens and aces subtract one. Each card is
counted when revealed, including the dealer's hole card, never while face-down.
Splitting or discarding a previously revealed card does not count it again.
New decks and deck shuffles restart the running count.

The panel shows the running count, active hand's blackjack total and Hi-Lo
contribution, and a next-move suggestion. Hand count means the sum of Hi-Lo
tags in that hand, not the running count or blackjack total.

Basic advice uses a total-dependent single-deck chart: dealer stands on soft
17, double after splitting allowed, no surrender. Suggestions respect the
current bankroll, split limit, and two-card restriction on doubling.
Counted advice uses a selected set of published Hi-Lo reference deviations.
It compares the true count with an index and explains when this changes the
basic move; it does not treat every high count as a reason to stand.

The true count is computed internally as running count / (unseen cards / 52),
including face-down cards on the table, and floored to an integer for index
comparisons. The panel mentions it only when explaining a relevant deviation.
Count deviations are paused after partial reshuffles or when no unseen cards
remain. Advice is informational and never makes a move for the player.

References:
- [Single-deck S17 basic strategy](https://wizardofodds.com/games/blackjack/strategy/1-deck/).
- [Hi-Lo index explanations](https://wizardofodds.com/games/blackjack/card-counting/high-low/).

The published indices are general shoe-game references, not optimized
single-deck indices. This first pass is an educational approximation, not
exact composition-dependent strategy for this game's unrestricted split aces.
Insurance, surrender, and count-based ten splitting are not included.

Counting state lives in [CardCounting.js](./js/partials/CardCounting.js),
reusable explanations in [CountingTexts.js](./js/partials/CountingTexts.js),
and presentation in [CountingCoach.js](./js/partials/CountingCoach.js).
Strategy lookup tables live in [StrategyTables.js](./js/partials/StrategyTables.js)
and legal recommendations in [BlackJackStrategy.js](./js/partials/BlackJackStrategy.js).

## Development

The regression tests use only Node.js built-ins. With a current Node.js LTS
release, run:

```sh
node --experimental-vm-modules --test tests/blackjack.test.mjs
```

The tests use isolated ES module graphs. Node's VM module API currently
requires the experimental VM modules flag and may print a warning.
Node.js is needed only for tests, not to run the browser game.

JSDoc describes cards, hands, and round phases without introducing TypeScript.
First-party files use named imports and exports rather than namespace objects.
Mutable entity state lives privately in the game mechanics module.
The existing constructor/prototype relationships are retained.
The bundled jQuery and Underscore scripts load before the module entry point;
[js/vendor.js](./js/vendor.js) bridges their globals to explicit imports without
changing the library versions. RequireJS is no longer used.

## Legacy implementation

[blackjack.js](./blackjack.js) is the older standalone implementation, not the
entry point used by the current HTML. It is retained rather than removed,
including its `window.BJ` API and dependency on global jQuery, Underscore,
`CardStack`, and `StackCommand`. It is not interchangeable with the current
modular implementation.
