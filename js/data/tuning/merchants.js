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
// are picked by weight).
// Gives: `coins`, `fish`/`mat` ([tier, n]: fish or found materials of that tier), `packs` ([pack, n]).
// A player picks which found materials go (the move's `cards`); fish are picked for them.
// Gets: `pack`, `item`, `card`, `coins`, `mat` (a found material of that tier at random), `bait`
// ([bait, n]), `mystery` (a pack at random). Each trade at most `limit` times a visit for each player.
export const merchants = {
    everyMs: 60 * 60 * 1000,
    chance: 0.6,
    arriveMs: 40 * 60 * 1000,
    stayMs: 20 * 60 * 1000,
    graceMs: 60 * 1000,              // a trade asked for just after it left still goes through
    scenes: { plaza: 3, forest: 4, lake: 3, river: 3 },        // (not the Outpost: no room there for a cart)
    kinds: {
        peddler: { name: 'Pack Peddler', weight: 35, offers: 4 },
        fishmonger: { name: 'Fishmonger', weight: 25, offers: 4 },
        collector: { name: 'Collector', weight: 28, offers: 4 },
        curio: { name: 'Curio Dealer', weight: 12, offers: 3 },          // the rarest
    },
    peddler: {
        pct: 80, limit: 3, mutatedTimes: 6, mutatedLimit: 1, coins: { materials: 150, materials_advanced: 600 },
        swap: 3, swapLimit: 2,
        mystery: { coins: 300, limit: 1 },          // each pack as likely as 10,000 ÷ its coins here
    },
    fishmonger: {
        packs: { common: [5, 'beginner'], uncommon: [3, 'advanced'], rare: [2, 'mutated'], superior: [1, 'mutated_beginner'], epic: [1, 'mutated_advanced'] },
        items: { basic: [5, 'luck'] },
        coins: { common: 10, basic: 10 }, coinTimes: 3,                 // (10 Common fish: 3x what the fishing shop pays)
        bait: { fish: ['rare', 1], n: 10 },                              // every bait that mastery opens
        treat: { fish: ['uncommon', 3] },
        limit: 2,
    },
    collector: {
        up: { junk: 5, uncommon: 4, rare: 3 }, upLimit: 3,
        packs: { materials: ['junk', 6], materials_advanced: ['uncommon', 3], advanced: ['uncommon', 3] }, packLimit: 2,
        coins: { rare: [2, 1000], epic: [1, 2500] },
        rare: { pack_of_packs: { give: { mat: ['epic', 3] }, weight: 0.12, limit: 1 } },
    },
    curio: {
        boost: { coins: 400, mat: ['uncommon', 2] },
        charm: { coins: 800, mat: ['rare', 1] },
        packs: { mutated_advanced: { coins: 2000, mat: ['epic', 1] }, materials_advanced: { coins: 300, mat: ['rare', 1] } },
        rare: { pack_of_packs: { give: { coins: 3000, mat: ['epic', 2] }, weight: 0.12, limit: 1 } },
    },
};
