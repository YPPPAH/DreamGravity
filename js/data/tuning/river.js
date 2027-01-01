// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.
// One file a feature, so that features built side by side do not change the same lines.

// The River (its own place on the world map): opens at this fishing level level (the Lake's level first).
// Fishing there is the Lake's, with the River's own fish and finds (worth the same); what is its own:
export const river = {
    // Every River fish of a rarity caught: given once, on the catch that makes it whole (the Lake's: T.fishing.sets)
    sets: {
        common: { coins: 500, packs: { beginner: 1 } },
        basic: { coins: 1000, packs: { advanced: 1 } },
        uncommon: { coins: 2500, packs: { advanced: 1, materials_advanced: 1 } },
        rare: { coins: 5000, packs: { epic: 1, mutated_advanced: 1 } },
        superior: { coins: 15000, packs: { epic: 2, mutated_epic: 1 } },
        epic: { coins: 50000, packs: { mutated_epic: 2, pack_of_packs: 1 } },
        heroic: { coins: 120000, packs: { mutated_epic: 3, pack_of_packs: 2 } },        // (2026-12-30: mine)
    },
    mastery: 30,
    // The fish run: a shoal everybody sees at the same place, moving every `moveMs` to another of the River's
    // run spots (js/data/river.js `runs`). A cast by hand within `r` art pixels of it: fishing XP x`xpPct`%,
    // and its own finds, each one cast in so many, looked at in this order before the cast's own catch:
    // a run creature, an otter (a worker: `otters`), a rod part (one of the next rod's to build, any: its `partIn`, or this
    // one's), Golden Roe (`roeN` of it).
    run: { moveMs: 10 * 60 * 1000, r: 30, xpPct: 150, creatureIn: 1500, otterIn: 500, partIn: 300, roeIn: 100, roeN: 3 },
    // Every rod part, by its name (which rod takes which: T.fishing.rods[...].parts). The Leaping Salmon Rod's four; the
    // Stormcaller Rod's three and the Leviathan Rod's three (2027-01-01, the owner's "R16-8 build").
    parts: {
        blank: 'Ironwood Blank', reel: 'Silver Reel', line: 'Silk Line', leapure: 'Leaping Lure',
        storm_blank: 'Storm Blank', thunder_reel: 'Thunder Reel', lightning_line: 'Lightning Line',
        abyss_blank: 'Abyss Blank', deep_reel: 'Deep Reel', kraken_line: 'Kraken Line',
    },
    // Fisher otters: one works at a time (`slots`), fishing the River with a rod bought for it at the mill (a rod's
    // price), offline too: a catch every `slow` times its rod's autoMs, as the rod by itself catches (no treasure,
    // nothing of the run, no fishing XP), into a basket by the mill that holds `basket`; full, it waits to be emptied.
    // `weight`: how often a hooked otter is of that rarity; `skins`: the looks of the rarity. `keep`: otters held at most.
    otters: {
        slots: 1, keep: 20,
        moveMs: [45000, 90000],             // (only the look) how long an otter fishes at a spot before walking to another
        common: { weight: 50, slow: 4, basket: 20, skins: ['brown', 'sandy'] },
        basic: { weight: 28, slow: 3.6, basket: 30, skins: ['grey', 'dark'] },
        uncommon: { weight: 14, slow: 3.2, basket: 40, skins: ['spotted', 'straw_hat'] },
        rare: { weight: 6, slow: 2.8, basket: 50, skins: ['albino', 'fisher_cap'] },
        superior: { weight: 2, slow: 2.5, basket: 60, skins: ['golden', 'river_spirit'] },
    },
    skins: { brown: 'Brown', sandy: 'Sandy', grey: 'Grey', dark: 'Dark', spotted: 'Spotted', straw_hat: 'Straw Hat', albino: 'Albino', fisher_cap: 'Fisher Cap', golden: 'Golden', river_spirit: 'River Spirit' },
    // A message in a bottle drifts by at most every `everyMs` (each player their own): a note with `bait` of one of
    // `baitOf`, or `coins`; one in `pieceIn` a map piece, one in `packIn` the `pack`. `pieces` pieces make a Treasure
    // Map: it marks one of the dig spots in the woods (js/data/river.js `digs`), and digging there gives the `chest`.
    bottle: { everyMs: 15 * 60 * 1000, coins: [20, 80], bait: [2, 5], baitOf: ['worms', 'corn', 'shrimp'], pieceIn: 20, packIn: 100, pack: 'mutated_advanced' },
    map: { pieces: 4, chest: { packs: { advanced: 1 }, coins: [2000, 5000], findIn: 4 } },
    // The old fisher's board (B37, 2026-12-28: the owner's ask, these numbers mine): `count` orders a day (UTC), each to
    // bring River fish from the bag (`bring`: a kind of each of its `kinds` rarity lists) or, one draw in a hundred
    // `catchPct`, to catch some after taking the order on (`catch`: one kind; the fish stay the player's). How many of a
    // kind: `n` by its rarity, a bring order's x (1 + `grow` a fishing level over the River's). An order pays `times` the
    // fish's price in coins (to fives), fishing XP `xp` x what catching them gives, the player's XP (T.player.orderPct)
    // and now and then a pack (`pack`: in how many of a hundred). A reroll draws another: the first of a day free, then
    // `reroll` coins. (No Fill all: the owner's word.)
    // A bring order asks 5 times the fish it did till 0.49.0 (6 / 4 / 2), for the same coins and XP (its `times` 5 and `xp`
    // 2 then): the owner, 2027-01-01, "the fisher's hut maybe asks for too little fish (common to uncomon are asked 2-4
    // thats very little when you have 800 of each uncommon like me", and then "increase the quantity, you do this quests
    // to get some xp and rewards as extra not to inflate more the economy" (the 5 times mine). So it pays the fish's price,
    // its XP and the pack now and then the extra. The catch orders as they were: they ask for fishing, not for the bag.
    board: {
        count: 3, catchPct: 40, reroll: 200, grow: 0.05,
        bring: { kinds: [['common', 'basic'], ['basic', 'uncommon']], n: { common: 30, basic: 20, uncommon: 10 }, times: 1, xp: 0.4 },
        catch: { kinds: [['common', 'basic', 'uncommon']], n: { common: 3, basic: 2, uncommon: 1 }, times: 15, xp: 6 },
        pack: { advanced: 20, mutated_advanced: 5 },
    },
    // The beaver dam: tapped every `everyMs`, a Willow Twig, or one time in `toothIn` a Beaver Tooth.
    dam: { everyMs: 30 * 60 * 1000, toothIn: 20 },
    // The drying shed (the woodcutter's corner in the woods): `n` of a wood dries at once into one of the next wood
    // up (`to`), up to `most` at one go. A wood dries there once the shed has been upgraded `up` times; each of `ups`
    // is one upgrade, for its cards. (Racks that dried over time until 0.47.51: what was left on them is taken off.)
    // A recipe is named by the wood that goes in, or says it (`from`) when that wood has another recipe already.
    // (0.48.25, the owner's pick: Finewood, the Uncommon wood, from 3 Logs; it dries on into Bog Oak in place of
    // Hardwood, which still comes from 3 Logs; a Log takes 5 Bark, every other step 3.)
    shed: {
        most: 99,
        ups: [{ bark: 10, sapling: 5, iron_ore: 2 }, { hardwood: 3, resin: 5, beaver_tooth: 1 }],
        dry: {
            bark: { n: 5, to: 'wood_log', up: 0 },
            willow_twig: { n: 5, to: 'wood_log', up: 0 },
            log_fine: { from: 'wood_log', n: 3, to: 'finewood', up: 0 },
            wood_log: { n: 3, to: 'hardwood', up: 1 },
            finewood: { n: 3, to: 'bog_oak', up: 2 },
        },
    },
    // Cooking at the campfire (T.items' dishes): River fish of a rarity, [rarity, how many], and other cards,
    // cooked at once, up to `cookMost` at one go. A dish is cooked once the campfire has been upgraded `up` times
    // (`cookUps`, for their cards). (every dish takes wood for the fire: the wood rarer as the dish is; one wood lower
    // since 0.48.25, Finewood in place of Hardwood and Hardwood in place of Bog Oak: the owner's pick)
    cookMost: 99,
    cookUps: [{ caddis_case: 10, smooth_pebble: 10, hardwood: 2 }, { river_agate: 3, kingfisher_feather: 3, gold_flake: 2, bog_oak: 2 }],
    cook: {
        grilled_dace: { fish: ['common', 3], needs: { sticks: 1 }, up: 0 },
        fish_skewer: { fish: ['basic', 8], needs: { willow_twig: 2 }, up: 1 },
        herb_trout: { fish: ['uncommon', 1], needs: { watercress: 1, caddis_case: 1, wood_log: 1 }, up: 1 },
        river_chowder: { fish: ['uncommon', 2], needs: { river_clam: 1, wild_onion: 1, wood_log: 1 }, up: 1 },
        smoked_fish: { fish: ['rare', 1], needs: { finewood: 1 }, up: 1 },
        golden_pie: { fish: ['rare', 1], needs: { gold_flake: 1, wild_berries: 1, finewood: 1 }, up: 1 },
        grand_skewer: { fish: ['uncommon', 10], needs: { willow_twig: 4, hardwood: 1 }, up: 2 },
        hunters_stew: { fish: ['superior', 1], needs: { mushroom: 1, herbs: 1, hardwood: 1 }, up: 2 },
        feast: { fish: ['epic', 1], needs: { naiad_tear: 1, hardwood: 2 }, up: 2 },
    },
};

// Dishes cooked at the River's campfire (T.fishing.river.cook), put in T.items with the other things to use:
// each gives what no other boost does.
export const dishes = {
    grilled_dace: { name: 'Grilled Dace', rarity: 'common', dish: true, ms: 30 * 60 * 1000, fishXpPct: 10 },       // more fishing XP
    fish_skewer: { name: 'Fish Skewer', rarity: 'basic', dish: true, levels: 1 },                                    // a creature's XP, at once
    grand_skewer: { name: 'Grand Skewer', rarity: 'superior', dish: true, levels: 3, cookOnly: true },             // three levels at once (cooked only: no merchant trades it)
    herb_trout: { name: 'Herb Trout', rarity: 'uncommon', dish: true, ms: 30 * 60 * 1000, zone: 5 },                // the needle's green wider (points of %)
    river_chowder: { name: 'River Chowder', rarity: 'uncommon', dish: true, ms: 30 * 60 * 1000, hpPct: 15 },        // more health for every creature
    smoked_fish: { name: 'Smoked Fish', rarity: 'rare', dish: true, ms: 30 * 60 * 1000, autoPct: 25 },              // the rod fishing by itself quicker
    golden_pie: { name: 'Golden Pie', rarity: 'rare', dish: true, ms: 180 * 60 * 1000, coinPct: 50 },                // more coins from fights and the Farm
    hunters_stew: { name: "Hunter's Stew", rarity: 'superior', dish: true, ms: 60 * 60 * 1000, dmgPct: 15, healPct: 2 },
    feast: { name: 'Riverside Feast', rarity: 'epic', dish: true, ms: 60 * 60 * 1000, kgTimes: 2, runTimes: 2 },  // fish weigh twice as much; the run's XP doubled
};
