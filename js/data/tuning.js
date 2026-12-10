// Every number that shapes the game lives here: economy, curves, battle maths and the rarity table.
// Change a value, reload, and the game follows. Nothing in a save depends on these numbers, because
// levels, stats and card values are worked out from XP and rolled stats each time they are needed.
//
// Shape rule: costs and difficulty follow power curves (between a straight line and doubling), so the
// game slows down as you climb but never stops.

const R = (id, name, valuePct, weight, colors = {}) => ({ id, name, valuePct, weight, colors });

export const T = {
    elements: ['fire', 'water', 'earth', 'air'],
    // (`any` is not an element a creature has: it is what a thing made of all four is, and it fits every creature)
    elementNames: { fire: 'Fire', water: 'Water', earth: 'Earth', air: 'Air', any: 'Every element' },
    // what a foraged material is (js/data/cards.js wild): its badge in place of an element (tools/art/icons.py type-*)
    materialTypes: { stone: 'Stone', soil: 'Soil', metal: 'Metal', gem: 'Gem', wood: 'Wood', plant: 'Plant', flower: 'Flower', fruit: 'Fruit & Seed', animal: 'Animal', magic: 'Magic' },
    // key beats value: water douses fire, fire burns up air, air wears down earth, earth soaks up water
    beats: { water: 'fire', fire: 'air', air: 'earth', earth: 'water' },
    strongPct: 150,          // damage against the element you beat
    weakPct: 75,             // damage against the element that beats you

    level: {
        statPct: 8,          // each level adds this % of the rolled stat (creatures and equipment)
        blessingPct: 2,      // blessings work in % of their creature's stats, so they grow slowly
        // XP from level L to L+1 = xpBase * L ^ xpPow, rounded to a whole number of xpStep. (XP is counted
        // five times finer than it was before save version 10, so that every Farm stage can give a whole
        // point more than the one before. With costs in steps of five, no card's level moved when its XP
        // was multiplied by five.)
        xpBase: 100,
        xpStep: 5,
        xpPow: 1.5,
        // the highest level a card of that rarity reaches; a rarity not listed has none. (The `junk` rarity
        // is the crafting materials, shown as "Material", which have no levels at all.)
        max: { junk: 1, common: 20, basic: 25, uncommon: 30, rare: 35, superior: 40, epic: 45, event: 40 },
    },


    // Every stat of every copy of a card rolls a quality of its own, 0 to 100. The stat is the card's
    // base plus minPct (at 0) to maxPct (at 100). Middle qualities are the most common. One card in
    // `perfectOdds` is perfect: every stat at 100, which no stat reaches any other way.
    roll: { minPct: 0, maxPct: 30, perfectOdds: 500 },

    value: { damage: 2, health: 0.5 }, // card value = (damage * 2 + health / 2) * rarity %, of its rolled stats (no level)
    // What a card is worth in coins, for the market (js/game/cards.js coinsOf): the same, of its stats AT ITS LEVEL, times
    // `coinsPerValue` (a new Common is about a third of a Starter Pack), times `mutationTimes` for a
    // golden or rainbow card, times `rarityTimes` for its rarity (so a card is worth about half of what
    // getting one from a pack costs: a Superior is ten times as hard to get as an Uncommon), in steps of
    // `step`. A material is worth `material` of its tier (20 for any other).
    seenMax: 64,                       // how many opened places a save keeps (there are fewer than that)
    // The Market in the Plaza (js/game/trade.js): a card is put up for any whole price from 1 to `top` coins
    // (its value is only shown as a guide), the Market keeps `fee` of a sale (none for now), a player has at
    // most `most` cards up (0: no limit, for now), each for `days` days. Only players signed in with a confirmed email can sell or
    // buy; `browse` listings are shown at most.
    // An auction is up for one of `auction.hours`; a bid is at least `auction.stepPct` % more than the last; one in its
    // last `auction.late` gives everyone that long again. At the Bazaar at most `bazaar.most` in one go, and the
    // book shows `bazaar.depth` prices each side.
    trade: { top: 99999999, fee: 0, most: 0, days: 3, browse: 300, keepGot: 300,
        auction: { hours: [1, 6, 12, 24, 48], stepPct: 10, late: 60000 }, bazaar: { most: 500, depth: 8 } },
    market: { coinsPerValue: 0.5, mutationTimes: { gold: 2, rainbow: 4 }, rarityTimes: { uncommon: 2, rare: 3, superior: 8, event: 5 }, step: 5, material: { junk: 20, uncommon: 100, rare: 200, epic: 1000 } },
    attach: { matchPct: 150 },         // bonus when an attachment's element matches its creature
    // What the Forge makes. `needs` is how many cards of each design are used up, `makes` the card that
    // comes of it (its stats roll like any card's). The cards used up are the oldest the player has.
    recipes: {
        totem: { makes: 'elemental_totem', needs: { charcoal: 1, driftwood: 1, pebble: 1, feather: 1 } },
        // the winter event's: Candy Canes come from its shop
        stag: { makes: 'frost_stag', needs: { candy_cane: 16 } },
        golem: { makes: 'ginger_golem', needs: { candy_cane: 8 } },
        boar: { makes: 'yule_boar', needs: { candy_cane: 12 } },
        robin: { makes: 'holly_robin', needs: { candy_cane: 10 } },
        peppermint: { makes: 'peppermint_blade', needs: { candy_cane: 6 } },
        yule: { makes: 'yule_blessing', needs: { candy_cane: 6 } },
    },
    // Teams: squads that are kept, so there can be one for each kind of enemy. One of them is in use
    // (it is the squad); a card may be in several.
    teams: { count: 5 },

    // Packs only hold creatures (equipment and blessings come back from expeditions). `holds` is how
    // many; they are always of different elements. `odds` is how likely each rarity is for each of them,
    // the most common first: three rarities that make up the pack, in parts of a hundred, and last a
    // very low chance of the one after them. A rarity no creature has yet is passed over: the Beginner
    // Pack's Exotic counts for nothing today and starts coming out of it when the first Exotic creature
    // is added. `extra` is one more card, on top of what the pack holds, in `pct` packs of a hundred:
    // a crafting material. A pack with no price cannot be bought.
    // `mutation`: every card of that pack is a variation, golden or rainbow, by these odds in a hundred,
    // rolled for each card. A mutated pack is one of the packs that are sold, mutated: the same cards and tiers.
    packs: {
        // `up`: the pack of the next tier (a travelling merchant swaps three of this for one of that);
        // `of`: the plain pack a mutated one is the variation of; `wild`: it also holds what is found in
        // the world (the materials shaken out or fished up)
        starter: { name: 'Starter Pack', up: 'beginner', price: 150, holds: { creature: 3 }, odds: { common: 60, basic: 27, uncommon: 13 } },
        beginner: { name: 'Beginner Pack', up: 'advanced', price: 200, holds: { creature: 3 }, odds: { basic: 60, uncommon: 30, rare: 10 }, extra: { rarity: 'junk', pct: 4 } },
        advanced: { name: 'Advanced Pack', up: 'epic', price: 400, holds: { creature: 3 }, odds: { uncommon: 60, rare: 30, superior: 10 }, extra: { rarity: 'junk', pct: 4 } },
        // the tier above: the only pack that holds Epic creatures (fantasy beasts). `bonus`: a pack that may
        // come with it on top, in so many packs of a hundred (js/game/packs.js)
        epic: { name: 'Epic Pack', price: 800, holds: { creature: 3 }, odds: { uncommon: 30, rare: 45, superior: 22, epic: 3 }, bonus: { materials: 8, materials_advanced: 2 } },
        mutated: { name: 'Mutated Starter Pack', of: 'starter', up: 'mutated_beginner', price: null, holds: { creature: 3 }, odds: { common: 60, basic: 27, uncommon: 13 }, mutation: { gold: 85, rainbow: 15 } },
        mutated_beginner: { name: 'Mutated Beginner Pack', of: 'beginner', up: 'mutated_advanced', price: null, holds: { creature: 3 }, odds: { basic: 60, uncommon: 30, rare: 10 }, mutation: { gold: 85, rainbow: 15 } },
        mutated_advanced: { name: 'Mutated Advanced Pack', of: 'advanced', up: 'mutated_epic', price: null, holds: { creature: 3 }, odds: { uncommon: 60, rare: 30, superior: 10 }, mutation: { gold: 85, rainbow: 15 } },
        mutated_epic: { name: 'Mutated Epic Pack', of: 'epic', price: null, holds: { creature: 3 }, odds: { uncommon: 30, rare: 45, superior: 22, epic: 3 }, mutation: { gold: 85, rainbow: 15 } },
        // crafting materials: each one of the elements' materials, all as likely (the Event Shop sells it)
        materials: { name: 'Materials Pack', up: 'materials_advanced', price: null, holds: { material: 3 }, odds: { junk: 100 } },
        // a bigger pool: the elements' materials and the Forge Charm, and every material found in the world, of every tier
        materials_advanced: { name: 'Advanced Materials Pack', price: null, wild: true, holds: { material: 3 }, odds: { junk: 60, uncommon: 28, rare: 9, epic: 3 } },
        // `contains: 'pack'`: it holds no cards but one other pack, each of them as likely (js/game/packs.js)
        pack_of_packs: { name: 'Pack of Packs', price: null, contains: 'pack', holds: {}, odds: {} },
    },
    // A variation of a card: the same design with stronger stats and a look of its own. `statPct` is
    // what its stats count, in percent of a plain card's. Only a Mutated Pack holds them.
    mutations: {
        gold: { name: 'Golden', statPct: 125 },
        rainbow: { name: 'Rainbow', statPct: 150 },
    },
    // Packs won by playing: a new Trail stage, a boss stage, the Daily Hunt.
    // `dailyBonus`: in `pct` wins of a hundred, the day's first Daily Hunt win gives this pack in place of its usual one.
    rewards: { pack: 'starter', stage: 1, boss: 2, daily: 1, dailyBonus: { pack: 'mutated', pct: 50 } },

    start: { coins: 150, packs: { starter: 1 } },
    // The seasons, by the date (UTC, the same for everyone; js/game/season.js): winter from `from` to
    // `to` ([month, day], both days in), every year. Out of them the season is 'normal'. In winter the
    // Outpost, the Plaza, the Forest and the world map are under snow, the Plaza's fountain is a
    // Christmas tree (the advent calendar), and the winter event is on.
    seasons: { winter: { from: [11, 23], to: [1, 18] } },

    // Night (js/game/night.js): from `from` o'clock to `to` o'clock in `zone` (Paris), the same for every player. The
    // outdoor maps go dark and their lamps and fires glow. The Plaza's night market opens then, with
    // `offers` things of `pool` for coins, new every night (picked by `weight`), `limit` of each a night.
    // kind: pack (the pack `pack`), item (one of T.items), card (one `card`).
    night: {
        zone: 'Europe/Paris',
        from: 20,
        to: 6,
        // the night market: 1 to 5 things a night (`count`, by `countWeights`), each one of a kind and dear,
        // one of each per player a night. A thing with `pick` is tonight's card of that kind and rarity, the same
        // for everybody (and `m`: golden or rainbow). (No treasure: one sells for a million coins.) The Epic things
        // cost several days of a player's coins (about 5,000 a day by level 20), never more than a week.
        market: {
            count: [1, 2, 3, 4, 5],
            countWeights: [1, 2, 3, 2, 1],
            pool: [
                { id: 'mutated_epic', kind: 'pack', pack: 'mutated_epic', coins: 15000, limit: 1, weight: 3 },
                { id: 'pack_of_packs', kind: 'pack', pack: 'pack_of_packs', coins: 9000, limit: 1, weight: 2 },
                { id: 'golden_epic', kind: 'card', pick: { kind: 'creature', rarity: 'epic' }, m: 'gold', coins: 20000, limit: 1, weight: 2 },
                { id: 'rainbow_epic', kind: 'card', pick: { kind: 'creature', rarity: 'epic' }, m: 'rainbow', coins: 35000, limit: 1, weight: 1 },
                { id: 'epic_material', kind: 'card', pick: { kind: 'material', rarity: 'epic' }, coins: 5000, limit: 1, weight: 2 },
                { id: 'feast', kind: 'item', item: 'feast', coins: 4000, limit: 1, weight: 2 },
                { id: 'mutated_advanced', kind: 'pack', pack: 'mutated_advanced', coins: 6000, limit: 1, weight: 2 },
                // (a Superior sells for more than an Epic: a rainbow one up to 21,185 coins at its top level)
                { id: 'golden_superior', kind: 'card', pick: { kind: 'creature', rarity: 'superior' }, m: 'gold', coins: 10000, limit: 1, weight: 2 },
                { id: 'rainbow_superior', kind: 'card', pick: { kind: 'creature', rarity: 'superior' }, m: 'rainbow', coins: 24000, limit: 1, weight: 1 },
                { id: 'hunters_stew', kind: 'item', item: 'hunters_stew', coins: 2500, limit: 1, weight: 2 },
            ],
        },
    },
    // The event of a season (js/game/event.js): its currency, gifts, shop and what is left at its end.
    //   gifts     lie about in `slots` places of each scene at once, shared by every player: the first to
    //             reach one takes it, and `respawnMs` later another lies in that slot, somewhere else.
    //             Each holds `flakes` (from, to) of the currency.
    //   boss      the currency each winner of the Forest boss gets on top of its loot, in the event
    //   coinsPer  what each one left at the event's end becomes, in coins
    //   dealPct   the day's deal: one thing of the shop at this % of its price, the same for everyone
    //   shop      in order: `price` in the currency, `limit` how many one player may buy in one event
    //             (none: any number); no level is asked for, not even for packs. kind: pack (the pack `pack`), card (one `card`), material (one of
    //             an element the player picks), item (one of T.items), hat (the Santa hat, worn at once)
    event: {
        winter: {
            name: 'Winter',
            currency: 'Snowflakes',
            gifts: { slots: { outpost: 3, plaza: 4, forest: 8, lake: 4, river: 4 }, respawnMs: 10 * 60 * 1000, flakes: [3, 7] },
            boss: 60,
            coinsPer: 3,
            dealPct: 50,
            shop: [
                { id: 'mutated', kind: 'pack', pack: 'mutated', price: 60, limit: 5 },
                { id: 'mutated_beginner', kind: 'pack', pack: 'mutated_beginner', price: 100, limit: 3 },
                { id: 'mutated_advanced', kind: 'pack', pack: 'mutated_advanced', price: 200, limit: 2 },
                { id: 'starter', kind: 'pack', pack: 'starter', price: 20 },
                { id: 'beginner', kind: 'pack', pack: 'beginner', price: 30 },
                { id: 'advanced', kind: 'pack', pack: 'advanced', price: 60 },
                { id: 'materials', kind: 'pack', pack: 'materials', price: 40 },
                { id: 'candy_cane', kind: 'card', card: 'candy_cane', price: 25 },
                { id: 'hat', kind: 'hat', hat: 'santa', price: 150, limit: 1 },
                { id: 'compass', kind: 'item', item: 'compass', price: 250, limit: 1 },
                { id: 'cocoa', kind: 'item', item: 'cocoa', price: 30 },
                { id: 'fury', kind: 'item', item: 'fury', price: 40 },
                { id: 'luck', kind: 'item', item: 'luck', price: 40 },
                { id: 'study', kind: 'item', item: 'study', price: 40 },
            ],
        },
    },
    // Things that are used up (js/game/event.js). `cocoa` gives a creature `levels` whole levels at once (`farmWins`: the XP of that many Farm wins)
    // on the player's highest stage. A boost lasts `ms` from when it is used (used again: `ms` more), and
    // counts in every fight the player's cards have meanwhile, the Farm included: `dmgPct` more damage,
    // `coinPct` more coins, `xpPct` more XP (the cards' and the player's own). A `relic` is not used up:
    // it is kept for good, one at most, and does its work by itself (the Gift Compass points the way to
    // the nearest gift, js/ui/gifts.js).
    items: {
        cocoa: { name: 'Hot Cocoa', rarity: 'basic', levels: 2 },
        fury: { name: 'Fury', rarity: 'uncommon', ms: 30 * 60 * 1000, dmgPct: 25 },
        luck: { name: 'Lucky Charm', rarity: 'uncommon', ms: 30 * 60 * 1000, coinPct: 100 },
        study: { name: 'Study Lamp', rarity: 'uncommon', ms: 30 * 60 * 1000, xpPct: 100 },
        compass: { name: 'Gift Compass', rarity: 'event', relic: true },
        // dishes cooked at the River's campfire (T.fishing.river.cook): each gives what no other boost does
        grilled_dace: { name: 'Grilled Dace', rarity: 'common', dish: true, ms: 30 * 60 * 1000, fishXpPct: 10 },       // more fishing mastery XP
        fish_skewer: { name: 'Fish Skewer', rarity: 'basic', dish: true, levels: 1 },                                    // a creature's XP, at once
        herb_trout: { name: 'Herb Trout', rarity: 'uncommon', dish: true, ms: 30 * 60 * 1000, zone: 5 },                // the needle's green wider (points of %)
        river_chowder: { name: 'River Chowder', rarity: 'uncommon', dish: true, ms: 30 * 60 * 1000, hpPct: 15 },        // more health for every creature
        smoked_fish: { name: 'Smoked Fish', rarity: 'rare', dish: true, ms: 30 * 60 * 1000, autoPct: 25 },              // the rod fishing by itself quicker
        golden_pie: { name: 'Golden Pie', rarity: 'rare', dish: true, ms: 30 * 60 * 1000, coinPct: 50 },                // more coins from fights and the Farm
        hunters_stew: { name: "Hunter's Stew", rarity: 'superior', dish: true, ms: 60 * 60 * 1000, dmgPct: 20, healPct: 2 },
        feast: { name: 'Riverside Feast', rarity: 'epic', dish: true, ms: 60 * 60 * 1000, kgTimes: 2, runTimes: 2 },  // fish weigh twice as much; the run's XP doubled
    },
    // Fishing at the Lake (js/game/fishing.js). A cast hooks something from `pool` (in how many casts of a
    // hundred): a fish (its rarity by `fish`, then any fish of it), the water's material, a Forge Charm, a
    // water creature (its rarity by `creature`) or a `pack`. The needle game then needs `hits` taps in the
    // zone: `zonePct` of the bar wide and the needle crossing in `sweepMs`, by the rarity hooked. Casts are
    // `castMs` apart at least; the reel must come `minReelMs` to `maxReelMs` after its cast.
    // Fishing by itself (`auto`, only while the game is open): a catch every `ms`, rarer things x`rarePct`%,
    // mastery x`xpPct`%. Every catch gives mastery XP (`xp` by rarity; `xpOther` for what is not a fish);
    // level L to L+1 takes xpBase + xpStep x (L - 1), up to `maxLevel`. Each level: rarer fish x(1 + rarePerLevel%),
    // the zone + zonePerLevel (points of %). `track`: what reaching a level gives (packs, items, coins).
    fishing: {
        // (`pack` in the pool: the weights of the packs open at the player's mastery, added up)
        pool: { fish: 85, junk: 9, charm: 3, creature: 2.5 },
        fish: { common: 50, basic: 28, uncommon: 14, rare: 6, superior: 2, epic: 0.4 },
        creature: { common: 50, basic: 30, uncommon: 15, rare: 5 },
        // Packs a cast can hook: each from a fishing mastery level on, with its weight in the pool.
        packs: {
            starter: { mastery: 1, weight: 0.5 },
            materials: { mastery: 5, weight: 0.4 },
            beginner: { mastery: 10, weight: 0.3 },
            advanced: { mastery: 25, weight: 0.2 },
        },
        // A treasure: one cast in `treasureIn`, before anything else is rolled, whatever the rod, the bait,
        // the mastery or fishing by itself. Its needle is the easiest (zonePct.treasure).
        treasureIn: 1000000,
        // What holding a treasure gives, for good (one of a kind is enough: more of it add nothing): more coins
        // (`coinPct`) and more XP (`xpPct`) wherever the Lucky Charm and the Study Lamp count, rarer fish (`rarePct`).
        treasureBonus: {
            sunken_crown: { coinPct: 10 },
            tide_pearl: { rarePct: 10 },
            drowned_idol: { xpPct: 10 },
            // (the treasures shaken out of the world: js/game/forage.js)
            meteorite_fragment: { dmgPct: 10 },          // more damage in every fight
            ancient_coin: { sellPct: 10 },               // more coins for fish sold
            golden_acorn: { foragePct: 10 },             // rarer things shaken out (x1.1 the chance of all but the commonest)
            golden_apple: { hpPct: 10 },                 // more health for every creature
            moonbloom: { healPct: 2 },                   // every creature heals this % of its health each turn
            sunpetal: { coinPct: 10 },                   // more coins from fights and the Farm (as the Sunken Crown's: both add)
            golden_reel: { autoPct: 10 },                // (the River's) the rod fishing by itself waits 10% less for a catch
        },
        hits: 3,
        zonePct: { common: 30, basic: 26, uncommon: 22, rare: 17, superior: 13, epic: 10, treasure: 34, junk: 32 },
        sweepMs: { common: 1300, basic: 1150, uncommon: 1000, rare: 850, superior: 700, epic: 600, treasure: 1400, junk: 1300 },
        castMs: 4000, minReelMs: 1500, maxReelMs: 120000,
        auto: { rarePct: 50, xpPct: 50 },              // the rod fishing by itself (every rods[...].autoMs): rarer catches and XP cut so
        // (`rarity`: only the border of its card in the shop)
        // Rods, the best one owned is used: bought at the fishing shop once mastery reaches `mastery`. Each widens the
        // green zone (`zone` points of %), makes rarer fish likelier (x`rare`) and the rod by itself quicker.
        rods: {
            wooden: { name: 'Wooden Rod', rarity: 'common', mastery: 1, price: 0, zone: 0, rare: 1, autoMs: 2 * 60 * 1000 },
            bamboo: { name: 'Bamboo Rod', rarity: 'uncommon', mastery: 10, price: 2000, zone: 4, rare: 1.2, autoMs: 105 * 1000 },
            carbon: { name: 'Carbon Rod', rarity: 'rare', mastery: 25, price: 10000, zone: 8, rare: 1.5, autoMs: 90 * 1000 },
            golden: { name: 'Golden Rod', rarity: 'superior', mastery: 40, price: 50000, zone: 12, rare: 2, autoMs: 60 * 1000 },
            // (never sold: built at the River's mill from the four parts the fish run gives, T.fishing.river.parts, and `price`
            // coins. As good as the Golden Rod, and for its owner the fish run counts `runWide` times as wide.)
            leaping: { name: 'Leaping Salmon Rod', rarity: 'epic', mastery: 30, price: 50000, zone: 12, rare: 2, autoMs: 60 * 1000, built: true, runWide: 2 },
        },
        // Bait, bought at the fishing shop: one is used up by each cast by hand while it is chosen; rarer fish x`rare`.
        // `mastery`: sold only from that fishing mastery level on. `big`: the fish's weight is weighed that many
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
        kg: { common: [0.1, 1.5], basic: [0.3, 3], uncommon: [0.8, 6], rare: [2, 12], superior: [5, 25], epic: [12, 60] },
        kgSkew: 2.2,
        xp: { common: 10, basic: 15, uncommon: 25, rare: 50, superior: 100, epic: 250 },
        xpTreasure: 1000,
        // Every fish of a rarity caught (each at least once): given once, on the catch that makes it whole.
        sets: {
            common: { coins: 500, packs: { beginner: 1 } },
            basic: { coins: 1000, packs: { advanced: 1 } },
            uncommon: { coins: 2500, packs: { advanced: 1, materials_advanced: 1 } },
            rare: { coins: 5000, packs: { epic: 1, mutated_advanced: 1 } },
            superior: { coins: 15000, packs: { epic: 2, mutated_epic: 1 } },
            epic: { coins: 50000, packs: { mutated_epic: 2, pack_of_packs: 1 } },
        },
        // The leaderboard by the fishing shop (only players signed in with a confirmed email are on it):
        // three tabs, the `top` first of each shown. At each day's change (midnight UTC) whoever is first
        // on a tab gets its prize, by letter.
        board: {
            top: 20,
            prizes: {
                best: { coins: 1000, packs: { mutated_advanced: 1 } },
                most: { coins: 1000, packs: { mutated_advanced: 1 } },
                mastery: { coins: 1000, packs: { mutated_advanced: 1 } },
            },
        },
        xpOther: 10,
        xpBase: 50, xpStep: 25, maxLevel: 50,
        // The River (its own place on the world map): opens at this fishing mastery level (the Lake's level first).
        // Fishing there is the Lake's, with the River's own fish and finds (worth the same); what is its own:
        river: {
            mastery: 30,
            // The fish run: a shoal everybody sees at the same place, moving every `moveMs` to another of the River's
            // run spots (js/data/river.js `runs`). A cast by hand within `r` art pixels of it: mastery XP x`xpPct`%,
            // and its own finds, each one cast in so many, looked at in this order before the cast's own catch:
            // a run creature, an otter (a worker: `otters`), a rod part (one of `parts`, any), Golden Roe (`roeN` of it).
            run: { moveMs: 10 * 60 * 1000, r: 30, xpPct: 150, creatureIn: 1500, otterIn: 500, partIn: 300, roeIn: 100, roeN: 3 },
            parts: { blank: 'Ironwood Blank', reel: 'Silver Reel', line: 'Silk Line', leapure: 'Leaping Lure' },
            // Fisher otters: one works at a time (`slots`), fishing the River with a rod bought for it at the mill (a rod's
            // price), offline too: a catch every `slow` times its rod's autoMs, as the rod by itself catches (no treasure,
            // nothing of the run, no mastery XP), into a basket by the mill that holds `basket`; full, it waits to be emptied.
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
            // The old fisher's hut: each day (UTC) three River fish wanted (`want`: two of one kind of the first rarities,
            // one of the second's); brought, `times` their price in coins, `finds` River finds, `packs`, `xp` mastery XP
            // and player XP: `playerPct` % of what the player's level takes.
            hut: { want: [['common', 'basic'], ['basic', 'uncommon']], times: 4, finds: 2, packs: { advanced: 1 }, xp: 150, playerPct: 5 },
            // The beaver dam: tapped every `everyMs`, a Willow Twig, or one time in `toothIn` a Beaver Tooth.
            dam: { everyMs: 30 * 60 * 1000, toothIn: 20 },
            // The drying shed (the woodcutter's corner in the woods): on a rack, `n` of a wood dries in `ms` into one
            // of the next wood up (`to`). One rack to start; each of `more` adds one, for its cards.
            shed: {
                racks: { start: 1, more: [{ wood_log: 4, willow_twig: 4, iron_ore: 2 }, { hardwood: 3, copper_ore: 2, beaver_tooth: 1 }] },
                dry: {
                    driftwood: { n: 2, to: 'wood_log', ms: 1 * 60 * 60 * 1000 },
                    willow_twig: { n: 3, to: 'wood_log', ms: 1 * 60 * 60 * 1000 },
                    wood_log: { n: 3, to: 'hardwood', ms: 3 * 60 * 60 * 1000 },
                    hardwood: { n: 3, to: 'bog_oak', ms: 6 * 60 * 60 * 1000 },
                },
            },
            // Cooking at the campfire (T.items' dishes): River fish of a rarity, [rarity, how many], and other cards,
            // on a free pan; the dish is ready `ms` later. One pan to start; each of `more` adds one, for its cards.
            // (every dish takes wood for the fire: the wood rarer as the dish is)
            pans: { start: 1, more: [{ iron_ore: 3, cobblestone: 4, hardwood: 2 }, { copper_ore: 3, gold_flake: 2, bog_oak: 2 }] },
            cook: {
                grilled_dace: { fish: ['common', 3], needs: { sticks: 1 }, ms: 5 * 60 * 1000 },
                fish_skewer: { fish: ['basic', 2], needs: { willow_twig: 1 }, ms: 10 * 60 * 1000 },
                herb_trout: { fish: ['uncommon', 1], needs: { watercress: 1, driftwood: 1 }, ms: 15 * 60 * 1000 },
                river_chowder: { fish: ['uncommon', 2], needs: { river_clam: 1, wild_onion: 1, wood_log: 1 }, ms: 15 * 60 * 1000 },
                smoked_fish: { fish: ['rare', 1], needs: { hardwood: 1 }, ms: 30 * 60 * 1000 },
                golden_pie: { fish: ['rare', 1], needs: { gold_flake: 1, wild_berries: 1, hardwood: 1 }, ms: 30 * 60 * 1000 },
                hunters_stew: { fish: ['superior', 1], needs: { mushroom: 1, herbs: 1, bog_oak: 1 }, ms: 60 * 60 * 1000 },
                feast: { fish: ['epic', 1], needs: { naiad_tear: 1, bog_oak: 2 }, ms: 120 * 60 * 1000 },
            },
        },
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
    },

    // Upgrading an equipment or blessing at the Forge (they gain no XP): +1 up to +`max`. Each + adds
    // `pct` of the rolled stat. A try costs coins (`coins` x the + it goes for x its rarity's `rarityTimes`,
    // in steps of five) and one material of the item's element (any material for one that fits every
    // element). It works with a chance from `first` % for +1 down to `last` % for +max, evenly; a Forge
    // Charm adds to it. A try that fails costs what was paid, and the item keeps its +.
    // (charm: the Forge Charm card, used up on an upgrade: its chance + charmPct)
    upgrade: { charm: 'forge_charm', charmPct: 15,
        max: 10, pct: { equipment: 15, blessing: 4 }, first: 100, last: 25,
        coins: 40, rarityTimes: { common: 1, basic: 1.25, uncommon: 1.5, rare: 2, superior: 2.5, event: 2.5 },
    },
    // Letters to the player (the end of an event says what its currency became): the last `keep` are kept.
    letters: { keep: 30 },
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
    forage: {
        respawnMs: 30 * 60 * 1000,
        respawnMinMs: 10 * 60 * 1000,
        onlineMs: 150 * 1000,
        slots: {
            forest: { tree: 30, bush: 30, rock: 30 },
            lake: { tree: 3, bush: 2, rock: 2 },
            river: { tree: 10, bush: 5, rock: 2 },
            outpost: { tree: 2, bush: 2 },
            plaza: { tree: 3 },
        },
        odds: { junk: 50, uncommon: 5, rare: 0.4, epic: 0.08 },
        treasureIn: 1000000,
        water: { junk: 90, uncommon: 9, rare: 0.8, epic: 0.2 },
        geode: { gem: 35, uncommon: 35, junk: 30 },
        gems: ['ruby', 'sapphire', 'emerald', 'amethyst'],
    },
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
    merchants: {
        everyMs: 60 * 60 * 1000,
        chance: 0.6,
        arriveMs: 40 * 60 * 1000,
        stayMs: 20 * 60 * 1000,
        graceMs: 60 * 1000,              // a trade asked for just after it left still goes through
        scenes: { plaza: 3, forest: 4, lake: 3 },        // (not the Outpost: no room there for a cart)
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
    },
    // The casino (js/game/casino.js), in the Plaza. Its games are played with chips: the cashier sells
    // them at `chipCoins` coins each, as many as the player likes ("buy in"), and buys them back at the
    // same price, at most `cashCap` chips a day (UTC) ("cash out"). Every game gives back a little less than is bet, over many rounds (the
    // tests work out how much): the casino takes coins out of the game, it never makes them. The server
    // decides every result with luck of its own, which the page cannot know beforehand.
    //   flip     coin flip: `bet` [least, most]; a win pays `pays` times the bet (rounded down); after a
    //            win the pot can be flipped again, `most` flips in all
    //   slots    three reels alike: each symbol's `weight`; `three` pays when all three show it (an
    //            element: `element`), `stars` by how many stars show, `pair` when the first two reels show
    //            the same element. A pull pays its best line, times the bet.
    //   shell    the gem is under one of three cups: the right one pays `pays` times the bet (rounded down)
    //   wheel    a spin costs `cost` chips, and one a day is free for a player with a confirmed email.
    //            `slices`: the wheel, in order round it, each as likely: chips, or a pack.
    casino: {
        chipCoins: 10,
        cashCap: 1000,
        // the leaderboard upstairs (only players signed in with a confirmed email are on it): each day's
        // first three on each tab when the day changes (midnight UTC) get chips, the first the best pack too
        board: {
            top: 20,
            prizes: [{ chips: 500, packs: { mutated_advanced: 1 } }, { chips: 250 }, { chips: 100 }],
        },
        // the bar upstairs: a drink for chips, just for fun: the player holds it (all see it) for `ms`,
        // bubbles rising from it and a hiccup now and then
        bar: {
            ms: 10 * 60 * 1000,
            drinks: {
                punch: { name: 'Ember Punch', chips: 5 },
                fizz: { name: 'Tide Fizz', chips: 10 },
                mojito: { name: 'Moss Mojito', chips: 15 },
                cream: { name: 'Cloud Cream', chips: 25 },
            },
        },
        flip: { bet: [2, 200], pays: 1.95, most: 5 },
        slots: {
            bet: [1, 100],
            weight: { star: 1, pack: 3, fish: 4, fire: 6, water: 6, earth: 6, air: 6 },
            three: { star: 250, pack: 50, fish: 25 }, element: 10,
            stars: [0, 2, 15, 250],
            pair: 3,
        },
        shell: { bet: [1, 200], pays: 2.85 },
        // upstairs: bigger bets, games that take a choice
        roulette: { bet: [5, 200], spots: 20 },                                 // one zero, as for real: every bet 97.3%; a spin's chips on at most 20 places
        twentyOne: { bet: [5, 200], win: 2, natural: 2.2, stands: 17 },          // the best play gets back 96.6%
        hilo: { bet: [5, 200], keep: 0.95, most: 5, cap: 20 },                   // each right guess pays its chance less 5%
        dice: { bet: [5, 200], beat: 2.15, doubles: 5.5 },                       // 95.4% and 91.7%
        duel: { bet: [5, 200], pays: 1.9 },                                      // an even chance: 95%
        wheel: {
            times: [1, 2, 5],              // a spin bet once, twice or five times over: its cost and its prize alike
            cost: 50,
            slices: [
                { chips: 10 }, { pack: 'materials' }, { chips: 25 }, { chips: 10 }, { pack: 'materials_advanced' }, { chips: 10 },
                { chips: 250 }, { chips: 10 }, { pack: 'materials' }, { chips: 25 }, { chips: 10 }, { chips: 100 },
                { chips: 10 }, { pack: 'materials' }, { chips: 25 }, { pack: 'mutated_advanced' }, { chips: 10 }, { pack: 'materials' },
                { chips: 25 }, { chips: 50 }, { chips: 10 }, { pack: 'materials_advanced' }, { chips: 25 }, { pack: 'materials' },
            ],
        },
    },
    // The advent calendar, open while the season is winter: each of the first `days` days of `month` has
    // a door, which can be opened on its day or any later day of the calendar. It holds one of `packs`:
    // in how many doors of a hundred each pack is: every pack of creatures as likely (the user's wish,
    // 2026-12-10). The calendar does not show them.
    advent: {
        month: 12,
        days: 24,
        packs: { starter: 12.5, beginner: 12.5, advanced: 12.5, epic: 12.5, mutated: 12.5, mutated_beginner: 12.5, mutated_advanced: 12.5, mutated_epic: 12.5 },
    },

    stage: {
        start: 0.88,         // stage 1 is a little weaker than fresh cards: a new squad has no equipment yet
        growA: 0.118,         // enemy stats at stage n = fresh cards * (start + growA * (n - 1) ^ growPow)
        growPow: 1.25,
        areaSize: 5,         // stages per element block; the last one of a block is the boss
        // A boss stage is one Elder alone against the squad. It is worth three creatures: it acts after
        // each of the squad's turns, and has several creatures' health.
        bossTurns: 3,
        bossHealthPct: 210,
        bossDamagePct: 75,
        dailyPct: 95,        // Daily Hunt strength relative to your next stage
    },

    // The Farm runs all the time once it is started, on screen or away, one Auto fight straight after
    // another. A fight takes `pauseMs` plus `actionMs` for every move made in it, so a squad that wins
    // quickly farms faster.
    farm: {
        actionMs: 1100,
        pauseMs: 2000,
        capMs: 8 * 3600 * 1000, // most away time one absence counts
        sample: 24,          // a long absence is settled by really fighting this many and scaling up
        xpBase: 15,          // XP per Farm win = xpBase + xpPerStage * stage, rounded
        xpPerStage: 1,       // a whole number, so that every stage gives more than the one before it
        coinBase: 60,        // coins per hour of won fights = coinBase + coinMul * stage ^ coinPow
        coinMul: 2.4,        // (both doubled in 0.18.1: twice the coins at every stage)
        coinPow: 1.1,
    },

    clock: {
        minGapMs: 30 * 1000, // a gap this long means the game was away
        maxTickMs: 5 * 1000, // most open time one tick may count
        reportMs: 10 * 60 * 1000, // an absence this long gets a "while you were away" summary
    },

    // Expeditions: send creatures that are not in the squad; each brings back one equipment or blessing
    // of its own element. rarePct scales the odds of anything rarer than Common.
    expedition: {
        slots: 2,            // expeditions out at the same time
        maxCards: 3,         // creatures per expedition
        tiers: [
            { id: 'short', name: 'Short Trip', ms: 30 * 60 * 1000, rarePct: 50 },
            { id: 'long', name: 'Long Trek', ms: 2 * 3600 * 1000, rarePct: 100 },
            { id: 'far', name: 'Far Journey', ms: 8 * 3600 * 1000, rarePct: 250 },
        ],
    },

    // The Forest (js/game/forest.js): a place of the world where wild creatures stand, one in each of its
    // spots, shared by every player. The player brings one creature and fights a wild one 1 against 1, on
    // Auto, where it stands. Whoever fights a creature takes it, won or lost: it is gone for everybody, and
    // `respawnMs` later a new one stands in its spot. Rings, from the edge in: `spots` spots each, wild
    // creatures of a level from `levels` and a tier by `tiers` (weights).
    // Loot for a win: coins = coinBase + coinPerLevel * level; the material of the creature's element at
    // a chance in %, and a pack at a chance in %, both by how the two creatures' levels stand: `pct` when
    // the player's creature is no higher than the wild one, `perLevel` less for each level it is above
    // it, never below `min`. An even fight pays best; picking on smaller ones pays little. Which pack: the first of
    // `packs` whose `below` the creature's level is under.
    // Card XP for the creature brought: `xpWins` Farm wins of the stage as strong as the wild creature.
    forest: {
        respawnMs: 5 * 60 * 1000,
        rings: [
            { spots: 14, levels: [1, 12], tiers: { common: 60, basic: 40 } },
            { spots: 10, levels: [12, 25], tiers: { uncommon: 60, rare: 40 } },
            { spots: 6, levels: [25, 40], tiers: { rare: 55, superior: 45 } },
        ],
        coinBase: 3,
        coinPerLevel: 0.5,
        junk: { pct: 40, perLevel: 2, min: 4 },
        pack: { pct: 6, perLevel: 0.3, min: 0.5 },
        charm: { pct: 8, perLevel: 0.4, min: 1 },          // a Forge Charm card (T.upgrade.charm), by the same level gap
        packs: [{ below: 12, pack: 'starter' }, { below: 25, pack: 'beginner' }, { below: Infinity, pack: 'advanced' }],
        xpWins: 3,
        // The boss: one appears in the middle for `ms`; the next comes `gapMs` after it went, and every
        // Forest win of anybody takes `cutMs` off that wait, down to `minGapMs`. The server keeps the last
        // boss and the time cut since (js/game/forest.js, bossTurn). It is an Elder of a tier from `tiers`, of level `level`, with its health
        // and damage times healthPct / damagePct on top of an Elder's. Players join it, `party` at most;
        // the fight starts when the party is full, or `waitMs` after the second joined. One alone cannot
        // start it. A win gives every one of them `pack` (`rarerPct` in a hundred: `rarer` instead),
        // `coins`, `junk` materials of any element and the XP of a Daily Hunt of `level`'s stage.
        boss: {
            ms: 30 * 60 * 1000,
            gapMs: 40 * 60 * 1000,
            minGapMs: 10 * 60 * 1000,
            cutMs: 15 * 1000,
            level: 40,
            tiers: { rare: 40, superior: 60 },
            healthPct: 100,      // with 80: one grown Rare or Superior alone wins about 1 in 100, two 1 in 4, three 3 in 4
            damagePct: 80,
            party: 3,
            waitMs: 60 * 1000,
            // A party still gathering when the boss's time is up fights it then (the boss does not leave anyone
            // waiting). After its end the boss is still told about for `lingerMs`, so that last fight is played;
            // a won fight whose loot nobody took `payMs` after it started is paid by the server, with a letter.
            lingerMs: 2 * 60 * 1000,
            payMs: 3 * 60 * 1000,
            pack: 'advanced',
            rarer: 'mutated_advanced',
            rarerPct: 25,
            coins: 150,
            junk: 2,
        },
    },

    // The player's own level (js/game/player.js). Every fight won gives player XP, times the stage's
    // number: `farmWin` for a win on the Farm, `handWin` for a beaten stage won again by hand, `newStage`
    // for a stage beaten for the first time (`bossTimes` that for a boss) and `daily` for the day's first
    // Daily Hunt win (times the player's next stage). The Farm wins some 4,000 fights a day, so one new
    // stage is worth a few hours of it, and an hour of fighting by hand about a day of it.
    // XP from level L to L+1 = xpBase * L ^ xpPow, rounded to a whole number of xpStep.
    // `unlocks`: what opens at which level. A place of the world (by its id) cannot be walked into
    // before; a pack (by its id) cannot be bought before, though one that was won or given can be
    // opened.
    player: {
        xpBase: 2500,
        xpStep: 50,
        xpPow: 1.4,
        farmWin: 1,
        handWin: 20,
        newStage: 1000,
        bossTimes: 2,
        daily: 1500,
        unlocks: { beginner: 4, forest: 5, advanced: 10, lake: 10, market: 10, forge: 15, casino: 20, epic: 20, nightshop: 20 },
    },

    // Feeding a card gives the XP it already had, plus bonusXp, plus what `farmWins` Farm wins on your
    // highest stage would pay. So a spare card is always worth a fight's XP, however far you are.
    feed: { bonusXp: 100, farmWins: 6 },

    // What other players see of you in the outpost. `looks` are the cloak colours there are pictures
    // for (tools/art/world.py draws them). A player who has not chosen a name is one of `words` and a
    // number, made from the game's seed.
    profile: {
        nameMin: 2,
        nameMax: 14,
        looks: ['teal', 'red', 'blue', 'green', 'purple', 'gold'],
        auraMs: 60 * 60 * 1000,         // a player who found a treasure is in a fire of gold this long (it can be turned off)
        words: ['Fox', 'Otter', 'Boar', 'Hawk', 'Owl', 'Crab', 'Frog', 'Mole', 'Badger', 'Pike', 'Moth', 'Toad', 'Bat', 'Swift', 'Beetle', 'Turtle'],
    },

    battle: {
        fatigueFrom: 12,     // from this round on, all damage rises each round so no battle can stall
        fatiguePct: 15,
        maxRounds: 40,
    },

    // The rarity ladder, the most common first. Common, Basic, Uncommon and Rare have cards; `junk` is the
    // crafting materials (shown as "Material"); Superior comes from the Advanced Pack only; Event is what
    // an event gives, each event's cards as strong as that event makes them; the rest are ready for later.
    //   valuePct  what a card's value is multiplied by
    //   weight    how often an expedition brings that rarity back, against the others (0: never; packs
    //             have odds of their own, see `packs`)
    // colors: top = value/level/serial strip, bar = name bar, text = text panel, tag = rarity plate.
    rarities: [
        R('junk', 'Material', 60, 0, { top: '#c9b8a0', bar: '#b08a6a', tag: '#b08a6a', text: '#2a2018' }),
        R('worn', 'Worn', 90, 0, { top: '#d8dce4', bar: '#aab0bb', tag: '#aab0bb' }),
        R('common', 'Common', 100, 100, { top: '#e6e9f0', bar: '#c9ced8', tag: '#c9ced8' }),
        R('basic', 'Basic', 110, 70, { top: '#fff6d2', bar: '#e6cf80', tag: '#e6cf80' }),
        R('uncommon', 'Uncommon', 120, 50, { top: '#e8ffe8', bar: '#8ae89a', tag: '#8ae89a' }),
        R('rare', 'Rare', 130, 36, { top: '#fff1c8', bar: '#86c0ff', tag: '#86c0ff' }),
        R('superior', 'Superior', 140, 28, { top: '#fff0dc', bar: '#ffb066', tag: '#ffb066' }),
        R('exotic', 'Exotic', 150, 22, { top: '#e8fffa', bar: '#7ff0e0', tag: '#7ff0e0' }),
        R('epic', 'Epic', 175, 13, { top: '#f4dcff', bar: '#e0a8ff', tag: '#e0a8ff' }),
        R('heroic', 'Heroic', 200, 8, { top: '#fff1c8', topShadow: '#5a0812', bar: '#ff9a8a', tag: '#ff9a8a' }),
        R('elite', 'Elite', 230, 5, { top: '#f2f6ff', bar: '#c8d0e0', tag: '#e6ecf8' }),
        R('legendary', 'Legendary', 270, 3, { top: '#1a1020', topShadow: 'none', bar: '#ffd24a', tag: '#ffd24a' }),
        R('mythic', 'Mythic', 320, 1.8, { top: '#ffd76b', topShadow: '#14040a', bar: '#ff8a8a', tag: '#ff6a7a', text: '#2a060c' }),
        R('ancient', 'Ancient', 380, 1.1, { top: '#0c1614', topShadow: 'none', bar: '#7dffc8', tag: '#7dffc8', text: '#16241f' }),
        R('divine', 'Divine', 450, 0.7, { top: '#5a3e0a', topShadow: 'none', bar: '#fff6d8', tag: '#7a5a12', text: '#3a2a08' }),
        R('celestial', 'Celestial', 530, 0.4, { top: '#e8f6ff', topShadow: '#05071a', bar: '#9fd8ff', tag: '#9fd8ff', text: '#0a0f2a' }),
        R('transcendent', 'Transcendent', 630, 0.25, { top: '#3a3a6a', topShadow: 'none', bar: '#ffffff', tag: '#5a5aa8', text: '#2a2a50' }),
        R('godly', 'Godly', 750, 0.15, { top: '#3a2408', topShadow: 'none', bar: '#ffe07a', tag: '#ffe07a', text: '#3a2408' }),
        R('unique', 'Unique', 400, 0, { top: '#2a1810', topShadow: 'none', bar: '#ffc08a', tag: '#ffc08a', text: '#2a1810' }),
        R('secret', 'Secret', 300, 0, { top: '#c8c8d8', bar: '#b56bff', tag: '#c9a0ff', text: '#c8c8d8' }),
        R('limited', 'Limited', 250, 0, { top: '#f0f4ff', bar: '#c8d0e8', tag: '#e6ecf8' }),
        R('event', 'Event', 200, 0, { top: '#2a1040', topShadow: 'none', bar: '#ff8ad0', tag: '#ff8ad0' }),
        R('cursed', 'Cursed', 220, 0, { top: '#d8c8f0', bar: '#7dff5a', tag: '#7dff5a', text: '#140a22' }),
        R('corrupted', 'Corrupted', 240, 0, { top: '#ffd8d8', bar: '#ff5a6a', tag: '#ff5a6a', text: '#1a0508' }),
        R('prismatic', 'Prismatic', 350, 0, { top: '#ffffff', bar: '#ffffff', tag: '#ffffff' }),
        // treasures fished up from the Lake (their frame is a first look, still to be decided)
        R('treasure', 'Treasure', 500, 0, { top: '#0a2224', topShadow: '#ffe9a0', bar: '#ffd24a', tag: '#ffd24a', text: '#0a2224' }),
    ],
};

export const RARITY = Object.fromEntries(T.rarities.map((r, order) => [r.id, { ...r, order }]));

/** 150, 100 or 75: how hard `attacker` hits `defender`. */
export function elementPct(attacker, defender) {
    if (T.beats[attacker] === defender) return T.strongPct;
    if (T.beats[defender] === attacker) return T.weakPct;
    return 100;
}
