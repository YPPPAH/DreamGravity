// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.
// One file a feature, so that features built side by side do not change the same lines.

// Travelling merchants (js/game/merchant.js): time is cut into windows of `everyMs`; in `chance` of
// them (decided by the window's number, the same for everybody: no database) a merchant comes, at a
// random moment of its first `arriveMs`, to the merchant spot (js/data/merchant-spots.js) of one of
// `scenes` (by weight), and stays `stayMs`. Which merchant: by `weight`. It brings each player `offers`
// of its trades, picked for that player.
// Its trades are not a list: they are made from what the game has (merchant.js poolOf), so a new pack,
// fish, bait, boost or tier of materials brings its own trades. The rules, by merchant:
//   peddler     every pack for coins: one sold in the shop at `pct`% of its price, a mutated one at
//               `mutatedTimes` its plain pack's price, the others at `coins`; `swap` of a pack for one
//               of its next tier (T.packs `up`); a mystery pack (any pack, the cheaper ones likelier)
//   fishmonger  fish of a rarity for a pack (`packs`) or a thing to use (`items`); small fish for
//               `coinTimes` their price; a rare fish for some of a bait; fish for each treat (Hot Cocoa)
//   collector   found materials traded up a tier (`up`: how many of each), for packs, for coins
//   curio       each boost, the Forge Charm and some packs for coins and a found material
// `rare`: trades a merchant only seldom brings (`weight` against 1 for every other trade; the offers
// are picked by weight): a pack, or a `card`. `mid`: a merchant's bigger trades, each once a visit.
// (The owner's pick 2026-12-28, B31: every merchant brings 5 trades, none gives back less than it takes, a
// few bigger ones, and the Curio Dealer now and then the Golden Scales, a treasure, for 500,000 coins' worth.)
// Gives: `coins`, `fish`/`mat` ([tier, n]: fish or found materials of that tier), `packs` ([pack, n]).
// A player picks which found materials go (the move's `cards`); fish are picked for them.
// Gets: `pack` (`n` of it), `item`, `card`, `coins`, `mat` (a found material of that tier at random), `bait`
// ([bait, n]), `mystery` (a pack at random). Each trade at most `limit` times a visit for each player.
export const merchants = {
    everyMs: 60 * 60 * 1000,
    chance: 0.6,
    arriveMs: 40 * 60 * 1000,
    stayMs: 20 * 60 * 1000,
    graceMs: 60 * 1000,              // a trade asked for just after it left still goes through
    scenes: { plaza: 3, forest: 4, lake: 3, river: 3 },        // (not the Outpost: no room there for a cart)
    kinds: {
        peddler: { name: 'Pack Peddler', weight: 35, offers: 5 },
        fishmonger: { name: 'Fishmonger', weight: 25, offers: 5 },
        collector: { name: 'Collector', weight: 28, offers: 5 },
        curio: { name: 'Curio Dealer', weight: 12, offers: 5 },          // the rarest
    },
    peddler: {
        // (the materials packs: about 120% of what they hold, at the Market's worth; 150 and 600 until 0.48.26)
        // (the fishing packs: mine, 2026-12-30. The mining packs: 2500 and 3700, the owner's pick of 2026-12-31, "Raise its
        // price": about what their ores are worth at the Market, 2,580 and 3,760; 150 and 600 till then, mine)
        pct: 80, limit: 3, mutatedTimes: 6, mutatedLimit: 1, coins: { materials: 50, materials_advanced: 220, materials_epic: 700, fishing: 150, fishing_advanced: 700, mining: 2500, mining_advanced: 3700 },
        // `swap` of a pack for one of its next tier, or `swapOf` its own (3 for every pack until 0.48.26). (The Mining Pack one
        // for one since its price rose, 2026-12-31: two of them, 5,000 coins here, for an Advanced one of 3,700 gave back less
        // than they took; mine)
        swap: 2, swapOf: { starter: 1, mutated: 1, materials: 3, mining: 1 }, swapLimit: 2,
        // (each pack as likely as 10,000 ÷ its coins here, so worth about 230 on average: 225, under it, the owner's pick
        // of 2026-12-31, bug hunt 7. It was 300 till then: worth 331 before the material packs were made cheaper in 0.48.26.
        // About 265 since the mining packs' prices rose, the same day: they come up far less often)
        mystery: { coins: 225, limit: 1 },
        mid: { epic_bundle: { give: { coins: 1800 }, get: { pack: 'epic', n: 3 } } },          // (a trade's id: letters and _ only, js/game/save.js)
    },
    fishmonger: {
        packs: { common: [5, 'beginner'], uncommon: [3, 'advanced'], rare: [2, 'mutated'], superior: [1, 'mutated_beginner'], epic: [1, 'mutated_advanced'] },
        items: { basic: [5, 'luck'] },
        coins: { common: 10, basic: 10 }, coinTimes: 3,                 // (10 Common fish: 3x what the fishing shop pays)
        bait: { fish: ['rare', 1], n: 10 },                              // every bait that mastery opens
        treat: { fish: ['uncommon', 3] },
        limit: 2,
        mid: { mutated_epic: { give: { fish: ['epic', 2] }, get: { pack: 'mutated_epic' } } },
    },
    collector: {
        up: { junk: 5, uncommon: 2, rare: 3 }, upLimit: 3,
        packs: { materials: ['junk', 2], materials_advanced: ['uncommon', 2], advanced: ['uncommon', 3], materials_epic: ['rare', 3] }, packLimit: 2,
        coins: { rare: [2, 1000], epic: [1, 2500] },
        rare: { pack_of_packs: { give: { mat: ['epic', 3] }, weight: 0.12, limit: 1 } },
        mid: { mutated_epic: { give: { mat: ['epic', 4] }, get: { pack: 'mutated_epic' } } },
    },
    curio: {
        boost: { coins: 400, mat: ['uncommon', 2] },
        charm: { coins: 800, mat: ['rare', 1] },
        packs: { mutated_advanced: { coins: 1200, mat: ['epic', 1] }, materials_epic: { coins: 400, mat: ['rare', 1] } },
        // (the Golden Scales: 150 Epic fish and 250 Epic finds, about 500,000 coins' worth at the fish shop and the Market)
        rare: {
            pack_of_packs: { give: { coins: 3000, mat: ['epic', 2] }, weight: 0.12, limit: 1 },
            golden_scales: { card: 'golden_scales', give: { fish: ['epic', 150], mat: ['epic', 250] }, weight: 0.12, limit: 1 },
        },
        mid: { mutated_epic: { give: { coins: 3000, mat: ['rare', 2] }, get: { pack: 'mutated_epic' } } },
    },
    // What the merchants' treasure gives its holder, for good (one is enough, as T.fishing.treasureBonus): every merchant
    // trade takes `merchantPct` % less of each thing it asks, rounded down (coins to tens, at least ten; the rest at least
    // one: 2 fish asked, 1). Rounded to the nearest till bug hunt 7, so a trade asking 1 or 2 asked as much (the owner, 2026-12-31).
    treasureBonus: {
        golden_scales: { merchantPct: 25 },
    },
};
