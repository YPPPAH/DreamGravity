// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.

// The museum on the Plaza (the rules: js/game/museum.js; the moves: js/game/ops.js museumGive, museumWish, museumClaim; the room:
// tools/art/museum.py). One of every card and item (but treasures and relics) is given for good, one at a time, and
// each pays the same, more as the museum fills.
export const museum = {
    // what a gift pays, the same whatever it is: more the more the player has given. Nothing comes at once: the dragon
    // holds it, gift after gift, till the player claims it all there (the owner's ask, 2026-12-25).
    // The nth gift (1, 2, ... 454) pays coins + coinsPer x n, and dust + 1 Stardust for every dustEvery given before it.
    gift: { coins: 20, coinsPer: 1, dust: 1, dustEvery: 50 },
    // the first of everybody to give a thing (the Hall of Firsts) is paid that gift's pay this many times again, by
    // letter (one letter holds all such prizes until it is claimed, naming the last this many things)
    first: 2,
    firstNames: 6,
    // visitors: each wants one find a day (a fish or a material of these rarities, a different one each, the same for
    // everybody) and has a new look every day; given (it does not go in the museum), it pays this, held by the dragon
    // till it is claimed there, as a gift's pay is (my choice, 2026-12-25, with the visitors back: nothing in the museum
    // pays at once)
    wish: { visitors: 3, rarities: ['junk', 'common', 'uncommon'], coins: 150, dust: 10 },
};
