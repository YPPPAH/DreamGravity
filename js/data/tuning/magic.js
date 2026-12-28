// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.

// The Plaza's Magic shop (the rules: js/game/magic.js; the moves: js/game/ops.js magicDust, magicStar, and
// blessing upgrades: ops.js upgrade, `at` 'magic'). Spare creatures are turned into Stardust there, and
// Stardust gives a creature stars: each star raises its level cap by one, with no end. A star's price goes by
// the creature's rarity and the stars it has (the owner's pick 2026-12-28, B34: "10 stars on a Common cheap, 10 on
// an Epic not completely cheap but possible", one level of cap a star). Until 0.48.26 it went by the cap it raised
// (5 x 1.25 a level from cap 20: an Epic's 10 stars were 44,013 Stardust, about 30 weeks).
export const magic = {
    star: {
        // Stardust for a creature's next star: `first` (by its rarity) for its first, then `grow` times the one before
        // (rounded up). 10 stars: a Common 133, Basic 211, Uncommon 393, Rare 652, Superior 1,301, Epic 2,598 (about two
        // weeks of a keen player's Stardust). (An event creature as a Superior: their cap and Stardust are the same.)
        first: { common: 5, basic: 8, uncommon: 15, rare: 25, superior: 50, epic: 100, event: 50 },
        grow: 1.2,
        // and coins: `coins`, and `coinsPerDust` more for each Stardust it takes (the owner's pick 2026-12-25, B23: a star
        // dearer as it climbs, so coins have something to go to). An Epic's 10 stars about 31,000 coins.
        coins: 500,
        coinsPerDust: 10,
        copyEvery: 5,          // every 5th star (the 5th, 10th, ...) also takes a copy of the same creature
    },
    // Stardust a spare creature turns into, by its rarity; a golden or rainbow one gives this many times more
    dust: { common: 1, basic: 2, uncommon: 4, rare: 8, superior: 16, epic: 32, event: 16 },
    dustMutation: { gold: 2, rainbow: 4 },
    dustMost: 100,             // creatures turned into Stardust at once
};
