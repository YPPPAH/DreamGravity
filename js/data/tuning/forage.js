// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.
// One file a feature, so that features built side by side do not change the same lines.

// Foraging (js/game/forage.js): trees, bushes and stones in the world sparkle, and whoever shakes one
// first gets what falls out; `respawnMs` later the sparkle is back on another of that map's kind (shared
// by every player, like the winter gifts). `slots`: how many of each kind sparkle on a map at once.
// `odds`: in how many shakes of a hundred each tier falls out (junk: the commonest, the Material tier);
// the rest give nothing. A treasure is one shake in `treasureIn`, before anything else, as at the Lake.
// `water`: the tiers of the material fished up at the Lake (its pool's `junk` catch).
// `geode`: what opening a Geode gives, in how many of a hundred: a gem, or it breaks into a rock material.
// `respawnMs`: how long a shaken thing takes to sparkle again with one player online; with n online it
// is that ÷ √n (two: 21 min, four: 15), never under `respawnMinMs` (js/game/forage.js respawnFor).
// Online: seen by the server in the last `onlineMs` (every open page asks it about once a minute).
export const forage = {
    respawnMs: 30 * 60 * 1000,
    respawnMinMs: 10 * 60 * 1000,
    onlineMs: 150 * 1000,
    slots: {
        forest: { tree: 30, bush: 30, rock: 30 },
        lake: { tree: 3, bush: 2, rock: 2 },
        river: { tree: 10, bush: 5, rock: 2 },
        outpost: { tree: 2, bush: 2 },
        plaza: { tree: 3 },
        mountains: { tree: 2, bush: 1, rock: 2 },          // (a small map: a few)
    },
    odds: { junk: 45, uncommon: 5, rare: 0.4, epic: 0.08 },
    treasureIn: 1000000,
    water: { junk: 90, uncommon: 9, rare: 0.8, epic: 0.2 },
    geode: { gem: 35, uncommon: 35, junk: 30 },
    gems: ['ruby', 'sapphire', 'emerald', 'amethyst'],
};
