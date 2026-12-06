blackjack
=========

A BlackJack Game in Javascript

Open `blackjack.html` in a browser to play. Only currently available actions
are shown; keyboard shortcuts A, S, and D deal, hit, and stay respectively.

Double down doubles the active hand's wager, deals one card, and ends that
hand. Split is available for two cards of the same rank, up to four hands,
including resplits. Split hands may be doubled or hit normally, including
split aces. A split 21 is not a natural blackjack. Extra wagers require enough
money to cover all outstanding bets. Hands are played in order and settled
individually after the dealer plays; until the split-hand layout is implemented,
only the active hand is displayed.

Run the game logic tests with `node --test tests/blackjack.test.js`.
