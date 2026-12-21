// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.

// The museum on the Plaza (the rules: js/game/museum.js; the moves: js/game/ops.js museumGive, museumWish,
// museumBox; the room: tools/art/museum.py). One of every card and item (but treasures and relics) is given for
// good, one at a time, and each pays its reward.
export const museum = {
    // what one thing given pays, by its rarity (coins, and Stardust from common up)
    reward: {
        junk: { coins: 15 }, common: { coins: 25, dust: 1 }, basic: { coins: 40, dust: 1 }, uncommon: { coins: 75, dust: 2 },
        rare: { coins: 150, dust: 4 }, superior: { coins: 300, dust: 8 }, epic: { coins: 600, dust: 16 }, event: { coins: 300, dust: 8 },
    },
    // the first of everybody to give a thing (the Hall of Firsts) is paid its reward this many times again, by letter
    // (one letter holds all such prizes until it is claimed, naming the last this many things)
    first: 2,
    firstNames: 6,
    // the visitor wants one find a day, the same for everybody (a fish or a material of these rarities); given (it does
    // not go in the museum), it pays this
    wish: { rarities: ['junk', 'common', 'uncommon'], coins: 300, dust: 10 },
    // visitors leave coins in the box by the door: this many an hour for each thing given, kept for this many hours at most
    box: { perFind: 0.25, hours: 24 },
};
