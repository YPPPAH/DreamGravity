// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.
// One file a feature, so that features built side by side do not change the same lines.

import { river } from './river.js';

// Fishing at the Lake (js/game/fishing.js). A cast hooks something from `pool` (in how many casts of a
// hundred): a fish (its rarity by `fish`, then any fish of it), the water's material, a Forge Charm, a
// water creature (its rarity by `creature`) or a `pack`. The needle game then needs `hits` taps in the
// zone: `zonePct` of the bar wide and the needle crossing in `sweepMs`, by the rarity hooked. Casts are
// `castMs` apart at least; the reel must come `minReelMs` to `maxReelMs` after its cast.
// Fishing by itself (`auto`, only while the game is open): a catch every `ms`, rarer things x`rarePct`%,
// mastery x`xpPct`%. Every catch gives fishing XP (`xp` by rarity; `xpOther` for what is not a fish);
// level L to L+1 takes xpBase + xpStep x (L - 1), up to `maxLevel`. Each level: rarer fish x(1 + rarePerLevel%),
// the zone + zonePerLevel (points of %). `track`: what reaching a level gives (packs, items, coins).
export const fishing = {
    // (`pack` in the pool: the weights of the packs open at the player's mastery, added up)
    pool: { fish: 85, junk: 9, charm: 3, creature: 2.5 },
    // (Heroic, the rarity above Epic, 2026-12-30: one fifth as likely as an Epic one; the numbers for it below mine.
    // 2027-01-01, rule 16, the owner's "R16-8 build": every rarer fish, Uncommon up, 15% less often for everybody (x0.85 of
    // 14, 6, 2, 0.4, 0.08): fishing by hand pays about 6% less)
    fish: { common: 50, basic: 28, uncommon: 11.9, rare: 5.1, superior: 1.7, epic: 0.34, heroic: 0.068 },
    creature: { common: 50, basic: 30, uncommon: 15, rare: 5 },
    // Packs a cast can hook: each from a fishing level level on, with its weight in the pool (in the order of their
    // levels: the wiki shows them so). (The fishing packs, js/data/tuning/boardpacks.js: the Fishing Pack about one catch
    // in 40, the owner's pick of 2026-12-31, "1 in 40 catches"; the Advanced one from fishing level 30, about a tenth as
    // often: mine)
    packs: {
        starter: { mastery: 1, weight: 0.5 },
        fishing: { mastery: 1, weight: 2.5 },
        materials: { mastery: 5, weight: 0.4 },
        beginner: { mastery: 10, weight: 0.3 },
        advanced: { mastery: 25, weight: 0.2 },
        fishing_advanced: { mastery: 30, weight: 0.28 },
        epic: { mastery: 40, weight: 0.1 },
    },
    // A pack hooked may come up mutated instead (its Mutated Pack: T.packs `of`), in so many of a hundred.
    // (The Materials Pack has none: it stays as it is.)
    packMutatedPct: 5,
    // A treasure: one cast in `treasureIn`, before anything else is rolled, whatever the rod, the bait,
    // the mastery or fishing by itself. Its needle is the easiest (zonePct.treasure).
    treasureIn: 1000000,
    // What holding a treasure gives, for good (one of a kind is enough: more of it add nothing): more coins
    // (`coinPct`) and more XP (`xpPct`) wherever the Lucky Charm and the Study Lamp count, rarer fish (`rarePct`).
    // (every treasure twice what it gave till 2026-12-26, the three that work in fights half again more instead, as twice
    // would tip the fights: the owner's yes to the buff, 2026-12-26, "treasure ok"; the x2 and x1.5 mine)
    treasureBonus: {
        sunken_crown: { coinPct: 20 },
        tide_pearl: { rarePct: 20 },
        drowned_idol: { xpPct: 20 },
        // (the treasures shaken out of the world: js/game/forage.js)
        meteorite_fragment: { dmgPct: 15 },          // more damage in every fight
        ancient_coin: { sellPct: 20 },               // more coins for fish sold
        golden_acorn: { foragePct: 20 },             // rarer things shaken out (x1.2 the chance of all but the commonest)
        golden_apple: { hpPct: 15 },                 // more health for every creature
        moonbloom: { healPct: 3 },                   // every creature heals this % of its health each turn
        sunpetal: { coinPct: 20 },                   // more coins from fights and the Farm (as the Sunken Crown's: both add)
        golden_reel: { autoPct: 20 },                // (the River's) the rod fishing by itself waits 20% less for a catch
    },
    hits: 3,
    zonePct: { common: 30, basic: 26, uncommon: 22, rare: 17, superior: 13, epic: 10, heroic: 8, treasure: 34, junk: 32 },
    sweepMs: { common: 1300, basic: 1150, uncommon: 1000, rare: 850, superior: 700, epic: 600, heroic: 520, treasure: 1400, junk: 1300 },
    castMs: 4000, minReelMs: 1500, maxReelMs: 120000,
    auto: { rarePct: 50, xpPct: 50 },              // the rod fishing by itself (every rods[...].autoMs): rarer catches and XP cut so
    // (`rarity`: only the border of its card in the shop)
    // Rods, the best one owned is used: bought at the fishing shop once mastery reaches `mastery`. Each widens the
    // green zone (`zone` points of %), makes rarer fish likelier (x`rare`) and the rod by itself quicker.
    // (`autoMs` doubled on 2026-12-31, rule 16: the best rod 2 minutes, the owner's word; what cuts it, Smoked Fish,
    // the Golden Reel, a pet's tag, has no floor. Otters fish at their rod's pace, so they too take twice as long.)
    rods: {
        wooden: { name: 'Wooden Rod', rarity: 'common', mastery: 1, price: 0, zone: 0, rare: 1, autoMs: 4 * 60 * 1000 },
        bamboo: { name: 'Bamboo Rod', rarity: 'uncommon', mastery: 10, price: 2000, zone: 4, rare: 1.2, autoMs: 210 * 1000 },
        carbon: { name: 'Carbon Rod', rarity: 'rare', mastery: 25, price: 10000, zone: 8, rare: 1.5, autoMs: 180 * 1000 },
        golden: { name: 'Golden Rod', rarity: 'superior', mastery: 40, price: 50000, zone: 12, rare: 2, autoMs: 2 * 60 * 1000 },
        // (never sold: built at the River's mill from the four parts the fish run gives, T.fishing.river.parts, and `price`
        // coins. A little better than the Golden Rod (zone 14, rare x2.25: the owner's pick, 2026-12-30), and for its owner
        // the fish run counts `runWide` times as wide.)
        // A rod built (`built`) is made at the mill's rod workshop of: the rod before it (`from`, used up: the one in hand),
        // one of each of its `parts` (the fish run gives them, one cast in its run there in `partIn`, T.fishing.river.run's
        // when it says none, and only the parts of the next rod to build: js/game/fishing.js partsWanted), `fish` ([rarity,
        // how many]: any fish of it, the Lake's or the River's), the cards of `needs` and `price` coins; from fishing level
        // `mastery`. Never sold.
        leaping: { name: 'Leaping Salmon Rod', rarity: 'epic', mastery: 30, price: 50000, zone: 14, rare: 2.25, autoMs: 2 * 60 * 1000, built: true, runWide: 2,
            parts: ['blank', 'reel', 'line', 'leapure'] },
        // (2027-01-01, rule 16, the owner's "R16-8 build": two rods beyond the Leaping Salmon Rod for rarer catches, made of
        // parts and rare things, not bought, at a big price; their numbers as the owner approved them. `partIn` mine: the
        // Storm parts one run cast in 500, the Abyss parts one in 800 (the Leaping's 300), so each rod's parts take longer
        // than the last's; `runWide` kept at the Leaping's, mine too.)
        stormcaller: { name: 'Stormcaller Rod', rarity: 'heroic', mastery: 45, price: 150000, zone: 16, rare: 2.6, autoMs: 2 * 60 * 1000, built: true, runWide: 2,
            from: 'leaping', parts: ['storm_blank', 'thunder_reel', 'lightning_line'], partIn: 500, fish: ['heroic', 2], needs: { sapphire: 3 } },
        leviathan: { name: 'Leviathan Rod', rarity: 'elite', mastery: 50, price: 400000, zone: 18, rare: 3, autoMs: 2 * 60 * 1000, built: true, runWide: 2,
            from: 'stormcaller', parts: ['abyss_blank', 'deep_reel', 'kraken_line'], partIn: 800, fish: ['heroic', 5], needs: { ruby: 2, sapphire: 2, emerald: 2, amethyst: 2 } },
    },
    // Bait, bought at the fishing shop: one is used up by each cast by hand while it is chosen; rarer fish x`rare`.
    // `mastery`: sold only from that fishing level level on. `big`: the fish's weight is weighed that many
    // times and the heaviest kept (bigger catches).
    bait: {
        worms: { name: 'Worms', rarity: 'common', price: 5, rare: 1.25 },
        corn: { name: 'Sweetcorn', rarity: 'basic', mastery: 5, price: 10, rare: 1.4 },
        shrimp: { name: 'Shrimp', rarity: 'uncommon', mastery: 10, price: 20, rare: 1.6 },
        lure: { name: 'Golden Lure', rarity: 'rare', mastery: 25, price: 80, rare: 2.5 },
        minnow: { name: 'Silver Minnow', rarity: 'superior', mastery: 30, price: 200, rare: 2, big: 3 },       // (bigger fish, and rarer)
        roe: { name: 'Golden Roe', rarity: 'epic', price: 0, rare: 3, big: 3, sold: false },                     // (never sold: the fish run's)
    },
    // A fish's weight, in kg: each fish caught weighs between its rarity's lightest and heaviest (the
    // rarities overlap: a big one of a rarity outweighs a small one of the next). Heavy ones are rarer:
    // the place in the range is a draw to the power `kgSkew`. The Best catch board: the day's heaviest.
    kg: { common: [0.1, 1.5], basic: [0.3, 3], uncommon: [0.8, 6], rare: [2, 12], superior: [5, 25], epic: [12, 60], heroic: [30, 150] },
    kgSkew: 2.2,
    xp: { common: 10, basic: 15, uncommon: 25, rare: 50, superior: 100, epic: 250, heroic: 600 },
    xpTreasure: 1000,
    // Every fish of a rarity caught (each at least once): given once, on the catch that makes it whole.
    // The Lake's (the River's own: river.sets).
    sets: {
        common: { coins: 500, packs: { beginner: 1 } },
        basic: { coins: 1000, packs: { advanced: 1 } },
        uncommon: { coins: 2500, packs: { advanced: 2 } },
        rare: { coins: 5000, packs: { mutated_advanced: 1 } },
        superior: { coins: 15000, packs: { mutated_advanced: 2 } },
        epic: { coins: 50000, packs: { mutated_advanced: 3, pack_of_packs: 1 } },
        heroic: { coins: 120000, packs: { mutated_epic: 2, pack_of_packs: 2 } },
    },
    // The leaderboard by the fishing shop (only players signed in with a confirmed email are on it):
    // three tabs, the `top` first of each shown. At each day's change (midnight UTC) the first three on
    // each tab get a prize, by letter (`prizes`: #1, #2, #3; rows even share a place).
    board: {
        top: 20,
        prizes: [{}, {}, {}],      // (a pack drawn for each place: js/data/tuning/prizes.js)
    },
    xpOther: 10,
    // (B35, the owner's word of 2027-01-01: each level takes 4 times the XP it did (50 + 25 a level), so levels 1 to 50
    // take about 15 hours of fishing, not 4; every save's fishing XP was multiplied by 4 with it (save v26), levels kept)
    xpBase: 200, xpStep: 100, maxLevel: 50,
    river,
    rarePerLevel: 1, zonePerLevel: 0.3,
    track: {
        5: { packs: { starter: 1 } }, 10: { cards: { forge_charm: 2 } }, 15: { packs: { beginner: 1 } }, 20: { packs: { materials: 2 } },
        25: { cards: { forge_charm: 3 } }, 30: { packs: { advanced: 1, mutated: 1 } }, 35: { packs: { mutated_beginner: 1, advanced: 1 } },
        40: { packs: { advanced: 2, mutated_beginner: 1 } }, 45: { cards: { forge_charm: 5 }, packs: { mutated_advanced: 1 } },
        50: { packs: { mutated_advanced: 3 } },
        // from 25 on, every level gives something: coins, a Materials Pack, coins, a Forge Charm, then the big one at each fifth;
        // from 30 on the coins come with a pack, better the higher it is
        26: { coins: 1100 }, 27: { packs: { materials: 1 } }, 28: { coins: 1300 }, 29: { cards: { forge_charm: 1 } },
        31: { coins: 1600, packs: { beginner: 1 } }, 32: { packs: { materials: 1 } }, 33: { coins: 1800, packs: { beginner: 1 } }, 34: { cards: { forge_charm: 1 } },
        36: { coins: 2100, packs: { advanced: 1 } }, 37: { packs: { materials: 1 } }, 38: { coins: 2300, packs: { advanced: 1 } }, 39: { cards: { forge_charm: 1 } },
        41: { coins: 2600, packs: { advanced: 1 } }, 42: { packs: { materials: 2 } }, 43: { coins: 2800, packs: { mutated: 1 } }, 44: { cards: { forge_charm: 2 } },
        46: { coins: 3100, packs: { mutated_beginner: 1 } }, 47: { packs: { materials: 2 } }, 48: { coins: 3300, packs: { mutated_advanced: 1 } }, 49: { cards: { forge_charm: 2 } },
    },
};
