function getHandValue(cards) {
    let points = 0;
    let aces = 0;
    cards.forEach((card) => {
        if (card.face.value === 0) {
            points += 11;
            aces++;
        } else {
            points += card.face.points;
        }
    });
    while (points > 21 && aces) {
        points -= 10;
        aces--;
    }
    return { points, soft: aces > 0 };
}

export { getHandValue };
