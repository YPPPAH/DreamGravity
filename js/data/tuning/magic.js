// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.

// The Plaza's Magic shop (the rules: js/game/magic.js; the moves: js/game/ops.js magicDust, magicStar, and
// blessing upgrades: ops.js upgrade, `at` 'magic'). Spare creatures are turned into Stardust there, and
// Stardust gives a creature stars: each star raises its level cap by one, with no end. A star's price goes
// by the cap it raises, not by the card, so two creatures at the same cap pay the same for their next star:
// a rarer card only starts higher.
export const magic = {
    star: {
        // Stardust for the star that raises the cap from L to L+1: dustBase x dustGrow ^ (L - dustFrom), rounded up
        dustBase: 5, dustGrow: 1.25, dustFrom: 20,
        // and coins: `coins`, and `coinsPerDust` more for each Stardust it takes (the owner's pick 2026-12-25, B23: a star
        // dearer as its cap climbs, so coins have something to go to). Cap 20 550, cap 30 970, cap 40 4,840, cap 45 13,740,
        // cap 50 40,890 (it was 500 for every star)
        coins: 500,
        coinsPerDust: 10,
        copyEvery: 5,          // every 5th star (the 5th, 10th, ...) also takes a copy of the same creature
    },
    // Stardust a spare creature turns into, by its rarity; a golden or rainbow one gives this many times more
    dust: { common: 1, basic: 2, uncommon: 4, rare: 8, superior: 16, epic: 32, event: 16 },
    dustMutation: { gold: 2, rainbow: 4 },
    dustMost: 100,             // creatures turned into Stardust at once
};
