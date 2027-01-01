// Every number that shapes the game lives here: economy, curves, battle maths and the rarity table.
// Change a value, reload, and the game follows. Nothing in a save depends on these numbers, because
// levels, stats and card values are worked out from XP and rolled stats each time they are needed.
//
// Shape rule: costs and difficulty follow power curves (between a straight line and doubling), so the
// game slows down as you climb but never stops.

// Each feature's numbers are in a file of their own (js/data/tuning/), so that features built side by side
// change different files: a new feature adds its file, one line here and its key in T.
import { fishing } from './tuning/fishing.js';
import { dishes } from './tuning/river.js';
import { trade, market } from './tuning/market.js';
import { swap } from './tuning/swap.js';
import { night } from './tuning/night.js';
import { event, advent, present } from './tuning/event.js';
import { forage } from './tuning/forage.js';
import { merchants } from './tuning/merchants.js';
import { casino } from './tuning/casino.js';
import { clothes } from './tuning/clothes.js';
import { pets } from './tuning/pets.js';
import { smithy } from './tuning/smithy.js';
import { magic } from './tuning/magic.js';
import { deep } from './tuning/deep.js';
import { prizes } from './tuning/prizes.js';
import { museum } from './tuning/museum.js';
import { jeweler } from './tuning/jeweler.js';
import { forest } from './tuning/forest.js';
import { mining } from './tuning/mining.js';
import { pickaxes } from './tuning/pickaxes.js';
import { recipes } from './tuning/forge.js';
import { book } from './tuning/book.js';
import { town } from './tuning/town.js';
import { bingo } from './tuning/bingo.js';
import { shop } from './tuning/shop.js';
import { giant } from './tuning/giant.js';
import { lend } from './tuning/lend.js';
import { luck, luckyPack } from './tuning/luck.js';
import { boardPacks } from './tuning/boardpacks.js';
import { playerTrack } from './tuning/level.js';
import { boots } from './tuning/boots.js';
import { relics } from './tuning/relics.js';
import { fortune } from './tuning/fortune.js';
import { giantRelics } from './tuning/giantrelics.js';
import { folk } from './tuning/folk.js';
import { bonus } from './tuning/bonus.js';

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
    seenMax: 300,                      // how many opened places a save keeps (there are fewer than that: tests/world.test.js)
    trade,
    market,
    swap,                              // the post box: gifts and swaps between friends (js/data/tuning/swap.js)
    attach: { matchPct: 150 },         // bonus when an attachment's element matches its creature
    recipes,                           // what the Forge makes (js/data/tuning/forge.js)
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
        // found materials only, of the better tiers (`wildOnly`: none of the elements' nor the Forge Charm); the travelling
        // merchants' only (`given`: no leaderboard prize has it) (the owner's pick 2026-12-28, B31)
        materials_epic: { name: 'Epic Materials Pack', price: null, wild: true, wildOnly: true, given: 'merchants', holds: { material: 3 }, odds: { uncommon: 45, rare: 40, epic: 15 } },
        // `contains: 'pack'`: it holds no cards but one other pack, each of them as likely (js/game/packs.js)
        pack_of_packs: { name: 'Pack of Packs', price: null, contains: 'pack', holds: {}, odds: {} },
        // given by Luck levels only (js/data/tuning/luck.js): `holds.any`, cards of any kind, each by `any`'s weights
        lucky: luckyPack,
        // the fishing and mining packs, low and mid (js/data/tuning/boardpacks.js: `holds.fish`, `cards`, `many`, `board`, `rank`)
        ...boardPacks,
    },
    // A pack that has an `up` turns into that pack as it is opened, in so many of a hundred: its cards are the better one's
    packUpPct: 1,
    // The Shop at the outpost: its packs, each up to so many a week, and the day's deal (js/data/tuning/shop.js)
    shop,
    // A variation of a card: the same design with stronger stats and a look of its own. `statPct` is
    // what its stats count, in percent of a plain card's. Only a Mutated Pack holds them.
    mutations: {
        gold: { name: 'Golden', statPct: 125 },
        rainbow: { name: 'Rainbow', statPct: 150 },
    },
    // Packs won by playing: a new Trail stage, a boss stage, the Daily Hunt (`pack`).
    // A new stage's pack gets better every `every` stages: the first of `trail` for stages 1 to `every`, the next for
    // the `every` after them, and so on; the last one from there on: five stages of a pack, then five of its mutated one.
    // A boss stage gives one `bossExtra` on top.
    // `dailyByLevel`: the pack the day's first Daily Hunt win gives (`daily` of them), by the player's level at the win:
    // [level from, pack], highest first, the first one reached counts. (The levels 10, 20, 30 were Claude's choice,
    // 2026-12-24; the user asked for "the best pack the player level allows".)
    // `dailyBonus`: in `pct` wins of a hundred it is that pack's mutated one in its place (the pack whose `of` is it).
    rewards: { pack: 'starter', trail: ['starter', 'mutated', 'beginner', 'mutated_beginner', 'advanced', 'mutated_advanced', 'epic', 'mutated_epic'], every: 5, stage: 1, boss: 2, bossExtra: 'pack_of_packs', daily: 1, dailyByLevel: [[30, 'epic'], [20, 'advanced'], [10, 'beginner'], [0, 'starter']], dailyBonus: { pct: 50 } },

    start: { coins: 150, packs: { starter: 1 } },
    // The seasons, by the date (UTC, the same for everyone; js/game/season.js): winter from `from` to
    // `to` ([month, day], both days in), every year. Out of them the season is 'normal'. In winter the
    // Outpost, the Plaza, the Forest and the world map are under snow, the Plaza's fountain is a
    // Christmas tree (the advent calendar), and the winter event is on.
    seasons: { winter: { from: [11, 23], to: [1, 18] } },

    night,
    event,
    // Things that are used up (js/game/event.js). `cocoa` gives a creature `levels` whole levels at once (`farmWins`: the XP of that many Farm wins)
    // on the player's highest stage. A boost lasts `ms` from when it is used (used again: `ms` more), and
    // counts in every fight the player's cards have meanwhile, the Farm included: `dmgPct` more damage,
    // `coinPct` more coins, `xpPct` more XP (the cards' and the player's own). A `relic` is not used up:
    // it is kept for good, one at most, and does its work by itself (the Gift Compass points the way to
    // the nearest gift, js/ui/gifts.js).
    items: {
        cocoa: { name: 'Hot Cocoa', rarity: 'basic', levels: 2 },
        fury: { name: 'Fury', rarity: 'uncommon', ms: 30 * 60 * 1000, dmgPct: 20 },
        luck: { name: 'Lucky Charm', rarity: 'uncommon', ms: 30 * 60 * 1000, coinPct: 100 },
        study: { name: 'Study Lamp', rarity: 'uncommon', ms: 30 * 60 * 1000, xpPct: 100 },
        compass: { name: 'Gift Compass', rarity: 'event', relic: true },
        ...dishes,
    },
    fishing,

    // Upgrading an equipment or blessing at the Forge (they gain no XP): +1 up to +`max`. Each + adds
    // `pct` of the rolled stat. A try costs coins (`coins` x the + it goes for x its rarity's `rarityTimes`,
    // in steps of five) and one material of the item's element (any material for one that fits every
    // element). It works with a chance from `first` % for +1 down to `last` % for +max, evenly; a Forge
    // Charm adds to it. A try that fails costs what was paid, and the item keeps its +. That is at the
    // blacksmith's anvil; at the Forge (open sooner) a try for +2 and up has `forgeLess` points less, never
    // under `forgeLeast` (+1 always works). A rarer item is harder: a try for +2 and up has `rarityLess` points less
    // by its rarity (at the anvil, and so at the Forge too), never under `forgeLeast`.
    // (charm: the Forge Charm card, used up on an upgrade: its chance + charmPct)
    upgrade: { charm: 'forge_charm', charmPct: 15, forgeLess: 15, forgeLeast: 5,
        rarityLess: { common: 0, basic: 3, uncommon: 6, rare: 9, superior: 12, event: 12 },
        max: 10, pct: { equipment: 15, blessing: 4 }, first: 100, last: 25,
        // at the blacksmith's anvil, a try that works goes up two in so many of a hundred (never past `max`)
        twoPct: 10,
        coins: 40, rarityTimes: { common: 1, basic: 1.25, uncommon: 1.5, rare: 2, superior: 2.5, event: 2.5 },
    },
    // Letters to the player (the end of an event says what its currency became): the last `keep` are kept.
    letters: { keep: 30 },
    forage,
    mining,
    pickaxes,
    boots,                  // (the Swift Boots: a treasure card from the mine's chests, js/data/tuning/boots.js)
    relics,                 // (the deep floors' relics: treasure cards from their chests, js/data/tuning/relics.js)
    fortune,                // (the Fortune Stone and its shards: js/data/tuning/fortune.js)
    merchants,
    casino,
    clothes,
    pets,
    smithy,
    jeweler,
    magic,
    deep,
    prizes,
    museum,
    town,
    bingo,
    folk,
    bonus,
    advent,
    present,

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
    },

    // Expeditions: send creatures that are not in the squad; each brings back one equipment or blessing
    // of its own element. rarePct scales the odds of anything rarer than Common.
    expedition: {
        slots: 2,            // expeditions out at the same time
        maxCards: 3,         // creatures per expedition
        loadouts: 3,         // groups of creatures kept for expeditions (the Squad tab), sent with one press
        // A creature's luck: these points for its rarity, plus its level. Its item's odds of each rarity k steps above
        // Common are multiplied by (1 + luck / per) ^ k: an Epic at level 45 (luck 90) brings Rare about 5x as often.
        luck: { rarity: { common: 0, basic: 5, uncommon: 10, rare: 20, superior: 30, epic: 45, event: 30 }, per: 50 },
        tiers: [
            { id: 'short', name: 'Short Expedition', ms: 30 * 60 * 1000, rarePct: 50 },
            { id: 'long', name: 'Long Trek', ms: 2 * 3600 * 1000, rarePct: 100 },
            { id: 'far', name: 'Far Journey', ms: 8 * 3600 * 1000, rarePct: 250 },
        ],
    },

    forest,
    book,
    giant,
    giantRelics,                       // (the relics the Giant drops as it falls: js/data/tuning/giantrelics.js)
    lend,                              // helpers lent to friends for the Cave (js/data/tuning/lend.js)
    luck,

    // The player's own level (js/game/player.js). Every fight won gives player XP, times the stage's
    // number: `farmWin` for a win on the Farm, `handWin` for a beaten stage won again by hand, `newStage`
    // for a stage beaten for the first time (`bossTimes` that for a boss) and `daily` for the day's first
    // Daily Hunt win (times the player's next stage). The Farm wins some 4,000 fights a day, so one new
    // stage is worth a few hours of it, and an hour of fighting by hand about a day of it.
    // XP from level L to L+1 = xpBase * L ^ xpPow, rounded to a whole number of xpStep.
    // `unlocks`: what opens at which level. A place of the world (by its id) cannot be walked into
    // before. (No pack waits for a level here: any pack won or given opens. The Shop sells its better packs from
    // levels of its own: T.shop.from.) (`swap`, the post box, opens with the Market: keep the two the same, tests/swap.test.js)
    // Since 0.48.27 every level from 2 to 20 opens one part of the game (the owner's B37 pick, 2026-12-28): `trips` the
    // Expeditions, `hunt` the Daily Hunt, `town` the town's projects (and its town hall), `hollow` Giant's Hollow and its
    // Giant, `merchants` the travelling merchants. A save from before keeps what the levels opened for it then
    // (js/game/player.js keptOf: save.player.kept).
    player: {
        xpBase: 2500,
        xpStep: 50,
        xpPow: 1.4,
        farmWin: 1,
        handWin: 20,
        newStage: 1000,
        bossTimes: 2,
        daily: 1500,
        unlocks: { trips: 2, hunt: 3, town: 4, forest: 5, clothes: 6, forge: 7, petshop: 8, magic: 9, lake: 10, advent: 10, market: 11, swap: 11, smithy: 12, museum: 13,
            jeweler: 14, deep: 15, mountains: 16, hollow: 17, merchants: 18, nightshop: 19, casino: 20 },
        // Player XP for the other levels and for orders (B37, 0.48.28: the owner's ask; the numbers mine): every level of
        // fishing, Mining or Luck reached gives `levelUps` % of what the player's own level takes; every order filled
        // (the mine's board, the fisher's board at the River) `orderPct` % (js/game/levelups.js). (Fishing's levels are
        // few and quick: an hour of it about as much as an hour of mining, a third to half of the Forest's.) Fishing's
        // 4 since 0.48.67 (1 till then): its levels take 4 times the XP since 0.48.64 (B35), so an hour of fishing pays
        // the player XP it did (the owner, 2027-01-01, "yea"; rule 16).
        levelUps: { fishing: 4, mining: 4, luck: 3 },
        orderPct: 4,
        // `track`: what reaching a level after 20 gives, once (js/data/tuning/level.js)
        track: playerTrack,
    },

    // Feeding a card gives the XP it already had, plus bonusXp, plus what `farmWins` Farm wins on your
    // highest stage would pay, plus `rarityXp` for its rarity. So a spare card is always worth a fight's XP,
    // however far you are, and a rare one with no XP yet is still worth a good deal.
    feed: { bonusXp: 100, farmWins: 6, rarityXp: { common: 100, basic: 200, uncommon: 400, rare: 800, superior: 1600, epic: 3200, event: 1600 } },

    // What other players see of you (a look's hair and colours: js/data/looks.js). A player who has not
    // chosen a name is one of `words` and a number, made from the game's seed.
    profile: {
        nameMin: 2,
        nameMax: 14,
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
        R('event', 'Event', 200, 0, { top: '#ffd6ee', bar: '#ff8ad0', tag: '#ff8ad0' }),          // (top: light on the frame's dark plum strip)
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
