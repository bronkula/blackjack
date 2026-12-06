blackjack
=========

A BlackJack Game in Javascript

## Running the game

Open [blackjack.html](./blackjack.html) in a browser. The current application
starts through [js/main.js](./js/main.js), which loads the AMD modules in
[js/partials](./js/partials) using RequireJS. No build step is required.

Only available actions are shown, with their button slots reserved to avoid
layout shifts. Lowercase `a`, `s`, and `d` deal, hit, and stay respectively.
Double down takes one card and ends the active hand. Matching ranks can be
split into up to four hands, including resplits; split aces may be hit or
doubled. Split 21 is not a natural blackjack. Each hand has its own wager and
settlement, and extra wagers require enough money to cover all committed bets.
Currently, only the active player hand is displayed.

## Development

Use a current Node.js LTS release and run `npm ci` to install development tools.

- `npm test` runs the game regression tests.
- `npm run lint` checks first-party JavaScript for accidental globals,
  unused variables, and declaration practices.
- `npm run format` formats first-party code and documentation.
- `npm run format:check` checks formatting without changing files.

Bundled third-party libraries are excluded from linting and formatting.
JSDoc describes cards, hands, and round phases without introducing TypeScript.
The runtime remains AMD-based; module dependencies are explicit and local,
and the existing constructor/prototype relationships are retained.

## Legacy implementation

[blackjack.js](./blackjack.js) is the older standalone implementation, not the
entry point used by the current HTML. It is retained rather than removed,
including its `window.BJ` API and dependency on global jQuery, Underscore,
`CardStack`, and `StackCommand`. It is not interchangeable with the current
modular implementation.
