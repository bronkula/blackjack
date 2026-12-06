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
