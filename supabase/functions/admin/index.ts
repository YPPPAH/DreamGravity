// @ts-nocheck
// Built by tools/build-server.mjs from server/admin-edge.js. Do not edit: change the sources and build again.
// sources: {"sha256":"497afa0137e35639d00643b34f8dcff41e7c9adc08e5ee49376646c61928f127","files":["js/data/cards.js","js/data/features.js","js/data/looks.js","js/data/pets.js","js/data/townbuilt.js","js/data/tuning.js","js/data/tuning/bingo.js","js/data/tuning/boardpacks.js","js/data/tuning/bonus.js","js/data/tuning/book.js","js/data/tuning/boots.js","js/data/tuning/casino.js","js/data/tuning/clothes.js","js/data/tuning/deep.js","js/data/tuning/event.js","js/data/tuning/fishing.js","js/data/tuning/folk.js","js/data/tuning/forage.js","js/data/tuning/forest.js","js/data/tuning/forge.js","js/data/tuning/fortune.js","js/data/tuning/giant.js","js/data/tuning/giantrelics.js","js/data/tuning/jeweler.js","js/data/tuning/lend.js","js/data/tuning/level.js","js/data/tuning/luck.js","js/data/tuning/magic.js","js/data/tuning/market.js","js/data/tuning/merchants.js","js/data/tuning/mining.js","js/data/tuning/museum.js","js/data/tuning/night.js","js/data/tuning/pets.js","js/data/tuning/pickaxes.js","js/data/tuning/prizes.js","js/data/tuning/relics.js","js/data/tuning/river.js","js/data/tuning/shop.js","js/data/tuning/smithy.js","js/data/tuning/swap.js","js/data/tuning/town.js","js/game/cardrows.js","js/game/cards.js","js/game/feedback.js","js/game/giantrelics.js","js/game/pets.js","js/game/player.js","js/game/polls.js","js/game/profile.js","js/game/rng.js","js/game/townbuilt.js","server/admin-edge.js","server/admin.js","server/auth.js"]}
// server/admin-edge.js
import { createClient } from "npm:@supabase/supabase-js@2";

// js/data/tuning/river.js
var river = {
  // Every River fish of a rarity caught: given once, on the catch that makes it whole (the Lake's: T.fishing.sets)
  sets: {
    common: { coins: 500, packs: { beginner: 1 } },
    basic: { coins: 1e3, packs: { advanced: 1 } },
    uncommon: { coins: 2500, packs: { advanced: 1, materials_advanced: 1 } },
    rare: { coins: 5e3, packs: { epic: 1, mutated_advanced: 1 } },
    superior: { coins: 15e3, packs: { epic: 2, mutated_epic: 1 } },
    epic: { coins: 5e4, packs: { mutated_epic: 2, pack_of_packs: 1 } },
    heroic: { coins: 12e4, packs: { mutated_epic: 3, pack_of_packs: 2 } }
    // (2026-12-30: mine)
  },
  mastery: 30,
  // The fish run: a shoal everybody sees at the same place, moving every `moveMs` to another of the River's
  // run spots (js/data/river.js `runs`). A cast by hand within `r` art pixels of it: fishing XP x`xpPct`%,
  // and its own finds, each one cast in so many, looked at in this order before the cast's own catch:
  // a run creature, an otter (a worker: `otters`), a rod part (one of the next rod's to build, any: its `partIn`, or this
  // one's), Golden Roe (`roeN` of it).
  run: { moveMs: 10 * 60 * 1e3, r: 30, xpPct: 150, creatureIn: 1500, otterIn: 500, partIn: 300, roeIn: 100, roeN: 3 },
  // Every rod part, by its name (which rod takes which: T.fishing.rods[...].parts). The Leaping Salmon Rod's four; the
  // Stormcaller Rod's three and the Leviathan Rod's three (2027-01-01, the owner's "R16-8 build").
  parts: {
    blank: "Ironwood Blank",
    reel: "Silver Reel",
    line: "Silk Line",
    leapure: "Leaping Lure",
    storm_blank: "Storm Blank",
    thunder_reel: "Thunder Reel",
    lightning_line: "Lightning Line",
    abyss_blank: "Abyss Blank",
    deep_reel: "Deep Reel",
    kraken_line: "Kraken Line"
  },
  // Fisher otters: one works at a time (`slots`), fishing the River with a rod bought for it at the mill (a rod's
  // price), offline too: a catch every `slow` times its rod's autoMs, as the rod by itself catches (no treasure,
  // nothing of the run, no fishing XP), into a basket by the mill that holds `basket`; full, it waits to be emptied.
  // `weight`: how often a hooked otter is of that rarity; `skins`: the looks of the rarity. `keep`: otters held at most.
  otters: {
    slots: 1,
    keep: 20,
    moveMs: [45e3, 9e4],
    // (only the look) how long an otter fishes at a spot before walking to another
    common: { weight: 50, slow: 4, basket: 20, skins: ["brown", "sandy"] },
    basic: { weight: 28, slow: 3.6, basket: 30, skins: ["grey", "dark"] },
    uncommon: { weight: 14, slow: 3.2, basket: 40, skins: ["spotted", "straw_hat"] },
    rare: { weight: 6, slow: 2.8, basket: 50, skins: ["albino", "fisher_cap"] },
    superior: { weight: 2, slow: 2.5, basket: 60, skins: ["golden", "river_spirit"] }
  },
  skins: { brown: "Brown", sandy: "Sandy", grey: "Grey", dark: "Dark", spotted: "Spotted", straw_hat: "Straw Hat", albino: "Albino", fisher_cap: "Fisher Cap", golden: "Golden", river_spirit: "River Spirit" },
  // A message in a bottle drifts by at most every `everyMs` (each player their own): a note with `bait` of one of
  // `baitOf`, or `coins`; one in `pieceIn` a map piece, one in `packIn` the `pack`. `pieces` pieces make a Treasure
  // Map: it marks one of the dig spots in the woods (js/data/river.js `digs`), and digging there gives the `chest`.
  bottle: { everyMs: 15 * 60 * 1e3, coins: [20, 80], bait: [2, 5], baitOf: ["worms", "corn", "shrimp"], pieceIn: 20, packIn: 100, pack: "mutated_advanced" },
  map: { pieces: 4, chest: { packs: { advanced: 1 }, coins: [2e3, 5e3], findIn: 4 } },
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
    count: 3,
    catchPct: 40,
    reroll: 200,
    grow: 0.05,
    bring: { kinds: [["common", "basic"], ["basic", "uncommon"]], n: { common: 30, basic: 20, uncommon: 10 }, times: 1, xp: 0.4 },
    catch: { kinds: [["common", "basic", "uncommon"]], n: { common: 3, basic: 2, uncommon: 1 }, times: 15, xp: 6 },
    pack: { advanced: 20, mutated_advanced: 5 }
  },
  // The beaver dam: tapped every `everyMs`, a Willow Twig, or one time in `toothIn` a Beaver Tooth.
  dam: { everyMs: 30 * 60 * 1e3, toothIn: 20 },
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
      bark: { n: 5, to: "wood_log", up: 0 },
      willow_twig: { n: 5, to: "wood_log", up: 0 },
      log_fine: { from: "wood_log", n: 3, to: "finewood", up: 0 },
      wood_log: { n: 3, to: "hardwood", up: 1 },
      finewood: { n: 3, to: "bog_oak", up: 2 }
    }
  },
  // Cooking at the campfire (T.items' dishes): River fish of a rarity, [rarity, how many], and other cards,
  // cooked at once, up to `cookMost` at one go. A dish is cooked once the campfire has been upgraded `up` times
  // (`cookUps`, for their cards). (every dish takes wood for the fire: the wood rarer as the dish is; one wood lower
  // since 0.48.25, Finewood in place of Hardwood and Hardwood in place of Bog Oak: the owner's pick)
  cookMost: 99,
  cookUps: [{ caddis_case: 10, smooth_pebble: 10, hardwood: 2 }, { river_agate: 3, kingfisher_feather: 3, gold_flake: 2, bog_oak: 2 }],
  cook: {
    grilled_dace: { fish: ["common", 3], needs: { sticks: 1 }, up: 0 },
    fish_skewer: { fish: ["basic", 8], needs: { willow_twig: 2 }, up: 1 },
    herb_trout: { fish: ["uncommon", 1], needs: { watercress: 1, caddis_case: 1, wood_log: 1 }, up: 1 },
    river_chowder: { fish: ["uncommon", 2], needs: { river_clam: 1, wild_onion: 1, wood_log: 1 }, up: 1 },
    smoked_fish: { fish: ["rare", 1], needs: { finewood: 1 }, up: 1 },
    golden_pie: { fish: ["rare", 1], needs: { gold_flake: 1, wild_berries: 1, finewood: 1 }, up: 1 },
    grand_skewer: { fish: ["uncommon", 10], needs: { willow_twig: 4, hardwood: 1 }, up: 2 },
    hunters_stew: { fish: ["superior", 1], needs: { mushroom: 1, herbs: 1, hardwood: 1 }, up: 2 },
    feast: { fish: ["epic", 1], needs: { naiad_tear: 1, hardwood: 2 }, up: 2 }
  }
};
var dishes = {
  grilled_dace: { name: "Grilled Dace", rarity: "common", dish: true, ms: 30 * 60 * 1e3, fishXpPct: 10 },
  // more fishing XP
  fish_skewer: { name: "Fish Skewer", rarity: "basic", dish: true, levels: 1 },
  // a creature's XP, at once
  grand_skewer: { name: "Grand Skewer", rarity: "superior", dish: true, levels: 3, cookOnly: true },
  // three levels at once (cooked only: no merchant trades it)
  herb_trout: { name: "Herb Trout", rarity: "uncommon", dish: true, ms: 30 * 60 * 1e3, zone: 5 },
  // the needle's green wider (points of %)
  river_chowder: { name: "River Chowder", rarity: "uncommon", dish: true, ms: 30 * 60 * 1e3, hpPct: 15 },
  // more health for every creature
  smoked_fish: { name: "Smoked Fish", rarity: "rare", dish: true, ms: 30 * 60 * 1e3, autoPct: 25 },
  // the rod fishing by itself quicker
  golden_pie: { name: "Golden Pie", rarity: "rare", dish: true, ms: 180 * 60 * 1e3, coinPct: 50 },
  // more coins from fights and the Farm
  hunters_stew: { name: "Hunter's Stew", rarity: "superior", dish: true, ms: 60 * 60 * 1e3, dmgPct: 15, healPct: 2 },
  feast: { name: "Riverside Feast", rarity: "epic", dish: true, ms: 60 * 60 * 1e3, kgTimes: 2, runTimes: 2 }
  // fish weigh twice as much; the run's XP doubled
};

// js/data/tuning/fishing.js
var fishing = {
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
    epic: { mastery: 40, weight: 0.1 }
  },
  // A pack hooked may come up mutated instead (its Mutated Pack: T.packs `of`), in so many of a hundred.
  // (The Materials Pack has none: it stays as it is.)
  packMutatedPct: 5,
  // A treasure: one cast in `treasureIn`, before anything else is rolled, whatever the rod, the bait,
  // the mastery or fishing by itself. Its needle is the easiest (zonePct.treasure).
  treasureIn: 1e6,
  // What holding a treasure gives, for good (one of a kind is enough: more of it add nothing): more coins
  // (`coinPct`) and more XP (`xpPct`) wherever the Lucky Charm and the Study Lamp count, rarer fish (`rarePct`).
  // (every treasure twice what it gave till 2026-12-26, the three that work in fights half again more instead, as twice
  // would tip the fights: the owner's yes to the buff, 2026-12-26, "treasure ok"; the x2 and x1.5 mine)
  treasureBonus: {
    sunken_crown: { coinPct: 20 },
    tide_pearl: { rarePct: 20 },
    drowned_idol: { xpPct: 20 },
    // (the treasures shaken out of the world: js/game/forage.js)
    meteorite_fragment: { dmgPct: 15 },
    // more damage in every fight
    ancient_coin: { sellPct: 20 },
    // more coins for fish sold
    golden_acorn: { foragePct: 20 },
    // rarer things shaken out (x1.2 the chance of all but the commonest)
    golden_apple: { hpPct: 15 },
    // more health for every creature
    moonbloom: { healPct: 3 },
    // every creature heals this % of its health each turn
    sunpetal: { coinPct: 20 },
    // more coins from fights and the Farm (as the Sunken Crown's: both add)
    golden_reel: { autoPct: 20 }
    // (the River's) the rod fishing by itself waits 20% less for a catch
  },
  hits: 3,
  zonePct: { common: 30, basic: 26, uncommon: 22, rare: 17, superior: 13, epic: 10, heroic: 8, treasure: 34, junk: 32 },
  sweepMs: { common: 1300, basic: 1150, uncommon: 1e3, rare: 850, superior: 700, epic: 600, heroic: 520, treasure: 1400, junk: 1300 },
  castMs: 4e3,
  minReelMs: 1500,
  maxReelMs: 12e4,
  auto: { rarePct: 50, xpPct: 50 },
  // the rod fishing by itself (every rods[...].autoMs): rarer catches and XP cut so
  // (`rarity`: only the border of its card in the shop)
  // Rods, the best one owned is used: bought at the fishing shop once mastery reaches `mastery`. Each widens the
  // green zone (`zone` points of %), makes rarer fish likelier (x`rare`) and the rod by itself quicker.
  // (`autoMs` doubled on 2026-12-31, rule 16: the best rod 2 minutes, the owner's word; what cuts it, Smoked Fish,
  // the Golden Reel, a pet's tag, has no floor. Otters fish at their rod's pace, so they too take twice as long.)
  rods: {
    wooden: { name: "Wooden Rod", rarity: "common", mastery: 1, price: 0, zone: 0, rare: 1, autoMs: 4 * 60 * 1e3 },
    bamboo: { name: "Bamboo Rod", rarity: "uncommon", mastery: 10, price: 2e3, zone: 4, rare: 1.2, autoMs: 210 * 1e3 },
    carbon: { name: "Carbon Rod", rarity: "rare", mastery: 25, price: 1e4, zone: 8, rare: 1.5, autoMs: 180 * 1e3 },
    golden: { name: "Golden Rod", rarity: "superior", mastery: 40, price: 5e4, zone: 12, rare: 2, autoMs: 2 * 60 * 1e3 },
    // (never sold: built at the River's mill from the four parts the fish run gives, T.fishing.river.parts, and `price`
    // coins. A little better than the Golden Rod (zone 14, rare x2.25: the owner's pick, 2026-12-30), and for its owner
    // the fish run counts `runWide` times as wide.)
    // A rod built (`built`) is made at the mill's rod workshop of: the rod before it (`from`, used up: the one in hand),
    // one of each of its `parts` (the fish run gives them, one cast in its run there in `partIn`, T.fishing.river.run's
    // when it says none, and only the parts of the next rod to build: js/game/fishing.js partsWanted), `fish` ([rarity,
    // how many]: any fish of it, the Lake's or the River's), the cards of `needs` and `price` coins; from fishing level
    // `mastery`. Never sold.
    leaping: {
      name: "Leaping Salmon Rod",
      rarity: "epic",
      mastery: 30,
      price: 5e4,
      zone: 14,
      rare: 2.25,
      autoMs: 2 * 60 * 1e3,
      built: true,
      runWide: 2,
      parts: ["blank", "reel", "line", "leapure"]
    },
    // (2027-01-01, rule 16, the owner's "R16-8 build": two rods beyond the Leaping Salmon Rod for rarer catches, made of
    // parts and rare things, not bought, at a big price; their numbers as the owner approved them. `partIn` mine: the
    // Storm parts one run cast in 500, the Abyss parts one in 800 (the Leaping's 300), so each rod's parts take longer
    // than the last's; `runWide` kept at the Leaping's, mine too.)
    stormcaller: {
      name: "Stormcaller Rod",
      rarity: "heroic",
      mastery: 45,
      price: 15e4,
      zone: 16,
      rare: 2.6,
      autoMs: 2 * 60 * 1e3,
      built: true,
      runWide: 2,
      from: "leaping",
      parts: ["storm_blank", "thunder_reel", "lightning_line"],
      partIn: 500,
      fish: ["heroic", 2],
      needs: { sapphire: 3 }
    },
    leviathan: {
      name: "Leviathan Rod",
      rarity: "elite",
      mastery: 50,
      price: 4e5,
      zone: 18,
      rare: 3,
      autoMs: 2 * 60 * 1e3,
      built: true,
      runWide: 2,
      from: "stormcaller",
      parts: ["abyss_blank", "deep_reel", "kraken_line"],
      partIn: 800,
      fish: ["heroic", 5],
      needs: { ruby: 2, sapphire: 2, emerald: 2, amethyst: 2 }
    }
  },
  // Bait, bought at the fishing shop: one is used up by each cast by hand while it is chosen; rarer fish x`rare`.
  // `mastery`: sold only from that fishing level level on. `big`: the fish's weight is weighed that many
  // times and the heaviest kept (bigger catches).
  bait: {
    worms: { name: "Worms", rarity: "common", price: 5, rare: 1.25 },
    corn: { name: "Sweetcorn", rarity: "basic", mastery: 5, price: 10, rare: 1.4 },
    shrimp: { name: "Shrimp", rarity: "uncommon", mastery: 10, price: 20, rare: 1.6 },
    lure: { name: "Golden Lure", rarity: "rare", mastery: 25, price: 80, rare: 2.5 },
    minnow: { name: "Silver Minnow", rarity: "superior", mastery: 30, price: 200, rare: 2, big: 3 },
    // (bigger fish, and rarer)
    roe: { name: "Golden Roe", rarity: "epic", price: 0, rare: 3, big: 3, sold: false }
    // (never sold: the fish run's)
  },
  // A fish's weight, in kg: each fish caught weighs between its rarity's lightest and heaviest (the
  // rarities overlap: a big one of a rarity outweighs a small one of the next). Heavy ones are rarer:
  // the place in the range is a draw to the power `kgSkew`. The Best catch board: the day's heaviest.
  kg: { common: [0.1, 1.5], basic: [0.3, 3], uncommon: [0.8, 6], rare: [2, 12], superior: [5, 25], epic: [12, 60], heroic: [30, 150] },
  kgSkew: 2.2,
  xp: { common: 10, basic: 15, uncommon: 25, rare: 50, superior: 100, epic: 250, heroic: 600 },
  xpTreasure: 1e3,
  // Every fish of a rarity caught (each at least once): given once, on the catch that makes it whole.
  // The Lake's (the River's own: river.sets).
  sets: {
    common: { coins: 500, packs: { beginner: 1 } },
    basic: { coins: 1e3, packs: { advanced: 1 } },
    uncommon: { coins: 2500, packs: { advanced: 2 } },
    rare: { coins: 5e3, packs: { mutated_advanced: 1 } },
    superior: { coins: 15e3, packs: { mutated_advanced: 2 } },
    epic: { coins: 5e4, packs: { mutated_advanced: 3, pack_of_packs: 1 } },
    heroic: { coins: 12e4, packs: { mutated_epic: 2, pack_of_packs: 2 } }
  },
  // The leaderboard by the fishing shop (only players signed in with a confirmed email are on it):
  // three tabs, the `top` first of each shown. At each day's change (midnight UTC) the first three on
  // each tab get a prize, by letter (`prizes`: #1, #2, #3; rows even share a place).
  board: {
    top: 20,
    prizes: [{}, {}, {}]
    // (a pack drawn for each place: js/data/tuning/prizes.js)
  },
  xpOther: 10,
  // (B35, the owner's word of 2027-01-01: each level takes 4 times the XP it did (50 + 25 a level), so levels 1 to 50
  // take about 15 hours of fishing, not 4; every save's fishing XP was multiplied by 4 with it (save v26), levels kept)
  xpBase: 200,
  xpStep: 100,
  maxLevel: 50,
  river,
  rarePerLevel: 1,
  zonePerLevel: 0.3,
  track: {
    5: { packs: { starter: 1 } },
    10: { cards: { forge_charm: 2 } },
    15: { packs: { beginner: 1 } },
    20: { packs: { materials: 2 } },
    25: { cards: { forge_charm: 3 } },
    30: { packs: { advanced: 1, mutated: 1 } },
    35: { packs: { mutated_beginner: 1, advanced: 1 } },
    40: { packs: { advanced: 2, mutated_beginner: 1 } },
    45: { cards: { forge_charm: 5 }, packs: { mutated_advanced: 1 } },
    50: { packs: { mutated_advanced: 3 } },
    // from 25 on, every level gives something: coins, a Materials Pack, coins, a Forge Charm, then the big one at each fifth;
    // from 30 on the coins come with a pack, better the higher it is
    26: { coins: 1100 },
    27: { packs: { materials: 1 } },
    28: { coins: 1300 },
    29: { cards: { forge_charm: 1 } },
    31: { coins: 1600, packs: { beginner: 1 } },
    32: { packs: { materials: 1 } },
    33: { coins: 1800, packs: { beginner: 1 } },
    34: { cards: { forge_charm: 1 } },
    36: { coins: 2100, packs: { advanced: 1 } },
    37: { packs: { materials: 1 } },
    38: { coins: 2300, packs: { advanced: 1 } },
    39: { cards: { forge_charm: 1 } },
    41: { coins: 2600, packs: { advanced: 1 } },
    42: { packs: { materials: 2 } },
    43: { coins: 2800, packs: { mutated: 1 } },
    44: { cards: { forge_charm: 2 } },
    46: { coins: 3100, packs: { mutated_beginner: 1 } },
    47: { packs: { materials: 2 } },
    48: { coins: 3300, packs: { mutated_advanced: 1 } },
    49: { cards: { forge_charm: 2 } }
  }
};

// js/data/tuning/market.js
var trade = {
  top: 99999999,
  least: 2,
  fee: 0.01,
  most: 0,
  days: 0,
  browse: 300,
  keepGot: 300,
  auction: { hours: [1, 6, 12, 24, 48], stepPct: 10, late: 6e4 },
  bazaar: { most: 500, depth: 8 }
};
var market = { coinsPerValue: 0.5, mutationTimes: { gold: 2, rainbow: 4 }, rarityTimes: { uncommon: 2, rare: 3, superior: 8, epic: 35, event: 5 }, step: 5, material: { junk: 20, uncommon: 100, rare: 200, epic: 1e3 } };

// js/data/tuning/swap.js
var swap = {
  perDay: 10,
  open: 5,
  days: 7,
  cards: 12,
  stacks: 8,
  stackMost: 500,
  keep: 60,
  seenDays: 30,
  friends: 60,
  live: { askMs: 3e4, askEdgeMs: 3e3, swapMs: 45e3, setMs: 250 }
};

// js/data/tuning/night.js
var night = {
  zone: "Europe/Paris",
  from: 20,
  to: 6,
  // the night market: 1 to 5 things a night (`count`, by `countWeights`), each one of a kind and dear,
  // one of each per player a night. A thing with `pick` is tonight's card of that kind and rarity, the same
  // for everybody (and `m`: golden or rainbow). (No treasure: one sells for a million coins.) The Epic things
  // cost several days of a player's coins (about 5,000 a day by level 20), never more than a week. (The Pack of Packs and
  // the two Superior cards 25% less than at first, the owner's pick 2026-12-25, B22: 9,000, 10,000 and 24,000 before.)
  market: {
    count: [1, 2, 3, 4, 5],
    countWeights: [1, 2, 3, 2, 1],
    pool: [
      { id: "mutated_epic", kind: "pack", pack: "mutated_epic", coins: 15e3, limit: 1, weight: 3 },
      { id: "pack_of_packs", kind: "pack", pack: "pack_of_packs", coins: 6750, limit: 1, weight: 2 },
      { id: "golden_epic", kind: "card", pick: { kind: "creature", rarity: "epic" }, m: "gold", coins: 2e4, limit: 1, weight: 2 },
      { id: "rainbow_epic", kind: "card", pick: { kind: "creature", rarity: "epic" }, m: "rainbow", coins: 35e3, limit: 1, weight: 1 },
      // (`prices`: what one of the cards it may pick costs instead: the mine's four gems, which the mine gives every
      // day, for half; the owner's B32, 2026-12-28: "keeping it but a bit less pricey")
      { id: "epic_material", kind: "card", pick: { kind: "material", rarity: "epic" }, coins: 5e3, prices: { ruby: 2500, sapphire: 2500, emerald: 2500, amethyst: 2500 }, limit: 1, weight: 2 },
      { id: "feast", kind: "item", item: "feast", coins: 4e3, limit: 1, weight: 2 },
      { id: "mutated_advanced", kind: "pack", pack: "mutated_advanced", coins: 6e3, limit: 1, weight: 2 },
      // (a Superior sells for more than an Epic: a rainbow one up to 21,185 coins at its top level)
      { id: "golden_superior", kind: "card", pick: { kind: "creature", rarity: "superior" }, m: "gold", coins: 7500, limit: 1, weight: 2 },
      { id: "rainbow_superior", kind: "card", pick: { kind: "creature", rarity: "superior" }, m: "rainbow", coins: 18e3, limit: 1, weight: 1 },
      { id: "hunters_stew", kind: "item", item: "hunters_stew", coins: 2500, limit: 1, weight: 2 }
    ]
  },
  // Night life (js/game/night.js nightLife): at night the outdoor maps change; by day nothing of this counts.
  // - forest: a creature out of the tall grass is one of `pool` (real animals of the night, by tier: its tier is
  //   drawn as by day), and the pack chance of a win is `packPct`% of the day's (pct, perLevel and min alike).
  //   The pack a win gives is one of the creature packs, by `packOdds` (weights, a hundred in all) of the band the
  //   wild creature's level is in, named by the band's day pack (T.forest.packs: under 12 starter, under 25 beginner,
  //   then advanced): the day pack most often, better ones rarer the better they are, rarer in a lower band. A pack the
  //   Shop does not sell yet at the player's level (T.shop.from; a mutated pack as its plain one) is left out, and its
  //   share goes to the day pack (js/game/forest.js nightPackOdds). A band holds only its day pack and packs worth more
  //   (coins and Stardust), so a night win is never a worse pack than by day. (The owner's word 2026-12-25, B18: "spread
  //   the chance to all the creature packs, keeping in mind player level and wild creature level", not fewer packs.)
  // - fish: a fish hooked at the Lake or the River is rarer (`rarePct`% of the rarer kinds' weights, as a rod's
  //   x rare), and the fish of the night of its water (`lake`, `river`) weigh `weight` times the others of their rarity.
  //   (The rod by itself too; the otters' baskets fill over hours: not they.)
  // - fireflies: `slots` of them over a map at once, walked into for a small find of the bush pool (`odds`, %:
  //   the rest is nothing), shared and back again as a shaken tree is (T.forage respawnMs, by who is online).
  life: {
    forest: {
      pool: {
        common: ["storm_owl", "dusk_bat", "cinder_moth", "hedgehog", "badger", "ember_fox", "lava_toad"],
        basic: ["ember_firefly", "cinder_hare", "armadillo"],
        uncommon: ["timber_wolf", "ember_lynx", "ash_viper", "thorn_porcupine", "spark_gecko"],
        rare: ["smoke_panther", "blaze_tiger"],
        superior: ["crystal_pangolin", "opal_anteater", "lava_crocodile", "aurora_swan"]
      },
      packPct: 200,
      packOdds: {
        starter: { starter: 70, mutated: 8, beginner: 14, mutated_beginner: 3, advanced: 4, epic: 0.5, mutated_advanced: 0.3, mutated_epic: 0.2 },
        beginner: { beginner: 78, mutated: 8, mutated_beginner: 5, advanced: 6, epic: 2, mutated_advanced: 0.7, mutated_epic: 0.3 },
        advanced: { advanced: 70, mutated_beginner: 18, epic: 6, mutated_advanced: 4.5, mutated_epic: 1.5 }
      }
    },
    fish: {
      rarePct: 125,
      weight: 3,
      lake: ["eel", "catfish", "zander", "starlight_koi", "storm_eel"],
      river: ["burbot", "walleye", "wels_catfish", "moonlit_salmon"]
    },
    fireflies: {
      slots: { plaza: 4 },
      odds: { junk: 80, uncommon: 15, rare: 2, epic: 0.2 }
    },
    // The owner's three more (2026-12-24), each a player's own (not shared, as the fireflies are), counted a night
    // (js/game/nightlife.js; what each gives is the server's dice: DICE in server/play.js):
    // - moonleaf: `perNight` glowing plants in the Forest, on spots of js/data/night-spots.js picked by the night
    //   (the same for everybody), walked into for one of `finds` (by weight): the Moonleaf card, Nightshade or Rare
    //   Petals (Nightshade: the owner's pick, 2026-12-31).
    moonleaf: {
      perNight: 3,
      finds: { moonleaf: 3, nightshade: 1, rare_petals: 1 }
    },
    // - moths: round the street lamps of the Plaza and the outpost's lanterns, `slots` of them out at once on each
    //   (a lamp caught at has no more that night), `perNight` caught at most (the maps together); each one gives
    //   that much Stardust by `dust` (amount: weight).
    moths: {
      slots: { plaza: 3, outpost: 2 },
      perNight: 5,
      dust: { 1: 6, 2: 3, 3: 1 }
    },
    // - stars: the clock is cut into turns of `everyMs`; in `chance`% of them a shooting star crosses the sky over one
    //   of `scenes`, seen for `showMs` (the server takes a tap `graceMs` longer: the way there). Tapped, it gives XP
    //   of one of `xp`'s kinds (by `weight`): a share of what its next level takes (`share`, % from and to), at least
    //   `least`. `perNight` a night. A kind named here and not in js/game/nightlife.js XP_KINDS is never given (Mining
    //   XP, on the mountain branch: a line there and one here).
    stars: {
      everyMs: 3 * 60 * 1e3,
      chance: 60,
      showMs: 4e3,
      graceMs: 3e3,
      scenes: ["lake", "river"],
      perNight: 5,
      xp: {
        player: { weight: 2, share: [1, 2], least: 50 },
        fishing: { weight: 2, share: [5, 10], least: 10 },
        luck: { weight: 1, share: [5, 10], least: 5 },
        mining: { weight: 2, share: [5, 10], least: 20 }
      }
    }
  }
};

// js/data/tuning/event.js
var event = {
  winter: {
    name: "Winter",
    currency: "Snowflakes",
    gifts: { slots: { outpost: 3, plaza: 4, forest: 8, lake: 4, river: 4, mountains: 3 }, respawnMs: 10 * 60 * 1e3, flakes: [3, 7] },
    boss: 60,
    coinsPer: 3,
    dealPct: 50,
    shop: [
      { id: "mutated", kind: "pack", pack: "mutated", price: 60, limit: 5 },
      { id: "mutated_beginner", kind: "pack", pack: "mutated_beginner", price: 100, limit: 3 },
      { id: "mutated_advanced", kind: "pack", pack: "mutated_advanced", price: 200, limit: 2 },
      { id: "mutated_epic", kind: "pack", pack: "mutated_epic", price: 400, limit: 1 },
      { id: "starter", kind: "pack", pack: "starter", price: 20 },
      { id: "beginner", kind: "pack", pack: "beginner", price: 30 },
      { id: "advanced", kind: "pack", pack: "advanced", price: 60 },
      { id: "epic", kind: "pack", pack: "epic", price: 120 },
      { id: "materials", kind: "pack", pack: "materials", price: 40 },
      { id: "candy_cane", kind: "card", card: "candy_cane", price: 25 },
      { id: "hat", kind: "hat", hat: "santa", price: 150, limit: 1 },
      { id: "compass", kind: "item", item: "compass", price: 250, limit: 1 },
      { id: "cocoa", kind: "item", item: "cocoa", price: 30 },
      { id: "fury", kind: "item", item: "fury", price: 40 },
      { id: "luck", kind: "item", item: "luck", price: 40 },
      { id: "study", kind: "item", item: "study", price: 40 }
    ]
  }
};
var advent = {
  month: 12,
  days: 24,
  packs: { starter: 12.5, beginner: 12.5, advanced: 12.5, epic: 12.5, mutated: 12.5, mutated_beginner: 12.5, mutated_advanced: 12.5, mutated_epic: 12.5 }
};
var present = { month: 12, day: 25, days: 7, each: 5 };

// js/data/tuning/forage.js
var forage = {
  respawnMs: 30 * 60 * 1e3,
  respawnMinMs: 10 * 60 * 1e3,
  onlineMs: 150 * 1e3,
  slots: {
    forest: { tree: 30, bush: 30, rock: 30 },
    lake: { tree: 3, bush: 2, rock: 2 },
    river: { tree: 10, bush: 5, rock: 2 },
    outpost: { tree: 2, bush: 2 },
    plaza: { tree: 3 },
    mountains: { tree: 2, bush: 1, rock: 2 }
    // (a small map: a few)
  },
  odds: { junk: 45, uncommon: 5, rare: 0.4, epic: 0.08 },
  treasureIn: 1e6,
  water: { junk: 90, uncommon: 9, rare: 0.8, epic: 0.2 },
  geode: { gem: 35, uncommon: 35, junk: 30 },
  gems: ["ruby", "sapphire", "emerald", "amethyst"]
};

// js/data/tuning/merchants.js
var merchants = {
  everyMs: 60 * 60 * 1e3,
  chance: 0.6,
  arriveMs: 40 * 60 * 1e3,
  stayMs: 20 * 60 * 1e3,
  graceMs: 60 * 1e3,
  // a trade asked for just after it left still goes through
  scenes: { plaza: 3, forest: 4, lake: 3, river: 3 },
  // (not the Outpost: no room there for a cart)
  kinds: {
    peddler: { name: "Pack Peddler", weight: 35, offers: 5 },
    fishmonger: { name: "Fishmonger", weight: 25, offers: 5 },
    collector: { name: "Collector", weight: 28, offers: 5 },
    curio: { name: "Curio Dealer", weight: 12, offers: 5 }
    // the rarest
  },
  peddler: {
    // (the materials packs: about 120% of what they hold, at the Market's worth; 150 and 600 until 0.48.26)
    // (the fishing packs: mine, 2026-12-30. The mining packs: 2500 and 3700, the owner's pick of 2026-12-31, "Raise its
    // price": about what their ores are worth at the Market, 2,580 and 3,760; 150 and 600 till then, mine)
    pct: 80,
    limit: 3,
    mutatedTimes: 6,
    mutatedLimit: 1,
    coins: { materials: 50, materials_advanced: 220, materials_epic: 700, fishing: 150, fishing_advanced: 700, mining: 2500, mining_advanced: 3700 },
    // `swap` of a pack for one of its next tier, or `swapOf` its own (3 for every pack until 0.48.26). (The Mining Pack one
    // for one since its price rose, 2026-12-31: two of them, 5,000 coins here, for an Advanced one of 3,700 gave back less
    // than they took; mine)
    swap: 2,
    swapOf: { starter: 1, mutated: 1, materials: 3, mining: 1 },
    swapLimit: 2,
    // (each pack as likely as 10,000 ÷ its coins here, so worth about 230 on average: 225, under it, the owner's pick
    // of 2026-12-31, bug hunt 7. It was 300 till then: worth 331 before the material packs were made cheaper in 0.48.26.
    // About 265 since the mining packs' prices rose, the same day: they come up far less often)
    mystery: { coins: 225, limit: 1 },
    mid: { epic_bundle: { give: { coins: 1800 }, get: { pack: "epic", n: 3 } } }
    // (a trade's id: letters and _ only, js/game/save.js)
  },
  fishmonger: {
    packs: { common: [5, "beginner"], uncommon: [3, "advanced"], rare: [2, "mutated"], superior: [1, "mutated_beginner"], epic: [1, "mutated_advanced"] },
    items: { basic: [5, "luck"] },
    coins: { common: 10, basic: 10 },
    coinTimes: 3,
    // (10 Common fish: 3x what the fishing shop pays)
    bait: { fish: ["rare", 1], n: 10 },
    // every bait that mastery opens
    treat: { fish: ["uncommon", 3] },
    limit: 2,
    mid: { mutated_epic: { give: { fish: ["epic", 2] }, get: { pack: "mutated_epic" } } }
  },
  collector: {
    up: { junk: 5, uncommon: 2, rare: 3 },
    upLimit: 3,
    packs: { materials: ["junk", 2], materials_advanced: ["uncommon", 2], advanced: ["uncommon", 3], materials_epic: ["rare", 3] },
    packLimit: 2,
    coins: { rare: [2, 1e3], epic: [1, 2500] },
    rare: { pack_of_packs: { give: { mat: ["epic", 3] }, weight: 0.12, limit: 1 } },
    mid: { mutated_epic: { give: { mat: ["epic", 4] }, get: { pack: "mutated_epic" } } }
  },
  curio: {
    boost: { coins: 400, mat: ["uncommon", 2] },
    charm: { coins: 800, mat: ["rare", 1] },
    packs: { mutated_advanced: { coins: 1200, mat: ["epic", 1] }, materials_epic: { coins: 400, mat: ["rare", 1] } },
    // (the Golden Scales: 150 Epic fish and 250 Epic finds, about 500,000 coins' worth at the fish shop and the Market)
    rare: {
      pack_of_packs: { give: { coins: 3e3, mat: ["epic", 2] }, weight: 0.12, limit: 1 },
      golden_scales: { card: "golden_scales", give: { fish: ["epic", 150], mat: ["epic", 250] }, weight: 0.12, limit: 1 }
    },
    mid: { mutated_epic: { give: { coins: 3e3, mat: ["rare", 2] }, get: { pack: "mutated_epic" } } }
  },
  // What the merchants' treasure gives its holder, for good (one is enough, as T.fishing.treasureBonus): every merchant
  // trade takes `merchantPct` % less of each thing it asks, rounded down (coins to tens, at least ten; the rest at least
  // one: 2 fish asked, 1). Rounded to the nearest till bug hunt 7, so a trade asking 1 or 2 asked as much (the owner, 2026-12-31).
  treasureBonus: {
    golden_scales: { merchantPct: 25 }
  }
};

// js/data/tuning/casino.js
var casino = {
  chipCoins: 10,
  cashCap: 1e3,
  // the leaderboard upstairs (only players signed in with a confirmed email are on it): each day's
  // first three on each tab when the day changes (midnight UTC) get chips and a pack (the fishing
  // leaderboard's packs: T.fishing.board.prizes)
  board: {
    top: 20,
    prizes: [{ chips: 500 }, { chips: 250 }, { chips: 100 }]
    // (and a pack drawn for each place: js/data/tuning/prizes.js)
  },
  // the bar upstairs: a drink for chips, just for fun: the player holds it (all see it) for `ms`,
  // bubbles rising from it and a hiccup now and then
  bar: {
    ms: 10 * 60 * 1e3,
    drinks: {
      punch: { name: "Ember Punch", chips: 5 },
      fizz: { name: "Tide Fizz", chips: 10 },
      mojito: { name: "Moss Mojito", chips: 15 },
      cream: { name: "Cloud Cream", chips: 25 }
    }
  },
  flip: { bet: [2, 200], pays: 1.95, most: 5 },
  slots: {
    bet: [1, 100],
    weight: { star: 1, pack: 3, fish: 4, fire: 6, water: 6, earth: 6, air: 6 },
    three: { star: 250, pack: 50, fish: 25 },
    element: 10,
    stars: [0, 2, 15, 250],
    pair: 3
  },
  shell: { bet: [1, 200], pays: 2.85 },
  // upstairs: bigger bets, games that take a choice
  roulette: { bet: [5, 200], spots: 20 },
  // one zero, as for real: every bet 97.3%; a spin's chips on at most 20 places
  twentyOne: { bet: [5, 200], win: 2, natural: 2.2, stands: 17 },
  // the best play gets back 96.6%
  hilo: { bet: [5, 200], keep: 0.95, most: 5, cap: 20 },
  // each right guess pays its chance less 5%
  dice: { bet: [5, 200], beat: 2.15, doubles: 5.5 },
  // 95.4% and 91.7%
  duel: { bet: [5, 200], pays: 1.9 },
  // an even chance: 95%
  wheel: {
    times: [1, 2, 5],
    // a spin bet once, twice or five times over: its cost and its prize alike
    cost: 50,
    slices: [
      { chips: 10 },
      { pack: "materials" },
      { chips: 25 },
      { chips: 10 },
      { pack: "materials_advanced" },
      { chips: 10 },
      { chips: 250 },
      { chips: 10 },
      { pack: "materials" },
      { chips: 25 },
      { chips: 10 },
      { chips: 100 },
      { chips: 10 },
      { pack: "materials" },
      { chips: 25 },
      { pack: "mutated_advanced" },
      { chips: 10 },
      { pack: "materials" },
      { chips: 25 },
      { chips: 50 },
      { chips: 10 },
      { pack: "materials_advanced" },
      { chips: 25 },
      { pack: "materials" }
    ]
  }
};

// js/data/tuning/clothes.js
var clothes = {
  // one price for each kind (js/data/looks.js kindOf): every hat the same, every cape, every top, every hairstyle, every dye
  prices: { hat: 4e3, cape: 6e3, top: 3e3, hair: 2e3, hairc: 1500, boots: 500, face: 3e3, neck: 3e3, back: 5e3 },
  // the stands whose things change each week (Monday, 00:00 UTC), of each kind (js/data/looks.js WEEKLY)
  weekly: { hat: 4, cape: 2, top: 2 },
  season: 12,
  // the season's stands in the back room: a season with more things takes turns, week by week
  // each day (00:00 UTC) this many things on the stands that the player has not got are cheaper by `off`
  sale: { stands: 3, off: 0.2 },
  // looks kept to put on at once at the shop's mirror: `free` of them, more bought one at a time up to `most`, at `price` each
  outfits: { free: 1, most: 5, price: 5e3 }
};

// js/data/tuning/pets.js
var pets = {
  price: 1e4,
  // a pet (the special ones are not sold: js/game/pets.js EARNED_PETS)
  tagPrice: 5e3,
  // a tag of a kind: the player's for good, put on any pet
  foodPrice: 200,
  // a meal of pet food
  // the % more a tag gives (as the treasures' bonuses, js/data/tuning/fishing.js treasureBonus, which gave 10 till 2026-12-26, 20 since)
  bonus: { baby: 3, grown: 6 },
  // the tags there are, and the bonus each is (the treasures' words: js/game/event.js treasurePct adds the pet's)
  tags: { coin: "coinPct", xp: "xpPct", rare: "rarePct", auto: "autoPct", sell: "sellPct", forage: "foragePct", dmg: "dmgPct", hp: "hpPct" },
  fedMs: 24 * 60 * 60 * 1e3,
  // a meal keeps a pet fed this long
  growDays: 7,
  // the meals there are, the best first: a hungry pet eats the best the player has ('plain': the shop's sacks; the rest made
  // at the table, `food` below)
  meals: ["honey_treat", "apple_crunch", "berry_mash", "kibble", "plain"],
  // once a day (UTC) the pet following the player may be patted: it brings a wild material of `material`'s rarities or a pack
  // (`odds`: weights), by the last meal it ate: the better the food, the rarer (no coins: the user's word). A pack is one of
  // `packs` (weights: each pack as likely as its mutated version; no Materials packs, the user's word).
  gift: {
    plain: { odds: { material: 95, pack: 5 }, material: ["junk", "uncommon"], packs: { beginner: 1, mutated_beginner: 1 } },
    kibble: { odds: { material: 90, pack: 10 }, material: ["uncommon"], packs: { beginner: 1, mutated_beginner: 1 } },
    berry_mash: { odds: { material: 85, pack: 15 }, material: ["uncommon", "rare"], packs: { advanced: 1, mutated_advanced: 1 } },
    apple_crunch: { odds: { material: 80, pack: 20 }, material: ["rare"], packs: { advanced: 1, mutated_advanced: 1 } },
    honey_treat: { odds: { material: 75, pack: 25 }, material: ["rare", "epic"], packs: { advanced: 2, mutated_advanced: 2, epic: 1, mutated_epic: 1 } }
  },
  // pet food made at the shop's table: fish of a rarity (any water), [rarity, how many] (ten times what it was: the user's
  // word, the gifts being rarer), other cards, and the meals it makes (5 each: the user's word)
  // (a batch; up to `mixMost` batches at once)
  food: {
    kibble: { fish: ["common", 20], needs: { seeds: 1 }, makes: 5 },
    berry_mash: { fish: ["basic", 10], needs: { wild_berries: 1 }, makes: 5 },
    apple_crunch: { fish: ["uncommon", 10], needs: { wild_apple: 1 }, makes: 5 },
    honey_treat: { fish: ["rare", 10], needs: { honeycomb: 1 }, makes: 5 }
  },
  mixMost: 99,
  foodMost: 999
  // meals kept at most, of all kinds together
};

// js/data/tuning/smithy.js
var smithy = {
  // a roll again at the grindstone: coins by the equipment's rarity, and a material of its own for each rarity (an
  // event's equipment: coins and the event's own money, Candy Canes)
  reroll: {
    coins: { common: 400, basic: 600, uncommon: 1e3, rare: 1800, superior: 2500, event: 2500 },
    needs: {
      common: { cobblestone: 1 },
      basic: { tin_ore: 1 },
      uncommon: { copper_ore: 1 },
      rare: { obsidian_shard: 1 },
      superior: { gold_nugget: 1 },
      event: { candy_cane: 2 }
    }
  },
  // Smelting an equipment in the furnace: `base` materials, and one more for each point of a game at the fire (one of
  // three at random, each scored 0 to `rounds`; `hard` makes it harder by the equipment's rarity). Each material is drawn from `pool`, its tier by `odds` (per cent, by the equipment's rarity).
  smelt: {
    base: 1,
    rounds: 3,
    most: 100,
    // pieces smelted at once, at one heat game (as the cauldron's creatures: mine, 2026-12-30)
    // (js/ui/smeltgames.js: how much harder each game is, 0 to 1)
    hard: { common: 0, basic: 0.2, uncommon: 0.4, rare: 0.6, superior: 0.8, event: 0.8 },
    pool: {
      junk: ["cobblestone", "gravel"],
      uncommon: ["coal", "copper_ore", "iron_ore", "tin_ore"],
      rare: ["gold_nugget", "obsidian_shard"],
      epic: ["ruby", "sapphire", "emerald"]
    },
    odds: {
      common: { junk: 60, uncommon: 35, rare: 5 },
      basic: { junk: 45, uncommon: 45, rare: 10 },
      uncommon: { junk: 25, uncommon: 53, rare: 20, epic: 2 },
      rare: { junk: 10, uncommon: 45, rare: 38, epic: 7 },
      superior: { uncommon: 35, rare: 50, epic: 15 },
      event: { uncommon: 35, rare: 50, epic: 15 }
    }
  }
};

// js/data/tuning/magic.js
var magic = {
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
    copyEvery: 5
    // every 5th star (the 5th, 10th, ...) also takes a copy of the same creature
  },
  // Stardust a spare creature turns into, by its rarity; a golden or rainbow one gives this many times more
  dust: { common: 1, basic: 2, uncommon: 4, rare: 8, superior: 16, epic: 32, event: 16 },
  dustMutation: { gold: 2, rainbow: 4 },
  dustMost: 100
  // creatures turned into Stardust at once
};

// js/data/tuning/deep.js
var deep = {
  from: 10,
  // stage 1 of the Deep is as strong as this stage of the Trail,
  step: 2,
  // and each stage more as many Trail stages more (4 till 2026-12-31: the owner's pick, twice as deep)
  bossEvery: 5,
  // every 5th stage is the family's Elder, alone
  rarities: ["common", "basic", "uncommon"],
  // the monsters it picks from (of the week's family)
  dust: 2,
  // Stardust a stage gives the first time it is cleared that week,
  bossDust: 10,
  // and a boss stage
  top: 10,
  // rows shown on its leaderboard
  // the first three of a week (deepest stage, then who got there first) get a prize by letter when the next one
  // starts, and a badge for good (js/game/sheet.js)
  prizes: [{ dust: 500 }, { dust: 250 }, { dust: 120 }]
  // (and a pack drawn for each place: js/data/tuning/prizes.js)
};

// js/data/tuning/prizes.js
var prizes = {
  quiet: 5,
  upPct: 10,
  ownPct: 50,
  anyPct: 25,
  most: 5.6,
  // the daily boards (fishing, the casino: each tab), #1 to #3: about a Beginner/Advanced Pack, a Starter/Beginner, a Materials/Starter
  daily: [{ from: 3.4, to: 4.6 }, { from: 2.4, to: 3.6 }, { from: 0, to: 2.6 }],
  // the weekly one (the Deep): about an Advanced/Epic Pack, a Beginner/Advanced, a Starter/Beginner
  weekly: [{ from: 4.4, to: 5.2 }, { from: 3.4, to: 4.6 }, { from: 2.4, to: 3.6 }]
};

// js/data/tuning/museum.js
var museum = {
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
  wish: { visitors: 3, rarities: ["junk", "common", "uncommon"], coins: 150, dust: 10 }
};

// js/data/tuning/jeweler.js
var jeweler = {
  polish: {
    // a polished gem: one rough gem and coins
    cut_quartz: { from: "quartz", coins: 500 },
    cut_amber: { from: "amber", coins: 500 },
    cut_ruby: { from: "ruby", coins: 1500 },
    cut_sapphire: { from: "sapphire", coins: 1500 },
    cut_emerald: { from: "emerald", coins: 1500 },
    cut_amethyst: { from: "amethyst", coins: 1500 }
  },
  polishMost: 99,
  // at one go
  // a piece of jewellery: coins and cards. Dear, as worn it is a bonus for good (the user's word: "make it expensive";
  // the numbers mine: 30,000 coins for a +3% piece, 80,000 for a +5% one)
  // Its gold: a Gold Ingot, nothing else (the owner's word, 2026-12-25), smelted only in the Mountains: while they are
  // switched off no jewel can be made. Not to be given another gold while they are shut.
  jewels: {
    quartz_bracelet: { coins: 3e4, needs: { cut_quartz: 2, gold_ingot: 1 } },
    amber_amulet: { coins: 3e4, needs: { cut_amber: 2, gold_ingot: 1 } },
    ruby_ring: { coins: 8e4, needs: { cut_ruby: 1, gold_ingot: 1 } },
    sapphire_pendant: { coins: 8e4, needs: { cut_sapphire: 1, gold_ingot: 1 } },
    emerald_brooch: { coins: 8e4, needs: { cut_emerald: 1, gold_ingot: 1 } },
    amethyst_studs: { coins: 8e4, needs: { cut_amethyst: 1, gold_ingot: 1 } }
  },
  // the piece worn (one at a time, while it is held): the % more it gives, like a treasure's (T.fishing.treasureBonus keys,
  // js/game/event.js treasurePct). The cheap two less. (Mine: the user chose "wear one, small bonus".) The Jewelled Crown is
  // decoration for now (the user's word): not made, not worn.
  wear: {
    quartz_bracelet: { coinPct: 3 },
    // more coins from fights and the Farm
    amber_amulet: { xpPct: 3 },
    // more XP
    ruby_ring: { dmgPct: 5 },
    // more damage in every fight
    sapphire_pendant: { hpPct: 5 },
    // more health for every creature
    emerald_brooch: { rarePct: 5 },
    // rarer fish (as the Tide Pearl's)
    amethyst_studs: { sellPct: 5 }
    // more coins for fish sold
  }
};

// js/data/tuning/forest.js
var forest = {
  respawnMs: 5 * 60 * 1e3,
  rings: [
    { spots: 14, levels: [1, 12], tiers: { common: 60, basic: 40 } },
    { spots: 10, levels: [12, 25], tiers: { uncommon: 60, rare: 40 } },
    { spots: 6, levels: [25, 40], follow: { under: 12, over: 2 }, tiers: { rare: 55, superior: 45 } }
  ],
  coinBase: 10,
  // (rule 16, 2026-12-31: was 3 + 0.5 a level)
  coinPerLevel: 1.2,
  junk: { pct: 40, perLevel: 0.5, min: 25 },
  // (was 40, 2, 4)
  pack: { pct: 8, perLevel: 0.1, min: 5 },
  // (was 6, 0.3, 0.5)
  charm: { pct: 8, perLevel: 0.1, min: 5 },
  // a Forge Charm card (T.upgrade.charm), by the same level gap (was 8, 0.4, 1)
  packs: [{ below: 12, pack: "starter" }, { below: 25, pack: "beginner" }, { below: Infinity, pack: "advanced" }],
  xpWins: 3,
  // Tall grass: walking through it, every `stepPx` art pixels a wild creature may jump out, of the ring the grass
  // grows in and only the player's own (the others see the fight): `stepPct` times in a hundred at the first step,
  // `stepPct` more at each step after without one, so one surely comes within 100 / stepPct steps (25 steps,
  // 200 px; half the time within 5). One at most every `gapMs`: the server keeps when the last came. Paid as above.
  grass: { stepPx: 8, stepPct: 4, gapMs: 8 * 1e3 },
  // The boss: one appears in the middle for `ms`; the next comes `gapMs` after it went, and every
  // Forest win of anybody takes `cutMs` off that wait, down to `minGapMs`. The server keeps the last
  // boss and the time cut since (js/game/forest.js, bossTurn). It is an Elder of a tier from `tiers`, of level `level`, with its health
  // and damage times healthPct / damagePct on top of an Elder's. Players join it, `party` at most;
  // the fight starts when the party is full, or `waitMs` after the second joined. One alone cannot
  // start it. A win gives every one of them `pack` (`rarerPct` in a hundred: `rarer` instead),
  // `coins`, `junk` materials of any element and the XP of a Daily Hunt of `level`'s stage.
  boss: {
    ms: 30 * 60 * 1e3,
    gapMs: 40 * 60 * 1e3,
    minGapMs: 10 * 60 * 1e3,
    cutMs: 15 * 1e3,
    level: 40,
    tiers: { rare: 40, superior: 60 },
    healthPct: 100,
    // with 80: one grown Rare or Superior alone wins about 1 in 100, two 1 in 4, three 3 in 4
    damagePct: 80,
    party: 3,
    waitMs: 60 * 1e3,
    // A party still gathering when the boss's time is up fights it then (the boss does not leave anyone
    // waiting). After its end the boss is still told about for `lingerMs`, so that last fight is played;
    // a won fight whose loot nobody took `payMs` after it started is paid by the server, with a letter.
    lingerMs: 2 * 60 * 1e3,
    payMs: 3 * 60 * 1e3,
    pack: "advanced",
    rarer: "mutated_advanced",
    rarerPct: 25,
    coins: 150,
    junk: 2
  }
};

// js/data/tuning/mining.js
var mining = {
  dayMs: 24 * 3600 * 1e3,
  hitMs: 550,
  slack: 4,
  burst: 200,
  xpHit: 0,
  hp: {
    dirt: 3,
    stone: 6,
    hard: 10,
    coal: 7,
    copper: 8,
    tin: 8,
    iron: 10,
    gold: 12,
    quartz: 12,
    obsidian: 14,
    gem: 16,
    geode: 9,
    fossil: 9,
    chest: 6,
    crystal: 12,
    bigchest: 8,
    // (the boosted chest beside the way down's ladder: mine, 2026-12-30)
    gate: 10,
    // (the way down: nothing to break since 2026-12-30, a ladder in its room)
    silver: 12,
    anthracite: 9,
    fluorite: 13,
    mithril: 18,
    // (the lower floor's own ores, times its `hp` there)
    // (each further floor's own ore and rare gem, 2026-12-26: as the deep ores, times their floor's `hp` there; the
    // fifth's and the sixth's a little fewer, as their floors take x16 and x32: a Starmetal Ore rock 2,048 hits, 128
    // swings of the Orichalcum Pickaxe at its half pace, about 70 seconds alone. Mine)
    cobalt: 12,
    moonstone: 14,
    platinum: 12,
    adamantite: 15,
    orichalcum: 10,
    sunstone: 13,
    starmetal: 8,
    void: 12
  },
  xp: {
    dirt: 2,
    stone: 4,
    hard: 7,
    coal: 6,
    copper: 8,
    tin: 8,
    iron: 12,
    gold: 18,
    quartz: 18,
    obsidian: 22,
    gem: 40,
    geode: 20,
    fossil: 20,
    chest: 15,
    crystal: 30,
    bigchest: 40,
    gate: 40,
    silver: 20,
    anthracite: 10,
    fluorite: 24,
    mithril: 50,
    cobalt: 22,
    moonstone: 40,
    platinum: 24,
    adamantite: 44,
    orichalcum: 26,
    sunstone: 48,
    starmetal: 28,
    void: 52
  },
  // Hardness (the owner, 2026-12-25: "a hardness multiplies the hits taken for bigger hardness"): every rock has one,
  // every pickaxe too (T.pickaxes.tiers). A rock as hard as the pickaxe or softer: a swing counts in full; one harder:
  // half (it takes twice the swings); two or more harder: a swing does nothing (the page does not swing; the server
  // counts none). These are the first floor's; a floor below adds `deeper.hard` a floor. (The owner's rule; the
  // numbers the lead's, the lower floor's own ores mine: 3 to Rare, Epic mithril 4, so a Gold Pickaxe still breaks it.)
  hardness: {
    dirt: 0,
    stone: 1,
    hard: 2,
    coal: 1,
    copper: 1,
    tin: 1,
    iron: 2,
    gold: 2,
    quartz: 2,
    obsidian: 3,
    gem: 3,
    chest: 0,
    geode: 1,
    fossil: 1,
    crystal: 2,
    bigchest: 0,
    gate: 2,
    // (as the hard rock round it)
    anthracite: 3,
    silver: 3,
    fluorite: 3,
    mithril: 4,
    // (the further floors' own: 3 each, so that on its floor each is breakable: the third's and the fourth's with the
    // Obsidian Pickaxe (5 and 6), the fifth's with the Adamantite one (7, at half its pace), the sixth's with the
    // Orichalcum one (8, at half its pace: room for a better pickaxe later). Mine, 2026-12-26)
    cobalt: 3,
    moonstone: 3,
    platinum: 3,
    adamantite: 3,
    orichalcum: 3,
    sunstone: 3,
    starmetal: 3,
    void: 3
  },
  // (the user, 2026-12-23: mostly 1 of a basic material; a second now and then)
  // `soil` in a loot list: one of these, by weight (js/game/mine.js rollLoot). Dirt rolled gravel, sand and clay each on
  // its own (25, 12 and 10 of a hundred), so 57 blocks of a hundred gave nothing; the owner asked why (2026-12-25).
  // Now every block of dirt gives one, in the same shares as before, and 1 in 10 a second. (The 10: mine.)
  soil: { gravel: 53, sand: 26, clay: 21 },
  loot: {
    dirt: [["soil", 100, 1], ["soil", 10, 1]],
    stone: [["cobblestone", 55, 1], ["flint", 8, 1], ["coal", 5, 1]],
    hard: [["cobblestone", 50, 1], ["flint", 15, 1], ["salt_crystals", 8, 1], ["lichen", 6, 1]],
    coal: [["coal", 100, 1], ["coal", 15, 1]],
    copper: [["copper_ore", 100, 1], ["copper_ore", 15, 1]],
    tin: [["tin_ore", 100, 1], ["tin_ore", 15, 1]],
    iron: [["iron_ore", 100, 1], ["iron_ore", 15, 1]],
    gold: [["gold_nugget", 100, 1], ["gold_nugget", 10, 1]],
    quartz: [["quartz", 100, 1], ["geode", 8, 1]],
    obsidian: [["obsidian_shard", 100, 1], ["obsidian_shard", 15, 1]],
    gem: [["gem", 100, 1]],
    // (`gem`: one of T.forage.gems)
    geode: [["geode", 100, 1]],
    fossil: [["fossil", 100, 1]],
    chest: [["coins", 100, [150, 450]], ["pack:materials", 22, 1], ["pack:materials_advanced", 5, 1], ["rune_stone", 6, 1]],
    // the boosted chest beside the way down (the owner, 2026-12-30: "for the first", each day a floor; the numbers mine):
    // about three times a chest's coins, a Materials Pack always, the rest five times as likely (its Swift Boots and a
    // deep floor's relic twice: T.boots.mine, js/game/relics.js)
    bigchest: [["coins", 100, [500, 1300]], ["pack:materials", 100, 1], ["pack:materials_advanced", 25, 1], ["rune_stone", 30, 1]],
    crystal: [["gem", 100, 1], ["quartz", 60, 1]],
    gate: [["cobblestone", 50, 1], ["flint", 15, 1], ["salt_crystals", 8, 1], ["lichen", 6, 1]],
    // (hard rock's)
    silver: [["silver_ore", 100, 1], ["silver_ore", 12, 1]],
    anthracite: [["anthracite", 100, 1], ["anthracite", 20, 1]],
    fluorite: [["fluorite", 100, 1], ["fluorite", 8, 1]],
    mithril: [["mithril_ore", 100, 1]],
    // (each further floor's own ore, its main find, and its rare gem)
    cobalt: [["cobalt_ore", 100, 1], ["cobalt_ore", 12, 1]],
    moonstone: [["moonstone", 100, 1]],
    platinum: [["platinum_ore", 100, 1], ["platinum_ore", 10, 1]],
    adamantite: [["adamantite", 100, 1]],
    orichalcum: [["orichalcum_ore", 100, 1], ["orichalcum_ore", 8, 1]],
    sunstone: [["sunstone", 100, 1]],
    starmetal: [["starmetal_ore", 100, 1], ["starmetal_ore", 6, 1]],
    void: [["void_crystal", 100, 1]]
  },
  // the layout (js/game/mine.js mineLayout; its size in cells is the picture's, js/data/mine.js grid). `bands`: the rock
  // by how far in a cell is (0: the way in, 1: the far end), up to `to`. `caverns`: hidden caves. `pockets`: ore in
  // clusters of `size` cells, `count` tries at it, each kept in `keep` + (1 - keep) x depth of a hundred (so few near
  // the way in), none nearer than `from`; `ores`: which ore a pocket is of at its depth, by weight. `finds`: hidden
  // alone in the rock, no nearer than `findsFrom`.
  bands: [{ to: 0.3, dirt: 0.75 }, { to: 0.5, dirt: 0.12, hard: 0.15 }, { to: 1.01, dirt: 0, hard: 0.6 }],
  // (the dirt out to 0.3, not 0.12: the user, 2026-12-24, for sand, clay and gravel)
  caverns: [14, 20],
  pockets: { count: 150, size: [3, 9], keep: 0.15, from: 0.07 },
  finds: { geode: 10, fossil: 10 },
  findsFrom: 0.2,
  // (the owner, 2027-01-01: "in the mine first floor increasing the starting materials and reducing the high ones, for
  // example tin and copper are a bit low and obsidian and gems are kinda useless in floor 1": copper and tin in every
  // band, the far one too, obsidian and gems a third as many (they take an Iron Pickaxe, Mining 10, as floor 2 opens),
  // coal as it was. Over 60 days, cells a day: copper 48 -> 102, tin 54 -> 103, iron 116 -> 92, gold 62 -> 58, quartz
  // 78 -> 66, obsidian 53 -> 16, gems 37 -> 12, coal 43; as many ore cells in all. The weights mine. Before:
  // { coal: 6, copper: 4, tin: 4 }, { coal: 2, copper: 3, tin: 3, iron: 5, gold: 1, quartz: 2 },
  // { iron: 3, gold: 3, quartz: 3, obsidian: 3, gem: 2 }.)
  ores: [
    { to: 0.3, kinds: { coal: 6.5, copper: 6, tin: 6 } },
    { to: 0.6, kinds: { coal: 3, copper: 5, tin: 5, iron: 5, gold: 1, quartz: 2 } },
    { to: 1.01, kinds: { copper: 2.5, tin: 2.5, iron: 3, gold: 3, quartz: 3, obsidian: 1, gem: 0.7 } }
  ],
  // Crystal veins at night (js/game/mine.js veinsOf; night: T.night, with night life on): `count` plain rocks of the
  // day's mine glow (stone or hard rock, none beside another, none nearer the way in than `from`), the same for
  // everybody, others each night. Their glow shows through the dark. The hit that breaks one at night takes its `loot`
  // (as `loot` above) and `xp` more Mining XP, besides the rock's own finds; by day it is a plain rock. (The owner asked
  // for crystals to mine at night, 2026-12-24; the numbers mine.)
  veins: { count: 24, from: 0.1, loot: [["quartz", 100, 1], ["amethyst", 10, 1]], xp: 15 },
  // (veins glow on the first floor only)
  // The mine's treasures (js/game/minetreasure.js; cards source 'mine', kind 'treasure'): any rock broken, of any
  // kind, on any floor, holds one in `treasureIn` (as rare as the Lake's and those shaken out), for the player whose hit
  // breaks it, besides its finds, on dice of their own; each of them as likely. What holding one gives, for good (one
  // is enough, as T.fishing.treasureBonus): the Heart of the Mountain, Fortune: each rock the holder breaks gives its
  // cards once more in `fortunePct` of a hundred (one more of each card it drops; coins and packs as they are); the
  // Dragon Fossil `mineXpPct` % more Mining XP. (The owner's design and numbers, 2026-12-25.)
  treasureIn: 1e6,
  // A pack in the rock (js/game/mine.js rockPack): any rock broken, of any kind, on any floor (by a swing, dynamite or
  // anything else that breaks it), gives the player whose hit broke it a `pack` besides its finds, one rock in `oneIn`, on
  // dice of its own; from Mining level `advancedFrom` on, `advancedPct` of a hundred of those are the `advanced` pack
  // instead. (The 1 in 700 the owner's pick, 2026-12-31: "1 rock in 700"; the one in ten Advanced from Mining 30 mine.)
  rockPack: { oneIn: 700, pack: "mining", advanced: "mining_advanced", advancedFrom: 30, advancedPct: 10 },
  // (twice the owner's 10 since 2026-12-26: every treasure's buff, js/data/tuning/fishing.js treasureBonus; the Heart's
  // Fortune 50 since R16-7, the owner's, 2027-01-01: on top of the Fortune Stone, js/data/tuning/fortune.js)
  treasureBonus: {
    mountain_heart: { fortunePct: 50 },
    dragon_fossil: { mineXpPct: 20 }
  },
  // Finds of a cell broken after the day ended are still given for `keepDays` mines.
  keepDays: 2,
  // ---- the floors below (the owner, 2026-12-25: "a second floor entrance hidden in the top part of the floor where you
  // can go deep from level 10"; "more rarer ores and harder x2 harder stone ... the floor gate is in different place every
  // day, on the lower floors you spawn on a bigger map at the center of it with like a rope to get back out of the mine")
  // `gate`: the way down from the first floor, one rock of its hard rock in the rows `rows` (counted from the top), no
  // nearer the sides than `side` cells: a new place every day, the same for everybody. It looks like the rock round it;
  // broken, the shaft under it shows to everybody that day. (The floors below: `anywhere`, see floor 2's.)
  gate: { rows: [2, 9], side: 4 },
  // the way down's room (js/game/mine.js mineLayout): an oval of open floor this wide and high (in cells, from its middle)
  // round the ladder, hidden in the rock as a cavern is (the owner, 2026-12-30; its size mine: about 5 x 3 cells)
  gateRoom: { rx: 2.2, ry: 1.5 },
  // Every floor down from the one above (the owner, 2026-12-25: "every floor is x2 as hard as the one before and has +1
  // hardness"): its rock takes `hp` times the hits of the floor above's and is `hard` harder; its XP `xp` times (mine).
  // So floor f: hits x hp^(f-1), hardness + hard x (f-1), XP x xp^(f-1).
  deeper: { hp: 2, hard: 1, xp: 2 },
  // Each floor below, by its number: the Mining level it is open from (`level`), laid out as the first floor is (bands,
  // caverns, pockets, finds, ores: by how far a cell is from the floor's middle, where the rope hangs, 0 there and 1 at
  // the corners). Its picture: js/data/mine-deep.js (the second twice the first floor's room, each further one a little
  // bigger: tools/art/minedeep.py FLOORS). A floor with one below it has its own `gate` (as the first's above; the
  // deepest has none).
  // (Floor 2: about twice the first floor's ore, of every kind, copper and tin too, more of the rarer ones; the numbers mine.)
  // (Floors 3 to 6, the owner's ask, 2026-12-26: "the floors for every 10 levels with their progression maybe a bit bigger
  // than the actual ones". Every number of theirs mine: caves, pockets and finds as the second's for its room; more hard
  // rock and less dirt a floor down; the first floor's ores fewer and the rarer ones more. Their own new ores come
  // later. Mithril only down to the third for now: on the fourth it is 4 + 3, past the Obsidian Pickaxe; on the sixth
  // 4 + 5, past any pickaxe planned.)
  // (Their own finds since (the owner approved, 2026-12-26): each floor one ore of its own, the main find of every band
  // there (its weight the band's highest), and one rare gem in its far band: the third Cobalt and Moonstone, the fourth
  // Platinum and Adamantite, the fifth Orichalcum and Sunstone, the sixth Starmetal and the Void Crystal. Each ore makes
  // an ingot at the smelter (`smelt`). A little of the floor above's own ore near the way in. The weights mine.)
  floors: {
    2: {
      level: 10,
      bands: [{ to: 0.25, dirt: 0.22, hard: 0.12 }, { to: 0.55, dirt: 0.05, hard: 0.35 }, { to: 1.01, dirt: 0, hard: 0.62 }],
      caverns: [24, 32],
      pockets: { count: 330, size: [3, 9], keep: 0.4, from: 0.05 },
      finds: { geode: 20, fossil: 18 },
      findsFrom: 0.12,
      ores: [
        { to: 0.3, kinds: { coal: 6, copper: 5, tin: 6, iron: 5, anthracite: 4, silver: 1 } },
        { to: 0.6, kinds: { coal: 2, copper: 2.4, tin: 3.4, iron: 4.5, gold: 2, quartz: 3, anthracite: 2.5, silver: 2, fluorite: 2, obsidian: 1 } },
        { to: 1.01, kinds: { iron: 1.5, gold: 3, quartz: 2, obsidian: 2.4, gem: 2.4, silver: 2, fluorite: 1.6, mithril: 1.2 } }
      ],
      // (its way down to the third, since 2026-12-26: drawn from rolls of its own, the rest of its layout as it was.
      // `anywhere` (the owner, 2026-12-30: "fully random so it can spawn at 1 block at the rope or at the furthest
      // corner of the map"): any rock of the floor, each as likely; it looks like the rock it took the place of)
      gate: { anywhere: true }
    },
    3: {
      level: 20,
      bands: [{ to: 0.25, dirt: 0.18, hard: 0.15 }, { to: 0.55, dirt: 0.04, hard: 0.4 }, { to: 1.01, dirt: 0, hard: 0.66 }],
      caverns: [28, 37],
      pockets: { count: 380, size: [3, 9], keep: 0.4, from: 0.05 },
      finds: { geode: 23, fossil: 21 },
      findsFrom: 0.12,
      ores: [
        { to: 0.3, kinds: { coal: 4, copper: 3, tin: 4, iron: 5, anthracite: 5, silver: 2, gold: 1, cobalt: 6 } },
        { to: 0.6, kinds: { copper: 1.5, tin: 2, iron: 3.5, gold: 2.5, quartz: 3, anthracite: 2.5, silver: 2.5, fluorite: 2.5, obsidian: 1.5, cobalt: 7 } },
        { to: 1.01, kinds: { iron: 1, gold: 3, quartz: 2, obsidian: 2.8, gem: 2.8, silver: 2.2, fluorite: 1.8, mithril: 1.6, cobalt: 6, moonstone: 1.6 } }
      ],
      gate: { anywhere: true }
    },
    4: {
      level: 30,
      bands: [{ to: 0.25, dirt: 0.14, hard: 0.18 }, { to: 0.55, dirt: 0.03, hard: 0.45 }, { to: 1.01, dirt: 0, hard: 0.7 }],
      caverns: [31, 42],
      pockets: { count: 433, size: [3, 9], keep: 0.4, from: 0.05 },
      finds: { geode: 26, fossil: 24 },
      findsFrom: 0.12,
      ores: [
        { to: 0.3, kinds: { coal: 3, copper: 2, tin: 2, iron: 4, anthracite: 5, silver: 3, gold: 2, quartz: 1, cobalt: 2, platinum: 6 } },
        { to: 0.6, kinds: { iron: 3, gold: 3, quartz: 3, anthracite: 2, silver: 3, fluorite: 3, obsidian: 2, gem: 1, cobalt: 1, platinum: 7 } },
        { to: 1.01, kinds: { gold: 3, quartz: 2, obsidian: 3.6, gem: 3.6, silver: 2.6, fluorite: 2.2, platinum: 6, adamantite: 1.6 } }
      ],
      gate: { anywhere: true }
    },
    5: {
      level: 40,
      bands: [{ to: 0.25, dirt: 0.1, hard: 0.22 }, { to: 0.55, dirt: 0.02, hard: 0.5 }, { to: 1.01, dirt: 0, hard: 0.74 }],
      caverns: [36, 47],
      pockets: { count: 489, size: [3, 9], keep: 0.4, from: 0.05 },
      finds: { geode: 30, fossil: 27 },
      findsFrom: 0.12,
      ores: [
        { to: 0.3, kinds: { coal: 2, iron: 3, anthracite: 5, silver: 3.5, gold: 2.5, quartz: 1.5, obsidian: 1, platinum: 2, orichalcum: 6 } },
        { to: 0.6, kinds: { iron: 2, gold: 3.5, quartz: 3, anthracite: 1.5, silver: 3, fluorite: 3, obsidian: 2.5, gem: 1.5, platinum: 1, orichalcum: 7 } },
        // (no mithril here: 4 + 4 is past the Adamantite Pickaxe this floor opens with. It had 2.4 by a slip till
        // 2026-12-27, about 82 rocks a day nobody could break: found by round 4's balance check)
        { to: 1.01, kinds: { gold: 3, quartz: 2, obsidian: 3.5, gem: 3.6, silver: 2.4, fluorite: 2.2, orichalcum: 6, sunstone: 1.6 } }
      ],
      gate: { anywhere: true }
    },
    6: {
      level: 50,
      bands: [{ to: 0.25, dirt: 0.06, hard: 0.26 }, { to: 0.55, dirt: 0.01, hard: 0.55 }, { to: 1.01, dirt: 0, hard: 0.78 }],
      caverns: [40, 53],
      pockets: { count: 549, size: [3, 9], keep: 0.4, from: 0.05 },
      finds: { geode: 33, fossil: 30 },
      findsFrom: 0.12,
      ores: [
        { to: 0.3, kinds: { iron: 2, anthracite: 5, silver: 4, gold: 3, quartz: 2, obsidian: 1.5, starmetal: 6 } },
        { to: 0.6, kinds: { gold: 4, quartz: 3, silver: 3, fluorite: 3, obsidian: 3, gem: 2, anthracite: 1, starmetal: 7 } },
        { to: 1.01, kinds: { gold: 3.5, quartz: 2.5, obsidian: 3.6, gem: 4, silver: 2.6, fluorite: 2.6, starmetal: 6, void: 1.6 } }
      ]
    }
  },
  // Mining XP: level L to L + 1 takes xpBase + xpStep x (L - 1), up to maxLevel. With no lamp the pace is the
  // digging: about 5,000 XP an hour near the way in (more deeper), 221,000 to level 50: some 40-50 hours of it.
  xpBase: 200,
  xpStep: 180,
  maxLevel: 50,
  // The leaderboard by the mine (js/game/minelog.js): the first `top` rows of each tab, of the day and of all time. (As
  // many as the fishing one shows: mine.) At each day's change (midnight UTC) the first three of the day before on each
  // tab, the blocks and the Mining XP, get a prize by letter (`prizes`: #1, #2, #3; rows even share a place): a pack
  // drawn for each place (js/data/tuning/prizes.js), often one of the mining packs (the owner, 2026-12-30: both tabs,
  // daily, prize packs).
  board: { top: 20, prizes: [{}, {}, {}] },
  // ---- what the mined things are for (the user, 2026-12-23: "item sinks"; their numbers: 5 ore + 1 coal an ingot, the
  // same for glass and brick, bronze 2 + 2 + 1, then 1 + 3 + 1 (the owner, 2026-12-26: "1 copper 3-4 tin": the 3 is
  // mine, the four ingots it took before; copper is the scarcer ore); the rest mine: they asked for more rails and a
  // wider blast)
  // The smelter (js/game/minework.js smeltPrice): each makes one, of what it takes. `smeltMost`: at one go.
  smelt: {
    copper_ingot: { copper_ore: 5, coal: 1 },
    tin_ingot: { tin_ore: 5, coal: 1 },
    iron_ingot: { iron_ore: 5, coal: 1 },
    bronze_ingot: { copper_ingot: 1, tin_ingot: 3, coal: 1 },
    gold_ingot: { gold_nugget: 10, coal: 3 },
    // (epic: the user's numbers, 2026-12-24)
    glass: { sand: 5, coal: 1 },
    brick: { clay: 5, coal: 1 },
    // (of the lower floor's finds: its ores burn with its own coal, anthracite; mithril takes fluorite to flow. Mine)
    silver_ingot: { silver_ore: 5, anthracite: 1 },
    mithril_ingot: { mithril_ore: 5, anthracite: 2, fluorite: 1 },
    // (of the further floors' ores, the same way: the deeper the ore, the more anthracite and fluorite. Mine, 2026-12-26)
    cobalt_ingot: { cobalt_ore: 5, anthracite: 1 },
    platinum_ingot: { platinum_ore: 5, anthracite: 2 },
    orichalcum_ingot: { orichalcum_ore: 5, anthracite: 2, fluorite: 1 },
    starmetal_ingot: { starmetal_ore: 5, anthracite: 3, fluorite: 2 }
  },
  smeltMost: 99,
  // The tool shed's supplies, put down in the day's mine for everybody, gone with it: `needs` (cards), `makes` (how many),
  // and what each does. support: hits on rock within `r` cells count `times` over. lantern: lights `r` cells, and rock
  // within `see` of it shows (not only 2 cells off the floor). rail: walking on it is `speed` times as fast. dynamite: the
  // rock within `r` cells (a round blast) of the rock it is put on gives way at once, its finds the thrower's: the rock
  // up to `hard` hard only (the owner, 2026-12-30: "get the highest hardness, now the actual dynamite breaks half of
  // that and the other half by a new dynamite": the hardest rock of any floor is 8, the sixth floor's ores; dynamite
  // breaks up to 4, the Blasting Charge, the deep floors' dynamite, up to 8; a rock in the blast harder than that is
  // left as it was, and a stick is not put on one).
  // `most`: things put down in a day's mine, by everybody (rails, supports and lanterns: a blast leaves nothing).
  kit: {
    support: { rarity: "uncommon", needs: { wood_log: 3, cobblestone: 8, iron_ingot: 1 }, makes: 1, r: 4, times: 2 },
    lantern: { rarity: "uncommon", needs: { copper_ingot: 1, glass: 1, coal: 2 }, makes: 1, r: 7, see: 6 },
    rail: { rarity: "common", needs: { iron_ingot: 1, gravel: 6 }, makes: 20, speed: 2 },
    dynamite: { rarity: "rare", needs: { coal: 2, sand: 3, flint: 1 }, makes: 1, r: 2.25, hard: 4 },
    // the deep floors' items (js/game/mineitems.js; the owner's list, 2026-12-26): each of a find of a floor below and
    // one thing from outside the mine (the owner: "the recipe could use some outside items as a sink": resin, logs and
    // plant fiber, herbs, a snail shell, a mushroom, sea glass, a vine), used up. `ms`: how long it runs (`most`: the
    // longest it can be made to run by using more); the tonic's `times`, the brew's `pct` (Fortune: in how many of a
    // hundred rocks the cards come twice), the Drill's `length` (cells), the Blasting Charge's `r` (dynamite's 2.25:
    // 21 cells, this 41). (The items, what each does and the 10 minutes, 60 seconds, 12 cells, 1 rock in 4 and the r
    // about 3.2 the owner's; the recipes, rarities and `most` mine. The Blasting Charge takes the Starmetal Ore itself,
    // not an ingot of it: the owner's pick, 2026-12-31.)
    flare: { rarity: "rare", needs: { moonstone: 1, coal: 2, resin: 2 }, makes: 1 },
    ladder: { rarity: "rare", needs: { cobalt_ingot: 1, wood_log: 4 }, makes: 1 },
    drill: { rarity: "epic", needs: { platinum_ingot: 1, coal: 4, wood_log: 3 }, makes: 1, length: 12 },
    tonic: { rarity: "epic", needs: { sunstone: 1, glass: 1, herbs: 6 }, makes: 1, ms: 6e5, most: 36e5, times: 2 },
    bell: { rarity: "epic", needs: { platinum_ingot: 1, quartz: 2, snail_shell: 3 }, makes: 1, ms: 6e4, most: 6e5 },
    brew: { rarity: "epic", needs: { moonstone: 1, glass: 1, mushroom: 3 }, makes: 1, ms: 6e5, most: 36e5, pct: 25 },
    warp: { rarity: "rare", needs: { cobalt_ingot: 1, sea_glass: 2 }, makes: 1 },
    charge: { rarity: "epic", needs: { starmetal_ore: 1, coal: 3, vine: 4 }, makes: 1, r: 3.2, hard: 8 }
  },
  kitMost: 99,
  thingsMost: 3e3,
  // the geode cutter by the mine opens a Geode for `coins` (nowhere else: the user's ask; the price mine, about half
  // of what one is worth opened), its odds T.forage.geode. The Small Geode (a Mining level's reward: `track`) for its
  // own `coins`, by its own `odds` (gem: one of T.forage.gems; uncommon / junk: an Uncommon or a common stone's find),
  // from the same pools (js/game/forage.js crackGeode). (Its price and odds mine, 2026-12-25.)
  geodeCut: { coins: 200, small_geode: { coins: 50, odds: { gem: 8, uncommon: 42, junk: 50 } } },
  // What each Mining level gives as it is reached (js/game/minelog.js gainMiningXp, the one place every Mining XP
  // goes through: rocks, veins, orders, stars): `packs` (pack id: how many) and `cards` (materials, onto their
  // counts). The page shows it at the 'Mining level' stand (js/ui/screens/mininglevel.js). (The owner's ask,
  // 2026-12-25: "mining level maybe some lower grade geodes some minerals and some packs"; every number here mine. The
  // finds of the floors below the second from level 31 on, 2026-12-26, in the place of some of the shallow ones: mine.)
  track: {
    2: { cards: { small_geode: 1 } },
    3: { cards: { copper_ore: 5 } },
    4: { cards: { small_geode: 2 } },
    5: { packs: { materials: 1 } },
    6: { cards: { tin_ore: 5 } },
    7: { cards: { small_geode: 2 } },
    8: { cards: { iron_ore: 4 } },
    9: { cards: { small_geode: 3 } },
    10: { packs: { materials_advanced: 1 }, cards: { small_geode: 3 } },
    11: { cards: { quartz: 3 } },
    12: { cards: { small_geode: 3 } },
    13: { cards: { gold_nugget: 3 } },
    14: { cards: { small_geode: 3 } },
    15: { packs: { beginner: 1, materials: 1 } },
    16: { cards: { silver_ore: 4 } },
    17: { cards: { small_geode: 4 } },
    18: { cards: { fluorite: 3 } },
    19: { cards: { small_geode: 4 } },
    20: { packs: { advanced: 1 }, cards: { small_geode: 4 } },
    21: { cards: { obsidian_shard: 4 } },
    22: { cards: { small_geode: 4 } },
    23: { cards: { anthracite: 6 } },
    24: { cards: { small_geode: 5 } },
    25: { packs: { materials_advanced: 2 } },
    26: { cards: { iron_ore: 8 } },
    27: { cards: { small_geode: 5 } },
    28: { cards: { gold_nugget: 5 } },
    29: { cards: { small_geode: 5 } },
    30: { packs: { advanced: 1, mutated: 1 }, cards: { small_geode: 5 } },
    31: { cards: { cobalt_ore: 6 } },
    32: { cards: { small_geode: 6 } },
    33: { cards: { fluorite: 5 } },
    34: { cards: { small_geode: 6 } },
    35: { packs: { mutated_beginner: 1, materials_advanced: 1 } },
    36: { cards: { platinum_ore: 4 } },
    37: { cards: { small_geode: 6 } },
    38: { cards: { moonstone: 1 } },
    39: { cards: { small_geode: 7 } },
    40: { packs: { epic: 1 }, cards: { small_geode: 7 } },
    41: { cards: { mithril_ore: 1 } },
    42: { cards: { small_geode: 7 } },
    43: { cards: { orichalcum_ore: 3 } },
    44: { cards: { small_geode: 8 } },
    45: { packs: { advanced: 2, mutated_advanced: 1 } },
    46: { cards: { mithril_ore: 2 } },
    47: { cards: { small_geode: 8 } },
    48: { cards: { sunstone: 1 } },
    49: { cards: { small_geode: 10 } },
    50: { packs: { epic: 1, mutated_advanced: 2 }, cards: { small_geode: 10, starmetal_ore: 3 } }
  },
  // The order board: `count` orders a day for each player (new at the mine's midnight), each from one of `orders`,
  // sized by their Mining level: every need is n x (1 + level x `grow`), rounded to `round`. An order pays `coinsPct` %
  // of what it takes is worth at the Market (T.market.material: the scrap cart pays a quarter), Mining XP `xpPct` % of
  // it, and a gift (T.bonus, js/game/bonus.js: since 0.48.53, the owner's ask for more varied pay); when the gift is a
  // pack: the first of `pack` below `packFrom` Mining level, then one of them by its weight. `from`: the Mining level an
  // order is given from. A reroll draws another: the first of a day is free, then `reroll` coins.
  orders: {
    count: 3,
    grow: 0.06,
    coinsPct: 60,
    xpPct: 20,
    reroll: 200,
    list: [
      { id: "stonemason", name: "Stonemason", from: 1, needs: { cobblestone: 40, gravel: 15 } },
      { id: "potter", name: "Potter", from: 1, needs: { clay: 8, sand: 10 } },
      { id: "stoker", name: "Stoker", from: 1, needs: { coal: 20 } },
      { id: "knapper", name: "Flint knapper", from: 1, needs: { flint: 6, cobblestone: 20 } },
      { id: "roadman", name: "Road mender", from: 1, needs: { gravel: 40, sand: 10 } },
      { id: "tinker", name: "Tinker", from: 3, needs: { copper_ore: 10, tin_ore: 10 } },
      { id: "smith", name: "Smith", from: 6, needs: { iron_ingot: 3, coal: 10 } },
      { id: "coppersmith", name: "Coppersmith", from: 4, needs: { copper_ingot: 3, tin_ingot: 1 } },
      { id: "glazier", name: "Glazier", from: 5, needs: { glass: 4, sand: 10 } },
      { id: "builder", name: "Builder", from: 5, needs: { brick: 4, cobblestone: 30 } },
      { id: "bellmaker", name: "Bell maker", from: 10, needs: { bronze_ingot: 1, iron_ingot: 3 } },
      { id: "collector", name: "Collector", from: 12, needs: { fossil: 1, geode: 1, flint: 10 } },
      { id: "alchemist", name: "Alchemist", from: 15, needs: { quartz: 3, salt_crystals: 6, lichen: 4 } },
      { id: "jeweler", name: "Jeweler", from: 20, needs: { gold_ingot: 2, quartz: 3 } },
      { id: "armourer", name: "Armourer", from: 25, needs: { obsidian_shard: 5, iron_ingot: 4, bronze_ingot: 1 } },
      // (the floors below the second, 2026-12-26: their finds and the silver and mithril ingots, from Mining 30, each a
      // few levels after its floor opens; the trades and the numbers mine. A 1 is asked 3 or 4 times at those levels;
      // the gems, rare finds, at 0.5: 1 or 2)
      { id: "silversmith", name: "Silversmith", from: 30, needs: { silver_ingot: 1, quartz: 2 } },
      { id: "glassblower", name: "Glassblower", from: 30, needs: { cobalt_ingot: 1, glass: 2 } },
      { id: "lapidary", name: "Lapidary", from: 33, needs: { moonstone: 0.5, quartz: 2 } },
      { id: "instrument_maker", name: "Instrument maker", from: 35, needs: { platinum_ingot: 1, silver_ingot: 1 } },
      { id: "runesmith", name: "Runesmith", from: 40, needs: { mithril_ingot: 1, adamantite: 0.5 } },
      { id: "temple_smith", name: "Temple smith", from: 43, needs: { orichalcum_ingot: 1, gold_ingot: 1 } },
      { id: "astronomer", name: "Astronomer", from: 45, needs: { sunstone: 0.5, glass: 3 } },
      { id: "starsmith", name: "Star smith", from: 50, needs: { starmetal_ingot: 1, void_crystal: 0.5 } }
    ],
    // (the mining packs since 2026-12-30: js/data/tuning/boardpacks.js; their weights mine)
    packFrom: 10,
    pack: { materials: 25, materials_advanced: 8, mining: 14, mining_advanced: 4 }
  },
  // The scrap cart: buys any material for `scrapPct` % of its Market worth (T.market.material), at most `scrapMost` at one go.
  scrapPct: 25,
  scrapMost: 9999
};

// js/data/tuning/pickaxes.js
var pickaxes = {
  tiers: {
    wooden: { name: "Wooden Pickaxe", rarity: "common", power: 1, hardness: 0, level: 1 },
    copper: { name: "Copper Pickaxe", rarity: "basic", power: 1.25, hardness: 1, level: 3, coins: 100, needs: { copper_ingot: 3, wood_log: 2 } },
    bronze: { name: "Bronze Pickaxe", rarity: "uncommon", power: 1.5, hardness: 2, level: 6, coins: 500, needs: { bronze_ingot: 3, wood_log: 3 } },
    iron: { name: "Iron Pickaxe", rarity: "rare", power: 2, hardness: 3, level: 10, coins: 2e3, needs: { iron_ingot: 8, wood_log: 4 } },
    gold: { name: "Gold Pickaxe", rarity: "superior", power: 2.5, hardness: 4, level: 20, coins: 1e4, needs: { gold_ingot: 5, iron_ingot: 6 } },
    // (the top one takes the second floor's rarest ore too: Mithril Ore, found nowhere else, in its outer reaches; a
    // Gold Pickaxe breaks it, at half its pace there)
    obsidian: { name: "Obsidian Pickaxe", rarity: "epic", power: 3, hardness: 5, level: 30, coins: 25e3, needs: { obsidian_shard: 40, gold_ingot: 5, quartz: 15, mithril_ore: 5 } },
    // (the floors further down's, 2026-12-26: the owner's names, rarities, powers, hardness and levels; the coins and
    // needs mine: the fourth floor's ingots and gems for the Adamantite one, the fifth's for the Orichalcum one, and the
    // silver and mithril ingots, of no other use so far. Each breaks the next floor's own finds: the Adamantite one the
    // fifth's (7) at half its pace, the Orichalcum one the sixth's (8) at half its pace)
    adamantite: { name: "Adamantite Pickaxe", rarity: "heroic", power: 3.5, hardness: 6, level: 40, coins: 6e4, needs: { platinum_ingot: 8, adamantite: 5, mithril_ingot: 3, silver_ingot: 6 } },
    orichalcum: { name: "Orichalcum Pickaxe", rarity: "elite", power: 4, hardness: 7, level: 50, coins: 15e4, needs: { orichalcum_ingot: 10, sunstone: 5, mithril_ingot: 5, platinum_ingot: 4 } }
  }
};

// js/data/tuning/forge.js
var recipes = {
  // (500 coins: a rare equipment that the furnace turns into 1-4 materials worth about 193 each at the Market,
  // from four junk materials worth 80: about break-even at 2 hits of the heat game, a gain at 3)
  totem: { makes: "elemental_totem", needs: { charcoal: 1, driftwood: 1, pebble: 1, feather: 1 }, coins: 500 },
  // fire: a fang of thorns and nightshade; a bow of hardwood strung over kindling leaves
  dragon_fang: { makes: "dragon_fang", needs: { thorns: 2, nightshade: 1, charcoal: 4 }, coins: 100 },
  sunstone_bow: { makes: "sunstone_bow", needs: { hardwood: 1, leaves: 5, charcoal: 4 }, coins: 200 },
  dragon_blessing: { makes: "dragon_blessing", needs: { rune_stone: 1, charcoal: 2 } },
  // water: nightshade on a bog-oak blade; a bog-oak trident (water mint grows by the River)
  abyss_blade: { makes: "abyss_blade", needs: { nightshade: 1, bog_oak: 1, driftwood: 4 }, coins: 100 },
  tidal_trident: { makes: "tidal_trident", needs: { bog_oak: 1, mint: 2, driftwood: 4 }, coins: 100 },
  siren_blessing: { makes: "siren_blessing", needs: { mermaid_scale: 1, driftwood: 2 } },
  // earth: a crown of leaves and thorns on hardwood (all materials, no coins)
  oak_crown: { makes: "oak_crown", needs: { leaves: 10, thorns: 1, hardwood: 1, pebble: 4 } },
  verdant_blessing: { makes: "verdant_blessing", needs: { moonleaf: 5, pebble: 2 } },
  titan_blessing: { makes: "titan_blessing", needs: { moonleaf: 5, pebble: 2 } },
  // air: a hardwood bow, a mantle of leaves, both with mint
  storm_bow: { makes: "storm_bow", needs: { hardwood: 1, mint: 2, feather: 4 }, coins: 100 },
  wing_mantle: { makes: "wing_mantle", needs: { leaves: 10, mint: 1, feather: 4 }, coins: 200 },
  aurora_blessing: { makes: "aurora_blessing", needs: { rare_petals: 5, feather: 2 } },
  // the winter event's: Candy Canes come from its shop
  stag: { makes: "frost_stag", needs: { candy_cane: 16 }, event: "winter" },
  golem: { makes: "ginger_golem", needs: { candy_cane: 8 }, event: "winter" },
  boar: { makes: "yule_boar", needs: { candy_cane: 12 }, event: "winter" },
  robin: { makes: "holly_robin", needs: { candy_cane: 10 }, event: "winter" },
  peppermint: { makes: "peppermint_blade", needs: { candy_cane: 6 }, event: "winter" },
  yule: { makes: "yule_blessing", needs: { candy_cane: 6 }, event: "winter" }
};

// js/data/tuning/book.js
var book = {
  rows: {
    "": {
      common: { packs: { beginner: 1 } },
      basic: { packs: { advanced: 1 } },
      uncommon: { packs: { advanced: 2 } },
      rare: { packs: { epic: 1 } },
      superior: { packs: { epic: 2 } },
      epic: { packs: { mutated_epic: 1 } }
    },
    gold: {
      common: { packs: { starter: 1 } },
      basic: { packs: { beginner: 1 } },
      uncommon: { packs: { advanced: 1 } },
      rare: { packs: { advanced: 2 } },
      superior: { packs: { epic: 1 } },
      epic: { packs: { epic: 2 } }
    },
    rainbow: {
      common: { packs: { mutated: 1 } },
      basic: { packs: { mutated_beginner: 1 } },
      uncommon: { packs: { mutated_advanced: 1 } },
      rare: { packs: { mutated_advanced: 2 } },
      superior: { packs: { mutated_epic: 1 } },
      epic: { packs: { mutated_epic: 2 } }
    }
  },
  // A family's page (js/data/families.js; its event creatures left out) all found: this much Stardust, once,
  // and the family's crest on the profile (js/game/sheet.js). About twice what one of each turns into, and `perEpic`
  // more for each Epic creature on the page (the owner's pick, 2026-12-31: the hardest pages pay more).
  families: { hunters: 320, wings: 630, sea: 580, shells: 120, bugs: 80, scales: 470, beasts: 400 },
  perEpic: 300
};

// js/data/tuning/town.js
var town = {
  // what one piece given pays its giver at once: this share (%) of its Market worth (T.market.material: junk 20,
  // uncommon 100, rare 200, epic 1000), so 5, 25, 50, 250 coins
  payPct: 25,
  // a row of the order asks for this much Market worth of its material: 150 junk, 15 uncommon, 4 rare, 2 epic
  rowWorth: { junk: 3e3, uncommon: 1500, rare: 800, epic: 2e3 },
  // a piece is worth its Market worth / pointWorth points (junk 1, uncommon 5, rare 10, epic 50): the plaque counts
  // points, and a player shares the marks once they gave `least` points in the week (40: about a tenth of a week's
  // order of 415 points, still under half of an even share with four givers; it was 15, the owner's pick 2026-12-25, B19)
  pointWorth: 20,
  least: 40,
  // the marks, at this share (%) of the whole order filled (each row counted by its worth, up to what it asks), and what
  // each pays everybody who gave `least` points; the lot's picture has a stage for each (tools/art/townlot.py)
  marks: [
    { id: "bronze", name: "Bronze", at: 25, coins: 1e3, packs: { beginner: 1 } },
    { id: "silver", name: "Silver", at: 60, coins: 2500, packs: { advanced: 1 } },
    { id: "gold", name: "Gold", at: 100, coins: 5e3, packs: { epic: 1 }, dust: 25 }
  ],
  top: 5,
  // names on the plaque
  // projects on the board in the town hall at once, once it stands (the owner, 2026-12-30: "3"): those begun first, then
  // the owner's pick (the stats page), then the next in line (js/game/town.js townPosted)
  posted: 3,
  most: 500,
  // pieces of one row given in one go at most
  checkMs: 5 * 60 * 1e3,
  // a player who gave is looked for marks reached since by others at most this often (server/play.js)
  // The projects, one a week in turn from the week's Monday (js/game/town.js projectOf): what is built (its pictures:
  // tools/art/townlot.py), and its order's rows. A row is a list of materials of one rarity: one of them is asked for each
  // week (picked by the week). Only materials nothing else uses yet (2026-12-24), none the mine (branch mountain) uses, none its smelter makes.
  // Later, once the Mountains are merged (branch mountain): rows of what the smelter makes, such as ['brick'],
  // ['glass'] or ['iron_ingot', 'copper_ingot'] (their rarity sizes the row like any other).
  // A project or a material added later says from which week (a Monday) it is in: `{ id: 'brick', from: '2027-01-04' }`
  // in a row, `from: '2027-01-04'` on a project. Never without one: the week running would be picked anew, and what
  // was given to it would stop counting (the second hunt, 2026-12-25).
  projects: [
    { id: "townhall", name: "Town hall", rows: [["bark", "sapling"], ["plant_fiber", "grass_tuft"], ["resin", "pine_cone", "acorn"], ["silk", "bird_egg"]] },
    { id: "clocktower", name: "Clock tower", rows: [["river_mud", "reed"], ["snail_shell", "seaweed"], ["sea_glass", "fish_bone"], ["ammonite", "coral"]] },
    { id: "garden", name: "Flower garden", rows: [["thistle", "grass_tuft"], ["sapling", "plant_fiber"], ["dye_flowers", "vine", "cotton"], ["rare_petals", "nectar", "moonleaf"]] }
  ]
};

// js/data/tuning/bingo.js
var bingo = {
  checkMs: 5 * 60 * 1e3,
  line: { coins: 500, packs: { beginner: 1 } },
  card: { coins: 2500, packs: { epic: 1 }, dust: 25 },
  tasks: {
    fish: { name: "Catch fish", goal: 15, pic: "assets/art/perch.png" },
    forest: { name: "Win Forest fights", goal: 8, pic: "assets/art/wild_boar.png" },
    packs: { name: "Open packs", goal: 5, pic: "assets/bingo/packs.png" },
    shake: { name: "Shake trees, bushes and stones", goal: 10, pic: "assets/art/pine_cone.png" },
    cave: { name: "Fight in the Cave", goal: 10, pic: "assets/art/dusk_bat.png" },
    town: { name: "Give points to the town project", goal: 15, pic: "assets/bingo/town.png" },
    upgrade: { name: "Upgrade cards", goal: 3, pic: "assets/art/volcano_hammer.png" },
    craft: { name: "Craft at the Forge", goal: 2, pic: "assets/art/stone_helm.png" },
    dust: { name: "Turn creatures into Stardust", goal: 5, pic: "assets/art/fairy_dust.png" },
    trips: { name: "Send expeditions", goal: 3, pic: "assets/art/gear-compass.png" },
    found: { name: "Find a card new to your Index", goal: 1, pic: "assets/bingo/found.png" },
    geode: { name: "Crack geodes", goal: 2, pic: "assets/art/geode.png" },
    chips: { name: "Bet chips at the casino", goal: 200, pic: "assets/bingo/chips.png" },
    deep: { name: "Clear stages of the Deep", goal: 5, pic: "assets/art/abyss_kraken.png" },
    bottle: { name: "Open bottles at the River", goal: 2, pic: "assets/art/gear-map_piece.png" },
    dig: { name: "Dig up a treasure map", goal: 1, pic: "assets/art/gear-treasure_map.png" },
    dry: { name: "Dry wood in the shed", goal: 3, pic: "assets/art/wood_log.png" },
    dam: { name: "Tap the beaver dam", goal: 2, pic: "assets/art/beaver_tooth.png" },
    merchant: { name: "Trade with a merchant", goal: 1, pic: "assets/bingo/merchant.png" },
    museum: { name: "Give to the Museum", goal: 1, pic: "assets/art/ancient_coin.png" }
  }
};

// js/data/tuning/shop.js
var shop = {
  packs: ["starter", "beginner", "advanced", "epic"],
  week: { starter: 5, beginner: 3, advanced: 2, epic: 1 },
  // (the levels of the Daily Hunt's packs: T.rewards.dailyByLevel)
  from: { beginner: 10, advanced: 20, epic: 30 },
  dealPct: 50
};

// js/data/tuning/giant.js
var giant = {
  swings: 3,
  rounds: 6,
  rest: 24 * 3600 * 1e3,
  lasts: 7,
  grow: 1.25,
  shrink: 0.8,
  least: 3e4,
  start: 2.5,
  swing: 3e3,
  // the Giant in a fight: an Earth creature of `level`, `damage` (before its level) a hit, `turns` turns a round
  // (as an Elder), and Rockfall every 3rd turn: `rockPct` of its damage to every creature of the squad
  level: 45,
  damage: 34,
  turns: 3,
  rockPct: 70,
  // the loot of a fall, by share (0..1 of its health): coins and Stardust at `base` plus `per` times the share,
  // and the packs of the last band the share reaches (from: the share)
  minShare: 0.02,
  coins: { base: 300, per: 6e3 },
  dust: { base: 20, per: 400 },
  bands: [
    { from: 0.02, packs: { advanced: 1 } },
    { from: 0.08, packs: { epic: 1 } },
    { from: 0.2, packs: { epic: 1, mutated_advanced: 1 } },
    { from: 0.35, packs: { epic: 1, mutated_epic: 1 } }
  ],
  // the server looks whether a Giant a player swung at fell (to pay them) at most this often (and at once when the
  // page saw it fall, or the player swings at the next one)
  checkMs: 10 * 60 * 1e3,
  weeksKept: 5,
  // the database keeps a Giant's hits this many weeks after the one standing came (a player away longer is not paid)
  // ---- Giant's Hollow (the switch 'hollow', js/data/features.js): the Giant's own map, under the River (js/data/hollow.js).
  // Swings together: a swing within `ms` of another player's swing at the same Giant (the server keeps each player's last
  // swing) hits `pct`% harder: its squad's damage, as Fury's.
  together: { ms: 60 * 1e3, pct: 25 },
  // The catapult the players build together at the Giant, a new one for each Giant (while one is down, none is built):
  // everybody gives into the same counts, each row up to what it asks (tools/supabase/schema.sql giant_parts). Built (every
  // row full), every swing at that Giant, anybody's, fires it once: a boulder takes `boulderPct` % of the Giant's whole health
  // more off it after the squad's fight (no more than it has left; 1 at least), counted as the swinger's. (300 health till
  // 0.49.0: the owner, 2027-01-01, "the catapult should do % damage 300 feels useless"; the 1% their pick: 1,575 of a
  // 157,500 Giant, a mid squad's swing. Over a week the boulders do about half the work, and the next Giants come bigger.) `stages`: the share (%) of its worth given at which its picture grows
  // (a build site, the frame, the arm; built: whole and loaded). `most`: pieces of one row given in one go at most.
  catapult: {
    rows: [{ id: "wood_log", need: 50 }, { id: "cobblestone", need: 30 }, { id: "vine", need: 8 }, { id: "hardwood", need: 2 }],
    boulderPct: 1,
    stages: [34, 67],
    most: 500
  }
};

// js/data/tuning/lend.js
var lend = {
  dust: 2,
  // Stardust a helper's owner gets for each Cave fight a friend wins with it,
  weekMost: 50,
  // up to this much a week (25 wins)
  // the fights a helper is taken into: the Trail's stages and the Daily Hunt. Not the Deep: its weekly race is
  // everyone's own creatures.
  modes: ["trail", "daily"],
  // friends: players with a confirmed email seen in the game this many days back (as the post box's), `most` listed
  seenDays: 30,
  most: 40,
  // how often the server looks at what a lending player's helper won, to pay them (a letter); and how long after
  // they stopped lending it still looks (a fight begun with it may end later)
  checkMs: 10 * 60 * 1e3,
  afterMs: 8 * 24 * 3600 * 1e3
};

// js/data/tuning/luck.js
var luck = {
  xpBase: 100,
  xpStep: 10,
  pts: 0.01,
  xp: { pack: 1, upgrade: 3, reroll: 2, mystery: 2, geode: 1 },
  casino: { chipsPerXp: 10, dayMost: 500, most: 1 },
  prize: { pack: "lucky", every: 10, big: "pack_of_packs" }
};
var luckyPack = {
  name: "Lucky Pack",
  price: null,
  given: "luck",
  holds: { any: 3 },
  any: { creature: 4, equipment: 1, blessing: 1 },
  odds: { uncommon: 50, rare: 35, superior: 13, epic: 2 }
};

// js/data/tuning/boardpacks.js
var LOW_ORES = ["coal", "copper_ore", "tin_ore", "iron_ore", "gold_nugget"];
var MID_ORES = ["coal", "anthracite", "copper_ore", "tin_ore", "iron_ore", "gold_nugget", "silver_ore", "cobalt_ore", "mithril_ore"];
var boardPacks = {
  fishing: {
    name: "Fishing Pack",
    up: "fishing_advanced",
    board: "fishing",
    rank: 2.6,
    price: null,
    holds: { fish: 3 },
    odds: { common: 40, basic: 32, uncommon: 18, rare: 8, superior: 2 }
  },
  fishing_advanced: {
    name: "Advanced Fishing Pack",
    board: "fishing",
    rank: 4,
    price: null,
    holds: { fish: 3 },
    odds: { uncommon: 45, rare: 33, superior: 16, epic: 5, heroic: 1 }
  },
  mining: {
    name: "Mining Pack",
    up: "mining_advanced",
    board: "mine",
    rank: 2.6,
    price: null,
    holds: { material: 3 },
    cards: LOW_ORES,
    odds: { uncommon: 85, rare: 15 },
    many: { uncommon: [6, 12], rare: [2, 4] }
  },
  mining_advanced: {
    name: "Advanced Mining Pack",
    board: "mine",
    rank: 4,
    price: null,
    holds: { material: 3 },
    cards: MID_ORES,
    odds: { uncommon: 50, rare: 42, epic: 8 },
    many: { uncommon: [10, 20], rare: [3, 6], epic: [1, 2] }
  }
};

// js/data/tuning/level.js
var playerTrack = {};
for (let lv = 21; lv <= 50; lv++) {
  const packs = lv % 2 ? { materials_advanced: 1 } : { advanced: 1 };
  if (lv % 5 === 0) Object.assign(packs, { mutated_advanced: 1, pack_of_packs: 1 });
  if (lv >= 35 && lv % 5 === 0) packs.epic = 1;
  playerTrack[lv] = { packs };
}

// js/data/tuning/boots.js
var boots = { walkPct: 25, mine: { chest: 7, bigchest: 14 } };

// js/data/tuning/relics.js
var relics = {
  chest: { 3: 6, 4: 6, 5: 4, 6: 4 },
  tipCut: 4,
  list: {
    prospectors_pan: { floor: 3, bonus: { fortunePct: 5 } },
    miners_helmet: { floor: 3, bonus: { oreSee: 4 } },
    titan_gloves: { floor: 4, bonus: { swingPct: 25 } },
    diamond_tip: { floor: 4, bonus: { tipHard: 2 } },
    deep_map: { floor: 5, bonus: { gateMap: 1 } },
    guild_seal: { floor: 5, bonus: { orderPct: 25 } },
    void_lens: { floor: 6, bonus: { chestSee: 12 } },
    geode_charm: { floor: 6, bonus: { geodePct: 2 } }
  }
};

// js/data/tuning/fortune.js
var fortune = {
  shardIn: [250, 150, 90, 50, 30, 12],
  // floors 1 to 6
  // (measured, the sighted miner at the scrap cart, 2027-01-01: Mining 40, Adamantite, floors 2 / 3 / 4 / 5 44.8k /
  // 44.4k / 44.8k / 38.1k; Mining 50, Orichalcum, floors 2 to 6 45.9k / 48.3k / 47.5k / 48.8k / 51.4k; an Adamantite
  // Pickaxe on floor 6 with the steps' x28.6: 28.6k)
  byPick: {
    adamantite: [1.6, 3.3, 6.8, 8.5, 28.6],
    orichalcum: [1.2, 3, 6, 6.1, 18.5]
  },
  steps: [
    { needs: { fortune_shard: 5, iron_ingot: 5 }, coins: 5e3, times: 1.6 },
    // make it: +1, floor 2
    { needs: { fortune_shard: 10, silver_ingot: 5 }, coins: 15e3, times: 3.7 },
    // +2, floor 3
    { needs: { fortune_shard: 15, cobalt_ingot: 5 }, coins: 4e4, times: 9.4 },
    // +3, floor 4
    { needs: { fortune_shard: 50, platinum_ingot: 5 }, coins: 8e4, times: 11.7 },
    // +4, floor 5
    { needs: { fortune_shard: 80, orichalcum_ingot: 5 }, coins: 15e4, times: 28.6 }
    // +5, floor 6
  ]
};

// js/data/tuning/giantrelics.js
var giantRelics = {
  top: 2,
  others: 6,
  from: 0.08,
  pick: { epic: 70, heroic: 25, elite: 5 },
  hornTurns: 2,
  tradeDays: 7,
  bonus: {
    giant_tooth: { slayPct: 20 },
    moss_heart: { endure: 1 },
    earthshaker_club: { shockPct: 20 },
    bramble_beard: { thornPct: 10 },
    war_horn: { hornPct: 20 },
    quake_drum: { quake: 1 },
    giant_fist: { swings: 1 },
    giants_crown: { giantPayPct: 50 }
  }
};

// js/data/tuning/folk.js
var folk = {
  asks: 3,
  quests: 2,
  strollMs: 40 * 1e3,
  graceMs: 5 * 60 * 1e3,
  ask: {
    count: { junk: [5, 8], uncommon: [1, 2], common: [3, 4], basic: [2, 2] },
    share: 15,
    most: 50,
    kinds: 2,
    packPct: 50,
    randomOneIn: 3,
    packs: { fish: [[1, "fishing"], [30, "fishing_advanced"]], ore: [[1, "mining"], [30, "mining_advanced"]], material: [[1, "materials"], [1, "materials_advanced"]] },
    xpPct: 3,
    fullPerLevel: 25
  },
  quest: {
    goals: { fish: 6, forest: 3, shake: 5, cave: 5, trips: 1, geode: 1, bottle: 1, dam: 1, packs: 2, upgrade: 1, craft: 1, dust: 3, museum: 1, merchant: 1, dry: 1 },
    coins: 100,
    coinsPerLevel: 15,
    xpPct: { fish: 2, forest: 2, shake: 2, cave: 2, trips: 1, geode: 1, bottle: 1, dam: 1, packs: 1, upgrade: 1, craft: 1, dust: 1, museum: 1, merchant: 1, dry: 1 }
  },
  people: {
    rosa: {
      name: "Rosa",
      job: "Baker",
      hat: "toque",
      look: { hair: "bob", hairc: "auburn", skin: "fair", top: "white", pants: "grey", boots: "leather" },
      hours: [[6, "plaza"], [11, "outpost"], [15, "plaza"], [20, null]],
      asks: ["seeds", "herbs", "wild_berries", "wild_apple", "wild_onion", "acorn"],
      lines: ["Fresh bread at dawn, every day.", "The oven never sleeps!"]
    },
    bram: {
      name: "Bram",
      job: "Gardener",
      hat: "straw",
      look: { hair: "curly", hairc: "brown", skin: "tan", top: "green", pants: "grey", boots: "leather" },
      hours: [[7, "outpost"], [11, "plaza"], [15, "forest"], [20, null]],
      asks: ["wood_log", "sticks", "sapling", "plant_fiber", "grass_tuft", "dye_flowers", "pine_cone"],
      lines: ["The roses are coming along nicely.", "Mind the flower beds!"]
    },
    marina: {
      name: "Marina",
      job: "Sailor",
      hat: "bandana",
      look: { hair: "braids", hairc: "black", skin: "brown", top: "blue", pants: "white", boots: "leather" },
      hours: [[7, "lake"], [11, "river"], [15, "lake"], [18, "plaza"], [20, null]],
      asks: ["minnow", "perch", "bluegill", "roach", "smelt", "trout", "carp", "bream", "seaweed", "reed", "snail_shell", "dace", "gudgeon", "chub"],
      lines: ["The wind is good today.", "I've sailed every water there is."],
      // (her gift, when it is a pack: a fishing one, not the pack of the day: [from player level, pack]; mine, 2026-12-30)
      packs: [[1, "fishing"], [30, "fishing_advanced"]]
    },
    dusty: {
      name: "Dusty",
      job: "Miner",
      hat: "cap",
      look: { hair: "spiky", hairc: "black", skin: "light", top: "grey", pants: "black", boots: "leather" },
      hours: [[7, "mountains"], [11, "plaza"], [14, "mountains"], [19, null]],
      asks: ["cobblestone", "gravel", "clay", "flint", "coal", "copper_ore", "tin_ore", "iron_ore"],
      lines: ["Deeper is darker, and richer.", "Watch your head in the mine."],
      packs: [[1, "mining"], [30, "mining_advanced"]]
      // (as Marina's: a mining pack)
    },
    hazel: {
      name: "Hazel",
      job: "Herbalist",
      hat: "witch",
      look: { hair: "long", hairc: "ash", skin: "light", top: "purple", pants: "black", boots: "leather" },
      hours: [[8, "forest"], [12, "lake"], [15, "forest"], [18, "river"], [20, null]],
      asks: ["herbs", "thistle", "mushroom", "vine", "cotton", "lichen", "reed", "watercress"],
      lines: ["Every leaf heals something.", "The forest is generous today."]
    },
    tom: {
      name: "Tom",
      job: "Postman",
      hat: "cap",
      look: { hair: "short", hairc: "ginger", skin: "fair", top: "red", pants: "blue", boots: "leather" },
      hours: [[7, "plaza"], [9, "outpost"], [11, "forest"], [13, "lake"], [15, "mountains"], [17, "plaza"], [20, null]],
      quests: ["fish", "forest", "shake", "cave", "trips", "geode", "bottle", "dam"],
      lines: ["Letters, letters, letters!", "My feet know every road."]
    },
    quill: {
      name: "Quill",
      job: "Professor",
      hat: "tophat",
      look: { hair: "buzz", hairc: "white", skin: "tan", top: "waistcoat", pants: "black", boots: "leather", face: "roundglasses" },
      hours: [[9, "plaza"], [12, "lake"], [15, "river"], [17, "plaza"], [20, null]],
      quests: ["packs", "upgrade", "craft", "dust", "museum", "merchant", "dry"],
      lines: ["Knowledge is the best treasure.", "Have you read the Library's books?"]
    },
    pip: {
      name: "Pip",
      job: "Kid",
      hat: "propeller",
      look: { hair: "pigtails", hairc: "blond", skin: "light", top: "red", pants: "blue", boots: "leather" },
      hours: [[8, "outpost"], [11, "plaza"], [14, "lake"], [17, "plaza"], [20, null]],
      lines: ["Have you seen the Giant? It's huge!", "Race you to the fountain!", "I found a shiny pebble today."]
    },
    iris: {
      name: "Iris",
      job: "Painter",
      hat: "sunhat",
      look: { hair: "long", hairc: "black", skin: "dark", top: "gold", pants: "cream", boots: "leather" },
      hours: [[10, "plaza"], [13, "river"], [16, "lake"], [18, "plaza"], [20, null]],
      lines: ["The light is lovely today.", "I'm painting the town hall.", "Have you been to the Museum?"]
    },
    otto: {
      name: "Otto",
      job: "Night guard",
      hat: "tricorn",
      look: { hair: "short", hairc: "sandy", skin: "tan", top: "black", pants: "black", boots: "leather" },
      hours: [[0, "forest"], [3, "plaza"], [6, null], [20, "plaza"]],
      lines: ["All quiet tonight.", "Mind the fireflies, they tickle.", "Off to bed, the sun is coming."]
    }
  }
};

// js/data/tuning/bonus.js
var bonus = {
  weights: { pick: 4, ore: 3, geode: 1, dust: 2, pack: 2 },
  pickShare: 3,
  recent: 3,
  ores: [
    [16, "coal", 6, 12],
    [16, "copper_ore", 4, 8],
    [16, "tin_ore", 4, 8],
    [20, "iron_ore", 3, 6],
    [25, "gold_nugget", 2, 4],
    [28, "quartz", 2, 4],
    [34, "obsidian_shard", 2, 4],
    [42, "silver_ore", 1, 3],
    [50, "cobalt_ore", 1, 2],
    [58, "platinum_ore", 1, 2],
    [66, "mithril_ore", 1, 1]
  ],
  geodes: [[16, "small_geode", 1, 2], [30, "geode", 1, 1]],
  dust: [10, 0.5]
};

// js/data/tuning.js
var R = (id, name, valuePct, weight, colors = {}) => ({ id, name, valuePct, weight, colors });
var T = {
  elements: ["fire", "water", "earth", "air"],
  // (`any` is not an element a creature has: it is what a thing made of all four is, and it fits every creature)
  elementNames: { fire: "Fire", water: "Water", earth: "Earth", air: "Air", any: "Every element" },
  // what a foraged material is (js/data/cards.js wild): its badge in place of an element (tools/art/icons.py type-*)
  materialTypes: { stone: "Stone", soil: "Soil", metal: "Metal", gem: "Gem", wood: "Wood", plant: "Plant", flower: "Flower", fruit: "Fruit & Seed", animal: "Animal", magic: "Magic" },
  // key beats value: water douses fire, fire burns up air, air wears down earth, earth soaks up water
  beats: { water: "fire", fire: "air", air: "earth", earth: "water" },
  strongPct: 150,
  // damage against the element you beat
  weakPct: 75,
  // damage against the element that beats you
  level: {
    statPct: 8,
    // each level adds this % of the rolled stat (creatures and equipment)
    blessingPct: 2,
    // blessings work in % of their creature's stats, so they grow slowly
    // XP from level L to L+1 = xpBase * L ^ xpPow, rounded to a whole number of xpStep. (XP is counted
    // five times finer than it was before save version 10, so that every Farm stage can give a whole
    // point more than the one before. With costs in steps of five, no card's level moved when its XP
    // was multiplied by five.)
    xpBase: 100,
    xpStep: 5,
    xpPow: 1.5,
    // the highest level a card of that rarity reaches; a rarity not listed has none. (The `junk` rarity
    // is the crafting materials, shown as "Material", which have no levels at all.)
    max: { junk: 1, common: 20, basic: 25, uncommon: 30, rare: 35, superior: 40, epic: 45, event: 40 }
  },
  // Every stat of every copy of a card rolls a quality of its own, 0 to 100. The stat is the card's
  // base plus minPct (at 0) to maxPct (at 100). Middle qualities are the most common. One card in
  // `perfectOdds` is perfect: every stat at 100, which no stat reaches any other way.
  roll: { minPct: 0, maxPct: 30, perfectOdds: 500 },
  value: { damage: 2, health: 0.5 },
  // card value = (damage * 2 + health / 2) * rarity %, of its rolled stats (no level)
  seenMax: 300,
  // how many opened places a save keeps (there are fewer than that: tests/world.test.js)
  trade,
  market,
  swap,
  // the post box: gifts and swaps between friends (js/data/tuning/swap.js)
  attach: { matchPct: 150 },
  // bonus when an attachment's element matches its creature
  recipes,
  // what the Forge makes (js/data/tuning/forge.js)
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
    starter: { name: "Starter Pack", up: "beginner", price: 150, holds: { creature: 3 }, odds: { common: 60, basic: 27, uncommon: 13 } },
    beginner: { name: "Beginner Pack", up: "advanced", price: 200, holds: { creature: 3 }, odds: { basic: 60, uncommon: 30, rare: 10 }, extra: { rarity: "junk", pct: 4 } },
    advanced: { name: "Advanced Pack", up: "epic", price: 400, holds: { creature: 3 }, odds: { uncommon: 60, rare: 30, superior: 10 }, extra: { rarity: "junk", pct: 4 } },
    // the tier above: the only pack that holds Epic creatures (fantasy beasts). `bonus`: a pack that may
    // come with it on top, in so many packs of a hundred (js/game/packs.js)
    epic: { name: "Epic Pack", price: 800, holds: { creature: 3 }, odds: { uncommon: 30, rare: 45, superior: 22, epic: 3 }, bonus: { materials: 8, materials_advanced: 2 } },
    mutated: { name: "Mutated Starter Pack", of: "starter", up: "mutated_beginner", price: null, holds: { creature: 3 }, odds: { common: 60, basic: 27, uncommon: 13 }, mutation: { gold: 85, rainbow: 15 } },
    mutated_beginner: { name: "Mutated Beginner Pack", of: "beginner", up: "mutated_advanced", price: null, holds: { creature: 3 }, odds: { basic: 60, uncommon: 30, rare: 10 }, mutation: { gold: 85, rainbow: 15 } },
    mutated_advanced: { name: "Mutated Advanced Pack", of: "advanced", up: "mutated_epic", price: null, holds: { creature: 3 }, odds: { uncommon: 60, rare: 30, superior: 10 }, mutation: { gold: 85, rainbow: 15 } },
    mutated_epic: { name: "Mutated Epic Pack", of: "epic", price: null, holds: { creature: 3 }, odds: { uncommon: 30, rare: 45, superior: 22, epic: 3 }, mutation: { gold: 85, rainbow: 15 } },
    // crafting materials: each one of the elements' materials, all as likely (the Event Shop sells it)
    materials: { name: "Materials Pack", up: "materials_advanced", price: null, holds: { material: 3 }, odds: { junk: 100 } },
    // a bigger pool: the elements' materials and the Forge Charm, and every material found in the world, of every tier
    materials_advanced: { name: "Advanced Materials Pack", price: null, wild: true, holds: { material: 3 }, odds: { junk: 60, uncommon: 28, rare: 9, epic: 3 } },
    // found materials only, of the better tiers (`wildOnly`: none of the elements' nor the Forge Charm); the travelling
    // merchants' only (`given`: no leaderboard prize has it) (the owner's pick 2026-12-28, B31)
    materials_epic: { name: "Epic Materials Pack", price: null, wild: true, wildOnly: true, given: "merchants", holds: { material: 3 }, odds: { uncommon: 45, rare: 40, epic: 15 } },
    // `contains: 'pack'`: it holds no cards but one other pack, each of them as likely (js/game/packs.js)
    pack_of_packs: { name: "Pack of Packs", price: null, contains: "pack", holds: {}, odds: {} },
    // given by Luck levels only (js/data/tuning/luck.js): `holds.any`, cards of any kind, each by `any`'s weights
    lucky: luckyPack,
    // the fishing and mining packs, low and mid (js/data/tuning/boardpacks.js: `holds.fish`, `cards`, `many`, `board`, `rank`)
    ...boardPacks
  },
  // A pack that has an `up` turns into that pack as it is opened, in so many of a hundred: its cards are the better one's
  packUpPct: 1,
  // The Shop at the outpost: its packs, each up to so many a week, and the day's deal (js/data/tuning/shop.js)
  shop,
  // A variation of a card: the same design with stronger stats and a look of its own. `statPct` is
  // what its stats count, in percent of a plain card's. Only a Mutated Pack holds them.
  mutations: {
    gold: { name: "Golden", statPct: 125 },
    rainbow: { name: "Rainbow", statPct: 150 }
  },
  // Packs won by playing: a new Trail stage, a boss stage, the Daily Hunt (`pack`).
  // A new stage's pack gets better every `every` stages: the first of `trail` for stages 1 to `every`, the next for
  // the `every` after them, and so on; the last one from there on: five stages of a pack, then five of its mutated one.
  // A boss stage gives one `bossExtra` on top.
  // `dailyByLevel`: the pack the day's first Daily Hunt win gives (`daily` of them), by the player's level at the win:
  // [level from, pack], highest first, the first one reached counts. (The levels 10, 20, 30 were Claude's choice,
  // 2026-12-24; the user asked for "the best pack the player level allows".)
  // `dailyBonus`: in `pct` wins of a hundred it is that pack's mutated one in its place (the pack whose `of` is it).
  rewards: { pack: "starter", trail: ["starter", "mutated", "beginner", "mutated_beginner", "advanced", "mutated_advanced", "epic", "mutated_epic"], every: 5, stage: 1, boss: 2, bossExtra: "pack_of_packs", daily: 1, dailyByLevel: [[30, "epic"], [20, "advanced"], [10, "beginner"], [0, "starter"]], dailyBonus: { pct: 50 } },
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
    cocoa: { name: "Hot Cocoa", rarity: "basic", levels: 2 },
    fury: { name: "Fury", rarity: "uncommon", ms: 30 * 60 * 1e3, dmgPct: 20 },
    luck: { name: "Lucky Charm", rarity: "uncommon", ms: 30 * 60 * 1e3, coinPct: 100 },
    study: { name: "Study Lamp", rarity: "uncommon", ms: 30 * 60 * 1e3, xpPct: 100 },
    compass: { name: "Gift Compass", rarity: "event", relic: true },
    ...dishes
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
  upgrade: {
    charm: "forge_charm",
    charmPct: 15,
    forgeLess: 15,
    forgeLeast: 5,
    rarityLess: { common: 0, basic: 3, uncommon: 6, rare: 9, superior: 12, event: 12 },
    max: 10,
    pct: { equipment: 15, blessing: 4 },
    first: 100,
    last: 25,
    // at the blacksmith's anvil, a try that works goes up two in so many of a hundred (never past `max`)
    twoPct: 10,
    coins: 40,
    rarityTimes: { common: 1, basic: 1.25, uncommon: 1.5, rare: 2, superior: 2.5, event: 2.5 }
  },
  // Letters to the player (the end of an event says what its currency became): the last `keep` are kept.
  letters: { keep: 30 },
  forage,
  mining,
  pickaxes,
  boots,
  // (the Swift Boots: a treasure card from the mine's chests, js/data/tuning/boots.js)
  relics,
  // (the deep floors' relics: treasure cards from their chests, js/data/tuning/relics.js)
  fortune,
  // (the Fortune Stone and its shards: js/data/tuning/fortune.js)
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
    start: 0.88,
    // stage 1 is a little weaker than fresh cards: a new squad has no equipment yet
    growA: 0.118,
    // enemy stats at stage n = fresh cards * (start + growA * (n - 1) ^ growPow)
    growPow: 1.25,
    areaSize: 5,
    // stages per element block; the last one of a block is the boss
    // A boss stage is one Elder alone against the squad. It is worth three creatures: it acts after
    // each of the squad's turns, and has several creatures' health.
    bossTurns: 3,
    bossHealthPct: 210,
    bossDamagePct: 75,
    dailyPct: 95
    // Daily Hunt strength relative to your next stage
  },
  // The Farm runs all the time once it is started, on screen or away, one Auto fight straight after
  // another. A fight takes `pauseMs` plus `actionMs` for every move made in it, so a squad that wins
  // quickly farms faster.
  farm: {
    actionMs: 1100,
    pauseMs: 2e3,
    sample: 24,
    // a long absence is settled by really fighting this many and scaling up
    xpBase: 15,
    // XP per Farm win = xpBase + xpPerStage * stage, rounded
    xpPerStage: 1,
    // a whole number, so that every stage gives more than the one before it
    coinBase: 60,
    // coins per hour of won fights = coinBase + coinMul * stage ^ coinPow
    coinMul: 2.4,
    // (both doubled in 0.18.1: twice the coins at every stage)
    coinPow: 1.1
  },
  clock: {
    minGapMs: 30 * 1e3,
    // a gap this long means the game was away
    maxTickMs: 5 * 1e3
    // most open time one tick may count
  },
  // Expeditions: send creatures that are not in the squad; each brings back one equipment or blessing
  // of its own element. rarePct scales the odds of anything rarer than Common.
  expedition: {
    slots: 2,
    // expeditions out at the same time
    maxCards: 3,
    // creatures per expedition
    loadouts: 3,
    // groups of creatures kept for expeditions (the Squad tab), sent with one press
    // A creature's luck: these points for its rarity, plus its level. Its item's odds of each rarity k steps above
    // Common are multiplied by (1 + luck / per) ^ k: an Epic at level 45 (luck 90) brings Rare about 5x as often.
    luck: { rarity: { common: 0, basic: 5, uncommon: 10, rare: 20, superior: 30, epic: 45, event: 30 }, per: 50 },
    tiers: [
      { id: "short", name: "Short Expedition", ms: 30 * 60 * 1e3, rarePct: 50 },
      { id: "long", name: "Long Trek", ms: 2 * 3600 * 1e3, rarePct: 100 },
      { id: "far", name: "Far Journey", ms: 8 * 3600 * 1e3, rarePct: 250 }
    ]
  },
  forest,
  book,
  giant,
  giantRelics,
  // (the relics the Giant drops as it falls: js/data/tuning/giantrelics.js)
  lend,
  // helpers lent to friends for the Cave (js/data/tuning/lend.js)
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
    newStage: 1e3,
    bossTimes: 2,
    daily: 1500,
    unlocks: {
      trips: 2,
      hunt: 3,
      town: 4,
      forest: 5,
      clothes: 6,
      forge: 7,
      petshop: 8,
      magic: 9,
      lake: 10,
      advent: 10,
      market: 11,
      swap: 11,
      smithy: 12,
      museum: 13,
      jeweler: 14,
      deep: 15,
      mountains: 16,
      hollow: 17,
      merchants: 18,
      nightshop: 19,
      casino: 20
    },
    // Player XP for the other levels and for orders (B37, 0.48.28: the owner's ask; the numbers mine): every level of
    // fishing, Mining or Luck reached gives `levelUps` % of what the player's own level takes; every order filled
    // (the mine's board, the fisher's board at the River) `orderPct` % (js/game/levelups.js). (Fishing's levels are
    // few and quick: an hour of it about as much as an hour of mining, a third to half of the Forest's.) Fishing's
    // 4 since 0.48.67 (1 till then): its levels take 4 times the XP since 0.48.64 (B35), so an hour of fishing pays
    // the player XP it did (the owner, 2027-01-01, "yea"; rule 16).
    levelUps: { fishing: 4, mining: 4, luck: 3 },
    orderPct: 4,
    // `track`: what reaching a level after 20 gives, once (js/data/tuning/level.js)
    track: playerTrack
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
    auraMs: 60 * 60 * 1e3,
    // a player who found a treasure is in a fire of gold this long (it can be turned off)
    words: ["Fox", "Otter", "Boar", "Hawk", "Owl", "Crab", "Frog", "Mole", "Badger", "Pike", "Moth", "Toad", "Bat", "Swift", "Beetle", "Turtle"]
  },
  battle: {
    fatigueFrom: 12,
    // from this round on, all damage rises each round so no battle can stall
    fatiguePct: 15,
    maxRounds: 40
  },
  // The rarity ladder, the most common first. Common, Basic, Uncommon and Rare have cards; `junk` is the
  // crafting materials (shown as "Material"); Superior comes from the Advanced Pack only; Event is what
  // an event gives, each event's cards as strong as that event makes them; the rest are ready for later.
  //   valuePct  what a card's value is multiplied by
  //   weight    how often an expedition brings that rarity back, against the others (0: never; packs
  //             have odds of their own, see `packs`)
  // colors: top = value/level/serial strip, bar = name bar, text = text panel, tag = rarity plate.
  rarities: [
    R("junk", "Material", 60, 0, { top: "#c9b8a0", bar: "#b08a6a", tag: "#b08a6a", text: "#2a2018" }),
    R("worn", "Worn", 90, 0, { top: "#d8dce4", bar: "#aab0bb", tag: "#aab0bb" }),
    R("common", "Common", 100, 100, { top: "#e6e9f0", bar: "#c9ced8", tag: "#c9ced8" }),
    R("basic", "Basic", 110, 70, { top: "#fff6d2", bar: "#e6cf80", tag: "#e6cf80" }),
    R("uncommon", "Uncommon", 120, 50, { top: "#e8ffe8", bar: "#8ae89a", tag: "#8ae89a" }),
    R("rare", "Rare", 130, 36, { top: "#fff1c8", bar: "#86c0ff", tag: "#86c0ff" }),
    R("superior", "Superior", 140, 28, { top: "#fff0dc", bar: "#ffb066", tag: "#ffb066" }),
    R("exotic", "Exotic", 150, 22, { top: "#e8fffa", bar: "#7ff0e0", tag: "#7ff0e0" }),
    R("epic", "Epic", 175, 13, { top: "#f4dcff", bar: "#e0a8ff", tag: "#e0a8ff" }),
    R("heroic", "Heroic", 200, 8, { top: "#fff1c8", topShadow: "#5a0812", bar: "#ff9a8a", tag: "#ff9a8a" }),
    R("elite", "Elite", 230, 5, { top: "#f2f6ff", bar: "#c8d0e0", tag: "#e6ecf8" }),
    R("legendary", "Legendary", 270, 3, { top: "#1a1020", topShadow: "none", bar: "#ffd24a", tag: "#ffd24a" }),
    R("mythic", "Mythic", 320, 1.8, { top: "#ffd76b", topShadow: "#14040a", bar: "#ff8a8a", tag: "#ff6a7a", text: "#2a060c" }),
    R("ancient", "Ancient", 380, 1.1, { top: "#0c1614", topShadow: "none", bar: "#7dffc8", tag: "#7dffc8", text: "#16241f" }),
    R("divine", "Divine", 450, 0.7, { top: "#5a3e0a", topShadow: "none", bar: "#fff6d8", tag: "#7a5a12", text: "#3a2a08" }),
    R("celestial", "Celestial", 530, 0.4, { top: "#e8f6ff", topShadow: "#05071a", bar: "#9fd8ff", tag: "#9fd8ff", text: "#0a0f2a" }),
    R("transcendent", "Transcendent", 630, 0.25, { top: "#3a3a6a", topShadow: "none", bar: "#ffffff", tag: "#5a5aa8", text: "#2a2a50" }),
    R("godly", "Godly", 750, 0.15, { top: "#3a2408", topShadow: "none", bar: "#ffe07a", tag: "#ffe07a", text: "#3a2408" }),
    R("unique", "Unique", 400, 0, { top: "#2a1810", topShadow: "none", bar: "#ffc08a", tag: "#ffc08a", text: "#2a1810" }),
    R("secret", "Secret", 300, 0, { top: "#c8c8d8", bar: "#b56bff", tag: "#c9a0ff", text: "#c8c8d8" }),
    R("limited", "Limited", 250, 0, { top: "#f0f4ff", bar: "#c8d0e8", tag: "#e6ecf8" }),
    R("event", "Event", 200, 0, { top: "#ffd6ee", bar: "#ff8ad0", tag: "#ff8ad0" }),
    // (top: light on the frame's dark plum strip)
    R("cursed", "Cursed", 220, 0, { top: "#d8c8f0", bar: "#7dff5a", tag: "#7dff5a", text: "#140a22" }),
    R("corrupted", "Corrupted", 240, 0, { top: "#ffd8d8", bar: "#ff5a6a", tag: "#ff5a6a", text: "#1a0508" }),
    R("prismatic", "Prismatic", 350, 0, { top: "#ffffff", bar: "#ffffff", tag: "#ffffff" }),
    // treasures fished up from the Lake (their frame is a first look, still to be decided)
    R("treasure", "Treasure", 500, 0, { top: "#0a2224", topShadow: "#ffe9a0", bar: "#ffd24a", tag: "#ffd24a", text: "#0a2224" })
  ]
};
var RARITY = Object.fromEntries(T.rarities.map((r, order) => [r.id, { ...r, order }]));

// js/data/cards.js
var rolledStat = (base, quality) => Math.floor(base * (100 + T.roll.minPct + quality * (T.roll.maxPct - T.roll.minPct) / 100) / 100);
var ranged = (base) => ({ base, stats: Object.fromEntries(Object.entries(base).map(([key, b]) => [key, [rolledStat(b, 0), rolledStat(b, 100)]])) });
var creature = (id, name, element, damage, health, ability, passive = null, rarity = "common") => ({ id, kind: "creature", name, element, rarity, ...ranged({ damage, health }), ability, passive });
var equipment = (id, name, element, base, rarity = "common") => ({ id, kind: "equipment", name, element, rarity, ...ranged(base) });
var blessing = (id, name, element, power, valueW, short, grant, rarity = "common") => ({ id, kind: "blessing", name, element, rarity, ...ranged({ power }), valueW, short, grant });
var material = (id, name, element, rarity = "junk", source = null) => ({ id, kind: "material", name, element, rarity, ...source ? { source } : {}, ...ranged({}) });
var wild = (source, type, rarity) => (id, name) => {
  const { element, ...m } = material(id, name, null, rarity, source);
  return { ...m, type, wild: true };
};
var made = (type, rarity) => (id, name) => ({ ...wild("jeweler", type, rarity)(id, name), made: true });
var smelted = (type, rarity) => (id, name) => ({ ...wild("smelter", type, rarity)(id, name), made: true });
var deep2 = (type, rarity) => (id, name) => ({ ...wild("mine", type, rarity)(id, name), made: true });
var fish = (id, name, rarity, price) => ({ id, kind: "fish", name, element: "water", rarity, price, ...ranged({}) });
var riverFish = (id, name, rarity, price) => ({ ...fish(id, name, rarity, price), water: "river" });
var runCreature = (...args) => ({ ...creature(...args), run: true });
var treasure = (id, name, price, source, type) => ({ id, kind: "treasure", name, element: "water", rarity: "treasure", price, source, type, ...ranged({}) });
var edition = (card, name) => ({ ...card, edition: name });
var hit = (pct, extra = {}) => ({ op: "damage", to: "target", pct, ...extra });
var LIST = [
  // ---------------------------------------------------------------- fire: burst and burning
  creature(
    "ember_fox",
    "Ember Fox",
    "fire",
    22,
    69,
    { name: "Pounce", cost: 3, target: "enemy", ai: "always", effects: [hit(180)] },
    { name: "First Strike", mods: [{ mod: "dealPct", pct: 50, when: "firstAttack" }] }
  ),
  creature(
    "fire_salamander",
    "Fire Salamander",
    "fire",
    18,
    97,
    { name: "Scald", cost: 3, target: "enemy", ai: "always", effects: [{ op: "status", to: "target", id: "burn", turns: 3, power: 60 }] },
    { name: "Regrow", triggers: [{ on: "turnStart", effects: [{ op: "heal", to: "self", pctMax: 6 }] }] }
  ),
  creature(
    "cinder_moth",
    "Cinder Moth",
    "fire",
    23,
    87,
    { name: "Ash Cloud", cost: 3, target: "none", ai: "twoEnemies", effects: [{ op: "status", to: "allEnemies", id: "weaken", turns: 2, power: 40 }] },
    { name: "Drawn to Flame", mods: [{ mod: "dealPct", pct: 40, when: "targetBurning" }] }
  ),
  creature(
    "fire_ant",
    "Fire Ant",
    "fire",
    23,
    76,
    { name: "Swarm", cost: 3, target: "none", ai: "always", effects: [{ op: "damage", to: "randomEnemy", pct: 75, hits: 3 }] }
  ),
  creature(
    "lava_toad",
    "Lava Toad",
    "fire",
    17,
    106,
    { name: "Magma Spit", cost: 4, target: "none", ai: "twoEnemies", effects: [{ op: "damage", to: "allEnemies", pct: 90 }] },
    { name: "Molten Skin", triggers: [{ on: "damaged", effects: [{ op: "status", to: "attacker", id: "burn", turns: 2, power: 30 }] }] }
  ),
  creature(
    "sun_lion",
    "Sun Lion",
    "fire",
    26,
    87,
    { name: "Roar", cost: 4, target: "none", ai: "twoEnemies", effects: [{ op: "damage", to: "allEnemies", pct: 80 }, { op: "status", to: "allEnemies", id: "burn", turns: 2, power: 30 }] },
    { name: "Pride", mods: [{ mod: "dealPct", pct: 20, when: "targetBelowHalf" }] },
    "rare"
  ),
  creature(
    "coal_scorpion",
    "Coal Scorpion",
    "fire",
    25,
    84,
    { name: "Sting", cost: 3, target: "enemy", ai: "always", effects: [hit(130), { op: "status", to: "target", id: "burn", turns: 2, power: 50 }] },
    { name: "Hot Venom", mods: [{ mod: "dealPct", pct: 25, when: "targetBurning" }] },
    "basic"
  ),
  creature(
    "lava_snail",
    "Lava Snail",
    "fire",
    18,
    118,
    { name: "Slag Trail", cost: 4, target: "none", ai: "twoEnemies", effects: [{ op: "damage", to: "allEnemies", pct: 55 }, { op: "status", to: "allEnemies", id: "burn", turns: 2, power: 30 }] },
    { name: "Rock Shell", mods: [{ mod: "takePct", pct: -10 }] },
    "basic"
  ),
  creature(
    "ash_viper",
    "Ash Viper",
    "fire",
    27,
    86,
    { name: "Searing Bite", cost: 3, target: "enemy", ai: "always", effects: [hit(150), { op: "status", to: "target", id: "burn", turns: 3, power: 50 }] },
    { name: "Coiled", triggers: [{ on: "kill", effects: [{ op: "charge", to: "self", n: 2 }] }] },
    "uncommon"
  ),
  creature(
    "cinder_bull",
    "Cinder Bull",
    "fire",
    23,
    106,
    { name: "Stampede", cost: 4, target: "none", ai: "twoEnemies", effects: [{ op: "damage", to: "allEnemies", pct: 85 }] },
    { name: "Hot Blood", triggers: [{ on: "damaged", effects: [{ op: "status", to: "self", id: "boost", turns: 2, power: 20 }] }] },
    "uncommon"
  ),
  creature(
    "flame_falcon",
    "Flame Falcon",
    "fire",
    26,
    88,
    { name: "Flame Dive", cost: 3, target: "enemy", ai: "always", effects: [hit(170, { pierce: true })] },
    { name: "Wildfire", triggers: [{ on: "death", effects: [{ op: "status", to: "allEnemies", id: "burn", turns: 3, power: 50 }] }] },
    "rare"
  ),
  // the creatures of the Advanced Pack: Uncommon, Rare and the first Superior ones
  creature(
    "spark_gecko",
    "Spark Gecko",
    "fire",
    25,
    92,
    { name: "Flicker", cost: 3, target: "enemy", ai: "always", effects: [hit(140), { op: "status", to: "target", id: "burn", turns: 2, power: 40 }] },
    { name: "Slippery", mods: [{ mod: "evadeFirstHit", pct: 40 }] },
    "uncommon"
  ),
  creature(
    "flare_hornet",
    "Flare Hornet",
    "fire",
    27,
    90,
    { name: "Flare Sting", cost: 3, target: "enemy", ai: "always", effects: [hit(95, { hits: 2 }), { op: "status", to: "target", id: "burn", turns: 2, power: 40 }] },
    { name: "Stoked", mods: [{ mod: "dealPct", pct: 25, when: "targetBurning" }] },
    "uncommon"
  ),
  creature(
    "blaze_tiger",
    "Blaze Tiger",
    "fire",
    29,
    92,
    { name: "Blazing Pounce", cost: 3, target: "enemy", ai: "always", effects: [hit(190), { op: "status", to: "target", id: "burn", turns: 2, power: 40 }] },
    { name: "Ambusher", mods: [{ mod: "dealPct", pct: 60, when: "firstAttack" }] },
    "rare"
  ),
  creature(
    "scarlet_ibis",
    "Scarlet Ibis",
    "fire",
    24,
    100,
    { name: "Ember Wings", cost: 4, target: "none", ai: "twoAllies", effects: [{ op: "status", to: "allAllies", id: "boost", turns: 2, power: 35 }, { op: "heal", to: "allAllies", pctMax: 8 }] },
    { name: "Warm Glow", triggers: [{ on: "turnStart", effects: [{ op: "heal", to: "weakestAlly", pctMax: 5 }] }] },
    "rare"
  ),
  creature(
    "smoke_panther",
    "Smoke Panther",
    "fire",
    28,
    90,
    { name: "Smoke Screen", cost: 4, target: "enemy", ai: "always", effects: [hit(150), { op: "status", to: "allEnemies", id: "weaken", turns: 2, power: 30 }] },
    { name: "Shadow", mods: [{ mod: "evadeFirstHit", pct: 50 }] },
    "rare"
  ),
  creature(
    "inferno_ram",
    "Inferno Ram",
    "fire",
    27,
    112,
    { name: "Fire Charge", cost: 4, target: "enemy", ai: "always", effects: [hit(220), { op: "status", to: "target", id: "stun", turns: 1 }] },
    { name: "Burning Horns", triggers: [{ on: "damaged", effects: [{ op: "status", to: "attacker", id: "burn", turns: 2, power: 40 }] }] },
    "superior"
  ),
  creature(
    "solar_scarab",
    "Solar Scarab",
    "fire",
    24,
    120,
    { name: "Sunball", cost: 4, target: "none", ai: "twoEnemies", effects: [{ op: "damage", to: "allEnemies", pct: 90 }, { op: "status", to: "allEnemies", id: "burn", turns: 3, power: 40 }] },
    { name: "Sun Shell", mods: [{ mod: "takePct", pct: -15 }], triggers: [{ on: "battleStart", effects: [{ op: "shield", to: "self", pctMax: 20 }] }] },
    "superior"
  ),
  creature(
    "lava_crocodile",
    "Lava Crocodile",
    "fire",
    30,
    108,
    { name: "Magma Jaws", cost: 4, target: "enemy", ai: "always", effects: [hit(240), { op: "status", to: "target", id: "burn", turns: 3, power: 50 }] },
    { name: "Armoured Back", mods: [{ mod: "takePct", pct: -15 }] },
    "superior"
  ),
  creature(
    "magma_komodo",
    "Magma Komodo",
    "fire",
    29,
    104,
    { name: "Venom Bite", cost: 3, target: "enemy", ai: "always", effects: [hit(150), { op: "status", to: "target", id: "burn", turns: 3, power: 60 }] },
    { name: "Patient Hunter", mods: [{ mod: "dealPct", pct: 40, when: "targetBurning" }] },
    "superior"
  ),
  creature(
    "cinder_hare",
    "Cinder Hare",
    "fire",
    24,
    80,
    { name: "Quick Kick", cost: 2, target: "enemy", ai: "always", effects: [hit(130)] },
    { name: "Skittish", mods: [{ mod: "evadeFirstHit", pct: 40 }] },
    "basic"
  ),
  creature(
    "ember_firefly",
    "Ember Firefly",
    "fire",
    22,
    94,
    { name: "Glow", cost: 3, target: "none", ai: "twoEnemies", effects: [{ op: "status", to: "allEnemies", id: "burn", turns: 2, power: 45 }] },
    { name: "Lantern", mods: [{ mod: "dealPct", pct: 20, when: "targetBurning" }] },
    "basic"
  ),
  equipment("torch", "Torch", "fire", { damage: 4 }),
  blessing(
    "hearth_blessing",
    "Hearth Blessing",
    "fire",
    16,
    1.2,
    "Burn",
    { name: "Hearth", triggers: [{ on: "attack", effects: [{ op: "status", to: "target", id: "burn", turns: 2, power: "$" }] }] }
  ),
  equipment("coal_gauntlet", "Coal Gauntlet", "fire", { damage: 3, health: 6 }),
  equipment("ash_cloak", "Ash Cloak", "fire", { health: 16 }),
  equipment("phoenix_plume", "Phoenix Plume", "fire", { damage: 6, health: 10 }, "rare"),
  blessing(
    "fury_blessing",
    "Fury Blessing",
    "fire",
    22,
    0.9,
    "Fury",
    { name: "Fury", mods: [{ mod: "dealPct", pct: "$", when: "selfBelowHalf" }] }
  ),
  blessing(
    "cinder_blessing",
    "Cinder Blessing",
    "fire",
    16,
    1.2,
    "Scorch",
    { name: "Cinder", triggers: [{ on: "damaged", effects: [{ op: "status", to: "attacker", id: "burn", turns: 2, power: "$" }] }] }
  ),
  // the Basic and Uncommon items (three of each an element): a bigger pool for expeditions
  equipment("ember_dagger", "Ember Dagger", "fire", { damage: 5 }, "basic"),
  equipment("magma_plate", "Magma Plate", "fire", { health: 21 }, "basic"),
  blessing(
    "kindle_blessing",
    "Kindle Blessing",
    "fire",
    22,
    1,
    "Kindle",
    { name: "Kindle", mods: [{ mod: "dealPct", pct: "$", when: "targetBurning" }] },
    "basic"
  ),
  equipment("flame_lash", "Flame Lash", "fire", { damage: 5, health: 6 }, "uncommon"),
  blessing(
    "pyre_blessing",
    "Pyre Blessing",
    "fire",
    28,
    0.55,
    "Pyre",
    { name: "Pyre", triggers: [{ on: "death", effects: [{ op: "status", to: "allEnemies", id: "burn", turns: 3, power: "$" }] }] },
    "uncommon"
  ),
  blessing(
    "blaze_blessing",
    "Blaze Blessing",
    "fire",
    26,
    0.95,
    "Blaze",
    { name: "Blaze", triggers: [{ on: "kill", effects: [{ op: "status", to: "self", id: "boost", turns: 2, power: "$" }] }] },
    "uncommon"
  ),
  // five of every rarity, for expeditions (2026-12-13): the rest of the Common, Basic and Uncommon, and the Rare
  equipment("ember_ring", "Ember Ring", "fire", { damage: 2, health: 8 }),
  equipment("cinder_boots", "Cinder Boots", "fire", { damage: 1, health: 12 }),
  equipment("firebrand", "Firebrand", "fire", { damage: 4, health: 5 }, "basic"),
  equipment("sun_amulet", "Sun Amulet", "fire", { damage: 3, health: 9 }, "basic"),
  equipment("lava_greaves", "Lava Greaves", "fire", { damage: 1, health: 17 }, "basic"),
  equipment("volcano_hammer", "Volcano Hammer", "fire", { damage: 6, health: 2 }, "uncommon"),
  equipment("obsidian_shield", "Obsidian Shield", "fire", { damage: 1, health: 22 }, "uncommon"),
  equipment("flame_helm", "Flame Helm", "fire", { damage: 3, health: 14 }, "uncommon"),
  equipment("sunfire_staff", "Sunfire Staff", "fire", { damage: 5, health: 6 }, "uncommon"),
  equipment("dragon_fang", "Dragon Fang", "fire", { damage: 8, health: 3 }, "rare"),
  equipment("salamander_mail", "Salamander Mail", "fire", { damage: 2, health: 27 }, "rare"),
  equipment("sunstone_bow", "Sunstone Bow", "fire", { damage: 7, health: 7 }, "rare"),
  equipment("ember_crown", "Ember Crown", "fire", { damage: 4, health: 19 }, "rare"),
  blessing(
    "flare_blessing",
    "Flare Blessing",
    "fire",
    14,
    1.4,
    "Flare",
    { name: "Flare", triggers: [{ on: "battleStart", effects: [{ op: "status", to: "allEnemies", id: "burn", turns: 2, power: "$" }] }] }
  ),
  blessing(
    "ember_blessing",
    "Ember Blessing",
    "fire",
    20,
    0.95,
    "Heat",
    { name: "Ember", triggers: [{ on: "damaged", effects: [{ op: "status", to: "self", id: "boost", turns: 1, power: "$" }] }] }
  ),
  blessing(
    "smoke_blessing",
    "Smoke Blessing",
    "fire",
    14,
    1.55,
    "Smoke",
    { name: "Smoke", triggers: [{ on: "turnStart", effects: [{ op: "status", to: "randomEnemy", id: "burn", turns: 2, power: "$" }] }] },
    "basic"
  ),
  blessing(
    "bonfire_blessing",
    "Bonfire Blessing",
    "fire",
    10,
    2.2,
    "Bonfire",
    { name: "Bonfire", triggers: [{ on: "battleStart", effects: [{ op: "status", to: "allAllies", id: "boost", turns: 2, power: "$" }] }] },
    "basic"
  ),
  blessing(
    "sear_blessing",
    "Sear Blessing",
    "fire",
    18,
    1.2,
    "Sear",
    { name: "Sear", triggers: [{ on: "attack", effects: [{ op: "damage", to: "target", pct: "$" }] }] },
    "basic"
  ),
  blessing(
    "spark_blessing",
    "Spark Blessing",
    "fire",
    40,
    0.55,
    "First hit",
    { name: "Spark", mods: [{ mod: "dealPct", pct: "$", when: "firstAttack" }] },
    "basic"
  ),
  blessing(
    "inferno_blessing",
    "Inferno Blessing",
    "fire",
    12,
    2.1,
    "Inferno",
    { name: "Inferno", triggers: [{ on: "turnStart", effects: [{ op: "status", to: "allEnemies", id: "burn", turns: 1, power: "$" }] }] },
    "uncommon"
  ),
  blessing(
    "ashfall_blessing",
    "Ashfall Blessing",
    "fire",
    40,
    0.62,
    "Ashfall",
    { name: "Ashfall", triggers: [{ on: "death", effects: [{ op: "status", to: "allAllies", id: "boost", turns: 3, power: "$" }] }] },
    "uncommon"
  ),
  blessing(
    "scald_blessing",
    "Scald Blessing",
    "fire",
    30,
    0.83,
    "Scald",
    { name: "Scald", triggers: [{ on: "damaged", effects: [{ op: "damage", to: "attacker", pct: "$" }] }] },
    "uncommon"
  ),
  blessing(
    "phoenix_blessing",
    "Phoenix Blessing",
    "fire",
    20,
    1.5,
    "Rebirth",
    { name: "Phoenix", triggers: [{ on: "death", effects: [{ op: "shield", to: "allAllies", pctMax: "$" }] }] },
    "rare"
  ),
  blessing(
    "sunfire_blessing",
    "Sunfire Blessing",
    "fire",
    22,
    1.36,
    "Sunfire",
    { name: "Sunfire", triggers: [{ on: "attack", effects: [{ op: "status", to: "target", id: "burn", turns: 3, power: "$" }] }] },
    "rare"
  ),
  blessing(
    "dragon_blessing",
    "Dragon Blessing",
    "fire",
    30,
    1,
    "Dragon",
    { name: "Dragon", triggers: [{ on: "battleStart", effects: [{ op: "status", to: "self", id: "boost", turns: 3, power: "$" }] }] },
    "rare"
  ),
  blessing(
    "volcano_blessing",
    "Volcano Blessing",
    "fire",
    40,
    0.75,
    "Eruption",
    { name: "Volcano", triggers: [{ on: "kill", effects: [{ op: "damage", to: "allEnemies", pct: "$" }] }] },
    "rare"
  ),
  blessing(
    "molten_blessing",
    "Molten Blessing",
    "fire",
    24,
    1.25,
    "Molten",
    { name: "Molten", triggers: [{ on: "damaged", effects: [{ op: "status", to: "attacker", id: "burn", turns: 3, power: "$" }] }] },
    "rare"
  ),
  material("charcoal", "Charcoal", "fire"),
  // ---------------------------------------------------------------- water: healing and control
  creature(
    "river_otter",
    "River Otter",
    "water",
    22,
    83,
    { name: "Splash", cost: 3, target: "enemy", ai: "always", effects: [hit(120), { op: "heal", to: "weakestAlly", pctMax: 20 }] }
  ),
  creature(
    "reef_crab",
    "Reef Crab",
    "water",
    16,
    116,
    { name: "Shell Up", cost: 4, target: "none", ai: "noShield", effects: [{ op: "shield", to: "self", pctMax: 35 }, { op: "status", to: "self", id: "taunt", turns: 2 }] },
    { name: "Hard Shell", mods: [{ mod: "takePct", pct: -10 }] }
  ),
  creature(
    "snapping_turtle",
    "Snapping Turtle",
    "water",
    23,
    94,
    { name: "Snap", cost: 4, target: "enemy", ai: "always", effects: [hit(230)] }
  ),
  creature(
    "pond_frog",
    "Pond Frog",
    "water",
    22,
    88,
    { name: "Tongue Lash", cost: 4, target: "enemy", ai: "always", effects: [hit(120), { op: "status", to: "target", id: "stun", turns: 1 }] }
  ),
  creature(
    "pike",
    "Pike",
    "water",
    25,
    71,
    { name: "Ambush", cost: 3, target: "none", ai: "always", effects: [{ op: "damage", to: "weakestEnemy", pct: 160 }] },
    { name: "Predator", mods: [{ mod: "dealPct", pct: 30, when: "targetBelowHalf" }] }
  ),
  creature(
    "tide_orca",
    "Tide Orca",
    "water",
    25,
    102,
    { name: "Breach", cost: 4, target: "enemy", ai: "always", effects: [hit(200), { op: "status", to: "target", id: "stun", turns: 1 }] },
    { name: "Hunter", triggers: [{ on: "kill", effects: [{ op: "heal", to: "self", pctMax: 20 }] }] },
    "rare"
  ),
  creature(
    "moon_jelly",
    "Moon Jelly",
    "water",
    21,
    104,
    { name: "Soothing Glow", cost: 3, target: "none", ai: "allyHurt", effects: [{ op: "heal", to: "allAllies", pctMax: 15 }] },
    { name: "Drift", mods: [{ mod: "evadeFirstHit", pct: 40 }] },
    "basic"
  ),
  creature(
    "seahorse",
    "Seahorse",
    "water",
    23,
    92,
    { name: "Bubble", cost: 3, target: "none", ai: "allyHurt", effects: [{ op: "shield", to: "weakestAlly", pctMax: 30 }] },
    { name: "Caretaker", triggers: [{ on: "turnStart", effects: [{ op: "heal", to: "weakestAlly", pctMax: 4 }] }] },
    "basic"
  ),
  creature(
    "ink_octopus",
    "Ink Octopus",
    "water",
    25,
    104,
    { name: "Ink Cloud", cost: 4, target: "none", ai: "twoEnemies", effects: [{ op: "damage", to: "allEnemies", pct: 55 }, { op: "status", to: "allEnemies", id: "weaken", turns: 2, power: 35 }] },
    { name: "Grip", mods: [{ mod: "dealPct", pct: 25, when: "targetBelowHalf" }] },
    "uncommon"
  ),
  creature(
    "manta_ray",
    "Manta Ray",
    "water",
    25,
    92,
    { name: "Tidal Sweep", cost: 4, target: "none", ai: "twoEnemies", effects: [{ op: "damage", to: "allEnemies", pct: 70 }, { op: "heal", to: "allAllies", pctMax: 8 }] },
    { name: "Glide", mods: [{ mod: "evadeFirstHit", pct: 40 }] },
    "uncommon"
  ),
  creature(
    "abyss_shark",
    "Abyss Shark",
    "water",
    29,
    94,
    { name: "Rend", cost: 3, target: "enemy", ai: "always", effects: [hit(105, { hits: 2, leech: 50 })] },
    { name: "Blood Scent", mods: [{ mod: "dealPct", pct: 35, when: "targetBelowHalf" }] },
    "rare"
  ),
  // the creatures of the Advanced Pack
  creature(
    "coral_axolotl",
    "Coral Axolotl",
    "water",
    23,
    106,
    { name: "Regrowth", cost: 3, target: "none", ai: "allyHurt", effects: [{ op: "heal", to: "allAllies", pctMax: 20 }] },
    { name: "Renew", triggers: [{ on: "turnStart", effects: [{ op: "heal", to: "self", pctMax: 6 }] }] },
    "uncommon"
  ),
  creature(
    "frost_penguin",
    "Frost Penguin",
    "water",
    25,
    94,
    { name: "Ice Slide", cost: 4, target: "enemy", ai: "always", effects: [hit(140), { op: "status", to: "target", id: "stun", turns: 1 }] },
    { name: "Huddle", triggers: [{ on: "battleStart", effects: [{ op: "shield", to: "allAllies", pctMax: 10 }] }] },
    "uncommon"
  ),
  creature(
    "storm_marlin",
    "Storm Marlin",
    "water",
    30,
    84,
    { name: "Lance", cost: 3, target: "enemy", ai: "always", effects: [hit(180, { pierce: true })] },
    { name: "Slipstream", mods: [{ mod: "dealPct", pct: 30, when: "targetBelowHalf" }], triggers: [{ on: "kill", effects: [{ op: "charge", to: "self", n: 1 }] }] },
    "rare"
  ),
  creature(
    "kelp_seadragon",
    "Kelp Seadragon",
    "water",
    23,
    108,
    { name: "Kelp Veil", cost: 3, target: "none", ai: "twoAllies", effects: [{ op: "shield", to: "allAllies", pctMax: 24 }] },
    { name: "Camouflage", mods: [{ mod: "evadeFirstHit", pct: 60 }] },
    "rare"
  ),
  creature(
    "pearl_walrus",
    "Pearl Walrus",
    "water",
    24,
    122,
    { name: "Tusk Slam", cost: 4, target: "enemy", ai: "always", effects: [hit(170), { op: "status", to: "self", id: "taunt", turns: 2 }] },
    { name: "Blubber", mods: [{ mod: "takePct", pct: -15 }] },
    "rare"
  ),
  creature(
    "lantern_angler",
    "Lantern Angler",
    "water",
    30,
    100,
    { name: "Lure", cost: 3, target: "none", ai: "always", effects: [{ op: "damage", to: "weakestEnemy", pct: 190, leech: 50 }] },
    { name: "Deep Light", mods: [{ mod: "dealPct", pct: 40, when: "targetBelowHalf" }] },
    "superior"
  ),
  creature(
    "aurora_beluga",
    "Aurora Beluga",
    "water",
    24,
    118,
    { name: "Ice Song", cost: 3, target: "none", ai: "allyHurt", effects: [{ op: "heal", to: "allAllies", pctMax: 20 }, { op: "status", to: "allAllies", id: "boost", turns: 2, power: 20 }] },
    { name: "Echo", triggers: [{ on: "turnStart", effects: [{ op: "heal", to: "weakestAlly", pctMax: 6 }] }] },
    "superior"
  ),
  creature(
    "prism_shrimp",
    "Prism Shrimp",
    "water",
    31,
    92,
    { name: "Prism Punch", cost: 4, target: "enemy", ai: "always", effects: [hit(250, { pierce: true }), { op: "status", to: "target", id: "stun", turns: 1 }] },
    { name: "Quick Claws", mods: [{ mod: "dealPct", pct: 50, when: "firstAttack" }] },
    "superior"
  ),
  creature(
    "glacier_narwhal",
    "Glacier Narwhal",
    "water",
    27,
    110,
    { name: "Ice Lance", cost: 3, target: "enemy", ai: "always", effects: [hit(180), { op: "status", to: "target", id: "weaken", turns: 2, power: 40 }] },
    { name: "Cold Depths", triggers: [{ on: "kill", effects: [{ op: "heal", to: "allAllies", pctMax: 15 }] }] },
    "superior"
  ),
  creature(
    "reed_duck",
    "Reed Duck",
    "water",
    22,
    96,
    { name: "Dabble", cost: 3, target: "enemy", ai: "always", effects: [hit(120), { op: "heal", to: "self", pctMax: 15 }] },
    { name: "Waterproof", mods: [{ mod: "takePct", pct: -10 }] },
    "basic"
  ),
  creature(
    "tide_starfish",
    "Tide Starfish",
    "water",
    19,
    112,
    { name: "Regrow Arm", cost: 3, target: "none", ai: "allyHurt", effects: [{ op: "heal", to: "weakestAlly", pctMax: 30 }] },
    { name: "Rough Skin", triggers: [{ on: "damaged", effects: [{ op: "damage", to: "attacker", pct: 30 }] }] },
    "basic"
  ),
  equipment("coral_shield", "Coral Shield", "water", { health: 15 }),
  blessing(
    "tide_blessing",
    "Tide Blessing",
    "water",
    6,
    3.5,
    "Heal",
    { name: "Tide", triggers: [{ on: "turnStart", effects: [{ op: "heal", to: "self", pctMax: "$" }] }] }
  ),
  equipment("shell_blade", "Shell Blade", "water", { damage: 4 }),
  equipment("kelp_wrap", "Kelp Wrap", "water", { damage: 2, health: 9 }),
  equipment("tidal_trident", "Tidal Trident", "water", { damage: 7, health: 7 }, "rare"),
  blessing(
    "feast_blessing",
    "Feast Blessing",
    "water",
    30,
    1.2,
    "Feast",
    { name: "Feast", triggers: [{ on: "kill", effects: [{ op: "heal", to: "self", pctMax: "$" }] }] }
  ),
  blessing(
    "mend_blessing",
    "Mend Blessing",
    "water",
    3,
    5.5,
    "Mend",
    { name: "Mend", triggers: [{ on: "turnStart", effects: [{ op: "heal", to: "weakestAlly", pctMax: "$" }] }] }
  ),
  // the Basic and Uncommon items
  equipment("pearl_ring", "Pearl Ring", "water", { damage: 2, health: 13 }, "basic"),
  equipment("wave_buckler", "Wave Buckler", "water", { health: 21 }, "basic"),
  blessing(
    "spring_blessing",
    "Spring Blessing",
    "water",
    5,
    4.4,
    "Spring",
    { name: "Spring", triggers: [{ on: "damaged", effects: [{ op: "heal", to: "self", pctMax: "$" }] }] },
    "basic"
  ),
  equipment("frost_spear", "Frost Spear", "water", { damage: 6, health: 3 }, "uncommon"),
  blessing(
    "frost_blessing",
    "Frost Blessing",
    "water",
    18,
    1.35,
    "Chill",
    { name: "Frost", triggers: [{ on: "attack", effects: [{ op: "status", to: "target", id: "weaken", turns: 1, power: "$" }] }] },
    "uncommon"
  ),
  blessing(
    "rain_blessing",
    "Rain Blessing",
    "water",
    16,
    3,
    "Rain",
    { name: "Rain", triggers: [{ on: "kill", effects: [{ op: "heal", to: "allAllies", pctMax: "$" }] }] },
    "uncommon"
  ),
  // five of every rarity, for expeditions (2026-12-13)
  equipment("coral_dagger", "Coral Dagger", "water", { damage: 3, health: 4 }),
  equipment("seal_cloak", "Seal Cloak", "water", { damage: 1, health: 12 }),
  equipment("harpoon", "Harpoon", "water", { damage: 5, health: 1 }, "basic"),
  equipment("shell_helm", "Shell Helm", "water", { damage: 1, health: 17 }, "basic"),
  equipment("tide_amulet", "Tide Amulet", "water", { damage: 3, health: 9 }, "basic"),
  equipment("anchor_flail", "Anchor Flail", "water", { damage: 6, health: 2 }, "uncommon"),
  equipment("turtle_shield", "Turtle Shield", "water", { damage: 1, health: 22 }, "uncommon"),
  equipment("diver_helm", "Diver Helm", "water", { damage: 3, health: 14 }, "uncommon"),
  equipment("frost_bow", "Frost Bow", "water", { damage: 5, health: 6 }, "uncommon"),
  equipment("abyss_blade", "Abyss Blade", "water", { damage: 8, health: 3 }, "rare"),
  equipment("pearl_mail", "Pearl Mail", "water", { damage: 2, health: 27 }, "rare"),
  equipment("kraken_whip", "Kraken Whip", "water", { damage: 7, health: 7 }, "rare"),
  equipment("coral_crown", "Coral Crown", "water", { damage: 4, health: 19 }, "rare"),
  blessing(
    "bubble_blessing",
    "Bubble Blessing",
    "water",
    4,
    2.4,
    "Bubble",
    { name: "Bubble", triggers: [{ on: "damaged", effects: [{ op: "shield", to: "self", pctMax: "$" }] }] }
  ),
  blessing(
    "wave_blessing",
    "Wave Blessing",
    "water",
    16,
    1.2,
    "Wave",
    { name: "Wave", triggers: [{ on: "battleStart", effects: [{ op: "status", to: "allEnemies", id: "weaken", turns: 1, power: "$" }] }] }
  ),
  blessing(
    "brook_blessing",
    "Brook Blessing",
    "water",
    3,
    7.3,
    "Brook",
    { name: "Brook", triggers: [{ on: "turnStart", effects: [{ op: "heal", to: "allAllies", pctMax: "$" }] }] },
    "basic"
  ),
  blessing(
    "riptide_blessing",
    "Riptide Blessing",
    "water",
    11,
    2,
    "Riptide",
    { name: "Riptide", triggers: [{ on: "attack", effects: [{ op: "status", to: "target", id: "weaken", turns: 2, power: "$" }] }] },
    "basic"
  ),
  blessing(
    "shark_blessing",
    "Shark Blessing",
    "water",
    22,
    1,
    "Shark",
    { name: "Shark", mods: [{ mod: "dealPct", pct: "$", when: "targetBelowHalf" }] },
    "basic"
  ),
  blessing(
    "eddy_blessing",
    "Eddy Blessing",
    "water",
    22,
    1,
    "Eddy",
    { name: "Eddy", triggers: [{ on: "kill", effects: [{ op: "status", to: "allEnemies", id: "weaken", turns: 2, power: "$" }] }] },
    "basic"
  ),
  blessing(
    "glacier_blessing",
    "Glacier Blessing",
    "water",
    25,
    1,
    "Glacier",
    { name: "Glacier", triggers: [{ on: "battleStart", effects: [{ op: "shield", to: "self", pctMax: "$" }] }] },
    "uncommon"
  ),
  blessing(
    "monsoon_blessing",
    "Monsoon Blessing",
    "water",
    25,
    1,
    "Monsoon",
    { name: "Monsoon", triggers: [{ on: "death", effects: [{ op: "shield", to: "allAllies", pctMax: "$" }] }] },
    "uncommon"
  ),
  blessing(
    "hail_blessing",
    "Hail Blessing",
    "water",
    25,
    1,
    "Hail",
    { name: "Hail", triggers: [{ on: "turnStart", effects: [{ op: "damage", to: "randomEnemy", pct: "$" }] }] },
    "uncommon"
  ),
  blessing(
    "abyss_blessing",
    "Abyss Blessing",
    "water",
    15,
    2,
    "Abyss",
    { name: "Abyss", triggers: [{ on: "battleStart", effects: [{ op: "status", to: "allEnemies", id: "weaken", turns: 2, power: "$" }] }] },
    "rare"
  ),
  blessing(
    "kraken_blessing",
    "Kraken Blessing",
    "water",
    15,
    2,
    "Kraken",
    { name: "Kraken", triggers: [{ on: "attack", effects: [{ op: "status", to: "target", id: "weaken", turns: 2, power: "$" }] }] },
    "rare"
  ),
  blessing(
    "pearl_blessing",
    "Pearl Blessing",
    "water",
    9,
    3.35,
    "Pearl",
    { name: "Pearl", triggers: [{ on: "turnStart", effects: [{ op: "heal", to: "self", pctMax: "$" }] }] },
    "rare"
  ),
  blessing(
    "tsunami_blessing",
    "Tsunami Blessing",
    "water",
    18,
    1,
    "Tsunami",
    { name: "Tsunami", triggers: [{ on: "battleStart", effects: [{ op: "damage", to: "allEnemies", pct: "$" }] }] },
    "rare"
  ),
  blessing(
    "siren_blessing",
    "Siren Blessing",
    "water",
    8,
    3.75,
    "Siren",
    { name: "Siren", triggers: [{ on: "attack", effects: [{ op: "heal", to: "self", pctMax: "$" }] }] },
    "rare"
  ),
  { ...material("driftwood", "Driftwood", "water", "junk", "water"), type: "wood" },
  // ---------------------------------------------------------------- earth: shields and staying power
  creature(
    "wild_boar",
    "Wild Boar",
    "earth",
    20,
    92,
    { name: "Charge", cost: 3, target: "enemy", ai: "always", effects: [hit(170)] },
    { name: "Enrage", mods: [{ mod: "dealPct", pct: 30, when: "selfBelowHalf" }] }
  ),
  creature(
    "stag_beetle",
    "Stag Beetle",
    "earth",
    19,
    100,
    { name: "Pincer", cost: 4, target: "enemy", ai: "always", effects: [hit(120), { op: "status", to: "target", id: "weaken", turns: 2, power: 40 }] },
    { name: "Carapace", triggers: [{ on: "battleStart", effects: [{ op: "shield", to: "self", pctMax: 20 }] }] }
  ),
  creature(
    "burrow_mole",
    "Burrow Mole",
    "earth",
    22,
    88,
    { name: "Burrow", cost: 3, target: "none", ai: "noShield", effects: [{ op: "shield", to: "self", pctMax: 30 }, { op: "status", to: "self", id: "primed", turns: 3 }] }
  ),
  creature(
    "badger",
    "Badger",
    "earth",
    23,
    81,
    { name: "Maul", cost: 3, target: "enemy", ai: "always", effects: [hit(95, { hits: 2 })] },
    { name: "Fearless", mods: [{ mod: "dealPct", pct: 25, when: "targetMoreHealth" }] }
  ),
  creature(
    "hedgehog",
    "Hedgehog",
    "earth",
    18,
    95,
    { name: "Quill Burst", cost: 4, target: "none", ai: "twoEnemies", effects: [{ op: "damage", to: "allEnemies", pct: 80 }] },
    { name: "Spines", triggers: [{ on: "damaged", effects: [{ op: "damage", to: "attacker", pct: 50 }] }] }
  ),
  creature(
    "moss_bear",
    "Moss Bear",
    "earth",
    22,
    120,
    { name: "Hunker", cost: 4, target: "none", ai: "noShield", effects: [{ op: "heal", to: "self", pctMax: 25 }, { op: "shield", to: "self", pctMax: 25 }] },
    { name: "Thick Hide", mods: [{ mod: "takePct", pct: -15 }] },
    "rare"
  ),
  creature(
    "armadillo",
    "Armadillo",
    "earth",
    18,
    112,
    { name: "Rollout", cost: 3, target: "enemy", ai: "always", effects: [hit(140), { op: "shield", to: "self", pctMax: 20 }] },
    { name: "Plates", mods: [{ mod: "takePct", pct: -10 }] },
    "basic"
  ),
  creature(
    "rock_goat",
    "Rock Goat",
    "earth",
    23,
    82,
    { name: "Headbutt", cost: 4, target: "enemy", ai: "always", effects: [hit(140), { op: "status", to: "target", id: "stun", turns: 1 }] },
    { name: "Sure-footed", mods: [{ mod: "evadeFirstHit", pct: 30 }] },
    "basic"
  ),
  creature(
    "timber_wolf",
    "Timber Wolf",
    "earth",
    26,
    90,
    { name: "Savage Bite", cost: 3, target: "enemy", ai: "always", effects: [hit(160, { leech: 50 })] },
    { name: "Pack Hunter", mods: [{ mod: "auraDealPct", pct: 12 }] },
    "uncommon"
  ),
  creature(
    "bramble_stag",
    "Bramble Stag",
    "earth",
    22,
    110,
    { name: "Thorn Guard", cost: 4, target: "none", ai: "twoAllies", effects: [{ op: "shield", to: "allAllies", pctMax: 18 }] },
    { name: "Antlers", triggers: [{ on: "damaged", effects: [{ op: "damage", to: "attacker", pct: 40 }] }] },
    "uncommon"
  ),
  creature(
    "mammoth",
    "Mammoth",
    "earth",
    20,
    114,
    { name: "Trample", cost: 4, target: "none", ai: "twoEnemies", effects: [{ op: "damage", to: "allEnemies", pct: 75 }] },
    { name: "Bulwark", mods: [{ mod: "takePct", pct: -10 }], triggers: [{ on: "battleStart", effects: [{ op: "status", to: "self", id: "taunt", turns: 2 }] }] },
    "rare"
  ),
  // the creatures of the Advanced Pack
  creature(
    "thorn_porcupine",
    "Thorn Porcupine",
    "earth",
    22,
    104,
    { name: "Quill Volley", cost: 3, target: "none", ai: "always", effects: [{ op: "damage", to: "randomEnemy", pct: 70, hits: 3 }] },
    { name: "Barbs", triggers: [{ on: "damaged", effects: [{ op: "damage", to: "attacker", pct: 60 }] }] },
    "uncommon"
  ),
  creature(
    "mud_hippo",
    "Mud Hippo",
    "earth",
    23,
    112,
    { name: "Wallow", cost: 4, target: "enemy", ai: "always", effects: [hit(160), { op: "status", to: "self", id: "taunt", turns: 2 }] },
    { name: "Mud Coat", triggers: [{ on: "battleStart", effects: [{ op: "shield", to: "self", pctMax: 25 }] }] },
    "uncommon"
  ),
  creature(
    "granite_rhino",
    "Granite Rhino",
    "earth",
    26,
    112,
    { name: "Horn Charge", cost: 4, target: "enemy", ai: "always", effects: [hit(210), { op: "status", to: "target", id: "stun", turns: 1 }] },
    { name: "Granite Hide", mods: [{ mod: "takePct", pct: -15 }] },
    "rare"
  ),
  creature(
    "jade_mantis",
    "Jade Mantis",
    "earth",
    28,
    80,
    { name: "Twin Scythes", cost: 3, target: "enemy", ai: "always", effects: [hit(95, { hits: 2, pierce: true })] },
    { name: "Still as Jade", mods: [{ mod: "evadeFirstHit", pct: 25 }, { mod: "dealPct", pct: 20, when: "targetMoreHealth" }] },
    "rare"
  ),
  creature(
    "oak_gorilla",
    "Oak Gorilla",
    "earth",
    25,
    116,
    { name: "Chest Beat", cost: 4, target: "none", ai: "twoAllies", effects: [{ op: "status", to: "allAllies", id: "boost", turns: 2, power: 30 }, { op: "shield", to: "allAllies", pctMax: 12 }] },
    { name: "Silverback", mods: [{ mod: "auraDealPct", pct: 12 }] },
    "rare"
  ),
  creature(
    "geode_tortoise",
    "Geode Tortoise",
    "earth",
    22,
    136,
    { name: "Crystal Shell", cost: 4, target: "none", ai: "noShield", effects: [{ op: "shield", to: "allAllies", pctMax: 22 }, { op: "status", to: "self", id: "taunt", turns: 2 }] },
    { name: "Geode", mods: [{ mod: "takePct", pct: -12 }], triggers: [{ on: "damaged", effects: [{ op: "damage", to: "attacker", pct: 30 }] }] },
    "superior"
  ),
  creature(
    "bloom_chameleon",
    "Bloom Chameleon",
    "earth",
    27,
    108,
    { name: "Petal Burst", cost: 4, target: "none", ai: "twoEnemies", effects: [{ op: "damage", to: "allEnemies", pct: 85 }, { op: "shield", to: "allAllies", pctMax: 15 }] },
    { name: "Blend In", mods: [{ mod: "evadeFirstHit", pct: 45 }] },
    "superior"
  ),
  creature(
    "crystal_pangolin",
    "Crystal Pangolin",
    "earth",
    26,
    112,
    { name: "Roll Up", cost: 3, target: "enemy", ai: "always", effects: [hit(150), { op: "shield", to: "self", pctMax: 20 }] },
    { name: "Crystal Scales", mods: [{ mod: "takePct", pct: -10 }], triggers: [{ on: "battleStart", effects: [{ op: "shield", to: "self", pctMax: 12 }] }] },
    "superior"
  ),
  creature(
    "dust_meerkat",
    "Dust Meerkat",
    "earth",
    23,
    88,
    { name: "Lookout", cost: 3, target: "none", ai: "twoAllies", effects: [{ op: "shield", to: "allAllies", pctMax: 16 }] },
    { name: "Sentry", mods: [{ mod: "auraDealPct", pct: 8 }] },
    "basic"
  ),
  creature(
    "leaf_ladybug",
    "Leaf Ladybug",
    "earth",
    21,
    98,
    { name: "Nibble", cost: 3, target: "enemy", ai: "always", effects: [hit(130, { leech: 60 })] },
    { name: "Spotted Shell", triggers: [{ on: "battleStart", effects: [{ op: "shield", to: "self", pctMax: 20 }] }] },
    "basic"
  ),
  equipment("oak_club", "Oak Club", "earth", { damage: 3, health: 6 }),
  blessing(
    "root_blessing",
    "Root Blessing",
    "earth",
    19,
    1,
    "Shield",
    { name: "Root", triggers: [{ on: "battleStart", effects: [{ op: "shield", to: "self", pctMax: "$" }] }] }
  ),
  equipment("stone_helm", "Stone Helm", "earth", { health: 16 }),
  equipment("thorn_whip", "Thorn Whip", "earth", { damage: 4 }),
  equipment("ironbark_shield", "Ironbark Shield", "earth", { damage: 3, health: 23 }, "rare"),
  blessing(
    "thorn_blessing",
    "Thorn Blessing",
    "earth",
    26,
    0.75,
    "Thorns",
    { name: "Thorn", triggers: [{ on: "damaged", effects: [{ op: "damage", to: "attacker", pct: "$" }] }] }
  ),
  blessing(
    "stone_blessing",
    "Stone Blessing",
    "earth",
    22,
    0.9,
    "Stone",
    { name: "Stone", mods: [{ mod: "evadeFirstHit", pct: "$" }] }
  ),
  // the Basic and Uncommon items
  equipment("flint_axe", "Flint Axe", "earth", { damage: 5 }, "basic"),
  equipment("bark_vest", "Bark Vest", "earth", { damage: 1, health: 17 }, "basic"),
  blessing(
    "boulder_blessing",
    "Boulder Blessing",
    "earth",
    22,
    1,
    "Slayer",
    { name: "Boulder", mods: [{ mod: "dealPct", pct: "$", when: "targetMoreHealth" }] },
    "basic"
  ),
  equipment("crystal_mace", "Crystal Mace", "earth", { damage: 4, health: 10 }, "uncommon"),
  blessing(
    "quake_blessing",
    "Quake Blessing",
    "earth",
    55,
    0.45,
    "Quake",
    { name: "Quake", triggers: [{ on: "death", effects: [{ op: "damage", to: "allEnemies", pct: "$" }] }] },
    "uncommon"
  ),
  blessing(
    "bastion_blessing",
    "Bastion Blessing",
    "earth",
    20,
    1.25,
    "Bastion",
    { name: "Bastion", triggers: [{ on: "kill", effects: [{ op: "shield", to: "self", pctMax: "$" }] }] },
    "uncommon"
  ),
  // five of every rarity, for expeditions (2026-12-13)
  equipment("antler_knife", "Antler Knife", "earth", { damage: 3, health: 4 }),
  equipment("moss_boots", "Moss Boots", "earth", { damage: 1, health: 12 }),
  equipment("granite_maul", "Granite Maul", "earth", { damage: 5, health: 1 }, "basic"),
  equipment("root_bracers", "Root Bracers", "earth", { damage: 3, health: 9 }, "basic"),
  equipment("pine_shield", "Pine Shield", "earth", { damage: 1, health: 17 }, "basic"),
  equipment("jade_sword", "Jade Sword", "earth", { damage: 6, health: 2 }, "uncommon"),
  equipment("boulder_shield", "Boulder Shield", "earth", { damage: 1, health: 22 }, "uncommon"),
  equipment("stag_helm", "Stag Helm", "earth", { damage: 3, health: 14 }, "uncommon"),
  equipment("thorn_bow", "Thorn Bow", "earth", { damage: 5, health: 6 }, "uncommon"),
  equipment("mountain_axe", "Mountain Axe", "earth", { damage: 8, health: 3 }, "rare"),
  equipment("golem_plate", "Golem Plate", "earth", { damage: 2, health: 27 }, "rare"),
  equipment("geode_staff", "Geode Staff", "earth", { damage: 7, health: 7 }, "rare"),
  equipment("oak_crown", "Oak Crown", "earth", { damage: 4, health: 19 }, "rare"),
  blessing(
    "moss_blessing",
    "Moss Blessing",
    "earth",
    5,
    3.9,
    "Moss",
    { name: "Moss", triggers: [{ on: "turnStart", effects: [{ op: "shield", to: "self", pctMax: "$" }] }] }
  ),
  blessing(
    "mud_blessing",
    "Mud Blessing",
    "earth",
    14,
    1.35,
    "Mud",
    { name: "Mud", triggers: [{ on: "attack", effects: [{ op: "status", to: "target", id: "weaken", turns: 1, power: "$" }] }] }
  ),
  blessing(
    "rubble_blessing",
    "Rubble Blessing",
    "earth",
    28,
    0.78,
    "Rubble",
    { name: "Rubble", triggers: [{ on: "kill", effects: [{ op: "damage", to: "allEnemies", pct: "$" }] }] },
    "basic"
  ),
  blessing(
    "grove_blessing",
    "Grove Blessing",
    "earth",
    4,
    5.5,
    "Grove",
    { name: "Grove", triggers: [{ on: "turnStart", effects: [{ op: "heal", to: "weakestAlly", pctMax: "$" }] }] },
    "basic"
  ),
  blessing(
    "oak_blessing",
    "Oak Blessing",
    "earth",
    22,
    1,
    "Oak",
    { name: "Oak", triggers: [{ on: "battleStart", effects: [{ op: "shield", to: "self", pctMax: "$" }] }] },
    "basic"
  ),
  blessing(
    "tremor_blessing",
    "Tremor Blessing",
    "earth",
    9,
    2.45,
    "Tremor",
    { name: "Tremor", triggers: [{ on: "battleStart", effects: [{ op: "status", to: "allEnemies", id: "weaken", turns: 2, power: "$" }] }] },
    "basic"
  ),
  blessing(
    "bramble_blessing",
    "Bramble Blessing",
    "earth",
    33,
    0.75,
    "Bramble",
    { name: "Bramble", triggers: [{ on: "damaged", effects: [{ op: "damage", to: "attacker", pct: "$" }] }] },
    "uncommon"
  ),
  blessing(
    "geode_blessing",
    "Geode Blessing",
    "earth",
    9,
    2.75,
    "Geode",
    { name: "Geode", triggers: [{ on: "battleStart", effects: [{ op: "shield", to: "allAllies", pctMax: "$" }] }] },
    "uncommon"
  ),
  blessing(
    "golem_blessing",
    "Golem Blessing",
    "earth",
    21,
    1.2,
    "Golem",
    { name: "Golem", triggers: [{ on: "kill", effects: [{ op: "heal", to: "self", pctMax: "$" }] }] },
    "uncommon"
  ),
  blessing(
    "titan_blessing",
    "Titan Blessing",
    "earth",
    11,
    2.75,
    "Titan",
    { name: "Titan", triggers: [{ on: "battleStart", effects: [{ op: "shield", to: "allAllies", pctMax: "$" }] }] },
    "rare"
  ),
  blessing(
    "peak_blessing",
    "Peak Blessing",
    "earth",
    30,
    1,
    "Peak",
    { name: "Peak", mods: [{ mod: "dealPct", pct: "$", when: "targetMoreHealth" }] },
    "rare"
  ),
  blessing(
    "quartz_blessing",
    "Quartz Blessing",
    "earth",
    6,
    2.5,
    "Quartz",
    { name: "Quartz", triggers: [{ on: "damaged", effects: [{ op: "shield", to: "self", pctMax: "$" }] }] },
    "rare"
  ),
  blessing(
    "rift_blessing",
    "Rift Blessing",
    "earth",
    66,
    0.45,
    "Rift",
    { name: "Rift", triggers: [{ on: "death", effects: [{ op: "damage", to: "allEnemies", pct: "$" }] }] },
    "rare"
  ),
  blessing(
    "verdant_blessing",
    "Verdant Blessing",
    "earth",
    4,
    7.3,
    "Verdant",
    { name: "Verdant", triggers: [{ on: "turnStart", effects: [{ op: "heal", to: "allAllies", pctMax: "$" }] }] },
    "rare"
  ),
  { ...material("pebble", "Pebble", "earth", "junk", "rock"), type: "stone" },
  // ---------------------------------------------------------------- air: speed and support
  creature(
    "gale_hawk",
    "Gale Hawk",
    "air",
    26,
    69,
    { name: "Dive", cost: 3, target: "enemy", ai: "always", effects: [hit(170, { pierce: true })] }
  ),
  creature(
    "storm_owl",
    "Storm Owl",
    "air",
    21,
    85,
    { name: "Thunderclap", cost: 4, target: "none", ai: "twoEnemies", effects: [{ op: "damage", to: "allEnemies", pct: 70 }, { op: "status", to: "allEnemies", id: "weaken", turns: 1, power: 20 }] },
    { name: "Watchful", mods: [{ mod: "auraDealPct", pct: 10 }] }
  ),
  creature(
    "dragonfly",
    "Dragonfly",
    "air",
    19,
    66,
    { name: "Dart", cost: 2, target: "none", ai: "always", effects: [{ op: "damage", to: "randomEnemy", pct: 85, hits: 2 }] },
    { name: "Evasive", mods: [{ mod: "evadeFirstHit", pct: 50 }] }
  ),
  creature(
    "dusk_bat",
    "Dusk Bat",
    "air",
    22,
    76,
    { name: "Drain", cost: 3, target: "enemy", ai: "always", effects: [hit(130, { leech: 100 })] }
  ),
  creature(
    "cloud_swift",
    "Cloud Swift",
    "air",
    24,
    83,
    { name: "Tailwind", cost: 3, target: "none", ai: "twoAllies", effects: [{ op: "status", to: "allAllies", id: "boost", turns: 2, power: 40 }] }
  ),
  creature(
    "thunder_eagle",
    "Thunder Eagle",
    "air",
    29,
    78,
    { name: "Skystrike", cost: 3, target: "enemy", ai: "always", effects: [hit(190, { pierce: true })] },
    { name: "Swift", mods: [{ mod: "evadeFirstHit", pct: 40 }] },
    "rare"
  ),
  creature(
    "sky_squirrel",
    "Sky Squirrel",
    "air",
    24,
    84,
    { name: "Acorn Toss", cost: 3, target: "none", ai: "always", effects: [{ op: "damage", to: "weakestEnemy", pct: 150 }] },
    { name: "Stash", triggers: [{ on: "turnStart", effects: [{ op: "heal", to: "self", pctMax: 5 }] }] },
    "basic"
  ),
  creature(
    "swallowtail",
    "Swallowtail",
    "air",
    21,
    88,
    { name: "Pollen Cloud", cost: 3, target: "none", ai: "twoEnemies", effects: [{ op: "status", to: "allEnemies", id: "weaken", turns: 2, power: 25 }, { op: "heal", to: "allAllies", pctMax: 6 }] },
    { name: "Flutter", mods: [{ mod: "evadeFirstHit", pct: 50 }] },
    "basic"
  ),
  creature(
    "mist_crane",
    "Mist Crane",
    "air",
    24,
    86,
    { name: "Spear Beak", cost: 3, target: "enemy", ai: "always", effects: [hit(160, { pierce: true })] },
    { name: "Mist Veil", triggers: [{ on: "battleStart", effects: [{ op: "shield", to: "allAllies", pctMax: 10 }] }] },
    "uncommon"
  ),
  creature(
    "storm_raven",
    "Storm Raven",
    "air",
    27,
    80,
    { name: "Hex", cost: 3, target: "enemy", ai: "always", effects: [hit(125), { op: "status", to: "target", id: "weaken", turns: 2, power: 35 }] },
    { name: "Scavenger", triggers: [{ on: "kill", effects: [{ op: "heal", to: "self", pctMax: 25 }, { op: "charge", to: "self", n: 1 }] }] },
    "uncommon"
  ),
  creature(
    "tempest_condor",
    "Tempest Condor",
    "air",
    28,
    98,
    { name: "Wingbeat", cost: 4, target: "none", ai: "twoEnemies", effects: [{ op: "damage", to: "allEnemies", pct: 80, pierce: true }] },
    { name: "Majesty", mods: [{ mod: "auraDealPct", pct: 15 }] },
    "rare"
  ),
  // the creatures of the Advanced Pack
  creature(
    "zip_hummingbird",
    "Zip Hummingbird",
    "air",
    24,
    78,
    { name: "Needle", cost: 2, target: "enemy", ai: "always", effects: [hit(120, { pierce: true })] },
    { name: "Blur", mods: [{ mod: "evadeFirstHit", pct: 60 }] },
    "uncommon"
  ),
  creature(
    "drift_pelican",
    "Drift Pelican",
    "air",
    23,
    102,
    { name: "Scoop", cost: 3, target: "enemy", ai: "always", effects: [hit(130), { op: "heal", to: "weakestAlly", pctMax: 20 }] },
    { name: "Big Bill", triggers: [{ on: "kill", effects: [{ op: "heal", to: "allAllies", pctMax: 10 }] }] },
    "uncommon"
  ),
  creature(
    "zephyr_peacock",
    "Zephyr Peacock",
    "air",
    24,
    104,
    { name: "Dazzle", cost: 4, target: "none", ai: "twoEnemies", effects: [{ op: "status", to: "allEnemies", id: "weaken", turns: 2, power: 35 }, { op: "status", to: "allAllies", id: "boost", turns: 2, power: 25 }] },
    { name: "Fan", mods: [{ mod: "evadeFirstHit", pct: 40 }] },
    "rare"
  ),
  creature(
    "storm_petrel",
    "Storm Petrel",
    "air",
    28,
    86,
    { name: "Storm Skim", cost: 3, target: "none", ai: "always", effects: [{ op: "damage", to: "randomEnemy", pct: 90, hits: 3 }] },
    { name: "Stormborn", triggers: [{ on: "kill", effects: [{ op: "charge", to: "self", n: 1 }, { op: "status", to: "self", id: "boost", turns: 2, power: 25 }] }] },
    "rare"
  ),
  creature(
    "gale_frigatebird",
    "Gale Frigatebird",
    "air",
    31,
    94,
    { name: "Plunder", cost: 3, target: "enemy", ai: "always", effects: [hit(170, { pierce: true, leech: 60 })] },
    { name: "Sky Pirate", triggers: [{ on: "kill", effects: [{ op: "heal", to: "self", pctMax: 15 }, { op: "charge", to: "self", n: 2 }] }] },
    "superior"
  ),
  creature(
    "paradise_bird",
    "Paradise Bird",
    "air",
    26,
    104,
    { name: "Courtship Dance", cost: 4, target: "none", ai: "twoEnemies", effects: [{ op: "damage", to: "allEnemies", pct: 85 }, { op: "status", to: "allEnemies", id: "weaken", turns: 2, power: 35 }] },
    { name: "Radiance", mods: [{ mod: "auraDealPct", pct: 18 }] },
    "superior"
  ),
  creature(
    "gale_quetzal",
    "Gale Quetzal",
    "air",
    29,
    98,
    { name: "Emerald Dive", cost: 3, target: "enemy", ai: "always", effects: [hit(200, { pierce: true })] },
    { name: "Long Tail", triggers: [{ on: "battleStart", effects: [{ op: "status", to: "allAllies", id: "boost", turns: 2, power: 20 }] }] },
    "superior"
  ),
  creature(
    "aurora_swan",
    "Aurora Swan",
    "air",
    25,
    112,
    { name: "Aurora", cost: 3, target: "none", ai: "twoAllies", effects: [{ op: "status", to: "allAllies", id: "boost", turns: 2, power: 35 }, { op: "heal", to: "allAllies", pctMax: 10 }] },
    { name: "Grace", mods: [{ mod: "evadeFirstHit", pct: 50 }] },
    "superior"
  ),
  creature(
    "breeze_sparrow",
    "Breeze Sparrow",
    "air",
    23,
    84,
    { name: "Peck Peck", cost: 3, target: "enemy", ai: "always", effects: [hit(80, { hits: 2 }), { op: "status", to: "target", id: "weaken", turns: 1, power: 25 }] },
    { name: "Nimble", mods: [{ mod: "evadeFirstHit", pct: 40 }] },
    "basic"
  ),
  creature(
    "squall_gull",
    "Squall Gull",
    "air",
    25,
    86,
    { name: "Snatch", cost: 3, target: "enemy", ai: "always", effects: [hit(155, { pierce: true })] },
    { name: "Scrounger", triggers: [{ on: "kill", effects: [{ op: "heal", to: "self", pctMax: 20 }] }] },
    "basic"
  ),
  equipment("feather_cloak", "Feather Cloak", "air", { damage: 1, health: 10 }),
  blessing(
    "gale_blessing",
    "Gale Blessing",
    "air",
    48,
    0.4,
    "First hit",
    { name: "Gale", mods: [{ mod: "dealPct", pct: "$", when: "firstAttack" }] }
  ),
  equipment("talon_blade", "Talon Blade", "air", { damage: 4 }),
  equipment("cloud_charm", "Cloud Charm", "air", { health: 15 }),
  equipment("storm_crown", "Storm Crown", "air", { damage: 5, health: 15 }, "rare"),
  blessing(
    "rally_blessing",
    "Rally Blessing",
    "air",
    6,
    3.5,
    "Rally",
    { name: "Rally", mods: [{ mod: "auraDealPct", pct: "$" }] }
  ),
  blessing(
    "finish_blessing",
    "Finish Blessing",
    "air",
    19,
    1,
    "Finish",
    { name: "Finish", mods: [{ mod: "dealPct", pct: "$", when: "targetBelowHalf" }] }
  ),
  // the Basic and Uncommon items
  equipment("sky_bow", "Sky Bow", "air", { damage: 5 }, "basic"),
  equipment("cloud_cape", "Cloud Cape", "air", { damage: 2, health: 13 }, "basic"),
  blessing(
    "updraft_blessing",
    "Updraft Blessing",
    "air",
    8,
    2.75,
    "Updraft",
    { name: "Updraft", triggers: [{ on: "battleStart", effects: [{ op: "shield", to: "allAllies", pctMax: "$" }] }] },
    "basic"
  ),
  equipment("lightning_rod", "Lightning Rod", "air", { damage: 6, health: 3 }, "uncommon"),
  blessing(
    "storm_blessing",
    "Storm Blessing",
    "air",
    22,
    1.1,
    "Spark",
    { name: "Storm", triggers: [{ on: "attack", effects: [{ op: "damage", to: "randomEnemy", pct: "$" }] }] },
    "uncommon"
  ),
  blessing(
    "squall_blessing",
    "Squall Blessing",
    "air",
    20,
    1.25,
    "Squall",
    { name: "Squall", triggers: [{ on: "damaged", effects: [{ op: "status", to: "attacker", id: "weaken", turns: 1, power: "$" }] }] },
    "uncommon"
  ),
  // five of every rarity, for expeditions (2026-12-13)
  equipment("quill_dagger", "Quill Dagger", "air", { damage: 3, health: 4 }),
  equipment("wing_boots", "Wing Boots", "air", { damage: 1, health: 12 }),
  equipment("storm_spear", "Storm Spear", "air", { damage: 5, health: 1 }, "basic"),
  equipment("sky_amulet", "Sky Amulet", "air", { damage: 3, health: 9 }, "basic"),
  equipment("cloud_helm", "Cloud Helm", "air", { damage: 1, health: 17 }, "basic"),
  equipment("thunder_axe", "Thunder Axe", "air", { damage: 6, health: 2 }, "uncommon"),
  equipment("gale_shield", "Gale Shield", "air", { damage: 1, health: 22 }, "uncommon"),
  equipment("hawk_helm", "Hawk Helm", "air", { damage: 3, health: 14 }, "uncommon"),
  equipment("zephyr_staff", "Zephyr Staff", "air", { damage: 5, health: 6 }, "uncommon"),
  equipment("tempest_blade", "Tempest Blade", "air", { damage: 8, health: 3 }, "rare"),
  equipment("griffin_mail", "Griffin Mail", "air", { damage: 2, health: 27 }, "rare"),
  equipment("storm_bow", "Storm Bow", "air", { damage: 7, health: 7 }, "rare"),
  equipment("wing_mantle", "Wing Mantle", "air", { damage: 4, health: 19 }, "rare"),
  blessing(
    "breeze_blessing",
    "Breeze Blessing",
    "air",
    19,
    1,
    "Breeze",
    { name: "Breeze", triggers: [{ on: "battleStart", effects: [{ op: "status", to: "self", id: "boost", turns: 2, power: "$" }] }] }
  ),
  blessing(
    "feather_blessing",
    "Feather Blessing",
    "air",
    22,
    0.9,
    "Feather",
    { name: "Feather", mods: [{ mod: "evadeFirstHit", pct: "$" }] }
  ),
  blessing(
    "swift_blessing",
    "Swift Blessing",
    "air",
    23,
    0.95,
    "Swift",
    { name: "Swift", triggers: [{ on: "kill", effects: [{ op: "status", to: "self", id: "boost", turns: 2, power: "$" }] }] },
    "basic"
  ),
  blessing(
    "gust_blessing",
    "Gust Blessing",
    "air",
    16,
    1.35,
    "Gust",
    { name: "Gust", triggers: [{ on: "attack", effects: [{ op: "status", to: "target", id: "weaken", turns: 1, power: "$" }] }] },
    "basic"
  ),
  blessing(
    "thunder_blessing",
    "Thunder Blessing",
    "air",
    29,
    0.75,
    "Thunder",
    { name: "Thunder", triggers: [{ on: "damaged", effects: [{ op: "damage", to: "attacker", pct: "$" }] }] },
    "basic"
  ),
  blessing(
    "cloud_blessing",
    "Cloud Blessing",
    "air",
    4,
    2.4,
    "Cloud",
    { name: "Cloud", triggers: [{ on: "damaged", effects: [{ op: "shield", to: "self", pctMax: "$" }] }] },
    "basic"
  ),
  blessing(
    "cyclone_blessing",
    "Cyclone Blessing",
    "air",
    33,
    0.75,
    "Cyclone",
    { name: "Cyclone", triggers: [{ on: "kill", effects: [{ op: "damage", to: "allEnemies", pct: "$" }] }] },
    "uncommon"
  ),
  blessing(
    "zephyr_blessing",
    "Zephyr Blessing",
    "air",
    5,
    5,
    "Zephyr",
    { name: "Zephyr", triggers: [{ on: "turnStart", effects: [{ op: "heal", to: "weakestAlly", pctMax: "$" }] }] },
    "uncommon"
  ),
  blessing(
    "soar_blessing",
    "Soar Blessing",
    "air",
    28,
    0.9,
    "Soar",
    { name: "Soar", mods: [{ mod: "evadeFirstHit", pct: "$" }] },
    "uncommon"
  ),
  blessing(
    "tempest_blessing",
    "Tempest Blessing",
    "air",
    27,
    1.1,
    "Tempest",
    { name: "Tempest", triggers: [{ on: "attack", effects: [{ op: "damage", to: "randomEnemy", pct: "$" }] }] },
    "rare"
  ),
  blessing(
    "bolt_blessing",
    "Bolt Blessing",
    "air",
    75,
    0.4,
    "Bolt",
    { name: "Bolt", mods: [{ mod: "dealPct", pct: "$", when: "firstAttack" }] },
    "rare"
  ),
  blessing(
    "aurora_blessing",
    "Aurora Blessing",
    "air",
    14,
    2.15,
    "Aurora",
    { name: "Aurora", triggers: [{ on: "battleStart", effects: [{ op: "status", to: "allAllies", id: "boost", turns: 3, power: "$" }] }] },
    "rare"
  ),
  blessing(
    "halo_blessing",
    "Halo Blessing",
    "air",
    9,
    3.35,
    "Halo",
    { name: "Halo", mods: [{ mod: "auraDealPct", pct: "$" }] },
    "rare"
  ),
  blessing(
    "vortex_blessing",
    "Vortex Blessing",
    "air",
    20,
    1.5,
    "Vortex",
    { name: "Vortex", triggers: [{ on: "damaged", effects: [{ op: "status", to: "attacker", id: "weaken", turns: 2, power: "$" }] }] },
    "rare"
  ),
  { ...material("feather", "Feather", "air", "junk", "tree"), type: "animal" },
  // ---------------------------------------------------------------- made at the Forge (js/data/tuning/forge.js)
  // Of every element, so it counts as a match on any creature. It comes from no pack and no expedition.
  equipment("elemental_totem", "Elemental Totem", "any", { damage: 5, health: 12 }, "rare"),
  // ---------------------------------------------------------------- fish (the Lake: js/game/fishing.js)
  // five of each rarity, Common to Heroic
  fish("minnow", "Minnow", "common", 10),
  fish("perch", "Perch", "common", 12),
  fish("bluegill", "Bluegill", "common", 11),
  fish("roach", "Roach", "common", 9),
  fish("smelt", "Smelt", "common", 13),
  fish("trout", "Rainbow Trout", "basic", 22),
  fish("carp", "Carp", "basic", 25),
  fish("bass", "Largemouth Bass", "basic", 28),
  fish("bream", "Bream", "basic", 20),
  fish("tench", "Tench", "basic", 24),
  fish("catfish", "Catfish", "uncommon", 50),
  fish("salmon", "Salmon", "uncommon", 55),
  fish("eel", "Eel", "uncommon", 48),
  fish("zander", "Zander", "uncommon", 60),
  fish("koi", "Koi", "uncommon", 65),
  fish("sturgeon", "Sturgeon", "rare", 140),
  fish("muskie", "Muskellunge", "rare", 160),
  fish("mahseer", "Mahseer", "rare", 150),
  fish("golden_trout", "Golden Trout", "rare", 130),
  fish("paddlefish", "Paddlefish", "rare", 175),
  fish("arapaima", "Arapaima", "superior", 450),
  fish("alligator_gar", "Alligator Gar", "superior", 480),
  fish("taimen", "Taimen", "superior", 420),
  fish("tigerfish", "Tigerfish", "superior", 500),
  fish("sawfish", "Sawfish", "superior", 550),
  // Epic: fish of fantasy
  fish("starlight_koi", "Starlight Koi", "epic", 1400),
  fish("glacier_pike", "Glacier Pike", "epic", 1500),
  fish("storm_eel", "Storm Eel", "epic", 1600),
  fish("abyss_angler", "Abyss Angler", "epic", 1800),
  fish("sunscale_dragonfish", "Sun Dragonfish", "epic", 2e3),
  // Heroic: the grandest fish of fantasy, a rarity above (the owner, 2026-12-30: "create a new rarity of fishes for both
  // fishing spots"; names and prices mine, about three times the Epic ones as each rarity is the one under it)
  fish("crowned_carp", "Crowned Carp", "heroic", 4e3),
  fish("aurora_sturgeon", "Aurora Sturgeon", "heroic", 4400),
  fish("phoenix_koi", "Phoenix Koi", "heroic", 4800),
  fish("moonveil_ray", "Moonveil Ray", "heroic", 5400),
  fish("lake_leviathan", "Lake Leviathan", "heroic", 6e3),
  // treasures: one cast in a million (T.fishing.treasureIn)
  treasure("sunken_crown", "Sunken Crown", 1e6, "water", "metal"),
  treasure("tide_pearl", "Tide Pearl", 1e6, "water", "gem"),
  treasure("drowned_idol", "Drowned Idol", 1e6, "water", "magic"),
  // ---------------------------------------------------------------- the River's fish (js/game/fishing.js): none live in the Lake
  // five of each rarity, Common to Heroic, priced like the Lake's of each rarity (fishing at either is worth the same)
  riverFish("dace", "Dace", "common", 10),
  riverFish("gudgeon", "Gudgeon", "common", 12),
  riverFish("bleak", "Bleak", "common", 11),
  riverFish("stone_loach", "Stone Loach", "common", 9),
  riverFish("ruffe", "Ruffe", "common", 13),
  riverFish("chub", "Chub", "basic", 22),
  riverFish("grayling", "Grayling", "basic", 25),
  riverFish("barbel", "Barbel", "basic", 28),
  riverFish("brook_trout", "Brook Trout", "basic", 20),
  riverFish("nase", "Nase", "basic", 24),
  riverFish("brown_trout", "Brown Trout", "uncommon", 50),
  riverFish("ide", "Ide", "uncommon", 55),
  riverFish("burbot", "Burbot", "uncommon", 48),
  riverFish("asp", "Asp", "uncommon", 60),
  riverFish("walleye", "Walleye", "uncommon", 65),
  riverFish("steelhead", "Steelhead", "rare", 140),
  riverFish("huchen", "Huchen", "rare", 160),
  riverFish("nile_perch", "Nile Perch", "rare", 150),
  riverFish("peacock_bass", "Peacock Bass", "rare", 130),
  riverFish("golden_dorado", "Golden Dorado", "rare", 175),
  riverFish("wels_catfish", "Wels Catfish", "superior", 450),
  riverFish("giant_snakehead", "Giant Snakehead", "superior", 480),
  riverFish("mekong_catfish", "Mekong Catfish", "superior", 420),
  riverFish("piraiba", "Piraiba", "superior", 500),
  riverFish("river_stingray", "River Stingray", "superior", 550),
  // Epic: fish of fantasy
  riverFish("rapids_serpent", "Rapids Serpent", "epic", 1400),
  riverFish("moonlit_salmon", "Moonlit Salmon", "epic", 1500),
  riverFish("ember_trout", "Ember Trout", "epic", 1600),
  riverFish("mossback_pike", "Mossback Pike", "epic", 1800),
  riverFish("crystal_gar", "Crystal Gar", "epic", 2e3),
  // Heroic (2026-12-30, as the Lake's)
  riverFish("wisp_eel", "Wisp Eel", "heroic", 4e3),
  riverFish("thunder_salmon", "Thunder Salmon", "heroic", 4400),
  riverFish("jade_arowana", "Jade Arowana", "heroic", 4800),
  riverFish("stonejaw_catfish", "Stonejaw Catfish", "heroic", 5400),
  riverFish("dragon_carp", "Dragon Gate Carp", "heroic", 6e3),
  // the fish run's own creatures: a cast into the run only (T.fishing.river.run)
  runCreature(
    "giant_otter",
    "Giant Otter",
    "water",
    29,
    104,
    { name: "Pack Hunt", cost: 3, target: "none", ai: "always", effects: [{ op: "damage", to: "randomEnemy", pct: 80, hits: 3 }] },
    { name: "River Wolf", mods: [{ mod: "dealPct", pct: 30, when: "targetBelowHalf" }] },
    "superior"
  ),
  runCreature(
    "pink_river_dolphin",
    "River Dolphin",
    "water",
    26,
    110,
    { name: "Sonar Song", cost: 3, target: "none", ai: "allyHurt", effects: [{ op: "heal", to: "allAllies", pctMax: 18 }, { op: "status", to: "allAllies", id: "boost", turns: 2, power: 25 }] },
    { name: "Playful", mods: [{ mod: "evadeFirstHit", pct: 50 }] },
    "superior"
  ),
  runCreature(
    "giant_salamander",
    "Giant Salamander",
    "water",
    22,
    140,
    { name: "Ambush Bite", cost: 4, target: "enemy", ai: "always", effects: [hit(210), { op: "status", to: "target", id: "weaken", turns: 2, power: 40 }] },
    { name: "Regrow", mods: [{ mod: "takePct", pct: -10 }], triggers: [{ on: "turnStart", effects: [{ op: "heal", to: "self", pctMax: 6 }] }] },
    "superior"
  ),
  // ---------------------------------------------------------------- foraged and fished materials (js/game/forage.js)
  // Shaken out of rocks, trees and bushes in the world, or fished up at the Lake: from there only. By source,
  // then tier (junk is the first tier, shown as Common: tierName in js/game/forage.js). Pebble, Feather and Driftwood (above) are of these pools too.
  wild("rock", "stone", "junk")("cobblestone", "Cobblestone"),
  wild("rock", "stone", "junk")("gravel", "Gravel"),
  wild("rock", "soil", "junk")("sand", "Sand"),
  wild("rock", "soil", "junk")("clay", "Clay"),
  wild("rock", "stone", "uncommon")("flint", "Flint"),
  wild("rock", "stone", "uncommon")("coal", "Coal"),
  wild("rock", "metal", "uncommon")("copper_ore", "Copper Ore"),
  wild("rock", "metal", "uncommon")("iron_ore", "Iron Ore"),
  wild("rock", "metal", "uncommon")("tin_ore", "Tin Ore"),
  wild("rock", "gem", "uncommon")("salt_crystals", "Salt Crystals"),
  wild("rock", "plant", "uncommon")("lichen", "Lichen"),
  wild("rock", "metal", "rare")("gold_nugget", "Gold Nugget"),
  wild("rock", "gem", "rare")("quartz", "Quartz"),
  wild("rock", "stone", "rare")("obsidian_shard", "Obsidian Shard"),
  wild("rock", "stone", "rare")("fossil", "Fossil"),
  wild("rock", "stone", "rare")("geode", "Geode"),
  wild("rock", "gem", "epic")("ruby", "Ruby"),
  wild("rock", "gem", "epic")("sapphire", "Sapphire"),
  wild("rock", "gem", "epic")("emerald", "Emerald"),
  wild("rock", "gem", "epic")("amethyst", "Amethyst"),
  wild("rock", "magic", "epic")("rune_stone", "Rune Stone"),
  wild("tree", "wood", "junk")("wood_log", "Log"),
  wild("tree", "wood", "junk")("sticks", "Sticks"),
  wild("tree", "plant", "junk")("leaves", "Leaves"),
  wild("tree", "wood", "junk")("bark", "Bark"),
  wild("tree", "plant", "junk")("sapling", "Sapling"),
  wild("tree", "fruit", "uncommon")("wild_apple", "Wild Apple"),
  wild("tree", "fruit", "uncommon")("acorn", "Acorn"),
  wild("tree", "fruit", "uncommon")("pine_cone", "Pine Cone"),
  wild("tree", "wood", "uncommon")("resin", "Resin"),
  wild("tree", "plant", "uncommon")("vine", "Vine"),
  wild("tree", "plant", "uncommon")("mushroom", "Mushroom"),
  wild("tree", "wood", "uncommon")("finewood", "Finewood"),
  // (0.48.25: dried from Logs at the River's shed, now and then shaken from trees)
  wild("tree", "animal", "rare")("honeycomb", "Honeycomb"),
  wild("tree", "animal", "rare")("bird_egg", "Bird Egg"),
  wild("tree", "wood", "rare")("hardwood", "Hardwood"),
  wild("tree", "gem", "rare")("amber", "Amber"),
  wild("tree", "animal", "rare")("silk", "Silk"),
  wild("tree", "wood", "epic")("heartwood", "Heartwood"),
  wild("tree", "magic", "epic")("dryad_seed", "Dryad Seed"),
  wild("tree", "wood", "epic")("petrified_wood", "Petrified Wood"),
  wild("bush", "plant", "junk")("plant_fiber", "Plant Fiber"),
  wild("bush", "fruit", "junk")("seeds", "Seeds"),
  wild("bush", "plant", "junk")("herbs", "Herbs"),
  wild("bush", "plant", "junk")("grass_tuft", "Grass Tuft"),
  wild("bush", "flower", "junk")("thistle", "Thistle"),
  wild("bush", "fruit", "uncommon")("wild_berries", "Wild Berries"),
  wild("bush", "flower", "uncommon")("dye_flowers", "Dye Flowers"),
  wild("bush", "plant", "uncommon")("mint", "Mint"),
  wild("bush", "plant", "uncommon")("wild_onion", "Wild Onion"),
  wild("bush", "plant", "uncommon")("thorns", "Thorns"),
  wild("bush", "plant", "uncommon")("cotton", "Cotton"),
  wild("bush", "magic", "rare")("moonleaf", "Moonleaf"),
  wild("bush", "flower", "rare")("rare_petals", "Rare Petals"),
  wild("bush", "flower", "rare")("nectar", "Nectar"),
  wild("bush", "flower", "rare")("nightshade", "Nightshade"),
  wild("bush", "fruit", "epic")("ancient_seed", "Ancient Seed"),
  wild("bush", "magic", "epic")("fairy_dust", "Fairy Dust"),
  wild("water", "plant", "junk")("seaweed", "Seaweed"),
  wild("water", "plant", "junk")("reed", "Reed"),
  wild("water", "animal", "junk")("snail_shell", "Snail Shell"),
  wild("water", "soil", "junk")("river_mud", "River Mud"),
  wild("water", "gem", "uncommon")("sea_glass", "Sea Glass"),
  wild("water", "animal", "uncommon")("fish_bone", "Fish Bone"),
  wild("water", "animal", "uncommon")("river_clam", "River Clam"),
  wild("water", "animal", "rare")("coral", "Coral"),
  wild("water", "stone", "rare")("ammonite", "Ammonite"),
  wild("water", "magic", "epic")("mermaid_scale", "Mermaid Scale"),
  // fished up at the River, in place of the Lake's water finds (source 'river')
  treasure("golden_reel", "Golden Reel", 1e6, "river", "metal"),
  // (the River's treasure: fished up there only)
  wild("river", "stone", "junk")("smooth_pebble", "Smooth Pebble"),
  wild("river", "wood", "junk")("willow_twig", "Willow Twig"),
  wild("river", "animal", "junk")("caddis_case", "Caddis Case"),
  wild("river", "plant", "junk")("watercress", "Watercress"),
  wild("river", "metal", "uncommon")("gold_flake", "Gold Flake"),
  wild("river", "animal", "uncommon")("kingfisher_feather", "Kingfisher Plume"),
  wild("river", "gem", "uncommon")("river_agate", "River Agate"),
  wild("river", "wood", "rare")("bog_oak", "Bog Oak"),
  wild("river", "animal", "rare")("beaver_tooth", "Beaver Tooth"),
  wild("river", "magic", "epic")("naiad_tear", "Naiad Tear"),
  // the jeweler's (0.46.x): gems polished, and jewellery made of them and gold (pictures drawn by hand: tools/art/jewels.py)
  made("gem", "rare")("cut_quartz", "Cut Quartz"),
  made("gem", "rare")("cut_amber", "Cut Amber"),
  made("gem", "epic")("cut_ruby", "Cut Ruby"),
  made("gem", "epic")("cut_sapphire", "Cut Sapphire"),
  made("gem", "epic")("cut_emerald", "Cut Emerald"),
  made("gem", "epic")("cut_amethyst", "Cut Amethyst"),
  made("gem", "rare")("quartz_bracelet", "Quartz Bracelet"),
  made("gem", "rare")("amber_amulet", "Amber Amulet"),
  made("gem", "epic")("ruby_ring", "Ruby Ring"),
  made("gem", "epic")("sapphire_pendant", "Sapphire Pendant"),
  made("gem", "epic")("emerald_brooch", "Emerald Brooch"),
  made("gem", "epic")("amethyst_studs", "Amethyst Studs"),
  // the smelter's at the Mountains: ingots, glass and bricks (pictures drawn by hand: tools/art/smelted.py)
  smelted("metal", "uncommon")("copper_ingot", "Copper Ingot"),
  smelted("metal", "uncommon")("tin_ingot", "Tin Ingot"),
  smelted("metal", "uncommon")("iron_ingot", "Iron Ingot"),
  smelted("metal", "rare")("bronze_ingot", "Bronze Ingot"),
  smelted("metal", "epic")("gold_ingot", "Gold Ingot"),
  smelted("stone", "uncommon")("glass", "Glass"),
  smelted("stone", "uncommon")("brick", "Brick"),
  smelted("metal", "rare")("silver_ingot", "Silver Ingot"),
  smelted("metal", "epic")("mithril_ingot", "Mithril Ingot"),
  // (of the floors further down's own ores, 2026-12-26)
  smelted("metal", "rare")("cobalt_ingot", "Cobalt Ingot"),
  smelted("metal", "epic")("platinum_ingot", "Platinum Ingot"),
  smelted("metal", "epic")("orichalcum_ingot", "Orichalcum Ingot"),
  smelted("metal", "epic")("starmetal_ingot", "Starmetal Ingot"),
  // the mine's lower floor's own (pictures drawn by hand: tools/art/deepmine.py)
  deep2("stone", "uncommon")("anthracite", "Anthracite"),
  deep2("metal", "rare")("silver_ore", "Silver Ore"),
  deep2("gem", "rare")("fluorite", "Fluorite"),
  deep2("metal", "epic")("mithril_ore", "Mithril Ore"),
  // each floor further down's own ore and rare gem (`floor`: where it is dug up; pictures drawn by hand on its floor's rock:
  // tools/art/deepmine.py), 2026-12-26
  { ...deep2("metal", "rare")("cobalt_ore", "Cobalt Ore"), floor: 3 },
  { ...deep2("gem", "epic")("moonstone", "Moonstone"), floor: 3 },
  { ...deep2("metal", "rare")("platinum_ore", "Platinum Ore"), floor: 4 },
  { ...deep2("gem", "epic")("adamantite", "Adamantite"), floor: 4 },
  { ...deep2("metal", "epic")("orichalcum_ore", "Orichalcum Ore"), floor: 5 },
  { ...deep2("gem", "epic")("sunstone", "Sunstone"), floor: 5 },
  { ...deep2("metal", "epic")("starmetal_ore", "Starmetal Ore"), floor: 6 },
  { ...deep2("gem", "epic")("void_crystal", "Void Crystal"), floor: 6 },
  // the Fortune Shard: in 1 rock of the mine in 250 but dirt and chests, on any floor (T.fortune.shardIn; js/game/fortune.js),
  // what the tool shed makes the Fortune Stone of (the owner's R16-7, 2027-01-01; its rarity mine; picture: tools/art/fortune.py)
  deep2("gem", "rare")("fortune_shard", "Fortune Shard"),
  // a Mining level's reward (T.mining.track), cracked at the geode cutter as the Geode is: in no rock, pack or merchant
  deep2("stone", "uncommon")("small_geode", "Small Geode"),
  made("gem", "epic")("jewel_crown", "Jewelled Crown"),
  // treasures shaken out of the world (one shake in a million, as at the Lake)
  treasure("meteorite_fragment", "Meteorite Shard", 1e6, "rock", "stone"),
  treasure("ancient_coin", "Ancient Coin", 1e6, "rock", "metal"),
  treasure("golden_acorn", "Golden Acorn", 1e6, "tree", "fruit"),
  treasure("golden_apple", "Golden Apple", 1e6, "tree", "fruit"),
  treasure("moonbloom", "Moonbloom", 1e6, "bush", "flower"),
  treasure("sunpetal", "Sunpetal", 1e6, "bush", "flower"),
  // the mine's treasures: any rock broken, one in a million (T.mining.treasureIn; js/game/minetreasure.js)
  treasure("mountain_heart", "Heart of the Mountain", 1e6, "mine", "gem"),
  treasure("dragon_fossil", "Dragon Fossil", 1e6, "mine", "stone"),
  // the Swift Boots: a treasure of the mine's chests (7 of a hundred, js/data/tuning/boots.js; js/game/boots.js), of
  // the Epic rarity it had as an item, not of the one in a million: numbered and kept who found it as a treasure, one
  // pair worn however many are held, the spare ones to trade (source 'chest': not one of the rocks' MINE_TREASURES)
  { ...treasure("swift_boots", "Swift Boots", 5e3, "chest", "magic"), rarity: "epic" },
  // the Giant's relics: the weekly Moss Giant drops one now and then as it falls, on top of its letter's loot
  // (js/game/giantrelics.js; who gets one, how often and what each does: js/data/tuning/giantrelics.js). Treasure
  // cards as the Swift Boots are, of rarities of their own: numbered and keeping who found them, one held is enough,
  // the spare ones to trade (source 'giant'). Worth the Boots' 5,000 coins for an Epic, twice that each rarity up.
  { ...treasure("giant_tooth", "Giant's Tooth", 1e4, "giant", "stone"), rarity: "heroic" },
  { ...treasure("moss_heart", "Moss Heart", 1e4, "giant", "plant"), rarity: "heroic" },
  { ...treasure("earthshaker_club", "Earthshaker Club", 1e4, "giant", "wood"), rarity: "heroic" },
  { ...treasure("bramble_beard", "Bramble Beard", 5e3, "giant", "plant"), rarity: "epic" },
  { ...treasure("war_horn", "War Horn", 5e3, "giant", "animal"), rarity: "epic" },
  { ...treasure("quake_drum", "Quake Drum", 5e3, "giant", "wood"), rarity: "epic" },
  { ...treasure("giant_fist", "Giant's Fist", 5e3, "giant", "stone"), rarity: "epic" },
  { ...treasure("giants_crown", "Giant's Crown", 2e4, "giant", "metal"), rarity: "elite" },
  // the travelling merchants' treasure: the Curio Dealer trades it now and then (js/data/tuning/merchants.js curio.rare).
  // Named the Golden Balance since 0.49.0 (the Golden Scales till then: the owner, 2027-01-01, "the name of the treasure
  // does not match much with the image", and picked the name: its picture is a merchant's balance, as the Spanish had it)
  treasure("golden_scales", "Golden Balance", 1e6, "merchant", "metal"),
  // the deep floors' relics (js/data/tuning/relics.js; js/game/relics.js): treasures of the chests of floors 3 to 6,
  // two a floor, held like the Swift Boots, of the rarity the owner gave each (worth: mine)
  { ...treasure("prospectors_pan", "Prospector's Pan", 5e3, "chest", "metal"), rarity: "epic" },
  { ...treasure("miners_helmet", "Miner's Helmet", 5e3, "chest", "metal"), rarity: "epic" },
  { ...treasure("titan_gloves", "Titan Gloves", 5e3, "chest", "metal"), rarity: "epic" },
  { ...treasure("diamond_tip", "Diamond Tip", 5e3, "chest", "gem"), rarity: "epic" },
  { ...treasure("deep_map", "Deep Map", 12e3, "chest", "magic"), rarity: "heroic" },
  { ...treasure("guild_seal", "Guild Seal", 12e3, "chest", "metal"), rarity: "heroic" },
  { ...treasure("void_lens", "Void Lens", 12e3, "chest", "magic"), rarity: "heroic" },
  { ...treasure("geode_charm", "Geode Charm", 12e3, "chest", "gem"), rarity: "heroic" },
  // the Fortune Stone (T.fortune; js/game/fortune.js): an Epic relic made at the tool shed of Fortune Shards, ingots and
  // coins, raised there up to +5 (its card's `u`); while held, a rock's cards come more times over on the deep floors
  // (the owner's R16-7, 2027-01-01; worth as the Epic relics, mine; picture: tools/art/fortune.py)
  { ...treasure("fortune_stone", "Fortune Stone", 5e3, "shed", "magic"), rarity: "epic" },
  // ---------------------------------------------------------------- the Epic Pack (0.37.0): five Epic creatures of every
  // element, beasts of myth (the tiers after Superior are fantasy, not real animals), and the creatures that
  // fill the tiers it holds up to five an element. Pictures drafted with tools/art/draft.mjs, and by hand.
  creature(
    "ember_drake",
    "Ember Drake",
    "fire",
    34,
    136,
    { name: "Dragon Breath", cost: 4, target: "none", ai: "twoEnemies", effects: [{ op: "damage", to: "allEnemies", pct: 110 }, { op: "status", to: "allEnemies", id: "burn", turns: 2, power: 50 }] },
    { name: "Dragon Scales", mods: [{ mod: "takePct", pct: -15 }] },
    "epic"
  ),
  creature(
    "sunfire_phoenix",
    "Sunfire Phoenix",
    "fire",
    31,
    128,
    { name: "Rebirth Flame", cost: 4, target: "none", ai: "allyHurt", effects: [{ op: "heal", to: "allAllies", pctMax: 20 }, { op: "status", to: "allAllies", id: "boost", turns: 2, power: 30 }] },
    { name: "From the Ashes", triggers: [{ on: "death", effects: [{ op: "heal", to: "allAllies", pctMax: 25 }] }] },
    "epic"
  ),
  creature(
    "cinder_kirin",
    "Cinder Kirin",
    "fire",
    32,
    140,
    { name: "Blazing Hooves", cost: 3, target: "enemy", ai: "always", effects: [hit(170), { op: "status", to: "target", id: "stun", turns: 1 }] },
    { name: "Holy Ember", triggers: [{ on: "turnStart", effects: [{ op: "heal", to: "self", pctMax: 4 }] }] },
    "epic"
  ),
  creature(
    "flame_chimera",
    "Flame Chimera",
    "fire",
    35,
    130,
    { name: "Three Heads", cost: 3, target: "enemy", ai: "always", effects: [hit(90, { hits: 3 })] },
    { name: "Wild Hunger", mods: [{ mod: "dealPct", pct: 30, when: "targetBelowHalf" }] },
    "epic"
  ),
  creature(
    "lava_wyrm",
    "Lava Wyrm",
    "fire",
    36,
    124,
    { name: "Magma Coil", cost: 4, target: "enemy", ai: "always", effects: [hit(260), { op: "status", to: "target", id: "burn", turns: 3, power: 60 }] },
    { name: "Molten Blood", triggers: [{ on: "damaged", effects: [{ op: "status", to: "attacker", id: "burn", turns: 2, power: 40 }] }] },
    "epic"
  ),
  creature(
    "tide_leviathan",
    "Tide Leviathan",
    "water",
    33,
    150,
    { name: "Tidal Crush", cost: 4, target: "none", ai: "twoEnemies", effects: [{ op: "damage", to: "allEnemies", pct: 120 }, { op: "status", to: "allEnemies", id: "weaken", turns: 2, power: 30 }] },
    { name: "Deep Hide", mods: [{ mod: "takePct", pct: -20 }] },
    "epic"
  ),
  creature(
    "abyss_kraken",
    "Abyss Kraken",
    "water",
    32,
    140,
    { name: "Crushing Grip", cost: 3, target: "none", ai: "always", effects: [{ op: "damage", to: "randomEnemy", pct: 70, hits: 4 }] },
    { name: "Ink Cloud", mods: [{ mod: "evadeFirstHit", pct: 50 }] },
    "epic"
  ),
  creature(
    "coral_hippocamp",
    "Coral Hippocamp",
    "water",
    30,
    134,
    { name: "Healing Current", cost: 3, target: "none", ai: "allyHurt", effects: [{ op: "heal", to: "allAllies", pctMax: 18 }, { op: "shield", to: "allAllies", pctMax: 10 }] },
    { name: "Reef Guard", triggers: [{ on: "battleStart", effects: [{ op: "shield", to: "allAllies", pctMax: 10 }] }] },
    "epic"
  ),
  creature(
    "frost_wyvern",
    "Frost Wyvern",
    "water",
    34,
    128,
    { name: "Frost Breath", cost: 4, target: "enemy", ai: "always", effects: [hit(200), { op: "status", to: "target", id: "stun", turns: 1 }] },
    { name: "Cold Blood", mods: [{ mod: "dealPct", pct: 40, when: "firstAttack" }] },
    "epic"
  ),
  creature(
    "koi_dragon",
    "Koi Dragon",
    "water",
    31,
    138,
    { name: "Waterfall Leap", cost: 3, target: "enemy", ai: "always", effects: [hit(160, { leech: 50 })] },
    { name: "Good Fortune", triggers: [{ on: "kill", effects: [{ op: "heal", to: "self", pctMax: 15 }] }] },
    "epic"
  ),
  creature(
    "geode_golem",
    "Geode Golem",
    "earth",
    30,
    162,
    { name: "Crystal Slam", cost: 4, target: "enemy", ai: "always", effects: [hit(210), { op: "shield", to: "self", pctMax: 25 }] },
    { name: "Stone Body", mods: [{ mod: "takePct", pct: -15 }], triggers: [{ on: "battleStart", effects: [{ op: "status", to: "self", id: "taunt", turns: 2 }] }] },
    "epic"
  ),
  creature(
    "grove_treant",
    "Grove Treant",
    "earth",
    28,
    160,
    { name: "Deep Roots", cost: 4, target: "none", ai: "allyHurt", effects: [{ op: "heal", to: "allAllies", pctMax: 22 }, { op: "status", to: "self", id: "taunt", turns: 2 }] },
    { name: "Living Bark", triggers: [{ on: "turnStart", effects: [{ op: "heal", to: "self", pctMax: 5 }] }] },
    "epic"
  ),
  creature(
    "jade_qilin",
    "Jade Qilin",
    "earth",
    32,
    140,
    { name: "Jade Blessing", cost: 4, target: "none", ai: "twoAllies", effects: [{ op: "status", to: "allAllies", id: "boost", turns: 2, power: 40 }, { op: "shield", to: "allAllies", pctMax: 12 }] },
    { name: "Lucky Step", mods: [{ mod: "evadeFirstHit", pct: 40 }] },
    "epic"
  ),
  creature(
    "sand_basilisk",
    "Sand Basilisk",
    "earth",
    35,
    132,
    { name: "Stone Gaze", cost: 4, target: "enemy", ai: "always", effects: [hit(190), { op: "status", to: "target", id: "stun", turns: 1 }] },
    { name: "King of Sands", mods: [{ mod: "dealPct", pct: 30, when: "targetMoreHealth" }] },
    "epic"
  ),
  creature(
    "spore_behemoth",
    "Spore Behemoth",
    "earth",
    29,
    165,
    { name: "Spore Cloud", cost: 4, target: "none", ai: "twoEnemies", effects: [{ op: "damage", to: "allEnemies", pct: 70 }, { op: "status", to: "allEnemies", id: "weaken", turns: 2, power: 40 }] },
    { name: "Regrowth", triggers: [{ on: "damaged", effects: [{ op: "heal", to: "self", pctMax: 3 }] }] },
    "epic"
  ),
  creature(
    "storm_griffin",
    "Storm Griffin",
    "air",
    34,
    132,
    { name: "Sky Dive", cost: 3, target: "none", ai: "always", effects: [{ op: "damage", to: "weakestEnemy", pct: 220 }] },
    { name: "Sharp Talons", mods: [{ mod: "dealPct", pct: 30, when: "targetBelowHalf" }] },
    "epic"
  ),
  creature(
    "thunderbird",
    "Thunderbird",
    "air",
    35,
    124,
    { name: "Thunderclap", cost: 4, target: "none", ai: "twoEnemies", effects: [{ op: "damage", to: "allEnemies", pct: 110 }, { op: "status", to: "allEnemies", id: "weaken", turns: 1, power: 30 }] },
    { name: "Storm Wings", mods: [{ mod: "evadeFirstHit", pct: 40 }] },
    "epic"
  ),
  creature(
    "cloud_pegasus",
    "Cloud Pegasus",
    "air",
    31,
    136,
    { name: "Gale Gallop", cost: 3, target: "enemy", ai: "always", effects: [hit(150), { op: "status", to: "allAllies", id: "boost", turns: 2, power: 25 }] },
    { name: "Cloud Step", mods: [{ mod: "evadeFirstHit", pct: 50 }] },
    "epic"
  ),
  creature(
    "sky_serpent",
    "Sky Serpent",
    "air",
    32,
    142,
    { name: "Pearl of Storms", cost: 4, target: "none", ai: "allyHurt", effects: [{ op: "heal", to: "allAllies", pctMax: 18 }, { op: "status", to: "allAllies", id: "boost", turns: 2, power: 30 }] },
    { name: "Wind Scales", mods: [{ mod: "takePct", pct: -15 }] },
    "epic"
  ),
  creature(
    "gale_kitsune",
    "Gale Kitsune",
    "air",
    33,
    128,
    { name: "Fox Fire", cost: 3, target: "none", ai: "always", effects: [{ op: "damage", to: "randomEnemy", pct: 80, hits: 3 }] },
    { name: "Trickster", mods: [{ mod: "evadeFirstHit", pct: 60 }] },
    "epic"
  ),
  // (the tiers the Epic Pack holds, filled up to five creatures an element)
  creature(
    "ember_lynx",
    "Ember Lynx",
    "fire",
    28,
    86,
    { name: "Ember Pounce", cost: 3, target: "enemy", ai: "always", effects: [hit(160), { op: "status", to: "target", id: "burn", turns: 2, power: 40 }] },
    { name: "Stalker", mods: [{ mod: "dealPct", pct: 40, when: "firstAttack" }] },
    "uncommon"
  ),
  creature(
    "surf_dolphin",
    "Surf Dolphin",
    "water",
    25,
    96,
    { name: "Splash", cost: 3, target: "none", ai: "allyHurt", effects: [{ op: "heal", to: "weakestAlly", pctMax: 25 }] },
    { name: "Playful", mods: [{ mod: "evadeFirstHit", pct: 30 }] },
    "uncommon"
  ),
  creature(
    "clay_beaver",
    "Clay Beaver",
    "earth",
    24,
    104,
    { name: "Dam Up", cost: 3, target: "none", ai: "twoAllies", effects: [{ op: "shield", to: "allAllies", pctMax: 14 }] },
    { name: "Builder", triggers: [{ on: "battleStart", effects: [{ op: "shield", to: "self", pctMax: 10 }] }] },
    "uncommon"
  ),
  creature(
    "hover_kestrel",
    "Hover Kestrel",
    "air",
    27,
    84,
    { name: "Hover Strike", cost: 3, target: "none", ai: "always", effects: [{ op: "damage", to: "weakestEnemy", pct: 170 }] },
    { name: "Keen Eye", mods: [{ mod: "dealPct", pct: 30, when: "targetBelowHalf" }] },
    "uncommon"
  ),
  creature(
    "cyclone_harrier",
    "Cyclone Harrier",
    "air",
    28,
    92,
    { name: "Cyclone", cost: 4, target: "none", ai: "twoEnemies", effects: [{ op: "damage", to: "allEnemies", pct: 85 }, { op: "status", to: "allEnemies", id: "weaken", turns: 2, power: 25 }] },
    { name: "Glide", mods: [{ mod: "evadeFirstHit", pct: 40 }] },
    "rare"
  ),
  creature(
    "flare_cassowary",
    "Flare Cassowary",
    "fire",
    30,
    110,
    { name: "Fire Kick", cost: 3, target: "enemy", ai: "always", effects: [hit(200), { op: "status", to: "target", id: "burn", turns: 2, power: 50 }] },
    { name: "Hot Head", triggers: [{ on: "damaged", effects: [{ op: "status", to: "attacker", id: "burn", turns: 2, power: 30 }] }] },
    "superior"
  ),
  creature(
    "coral_sea_turtle",
    "Coral Sea Turtle",
    "water",
    23,
    130,
    { name: "Coral Shell", cost: 4, target: "none", ai: "twoAllies", effects: [{ op: "shield", to: "allAllies", pctMax: 18 }, { op: "heal", to: "allAllies", pctMax: 8 }] },
    { name: "Old Shell", mods: [{ mod: "takePct", pct: -15 }] },
    "superior"
  ),
  creature(
    "sequoia_moose",
    "Sequoia Moose",
    "earth",
    28,
    124,
    { name: "Antler Charge", cost: 4, target: "enemy", ai: "always", effects: [hit(230), { op: "status", to: "target", id: "stun", turns: 1 }] },
    { name: "Mossy Coat", triggers: [{ on: "turnStart", effects: [{ op: "heal", to: "self", pctMax: 4 }] }] },
    "superior"
  ),
  creature(
    "opal_anteater",
    "Opal Anteater",
    "earth",
    26,
    114,
    { name: "Opal Tongue", cost: 3, target: "enemy", ai: "always", effects: [hit(150, { leech: 50 })] },
    { name: "Shimmer", mods: [{ mod: "evadeFirstHit", pct: 40 }] },
    "superior"
  ),
  creature(
    "harpy_eagle",
    "Harpy Eagle",
    "air",
    30,
    104,
    { name: "Crushing Talons", cost: 3, target: "enemy", ai: "always", effects: [hit(200), { op: "status", to: "target", id: "weaken", turns: 2, power: 30 }] },
    { name: "Apex Hunter", mods: [{ mod: "dealPct", pct: 40, when: "targetBelowHalf" }] },
    "superior"
  ),
  // ---------------------------------------------------------------- the Forge Charm: used up on an upgrade at the Forge
  // for a better chance (T.upgrade.charmPct). Forest wins and fishing find it; it fits no element.
  material("forge_charm", "Forge Charm", "any", "uncommon"),
  // ---------------------------------------------------------------- Winter 2026 (the winter event of 2026; its edition was named "First Winter" till 0.48.34)
  // Candy Canes are sold in the event's shop; the Forge makes the rest of them, a creature of each element among them.
  edition(material("candy_cane", "Candy Cane", "any", "event"), "Winter 2026"),
  edition(creature(
    "frost_stag",
    "Frost Stag",
    "water",
    31,
    124,
    { name: "Frost Charge", cost: 3, target: "enemy", ai: "always", effects: [hit(190), { op: "status", to: "target", id: "weaken", turns: 2, power: 30 }] },
    { name: "Winter Coat", mods: [{ mod: "takePct", pct: -15 }], triggers: [{ on: "turnStart", effects: [{ op: "heal", to: "self", pctMax: 3 }] }] },
    "event"
  ), "Winter 2026"),
  edition(creature(
    "ginger_golem",
    "Ginger Golem",
    "earth",
    26,
    142,
    { name: "Crumble Slam", cost: 4, target: "enemy", ai: "always", effects: [hit(200), { op: "shield", to: "self", pctMax: 20 }] },
    { name: "Sweet Crust", triggers: [{ on: "damaged", effects: [{ op: "heal", to: "self", pctMax: 3 }] }] },
    "event"
  ), "Winter 2026"),
  edition(creature(
    "yule_boar",
    "Yule Boar",
    "fire",
    33,
    130,
    { name: "Ember Tusks", cost: 3, target: "enemy", ai: "always", effects: [hit(180), { op: "status", to: "target", id: "burn", turns: 2, power: 40 }] },
    { name: "Yule Fire", mods: [{ mod: "dealPct", pct: 25, when: "targetBurning" }] },
    "event"
  ), "Winter 2026"),
  edition(creature(
    "holly_robin",
    "Holly Robin",
    "air",
    30,
    118,
    { name: "Berry Peck", cost: 3, target: "enemy", ai: "always", effects: [hit(80, { hits: 3 })] },
    { name: "Quick Wings", mods: [{ mod: "evadeFirstHit", pct: 40 }] },
    "event"
  ), "Winter 2026"),
  edition(equipment("peppermint_blade", "Peppermint Blade", "any", { damage: 8, health: 10 }, "event"), "Winter 2026"),
  edition(blessing(
    "yule_blessing",
    "Yule Blessing",
    "any",
    8,
    3.5,
    "Yule",
    { name: "Yule", triggers: [{ on: "turnStart", effects: [{ op: "heal", to: "self", pctMax: "$" }] }] },
    "event"
  ), "Winter 2026")
];
var CARDS = Object.fromEntries(LIST.map((c) => [c.id, c]));
var CARD_IDS = LIST.map((c) => c.id);

// js/data/looks.js
var HAIRS = {
  short: "Short",
  bob: "Round",
  long: "Long",
  buzz: "Buzz cut",
  hood: "Hood",
  pony: "Ponytail",
  spiky: "Spiky",
  curly: "Curly",
  buns: "Buns",
  braids: "Braids",
  pigtails: "Pigtails",
  topknot: "Top knot",
  afro: "Afro",
  mohawk: "Mohawk"
};
var FREE_HAIRS = ["short"];
var HAIR_COLOURS = {
  brown: ["#a06a3c", "#74462a", "#4c2c1e"],
  black: ["#565470", "#34324a", "#211f33"],
  blond: ["#ffe58a", "#e8b84a", "#b07f2c"],
  ginger: ["#f79a4e", "#d0622a", "#94401c"],
  sandy: ["#ecc893", "#c49a5e", "#87643a"],
  auburn: ["#c46a4e", "#8e3e2c", "#5c241a"],
  ash: ["#c4c4d0", "#8e8ea2", "#5c5c70"],
  white: ["#ffffff", "#d3d8ea", "#989fc0"],
  pink: ["#ffb3d2", "#ec74a8", "#b04580"],
  cherry: ["#ff7a7a", "#d02a3a", "#861a2a"],
  violet: ["#d0a2ff", "#9a5ae0", "#5e2f9e"],
  sky: ["#8cc8ff", "#4a86dc", "#2d559e"],
  ocean: ["#7ae0d8", "#2fa0a8", "#1a5f6e"],
  mint: ["#a2e08a", "#58a858", "#2f6d48"]
};
var BODIES = { normal: "Usual", tall: "Tall" };
var SKINS = {
  light: ["#f4cfa6", "#dba67c", "#eda58a"],
  fair: ["#ffe0c4", "#e8b494", "#f5a59a"],
  tan: ["#d9a06a", "#b87c4a", "#d08058"],
  brown: ["#a8693f", "#84492a", "#a85a3a"],
  dark: ["#8c5a3c", "#683f29", "#994f3c"]
};
var CLOTHS = {
  teal: ["#6fd0c8", "#2f8a8a", "#1a5a62"],
  red: ["#f0704a", "#c8382a", "#7a1c1c"],
  blue: ["#6fb0ff", "#2f6fc8", "#1b3f86"],
  green: ["#8fd066", "#4a9a3a", "#245c2a"],
  purple: ["#b08ae0", "#7a4fb0", "#3d2a6b"],
  gold: ["#ffd76b", "#d9a52c", "#8a5f12"],
  cream: ["#fff6dd", "#e9dcb8", "#b9a67c"],
  grey: ["#8f93b5", "#5f6388", "#3d3f60"],
  white: ["#ffffff", "#e2e4ee", "#aeb2c6"],
  black: ["#4a4858", "#2a2834", "#16141c"]
};
var HAT_NEEDS = { crown: "sunken_crown" };
var CAPES = {
  striped: { name: "Striped cape", cloth: ["#f0704a", "#c8382a", "#7a1c1c"] },
  trimmed: { name: "Gold-trimmed cape", cloth: ["#4c8a6a", "#24543f", "#143226"] },
  starry: { name: "Starry cape", cloth: ["#5468d0", "#2b3590", "#191f5c"] },
  royal: { name: "Royal cape", cloth: ["#e2465a", "#a81c34", "#6a1024"] },
  leafy: { name: "Leaf cape", cloth: ["#8fd066", "#4a9a3a", "#245c2a"] },
  flame: { name: "Flame cape", cloth: ["#f0704a", "#c8382a", "#6a1410"] },
  blossom: { name: "Blossom cape", cloth: ["#ffc6dc", "#ef8ab4", "#b8507e"] },
  butterfly: { name: "Butterfly cape", cloth: ["#ffb04a", "#f07a1a", "#a84a10"] },
  tropical: { name: "Palm cape", cloth: ["#9ae6ff", "#4ab4e8", "#2a6fb8"] },
  mermaid: { name: "Mermaid cape", cloth: ["#9ef0e0", "#40b8c0", "#2a6a9e"] },
  cowprint: { name: "Cow cape", cloth: ["#ffffff", "#e2e4ee", "#aeb2c6"] },
  maple: { name: "Maple cape", cloth: ["#b0464e", "#7e2a36", "#4c1624"] },
  owl: { name: "Owl cape", cloth: ["#b08a60", "#806040", "#503a26"] },
  snowflake: { name: "Snowflake cape", cloth: ["#8cc8ff", "#4a86dc", "#2d559e"] },
  aurora: { name: "Aurora cape", cloth: ["#3a4a8a", "#232c5e", "#141a3a"] },
  melody: { name: "Music cape", cloth: ["#4a4858", "#2a2834", "#16141c"] },
  checker: { name: "Checkered cape", cloth: ["#ffffff", "#dfe2ee", "#a9aec4"] },
  rainbow: { name: "Rainbow cape", cloth: ["#ff7a6a", "#e0383a", "#a01c2a"] },
  polka: { name: "Polka-dot cape", cloth: ["#ff8ac0", "#e04c98", "#9a2a68"] },
  galaxy: { name: "Galaxy cape", cloth: ["#5a4aa8", "#2e2266", "#170f3a"] },
  tiger: { name: "Tiger cape", cloth: ["#ffb850", "#e87a1c", "#9a4a10"] },
  waves: { name: "Wave cape", cloth: ["#6fb8ff", "#2f72c8", "#1b3f86"] },
  storm: { name: "Storm cape", cloth: ["#9a9ec0", "#5f6388", "#34365a"] },
  peacock: { name: "Peacock cape", cloth: ["#5ed0a0", "#1f8a6a", "#0f4f40"] },
  patchwork: { name: "Patchwork cape", cloth: ["#e8c890", "#c49a5e", "#7a5a34"] },
  hearts: { name: "Heart cape", cloth: ["#fff6dd", "#ecdcbc", "#b9a67c"] },
  sunset: { name: "Sunset cape", cloth: ["#ffe08a", "#ffc040", "#d08a20"] },
  superhero: { name: "Hero cape", cloth: ["#ff6a5a", "#d82a2a", "#801418"] }
};
var TOPS = {
  breton: { name: "Striped shirt", cloth: ["#ffffff", "#e6e6ee", "#b8bccc"] },
  sailor: { name: "Sailor top", cloth: ["#ffffff", "#e6e6ee", "#b8bccc"] },
  tux: { name: "Tuxedo", cloth: ["#565470", "#34324a", "#211f33"] },
  argyle: { name: "Argyle vest", cloth: ["#b8d4ff", "#7aa0e8", "#4a6ab8"] },
  raincoat: { name: "Raincoat", cloth: ["#fff3a8", "#ffd24a", "#d0961c"] },
  daisy: { name: "Daisy blouse", cloth: ["#c8f5d8", "#86d8a8", "#4a9a70"] },
  hawaiian: { name: "Hawaiian shirt", cloth: ["#ff8a5a", "#e8503a", "#a02a2a"] },
  tanktop: { name: "Tank top", cloth: ["#9ef0e0", "#4cc8b8", "#2a8a86"] },
  swimring: { name: "Duck float", cloth: ["#8cd8ff", "#4aa8e8", "#2a6fb8"] },
  jersey: { name: "Football jersey", cloth: ["#ff7a7a", "#d02a3a", "#861a2a"] },
  rainjacket: { name: "Rain jacket", cloth: ["#fff08a", "#f0c420", "#b08410"] },
  jacko: { name: "Pumpkin sweater", cloth: ["#ffb050", "#e8761e", "#a84a14"] },
  cardigan: { name: "Cardigan", cloth: ["#f0c866", "#c8922c", "#8a5f12"] },
  nordic: { name: "Nordic sweater", cloth: ["#f0605a", "#c0283a", "#7a1424"] },
  puffer: { name: "Puffer jacket", cloth: ["#c8a0ff", "#8a5ae0", "#5a30a8"] },
  scarfcoat: { name: "Winter coat", cloth: ["#8f93b5", "#5f6388", "#3d3f60"] },
  kitty: { name: "Kitty sweater", cloth: ["#ffc8e0", "#f088b8", "#b8508a"] },
  hoodie: { name: "Hoodie", cloth: ["#ffe27a", "#e8ae30", "#9a6a18"] },
  overalls: { name: "Overalls", cloth: ["#f0704a", "#c8382a", "#7a1c1c"] },
  varsity: { name: "Varsity jacket", cloth: ["#5aa878", "#2f7a50", "#1a4a30"] },
  plaid: { name: "Plaid shirt", cloth: ["#f06a5a", "#c8302a", "#7a1a1a"] },
  labcoat: { name: "Lab coat", cloth: ["#ffffff", "#e2e4ee", "#aeb2c6"] },
  tabard: { name: "Knight tabard", cloth: ["#6fa0f0", "#3460b8", "#1e3a78"] },
  bomber: { name: "Bomber jacket", cloth: ["#c88a58", "#8e5432", "#5a301a"] },
  waistcoat: { name: "Waistcoat", cloth: ["#e2f0ff", "#b0cce8", "#7090b8"] },
  apron: { name: "Smith\u2019s apron", cloth: ["#fff6dd", "#e9dcb8", "#b9a67c"] },
  chef: { name: "Chef jacket", cloth: ["#ffffff", "#e2e4ee", "#aeb2c6"] },
  armour: { name: "Armour", cloth: ["#f0704a", "#c8382a", "#7a1c1c"] },
  kimono: { name: "Kimono", cloth: ["#7a8ad8", "#3a4a9a", "#202a60"] },
  bandtee: { name: "Band tee", cloth: ["#5a5868", "#34323e", "#1c1a24"] }
};
var BOOTS = ["leather", ...Object.keys(CLOTHS).map((c) => `${c}boots`)];
var ACCESSORIES = {
  face: { roundglasses: "Round glasses", shades: "Sunglasses", mask: "Masquerade mask", snorkel: "Snorkel" },
  neck: { scarf: "Knitted scarf", bowtie: "Bow tie", pearls: "Pearl necklace", medal: "Gold medal", neckerchief: "Neckerchief" },
  back: { angelwings: "Angel wings", batwings: "Bat wings", quiver: "Quiver of arrows", backpacksmall: "Small daypack", backpack: "Backpack", backpackbig: "Hiking pack", guitar: "Guitar" }
};
var OLD_CLOAKS = ["teal", "red", "blue", "green", "purple", "gold"];

// js/game/rng.js
function hashSeed(...parts) {
  const s = parts.join("|");
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  h = Math.imul(h, 3266489909);
  h ^= h >>> 16;
  return h >>> 0;
}

// js/game/cards.js
var need = [0];
function xpForNext(L) {
  for (let i = need.length; i <= L; i++) need[i] = T.level.xpStep * Math.round(T.level.xpBase / T.level.xpStep * Math.pow(i, T.level.xpPow));
  return need[L];
}
function levelInfo(xp) {
  let level = 1;
  let left = Math.max(0, Math.floor(xp));
  while (left >= xpForNext(level)) {
    left -= xpForNext(level);
    level++;
  }
  return { level, into: left, need: xpForNext(level) };
}
var levelOf = (xp) => levelInfo(xp).level;
var maxLevelOf = (card) => CARDS[card.id].kind !== "creature" ? 1 : (T.level.max[CARDS[card.id].rarity] ?? Infinity) + (Number.isInteger(card.st) && card.st > 0 ? card.st : 0);
var cardLevel = (card) => Math.min(levelOf(card.xp), maxLevelOf(card));
var isStack = (id) => CARDS[id]?.kind === "material" || CARDS[id]?.kind === "fish";
var mutationOf = (card) => card.m && T.mutations[card.m] ? { id: card.m, ...T.mutations[card.m] } : null;
var whole = (x) => Math.floor(x + 1e-9);
var qualityTimes = (quality) => (100 + T.roll.minPct + quality * (T.roll.maxPct - T.roll.minPct) / 100) / 100;
function exactStatsOf(card) {
  const def = CARDS[card.id];
  const level = cardLevel(card);
  const pct = def.kind === "blessing" ? T.level.blessingPct : T.level.statPct;
  const mut = mutationOf(card)?.statPct ?? 100;
  const out = {};
  const up = (T.upgrade.pct[def.kind] || 0) * upgradeOf(card);
  for (const [key, base] of Object.entries(def.base)) out[key] = base * qualityTimes(card.q[key]) * mut / 100 * (100 + pct * (level - 1) + up) / 100;
  return out;
}
var isUpgradable = (card) => ["equipment", "blessing"].includes(CARDS[card.id].kind);
var upgradeOf = (card) => isUpgradable(card) && Number.isInteger(card.u) ? card.u : 0;
function statsOf(card) {
  return Object.fromEntries(Object.entries(exactStatsOf(card)).map(([key, x]) => [key, whole(x)]));
}
function weighed(card, s) {
  const def = CARDS[card.id];
  const raw = def.kind === "blessing" ? s.power * def.valueW : (s.damage || 0) * T.value.damage + (s.health || 0) * T.value.health;
  return Math.floor(raw * RARITY[def.rarity].valuePct / 100);
}
function smeltedWorth(id, depth = 0) {
  const r = T.mining?.smelt?.[id];
  if (!r || depth > 3) return null;
  return Object.entries(r).reduce((a, [k, n]) => a + n * (smeltedWorth(k, depth + 1) ?? (T.market.material[CARDS[k]?.rarity] ?? T.market.material.junk)), 0);
}
function coinsOf(card) {
  const m = T.market;
  if (CARDS[card.id].kind === "material") return smeltedWorth(card.id) ?? m.material[CARDS[card.id].rarity] ?? m.material.junk;
  if (CARDS[card.id].kind === "fish" || CARDS[card.id].kind === "treasure") return CARDS[card.id].price;
  const coins = weighed(card, statsOf(card)) * m.coinsPerValue * (m.mutationTimes[card.m] ?? 1) * (m.rarityTimes[CARDS[card.id].rarity] ?? 1);
  return Math.max(m.step, Math.round(coins / m.step) * m.step);
}

// js/game/pets.js
var isFed = (save, id, now) => {
  const x = save.pets?.have?.[id];
  return !!x && x.fedAt > 0 && now - x.fedAt < T.pets.fedMs;
};
var isGrown = (save, id) => (save.pets?.have?.[id]?.days || 0) >= T.pets.growDays;
var following = (save) => save.pets?.with && save.pets.have[save.pets.with] ? save.pets.with : null;
function petWord(save, now) {
  const id = following(save);
  if (!id) return null;
  const tag = save.pets.have[id].tag;
  return `${id}.${isGrown(save, id) ? "g" : "b"}.${isFed(save, id, now) ? "f" : "h"}${tag ? `.${tag}` : ""}`;
}

// js/game/giantrelics.js
var GIANT_RELICS = CARD_IDS.filter((id) => CARDS[id].kind === "treasure" && CARDS[id].source === "giant");
var CROWN = "giants_crown";
var heldIds = /* @__PURE__ */ new WeakMap();
function holds(save, id) {
  const cards = save?.cards;
  if (!cards || typeof cards !== "object") return false;
  let ids = heldIds.get(cards);
  if (!ids) {
    ids = new Set(Object.values(cards).map((c) => c?.id));
    heldIds.set(cards, ids);
  }
  return ids.has(id);
}

// js/game/profile.js
var PARTS = {
  hair: Object.keys(HAIRS),
  hairc: Object.keys(HAIR_COLOURS),
  skin: Object.keys(SKINS),
  top: [...Object.keys(CLOTHS), ...Object.keys(TOPS)],
  pants: Object.keys(CLOTHS),
  cape: ["none", ...Object.keys(CLOTHS), ...Object.keys(CAPES)],
  boots: BOOTS,
  face: ["none", ...Object.keys(ACCESSORIES.face)],
  neck: ["none", ...Object.keys(ACCESSORIES.neck)],
  back: ["none", ...Object.keys(ACCESSORIES.back)],
  jewel: ["none", ...Object.keys(T.jeweler.wear)]
  // (one piece of the jeweler's worn: js/data/hero-jewels.js)
};
var KEYS = Object.keys(PARTS);
var LATER = { boots: "leather", face: "none", neck: "none", back: "none", jewel: "none" };
var FIRST = KEYS.filter((k) => !Object.hasOwn(LATER, k));
var BEFORE_JEWELS = KEYS.filter((k) => k !== "jewel");
var writeLook = (parts) => (Object.keys(LATER).every((k) => (parts[k] || LATER[k]) === LATER[k]) ? FIRST : (parts.jewel || "none") === "none" ? BEFORE_JEWELS : KEYS).map((k) => parts[k] || LATER[k]).join(".") + (parts.body === "tall" ? ".tall" : "");
var OLD_HAIR_COLOURS = { blue: "sky", green: "mint" };
function readLook(look) {
  if (typeof look !== "string" || look.length > 160) return null;
  if (OLD_CLOAKS.includes(look)) return { hair: "hood", hairc: "brown", skin: "light", top: "cream", pants: "grey", cape: look, ...LATER, body: "normal" };
  const words = look.split(".").map((w, i) => i === 1 && OLD_HAIR_COLOURS[w] || w);
  const body = [FIRST, BEFORE_JEWELS, KEYS].some((k) => words.length === k.length + 1) && words.at(-1) === "tall" && Object.hasOwn(BODIES, "tall") ? words.pop() : "normal";
  const keys = [FIRST, BEFORE_JEWELS, KEYS].find((k) => k.length === words.length) || KEYS;
  if (words.length !== keys.length || !keys.every((k, i) => PARTS[k].includes(words[i]))) return null;
  if (keys === KEYS && words[KEYS.indexOf("jewel")] === "none") return null;
  return { ...LATER, ...Object.fromEntries(keys.map((k, i) => [k, words[i]])), body };
}
var isLook = (look) => readLook(look) !== null;
function jewelOf(save) {
  const id = readLook(save.profile?.look)?.jewel;
  return id && id !== "none" && (save.stacks?.[id] || 0) > 0 ? id : null;
}
var needs = (save, hat) => HAT_NEEDS[hat] && !Object.values(save.cards || {}).some((c) => c.id === HAT_NEEDS[hat]) ? HAT_NEEDS[hat] : null;
var PLAIN_LOOK = writeLook(readLook(OLD_CLOAKS[0]));
var BORN = { hair: FREE_HAIRS, hairc: ["brown", "black", "blond", "ginger", "brown", "black", "sandy", "auburn"], top: ["cream", "cream", "green", "red", "blue", "grey"], pants: ["grey", "blue", "grey"] };
function defaultProfile(seed) {
  const h = hashSeed("profile", seed);
  const { words } = T.profile;
  return { name: `${words[h % words.length]} ${100 + (h >>> 8) % 900}`, look: madeLook(seed, OLD_CLOAKS[(h >>> 20) % OLD_CLOAKS.length]) };
}
function madeLook(seed, cape) {
  const pick = (k, from) => from[hashSeed("look", k, seed) % from.length];
  return writeLook({ hair: pick("hair", BORN.hair), hairc: pick("hairc", BORN.hairc), skin: pick("skin", PARTS.skin), top: pick("top", BORN.top.filter((c) => c !== cape)), pants: pick("pants", BORN.pants), cape });
}
function profileOf(save, now = Date.now()) {
  const made2 = defaultProfile(save.seed);
  const own = save.profile?.look;
  const out = { name: save.profile?.name || made2.name, look: OLD_CLOAKS.includes(own) ? madeLook(save.seed, own) : isLook(own) ? own : made2.look };
  if (readLook(out.look).jewel !== "none" && !jewelOf(save)) out.look = writeLook({ ...readLook(out.look), jewel: "none" });
  if (save.hat && !needs(save, save.hat)) out.hat = save.hat;
  if (save.aura && save.settings?.aura !== "off") out.aura = save.aura;
  if (save.casino?.drink) out.drink = { ...save.casino.drink };
  const animal = petWord(save, now);
  if (animal) out.animal = animal;
  if (holds(save, CROWN)) out.crown = true;
  return out;
}

// js/game/cardrows.js
var tagOf = (uid) => {
  const at = uid.lastIndexOf("#");
  return { count: uid.slice(0, at), n: Number(uid.slice(at + 1)) };
};
function unpackCard(uid, row) {
  const { count, n } = tagOf(uid);
  const card = { ...row };
  if (card.id === void 0) {
    const cut = count.indexOf("__");
    card.id = cut < 0 ? count : count.slice(0, cut);
    if (cut >= 0) card.m = count.slice(cut + 2);
  }
  if (card.n === void 0) card.n = n;
  if (card.q === void 0) card.q = {};
  if (card.xp === void 0) card.xp = 0;
  return card;
}

// js/game/polls.js
var POLL = { q: 160, answer: 60, min: 2, max: 10, days: [1, 3, 7, 14, 0], note: 200 };
var POLL_SHOWN_MS = 7 * 864e5;
var line = (x) => String(x ?? "").replace(/[\p{Cc}\p{Cf}]+/gu, " ").replace(/\s+/g, " ").trim();
function cleanPoll({ q, options, days, write } = {}) {
  const out = { q: line(q), options: (Array.isArray(options) ? options : []).map(line).filter(Boolean), days: Number(days), write: write === true };
  if (!out.q) throw new Error("Write the question first.");
  if (out.q.length > POLL.q) throw new Error(`A question has ${POLL.q} letters at most.`);
  if (out.options.length < POLL.min) throw new Error(`Give at least ${POLL.min} answers.`);
  if (out.options.length > POLL.max) throw new Error(`Give ${POLL.max} answers at most.`);
  if (out.options.some((o) => o.length > POLL.answer)) throw new Error(`An answer has ${POLL.answer} letters at most.`);
  if (new Set(out.options.map((o) => o.toLowerCase())).size < out.options.length) throw new Error("Two answers are the same.");
  if (!POLL.days.includes(out.days)) throw new Error("Pick how long it stays open.");
  return out;
}

// js/game/feedback.js
var FEEDBACK = { kinds: ["bug", "idea", "feedback", "balance", "question", "other"], text: 1e3, reply: 1e3, perDay: 10 };
var FEEDBACK_SHOWN_MS = 60 * 864e5;
function cleanText(x, max) {
  return String(x ?? "").replace(/\r\n?/g, "\n").replace(/[^\S\n]+/g, " ").replace(/[\p{Cc}\p{Cf}]/gu, (c) => c === "\n" ? c : "").split("\n").map((l) => l.trim()).join("\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
}
function cleanReply(x) {
  const out = cleanText(x, FEEDBACK.reply + 1);
  if (out.length > FEEDBACK.reply) throw new Error(`An answer has ${FEEDBACK.reply} letters at most.`);
  return out;
}

// js/data/features.js
var FEATURES = {};
var featureOn = (id) => FEATURES[id] !== false && !liveOff(id);
var water = (op, save) => {
  const w = op.water ?? (op.type === "fishAuto" ? save?.fishing?.autoWater : op.type === "fishReel" ? save?.fishing?.pending?.water : void 0);
  return w === "river" ? "river" : "lake";
};
var SHOP = ["buyRod", "buyBait"];
var upgradeAt = (op) => op.at === "anvil" || op.at === "magic" ? op.at : "forge";
var deepOp = (op) => op.type === "mineDown" || /^mine/.test(op.type) && Number.isInteger(op.floor) && op.floor > 1;
var benches = (parent, rows) => rows.map(([id, name, covers, ops, are = false]) => ({ id, name, covers, ops, parent, are }));
var PENS = ["puppy", "kitten", "bunny", "hamster", "parrot", "chick", "fox", "turtle", "frog", "hedgehog", "piglet", "penguin", "dragon", "slime", "phoenix"];
var TAGS = ["coin", "xp", "rare", "auto", "sell", "forage", "dmg", "hp"];
var SWITCHES = [
  { id: "casino", name: "The Casino", covers: ["casino", "casinoup"], ops: (op) => /^casino/.test(op.type) && op.type !== "casinoPrize" },
  { id: "market", name: "The Market", covers: ["market"], ops: (op) => /^(trade|bazaar)/.test(op.type) },
  { id: "forest", name: "The Forest", covers: ["forest"], ops: (op) => /^forest/.test(op.type) && op.type !== "forestBuddy" && op.type !== "forestClaim" },
  // (loot already won is paid: the server pays it before any move)
  { id: "lake", name: "Fishing at the Lake", covers: ["lake"], ops: (op, save) => (/^fish/.test(op.type) || SHOP.includes(op.type)) && water(op, save) === "lake" },
  { id: "river", name: "The River", covers: ["river"], ops: (op, save) => (/^fish/.test(op.type) || SHOP.includes(op.type)) && water(op, save) === "river" || /^(otter|river|hut|dam|shed|rack|pan|cook|dry|buildRod|buyOtterRod)/.test(op.type) },
  { id: "deep", name: "The Deep", covers: ["deep"], ops: (op) => op.type === "startBattle" && op.mode === "deep" },
  { id: "museum", name: "The Museum", covers: ["museum"], ops: (op) => /^museum(Give|Wish)$/.test(op.type) },
  // (what the dragon holds is still paid: museumClaim)
  { id: "magic", name: "The Magic tower", covers: ["magic", "magicroom"], ops: (op) => /^magic/.test(op.type) || op.type === "upgrade" && upgradeAt(op) === "magic" },
  { id: "smithy", name: "The Blacksmith", covers: ["smithy"], ops: (op) => /^smith/.test(op.type) || op.type === "upgrade" && upgradeAt(op) === "anvil" },
  { id: "jeweler", name: "The Jeweler", covers: ["jeweler"], ops: (op) => /^jewel/.test(op.type) },
  { id: "clothes", name: "The Clothes shop", covers: ["clothes", "clothesback"], ops: (op) => ["clothesBuy", "outfitBuy"].includes(op.type) },
  { id: "petshop", name: "The Pet shop", covers: ["petshop"], ops: (op) => ["petBuy", "petTagBuy", "petFoodBuy", "petFoodMake"].includes(op.type) },
  { id: "nightshop", name: "The Night market", covers: ["nightshop"], ops: (op) => op.type === "nightBuy" },
  { id: "forge", name: "The Forge", covers: ["forge"], ops: (op) => op.type === "craft" || op.type === "upgrade" && upgradeAt(op) === "forge" },
  { id: "trips", name: "Expeditions", covers: ["trips"], ops: (op) => op.type === "startExpedition" },
  { id: "mine", name: "The mine (Mountains)", covers: ["mine", "smelter", "toolshed", "orders", "cart", "geodes"], ops: (op) => /^mine|^(smelt|kitMake|pickMake|stoneMake|orderFill|orderReroll|scrapSell|openGeode)$/.test(op.type) },
  { id: "merchants", name: "Travelling merchants", covers: [], ops: (op) => op.type === "merchantTrade" },
  { id: "folk", name: "Townsfolk", covers: [], ops: (op) => op.type === "folkGive" || op.type === "folkClaim" },
  // (off: nobody walks about, no jobs: js/ui/folk.js)
  { id: "town", name: "Town projects", covers: ["town", "town2", "town3"], ops: (op) => op.type === "townGive" },
  // (the Plaza's lot, or the posters on the board in the town hall: js/game/town.js; marks reached are still paid)
  // (trading with another player: no trade made or taken while it is off; an offer still waiting can be taken back or
  // declined, its things come back)
  { id: "swap", name: "Trading", covers: ["swap"], ops: (op) => op.type === "swapOffer" || op.type === "swapAccept" },
  { id: "giant", name: "The Giant", covers: [], ops: (op) => op.type === "giantHit" },
  // (a fallen Giant's loot is paid: by letter)
  // (Giant's Hollow: the Giant's own map under the River, its catapult, swings together: js/game/giant.js. Off, the Giant
  // stands in the Forest as before. It needs its SQL: tools/supabase/schema.sql "Giant's Hollow". Switched on by the owner
  // with the publish (their pick, 2026-12-26); local play has it on: tools/play-local.mjs)
  { id: "hollow", name: "Giant\u2019s Hollow", covers: ["hollow", "catapult"], ops: (op) => op.type === "giantBuild", start: "off" },
  // (Luck levels: no move of its own; while off no Luck XP is given, no level's prize paid, and no luck counts: js/game/luck.js)
  { id: "luck", name: "Luck levels", covers: [], ops: () => false },
  // (a badge worn by the name: none is put on, and none shows, by a name or on a profile, while it is off: js/game/sheet.js wornBadge)
  { id: "badges", name: "Badges by the name", are: true, covers: [], ops: (op) => op.type === "wearBadge" },
  // (helpers lent to friends: js/game/lend.js. `start: 'off'`: off until the owner switches it on, once its SQL is run.
  // While off nothing is lent or taken, and a fight has no friend's helper; what a helper won is still paid)
  { id: "lend", name: "Helpers lent to friends", are: true, covers: [], ops: (op) => op.type === "lendSet" || op.type === "lendTake", start: "off" },
  // (`start: 'off'`: off until the owner switches it on on the stats page, a part whose SQL is run first: while the
  // switches table has no row for it, the server counts it off. Town buildings: a project's building stands in town for
  // good once a week of it reached its last mark (js/game/townbuilt.js); off, none stands, and none is looked for.
  // Town bingo: the town hall's weekly card (js/game/bingo.js), once the town hall is built; it has no move of its own
  // (the server tells the squares a player did, and pays the lines): off, none is told or paid, and its board in the hall
  // is shut (the hall stays open while it stands: the town's projects are posted in it).)
  { id: "buildings", name: "Town buildings", covers: [], ops: () => false, start: "off" },
  { id: "bingo", name: "Town bingo", covers: ["bingo"], ops: () => false, start: "off" },
  // (the game in another language than English, js/lang/index.js: while off every page is in English, whatever was chosen,
  // and the Settings have no Language row. No move of its own, no SQL: a page sees it at the server's next answer)
  { id: "lang", name: "Languages", are: true, covers: [], ops: () => false },
  // ---- a bench of a place, shut by itself (the owner's ask, 2026-12-25: "in the smith three inside it, one for each
  // bench"): `parent` the place's switch, which shuts it too; its `covers` are the places inside (the room's benches),
  // its `ops` some of the place's. `are`: a name said in the plural. Ids: small letters only (the switches table).
  ...benches("smithy", [
    ["smithyanvil", "The anvil", ["anvil"], (op) => op.type === "upgrade" && upgradeAt(op) === "anvil"],
    ["smithygrind", "The grindstone", ["grind"], (op) => op.type === "smithReroll"],
    ["smithyfurnace", "The furnace", ["furnace"], (op) => op.type === "smithSmelt"]
  ]),
  ...benches("jeweler", [
    ["jewelermake", "The jeweler\u2019s counter", ["bench", ...["quartz_bracelet", "amber_amulet", "emerald_brooch", "amethyst_studs", "sapphire_pendant", "ruby_ring"].map((k) => `case_${k}`)], (op) => op.type === "jewelMake"],
    ["jewelerpolish", "The polishing wheel", ["polish_wheel"], (op) => op.type === "jewelPolish"]
  ]),
  ...benches("magic", [
    ["magicaltar", "The star altar", ["altar"], (op) => op.type === "magicStar"],
    ["magiccauldron", "The cauldron", ["cauldron"], (op) => op.type === "magicDust"],
    ["magicfont", "The blessing font", ["font"], (op) => op.type === "upgrade" && upgradeAt(op) === "magic"]
  ]),
  ...benches("petshop", [
    ["petpets", "Pets", PENS.map((k) => `pen_${k}`), (op) => op.type === "petBuy", true],
    ["pettags", "Pet tags", TAGS.map((k) => `tag_${k}`), (op) => op.type === "petTagBuy", true],
    ["petfood", "Pet food", ["food"], (op) => op.type === "petFoodBuy"],
    ["petmixer", "The mixing table", ["mixer"], (op) => op.type === "petFoodMake"]
  ]),
  // (the Cashier has none: chips can always be cashed while the Casino is open)
  ...benches("casino", [
    ["casinoslots", "The slot machines", ["slots_purple", "slots", "slots_blue", "slots_gold"], (op) => op.type === "casinoSlots", true],
    ["casinowheel", "The Wheel of Fortune", ["wheel"], (op) => op.type === "casinoWheel"],
    ["casinoshell", "The shell games", ["shell", "shell_blue", "shell_gold"], (op) => op.type === "casinoShell", true],
    ["casinoflip", "The coin flips", ["coinflip_green", "coinflip", "coinflip_teal"], (op) => op.type === "casinoFlip", true],
    ["casinoroulette", "Roulette", ["roulette"], (op) => op.type === "casinoRoulette"],
    ["casinotwentyone", "Twenty-One", ["twentyone"], (op) => ["casinoDeal", "casinoHit", "casinoStand"].includes(op.type)],
    ["casinohilo", "High or low", ["hilo"], (op) => op.type === "casinoHiLo"],
    ["casinodice", "Dice", ["dice"], (op) => op.type === "casinoDice"],
    ["casinoduel", "Creature duels", ["duel"], (op) => op.type === "casinoDuel", true],
    ["casinobar", "The bar", ["bar"], (op) => op.type === "casinoDrink"]
  ]),
  ...benches("lake", [
    ["lakefishing", "The Lake\u2019s fishing spot", ["rod"], (op, save) => /^fish/.test(op.type) && water(op, save) === "lake"],
    ["lakeshop", "The fishing shop", ["fishshop"], (op, save) => SHOP.includes(op.type) && water(op, save) === "lake"]
  ]),
  ...benches("river", [
    ["riverfishing", "Fishing at the River", [], (op, save) => /^fish/.test(op.type) && water(op, save) === "river"],
    ["rivermill", "The mill", ["mill"], (op, save) => SHOP.includes(op.type) && water(op, save) === "river"],
    ["riverworkshop", "The rod workshop", ["workshop"], (op) => op.type === "buildRod"],
    ["riverotters", "The otters", ["otters", "basket"], (op) => /^otter/.test(op.type) || op.type === "buyOtterRod", true],
    ["riverhut", "The old fisher\u2019s hut", ["hut"], (op) => /^hut/.test(op.type)],
    ["rivercampfire", "The campfire", ["campfire", "fireup"], (op) => /^(cook|pan)/.test(op.type)],
    ["riverdam", "The beaver dam", ["dam"], (op) => op.type === "damTap"],
    ["rivershed", "The drying shed", ["shed", "shedup"], (op) => /^(dry|shed|rack)/.test(op.type)]
  ]),
  ...benches("museum", [
    ["museumgive", "Giving to the Museum", ["lake_tank", "river_tank", "stone_desk", "gem_case", "creatures_case", "equipment_case", "blessings_case", "nature_case", "curios_case"], (op) => op.type === "museumGive"],
    ["museumwish", "The visitors", ["visitor", "visitor2", "visitor3"], (op) => op.type === "museumWish", true]
  ]),
  // (the Mountains: the mine and the stands by it; the geode cutter's is a move of the whole game's, there. The mine's
  // floors below the first are a bench of their own: the way down and every move on them, js/game/mine.js)
  ...benches("mine", [
    ["minedig", "The mine", ["mine"], (op) => /^mine/.test(op.type) && !deepOp(op)],
    ["minedeep", "The mine\u2019s lower floors", [], deepOp],
    ["minesmelter", "The smelter", ["smelter"], (op) => op.type === "smelt"],
    ["minetoolshed", "The tool shed", ["toolshed"], (op) => op.type === "kitMake"],
    ["minepicks", "Pickaxes at the tool shed", [], (op) => op.type === "pickMake", true],
    // (their rack in the shed's window, hidden while off: the pickaxes held still dig)
    ["minestone", "The Fortune Stone at the tool shed", [], (op) => op.type === "stoneMake"],
    // (its rack hidden while off: a Stone held still works, js/game/fortune.js)
    ["mineorders", "The order board", ["orders"], (op) => /^order(Fill|Reroll)$/.test(op.type)],
    ["minecart", "The cart", ["cart"], (op) => op.type === "scrapSell"],
    ["minegeodes", "The geode cutter", ["geodes"], (op) => op.type === "openGeode"]
  ]),
  // (the Forge's are tabs of its menu: their moves are refused, the menu stays)
  ...benches("forge", [
    ["forgecraft", "Crafting at the Forge", [], (op) => op.type === "craft"],
    ["forgeupgrade", "Upgrades at the Forge", [], (op) => op.type === "upgrade" && upgradeAt(op) === "forge", true]
  ])
];
var LOCKS = [
  // (the town hall: its door, and the board inside it, where the projects are given while it stands; its bingo goes on
  // being counted and paid, as a switched-off place's prizes are)
  { id: "townhall", name: "The Town hall", covers: [], ops: (op) => op.type === "townGive" && featureOn("buildings") },
  { id: "clocktower", name: "The Clock tower", covers: [], ops: () => false },
  { id: "garden", name: "The Flower garden", covers: [], ops: () => false }
];
var NEXT_UPDATE = "nextupdate";
var STARTS_OFF = SWITCHES.filter((w) => w.start === "off").map((w) => w.id);
var LIVE = new Set(STARTS_OFF);
var ALL = [...SWITCHES, ...LOCKS];
var COVERED = new Map(SWITCHES.flatMap((w) => w.covers.map((id) => [id, w])));
var BY_ID = new Map(ALL.map((w) => [w.id, w]));
var shutBy = (w) => w.parent && LIVE.has(w.parent) ? BY_ID.get(w.parent) : LIVE.has(w.id) ? w : null;
function liveOff(id) {
  return !!offSwitch(id);
}
var offSwitch = (id) => BY_ID.has(id) ? shutBy(BY_ID.get(id)) : COVERED.has(id) ? shutBy(COVERED.get(id)) : null;

// js/game/player.js
var need2 = [0];
function playerXpForNext(L) {
  const P = T.player;
  for (let i = need2.length; i <= L; i++) need2[i] = P.xpStep * Math.round(P.xpBase / P.xpStep * Math.pow(i, P.xpPow));
  return need2[L];
}
function playerLevelInfo(xp) {
  let level = 1;
  let into = Math.max(0, Math.floor(xp) || 0);
  while (into >= playerXpForNext(level)) into -= playerXpForNext(level++);
  return { level, into, need: playerXpForNext(level) };
}

// js/game/townbuilt.js
var isBuilding = (id) => typeof id === "string" && T.town.projects.some((p) => p.id === id);

// server/admin.js
var SPANS = [1, 7, 30, 0];
var no = { status: 403, body: { error: "This page is only for the game's owner." } };
var SKIP = Object.keys(CARDS).filter((id) => isStack(id));
var coinsSafe = (card) => {
  try {
    return CARDS[card.id] ? coinsOf(card) : 0;
  } catch {
    return 0;
  }
};
function stackKinds(stacks, kinds) {
  const out = { ...kinds };
  for (const [sid, n] of Object.entries(stacks || {})) {
    if (!CARDS[sid] || !(n > 0)) continue;
    const kind = CARDS[sid].kind;
    out[kind] = (out[kind] || 0) + coinsSafe({ id: sid, n: 0, q: {}, xp: 0 }) * n;
  }
  return out;
}
async function adminLook({ user, verified, days, now, db }) {
  if (!verified) return no;
  if (!SPANS.includes(days)) return { status: 400, body: { error: "There is no such span of days." } };
  const raw = await db.statsRead(user, days, now, SKIP);
  if (!raw) return no;
  const at = new Map(raw.players.map((p, i) => [p.user, i]));
  const who = (id) => at.get(id) ?? null;
  const worth = /* @__PURE__ */ new Map(), by = /* @__PURE__ */ new Map(), top = /* @__PURE__ */ new Map();
  for (const [id, uid, row] of raw.bags || []) {
    const card = unpackCard(uid, row), coins = coinsSafe(card);
    worth.set(id, (worth.get(id) || 0) + coins);
    const kinds = by.get(id) || by.set(id, {}).get(id), kind = CARDS[card.id]?.kind || "other";
    kinds[kind] = (kinds[kind] || 0) + coins;
    const best = top.get(id) || top.set(id, []).get(id);
    best.push([card.id, card.m || null, coins]);
    if (best.length > 3) {
      best.sort((a, b) => b[2] - a[2]);
      best.length = 3;
    }
  }
  const { bags, ...rest } = raw;
  return { status: 200, body: {
    ...rest,
    players: raw.players.map(({ user: id, seed, profile, ...p }) => {
      const { name, look } = profileOf({ seed, profile });
      return {
        ...p,
        name,
        look,
        me: id === user,
        // (the look: what they wear, admin/clothes.js)
        worth: worth.get(id) || 0,
        stackWorth: Object.entries(p.stacks || {}).reduce((a, [sid, n]) => a + (CARDS[sid] ? coinsSafe({ id: sid, n: 0, q: {}, xp: 0 }) * n : 0), 0),
        worthBy: stackKinds(p.stacks, by.get(id) || {}),
        dearest: (top.get(id) || []).sort((a, b) => b[2] - a[2])
      };
    }),
    odd: raw.odd.map(([k, day, id, v, usual]) => [k, day, who(id), v, usual]),
    mostPacks: raw.mostPacks && [raw.mostPacks[0], who(raw.mostPacks[1]), raw.mostPacks[2]],
    stages: raw.stages.map(([id, ...s]) => [who(id), ...s]),
    up: raw.up.map((l) => ({ ...l, seller: who(l.seller) })),
    sold: raw.sold.map((l) => ({ ...l, seller: who(l.seller), buyer: who(l.buyer) })),
    traders: raw.traders.map(([id, ...t]) => [who(id), ...t]),
    topSale: raw.topSale && { ...raw.topSale, seller: who(raw.topSale.seller), buyer: who(raw.topSale.buyer) },
    casino: raw.casino.map((c) => ({ ...c, user: who(c.user) })),
    finds: raw.finds.map(([id, ...f]) => [who(id), ...f]),
    // (trades between players: none before the database's stats_read has them, then the page says so)
    swaps: raw.swaps ? raw.swaps.map((o) => ({ ...o, from: who(o.from), to: who(o.to) })) : void 0
  } };
}
async function adminPolls({ user, verified, poll, now, db }) {
  if (!verified) return no;
  const what = poll?.do;
  let data = {};
  if (what === "new") {
    try {
      data = cleanPoll(poll);
    } catch (e) {
      return { status: 400, body: { error: e.message } };
    }
  } else if (what === "end" || what === "delete") {
    if (!Number.isSafeInteger(poll.id)) return { status: 400, body: { error: "There is no such poll." } };
    data = { id: poll.id };
  } else if (what !== "list") return { status: 400, body: { error: "Polls cannot do that." } };
  const polls = await db.pollAdmin(user, what, data, now);
  return polls ? { status: 200, body: { now, polls } } : no;
}
async function adminSwitches({ user, verified, sw, now, db }) {
  if (!verified) return no;
  let id = null, off = false, at = now;
  if (sw?.do === "set") {
    if (!SWITCHES.some((w) => w.id === sw.id) || typeof sw.off !== "boolean") return { status: 400, body: { error: "There is no such switch." } };
    ({ id, off } = sw);
  } else if (sw?.do === "update") {
    if (sw.at !== null && !(Number.isFinite(sw.at) && sw.at > now && sw.at <= now + UPDATE_AHEAD)) return { status: 400, body: { error: "Pick a time in the next 60 days." } };
    [id, off, at] = [NEXT_UPDATE, sw.at !== null, sw.at ?? now];
  } else if (sw?.do !== "list") return { status: 400, body: { error: "Switches cannot do that." } };
  const rows = await db.switchAdmin(user, id, off, at);
  const next = rows?.find((r) => r.id === NEXT_UPDATE && r.off)?.at ?? null;
  return rows ? { status: 200, body: { now, switches: rows.filter((r) => SWITCHES.some((w) => w.id === r.id)), next } } : no;
}
var UPDATE_AHEAD = 60 * 24 * 60 * 60 * 1e3;
async function adminTown({ user, verified, town: town2, now, db }) {
  if (!verified) return no;
  let id = null, built = false, pick = null, lock = null;
  if (town2?.do === "set") {
    if (!isBuilding(town2.id) || typeof town2.built !== "boolean") return { status: 400, body: { error: "There is no such building." } };
    ({ id, built } = town2);
  } else if (town2?.do === "lock") {
    if (!LOCKS.some((l) => l.id === town2.id) || typeof town2.locked !== "boolean") return { status: 400, body: { error: "There is no such building." } };
    lock = town2;
  } else if (town2?.do === "pick") {
    if (town2.id !== "" && !isBuilding(town2.id)) return { status: 400, body: { error: "There is no such building." } };
    pick = town2.id;
  } else if (town2?.do !== "list") return { status: 400, body: { error: "Buildings cannot do that." } };
  if (id && !built || lock?.locked) {
    const was = await db.townBuiltAdmin(user, null, false, now);
    if (!was) return no;
    const finished = !!was.find((r) => r.id === (id || lock.id))?.week;
    if (id && finished) return { status: 400, body: { error: "A building its project finished is not taken down: lock it instead." } };
    if (lock && !finished) return { status: 400, body: { error: "Only a building its project finished is locked." } };
  }
  const rows = await db.townBuiltAdmin(user, id, built, now);
  const picked = rows && await db.townPickAdmin(user, pick, now);
  const switches = picked && await db.switchAdmin(user, lock ? lock.id : null, lock ? lock.locked : false, now);
  const told = switches && await db.townNow();
  return told ? { status: 200, body: {
    now,
    built: rows,
    pick: picked.pick || null,
    begun: told.begun || [],
    board: switches.some((w) => w.id === "buildings" && w.off === false),
    locked: switches.filter((w) => w.off && LOCKS.some((l) => l.id === w.id)).map((w) => w.id).sort()
  } } : no;
}
async function adminFeedback({ user, verified, feedback, now, db }) {
  if (!verified) return no;
  const what = feedback?.do;
  let data = {};
  if (what !== "list") {
    if (!["reply", "done", "completed", "delete"].includes(what)) return { status: 400, body: { error: "Messages cannot do that." } };
    if (!Number.isSafeInteger(feedback.id)) return { status: 400, body: { error: "There is no such message." } };
    data = { id: feedback.id };
    if (what === "reply") {
      try {
        data.reply = cleanReply(feedback.reply);
      } catch (e) {
        return { status: 400, body: { error: e.message } };
      }
    }
    if (what === "done") data.done = feedback.done !== false;
    if (what === "completed") data.completed = feedback.completed !== false;
  }
  const list = await db.feedbackAdmin(user, what, data, now);
  if (!list) return no;
  return { status: 200, body: { now, messages: list.map(({ seed, profile, level, ...m }) => ({
    ...m,
    completed: m.completed === true,
    name: seed == null ? "A player who left" : profileOf({ seed, profile }).name,
    level: Number.isFinite(level) ? playerLevelInfo(level).level : null
  })) } };
}

// server/auth.js
var b64url = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - s.length % 4) % 4)), (c) => c.charCodeAt(0));
var json = (part) => JSON.parse(new TextDecoder().decode(b64url(part)));
var KEEP_MS = 60 * 60 * 1e3;
var SKEW_S = 30;
function tokenChecker({ url, fetch = globalThis.fetch, subtle = globalThis.crypto.subtle, now = () => Date.now() }) {
  let keys = null;
  let keysAt = 0;
  let asked = null;
  async function fetchKeys() {
    const r = await fetch(`${url}/auth/v1/.well-known/jwks.json`);
    if (!r.ok) throw new Error(`keys: ${r.status}`);
    const out = /* @__PURE__ */ new Map();
    for (const k of (await r.json()).keys || []) {
      if (k.kty !== "EC" || k.crv !== "P-256" || !k.kid) continue;
      const { kty, crv, x, y } = k;
      out.set(k.kid, await subtle.importKey("jwk", { kty, crv, x, y }, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]));
    }
    keys = out;
    keysAt = now();
  }
  async function keyFor(kid) {
    if (!keys || now() - keysAt > KEEP_MS || !keys.has(kid)) {
      asked ||= fetchKeys().finally(() => {
        asked = null;
      });
      await asked;
    }
    return keys.get(kid) || null;
  }
  return async function check(token) {
    const parts = typeof token === "string" ? token.split(".") : [];
    if (parts.length !== 3) return { bad: true };
    let head, body;
    try {
      head = json(parts[0]);
      body = json(parts[1]);
    } catch {
      return { bad: true };
    }
    if (head.alg !== "ES256" || !head.kid) return null;
    let key;
    try {
      key = await keyFor(head.kid);
    } catch {
      return null;
    }
    if (!key) return null;
    let good;
    try {
      good = await subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, b64url(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
    } catch {
      good = false;
    }
    if (!good) return { bad: true };
    const t = now() / 1e3;
    const aud = Array.isArray(body.aud) ? body.aud : [body.aud];
    if (!(body.exp > t - SKEW_S) || body.iss !== `${url}/auth/v1` || !aud.includes("authenticated") || body.role !== "authenticated" || typeof body.sub !== "string" || !body.sub) return { bad: true };
    return { user: { id: body.sub, is_anonymous: body.is_anonymous === true, email: typeof body.email === "string" && body.email ? body.email : null } };
  };
}

// server/admin-edge.js
var checkToken = tokenChecker({ url: Deno.env.get("SUPABASE_URL") });
var CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};
var json2 = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } });
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json2(405, { error: "POST only." });
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL"), Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false, autoRefreshToken: false } });
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const local = await checkToken(token).catch(() => null);
    if (local?.bad) return json2(401, { error: "Sign in first." });
    let user = local?.user;
    let verified = !!user && !user.is_anonymous && !!user.email;
    if (!user) {
      const { data } = await admin.auth.getUser(token);
      if (!data?.user) return json2(401, { error: "Sign in first." });
      user = data.user;
      verified = !user.is_anonymous && !!user.email && !!user.email_confirmed_at;
    }
    let body;
    try {
      body = await req.json();
    } catch {
      return json2(400, { error: "Not a question." });
    }
    const rpc = async (name, args) => {
      const { data, error } = await admin.rpc(name, args);
      if (error) throw new Error(`database: ${error.message}`);
      return data;
    };
    const db = {
      statsRead: (id, days, now, skip) => rpc("stats_read", { p_user: id, p_days: days, p_now: new Date(now).toISOString(), p_skip: skip }),
      pollAdmin: (id, what, poll, now) => rpc("poll_admin", { p_user: id, p_do: what, p_poll: poll, p_now: new Date(now).toISOString() }),
      feedbackAdmin: (id, what, arg, now) => rpc("feedback_admin", { p_user: id, p_do: what, p_arg: arg, p_now: new Date(now).toISOString() }),
      switchAdmin: async (id, sid, off, now) => {
        const rows = await rpc("switch_admin", { p_user: id, p_id: sid, p_off: off, p_now: new Date(now).toISOString() });
        return rows && rows.map((r) => ({ id: r.id, off: r.off, at: Date.parse(r.at) }));
      },
      townBuiltAdmin: async (id, bid, built, now) => {
        const rows = await rpc("town_built_admin", { p_user: id, p_id: bid, p_built: built, p_now: new Date(now).toISOString() });
        return rows && rows.map((r) => ({ id: r.id, week: r.week, at: Date.parse(r.at) }));
      },
      townPickAdmin: (id, pid, now) => rpc("town_pick_admin", { p_user: id, p_id: pid, p_now: new Date(now).toISOString() })
    };
    const who = { user: user.id, verified, now: Date.now(), db };
    const out = body?.switch ? await adminSwitches({ ...who, sw: body.switch }) : body?.town ? await adminTown({ ...who, town: body.town }) : body?.poll ? await adminPolls({ ...who, poll: body.poll }) : body?.feedback ? await adminFeedback({ ...who, feedback: body.feedback }) : await adminLook({ ...who, days: body?.days });
    return json2(out.status, out.body);
  } catch {
    return json2(500, { error: "The server had a problem. Try again." });
  }
});
