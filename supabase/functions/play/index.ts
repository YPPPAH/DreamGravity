// @ts-nocheck
// Built by tools/build-server.mjs from server/edge.js. Do not edit: change the sources and build again.
// sources: {"sha256":"a4fe3a3c7c5d845e84fc92d9a27591bb2d895dcdc7cca8dae150bba395182c30","files":["js/data/cards.js","js/data/families.js","js/data/features.js","js/data/firefly-spots.js","js/data/gift-spots.js","js/data/looks.js","js/data/merchant-spots.js","js/data/mine-deep.js","js/data/mine.js","js/data/museum.js","js/data/night-spots.js","js/data/pets.js","js/data/river-spots.js","js/data/shake-spots.js","js/data/statuses.js","js/data/townbuilt.js","js/data/tuning.js","js/data/tuning/bingo.js","js/data/tuning/boardpacks.js","js/data/tuning/bonus.js","js/data/tuning/book.js","js/data/tuning/boots.js","js/data/tuning/casino.js","js/data/tuning/clothes.js","js/data/tuning/deep.js","js/data/tuning/event.js","js/data/tuning/fishing.js","js/data/tuning/folk.js","js/data/tuning/forage.js","js/data/tuning/forest.js","js/data/tuning/forge.js","js/data/tuning/fortune.js","js/data/tuning/giant.js","js/data/tuning/giantrelics.js","js/data/tuning/jeweler.js","js/data/tuning/lend.js","js/data/tuning/level.js","js/data/tuning/luck.js","js/data/tuning/magic.js","js/data/tuning/market.js","js/data/tuning/merchants.js","js/data/tuning/mining.js","js/data/tuning/museum.js","js/data/tuning/night.js","js/data/tuning/pets.js","js/data/tuning/pickaxes.js","js/data/tuning/prizes.js","js/data/tuning/relics.js","js/data/tuning/river.js","js/data/tuning/shop.js","js/data/tuning/smithy.js","js/data/tuning/swap.js","js/data/tuning/town.js","js/data/version.js","js/game/advent.js","js/game/ai.js","js/game/battle.js","js/game/bingo.js","js/game/bonus.js","js/game/book.js","js/game/boots.js","js/game/cardrows.js","js/game/cards.js","js/game/casino.js","js/game/deep.js","js/game/effects.js","js/game/event.js","js/game/expeditions.js","js/game/feedback.js","js/game/fightstats.js","js/game/fishing.js","js/game/folk.js","js/game/forage.js","js/game/forest.js","js/game/fortune.js","js/game/giant.js","js/game/giantrelics.js","js/game/idle.js","js/game/jeweler.js","js/game/lend.js","js/game/levelups.js","js/game/luck.js","js/game/magic.js","js/game/merchant.js","js/game/mine.js","js/game/mineitems.js","js/game/minelog.js","js/game/minetreasure.js","js/game/minework.js","js/game/museum.js","js/game/night.js","js/game/nightlife.js","js/game/ops.js","js/game/packs.js","js/game/pets.js","js/game/pickaxes.js","js/game/player.js","js/game/polls.js","js/game/present.js","js/game/prizes.js","js/game/profile.js","js/game/relics.js","js/game/rewards.js","js/game/river.js","js/game/rng.js","js/game/save.js","js/game/season.js","js/game/sheet.js","js/game/shop.js","js/game/smithy.js","js/game/social.js","js/game/stages.js","js/game/stock.js","js/game/town.js","js/game/townbuilt.js","js/game/trade.js","server/auth.js","server/edge.js","server/lend.js","server/play.js","server/record.js"]}
// server/edge.js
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
function elementPct(attacker, defender) {
  if (T.beats[attacker] === defender) return T.strongPct;
  if (T.beats[defender] === attacker) return T.weakPct;
  return 100;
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
var READ = false;
var ALL = [...SWITCHES, ...LOCKS];
var COVERED = new Map(SWITCHES.flatMap((w) => w.covers.map((id) => [id, w])));
var BY_ID = new Map(ALL.map((w) => [w.id, w]));
var shutBy = (w) => w.parent && LIVE.has(w.parent) ? BY_ID.get(w.parent) : LIVE.has(w.id) ? w : null;
function liveOff(id) {
  return !!offSwitch(id);
}
var offSwitch = (id) => BY_ID.has(id) ? shutBy(BY_ID.get(id)) : COVERED.has(id) ? shutBy(COVERED.get(id)) : null;
var offFor = (op, save = null) => LIVE.size ? ALL.find((w) => LIVE.has(w.id) && w.ops(op, save)) || null : null;
var offWords = (w) => `${w.name} ${w.are ? "are" : "is"} temporarily unavailable.`;
function setLiveOff(ids) {
  READ = true;
  const next = new Set((Array.isArray(ids) ? ids : []).filter((id) => BY_ID.has(id)));
  if (next.size === LIVE.size && [...next].every((id) => LIVE.has(id))) return false;
  LIVE.clear();
  for (const id of next) LIVE.add(id);
  return true;
}

// js/data/version.js
var VERSION = "0.49.1";

// js/game/cardrows.js
var isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
var tagOf = (uid) => {
  const at2 = uid.lastIndexOf("#");
  return { count: uid.slice(0, at2), n: Number(uid.slice(at2 + 1)) };
};
function packCard(uid, card) {
  const out = { ...card };
  const { count, n } = tagOf(uid);
  if (card.n === n) delete out.n;
  const id = typeof card.id === "string" && !card.id.includes("__") ? card.id : null;
  if (id && count === (card.m ? `${id}__${card.m}` : id)) {
    delete out.id;
    delete out.m;
  }
  if (isObj(card.q) && !Object.keys(card.q).length) delete out.q;
  if (card.xp === 0) delete out.xp;
  return out;
}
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
function withoutCards(save) {
  const { cards: cards2, ...rest } = save;
  return rest;
}
function printsOf(cards2) {
  const out = /* @__PURE__ */ new Map();
  for (const [uid, card] of Object.entries(cards2 || {})) out.set(uid, JSON.stringify(card));
  return out;
}
function changesOf(prints, cards2) {
  const put = {};
  for (const [uid, card] of Object.entries(cards2)) if (prints.get(uid) !== JSON.stringify(card)) put[uid] = card;
  const drop = [...prints.keys()].filter((uid) => !(uid in cards2));
  return { put, drop };
}

// js/data/cards.js
var rolledStat = (base, quality) => Math.floor(base * (100 + T.roll.minPct + quality * (T.roll.maxPct - T.roll.minPct) / 100) / 100);
var ranged = (base) => ({ base, stats: Object.fromEntries(Object.entries(base).map(([key, b]) => [key, [rolledStat(b, 0), rolledStat(b, 100)]])) });
var creature = (id, name, element, damage2, health, ability, passive = null, rarity = "common") => ({ id, kind: "creature", name, element, rarity, ...ranged({ damage: damage2, health }), ability, passive });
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
function step(a) {
  a = a + 1831565813 | 0;
  let t = Math.imul(a ^ a >>> 15, 1 | a);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return { a: a >>> 0, value: ((t ^ t >>> 14) >>> 0) / 4294967296 };
}
function makeRng(seed) {
  let a = seed >>> 0;
  const next = () => {
    const r = step(a);
    a = r.a;
    return r.value;
  };
  return {
    next,
    int: (n) => Math.floor(next() * n),
    pick: (list) => list[Math.floor(next() * list.length)],
    /** Average of two rolls: middle values are common, extremes are rare. */
    triangular: () => (next() + next()) / 2,
    /** Picks an index by weight. */
    weighted(weights) {
      const total = weights.reduce((x, y) => x + y, 0);
      let r = next() * total;
      for (let i = 0; i < weights.length; i++) {
        r -= weights[i];
        if (r < 0) return i;
      }
      return weights.length - 1;
    },
    shuffle(list) {
      const out = list.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    }
  };
}

// js/game/cards.js
var isShownTreasure = (id) => CARDS[id]?.rarity === "treasure";
var countOf = (id, m = null) => m ? `${id}__${m}` : id;
var fits = (attachDef, creatureDef) => attachDef.element === creatureDef.element || attachDef.element === "any";
var uidOf = (card) => `${countOf(card.id, card.m)}#${card.n}`;
var need = [0];
function xpForNext(L3) {
  for (let i = need.length; i <= L3; i++) need[i] = T.level.xpStep * Math.round(T.level.xpBase / T.level.xpStep * Math.pow(i, T.level.xpPow));
  return need[L3];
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
var xpCapOf = (card) => maxLevelOf(card) === Infinity ? Infinity : totalXpFor(maxLevelOf(card));
var isMaxLevel = (card) => levelOf(card.xp) >= maxLevelOf(card);
var cardLevel = (card) => Math.min(levelOf(card.xp), maxLevelOf(card));
function gainXp(card, xp) {
  const before2 = card.xp;
  card.xp = Math.min(xpCapOf(card), card.xp + Math.max(0, xp));
  return card.xp - before2;
}
function totalXpFor(L3) {
  let sum = 0;
  for (let i = 1; i < L3; i++) sum += xpForNext(i);
  return sum;
}
var gainFarmXp = (card, xp) => gainXp(card, Math.max(0, Math.floor(xp)));
var feedXpOf = (card) => Math.max(0, card.xp - (card.cx || 0));
var isStack = (id) => CARDS[id]?.kind === "material" || CARDS[id]?.kind === "fish";
var heldOf = (save, id) => save.stacks?.[id] || 0;
var knowsCard = (save, id) => !!CARDS[id] && (!!save.index?.[id] || heldOf(save, id) > 0 || Object.values(save.cards || {}).some((c) => c.id === id));
function putStack(s, card, now) {
  const x = Number.isInteger(card.x) && card.x > 1 ? card.x : 1;
  s.stacks[card.id] = heldOf(s, card.id) + x;
  const ix = s.index[card.id] || (s.index[card.id] = { n: 0, first: now, best: 0 });
  const isNew = ix.n === 0;
  ix.n += x;
  if (card.g > 0) ix.g = Math.max(ix.g || 0, card.g);
  return { uid: null, id: card.id, isNew, ...card.g > 0 ? { g: card.g } : {}, ...x > 1 ? { x } : {} };
}
function takeStack(s, id, n = 1) {
  if (!(n > 0) || heldOf(s, id) < n) throw new Error(`Not enough ${CARDS[id]?.name || id}.`);
  s.stacks[id] -= n;
  if (!s.stacks[id]) delete s.stacks[id];
}
function gotCard(save, got) {
  if (got?.uid && save.cards[got.uid]) return save.cards[got.uid];
  return got?.id && isStack(got.id) ? { id: got.id, n: 0, q: {}, xp: 0, ...got.g ? { g: got.g } : {}, ...got.x > 1 ? { x: got.x } : {} } : null;
}
function serialGiver(counters, given2 = null) {
  const out = { ...counters };
  let i = 0;
  return {
    counters: out,
    next(id) {
      if (isStack(id)) return 0;
      if (!given2) return out[id] = (out[id] || 0) + 1;
      const n = given2[i++];
      if (!Number.isInteger(n) || n < 1) throw new Error("A card number is missing.");
      return n;
    }
  };
}
var statKeys = (id) => Object.keys(CARDS[id].base);
var evenQuality = (id, quality) => Object.fromEntries(statKeys(id).map((key) => [key, quality]));
function mint(id, rng, serial, now, luck3 = 0) {
  if (!CARDS[id]) throw new Error(`unknown card: ${id}`);
  const perfect = statKeys(id).length > 0 && (luck3 > 0 ? rng.next() * 100 < 100 / T.roll.perfectOdds + luck3 : rng.int(T.roll.perfectOdds) === 0);
  const q = {};
  for (const key of statKeys(id)) q[key] = perfect ? 100 : Math.min(99, Math.floor(rng.triangular() * 100));
  return { id, n: serial, q, xp: 0, at: now };
}
var mutationOf = (card) => card.m && T.mutations[card.m] ? { id: card.m, ...T.mutations[card.m] } : null;
var whole = (x) => Math.floor(x + 1e-9);
var qualityTimes = (quality) => (100 + T.roll.minPct + quality * (T.roll.maxPct - T.roll.minPct) / 100) / 100;
function rolledStats(card) {
  const pct = mutationOf(card)?.statPct ?? 100;
  return Object.fromEntries(Object.entries(CARDS[card.id].base).map(([key, base]) => [key, whole(base * qualityTimes(card.q[key]) * pct / 100)]));
}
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
function upgradeChance(to, charm = false, at2 = "anvil", rarity = "common") {
  const U = T.upgrade;
  let base = U.first - (U.first - U.last) * (to - 1) / (U.max - 1);
  if (to > 1) base = Math.max(U.forgeLeast, base - (U.rarityLess[rarity] || 0));
  if (at2 === "forge" && to > 1) base = Math.max(U.forgeLeast, base - U.forgeLess);
  return Math.min(100, base + (charm ? T.upgrade.charmPct : 0));
}
function upgradeCost(card) {
  const to = upgradeOf(card) + 1;
  if (!isUpgradable(card) || to > T.upgrade.max) return null;
  const def = CARDS[card.id];
  const coins = Math.round(T.upgrade.coins * to * (T.upgrade.rarityTimes[def.rarity] ?? 1) / 5) * 5;
  const material2 = def.rarity === "event" ? eventMaterialOf(def) : null;
  return { to, coins, element: def.element, ...material2 ? { material: material2 } : {} };
}
var eventMaterialOf = (def) => Object.values(CARDS).find((c) => c.kind === "material" && c.rarity === "event" && c.edition === def.edition)?.id || null;
function statsOf(card) {
  return Object.fromEntries(Object.entries(exactStatsOf(card)).map(([key, x]) => [key, whole(x)]));
}
function weighed(card, s) {
  const def = CARDS[card.id];
  const raw = def.kind === "blessing" ? s.power * def.valueW : (s.damage || 0) * T.value.damage + (s.health || 0) * T.value.health;
  return Math.floor(raw * RARITY[def.rarity].valuePct / 100);
}
var valueOf = (card) => weighed(card, rolledStats(card));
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
var isPerfect = (card) => statKeys(card.id).length > 0 && statKeys(card.id).every((key) => card.q[key] >= 100);
var hasLevels = (card) => CARDS[card.id].kind === "creature";
var hasStats = (card) => statKeys(card.id).length > 0;
function fill(node, power) {
  if (Array.isArray(node)) return node.map((x) => fill(x, power));
  if (node && typeof node === "object") return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, fill(v, power)]));
  return node === "$" ? power : node;
}
function unitOf(creature2, equip = null, bless = null) {
  if (!creature2) return null;
  const def = CARDS[creature2.id];
  if (def.kind !== "creature") throw new Error(`${def.name} is not a creature`);
  const s = statsOf(creature2);
  let dmg = s.damage;
  let maxHp = s.health;
  const passives = [];
  if (def.passive) passives.push(def.passive);
  const match = (d) => fits(d, def) ? T.attach.matchPct : 100;
  if (equip) {
    const ed = CARDS[equip.id];
    if (ed.kind !== "equipment") throw new Error(`${ed.name} is not equipment`);
    const es = statsOf(equip);
    dmg += Math.floor((es.damage || 0) * match(ed) / 100);
    maxHp += Math.floor((es.health || 0) * match(ed) / 100);
  }
  if (bless) {
    const bd = CARDS[bless.id];
    if (bd.kind !== "blessing") throw new Error(`${bd.name} is not a blessing`);
    const power = Math.floor(statsOf(bless).power * match(bd) / 100);
    passives.push(fill(bd.grant, power));
  }
  return {
    cardId: def.id,
    name: def.name,
    element: def.element,
    level: cardLevel(creature2),
    dmg,
    maxHp,
    cost: def.ability.cost,
    ability: def.ability,
    passives
  };
}
function wildUnit(id, mult = 1, { elder = false } = {}) {
  const def = CARDS[id];
  const mid = ([lo, hi]) => Math.floor((lo + hi) / 2);
  const maxHp = Math.max(1, Math.round(mid(def.stats.health) * mult * (elder ? T.stage.bossHealthPct / 100 : 1)));
  const unit = {
    cardId: def.id,
    name: elder ? `Elder ${def.name}` : def.name,
    element: def.element,
    level: Math.max(1, 1 + Math.round((mult - 1) * 100 / T.level.statPct)),
    dmg: Math.max(1, Math.round(mid(def.stats.damage) * mult * (elder ? T.stage.bossDamagePct / 100 : 1))),
    maxHp,
    cost: def.ability.cost,
    ability: def.ability,
    passives: def.passive ? [def.passive] : [],
    elder
  };
  if (elder) unit.turns = T.stage.bossTurns;
  return unit;
}

// js/game/player.js
var need2 = [0];
function playerXpForNext(L3) {
  const P3 = T.player;
  for (let i = need2.length; i <= L3; i++) need2[i] = P3.xpStep * Math.round(P3.xpBase / P3.xpStep * Math.pow(i, P3.xpPow));
  return need2[L3];
}
function playerLevelInfo(xp) {
  let level = 1;
  let into = Math.max(0, Math.floor(xp) || 0);
  while (into >= playerXpForNext(level)) into -= playerXpForNext(level++);
  return { level, into, need: playerXpForNext(level) };
}
function playerXpFor(L3) {
  let xp = 0;
  for (let i = 1; i < L3; i++) xp += playerXpForNext(i);
  return xp;
}
var playerLevel = (save) => playerLevelInfo(save.player?.xp).level;
var winXp = {
  farm: (stage) => T.player.farmWin * Math.max(1, stage),
  hand: (stage) => T.player.handWin * Math.max(1, stage),
  newStage: (stage) => T.player.newStage * Math.max(1, stage) * (stage % T.stage.areaSize === 0 ? T.player.bossTimes : 1),
  daily: (stage) => T.player.daily * Math.max(1, stage)
};
var WITH = { townhall: "town", town2: "town", town3: "town", bingo: "town" };
var unlockLevel = (what) => T.player.unlocks[WITH[what] || what] || 1;
var isOpen = (save, what) => playerLevel(save) >= unlockLevel(what) || !!save?.player?.kept?.includes(WITH[what] || what);
var BEFORE = {
  forest: 5,
  hollow: 5,
  clothes: 6,
  forge: 7,
  magic: 7,
  petshop: 8,
  deep: 15,
  lake: 10,
  market: 10,
  swap: 10,
  advent: 10,
  museum: 10,
  smithy: 12,
  mountains: 12,
  jeweler: 14,
  casino: 20,
  nightshop: 20
};
function keptOf(save) {
  const level = playerLevel(save);
  return Object.keys(T.player.unlocks).filter((id) => T.player.unlocks[id] > level && (BEFORE[id] || 1) <= level);
}
var unlockList = () => Object.entries(T.player.unlocks).map(([id, level]) => ({ id, level })).sort((a, b) => a.level - b.level);
function gainPlayerXp(save, xp) {
  xp = Math.max(0, Math.floor(xp) || 0);
  if (!save.player) save.player = { xp: 0 };
  const before2 = playerLevel(save);
  save.player.xp += xp;
  const level = playerLevel(save);
  return { xp, before: before2, level, opened: unlockList().filter((u) => u.level > before2 && u.level <= level).map((u) => u.id) };
}
var playerTrackBetween = (from, to) => Object.entries(T.player.track || {}).map(([lv, r]) => ({ level: Number(lv), ...r })).filter((r) => r.level > from && r.level <= to).sort((a, b) => a.level - b.level);
var trackPaid = (save) => Number.isInteger(save?.player?.paid) && save.player.paid >= 1 ? save.player.paid : 1;
function earnTrack(s) {
  if (!s.player) return [];
  const level = playerLevel(s), paid = trackPaid(s);
  if (level <= paid) return [];
  const due = playerTrackBetween(paid, level);
  for (const r of due) for (const [pack, n] of Object.entries(r.packs || {})) s.packs[pack] = (s.packs[pack] || 0) + n;
  s.player.paid = level;
  return due;
}
function earlierXp(save) {
  const cleared = Math.max(0, save.progress?.cleared | 0);
  let xp = 0;
  for (let n = 1; n <= cleared; n++) xp += winXp.newStage(n);
  const fights = Math.max(0, Math.floor(save.counters?.farm) || 0);
  return xp + (cleared ? fights * winXp.farm(Math.ceil(cleared / 2)) : 0);
}

// js/game/season.js
var DAY = 864e5;
var monthDay = (t) => {
  const d = new Date(t);
  return [d.getUTCMonth() + 1, d.getUTCDate()];
};
var after = ([m, d], [fm, fd]) => m > fm || m === fm && d >= fd;
var before = ([m, d], [tm, td]) => m < tm || m === tm && d <= td;
function within(md, { from, to }) {
  const wraps = to[0] < from[0] || to[0] === from[0] && to[1] < from[1];
  return wraps ? after(md, from) || before(md, to) : after(md, from) && before(md, to);
}
var seasonAt = (now) => Object.keys(T.seasons).find((id) => within(monthDay(now), T.seasons[id])) || "normal";
function seasonSpan(now) {
  const season = seasonAt(now);
  if (season === "normal") return null;
  const { from, to } = T.seasons[season];
  const year = new Date(now).getUTCFullYear();
  const wraps = to[0] < from[0] || to[0] === from[0] && to[1] < from[1];
  const began = wraps && !after(monthDay(now), from) ? year - 1 : year;
  const start = Date.UTC(began, from[0] - 1, from[1]);
  const end = Date.UTC(wraps ? began + 1 : began, to[0] - 1, to[1]) + DAY;
  return { id: `${season}-${began}`, season, start, end };
}

// js/game/advent.js
function adventDay(dateKey) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey || "");
  if (!m || seasonAt(Date.parse(`${dateKey}T12:00:00Z`)) !== "winter") return null;
  const year = Number(m[1]), month = Number(m[2]), day = Number(m[3]);
  if (month === T.advent.month) return day >= 1 && day <= T.advent.days ? { year, day } : day > T.advent.days ? { year, day: T.advent.days, after: true } : null;
  return month <= 6 ? { year: year - 1, day: T.advent.days, after: true } : null;
}
var adventOdds = () => {
  const list = Object.entries(T.advent.packs).filter(([id, n]) => T.packs[id] && n > 0);
  const all = list.reduce((sum, [, n]) => sum + n, 0);
  return list.map(([id, n]) => [id, n * 100 / all]);
};
function adventPack(seed, dateKey) {
  const odds = adventOdds();
  return odds[makeRng(hashSeed(seed, "advent", dateKey)).weighted(odds.map(([, pct]) => pct))][0];
}
function adventPackBefore(seed, dateKey) {
  const packs = ["starter", "beginner", "mutated", "mutated_beginner"];
  return packs[Math.floor(makeRng(hashSeed(seed, "advent", dateKey)).next() * packs.length)];
}
var adventOpened = (save, year) => save.advent && save.advent.year === year ? save.advent.days : [];
var adventDate = (year, day) => `${year}-${String(T.advent.month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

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
var DYES = { white: "White", pink: "Pink", cherry: "Cherry red", violet: "Violet", sky: "Sky blue", ocean: "Ocean", mint: "Mint" };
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
var HAT_NAMES = {
  santa: "Santa hat",
  beanie: "Beanie",
  straw: "Straw hat",
  tophat: "Top hat",
  wizard: "Wizard hat",
  crown: "Crown",
  cap: "Cap",
  cowboy: "Cowboy hat",
  viking: "Viking helmet",
  flowers: "Flower crown",
  beehat: "Bee beanie",
  nest: "Bird\u2019s nest",
  sunhat: "Sun hat",
  melon: "Watermelon helmet",
  nightcap: "Nightcap",
  paperhat: "Paper hat",
  witch: "Witch hat",
  leafwreath: "Autumn wreath",
  scarecrow: "Scarecrow hat",
  earmuffs: "Earmuffs",
  trapper: "Trapper hat",
  antlers: "Reindeer antlers",
  frostcrown: "Frost crown",
  polarbear: "Polar bear hat",
  laurel: "Laurel wreath",
  spacehelmet: "Space helmet",
  beret: "Beret",
  bowler: "Bowler hat",
  fedora: "Fedora",
  tricorn: "Pirate hat",
  toque: "Chef hat",
  partyhat: "Party hat",
  propeller: "Propeller cap",
  bandana: "Bandana",
  headphones: "Headphones",
  halo: "Halo",
  bunnyears: "Bunny ears",
  froghat: "Frog hat",
  fez: "Fez",
  sombrero: "Sombrero",
  jester: "Jester hat",
  mushroom: "Mushroom hat",
  miner: "Miner helmet",
  captain: "Captain\u2019s cap",
  bow: "Big bow",
  goggles: "Goggles",
  knight: "Knight helmet",
  sharkhat: "Shark hat",
  gradcap: "Graduation cap",
  catears1: "Cat ears",
  catears2: "Soft cat ears",
  catears4: "Lynx ears",
  catears5: "Black cat ears",
  catears6: "Calico ears",
  catears3: "Pink cat ears",
  candlecrown: "Candle crown",
  gingerhat: "Gingerbread hat",
  treehat: "Christmas tree hat",
  snowbeanie: "Snowflake beanie",
  horns: "Devil horns"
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
var NOT_SOLD_YET = ["back"];
var SEASONAL = {
  spring: ["beehat", "nest", "blossom", "butterfly", "argyle", "raincoat", "daisy"],
  summer: ["sunhat", "melon", "tropical", "mermaid", "hawaiian", "tanktop", "swimring"],
  autumn: ["witch", "leafwreath", "scarecrow", "maple", "owl", "rainjacket", "jacko", "cardigan"],
  winter: ["earmuffs", "trapper", "antlers", "polarbear", "snowflake", "aurora", "nordic", "puffer", "scarfcoat", "frostcrown", "gingerhat", "treehat", "snowbeanie"]
};
var WEEKLY = [
  "nightcap",
  "paperhat",
  "laurel",
  "spacehelmet",
  "beret",
  "bowler",
  "fedora",
  "tricorn",
  "toque",
  "partyhat",
  "propeller",
  "bandana",
  "headphones",
  "halo",
  "bunnyears",
  "froghat",
  "fez",
  "sombrero",
  "jester",
  "mushroom",
  "bow",
  "goggles",
  "sharkhat",
  "gradcap",
  "horns",
  "cowprint",
  "melody",
  "checker",
  "rainbow",
  "polka",
  "tiger",
  "waves",
  "storm",
  "peacock",
  "patchwork",
  "hearts",
  "sunset",
  "superhero",
  "jersey",
  "kitty",
  "hoodie",
  "overalls",
  "varsity",
  "plaid",
  "labcoat",
  "tabard",
  "bomber",
  "waistcoat",
  "apron",
  "chef",
  "armour",
  "kimono",
  "bandtee"
];
var REWARDS = {
  captain: "Reach fishing level 21.",
  miner: "Beat the Cave boss.",
  knight: "Win a party boss fight in the Forest.",
  candlecrown: "Open all 24 doors of the advent calendar.",
  galaxy: "Reach player level 30."
};
var CAT_EARS = ["catears1", "catears2", "catears3", "catears4", "catears5", "catears6"];
var kindOf = (id) => Object.hasOwn(HAT_NAMES, id) ? "hat" : Object.hasOwn(CAPES, id) ? "cape" : Object.hasOwn(TOPS, id) ? "top" : Object.hasOwn(HAIRS, id) && !FREE_HAIRS.includes(id) ? "hair" : Object.hasOwn(DYES, id) ? "hairc" : BOOTS.includes(id) && id !== "leather" ? "boots" : Object.keys(ACCESSORIES).find((place) => Object.hasOwn(ACCESSORIES[place], id)) || null;
var forSale = (id) => kindOf(id) !== null && id !== "santa" && !Object.hasOwn(HAT_NEEDS, id) && !Object.hasOwn(REWARDS, id) && !CAT_EARS.includes(id) && !NOT_SOLD_YET.includes(kindOf(id));
var OLD_CLOAKS = ["teal", "red", "blue", "green", "purple", "gold"];

// js/data/pets.js
var PETS = {
  puppy: {
    name: "Puppy",
    special: false,
    colours: { a: "#eab074", A: "#c47e3e", B: "#8a5024", w: "#fff2dc", W: "#e6cfae", e: "#1a1020", n: "#2a1a20", r: "#e0455a", R: "#a01828", p: "#ff8ab4" },
    baby: {
      down: {
        stand: ["..................", "..................", "..................", "..................", "..................", ".....aaaaaaa......", "....BaaaaaaaB.....", "....BaeaaaeaB.....", "....BaawnwaaB.....", ".....aWwwwWa......", "......rRRr........", ".....aAwwAA.......", ".....ww..ww.......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", ".....aaaaaaa......", "....BaaaaaaaB.....", "....BaeaaaeaB.....", "....BaawnwaaB.....", ".....aWwwwWa......", "......rRRr........", ".....aAwwAA.......", ".........ww.......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", ".....aaaaaaa......", "....BaaaaaaaB.....", "....BaeaaaeaB.....", "....BaawnwaaB.....", ".....aWwwwWa......", "......rRRr........", ".....aAwwAA.......", ".....ww...........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", ".....aaaaaaa......", "....BaaaaaaaB.....", "....BaeaaaeaB.....", "....BaawnwaaB.....", ".....aWwwwWa......", "......rRRr........", ".....aAwwAA.......", ".................."]
      },
      side: {
        stand: ["..................", "..................", "..................", "..................", "..................", "..................", ".........aaaa.....", "........aaaaaa....", "...B....Baaeaa....", "....B...BBawwn....", "....aaaaarRww.....", "....aAAAArRA......", "....ww...ww.......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "..................", ".........aaaa.....", "........aaaaaa....", "...B....Baaeaa....", "....B...BBawwn....", "....aaaaarRww.....", "....aAAAArRA......", ".........ww.......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "..................", ".........aaaa.....", "........aaaaaa....", "...B....Baaeaa....", "....B...BBawwn....", "....aaaaarRww.....", "....aAAAArRA......", "....ww............", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", ".........aaaa.....", "........aaaaaa....", "........Baaeaa....", "...B....BBawwn....", "....B...arRww.....", "....aaaaArRA......", "....aAAA.ww.......", ".................."]
      },
      up: {
        stand: ["..................", "..................", "..................", "..................", "..................", ".....aaaaaaa......", "....BaaaaaaaB.....", "....BaaaaaaaB.....", "....BaaaaaaaB.....", ".....aAaaaAa......", "......rRBr........", ".....aAaaAA.......", ".....ww..ww.......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", ".....aaaaaaa......", "....BaaaaaaaB.....", "....BaaaaaaaB.....", "....BaaaaaaaB.....", ".....aAaaaAa......", "......rRBr........", ".....aAaaAA.......", ".........ww.......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", ".....aaaaaaa......", "....BaaaaaaaB.....", "....BaaaaaaaB.....", "....BaaaaaaaB.....", ".....aAaaaAa......", "......rRBr........", ".....aAaaAA.......", ".....ww...........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", ".....aaaaaaa......", "....BaaaaaaaB.....", "....BaaaaaaaB.....", "....BaaaaaaaB.....", ".....aAaaaAa......", "......rRBr........", ".....aAaaAA.......", ".................."]
      }
    },
    grown: {
      down: {
        stand: ["..................", "..................", ".....aaaaaaaa.....", "...BBaaaaaaaaBB...", "...BBaeaaaaeaBB...", "...BBaaawwaaaBB...", "....BawwnnwwaB....", ".....aWwwwwWa.....", ".....rrrRRrrr.....", ".....aAwwwwAA.....", ".....aAwwwwAA.....", "......AA..AA......", "......ww..ww......", ".................."],
        walk1: ["..................", "..................", ".....aaaaaaaa.....", "...BBaaaaaaaaBB...", "...BBaeaaaaeaBB...", "...BBaaawwaaaBB...", "....BawwnnwwaB....", ".....aWwwwwWa.....", ".....rrrRRrrr.....", ".....aAwwwwAA.....", ".....aAwwwwAA.....", "......AA..AA......", "..........ww......", ".................."],
        walk2: ["..................", "..................", ".....aaaaaaaa.....", "...BBaaaaaaaaBB...", "...BBaeaaaaeaBB...", "...BBaaawwaaaBB...", "....BawwnnwwaB....", ".....aWwwwwWa.....", ".....rrrRRrrr.....", ".....aAwwwwAA.....", ".....aAwwwwAA.....", "......AA..AA......", "......ww..........", ".................."],
        sit: ["..................", "..................", "..................", ".....aaaaaaaa.....", "...BBaaaaaaaaBB...", "...BBaeaaaaeaBB...", "...BBaaawwaaaBB...", "....BawwnnwwaB....", ".....aWwwwwWa.....", ".....rrrRRrrr.....", ".....aAwwwwAA.....", ".....aAwwwwAA.....", "......ww..ww......", ".................."]
      },
      side: {
        stand: ["..................", "..................", "..................", "...........aaa....", "..........aaaaa...", "..B.......Baeaa...", "..aB......BBawwn..", "...aB.....BBwwW...", "....aaaaaarRWW....", "....aAAAAArRA.....", "....aAAAAAAAA.....", "....AA....AA......", "....ww....ww......", ".................."],
        walk1: ["..................", "..................", "..................", "...........aaa....", "..........aaaaa...", "..B.......Baeaa...", "..aB......BBawwn..", "...aB.....BBwwW...", "....aaaaaarRWW....", "....aAAAAArRA.....", "....aAAAAAAAA.....", "....AA....AA......", "..........ww......", ".................."],
        walk2: ["..................", "..................", "..................", "...........aaa....", "..........aaaaa...", "..B.......Baeaa...", "..aB......BBawwn..", "...aB.....BBwwW...", "....aaaaaarRWW....", "....aAAAAArRA.....", "....aAAAAAAAA.....", "....AA....AA......", "....ww............", ".................."],
        sit: ["..................", "..................", "..................", "...........aaa....", "..........aaaaa...", "..........Baeaa...", "..B.......BBawwn..", "..aB......BBwwW...", "...aB....arRWW....", "....aaaaaArRA.....", "....aAAAAAAAA.....", "....aAAAA.AA......", "....AA....ww......", ".................."]
      },
      up: {
        stand: ["..................", "..................", ".....aaaaaaaa.....", "...BBaaaaaaaaBB...", "...BBaaaaaaaaBB...", "...BBaaaaaaaaBB...", "....BaaaaaaaaB....", ".....aAaaBaAa.....", ".....rrrBarrr.....", ".....aAaaaaAA.....", ".....aAaaaaAA.....", "......AA..AA......", "......ww..ww......", ".................."],
        walk1: ["..................", "..................", ".....aaaaaaaa.....", "...BBaaaaaaaaBB...", "...BBaaaaaaaaBB...", "...BBaaaaaaaaBB...", "....BaaaaaaaaB....", ".....aAaaBaAa.....", ".....rrrBarrr.....", ".....aAaaaaAA.....", ".....aAaaaaAA.....", "......AA..AA......", "..........ww......", ".................."],
        walk2: ["..................", "..................", ".....aaaaaaaa.....", "...BBaaaaaaaaBB...", "...BBaaaaaaaaBB...", "...BBaaaaaaaaBB...", "....BaaaaaaaaB....", ".....aAaaBaAa.....", ".....rrrBarrr.....", ".....aAaaaaAA.....", ".....aAaaaaAA.....", "......AA..AA......", "......ww..........", ".................."],
        sit: ["..................", "..................", "..................", ".....aaaaaaaa.....", "...BBaaaaaaaaBB...", "...BBaaaaaaaaBB...", "...BBaaaaaaaaBB...", "....BaaaaaaaaB....", ".....aAaaBaAa.....", ".....rrrBarrr.....", ".....aAaaaaAA.....", ".....aAaaaaAA.....", "......ww..ww......", ".................."]
      }
    }
  },
  kitten: {
    name: "Kitten",
    special: false,
    colours: { a: "#ffc27a", A: "#e88a3a", B: "#a85a1c", w: "#ffffff", W: "#e2e4ee", e: "#1a1020", p: "#ff9ab8" },
    baby: {
      down: {
        stand: ["..................", "..................", "..................", "..................", "..................", "....a.......A.....", "....aa.....AA.....", "....apaaaaapA.....", "....aaeaaaeaA.....", "....aawwpwwaA.....", ".....aWwwwWA......", ".....aAwwAAB......", ".....ww..ww.......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "....a.......A.....", "....aa.....AA.....", "....apaaaaapA.....", "....aaeaaaeaA.....", "....aawwpwwaA.....", ".....aWwwwWA......", ".....aAwwAAB......", ".........ww.......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "....a.......A.....", "....aa.....AA.....", "....apaaaaapA.....", "....aaeaaaeaA.....", "....aawwpwwaA.....", ".....aWwwwWA......", ".....aAwwAAB......", ".....ww...........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "....a.......A.....", "....aa.....AA.....", "....apaaaaapA.....", "....aaeaaaeaA.....", "....aawwpwwaA.....", ".....aWwwwWA......", ".....aAwwAAB......", ".................."]
      },
      side: {
        stand: ["..................", "..................", "..................", "..................", "..................", "..................", "..........a.a.....", ".........aaaaa....", "....A....aaeaa....", ".....a...aawwp....", ".....aaaaaawW.....", ".....aABAAAA......", ".....ww...ww......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "..................", "..........a.a.....", ".........aaaaa....", "....A....aaeaa....", ".....a...aawwp....", ".....aaaaaawW.....", ".....aABAAAA......", "..........ww......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "..................", "..........a.a.....", ".........aaaaa....", "....A....aaeaa....", ".....a...aawwp....", ".....aaaaaawW.....", ".....aABAAAA......", ".....ww...........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "..........a.a.....", ".........aaaaa....", ".........aaeaa....", "....A....aawwp....", ".....a...aawW.....", ".....aaaaAAA......", ".....aABA.ww......", ".................."]
      },
      up: {
        stand: ["..................", "..................", "..................", "..................", "..................", "....a.......A.....", "....aa.....AA.....", "....aAaaaaaAA.....", "....aaaaaaaaA.....", "....aaaaAaaaA.....", ".....aAaaaAA......", ".....aAaaAAB......", ".....ww..ww.......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "....a.......A.....", "....aa.....AA.....", "....aAaaaaaAA.....", "....aaaaaaaaA.....", "....aaaaAaaaA.....", ".....aAaaaAA......", ".....aAaaAAB......", ".........ww.......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "....a.......A.....", "....aa.....AA.....", "....aAaaaaaAA.....", "....aaaaaaaaA.....", "....aaaaAaaaA.....", ".....aAaaaAA......", ".....aAaaAAB......", ".....ww...........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "....a.......A.....", "....aa.....AA.....", "....aAaaaaaAA.....", "....aaaaaaaaA.....", "....aaaaAaaaA.....", ".....aAaaaAA......", ".....aAaaAAB......", ".................."]
      }
    },
    grown: {
      down: {
        stand: ["..................", "..................", "....a........A....", "....aa......AA....", "....apaaaaaapA....", "....aaaBaaBaaA....", "....aaeaaaaeaA....", "....aawwppwwaA....", ".....aWwwwwWA.....", ".....aAwwwwAAB....", ".....aABwwBAAB....", "......AA..AAB.....", "......ww..ww......", ".................."],
        walk1: ["..................", "..................", "....a........A....", "....aa......AA....", "....apaaaaaapA....", "....aaaBaaBaaA....", "....aaeaaaaeaA....", "....aawwppwwaA....", ".....aWwwwwWA.....", ".....aAwwwwAAB....", ".....aABwwBAAB....", "......AA..AAB.....", "..........ww......", ".................."],
        walk2: ["..................", "..................", "....a........A....", "....aa......AA....", "....apaaaaaapA....", "....aaaBaaBaaA....", "....aaeaaaaeaA....", "....aawwppwwaA....", ".....aWwwwwWA.....", ".....aAwwwwAAB....", ".....aABwwBAAB....", "......AA..AAB.....", "......ww..........", ".................."],
        sit: ["..................", "..................", "..................", "....a........A....", "....aa......AA....", "....apaaaaaapA....", "....aaaBaaBaaA....", "....aaeaaaaeaA....", "....aawwppwwaA....", ".....aWwwwwWA.....", ".....aAwwwwAAB....", ".....aABwwBAAB....", "......ww..ww......", ".................."]
      },
      side: {
        stand: ["..................", "..................", "..................", "...........a.a....", "..........aaaaa...", "..A.......aaaea...", "..aA......aaaawp..", "...a......aawww...", "...aaaaaaaaWw.....", "....aABABAAA......", "....aAAAAAAA......", "....AA....AA......", "....ww....ww......", ".................."],
        walk1: ["..................", "..................", "..................", "...........a.a....", "..........aaaaa...", "..A.......aaaea...", "..aA......aaaawp..", "...a......aawww...", "...aaaaaaaaWw.....", "....aABABAAA......", "....aAAAAAAA......", "....AA....AA......", "..........ww......", ".................."],
        walk2: ["..................", "..................", "..................", "...........a.a....", "..........aaaaa...", "..A.......aaaea...", "..aA......aaaawp..", "...a......aawww...", "...aaaaaaaaWw.....", "....aABABAAA......", "....aAAAAAAA......", "....AA....AA......", "....ww............", ".................."],
        sit: ["..................", "..................", "..................", "...........a.a....", "..........aaaaa...", "..........aaaea...", "..A.......aaaawp..", "..aA......aawww...", "...a.....aaWw.....", "...aaaaaaAAA......", "....aABABAAA......", "....aAAAA.AA......", "....AA....ww......", ".................."]
      },
      up: {
        stand: ["..................", "..................", "....a........A....", "....aa......AA....", "....aAaaaaaaAA....", "....aaaBaABaaA....", "....aaaaaaaaaA....", "....aaaaAAaaaA....", ".....aAaaaaAA.....", ".....aAaaaaAAB....", ".....aABaaBAAB....", "......AA..AAB.....", "......ww..ww......", ".................."],
        walk1: ["..................", "..................", "....a........A....", "....aa......AA....", "....aAaaaaaaAA....", "....aaaBaABaaA....", "....aaaaaaaaaA....", "....aaaaAAaaaA....", ".....aAaaaaAA.....", ".....aAaaaaAAB....", ".....aABaaBAAB....", "......AA..AAB.....", "..........ww......", ".................."],
        walk2: ["..................", "..................", "....a........A....", "....aa......AA....", "....aAaaaaaaAA....", "....aaaBaABaaA....", "....aaaaaaaaaA....", "....aaaaAAaaaA....", ".....aAaaaaAA.....", ".....aAaaaaAAB....", ".....aABaaBAAB....", "......AA..AAB.....", "......ww..........", ".................."],
        sit: ["..................", "..................", "..................", "....a........A....", "....aa......AA....", "....aAaaaaaaAA....", "....aaaBaABaaA....", "....aaaaaaaaaA....", "....aaaaAAaaaA....", ".....aAaaaaAA.....", ".....aAaaaaAAB....", ".....aABaaBAAB....", "......ww..ww......", ".................."]
      }
    }
  },
  bunny: {
    name: "Bunny",
    special: false,
    colours: { a: "#ffffff", A: "#e2e4ee", B: "#aeb2c6", p: "#ffb3c6", P: "#f07aa0", e: "#1a1020" },
    baby: {
      down: {
        stand: ["..................", "..................", "..................", "..................", "..................", "......aA.aA.......", "......ap.pA.......", "......aA.aA.......", ".....aaaaaaA......", ".....aeaaaeA......", ".....apaPapA......", ".....aAAAAAB......", ".....aaA.aAA......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "......aA.aA.......", "......ap.pA.......", "......aA.aA.......", ".....aaaaaaA......", ".....aeaaaeA......", ".....apaPapA......", ".....aAAAAAB......", ".........aAA......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "......aA.aA.......", "......ap.pA.......", "......aA.aA.......", ".....aaaaaaA......", ".....aeaaaeA......", ".....apaPapA......", ".....aAAAAAB......", ".....aaA..........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "......aA.aA.......", "......ap.pA.......", "......aA.aA.......", ".....aaaaaaA......", ".....aeaaaeA......", ".....apaPapA......", ".....aAAAAAB......", ".................."]
      },
      side: {
        stand: ["..................", "..................", "..................", "..................", "..................", ".........aA.......", ".........pAaA.....", ".........aAaA.....", "........aaaaa.....", "........aaaeaa....", "....aa..aaaaaP....", "....aAaaaaaAA.....", ".....aaA..aA......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", ".........aA.......", ".........pAaA.....", ".........aAaA.....", "........aaaaa.....", "........aaaeaa....", "....aa..aaaaaP....", "....aAaaaaaAA.....", "..........aA......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", ".........aA.......", ".........pAaA.....", ".........aAaA.....", "........aaaaa.....", "........aaaeaa....", "....aa..aaaaaP....", "....aAaaaaaAA.....", ".....aaA..........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", ".........aA.......", ".........pAaA.....", ".........aAaA.....", ".........aaaa.....", "........aaaeaa....", "........aaaaaP....", "....aa..aaaAA.....", "....aAaaa.aA......", ".................."]
      },
      up: {
        stand: ["..................", "..................", "..................", "..................", "..................", "......aA.aA.......", "......aA.AA.......", "......aA.aA.......", ".....aaaaaaA......", ".....aaaaaaA......", ".....aAaaaAA......", ".....aAAAAAB......", ".....aaA.aAA......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "......aA.aA.......", "......aA.AA.......", "......aA.aA.......", ".....aaaaaaA......", ".....aaaaaaA......", ".....aAaaaAA......", ".....aAAAAAB......", ".........aAA......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "......aA.aA.......", "......aA.AA.......", "......aA.aA.......", ".....aaaaaaA......", ".....aaaaaaA......", ".....aAaaaAA......", ".....aAAAAAB......", ".....aaA..........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "......aA.aA.......", "......aA.AA.......", "......aA.aA.......", ".....aaaaaaA......", ".....aaaaaaA......", ".....aAaaaAA......", ".....aAAAAAB......", ".................."]
      }
    },
    grown: {
      down: {
        stand: ["..................", "..................", "......aA..aA......", "......ap..pA......", "......ap..pA......", "......aA..aA......", ".....aaaaaaaA.....", ".....aeaaaaeA.....", ".....apaPPapA.....", "......aaaaAA......", ".....aAAAAAAB.....", ".....aAAAAAAB.....", ".....aaA..aAA.....", ".................."],
        walk1: ["..................", "..................", "......aA..aA......", "......ap..pA......", "......ap..pA......", "......aA..aA......", ".....aaaaaaaA.....", ".....aeaaaaeA.....", ".....apaPPapA.....", "......aaaaAA......", ".....aAAAAAAB.....", ".....aAAAAAAB.....", "..........aAA.....", ".................."],
        walk2: ["..................", "..................", "......aA..aA......", "......ap..pA......", "......ap..pA......", "......aA..aA......", ".....aaaaaaaA.....", ".....aeaaaaeA.....", ".....apaPPapA.....", "......aaaaAA......", ".....aAAAAAAB.....", ".....aAAAAAAB.....", ".....aaA..........", ".................."],
        sit: ["..................", "..................", "..................", "......aA..aA......", "......ap..pA......", "......ap..pA......", "......aA..aA......", ".....aaaaaaaA.....", ".....aeaaaaeA.....", ".....apaPPapA.....", "......aaaaAA......", ".....aAAAAAAB.....", ".....aAAAAAAB.....", ".................."]
      },
      side: {
        stand: ["..................", "..................", "..................", ".........aA.......", ".........pA.......", ".........pAaA.....", ".........aAaA.....", "........aaaaaa....", "........aaaaeaa...", "...aa...aaaaaaP...", "..aaAaaaaaaaAA....", "...aAAAAAAAAB.....", "....aaAA..aA......", ".................."],
        walk1: ["..................", "..................", "..................", ".........aA.......", ".........pA.......", ".........pAaA.....", ".........aAaA.....", "........aaaaaa....", "........aaaaeaa...", "...aa...aaaaaaP...", "..aaAaaaaaaaAA....", "...aAAAAAAAAB.....", "..........aA......", ".................."],
        walk2: ["..................", "..................", "..................", ".........aA.......", ".........pA.......", ".........pAaA.....", ".........aAaA.....", "........aaaaaa....", "........aaaaeaa...", "...aa...aaaaaaP...", "..aaAaaaaaaaAA....", "...aAAAAAAAAB.....", "....aaAA..........", ".................."],
        sit: ["..................", "..................", "..................", ".........aA.......", ".........pA.......", ".........pAaA.....", ".........aAaA.....", ".........aaaaa....", "........aaaaeaa...", "........aaaaaaP...", "...aa...aaaaAA....", "..aaAaaaaAAAB.....", "...aAAAAA.aA......", ".................."]
      },
      up: {
        stand: ["..................", "..................", "......aA..aA......", "......aA..AA......", "......aA..AA......", "......aA..aA......", ".....aaaaaaaA.....", ".....aaaaaaaA.....", ".....aAaaaaAA.....", "......aaaaAA......", ".....aAAAAAAB.....", ".....aAAAAAAB.....", ".....aaA..aAA.....", ".................."],
        walk1: ["..................", "..................", "......aA..aA......", "......aA..AA......", "......aA..AA......", "......aA..aA......", ".....aaaaaaaA.....", ".....aaaaaaaA.....", ".....aAaaaaAA.....", "......aaaaAA......", ".....aAAAAAAB.....", ".....aAAAAAAB.....", "..........aAA.....", ".................."],
        walk2: ["..................", "..................", "......aA..aA......", "......aA..AA......", "......aA..AA......", "......aA..aA......", ".....aaaaaaaA.....", ".....aaaaaaaA.....", ".....aAaaaaAA.....", "......aaaaAA......", ".....aAAAAAAB.....", ".....aAAAAAAB.....", ".....aaA..........", ".................."],
        sit: ["..................", "..................", "..................", "......aA..aA......", "......aA..AA......", "......aA..AA......", "......aA..aA......", ".....aaaaaaaA.....", ".....aaaaaaaA.....", ".....aAaaaaAA.....", "......aaaaAA......", ".....aAAAAAAB.....", ".....aAAAAAAB.....", ".................."]
      }
    }
  },
  hamster: {
    name: "Hamster",
    special: false,
    colours: { a: "#ffd08a", A: "#e0a050", B: "#a8702a", w: "#fff6e6", W: "#e8dcc8", p: "#ffb3c6", e: "#1a1020" },
    baby: {
      down: {
        stand: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", ".....Ap...pA......", ".....aaaaaaA......", ".....aeaaaeA......", ".....awwpwwA......", ".....aWwwwWA......", "......p...p.......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", ".....Ap...pA......", ".....aaaaaaA......", ".....aeaaaeA......", ".....awwpwwA......", ".....aWwwwWA......", "..........p.......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", ".....Ap...pA......", ".....aaaaaaA......", ".....aeaaaeA......", ".....awwpwwA......", ".....aWwwwWA......", "......p...........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "..................", ".....Ap...pA......", ".....aaaaaaA......", ".....aeaaaeA......", ".....awwpwwA......", ".....aWwwwWA......", ".................."]
      },
      side: {
        stand: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", ".........Ap.......", "......aaaaaa......", ".....aaaaaaea.....", ".....aaaaawwp.....", ".....AAAAwwW......", "......p...p.......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", ".........Ap.......", "......aaaaaa......", ".....aaaaaaea.....", ".....aaaaawwp.....", ".....AAAAwwW......", "..........p.......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", ".........Ap.......", "......aaaaaa......", ".....aaaaaaea.....", ".....aaaaawwp.....", ".....AAAAwwW......", "......p...........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "..................", ".........Ap.......", "......aaaaaa......", ".....aaaaaaea.....", ".....aaaaawwp.....", ".....AAAAwwW......", ".................."]
      },
      up: {
        stand: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", ".....AA...AA......", ".....aaaaaaA......", ".....aaaaaaA......", ".....aaaAaaA......", ".....aAaaaAA......", "......p...p.......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", ".....AA...AA......", ".....aaaaaaA......", ".....aaaaaaA......", ".....aaaAaaA......", ".....aAaaaAA......", "..........p.......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", ".....AA...AA......", ".....aaaaaaA......", ".....aaaaaaA......", ".....aaaAaaA......", ".....aAaaaAA......", "......p...........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "..................", ".....AA...AA......", ".....aaaaaaA......", ".....aaaaaaA......", ".....aaaAaaA......", ".....aAaaaAA......", ".................."]
      }
    },
    grown: {
      down: {
        stand: ["..................", "..................", "..................", "..................", "..................", ".....Ap....pA.....", "....aaaaaaaaaA....", "....aaeaaaaeaA....", "....awwwppwwwA....", "....awwwwwwwwA....", "....aaWwwwwWAA....", ".....AAAAAAAA.....", "......p....p......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", ".....Ap....pA.....", "....aaaaaaaaaA....", "....aaeaaaaeaA....", "....awwwppwwwA....", "....awwwwwwwwA....", "....aaWwwwwWAA....", ".....AAAAAAAA.....", "...........p......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", ".....Ap....pA.....", "....aaaaaaaaaA....", "....aaeaaaaeaA....", "....awwwppwwwA....", "....awwwwwwwwA....", "....aaWwwwwWAA....", ".....AAAAAAAA.....", "......p...........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", ".....Ap....pA.....", "....aaaaaaaaaA....", "....aaeaaaaeaA....", "....awwwppwwwA....", "....awwwwwwwwA....", "....aaWwwwwWAA....", ".....AAAAAAAA.....", ".................."]
      },
      side: {
        stand: ["..................", "..................", "..................", "..................", "..................", ".........Ap.......", ".....aaaaaaa......", "....aaaaaaaea.....", "...aaaaaaawwwp....", "...aaaaaawwww.....", "...AAAAAAWwW......", "....AAAAAAA.......", ".....p...p........", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", ".........Ap.......", ".....aaaaaaa......", "....aaaaaaaea.....", "...aaaaaaawwwp....", "...aaaaaawwww.....", "...AAAAAAWwW......", "....AAAAAAA.......", ".........p........", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", ".........Ap.......", ".....aaaaaaa......", "....aaaaaaaea.....", "...aaaaaaawwwp....", "...aaaaaawwww.....", "...AAAAAAWwW......", "....AAAAAAA.......", ".....p............", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", ".........Ap.......", ".....aaaaaaa......", "....aaaaaaaea.....", "...aaaaaaawwwp....", "...aaaaaawwww.....", "...AAAAAAWwW......", "....AAAAAAA.......", ".................."]
      },
      up: {
        stand: ["..................", "..................", "..................", "..................", "..................", ".....AA....AA.....", "....aaaaaaaaaA....", "....aaaaaaaaaA....", "....aaaaAAaaaA....", "....aaaaaaaaaA....", "....aaAaaaaAAA....", ".....AAAAAAAA.....", "......p....p......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", ".....AA....AA.....", "....aaaaaaaaaA....", "....aaaaaaaaaA....", "....aaaaAAaaaA....", "....aaaaaaaaaA....", "....aaAaaaaAAA....", ".....AAAAAAAA.....", "...........p......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", ".....AA....AA.....", "....aaaaaaaaaA....", "....aaaaaaaaaA....", "....aaaaAAaaaA....", "....aaaaaaaaaA....", "....aaAaaaaAAA....", ".....AAAAAAAA.....", "......p...........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", ".....AA....AA.....", "....aaaaaaaaaA....", "....aaaaaaaaaA....", "....aaaaAAaaaA....", "....aaaaaaaaaA....", "....aaAaaaaAAA....", ".....AAAAAAAA.....", ".................."]
      }
    }
  },
  parrot: {
    name: "Parrot",
    special: false,
    colours: { g: "#8fd066", G: "#4a9a3a", K: "#245c2a", r: "#f05a4a", R: "#b02a2a", y: "#ffe14a", b: "#4a86dc", k: "#3a3048", w: "#f0f0e0", e: "#1a1020" },
    baby: {
      down: {
        stand: ["..................", "..................", "..................", "..................", "..................", "..................", "......gggG........", ".....ggggGG.......", ".....wegGew.......", ".....gGkkGG.......", "....GgyyyyGGK.....", "....GrggggrK......", "......k..k........", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "..................", "......gggG........", ".....ggggGG.......", ".....wegGew.......", ".....gGkkGG.......", "....GgyyyyGGK.....", "....GrggggrK......", ".........k........", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "..................", "......gggG........", ".....ggggGG.......", ".....wegGew.......", ".....gGkkGG.......", "....GgyyyyGGK.....", "....GrggggrK......", "......k...........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "......gggG........", ".....ggggGG.......", ".....wegGew.......", ".....gGkkGG.......", "....GgyyyyGGK.....", "....GrggggrK......", ".................."]
      },
      side: {
        stand: ["..................", "..................", "..................", "..................", "..................", "..................", "........ggg.......", ".......gggGg......", ".......ggwekk.....", "......ygggGk......", "......ggGrGK......", ".....rgGGbbK......", "........k.k.......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "..................", "........ggg.......", ".......gggGg......", ".......ggwekk.....", "......ygggGk......", "......ggGrGK......", ".....rgGGbbK......", "..........k.......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "..................", "........ggg.......", ".......gggGg......", ".......ggwekk.....", "......ygggGk......", "......ggGrGK......", ".....rgGGbbK......", "........k.........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "........ggg.......", ".......gggGg......", ".......ggwekk.....", "......ygggGk......", "......ggGrGK......", ".....rgGGbbK......", ".................."]
      },
      up: {
        stand: ["..................", "..................", "..................", "..................", "..................", "..................", ".......gggG.......", "......ggggGG......", "......ggggGG......", "......gGGGGG......", ".....GgGGGGGK.....", ".....GrbrrbrK.....", ".......k..k.......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "..................", ".......gggG.......", "......ggggGG......", "......ggggGG......", "......gGGGGG......", ".....GgGGGGGK.....", ".....GrbrrbrK.....", "..........k.......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "..................", ".......gggG.......", "......ggggGG......", "......ggggGG......", "......gGGGGG......", ".....GgGGGGGK.....", ".....GrbrrbrK.....", ".......k..........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", ".......gggG.......", "......ggggGG......", "......ggggGG......", "......gGGGGG......", ".....GgGGGGGK.....", ".....GrbrrbrK.....", ".................."]
      }
    },
    grown: {
      down: {
        stand: ["..................", "..................", ".......ggGG.......", "......ggggGG......", "......weggew......", "......ggkkGG......", "......gykkyG......", ".....GgyyyyGK.....", ".....GrgggGrK.....", ".....GrgggGbK.....", ".....KbgggGbK.....", ".......rrRR.......", ".......k..k.......", ".................."],
        walk1: ["..................", "..................", ".......ggGG.......", "......ggggGG......", "......weggew......", "......ggkkGG......", "......gykkyG......", ".....GgyyyyGK.....", ".....GrgggGrK.....", ".....GrgggGbK.....", ".....KbgggGbK.....", ".......rrRR.......", "..........k.......", ".................."],
        walk2: ["..................", "..................", ".......ggGG.......", "......ggggGG......", "......weggew......", "......ggkkGG......", "......gykkyG......", ".....GgyyyyGK.....", ".....GrgggGrK.....", ".....GrgggGbK.....", ".....KbgggGbK.....", ".......rrRR.......", ".......k..........", ".................."],
        sit: ["..................", "..................", "..................", ".......ggGG.......", "......ggggGG......", "......weggew......", "......ggkkGG......", "......gykkyG......", ".....GgyyyyGK.....", ".....GrgggGrK.....", ".....GrgggGbK.....", ".....KbgggGbK.....", ".......rrRR.......", ".................."]
      },
      side: {
        stand: ["..................", "..................", "..................", "........ggg.......", ".......gggGg......", ".......ggwekk.....", ".......gggGkk.....", "......yggGGk......", "......gggGGK......", "......ggGrGK......", "......gGGrbK......", ".....rgGGbbK......", "....rR..k.k.......", ".................."],
        walk1: ["..................", "..................", "..................", "........ggg.......", ".......gggGg......", ".......ggwekk.....", ".......gggGkk.....", "......yggGGk......", "......gggGGK......", "......ggGrGK......", "......gGGrbK......", ".....rgGGbbK......", "........k.........", ".................."],
        walk2: ["..................", "..................", "..................", "........ggg.......", ".......gggGg......", ".......ggwekk.....", ".......gggGkk.....", "......yggGGk......", "......gggGGK......", "......ggGrGK......", "......gGGrbK......", ".....rgGGbbK......", "....rR....k.......", ".................."],
        sit: ["..................", "..................", "..................", "..................", "........ggg.......", ".......gggGg......", ".......ggwekk.....", ".......gggGkk.....", "......yggGGk......", "......gggGGK......", "......ggGrGK......", "......gGGrbK......", ".....rgGGbbK......", ".................."]
      },
      up: {
        stand: ["..................", "..................", ".......ggGG.......", "......ggggGG......", "......ggggGG......", "......ggGGGG......", "......gGGGGG......", ".....GgGGGGGK.....", ".....GrGGGGrK.....", ".....GrbGGbrK.....", ".....KbbrrbbK.....", ".......rrRR.......", ".......k..k.......", ".................."],
        walk1: ["..................", "..................", ".......ggGG.......", "......ggggGG......", "......ggggGG......", "......ggGGGG......", "......gGGGGG......", ".....GgGGGGGK.....", ".....GrGGGGrK.....", ".....GrbGGbrK.....", ".....KbbrrbbK.....", ".......rrRR.......", "..........k.......", ".................."],
        walk2: ["..................", "..................", ".......ggGG.......", "......ggggGG......", "......ggggGG......", "......ggGGGG......", "......gGGGGG......", ".....GgGGGGGK.....", ".....GrGGGGrK.....", ".....GrbGGbrK.....", ".....KbbrrbbK.....", ".......rrRR.......", ".......k..........", ".................."],
        sit: ["..................", "..................", "..................", ".......ggGG.......", "......ggggGG......", "......ggggGG......", "......ggGGGG......", "......gGGGGG......", ".....GgGGGGGK.....", ".....GrGGGGrK.....", ".....GrbGGbrK.....", ".....KbbrrbbK.....", ".......rrRR.......", ".................."]
      }
    }
  },
  chick: {
    name: "Chick",
    special: false,
    colours: { a: "#fff07a", A: "#ffd24a", B: "#d8a020", o: "#ffa030", O: "#d86a10", w: "#ffffff", W: "#e2e4ee", V: "#aeb2c6", r: "#f05a5a", R: "#b01c2c", e: "#1a1020" },
    baby: {
      down: {
        stand: ["..................", "..................", "..................", "..................", "..................", "........aa........", ".......aaaA.......", "......aeaaeA......", "......aaooAA......", ".....AaaOOaAB.....", ".....BaaaaaAB.....", "......AaaaAB......", ".......o..o.......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "........aa........", ".......aaaA.......", "......aeaaeA......", "......aaooAA......", ".....AaaOOaAB.....", ".....BaaaaaAB.....", "......AaaaAB......", "..........o.......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "........aa........", ".......aaaA.......", "......aeaaeA......", "......aaooAA......", ".....AaaOOaAB.....", ".....BaaaaaAB.....", "......AaaaAB......", ".......o..........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "........aa........", ".......aaaA.......", "......aeaaeA......", "......aaooAA......", ".....AaaOOaAB.....", ".....BaaaaaAB.....", "......AaaaAB......", ".................."]
      },
      side: {
        stand: ["..................", "..................", "..................", "..................", "..................", ".......aaa........", "......aaaaA.......", "......aaaeAo......", ".....Aaaaaaoo.....", ".....BAaaaAA......", ".....BAaaaAB......", "......AAAAB.......", ".......o.o........", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", ".......aaa........", "......aaaaA.......", "......aaaeAo......", ".....Aaaaaaoo.....", ".....BAaaaAA......", ".....BAaaaAB......", "......AAAAB.......", ".........o........", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", ".......aaa........", "......aaaaA.......", "......aaaeAo......", ".....Aaaaaaoo.....", ".....BAaaaAA......", ".....BAaaaAB......", "......AAAAB.......", ".......o..........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", ".......aaa........", "......aaaaA.......", "......aaaeAo......", ".....Aaaaaaoo.....", ".....BAaaaAA......", ".....BAaaaAB......", "......AAAAB.......", ".................."]
      },
      up: {
        stand: ["..................", "..................", "..................", "..................", "..................", "........aa........", ".......aaaA.......", "......aaaaaA......", "......aaAAAA......", ".....AaaAAaAB.....", ".....BaaaaaAB.....", "......AaaaAB......", ".......o..o.......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "........aa........", ".......aaaA.......", "......aaaaaA......", "......aaAAAA......", ".....AaaAAaAB.....", ".....BaaaaaAB.....", "......AaaaAB......", "..........o.......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "........aa........", ".......aaaA.......", "......aaaaaA......", "......aaAAAA......", ".....AaaAAaAB.....", ".....BaaaaaAB.....", "......AaaaAB......", ".......o..........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "........aa........", ".......aaaA.......", "......aaaaaA......", "......aaAAAA......", ".....AaaAAaAB.....", ".....BaaaaaAB.....", "......AaaaAB......", ".................."]
      }
    },
    grown: {
      down: {
        stand: ["..................", "..................", "........rr........", ".......rRrR.......", "......wwwwWW......", "......weooeW......", "......wwOOWW......", "......wwrRWW......", ".....VwwwwwWV.....", "....VWwwwwwWWV....", "....VWwwwwwWWV....", ".....VWwwwWWV.....", ".......o..o.......", ".................."],
        walk1: ["..................", "..................", "........rr........", ".......rRrR.......", "......wwwwWW......", "......weooeW......", "......wwOOWW......", "......wwrRWW......", ".....VwwwwwWV.....", "....VWwwwwwWWV....", "....VWwwwwwWWV....", ".....VWwwwWWV.....", "..........o.......", ".................."],
        walk2: ["..................", "..................", "........rr........", ".......rRrR.......", "......wwwwWW......", "......weooeW......", "......wwOOWW......", "......wwrRWW......", ".....VwwwwwWV.....", "....VWwwwwwWWV....", "....VWwwwwwWWV....", ".....VWwwwWWV.....", ".......o..........", ".................."],
        sit: ["..................", "..................", "..................", "........rr........", ".......rRrR.......", "......wwwwWW......", "......weooeW......", "......wwOOWW......", "......wwrRWW......", ".....VwwwwwWV.....", "....VWwwwwwWWV....", "....VWwwwwwWWV....", ".....VWwwwWWV.....", ".................."]
      },
      side: {
        stand: ["..................", "..................", ".........rr.......", "........rRrR......", "........wwwW......", "........wwewo.....", "....V...wwwWoo....", "....VW..wwWrR.....", "....VWwwwwwWr.....", "....VWwwwwWWW.....", ".....VWWwVWWV.....", "......VWWWWV......", "........o.o.......", ".................."],
        walk1: ["..................", "..................", ".........rr.......", "........rRrR......", "........wwwW......", "........wwewo.....", "....V...wwwWoo....", "....VW..wwWrR.....", "....VWwwwwwWr.....", "....VWwwwwWWW.....", ".....VWWwVWWV.....", "......VWWWWV......", "..........o.......", ".................."],
        walk2: ["..................", "..................", ".........rr.......", "........rRrR......", "........wwwW......", "........wwewo.....", "....V...wwwWoo....", "....VW..wwWrR.....", "....VWwwwwwWr.....", "....VWwwwwWWW.....", ".....VWWwVWWV.....", "......VWWWWV......", "........o.........", ".................."],
        sit: ["..................", "..................", "..................", ".........rr.......", "........rRrR......", "........wwwW......", "........wwewo.....", "....V...wwwWoo....", "....VW..wwWrR.....", "....VWwwwwwWr.....", "....VWwwwwWWW.....", ".....VWWwVWWV.....", "......VWWWWV......", ".................."]
      },
      up: {
        stand: ["..................", "..................", "........rr........", ".......rRrR.......", "......wwwwWW......", "......wwWWwW......", "......wwOOWW......", "......wwwWWW......", ".....VwwwwwWV.....", "....VWwVWVWWWV....", "....VWwwwwwWWV....", ".....VWwwwWWV.....", ".......o..o.......", ".................."],
        walk1: ["..................", "..................", "........rr........", ".......rRrR.......", "......wwwwWW......", "......wwWWwW......", "......wwOOWW......", "......wwwWWW......", ".....VwwwwwWV.....", "....VWwVWVWWWV....", "....VWwwwwwWWV....", ".....VWwwwWWV.....", "..........o.......", ".................."],
        walk2: ["..................", "..................", "........rr........", ".......rRrR.......", "......wwwwWW......", "......wwWWwW......", "......wwOOWW......", "......wwwWWW......", ".....VwwwwwWV.....", "....VWwVWVWWWV....", "....VWwwwwwWWV....", ".....VWwwwWWV.....", ".......o..........", ".................."],
        sit: ["..................", "..................", "..................", "........rr........", ".......rRrR.......", "......wwwwWW......", "......wwWWwW......", "......wwOOWW......", "......wwwWWW......", ".....VwwwwwWV.....", "....VWwVWVWWWV....", "....VWwwwwwWWV....", ".....VWwwwWWV.....", ".................."]
      }
    }
  },
  fox: {
    name: "Fox",
    special: false,
    colours: { a: "#ffad5a", A: "#e8782a", B: "#a84a14", w: "#ffffff", W: "#e2e4ee", k: "#3a2834", e: "#1a1020" },
    baby: {
      down: {
        stand: ["..................", "..................", "..................", "..................", "..................", "....k.......k.....", "....ka.....aB.....", "....aaaaaaaaA.....", "....aaeaaaeaA.....", "....wwaaaaawW.....", ".....wwwkwwW......", ".....aAwwAAaw.....", ".....kk..kk.......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "....k.......k.....", "....ka.....aB.....", "....aaaaaaaaA.....", "....aaeaaaeaA.....", "....wwaaaaawW.....", ".....wwwkwwW......", ".....aAwwAAaw.....", ".........kk.......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "....k.......k.....", "....ka.....aB.....", "....aaaaaaaaA.....", "....aaeaaaeaA.....", "....wwaaaaawW.....", ".....wwwkwwW......", ".....aAwwAAaw.....", ".....kk...........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "....k.......k.....", "....ka.....aB.....", "....aaaaaaaaA.....", "....aaeaaaeaA.....", "....wwaaaaawW.....", ".....wwwkwwW......", ".....aAwwAAaw.....", ".................."]
      },
      side: {
        stand: ["..................", "..................", "..................", "..................", "..................", "..................", "..........k.k.....", ".........aaaa.....", "....aA...aaeaa....", "....waA..awwwk....", "....wwaaaawwW.....", ".....aAAAAAA......", ".....kk...kk......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "..................", "..........k.k.....", ".........aaaa.....", "....aA...aaeaa....", "....waA..awwwk....", "....wwaaaawwW.....", ".....aAAAAAA......", "..........kk......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "..................", "..........k.k.....", ".........aaaa.....", "....aA...aaeaa....", "....waA..awwwk....", "....wwaaaawwW.....", ".....aAAAAAA......", ".....kk...........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "..........k.k.....", ".........aaaa.....", ".........aaeaa....", "....aA...awwwk....", "....waA..awwW.....", "....wwaaaAAA......", ".....aAAA.kk......", ".................."]
      },
      up: {
        stand: ["..................", "..................", "..................", "..................", "..................", "....k.......k.....", "....ka.....aB.....", "....aaaaaaaaA.....", "....aaaaaaaaA.....", "....aaaaaaaaA.....", ".....aaaaaaA......", ".....aAawAAA......", ".....kk..kk.......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "....k.......k.....", "....ka.....aB.....", "....aaaaaaaaA.....", "....aaaaaaaaA.....", "....aaaaaaaaA.....", ".....aaaaaaA......", ".....aAawAAA......", ".........kk.......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "....k.......k.....", "....ka.....aB.....", "....aaaaaaaaA.....", "....aaaaaaaaA.....", "....aaaaaaaaA.....", ".....aaaaaaA......", ".....aAawAAA......", ".....kk...........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "....k.......k.....", "....ka.....aB.....", "....aaaaaaaaA.....", "....aaaaaaaaA.....", "....aaaaaaaaA.....", ".....aaaaaaA......", ".....aAawAAA......", ".................."]
      }
    },
    grown: {
      down: {
        stand: ["..................", "..................", "....k........k....", "....ka......aB....", "....aaaaaaaaaA....", "....aaeaaaaeaA....", "....wwaaaaaawW....", ".....wwwkkwwW.....", "......wwwwwW......", ".....aAwwwwAAA....", ".....aAAwwAAaAw...", "......kk..kk.Aw...", "......kk..kk......", ".................."],
        walk1: ["..................", "..................", "....k........k....", "....ka......aB....", "....aaaaaaaaaA....", "....aaeaaaaeaA....", "....wwaaaaaawW....", ".....wwwkkwwW.....", "......wwwwwW......", ".....aAwwwwAAA....", ".....aAAwwAAaAw...", "......kk..kk.Aw...", "..........kk......", ".................."],
        walk2: ["..................", "..................", "....k........k....", "....ka......aB....", "....aaaaaaaaaA....", "....aaeaaaaeaA....", "....wwaaaaaawW....", ".....wwwkkwwW.....", "......wwwwwW......", ".....aAwwwwAAA....", ".....aAAwwAAaAw...", "......kk..kk.Aw...", "......kk..........", ".................."],
        sit: ["..................", "..................", "..................", "....k........k....", "....ka......aB....", "....aaaaaaaaaA....", "....aaeaaaaeaA....", "....wwaaaaaawW....", ".....wwwkkwwW.....", "......wwwwwW......", ".....aAwwwwAAA....", ".....aAAwwAAaAw...", "......kk..kk......", ".................."]
      },
      side: {
        stand: ["..................", "..................", "..................", "...........k.k....", "..........aaaa....", "..........aaeaa...", "..aA......awwwwk..", "..aaA.....wwww....", "..waaAaaaaawwW....", "..wwaaAAAAAAWW....", "....aAAAAAAAA.....", "....kk....kk......", "....kk....kk......", ".................."],
        walk1: ["..................", "..................", "..................", "...........k.k....", "..........aaaa....", "..........aaeaa...", "..aA......awwwwk..", "..aaA.....wwww....", "..waaAaaaaawwW....", "..wwaaAAAAAAWW....", "....aAAAAAAAA.....", "....kk....kk......", "..........kk......", ".................."],
        walk2: ["..................", "..................", "..................", "...........k.k....", "..........aaaa....", "..........aaeaa...", "..aA......awwwwk..", "..aaA.....wwww....", "..waaAaaaaawwW....", "..wwaaAAAAAAWW....", "....aAAAAAAAA.....", "....kk....kk......", "....kk............", ".................."],
        sit: ["..................", "..................", "..................", "...........k.k....", "..........aaaa....", "..........aaeaa...", "..........awwwwk..", "..aA......wwww....", "..aaA....aawwW....", "..waaAaaaAAAWW....", "..wwaaAAAAAAA.....", "....aAAAA.kk......", "....kk....kk......", ".................."]
      },
      up: {
        stand: ["..................", "..................", "....k........k....", "....ka......aB....", "....aaaaaaaaaA....", "....aaaaaaaaaA....", "....aaaaaaaaaA....", ".....aaaaaaaA.....", "......aaaaAA......", ".....aAAAAAAA.....", ".....aAAaaAAA.....", "......kkwwkk......", "......kk..kk......", ".................."],
        walk1: ["..................", "..................", "....k........k....", "....ka......aB....", "....aaaaaaaaaA....", "....aaaaaaaaaA....", "....aaaaaaaaaA....", ".....aaaaaaaA.....", "......aaaaAA......", ".....aAAAAAAA.....", ".....aAAaaAAA.....", "......kkwwkk......", "..........kk......", ".................."],
        walk2: ["..................", "..................", "....k........k....", "....ka......aB....", "....aaaaaaaaaA....", "....aaaaaaaaaA....", "....aaaaaaaaaA....", ".....aaaaaaaA.....", "......aaaaAA......", ".....aAAAAAAA.....", ".....aAAaaAAA.....", "......kkwwkk......", "......kk..........", ".................."],
        sit: ["..................", "..................", "..................", "....k........k....", "....ka......aB....", "....aaaaaaaaaA....", "....aaaaaaaaaA....", "....aaaaaaaaaA....", ".....aaaaaaaA.....", "......aaaaAA......", ".....aAAAAAAA.....", ".....aAAaaAAA.....", "......kk..kk......", ".................."]
      }
    }
  },
  turtle: {
    name: "Turtle",
    special: false,
    colours: { a: "#d9a06a", A: "#a8693f", B: "#6b4424", g: "#b8e08a", G: "#7ab050", K: "#4a7a30", e: "#1a1020" },
    baby: {
      down: {
        stand: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "......aaaaA.......", ".....aAaAaAB......", ".....aAAaAAB......", ".....BBBBBBB......", "....gG.egGe.G.....", "....GK..GK..K.....", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "......aaaaA.......", ".....aAaAaAB......", ".....aAAaAAB......", ".....BBBBBBB......", "....gG.egGe.G.....", "........GK........", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "......aaaaA.......", ".....aAaAaAB......", ".....aAAaAAB......", ".....BBBBBBB......", "....gG.egGe.G.....", "....GK......K.....", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "..................", "......aaaaA.......", ".....aAaAaAB......", ".....aAAaAAB......", ".....BBBBBBB......", "....gG.egGe.G.....", ".................."]
      },
      side: {
        stand: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "..................", "....aaaaA.........", "...aAaAaAB.gg.....", "...aAAaAAAggeg....", "...BBBBBBBBgG.....", "....gG...gG.......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "..................", "....aaaaA.........", "...aAaAaAB.gg.....", "...aAAaAAAggeg....", "...BBBBBBBBgG.....", ".........gG.......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "..................", "....aaaaA.........", "...aAaAaAB.gg.....", "...aAAaAAAggeg....", "...BBBBBBBBgG.....", "....gG............", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "..................", "..................", "....aaaaA.........", "...aAaAaAB.gg.....", "...aAAaAAAggeg....", "...BBBBBBBBgG.....", ".................."]
      },
      up: {
        stand: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "......aaaaA.......", ".....aAaAaAB......", ".....aAAaAAB......", ".....BBBBBBB......", "....gG..gG..G.....", "....GK......K.....", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "......aaaaA.......", ".....aAaAaAB......", ".....aAAaAAB......", ".....BBBBBBB......", "....gG..gG..G.....", "............K.....", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "......aaaaA.......", ".....aAaAaAB......", ".....aAAaAAB......", ".....BBBBBBB......", "....gG..gG..G.....", "....GK............", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "..................", "......aaaaA.......", ".....aAaAaAB......", ".....aAAaAAB......", ".....BBBBBBB......", "....gG..gG..G.....", ".................."]
      }
    },
    grown: {
      down: {
        stand: ["..................", "..................", "..................", "..................", "..................", "......aaaaaA......", ".....aAaAAaAB.....", "....aAAaAAAaAB....", "....aAaAAaAAaB....", "....BBBBBBBBBB....", "....gG.gggG.Gg....", "....gG.egGe.Gg....", "....GK..GK..KG....", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "......aaaaaA......", ".....aAaAAaAB.....", "....aAAaAAAaAB....", "....aAaAAaAAaB....", "....BBBBBBBBBB....", "....gG.gggG.Gg....", "....gG.egGe.Gg....", "........GK........", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "......aaaaaA......", ".....aAaAAaAB.....", "....aAAaAAAaAB....", "....aAaAAaAAaB....", "....BBBBBBBBBB....", "....gG.gggG.Gg....", "....gG.egGe.Gg....", "....GK......KG....", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "......aaaaaA......", ".....aAaAAaAB.....", "....aAAaAAAaAB....", "....aAaAAaAAaB....", "....BBBBBBBBBB....", "....gG.gggG.Gg....", "....gG.egGe.Gg....", ".................."]
      },
      side: {
        stand: ["..................", "..................", "..................", "..................", "..................", "..................", "...aaaaA..........", "..aAaAAaA.........", ".aAAaAAAaA..gg....", ".aAaAAaAAaAgggeg..", ".BBBBBBBBBBBgGG...", "..gG....gG........", "..GK....GK........", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "..................", "...aaaaA..........", "..aAaAAaA.........", ".aAAaAAAaA..gg....", ".aAaAAaAAaAgggeg..", ".BBBBBBBBBBBgGG...", "..gG....gG........", "........GK........", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "..................", "...aaaaA..........", "..aAaAAaA.........", ".aAAaAAAaA..gg....", ".aAaAAaAAaAgggeg..", ".BBBBBBBBBBBgGG...", "..gG....gG........", "..GK..............", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "...aaaaA..........", "..aAaAAaA.........", ".aAAaAAAaA..gg....", ".aAaAAaAAaAgggeg..", ".BBBBBBBBBBBgGG...", "..gG....gG........", ".................."]
      },
      up: {
        stand: ["..................", "..................", "..................", "..................", "..................", "......aaaaaA......", ".....aAaAAaAB.....", "....aAAaAAAaAB....", "....aAaAAaAAaB....", "....BBBBBBBBBB....", "....gG..gG..Gg....", "....gG..GK..Gg....", "....GK......KG....", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "......aaaaaA......", ".....aAaAAaAB.....", "....aAAaAAAaAB....", "....aAaAAaAAaB....", "....BBBBBBBBBB....", "....gG..gG..Gg....", "....gG..GK..Gg....", "............KG....", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "......aaaaaA......", ".....aAaAAaAB.....", "....aAAaAAAaAB....", "....aAaAAaAAaB....", "....BBBBBBBBBB....", "....gG..gG..Gg....", "....gG..GK..Gg....", "....GK............", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "......aaaaaA......", ".....aAaAAaAB.....", "....aAAaAAAaAB....", "....aAaAAaAAaB....", "....BBBBBBBBBB....", "....gG..gG..Gg....", "....gG..GK..Gg....", ".................."]
      }
    }
  },
  frog: {
    name: "Frog",
    special: false,
    colours: { g: "#8fd066", G: "#4a9a3a", K: "#245c2a", w: "#ffffff", e: "#1a1020", p: "#f0f4b0", P: "#d0d880", r: "#ff8ab4" },
    baby: {
      down: {
        stand: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "....ggg...GGG.....", "....gweggGewG.....", "....ggggggggG.....", "....grKKKKKrG.....", "....gGppppPGK.....", "....GK.G.G.KG.....", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "....ggg...GGG.....", "....gweggGewG.....", "....ggggggggG.....", "....grKKKKKrG.....", "....gGppppPGK.....", ".......G...KG.....", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "....ggg...GGG.....", "....gweggGewG.....", "....ggggggggG.....", "....grKKKKKrG.....", "....gGppppPGK.....", "....GK...G........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "..................", "....ggg...GGG.....", "....gweggGewG.....", "....ggggggggG.....", "....grKKKKKrG.....", "....gGppppPGK.....", ".................."]
      },
      side: {
        stand: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "........ggg.......", ".......gweg.......", ".....gggggggK.....", "....gggggrpp......", "....gGGGgpp.......", "....GGK.GG........", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "........ggg.......", ".......gweg.......", ".....gggggggK.....", "....gggggrpp......", "....gGGGgpp.......", "........GG........", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "........ggg.......", ".......gweg.......", ".....gggggggK.....", "....gggggrpp......", "....gGGGgpp.......", "....GGK...........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "..................", "........ggg.......", ".......gweg.......", ".....gggggggK.....", "....gggggrpp......", "....gGGGgpp.......", ".................."]
      },
      up: {
        stand: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "....ggg...GGG.....", "....gggggGggG.....", "....ggggggggG.....", "....ggKKKKKgG.....", "....gGGGGGGGK.....", "....GK.G.G.KG.....", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "....ggg...GGG.....", "....gggggGggG.....", "....ggggggggG.....", "....ggKKKKKgG.....", "....gGGGGGGGK.....", ".......G...KG.....", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "....ggg...GGG.....", "....gggggGggG.....", "....ggggggggG.....", "....ggKKKKKgG.....", "....gGGGGGGGK.....", "....GK...G........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "..................", "....ggg...GGG.....", "....gggggGggG.....", "....ggggggggG.....", "....ggKKKKKgG.....", "....gGGGGGGGK.....", ".................."]
      }
    },
    grown: {
      down: {
        stand: ["..................", "..................", "..................", "..................", "....ggg....GGG....", "...gwweg..gewwG...", "...gweggggggewG...", "....ggggggggGG....", "....grKKKKKKrG....", "...gggppppppGGG...", "...gGgppppppGGK...", "...gGgPppppPGGK...", "...GGK.GG.GG.KG...", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "....ggg....GGG....", "...gwweg..gewwG...", "...gweggggggewG...", "....ggggggggGG....", "....grKKKKKKrG....", "...gggppppppGGG...", "...gGgppppppGGK...", "...gGgPppppPGGK...", ".......GG....KG...", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "....ggg....GGG....", "...gwweg..gewwG...", "...gweggggggewG...", "....ggggggggGG....", "....grKKKKKKrG....", "...gggppppppGGG...", "...gGgppppppGGK...", "...gGgPppppPGGK...", "...GGK....GG......", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "....ggg....GGG....", "...gwweg..gewwG...", "...gweggggggewG...", "....ggggggggGG....", "....grKKKKKKrG....", "...gggppppppGGG...", "...gGgppppppGGK...", "...gGgPppppPGGK...", ".................."]
      },
      side: {
        stand: ["..................", "..................", "..................", "..................", "..................", "........ggg.......", ".......gwweg......", ".....gggweggg.....", "....ggggggggKK....", "...gggggggrppp....", "...ggGGGggppp.....", "...gGGGGgPpp......", "...GGGK.GKGG......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "........ggg.......", ".......gwweg......", ".....gggweggg.....", "....ggggggggKK....", "...gggggggrppp....", "...ggGGGggppp.....", "...gGGGGgPpp......", "........GKGG......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "........ggg.......", ".......gwweg......", ".....gggweggg.....", "....ggggggggKK....", "...gggggggrppp....", "...ggGGGggppp.....", "...gGGGGgPpp......", "...GGGK...........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "........ggg.......", ".......gwweg......", ".....gggweggg.....", "....ggggggggKK....", "...gggggggrppp....", "...ggGGGggppp.....", "...gGGGGgPpp......", ".................."]
      },
      up: {
        stand: ["..................", "..................", "..................", "..................", "....ggg....GGG....", "...ggggg..ggggG...", "...gggggggggggG...", "....ggggggggGG....", "....ggKKKKKKgG....", "...gggGGGGGGGGG...", "...gGgGGGGGGGGK...", "...gGgGGGGGGGGK...", "...GGK.GG.GG.KG...", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "....ggg....GGG....", "...ggggg..ggggG...", "...gggggggggggG...", "....ggggggggGG....", "....ggKKKKKKgG....", "...gggGGGGGGGGG...", "...gGgGGGGGGGGK...", "...gGgGGGGGGGGK...", ".......GG....KG...", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "....ggg....GGG....", "...ggggg..ggggG...", "...gggggggggggG...", "....ggggggggGG....", "....ggKKKKKKgG....", "...gggGGGGGGGGG...", "...gGgGGGGGGGGK...", "...gGgGGGGGGGGK...", "...GGK....GG......", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "....ggg....GGG....", "...ggggg..ggggG...", "...gggggggggggG...", "....ggggggggGG....", "....ggKKKKKKgG....", "...gggGGGGGGGGG...", "...gGgGGGGGGGGK...", "...gGgGGGGGGGGK...", ".................."]
      }
    }
  },
  hedgehog: {
    name: "Hedgehog",
    special: false,
    colours: { a: "#a8693f", A: "#6b4424", B: "#3d2616", w: "#ffe0b0", W: "#e0b080", e: "#1a1020", n: "#2a1a20" },
    baby: {
      down: {
        stand: ["..................", "..................", "..................", "..................", "..................", "..................", "......A.A.A.......", ".....AaAaAaA......", "....AAAwwwAAA.....", "....AAwewewAA.....", "....BAwwnwwAB.....", ".....BAAAAAB......", "......W...W.......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "..................", "......A.A.A.......", ".....AaAaAaA......", "....AAAwwwAAA.....", "....AAwewewAA.....", "....BAwwnwwAB.....", ".....BAAAAAB......", "..........W.......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "..................", "......A.A.A.......", ".....AaAaAaA......", "....AAAwwwAAA.....", "....AAwewewAA.....", "....BAwwnwwAB.....", ".....BAAAAAB......", "......W...........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "......A.A.A.......", ".....AaAaAaA......", "....AAAwwwAAA.....", "....AAwewewAA.....", "....BAwwnwwAB.....", ".....BAAAAAB......", ".................."]
      },
      side: {
        stand: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", ".....A.A.A........", "....AaAaAaw.......", "....AAaAaAwe......", "....BAAAAAwwn.....", ".....BBBBBWW......", "......W...W.......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", ".....A.A.A........", "....AaAaAaw.......", "....AAaAaAwe......", "....BAAAAAwwn.....", ".....BBBBBWW......", "..........W.......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", ".....A.A.A........", "....AaAaAaw.......", "....AAaAaAwe......", "....BAAAAAwwn.....", ".....BBBBBWW......", "......W...........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "..................", ".....A.A.A........", "....AaAaAaw.......", "....AAaAaAwe......", "....BAAAAAwwn.....", ".....BBBBBWW......", ".................."]
      },
      up: {
        stand: ["..................", "..................", "..................", "..................", "..................", "..................", "......A.A.A.......", ".....AaAaAaA......", "....AAaAAAaAA.....", "....AaAAaAAaA.....", "....BAAaAaAAB.....", ".....BAAAAAB......", "......W...W.......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "..................", "......A.A.A.......", ".....AaAaAaA......", "....AAaAAAaAA.....", "....AaAAaAAaA.....", "....BAAaAaAAB.....", ".....BAAAAAB......", "..........W.......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "..................", "......A.A.A.......", ".....AaAaAaA......", "....AAaAAAaAA.....", "....AaAAaAAaA.....", "....BAAaAaAAB.....", ".....BAAAAAB......", "......W...........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "......A.A.A.......", ".....AaAaAaA......", "....AAaAAAaAA.....", "....AaAAaAAaA.....", "....BAAaAaAAB.....", ".....BAAAAAB......", ".................."]
      }
    },
    grown: {
      down: {
        stand: ["..................", "..................", "..................", "..................", "......A.AA.A......", ".....AaAaaAaA.....", "....AaAAaaAAaA....", "....AAAwwwwAAA....", "...BAAwewwewAAB...", "....AAwwnnwwAA....", "....BAAwWWwAAB....", ".....BAAAAAAB.....", "......W....W......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "......A.AA.A......", ".....AaAaaAaA.....", "....AaAAaaAAaA....", "....AAAwwwwAAA....", "...BAAwewwewAAB...", "....AAwwnnwwAA....", "....BAAwWWwAAB....", ".....BAAAAAAB.....", "...........W......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "......A.AA.A......", ".....AaAaaAaA.....", "....AaAAaaAAaA....", "....AAAwwwwAAA....", "...BAAwewwewAAB...", "....AAwwnnwwAA....", "....BAAwWWwAAB....", ".....BAAAAAAB.....", "......W...........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "......A.AA.A......", ".....AaAaaAaA.....", "....AaAAaaAAaA....", "....AAAwwwwAAA....", "...BAAwewwewAAB...", "....AAwwnnwwAA....", "....BAAwWWwAAB....", ".....BAAAAAAB.....", ".................."]
      },
      side: {
        stand: ["..................", "..................", "..................", "..................", "..................", ".....A.A.A........", "....AaAaAaA.......", "...AaAaAaAaw......", "...AAaAaAaAwwe....", "...BAAAAAAAwwwn...", "....BAAAAAAwwW....", ".....BBBBBBWW.....", ".....W....W.......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", ".....A.A.A........", "....AaAaAaA.......", "...AaAaAaAaw......", "...AAaAaAaAwwe....", "...BAAAAAAAwwwn...", "....BAAAAAAwwW....", ".....BBBBBBWW.....", "..........W.......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", ".....A.A.A........", "....AaAaAaA.......", "...AaAaAaAaw......", "...AAaAaAaAwwe....", "...BAAAAAAAwwwn...", "....BAAAAAAwwW....", ".....BBBBBBWW.....", ".....W............", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", ".....A.A.A........", "....AaAaAaA.......", "...AaAaAaAaw......", "...AAaAaAaAwwe....", "...BAAAAAAAwwwn...", "....BAAAAAAwwW....", ".....BBBBBBWW.....", ".................."]
      },
      up: {
        stand: ["..................", "..................", "..................", "..................", "......A.AA.A......", ".....AaAaaAaA.....", "....AaAAaaAAaA....", "....AAaAAAAaAA....", "...BAaAAaaAAaAB...", "....AAaAAAAaAA....", "....BAAaAAaAAB....", ".....BAAAAAAB.....", "......W....W......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "......A.AA.A......", ".....AaAaaAaA.....", "....AaAAaaAAaA....", "....AAaAAAAaAA....", "...BAaAAaaAAaAB...", "....AAaAAAAaAA....", "....BAAaAAaAAB....", ".....BAAAAAAB.....", "...........W......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "......A.AA.A......", ".....AaAaaAaA.....", "....AaAAaaAAaA....", "....AAaAAAAaAA....", "...BAaAAaaAAaAB...", "....AAaAAAAaAA....", "....BAAaAAaAAB....", ".....BAAAAAAB.....", "......W...........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "......A.AA.A......", ".....AaAaaAaA.....", "....AaAAaaAAaA....", "....AAaAAAAaAA....", "...BAaAAaaAAaAB...", "....AAaAAAAaAA....", "....BAAaAAaAAB....", ".....BAAAAAAB.....", ".................."]
      }
    }
  },
  piglet: {
    name: "Piglet",
    special: false,
    colours: { a: "#ffc4d0", A: "#f08aa0", B: "#c05a78", n: "#ff9ab0", k: "#8a2a48", e: "#1a1020" },
    baby: {
      down: {
        stand: ["..................", "..................", "..................", "..................", "..................", "..................", "....A.......A.....", "....AAaaaaaAA.....", "....aaeaaaeaA.....", "....aaanknaaA.....", ".....aaaaaAA......", ".....aAAAAAB......", "......B...B.......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "..................", "....A.......A.....", "....AAaaaaaAA.....", "....aaeaaaeaA.....", "....aaanknaaA.....", ".....aaaaaAA......", ".....aAAAAAB......", "..........B.......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "..................", "....A.......A.....", "....AAaaaaaAA.....", "....aaeaaaeaA.....", "....aaanknaaA.....", ".....aaaaaAA......", ".....aAAAAAB......", "......B...........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "....A.......A.....", "....AAaaaaaAA.....", "....aaeaaaeaA.....", "....aaanknaaA.....", ".....aaaaaAA......", ".....aAAAAAB......", ".................."]
      },
      side: {
        stand: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "...........AA.....", "......aaaaaaa.....", ".....AaaaaaeAn....", "....A.aAAAaaak....", "......aAAAAAB.....", ".......B...B......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "...........AA.....", "......aaaaaaa.....", ".....AaaaaaeAn....", "....A.aAAAaaak....", "......aAAAAAB.....", "...........B......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "...........AA.....", "......aaaaaaa.....", ".....AaaaaaeAn....", "....A.aAAAaaak....", "......aAAAAAB.....", ".......B..........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "...........AA.....", ".........aaaa.....", "......aaaaaeAn....", ".....AaaaAaaak....", "....A.aAAAAAB.....", "......aAA..B......", ".................."]
      },
      up: {
        stand: ["..................", "..................", "..................", "..................", "..................", "..................", "....A.......A.....", "....AAaaaaaAA.....", "....aaaaaaaaA.....", "....aaaaaaaaA.....", ".....aaaAaAA......", ".....aAAAAAB......", "......B...B.......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "..................", "....A.......A.....", "....AAaaaaaAA.....", "....aaaaaaaaA.....", "....aaaaaaaaA.....", ".....aaaAaAA......", ".....aAAAAAB......", "..........B.......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "..................", "....A.......A.....", "....AAaaaaaAA.....", "....aaaaaaaaA.....", "....aaaaaaaaA.....", ".....aaaAaAA......", ".....aAAAAAB......", "......B...........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "....A.......A.....", "....AAaaaaaAA.....", "....aaaaaaaaA.....", "....aaaaaaaaA.....", ".....aaaAaAA......", ".....aAAAAAB......", ".................."]
      }
    },
    grown: {
      down: {
        stand: ["..................", "..................", "..................", "..................", "....A........A....", "....AAaaaaaaAA....", "....aaeaaaaeaA....", "....aaannnnaaA....", "....aaankknaaA....", ".....aaaaaaAA.....", ".....aAAAAAAAB....", ".....aAAAAAAAB....", "......BB..BB......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "....A........A....", "....AAaaaaaaAA....", "....aaeaaaaeaA....", "....aaannnnaaA....", "....aaankknaaA....", ".....aaaaaaAA.....", ".....aAAAAAAAB....", ".....aAAAAAAAB....", "..........BB......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "....A........A....", "....AAaaaaaaAA....", "....aaeaaaaeaA....", "....aaannnnaaA....", "....aaankknaaA....", ".....aaaaaaAA.....", ".....aAAAAAAAB....", ".....aAAAAAAAB....", "......BB..........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "....A........A....", "....AAaaaaaaAA....", "....aaeaaaaeaA....", "....aaannnnaaA....", "....aaankknaaA....", ".....aaaaaaAA.....", ".....aAAAAAAAB....", ".....aAAAAAAAB....", ".................."]
      },
      side: {
        stand: ["..................", "..................", "..................", "..................", "..................", "..................", "...........AA.....", ".....aaaaaaaaa....", "...AaaaaaaaaeAn...", "..A.aAAAAAaaaak...", "....aAAAAAAAAB....", "....aAAAAAAAAB....", ".....BB....BB.....", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "..................", "...........AA.....", ".....aaaaaaaaa....", "...AaaaaaaaaeAn...", "..A.aAAAAAaaaak...", "....aAAAAAAAAB....", "....aAAAAAAAAB....", "...........BB.....", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "..................", "...........AA.....", ".....aaaaaaaaa....", "...AaaaaaaaaeAn...", "..A.aAAAAAaaaak...", "....aAAAAAAAAB....", "....aAAAAAAAAB....", ".....BB...........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "...........AA.....", "........aaaaaa....", ".....aaaaaaaeAn...", "...AaaaaAAaaaak...", "..A.aAAAAAAAAB....", "....aAAAAAAAAB....", "....aAAA...BB.....", ".................."]
      },
      up: {
        stand: ["..................", "..................", "..................", "..................", "....A........A....", "....AAaaaaaaAA....", "....aaaaaaaaaA....", "....aaaaaaaaaA....", "....aaaaaAaaaA....", ".....aaaAaaAA.....", ".....aAAAAAAAB....", ".....aAAAAAAAB....", "......BB..BB......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "....A........A....", "....AAaaaaaaAA....", "....aaaaaaaaaA....", "....aaaaaaaaaA....", "....aaaaaAaaaA....", ".....aaaAaaAA.....", ".....aAAAAAAAB....", ".....aAAAAAAAB....", "..........BB......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "....A........A....", "....AAaaaaaaAA....", "....aaaaaaaaaA....", "....aaaaaaaaaA....", "....aaaaaAaaaA....", ".....aaaAaaAA.....", ".....aAAAAAAAB....", ".....aAAAAAAAB....", "......BB..........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "....A........A....", "....AAaaaaaaAA....", "....aaaaaaaaaA....", "....aaaaaaaaaA....", "....aaaaaAaaaA....", ".....aaaAaaAA.....", ".....aAAAAAAAB....", ".....aAAAAAAAB....", ".................."]
      }
    }
  },
  penguin: {
    name: "Penguin",
    special: false,
    colours: { k: "#4a4858", K: "#2a2834", D: "#16141c", w: "#ffffff", W: "#d8dce8", o: "#ffa030", O: "#d86a10", g: "#c8ccdc", G: "#9a9fb8", H: "#6e7390", e: "#1a1020" },
    baby: {
      down: {
        stand: ["..................", "..................", "..................", "..................", "..................", ".......HHHH.......", "......HHHHHH......", "......HweweH......", "......HwooWH......", ".....GgggggGG.....", ".....GgggggGH.....", "......gggggG......", "......oo..oo......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", ".......HHHH.......", "......HHHHHH......", "......HweweH......", "......HwooWH......", ".....GgggggGG.....", ".....GgggggGH.....", "......gggggG......", "..........oo......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", ".......HHHH.......", "......HHHHHH......", "......HweweH......", "......HwooWH......", ".....GgggggGG.....", ".....GgggggGH.....", "......gggggG......", "......oo..........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", ".......HHHH.......", "......HHHHHH......", "......HweweH......", "......HwooWH......", ".....GgggggGG.....", ".....GgggggGH.....", "......gggggG......", ".................."]
      },
      side: {
        stand: ["..................", "..................", "..................", "..................", "..................", ".......HHHH.......", "......HHHHHH......", "......HHHwe.......", "......HHHwWoo.....", ".....GgggggG......", ".....GHgggGG......", "......GgggG.......", ".......ooo........", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", ".......HHHH.......", "......HHHHHH......", "......HHHwe.......", "......HHHwWoo.....", ".....GgggggG......", ".....GHgggGG......", "......GgggG.......", "..................", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", ".......HHHH.......", "......HHHHHH......", "......HHHwe.......", "......HHHwWoo.....", ".....GgggggG......", ".....GHgggGG......", "......GgggG.......", ".......ooo........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", ".......HHHH.......", "......HHHHHH......", "......HHHwe.......", "......HHHwWoo.....", ".....GgggggG......", ".....GHgggGG......", "......GgggG.......", ".................."]
      },
      up: {
        stand: ["..................", "..................", "..................", "..................", "..................", ".......HHHH.......", "......HHHHHH......", "......HHHHHH......", "......HHHHHH......", ".....GgggggGG.....", ".....GgggggGH.....", "......gggggG......", "......oo..oo......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", ".......HHHH.......", "......HHHHHH......", "......HHHHHH......", "......HHHHHH......", ".....GgggggGG.....", ".....GgggggGH.....", "......gggggG......", "..........oo......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", ".......HHHH.......", "......HHHHHH......", "......HHHHHH......", "......HHHHHH......", ".....GgggggGG.....", ".....GgggggGH.....", "......gggggG......", "......oo..........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", ".......HHHH.......", "......HHHHHH......", "......HHHHHH......", "......HHHHHH......", ".....GgggggGG.....", ".....GgggggGH.....", "......gggggG......", ".................."]
      }
    },
    grown: {
      down: {
        stand: ["..................", "..................", "..................", "......kkkkKK......", ".....kkkkkkKK.....", ".....kweWWewK.....", ".....kwwooWWK.....", "....kkwwOOwWKK....", "....kkwwwwwWKK....", "....k.wwwwwW.K....", "......wwwwWW......", "......wwwwWW......", "......oo..oo......", ".................."],
        walk1: ["..................", "..................", "..................", "......kkkkKK......", ".....kkkkkkKK.....", ".....kweWWewK.....", ".....kwwooWWK.....", "....kkwwOOwWKK....", "....kkwwwwwWKK....", "....k.wwwwwW.K....", "......wwwwWW......", "......wwwwWW......", "..........oo......", ".................."],
        walk2: ["..................", "..................", "..................", "......kkkkKK......", ".....kkkkkkKK.....", ".....kweWWewK.....", ".....kwwooWWK.....", "....kkwwOOwWKK....", "....kkwwwwwWKK....", "....k.wwwwwW.K....", "......wwwwWW......", "......wwwwWW......", "......oo..........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "......kkkkKK......", ".....kkkkkkKK.....", ".....kweWWewK.....", ".....kwwooWWK.....", "....kkwwOOwWKK....", "....kkwwwwwWKK....", "....k.wwwwwW.K....", "......wwwwWW......", "......wwwwWW......", ".................."]
      },
      side: {
        stand: ["..................", "..................", "..................", ".......kkkk.......", "......kkkkkk......", "......kkkwek......", "......kkkwwoo.....", ".....kkkwww.......", ".....kKkwwwW......", ".....kKkwwwW......", ".....kKkwwwW......", "......kkwwW.......", "......oooo........", ".................."],
        walk1: ["..................", "..................", "..................", ".......kkkk.......", "......kkkkkk......", "......kkkwek......", "......kkkwwoo.....", ".....kkkwww.......", ".....kKkwwwW......", ".....kKkwwwW......", ".....kKkwwwW......", "......kkwwW.......", "..................", ".................."],
        walk2: ["..................", "..................", "..................", ".......kkkk.......", "......kkkkkk......", "......kkkwek......", "......kkkwwoo.....", ".....kkkwww.......", ".....kKkwwwW......", ".....kKkwwwW......", ".....kKkwwwW......", "......kkwwW.......", "......oooo........", ".................."],
        sit: ["..................", "..................", "..................", "..................", ".......kkkk.......", "......kkkkkk......", "......kkkwek......", "......kkkwwoo.....", ".....kkkwww.......", ".....kKkwwwW......", ".....kKkwwwW......", ".....kKkwwwW......", "......kkwwW.......", ".................."]
      },
      up: {
        stand: ["..................", "..................", "..................", "......kkkkKK......", ".....kkkkkkKK.....", ".....kkkkkkKK.....", ".....kkkkkkKK.....", "....kkkkkkkKKK....", "....kkkkkkkKKK....", "....k.kkkkkK.K....", "......kkkkKK......", "......kkkkKK......", "......oo..oo......", ".................."],
        walk1: ["..................", "..................", "..................", "......kkkkKK......", ".....kkkkkkKK.....", ".....kkkkkkKK.....", ".....kkkkkkKK.....", "....kkkkkkkKKK....", "....kkkkkkkKKK....", "....k.kkkkkK.K....", "......kkkkKK......", "......kkkkKK......", "..........oo......", ".................."],
        walk2: ["..................", "..................", "..................", "......kkkkKK......", ".....kkkkkkKK.....", ".....kkkkkkKK.....", ".....kkkkkkKK.....", "....kkkkkkkKKK....", "....kkkkkkkKKK....", "....k.kkkkkK.K....", "......kkkkKK......", "......kkkkKK......", "......oo..........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "......kkkkKK......", ".....kkkkkkKK.....", ".....kkkkkkKK.....", ".....kkkkkkKK.....", "....kkkkkkkKKK....", "....kkkkkkkKKK....", "....k.kkkkkK.K....", "......kkkkKK......", "......kkkkKK......", ".................."]
      }
    }
  },
  dragon: {
    name: "Baby dragon",
    special: true,
    colours: { a: "#c8a8f0", A: "#9a6ad8", B: "#5a3a98", w: "#fff2b0", W: "#e8d080", y: "#fff6dd", Y: "#c8b48a", m: "#6fd0c8", M: "#2f8a8a", e: "#1a1020", n: "#5a3a98" },
    baby: {
      down: {
        stand: ["..................", "..................", "..................", "..................", "..................", ".....y.....y......", ".....yaaaaaY......", "....aaaaaaaaA.....", "....aaeaaaeaA.....", "....maaawaaAM.....", "....mMaAwwAMM.....", ".....aAwwwAA......", ".....BB...BB......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", ".....y.....y......", ".....yaaaaaY......", "....aaaaaaaaA.....", "....aaeaaaeaA.....", "....maaawaaAM.....", "....mMaAwwAMM.....", ".....aAwwwAA......", "..........BB......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", ".....y.....y......", ".....yaaaaaY......", "....aaaaaaaaA.....", "....aaeaaaeaA.....", "....maaawaaAM.....", "....mMaAwwAMM.....", ".....aAwwwAA......", ".....BB...........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", ".....y.....y......", ".....yaaaaaY......", "....aaaaaaaaA.....", "....aaeaaaeaA.....", "....maaawaaAM.....", "....mMaAwwAMM.....", ".....aAwwwAA......", ".................."]
      },
      side: {
        stand: ["..................", "..................", "..................", "..................", "..................", "..................", "..........y.y.....", ".........aaaa.....", ".........aaeaa....", "......mm.aaaan....", ".....mMMaawW......", "....aaaaaAAwW.....", ".....BB...BB......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "..................", "..........y.y.....", ".........aaaa.....", ".........aaeaa....", "......mm.aaaan....", ".....mMMaawW......", "....aaaaaAAwW.....", "..........BB......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", "..................", "..........y.y.....", ".........aaaa.....", ".........aaeaa....", "......mm.aaaan....", ".....mMMaawW......", "....aaaaaAAwW.....", ".....BB...........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "..........y.y.....", ".........aaaa.....", ".........aaeaa....", ".........aaaan....", "......mm.awW......", ".....mMMaAAwW.....", "....aaaaa.BB......", ".................."]
      },
      up: {
        stand: ["..................", "..................", "..................", "..................", "..................", ".....y.....y......", ".....yaaaaaY......", "....aaaaaaaaA.....", "....aaaaaaaaA.....", "....maaBaBaAM.....", "....mMmAaAMMM.....", ".....aAAaAAA......", ".....BB...BB......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", ".....y.....y......", ".....yaaaaaY......", "....aaaaaaaaA.....", "....aaaaaaaaA.....", "....maaBaBaAM.....", "....mMmAaAMMM.....", ".....aAAaAAA......", "..........BB......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", ".....y.....y......", ".....yaaaaaY......", "....aaaaaaaaA.....", "....aaaaaaaaA.....", "....maaBaBaAM.....", "....mMmAaAMMM.....", ".....aAAaAAA......", ".....BB...........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", ".....y.....y......", ".....yaaaaaY......", "....aaaaaaaaA.....", "....aaaaaaaaA.....", "....maaBaBaAM.....", "....mMmAaAMMM.....", ".....aAAaAAA......", ".................."]
      }
    },
    grown: {
      down: {
        stand: ["..................", "..................", ".....y......y.....", ".....yaaaaaaY.....", "....aaaaaaaaaA....", "....aaeaaaaeaA....", "....aaaaanaaaA....", "...m.aawwwwaA.M...", "...mm.aAwwAA.MM...", "...mMaAwwwwAAMM...", "....MaAwwwwAAM....", "......aA..AA......", "......BB..BB......", ".................."],
        walk1: ["..................", "..................", ".....y......y.....", ".....yaaaaaaY.....", "....aaaaaaaaaA....", "....aaeaaaaeaA....", "....aaaaanaaaA....", "...m.aawwwwaA.M...", "...mm.aAwwAA.MM...", "...mMaAwwwwAAMM...", "....MaAwwwwAAM....", "......aA..AA......", "..........BB......", ".................."],
        walk2: ["..................", "..................", ".....y......y.....", ".....yaaaaaaY.....", "....aaaaaaaaaA....", "....aaeaaaaeaA....", "....aaaaanaaaA....", "...m.aawwwwaA.M...", "...mm.aAwwAA.MM...", "...mMaAwwwwAAMM...", "....MaAwwwwAAM....", "......aA..AA......", "......BB..........", ".................."],
        sit: ["..................", "..................", "..................", ".....y......y.....", ".....yaaaaaaY.....", "....aaaaaaaaaA....", "....aaeaaaaeaA....", "....aaaaanaaaA....", "...m.aawwwwaA.M...", "...mm.aAwwAA.MM...", "...mMaAwwwwAAMM...", "....MaAwwwwAAM....", "......BB..BB......", ".................."]
      },
      side: {
        stand: ["..................", "..................", "...........y.y....", "...........yaa....", "..........aaaaa...", "..........aaeaan..", ".......mm.aaaaaa..", "......mmMMawwW....", ".....mMMaaaawW....", "..A.aaaaaAAAwW....", "..aAaAAAAAAAW.....", "....aA....aA......", "....BB....BB......", ".................."],
        walk1: ["..................", "..................", "...........y.y....", "...........yaa....", "..........aaaaa...", "..........aaeaan..", ".......mm.aaaaaa..", "......mmMMawwW....", ".....mMMaaaawW....", "..A.aaaaaAAAwW....", "..aAaAAAAAAAW.....", "....aA....aA......", "..........BB......", ".................."],
        walk2: ["..................", "..................", "...........y.y....", "...........yaa....", "..........aaaaa...", "..........aaeaan..", ".......mm.aaaaaa..", "......mmMMawwW....", ".....mMMaaaawW....", "..A.aaaaaAAAwW....", "..aAaAAAAAAAW.....", "....aA....aA......", "....BB............", ".................."],
        sit: ["..................", "..................", "...........y.y....", "...........yaa....", "..........aaaaa...", "..........aaeaan..", "..........aaaaaa..", ".......mmMawwW....", "......mmMaaawW....", ".....mMMaAAAwW....", "..A.aaaaaAAAW.....", "..aAaAAAA.aA......", "....aA....BB......", ".................."]
      },
      up: {
        stand: ["..................", "..................", ".....y......y.....", ".....yaaaaaaY.....", "....aaaaaaaaaA....", "....aaaaaaaaaA....", "....aaaaaaaaaA....", "...m.aaBaaBaA.M...", "...mmMaAaaAAMMM...", "...mMMmAaaAMmMM...", "....MaAAaaAAAM....", "......aABBAA......", "......BB..BB......", ".................."],
        walk1: ["..................", "..................", ".....y......y.....", ".....yaaaaaaY.....", "....aaaaaaaaaA....", "....aaaaaaaaaA....", "....aaaaaaaaaA....", "...m.aaBaaBaA.M...", "...mmMaAaaAAMMM...", "...mMMmAaaAMmMM...", "....MaAAaaAAAM....", "......aABBAA......", "..........BB......", ".................."],
        walk2: ["..................", "..................", ".....y......y.....", ".....yaaaaaaY.....", "....aaaaaaaaaA....", "....aaaaaaaaaA....", "....aaaaaaaaaA....", "...m.aaBaaBaA.M...", "...mmMaAaaAAMMM...", "...mMMmAaaAMmMM...", "....MaAAaaAAAM....", "......aABBAA......", "......BB..........", ".................."],
        sit: ["..................", "..................", "..................", ".....y......y.....", ".....yaaaaaaY.....", "....aaaaaaaaaA....", "....aaaaaaaaaA....", "....aaaaaaaaaA....", "...m.aaBaaBaA.M...", "...mmMaAaaAAMMM...", "...mMMmAaaAMmMM...", "....MaAAaaAAAM....", "......BB..BB......", ".................."]
      }
    }
  },
  slime: {
    name: "Slime",
    special: true,
    colours: { a: "#9ae2ff", A: "#4aa8f0", B: "#2a6ab8", w: "#ffffff", e: "#1a1020", p: "#ff8ab4" },
    baby: {
      down: {
        stand: ["..................", "..................", "..................", "..................", "..................", "..................", ".......aa.........", "......awaA........", ".....awaaAA.......", ".....aeaaeAA......", "....aapaapAAA.....", "....aAAAAAAAB.....", ".....BBBBBBB......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", ".......aa.........", "......awaA........", ".....awaaAA.......", "....aapaapAAA.....", "....aAAAAAAAB.....", ".....BBBBBBB......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", ".......aa.........", "......awaA........", ".....awaaAA.......", ".....aeaaeAA......", ".....aeaaeAA......", "....aapaapAAA.....", "....aAAAAAAAB.....", ".....BBBBBBB......", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "..................", ".......aa.........", "......awaA........", ".....awaaAA.......", "....aAAAAAAAB.....", ".....BBBBBBB......", ".................."]
      },
      side: {
        stand: ["..................", "..................", "..................", "..................", "..................", "..................", ".......aa.........", "......awaA........", ".....awaaaA.......", "....aaaaaeAA......", "....aaaaaapAA.....", "....aAAAAAAAB.....", ".....BBBBBBB......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", ".......aa.........", "......awaA........", ".....awaaaA.......", "....aaaaaapAA.....", "....aAAAAAAAB.....", ".....BBBBBBB......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", ".......aa.........", "......awaA........", ".....awaaaA.......", "....aaaaaeAA......", "....aaaaaeAA......", "....aaaaaapAA.....", "....aAAAAAAAB.....", ".....BBBBBBB......", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "..................", ".......aa.........", "......awaA........", ".....awaaaA.......", "....aAAAAAAAB.....", ".....BBBBBBB......", ".................."]
      },
      up: {
        stand: ["..................", "..................", "..................", "..................", "..................", "..................", ".......aa.........", "......awaA........", ".....awaaAA.......", ".....aaaaaAA......", "....aaaaaaAAA.....", "....aAAAAAAAB.....", ".....BBBBBBB......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", ".......aa.........", "......awaA........", ".....awaaAA.......", "....aaaaaaAAA.....", "....aAAAAAAAB.....", ".....BBBBBBB......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", ".......aa.........", "......awaA........", ".....awaaAA.......", ".....aaaaaAA......", ".....aaaaaAA......", "....aaaaaaAAA.....", "....aAAAAAAAB.....", ".....BBBBBBB......", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "..................", ".......aa.........", "......awaA........", ".....awaaAA.......", "....aAAAAAAAB.....", ".....BBBBBBB......", ".................."]
      }
    },
    grown: {
      down: {
        stand: ["..................", "..................", "..................", "..................", "........aa........", ".......aaaA.......", "......awaaAA......", ".....awaaaaAA.....", "....aaaeaaeaAA....", "....aapaaaapAA....", "...aaaaaaaaaAAA...", "...aAAAAAAAAAAB...", "....BBBBBBBBBB....", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "........aa........", ".......aaaA.......", "......awaaAA......", ".....awaaaaAA.....", "....aapaaaapAA....", "...aaaaaaaaaAAA...", "...aAAAAAAAAAAB...", "....BBBBBBBBBB....", ".................."],
        walk2: ["..................", "..................", "..................", "........aa........", ".......aaaA.......", "......awaaAA......", ".....awaaaaAA.....", "....aaaeaaeaAA....", "....aaaeaaeaAA....", "....aapaaaapAA....", "...aaaaaaaaaAAA...", "...aAAAAAAAAAAB...", "....BBBBBBBBBB....", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "........aa........", ".......aaaA.......", "......awaaAA......", ".....awaaaaAA.....", "...aaaaaaaaaAAA...", "...aAAAAAAAAAAB...", "....BBBBBBBBBB....", ".................."]
      },
      side: {
        stand: ["..................", "..................", "..................", "..................", ".......aa.........", "......aaaA........", ".....awaaAA.......", "....awaaaaaA......", "....aaaaaaeaA.....", "...aaaaaaaapAA....", "...aaaaaaaaaAAA...", "...aAAAAAAAAAAB...", "....BBBBBBBBBB....", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", ".......aa.........", "......aaaA........", ".....awaaAA.......", "....awaaaaaA......", "...aaaaaaaapAA....", "...aaaaaaaaaAAA...", "...aAAAAAAAAAAB...", "....BBBBBBBBBB....", ".................."],
        walk2: ["..................", "..................", "..................", ".......aa.........", "......aaaA........", ".....awaaAA.......", "....awaaaaaA......", "....aaaaaaeaA.....", "....aaaaaaeaA.....", "...aaaaaaaapAA....", "...aaaaaaaaaAAA...", "...aAAAAAAAAAAB...", "....BBBBBBBBBB....", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", ".......aa.........", "......aaaA........", ".....awaaAA.......", "....awaaaaaA......", "...aaaaaaaaaAAA...", "...aAAAAAAAAAAB...", "....BBBBBBBBBB....", ".................."]
      },
      up: {
        stand: ["..................", "..................", "..................", "..................", "........aa........", ".......aaaA.......", "......awaaAA......", ".....awaaaaAA.....", "....aaaaaaaaAA....", "....aaaaaaaaAA....", "...aaaaaaaaaAAA...", "...aAAAAAAAAAAB...", "....BBBBBBBBBB....", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", "........aa........", ".......aaaA.......", "......awaaAA......", ".....awaaaaAA.....", "....aaaaaaaaAA....", "...aaaaaaaaaAAA...", "...aAAAAAAAAAAB...", "....BBBBBBBBBB....", ".................."],
        walk2: ["..................", "..................", "..................", "........aa........", ".......aaaA.......", "......awaaAA......", ".....awaaaaAA.....", "....aaaaaaaaAA....", "....aaaaaaaaAA....", "....aaaaaaaaAA....", "...aaaaaaaaaAAA...", "...aAAAAAAAAAAB...", "....BBBBBBBBBB....", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", "........aa........", ".......aaaA.......", "......awaaAA......", ".....awaaaaAA.....", "...aaaaaaaaaAAA...", "...aAAAAAAAAAAB...", "....BBBBBBBBBB....", ".................."]
      }
    }
  },
  phoenix: {
    name: "Phoenix chick",
    special: true,
    colours: { r: "#ff7a4a", R: "#e0402a", D: "#9a1c1c", y: "#ffe14a", Y: "#ffb030", w: "#fff8c0", o: "#ffe8a0", O: "#e0a040", e: "#1a1020" },
    baby: {
      down: {
        stand: ["..................", "..................", "..................", "..................", "..................", ".......y.y.y......", ".......YyYyY......", "......rrrrRR......", "......rerreR......", ".....YrrOORRY.....", ".....yRrwwrRy.....", "......yRrRRy......", ".......O..O.......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", ".......y.y.y......", ".......YyYyY......", "......rrrrRR......", "......rerreR......", ".....YrrOORRY.....", ".....yRrwwrRy.....", "......yRrRRy......", "..........O.......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", ".......y.y.y......", ".......YyYyY......", "......rrrrRR......", "......rerreR......", ".....YrrOORRY.....", ".....yRrwwrRy.....", "......yRrRRy......", ".......O..........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", ".......y.y.y......", ".......YyYyY......", "......rrrrRR......", "......rerreR......", ".....YrrOORRY.....", ".....yRrwwrRy.....", "......yRrRRy......", ".................."]
      },
      side: {
        stand: ["..................", "..................", "..................", "..................", "..................", ".........y.y......", ".........YyYy.....", "........rrrR......", "........rreRo.....", ".....y..rrrRO.....", ".....YyrrwwR......", "......yRRrRR......", ".........O.O......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", ".........y.y......", ".........YyYy.....", "........rrrR......", "........rreRo.....", ".....y..rrrRO.....", ".....YyrrwwR......", "......yRRrRR......", "...........O......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", ".........y.y......", ".........YyYy.....", "........rrrR......", "........rreRo.....", ".....y..rrrRO.....", ".....YyrrwwR......", "......yRRrRR......", ".........O........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", ".........y.y......", ".........YyYy.....", "........rrrR......", "........rreRo.....", ".....y..rrrRO.....", ".....YyrrwwR......", "......yRRrRR......", ".................."]
      },
      up: {
        stand: ["..................", "..................", "..................", "..................", "..................", ".......y.y.y......", ".......YyYyY......", "......rrrrRR......", "......rrrrrR......", ".....YrrRRRRY.....", ".....yRrrrrRy.....", "......yRrRRy......", ".......O..O.......", ".................."],
        walk1: ["..................", "..................", "..................", "..................", "..................", ".......y.y.y......", ".......YyYyY......", "......rrrrRR......", "......rrrrrR......", ".....YrrRRRRY.....", ".....yRrrrrRy.....", "......yRrRRy......", "..........O.......", ".................."],
        walk2: ["..................", "..................", "..................", "..................", "..................", ".......y.y.y......", ".......YyYyY......", "......rrrrRR......", "......rrrrrR......", ".....YrrRRRRY.....", ".....yRrrrrRy.....", "......yRrRRy......", ".......O..........", ".................."],
        sit: ["..................", "..................", "..................", "..................", "..................", "..................", ".......y.y.y......", ".......YyYyY......", "......rrrrRR......", "......rrrrrR......", ".....YrrRRRRY.....", ".....yRrrrrRy.....", "......yRrRRy......", ".................."]
      }
    },
    grown: {
      down: {
        stand: ["..................", "..................", ".......y.y.y......", ".......YyYyY......", "........YrY.......", "......rrrrRR......", "......reroeR......", "......rrOORR......", ".....YrwwwwRY.....", "....yYrwwwwRYy....", "....YyRrwwrRyY....", ".....y.RrRR.y.....", ".......O..O.......", ".................."],
        walk1: ["..................", "..................", ".......y.y.y......", ".......YyYyY......", "........YrY.......", "......rrrrRR......", "......reroeR......", "......rrOORR......", ".....YrwwwwRY.....", "....yYrwwwwRYy....", "....YyRrwwrRyY....", ".....y.RrRR.y.....", "..........O.......", ".................."],
        walk2: ["..................", "..................", ".......y.y.y......", ".......YyYyY......", "........YrY.......", "......rrrrRR......", "......reroeR......", "......rrOORR......", ".....YrwwwwRY.....", "....yYrwwwwRYy....", "....YyRrwwrRyY....", ".....y.RrRR.y.....", ".......O..........", ".................."],
        sit: ["..................", "..................", "..................", ".......y.y.y......", ".......YyYyY......", "........YrY.......", "......rrrrRR......", "......reroeR......", "......rrOORR......", ".....YrwwwwRY.....", "....yYrwwwwRYy....", "....YyRrwwrRyY....", ".....y.RrRR.y.....", ".................."]
      },
      side: {
        stand: ["..................", "..................", ".........y.y......", "........YyYy......", ".........YrY......", "........rrrR......", "........rreRo.....", "...y....rrrRoO....", "...Yy..rrwwR......", "...yYYrrwwwR......", "....yYYRrwwR......", ".....y.RRRR.......", "........O.O.......", ".................."],
        walk1: ["..................", "..................", ".........y.y......", "........YyYy......", ".........YrY......", "........rrrR......", "........rreRo.....", "...y....rrrRoO....", "...Yy..rrwwR......", "...yYYrrwwwR......", "....yYYRrwwR......", ".....y.RRRR.......", "..........O.......", ".................."],
        walk2: ["..................", "..................", ".........y.y......", "........YyYy......", ".........YrY......", "........rrrR......", "........rreRo.....", "...y....rrrRoO....", "...Yy..rrwwR......", "...yYYrrwwwR......", "....yYYRrwwR......", ".....y.RRRR.......", "........O.........", ".................."],
        sit: ["..................", "..................", "..................", ".........y.y......", "........YyYy......", ".........YrY......", "........rrrR......", "........rreRo.....", "...y....rrrRoO....", "...Yy..rrwwR......", "...yYYrrwwwR......", "....yYYRrwwR......", ".....y.RRRR.......", ".................."]
      },
      up: {
        stand: ["..................", "..................", ".......y.y.y......", ".......YyYyY......", "........YrY.......", "......rrrrRR......", "......rrrRrR......", "......rrRRRR......", ".....YrrrrrRY.....", "....yYrrrrrRYy....", "....YyRryYrRyY....", ".....y.RYRR.y.....", ".......O..O.......", ".................."],
        walk1: ["..................", "..................", ".......y.y.y......", ".......YyYyY......", "........YrY.......", "......rrrrRR......", "......rrrRrR......", "......rrRRRR......", ".....YrrrrrRY.....", "....yYrrrrrRYy....", "....YyRryYrRyY....", ".....y.RYRR.y.....", "..........O.......", ".................."],
        walk2: ["..................", "..................", ".......y.y.y......", ".......YyYyY......", "........YrY.......", "......rrrrRR......", "......rrrRrR......", "......rrRRRR......", ".....YrrrrrRY.....", "....yYrrrrrRYy....", "....YyRryYrRyY....", ".....y.RYRR.y.....", ".......O..........", ".................."],
        sit: ["..................", "..................", "..................", ".......y.y.y......", ".......YyYyY......", "........YrY.......", "......rrrrRR......", "......rrrRrR......", "......rrRRRR......", ".....YrrrrrRY.....", "....yYrrrrrRYy....", "....YyRryYrRyY....", ".....y.RYRR.y.....", ".................."]
      }
    }
  }
};

// js/game/pets.js
var DAY2 = 864e5;
var dayKey = (now) => new Date(Math.floor(now / DAY2) * DAY2).toISOString().slice(0, 10);
var newPets = () => ({ have: {}, with: null, tags: [], food: {}, patDay: null });
var mealsOf = (save) => Object.values(save.pets?.food || {}).reduce((a, b) => a + b, 0);
var bestMeal = (save) => T.pets.meals.find((m) => (save.pets?.food?.[m] || 0) > 0) || null;
function addMeals(s, meal, n) {
  s.pets.food[meal] = (s.pets.food[meal] || 0) + n;
}
function cleanPets(p) {
  const out = newPets();
  if (!p || typeof p !== "object") return out;
  for (const [id, x] of Object.entries(p.have || {})) {
    if (!PETS[id] || !x || typeof x !== "object") continue;
    out.have[id] = {
      tag: Object.hasOwn(T.pets.tags, x.tag) ? x.tag : null,
      fedAt: Number.isFinite(x.fedAt) && x.fedAt > 0 ? x.fedAt : 0,
      days: Number.isInteger(x.days) && x.days > 0 ? x.days : 0,
      last: typeof x.last === "string" && /^\d{4}-\d\d-\d\d$/.test(x.last) ? x.last : null,
      meal: T.pets.meals.includes(x.meal) ? x.meal : null
    };
  }
  out.with = out.have[p.with] ? p.with : null;
  out.tags = [...new Set((Array.isArray(p.tags) ? p.tags : []).filter((t) => Object.hasOwn(T.pets.tags, t)))];
  const food = Number.isInteger(p.food) ? { plain: p.food } : p.food && typeof p.food === "object" ? p.food : {};
  let room = T.pets.foodMost;
  for (const m of T.pets.meals) {
    const n = Number.isInteger(food[m]) ? Math.max(0, Math.min(room, food[m])) : 0;
    if (n) {
      out.food[m] = n;
      room -= n;
    }
  }
  out.patDay = typeof p.patDay === "string" && /^\d{4}-\d\d-\d\d$/.test(p.patDay) ? p.patDay : null;
  return out;
}
var EARNED_PETS = {
  // (one of the Treasure rarity: the Swift Boots, a treasure card of the mine's chests, are Epic)
  phoenix: { how: "Find a treasure.", done: (s) => CARD_IDS.some((id) => CARDS[id].rarity === "treasure" && s.index?.[id]) },
  slime: { how: "Shake trees, bushes and stones 1,000 times.", done: (s) => (s.counters?.shake || 0) >= 1e3 },
  dragon: { how: "Beat the Cave\u2019s fifth boss.", done: (s) => (s.progress?.cleared || 0) >= T.stage.areaSize * 5 }
};
function earnPets(s) {
  if (!s.pets) return [];
  const got = Object.keys(EARNED_PETS).filter((id) => !s.pets.have[id] && EARNED_PETS[id].done(s));
  for (const id of got) s.pets.have[id] = { tag: null, fedAt: 0, days: 0, last: null, meal: null };
  if (got.length && !s.pets.with) s.pets.with = got[0];
  return got;
}
var isFed = (save, id, now) => {
  const x = save.pets?.have?.[id];
  return !!x && x.fedAt > 0 && now - x.fedAt < T.pets.fedMs;
};
var isGrown = (save, id) => (save.pets?.have?.[id]?.days || 0) >= T.pets.growDays;
var following = (save) => save.pets?.with && save.pets.have[save.pets.with] ? save.pets.with : null;
function petPct(save, key, now) {
  const id = following(save);
  if (!id || !isFed(save, id, now)) return 0;
  const tag = save.pets.have[id].tag;
  return tag && T.pets.tags[tag] === key ? T.pets.bonus[isGrown(save, id) ? "grown" : "baby"] : 0;
}
var mayPat = (save, now) => !!following(save) && save.pets.patDay !== dayKey(now);
function giftOf(rng, meal = "plain") {
  const G2 = T.pets.gift[meal] || T.pets.gift.plain;
  const pick = (weights) => {
    const all = Object.entries(weights), total = all.reduce((n, [, w]) => n + w, 0);
    let roll = rng() * total;
    for (const [k, w] of all) {
      if (roll < w) return k;
      roll -= w;
    }
    return all[all.length - 1][0];
  };
  if (pick(G2.odds) === "pack") return { pack: pick(G2.packs) };
  const pool = CARD_IDS.filter((id) => CARDS[id].kind === "material" && CARDS[id].wild && G2.material.includes(CARDS[id].rarity) && !CARDS[id].run && !CARDS[id].made);
  return { material: pool[Math.floor(rng() * pool.length)] };
}
var fishFor = (save, recipe) => Object.keys(save.stacks || {}).filter((id) => CARDS[id]?.kind === "fish" && CARDS[id].rarity === T.pets.food[recipe].fish[0] && heldOf(save, id) > 0).sort((p, q) => heldOf(save, q) - heldOf(save, p) || (p < q ? -1 : 1));
function foodState(save, recipe, only = null) {
  const r = T.pets.food[recipe];
  const kinds = fishFor(save, recipe).filter((id) => !only || only.includes(id));
  const use = {};
  let left = r.fish[1], fishHave = 0;
  for (const id of kinds) {
    fishHave += heldOf(save, id);
    const k = Math.min(left, heldOf(save, id));
    if (k > 0) {
      use[id] = k;
      left -= k;
    }
  }
  const needs2 = Object.entries(r.needs).map(([id, need3]) => ({ id, need: need3, have: heldOf(save, id) }));
  for (const n of needs2) use[n.id] = (use[n.id] || 0) + n.need;
  return { fish: { rarity: r.fish[0], need: r.fish[1], have: fishHave }, needs: needs2, ok: fishHave >= r.fish[1] && needs2.every((n) => n.have >= n.need), use };
}
function petWord(save, now) {
  const id = following(save);
  if (!id) return null;
  const tag = save.pets.have[id].tag;
  return `${id}.${isGrown(save, id) ? "g" : "b"}.${isFed(save, id, now) ? "f" : "h"}${tag ? `.${tag}` : ""}`;
}

// js/game/giantrelics.js
var R2 = () => T.giantRelics;
var GIANT_RELICS = CARD_IDS.filter((id) => CARDS[id].kind === "treasure" && CARDS[id].source === "giant");
var CROWN = "giants_crown";
var isGiantRelic = (id) => GIANT_RELICS.includes(id);
var tradeRestMs = () => Math.max(0, R2().tradeDays || 0) * 864e5;
function tradeableAt(card) {
  return isGiantRelic(card?.id) && Number.isSafeInteger(card.traded) && card.traded > 0 ? card.traded + tradeRestMs() : 0;
}
function arrived(card, now) {
  return card && isGiantRelic(card.id) && Number.isSafeInteger(now) && now > 0 ? { ...card, traded: now } : card;
}
var heldIds = /* @__PURE__ */ new WeakMap();
function holds(save, id) {
  const cards2 = save?.cards;
  if (!cards2 || typeof cards2 !== "object") return false;
  let ids = heldIds.get(cards2);
  if (!ids) {
    ids = new Set(Object.values(cards2).map((c) => c?.id));
    heldIds.set(cards2, ids);
  }
  return ids.has(id);
}
function pickOdds() {
  const there = Object.entries(R2().pick).filter(([r, w]) => w > 0 && GIANT_RELICS.some((id) => CARDS[id].rarity === r));
  const all = there.reduce((a, [, w]) => a + w, 0);
  const out = {};
  for (const [r, w] of there) {
    const of = GIANT_RELICS.filter((id) => CARDS[id].rarity === r);
    for (const id of of) out[id] = w / all / of.length;
  }
  return out;
}
function relicChance(share, top) {
  if (!(share >= T.giant.minShare) || !GIANT_RELICS.length) return 0;
  if (top) return R2().top > 0 ? 1 / R2().top : 0;
  return share >= R2().from && R2().others > 0 ? 1 / R2().others : 0;
}
function rollRelic(seed, week, share, top) {
  const chance = relicChance(share, top);
  if (!(chance > 0)) return null;
  const rng = makeRng(hashSeed(seed, "giant-relic", week));
  if (rng.next() >= chance) return null;
  const odds = Object.entries(pickOdds());
  let roll = rng.next();
  for (const [id, p] of odds) {
    if (roll < p) return id;
    roll -= p;
  }
  return odds.at(-1)?.[0] || null;
}
var relicSum = (save, key) => GIANT_RELICS.reduce((a, id) => a + (holds(save, id) ? R2().bonus[id]?.[key] || 0 : 0), 0);
function giantPay(save, loot) {
  const pct = relicSum(save, "giantPayPct");
  return pct > 0 ? { ...loot, coins: Math.round(loot.coins * (100 + pct) / 100), dust: Math.round(loot.dust * (100 + pct) / 100) } : loot;
}
function relicPassives(save) {
  const n = (key) => relicSum(save, key);
  const name = (id) => CARDS[id]?.name || id;
  const out = [];
  if (n("slayPct") > 0) out.push({ name: name("giant_tooth"), mods: [{ mod: "dealPct", pct: n("slayPct"), when: "targetMoreHealth", told: true }] });
  if (n("endure") > 0) out.push({ name: name("moss_heart"), mods: [{ mod: "endure", once: true, of: hashSeed("moss", save.seed >>> 0, save.createdAt || 0) % 1e9 }] });
  if (n("shockPct") > 0) out.push({ name: name("earthshaker_club"), triggers: [{ on: "kill", effects: [{ op: "damage", to: "allEnemies", pct: n("shockPct"), chain: true }] }] });
  if (n("thornPct") > 0) out.push({ name: name("bramble_beard"), triggers: [{ on: "damaged", effects: [{ op: "damage", to: "attacker", pct: n("thornPct") }] }] });
  if (n("hornPct") > 0) out.push({ name: name("war_horn"), triggers: [{ on: "battleStart", once: true, effects: [{ op: "status", to: "allAllies", id: "boost", turns: R2().hornTurns || 2, power: n("hornPct") }] }] });
  if (n("quake") > 0) out.push({ name: name("quake_drum"), triggers: [{ on: "battleStart", once: true, effects: [{ op: "status", to: "randomEnemy", id: "stun", turns: 1 }] }] });
  return out;
}

// js/game/profile.js
function cleanName(raw) {
  if (typeof raw !== "string" || raw.length > 64) throw new Error("That name cannot be used.");
  const name = raw.normalize("NFC").replace(/\s+/g, " ").trim();
  const length = [...name].length;
  if (length < T.profile.nameMin) throw new Error(`A name needs at least ${T.profile.nameMin} characters.`);
  if (length > T.profile.nameMax) throw new Error(`A name can be ${T.profile.nameMax} characters at most.`);
  if (!/^[\p{L}\p{N}][\p{L}\p{N} _.'-]*$/u.test(name)) throw new Error("A name is made of letters, digits, spaces and . _ - ' and starts with a letter or a digit.");
  return name;
}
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
function readLook(look2) {
  if (typeof look2 !== "string" || look2.length > 160) return null;
  if (OLD_CLOAKS.includes(look2)) return { hair: "hood", hairc: "brown", skin: "light", top: "cream", pants: "grey", cape: look2, ...LATER, body: "normal" };
  const words = look2.split(".").map((w, i) => i === 1 && OLD_HAIR_COLOURS[w] || w);
  const body = [FIRST, BEFORE_JEWELS, KEYS].some((k) => words.length === k.length + 1) && words.at(-1) === "tall" && Object.hasOwn(BODIES, "tall") ? words.pop() : "normal";
  const keys = [FIRST, BEFORE_JEWELS, KEYS].find((k) => k.length === words.length) || KEYS;
  if (words.length !== keys.length || !keys.every((k, i) => PARTS[k].includes(words[i]))) return null;
  if (keys === KEYS && words[KEYS.indexOf("jewel")] === "none") return null;
  return { ...LATER, ...Object.fromEntries(keys.map((k, i) => [k, words[i]])), body };
}
var isLook = (look2) => readLook(look2) !== null;
var mayWear = (save, part, id) => part === "jewel" ? id === "none" || (save.stacks?.[id] || 0) > 0 : part === "hat" ? HAT_NEEDS[id] ? !needs(save, id) : save.closet.includes(id) : !SOLD_PARTS.includes(part) || kindOf(id) !== part || save.closet.includes(id);
var SOLD_PARTS = ["hair", "hairc", "cape", "top", "boots", "face", "neck", "back", "jewel"];
function jewelOf(save) {
  const id = readLook(save.profile?.look)?.jewel;
  return id && id !== "none" && (save.stacks?.[id] || 0) > 0 ? id : null;
}
var jewelPct = (save, key) => T.jeweler.wear[jewelOf(save)]?.[key] || 0;
var needs = (save, hat) => HAT_NEEDS[hat] && !Object.values(save.cards || {}).some((c) => c.id === HAT_NEEDS[hat]) ? HAT_NEEDS[hat] : null;
var needsSay = (hat) => `The ${HAT_NAMES[hat] || hat} is only for who holds the ${CARDS[HAT_NEEDS[hat]].name}, a treasure of the Lake.`;
function ownLook(save, look2) {
  const parts = readLook(look2);
  const plain2 = readLook(defaultProfile(save.seed).look);
  const off = SOLD_PARTS.filter((part) => !mayWear(save, part, parts[part]));
  if (!off.length) return look2;
  for (const part of off) parts[part] = part === "cape" ? "none" : plain2[part];
  return writeLook(parts);
}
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

// js/data/shake-spots.js
var SHAKE_SPOTS = {
  forest: {
    tree: [[441, 196, 442, 202], [474, 189, 474, 194], [527, 190, 526, 194], [592, 188, 590, 194], [613, 192, 614, 198], [643, 188, 642, 194], [684, 184, 678, 182], [703, 188, 702, 194], [736, 192, 730, 190], [761, 192, 762, 198], [803, 192, 802, 198], [861, 190, 862, 194], [401, 220, 402, 226], [422, 216, 422, 222], [450, 226, 450, 230], [488, 216, 486, 222], [552, 224, 546, 222], [582, 216, 582, 222], [635, 215, 634, 222], [692, 217, 690, 222], [718, 217, 718, 222], [761, 226, 762, 230], [779, 217, 778, 222], [913, 220, 914, 226], [972, 215, 974, 222], [998, 213, 998, 218], [1022, 216, 1022, 222], [386, 252, 386, 258], [398, 274, 398, 278], [417, 249, 418, 254], [426, 277, 426, 282], [467, 253, 466, 258], [502, 253, 502, 258], [551, 251, 550, 258], [583, 243, 590, 242], [618, 248, 618, 254], [645, 245, 646, 250], [669, 276, 670, 282], [675, 243, 682, 242], [718, 250, 718, 254], [737, 243, 730, 242], [765, 246, 766, 250], [865, 255, 858, 254], [894, 247, 894, 254], [921, 255, 914, 254], [933, 274, 934, 278], [973, 278, 974, 282], [1046, 254, 1046, 258], [1071, 251, 1070, 258], [1150, 274, 1150, 278], [292, 309, 290, 314], [325, 315, 318, 314], [357, 309, 358, 314], [443, 305, 442, 310], [464, 308, 458, 306], [517, 284, 518, 290], [547, 284, 546, 290], [681, 308, 682, 314], [700, 283, 694, 282], [749, 285, 750, 290], [783, 286, 782, 290], [791, 315, 790, 322], [809, 285, 810, 290], [988, 306, 986, 310], [1001, 284, 1002, 290], [1004, 303, 998, 302], [1077, 284, 1078, 290], [1109, 281, 1110, 286], [1135, 307, 1134, 314], [1170, 281, 1170, 286], [329, 344, 330, 350], [388, 338, 386, 342], [430, 341, 430, 346], [460, 345, 462, 350], [569, 346, 570, 350], [612, 337, 614, 342], [896, 336, 898, 342], [1003, 344, 1002, 350], [1033, 337, 1034, 342], [1144, 336, 1138, 334], [243, 394, 242, 398], [255, 365, 254, 370], [277, 395, 270, 394], [285, 365, 286, 370], [303, 398, 302, 402], [317, 374, 318, 378], [348, 363, 342, 362], [380, 368, 374, 366], [409, 363, 402, 362], [448, 374, 446, 378], [463, 364, 462, 370], [596, 395, 590, 394], [643, 367, 642, 374], [672, 375, 666, 374], [748, 399, 742, 398], [772, 363, 766, 362], [805, 363, 798, 362], [850, 398, 850, 402], [981, 371, 982, 378], [1061, 371, 1054, 370], [1189, 363, 1182, 362], [206, 427, 206, 434], [259, 423, 258, 430], [288, 426, 286, 430], [427, 403, 426, 410], [436, 429, 434, 434], [462, 405, 462, 410], [536, 429, 538, 434], [573, 403, 574, 410], [584, 424, 582, 430], [614, 435, 614, 442], [629, 406, 630, 410], [761, 423, 754, 422], [799, 431, 798, 438], [807, 400, 806, 406], [822, 429, 822, 434], [1025, 403, 1018, 402], [1066, 430, 1066, 434], [1098, 431, 1098, 438], [1108, 401, 1110, 406], [1123, 429, 1122, 434], [1166, 425, 1166, 430], [1195, 426, 1194, 430], [1216, 425, 1214, 430], [1251, 431, 1250, 438], [207, 465, 206, 470], [356, 458, 354, 462], [574, 466, 574, 470], [612, 455, 606, 454], [792, 461, 794, 466], [972, 460, 966, 458], [1085, 460, 1086, 466], [1110, 466, 1110, 470], [1152, 461, 1154, 466], [1172, 464, 1174, 470], [1201, 463, 1194, 462], [1273, 466, 1274, 470], [198, 487, 198, 494], [219, 518, 218, 522], [226, 487, 226, 494], [290, 483, 290, 490], [317, 491, 310, 490], [357, 493, 358, 498], [428, 514, 426, 518], [563, 483, 562, 490], [582, 494, 582, 498], [623, 486, 622, 490], [647, 493, 646, 498], [678, 484, 678, 490], [762, 483, 762, 490], [807, 485, 806, 490], [945, 491, 938, 490], [980, 494, 978, 498], [1061, 516, 1062, 522], [1105, 488, 1106, 494], [1149, 516, 1150, 522], [1182, 515, 1182, 522], [1286, 485, 1286, 490], [1302, 513, 1302, 518], [235, 554, 234, 558], [248, 520, 242, 518], [266, 551, 266, 558], [286, 556, 286, 562], [297, 522, 298, 526], [352, 544, 346, 542], [643, 554, 642, 558], [959, 521, 958, 526], [1006, 543, 1006, 550], [1029, 525, 1030, 530], [1164, 556, 1166, 562], [1220, 548, 1218, 554], [1284, 556, 1278, 558], [208, 585, 206, 590], [394, 583, 394, 590], [1060, 580, 1054, 582], [1147, 584, 1146, 590], [197, 616, 198, 622], [225, 604, 226, 610], [279, 638, 278, 642], [300, 633, 302, 638], [493, 608, 494, 614], [534, 614, 534, 618], [1016, 607, 1010, 606], [1032, 633, 1034, 638], [1036, 612, 1030, 614], [1056, 637, 1054, 642], [1168, 605, 1166, 610], [1170, 639, 1170, 646], [1315, 608, 1314, 614], [218, 645, 218, 650], [243, 642, 242, 646], [252, 664, 254, 670], [381, 666, 382, 670], [443, 663, 442, 670], [975, 674, 974, 678], [1093, 640, 1094, 646], [1108, 663, 1102, 662], [1159, 673, 1158, 678], [1222, 663, 1222, 670], [1235, 640, 1234, 646], [1245, 671, 1238, 670], [1286, 673, 1286, 678], [1305, 675, 1298, 674], [212, 696, 206, 694], [266, 702, 266, 706], [298, 704, 298, 710], [392, 696, 386, 694], [480, 700, 482, 706], [581, 701, 582, 706], [972, 698, 970, 702], [1178, 694, 1178, 698], [1235, 700, 1234, 706], [1257, 697, 1258, 702], [1300, 699, 1294, 698], [1319, 694, 1318, 698], [206, 725, 206, 730], [209, 755, 202, 754], [226, 723, 226, 730], [319, 727, 318, 734], [332, 756, 326, 754], [940, 759, 934, 758], [1012, 727, 1006, 726], [1033, 732, 1034, 738], [1097, 732, 1098, 738], [1164, 723, 1158, 722], [1280, 735, 1274, 734], [189, 764, 190, 770], [236, 764, 234, 770], [238, 787, 238, 794], [296, 791, 290, 790], [297, 762, 298, 766], [411, 789, 410, 794], [441, 795, 442, 802], [474, 792, 474, 798], [519, 760, 518, 766], [528, 790, 526, 794], [545, 766, 546, 770], [555, 788, 554, 794], [948, 788, 942, 786], [997, 763, 990, 762], [1002, 789, 1002, 794], [1138, 763, 1138, 770], [1193, 785, 1194, 790], [1227, 789, 1226, 794], [1242, 787, 1242, 794], [1308, 795, 1306, 802], [483, 817, 482, 822], [521, 823, 514, 822], [550, 825, 550, 830], [570, 824, 570, 830], [613, 819, 606, 818], [871, 826, 870, 830], [906, 823, 906, 830], [942, 815, 942, 822], [958, 823, 958, 830], [1052, 823, 1046, 822], [1296, 816, 1294, 822], [206, 850, 206, 854], [221, 844, 222, 850], [255, 854, 254, 858], [337, 873, 338, 878], [549, 877, 550, 882], [617, 855, 610, 854], [656, 873, 658, 878], [866, 850, 866, 854], [887, 856, 886, 862], [1082, 874, 1082, 878], [1099, 844, 1098, 850], [1126, 843, 1126, 850], [1180, 878, 1182, 882], [1205, 873, 1206, 878], [1219, 852, 1218, 858], [1249, 844, 1250, 850], [191, 881, 190, 886], [206, 912, 206, 918], [221, 883, 214, 882], [232, 915, 226, 914], [294, 913, 294, 918], [312, 885, 310, 890], [538, 903, 538, 910], [561, 915, 554, 914], [609, 884, 610, 890], [684, 915, 678, 914], [701, 882, 702, 886], [777, 883, 770, 882], [1048, 903, 1042, 902], [1078, 903, 1078, 910], [1107, 911, 1106, 918], [1122, 906, 1122, 910], [1142, 881, 1142, 886], [1187, 906, 1186, 910], [1212, 906, 1210, 910], [1231, 885, 1230, 890], [1257, 880, 1258, 886], [1258, 915, 1258, 922], [1272, 905, 1270, 910], [1286, 883, 1286, 890], [211, 937, 210, 942], [242, 934, 242, 938], [273, 941, 274, 946], [312, 937, 310, 942], [449, 945, 450, 950], [723, 945, 722, 950], [814, 945, 814, 950], [875, 938, 874, 942], [1002, 936, 1002, 942], [1243, 934, 1242, 938], [1270, 943, 1270, 950], [253, 970, 254, 974], [272, 997, 270, 1002], [288, 964, 282, 962], [313, 964, 314, 970], [382, 976, 382, 982], [417, 976, 418, 982], [440, 971, 434, 970], [534, 971, 534, 978], [581, 994, 582, 998], [671, 970, 670, 974], [718, 972, 718, 978], [803, 967, 802, 974], [854, 964, 854, 970], [872, 997, 874, 1002], [961, 997, 962, 1002], [973, 969, 974, 974], [1032, 996, 1026, 994], [1142, 996, 1142, 1002], [1254, 973, 1254, 978], [1272, 966, 1270, 970], [242, 1004, 242, 1010], [297, 1034, 298, 1038], [416, 1002, 418, 1006], [499, 1024, 498, 1030], [552, 1003, 546, 1002], [565, 1036, 566, 1042], [597, 1003, 598, 1010], [665, 1005, 666, 1010], [709, 1023, 702, 1022], [840, 1003, 834, 1002], [886, 1036, 886, 1042], [914, 1031, 914, 1038], [1065, 1023, 1058, 1022], [1084, 1e3, 1082, 1006], [1104, 1023, 1098, 1022], [1173, 1003, 1166, 1002], [1195, 1027, 1194, 1034], [1214, 1031, 1214, 1038], [1227, 1006, 1226, 1010], [274, 1060, 274, 1066], [337, 1066, 338, 1070], [450, 1056, 450, 1062], [546, 1058, 546, 1062], [872, 1054, 874, 1058], [904, 1053, 902, 1058], [1092, 1053, 1094, 1058], [1121, 1062, 1122, 1066], [1145, 1055, 1146, 1062], [1200, 1053, 1202, 1058], [351, 1096, 350, 1102], [400, 1117, 398, 1122], [401, 1095, 402, 1102], [446, 1095, 446, 1102], [450, 1118, 450, 1122], [474, 1095, 474, 1102], [478, 1118, 478, 1122], [531, 1085, 530, 1090], [566, 1113, 566, 1118], [856, 1093, 854, 1098], [904, 1116, 902, 1122], [984, 1084, 978, 1082], [1e3, 1118, 998, 1122], [1046, 1113, 1046, 1118], [1075, 1093, 1074, 1098], [1077, 1117, 1078, 1122], [1106, 1094, 1106, 1098], [1157, 1086, 1158, 1090], [518, 1121, 518, 1126], [536, 1125, 538, 1130], [560, 1149, 558, 1154], [967, 1126, 966, 1130]],
    bush: [[674, 324, 674, 330], [812, 324, 814, 330], [926, 354, 926, 358], [512, 384, 510, 390], [602, 378, 602, 382], [680, 360, 682, 366], [692, 390, 694, 394], [872, 378, 874, 382], [482, 408, 482, 414], [542, 402, 542, 406], [734, 414, 734, 418], [956, 408, 954, 414], [410, 474, 410, 478], [1016, 462, 1014, 466], [1058, 444, 1058, 450], [386, 510, 386, 514], [440, 492, 442, 498], [650, 510, 650, 514], [704, 486, 702, 490], [788, 486, 790, 490], [866, 516, 866, 522], [1046, 498, 1046, 502], [626, 558, 626, 562], [716, 528, 714, 534], [788, 522, 790, 526], [830, 540, 830, 546], [1064, 528, 1062, 534], [530, 570, 530, 574], [560, 576, 558, 582], [872, 570, 874, 574], [968, 570, 966, 574], [1004, 594, 1002, 598], [1070, 564, 1070, 570], [1100, 588, 1098, 594], [1130, 582, 1130, 586], [344, 612, 342, 618], [518, 600, 518, 606], [896, 600, 898, 606], [944, 624, 946, 630], [1106, 618, 1106, 622], [1148, 624, 1146, 630], [344, 648, 342, 654], [374, 642, 374, 646], [536, 642, 538, 646], [1112, 678, 1110, 682], [344, 684, 342, 690], [536, 684, 538, 690], [1148, 690, 1146, 694], [350, 738, 350, 742], [578, 720, 578, 726], [1136, 726, 1138, 730], [614, 768, 614, 774], [1076, 798, 1078, 802], [1094, 768, 1094, 774], [386, 834, 386, 838], [854, 822, 854, 826], [884, 810, 882, 814], [680, 840, 682, 846], [728, 858, 730, 862], [764, 870, 766, 874], [824, 840, 822, 846], [1082, 852, 1082, 858], [428, 882, 426, 886], [470, 882, 470, 886], [470, 918, 470, 922], [524, 918, 522, 922], [1058, 888, 1058, 894], [518, 954, 518, 958], [554, 930, 554, 934], [590, 954, 590, 958], [896, 948, 894, 954], [920, 936, 918, 942], [554, 972, 554, 978], [650, 972, 650, 978], [698, 978, 698, 982], [728, 960, 726, 966], [758, 984, 758, 990], [902, 984, 902, 990], [950, 972, 950, 978], [686, 1014, 686, 1018], [782, 1014, 782, 1018]],
    rock: [[722, 354, 722, 358], [848, 336, 846, 342], [560, 360, 566, 358], [734, 384, 734, 390], [914, 390, 914, 394], [956, 366, 958, 370], [452, 426, 450, 430], [518, 426, 518, 430], [992, 432, 986, 434], [1034, 420, 1034, 426], [458, 468, 458, 474], [488, 450, 490, 454], [704, 456, 706, 462], [746, 462, 746, 466], [1076, 474, 1078, 478], [842, 504, 842, 510], [584, 552, 590, 554], [614, 528, 614, 534], [662, 534, 662, 538], [752, 528, 758, 526], [896, 546, 894, 550], [1022, 552, 1022, 558], [1118, 522, 1118, 526], [1130, 552, 1130, 558], [356, 576, 362, 578], [416, 564, 414, 570], [926, 576, 926, 582], [980, 606, 978, 610], [542, 714, 542, 718], [566, 684, 566, 690], [920, 690, 918, 694], [950, 714, 950, 718], [1106, 714, 1106, 718], [386, 732, 386, 738], [554, 744, 554, 750], [890, 750, 890, 754], [938, 738, 938, 742], [362, 786, 362, 790], [572, 780, 566, 778], [902, 786, 902, 790], [422, 822, 422, 826], [596, 804, 594, 810], [638, 828, 638, 834], [776, 816, 782, 814], [1112, 816, 1114, 822], [788, 846, 790, 850], [446, 906, 446, 910], [770, 900, 770, 906], [968, 918, 966, 922], [1022, 918, 1022, 922], [488, 942, 490, 946], [764, 948, 766, 954], [974, 954, 974, 958], [626, 960, 626, 966], [872, 960, 878, 958], [626, 1002, 626, 1006]]
  },
  lake: {
    tree: [[190, 306, 190, 310], [500, 304, 502, 310], [180, 358, 178, 362], [224, 344, 226, 350], [466, 340, 466, 346], [510, 356, 510, 362], [254, 370, 254, 374], [436, 370, 434, 374]],
    bush: [[247, 306, 238, 310], [482, 300, 482, 306], [267, 346, 266, 350], [427, 348, 426, 354], [307, 368, 306, 374]],
    rock: [[214, 252, 206, 258], [272, 265, 274, 270], [412, 267, 410, 274], [474, 250, 478, 258]]
  },
  river: {
    tree: [[146, 96, 146, 102], [484, 88, 482, 94], [577, 84, 578, 90], [601, 87, 602, 90], [646, 86, 646, 90], [685, 107, 686, 110], [131, 143, 130, 146], [193, 130, 194, 134], [493, 130, 494, 134], [512, 135, 510, 138], [139, 198, 138, 202], [146, 165, 146, 170], [445, 177, 446, 182], [471, 184, 470, 190], [482, 175, 482, 178], [502, 160, 502, 166], [515, 178, 514, 182], [130, 235, 130, 238], [459, 205, 458, 210], [494, 229, 494, 234], [496, 206, 494, 210], [511, 223, 510, 226], [523, 201, 522, 206], [527, 226, 526, 230], [607, 204, 606, 210], [622, 232, 622, 238], [632, 202, 634, 206], [643, 228, 642, 234], [664, 207, 662, 210], [670, 226, 670, 230], [680, 208, 682, 214], [700, 205, 702, 210], [127, 266, 126, 270], [446, 278, 446, 282], [458, 248, 458, 254], [479, 253, 478, 258], [492, 256, 494, 262], [517, 273, 518, 278], [523, 248, 522, 254], [599, 278, 598, 282], [631, 255, 630, 258], [649, 276, 650, 282], [662, 254, 662, 258], [689, 273, 690, 278], [150, 309, 150, 314], [171, 291, 170, 294], [425, 297, 426, 302], [473, 296, 474, 302], [501, 298, 502, 302], [588, 296, 590, 302], [619, 302, 618, 306], [632, 296, 634, 302], [655, 304, 654, 310], [672, 280, 674, 286], [675, 319, 674, 322], [679, 298, 678, 302], [127, 327, 126, 330], [150, 349, 150, 354], [263, 357, 262, 362], [446, 322, 446, 326], [473, 346, 474, 350], [481, 324, 482, 330], [511, 324, 510, 330], [595, 343, 594, 346], [611, 348, 610, 354], [651, 327, 650, 330], [679, 348, 678, 354], [705, 351, 706, 354], [142, 383, 142, 386], [481, 369, 482, 374], [495, 394, 494, 398], [505, 370, 506, 374], [673, 374, 674, 378], [699, 397, 698, 402], [128, 408, 126, 414], [145, 431, 146, 434], [161, 405, 162, 410], [211, 408, 210, 414], [137, 456, 138, 462], [506, 471, 506, 474], [529, 465, 530, 470], [577, 468, 578, 474], [593, 445, 594, 450], [608, 467, 606, 470], [615, 445, 614, 450], [624, 469, 626, 474], [650, 468, 650, 474], [664, 444, 662, 450], [683, 444, 682, 450], [691, 470, 690, 474], [699, 444, 698, 450], [135, 494, 134, 498], [174, 518, 174, 522], [291, 511, 290, 514], [455, 492, 454, 498], [460, 515, 462, 518], [522, 487, 522, 490], [532, 516, 530, 522], [542, 491, 542, 494], [562, 512, 562, 518], [586, 519, 586, 522], [613, 496, 614, 502], [653, 487, 654, 490], [671, 517, 670, 522], [676, 493, 674, 498], [693, 511, 694, 514], [145, 535, 146, 538], [475, 544, 474, 550], [526, 539, 526, 542], [542, 541, 542, 546], [568, 540, 570, 546], [632, 536, 630, 542], [686, 537, 686, 542], [135, 585, 134, 590], [211, 560, 210, 566], [302, 590, 302, 594], [459, 566, 458, 570], [459, 584, 458, 590], [476, 591, 474, 594], [574, 563, 574, 566], [599, 562, 598, 566], [618, 588, 618, 594], [639, 590, 638, 594], [652, 565, 654, 570], [660, 589, 662, 594], [667, 564, 666, 570], [690, 564, 690, 570], [146, 610, 146, 614], [271, 626, 270, 630], [488, 610, 490, 614], [578, 614, 578, 618], [618, 637, 618, 642], [632, 613, 630, 618], [636, 632, 638, 638], [642, 610, 642, 614], [654, 637, 654, 642], [668, 615, 666, 618], [687, 636, 686, 642], [144, 646, 142, 650], [187, 667, 186, 670], [317, 655, 318, 658], [605, 660, 606, 666], [669, 659, 670, 662], [696, 659, 694, 662], [147, 701, 146, 706], [471, 708, 470, 714], [488, 704, 490, 710], [528, 703, 530, 706], [584, 712, 586, 718], [638, 687, 638, 690], [701, 684, 702, 690], [151, 732, 150, 738], [164, 755, 162, 758], [354, 759, 354, 762], [459, 729, 458, 734], [476, 731, 478, 734], [489, 755, 490, 758], [505, 729, 506, 734], [533, 758, 534, 762], [546, 729, 546, 734], [561, 734, 562, 738], [584, 733, 586, 738], [132, 762, 134, 766], [303, 787, 302, 790], [455, 782, 454, 786], [494, 782, 494, 786], [520, 781, 518, 786], [546, 780, 546, 786], [608, 781, 606, 786], [663, 783, 662, 786], [699, 784, 698, 790]],
    bush: [[675, 122, 674, 126], [186, 188, 186, 194], [519, 160, 518, 166], [648, 196, 646, 202], [673, 179, 674, 182], [177, 239, 178, 242], [217, 298, 218, 302], [566, 284, 566, 290], [643, 356, 642, 362], [333, 383, 334, 386], [179, 466, 178, 470], [338, 502, 338, 506], [245, 520, 246, 526], [158, 575, 158, 578], [208, 621, 206, 626], [544, 613, 542, 618], [195, 716, 194, 722], [264, 718, 262, 722], [340, 710, 338, 714]],
    rock: [[438, 392, 438, 398], [358, 502, 358, 506], [438, 502, 438, 506], [354, 632, 342, 634]]
  },
  outpost: {
    tree: [[210, 104, 210, 110], [356, 106, 358, 110], [360, 148, 358, 154], [208, 164, 210, 170], [207, 238, 206, 242], [357, 224, 358, 230]],
    bush: [[329, 100, 330, 106], [232, 147, 230, 150], [321, 174, 322, 178], [231, 224, 230, 230]]
  },
  plaza: {
    tree: [[474, 79, 474, 86], [459, 93, 458, 98], [496, 85, 494, 90], [508, 96, 510, 102], [237, 162, 238, 166], [443, 162, 442, 166], [237, 274, 238, 278], [443, 274, 442, 278], [170, 416, 170, 422], [198, 425, 198, 430], [226, 425, 226, 430], [454, 425, 446, 426], [482, 425, 482, 430], [510, 416, 514, 422]]
  },
  mountains: {
    tree: [[510, 179, 502, 178], [44, 222, 50, 226], [507, 200, 498, 202], [40, 242, 46, 246], [51, 242, 50, 246], [93, 279, 94, 286], [514, 253, 502, 254], [30, 300, 42, 302], [505, 310, 494, 310], [44, 340, 50, 346], [401, 332, 402, 338], [505, 335, 498, 342], [505, 354, 498, 358], [117, 398, 118, 390], [143, 399, 142, 390], [166, 398, 166, 390], [225, 397, 222, 390], [248, 388, 246, 382], [388, 388, 378, 386], [405, 389, 402, 382], [427, 386, 438, 386], [456, 386, 446, 386], [459, 396, 466, 386], [502, 373, 494, 374], [510, 367, 498, 366], [133, 400, 134, 390]],
    bush: [[105, 245, 106, 250], [273, 252, 274, 258], [278, 276, 278, 282], [299, 265, 298, 270], [231, 346, 230, 350], [471, 341, 470, 346], [88, 368, 90, 374], [101, 373, 102, 378]],
    rock: [[141, 180, 142, 186], [422, 170, 422, 174], [371, 318, 370, 322], [412, 316, 410, 322], [128, 330, 130, 334], [153, 336, 150, 342]]
  }
};

// js/data/firefly-spots.js
var FIREFLY_SPOTS = {
  plaza: [
    [479, 92, 479, 92],
    [247, 172, 247, 172],
    [453, 172, 453, 172],
    [441, 420, 441, 420],
    [184, 416, 184, 416],
    [520, 85, 520, 85],
    [247, 284, 247, 284],
    [442, 110, 442, 110],
    [453, 284, 453, 284],
    [542, 416, 542, 416]
  ]
};

// js/game/forage.js
var F = () => T.forage;
var SHAKE_KINDS = ["tree", "bush", "rock"];
var NIGHT_KINDS = ["firefly"];
var SPOTS = Object.fromEntries([.../* @__PURE__ */ new Set([...Object.keys(SHAKE_SPOTS), ...Object.keys(FIREFLY_SPOTS)])].map((scene) => [scene, { ...SHAKE_SPOTS[scene], ...FIREFLY_SPOTS[scene] ? { firefly: FIREFLY_SPOTS[scene] } : {} }]));
var slotsOf = (scene, kind) => (kind === "firefly" ? T.night.life?.fireflies.slots[scene] : F().slots[scene]?.[kind]) || 0;
var TIERS = ["junk", "uncommon", "rare", "epic"];
var POOLS = Object.fromEntries(["rock", "tree", "bush", "water", "river"].map((source) => [
  source,
  Object.fromEntries(TIERS.map((tier) => [tier, CARD_IDS.filter((id) => CARDS[id].kind === "material" && CARDS[id].source === source && CARDS[id].rarity === tier)]))
]));
var TREASURES_OF = Object.fromEntries(["rock", "tree", "bush", "water", "river"].map((source) => [
  source,
  CARD_IDS.filter((id) => CARDS[id].kind === "treasure" && CARDS[id].source === source)
]));
var SHAKE_SCENES = [.../* @__PURE__ */ new Set([...Object.keys(F().slots), ...Object.keys(T.night.life?.fireflies.slots || {})])];
var shakeSlots = (scene, kind) => Math.min(SPOTS[scene]?.[kind]?.length || 0, slotsOf(scene, kind));
var ALL_SLOTS = SHAKE_SCENES.flatMap((scene) => [...SHAKE_KINDS, ...NIGHT_KINDS].flatMap((kind) => Array.from({ length: shakeSlots(scene, kind) }, (_, slot) => ({ scene, kind, slot }))));
var shakeKey = (scene, kind, slot) => `${scene}.${kind}.${slot}`;
function shakeAt(scene, kind, slot, gen) {
  const n = shakeSlots(scene, kind);
  if (!Number.isInteger(slot) || slot < 0 || slot >= n || !Number.isInteger(gen) || gen < 0) return null;
  const mine = SPOTS[scene][kind].map((at2, spot) => ({ at: at2, spot })).filter((_, i) => i % n === slot);
  const half = mine.filter((_, i) => i % 2 === gen % 2);
  const from = half.length ? half : mine;
  const pick = from[makeRng(hashSeed("shake", scene, kind, slot, gen)).int(from.length)];
  return { scene, kind, slot, gen, spot: pick.spot, at: pick.at.slice(0, 2), stand: pick.at.slice(2, 4), ...NIGHT_KINDS.includes(kind) ? { night: true } : {} };
}
function respawnFor(online) {
  const n = Math.max(1, Math.floor(online) || 1);
  return Math.max(F().respawnMinMs, Math.round(F().respawnMs / Math.sqrt(n) / 6e4) * 6e4);
}
var poolOf = (kind) => kind === "tree" ? "tree" : kind === "bush" || kind === "firefly" ? "bush" : "rock";
function rollTier(rng, odds, more = 1) {
  let roll = rng.next() * 100;
  for (const tier of [...TIERS].reverse()) {
    const pct = (odds[tier] || 0) * (tier === "junk" ? 1 : more);
    if (roll < pct) return tier;
    roll -= pct;
  }
  return null;
}
function rollShake(seed, key, gen, kind, more = 1) {
  const source = poolOf(kind);
  const luck3 = makeRng(hashSeed(seed, "shake-treasure", key, gen));
  if (TREASURES_OF[source].length && luck3.next() * F().treasureIn < 1) return { id: luck3.pick(TREASURES_OF[source]), tier: "treasure" };
  const rng = makeRng(hashSeed(seed, "shake", key, gen));
  const tier = rollTier(rng, kind === "firefly" ? T.night.life.fireflies.odds : F().odds, more);
  if (!tier || !POOLS[source][tier].length) return null;
  return { id: rng.pick(POOLS[source][tier]), tier };
}
function rollWater(rng, pool = "water") {
  const tier = rollTier(rng, F().water) || "junk";
  return rng.pick(POOLS[pool][tier].length ? POOLS[pool][tier] : POOLS[pool].junk);
}
function crackGeode(seed, no, odds = F().geode, key = "geode") {
  const rng = makeRng(hashSeed(seed, key, no));
  const kinds = ["gem", "uncommon", "junk"];
  const kind = kinds[rng.weighted(kinds.map((k) => odds[k] || 0))];
  if (kind === "gem") return { id: rng.pick(F().gems), gem: true };
  return { id: rng.pick(POOLS.rock[kind]), gem: false };
}
function geodeCutOf(id) {
  const cut = T.mining?.geodeCut;
  if (!cut) return null;
  if (id === "geode") return { id, coins: cut.coins, odds: F().geode, counter: "geode" };
  if (id === "small_geode" && cut.small_geode) return { id, coins: cut.small_geode.coins, odds: cut.small_geode.odds, counter: "smallGeode" };
  return null;
}

// js/data/river-spots.js
var RIVER_SPOTS = { "runs": [[403, 124], [380, 350], [394, 538], [380, 644], [400, 732], [405, 804]], "digs": [[654, 106], [466, 454], [542, 290], [546, 118], [562, 394], [570, 222], [626, 162], [514, 422]] };

// js/data/gift-spots.js
var GIFT_SPOTS = {
  outpost: [[234, 102], [254, 90], [278, 94], [282, 114], [302, 114], [250, 126], [254, 146], [274, 150], [302, 154], [334, 150], [306, 174], [306, 190], [274, 222], [294, 218]],
  plaza: [[114, 66], [534, 50], [570, 54], [594, 66], [66, 86], [98, 94], [134, 106], [150, 82], [346, 110], [122, 150], [538, 126], [566, 126], [70, 194], [102, 174], [230, 190], [574, 170], [618, 178], [78, 238], [142, 202], [578, 218], [150, 270], [306, 258], [334, 258], [602, 242], [74, 314], [142, 298], [302, 306], [366, 294], [430, 290], [534, 294], [558, 318], [82, 354], [114, 338], [150, 334], [262, 338], [350, 334], [106, 382], [442, 362], [546, 374], [586, 374]],
  forest: [[242, 218], [362, 234], [530, 218], [818, 206], [962, 238], [1086, 202], [194, 242], [274, 258], [894, 266], [1030, 266], [1194, 258], [406, 282], [574, 302], [858, 314], [1194, 306], [194, 334], [502, 322], [546, 338], [598, 346], [666, 334], [970, 330], [1022, 358], [1130, 346], [1270, 342], [210, 382], [926, 366], [978, 382], [1226, 374], [402, 430], [510, 402], [950, 434], [266, 442], [318, 446], [458, 450], [538, 450], [734, 446], [862, 446], [1022, 442], [382, 490], [498, 518], [602, 506], [670, 494], [730, 506], [850, 490], [906, 498], [982, 506], [1270, 498], [358, 558], [414, 534], [774, 558], [874, 530], [1098, 538], [498, 562], [558, 598], [698, 590], [930, 586], [978, 578], [1090, 598], [1202, 574], [1310, 562], [362, 606], [502, 626], [794, 622], [838, 634], [874, 602], [958, 634], [1310, 622], [314, 654], [554, 642], [646, 650], [814, 674], [870, 678], [1206, 678], [254, 714], [366, 694], [410, 718], [558, 710], [650, 714], [966, 710], [1002, 682], [1062, 710], [1130, 702], [498, 750], [686, 746], [790, 738], [838, 722], [1186, 734], [210, 766], [270, 778], [346, 778], [726, 786], [854, 774], [978, 794], [1102, 778], [1214, 798], [174, 830], [366, 822], [446, 814], [726, 838], [1054, 838], [1314, 826], [278, 854], [574, 846], [754, 878], [802, 842], [186, 902], [354, 898], [450, 886], [494, 886], [886, 894], [962, 898], [1142, 898], [362, 946], [586, 930], [698, 938], [774, 922], [846, 922], [1114, 942], [294, 974], [338, 994], [446, 982], [622, 986], [802, 978], [918, 982], [1006, 966], [222, 1018], [618, 1034], [662, 1026], [742, 1006], [974, 1022], [1234, 1022], [506, 1050], [574, 1054], [710, 1058], [770, 1078], [826, 1050], [1214, 1062], [318, 1082], [374, 1098], [690, 1110], [830, 1114], [962, 1086], [1202, 1106], [358, 1150], [534, 1134], [638, 1142], [710, 1150], [774, 1158], [1006, 1138], [1138, 1146]],
  lake: [[194, 106], [222, 98], [458, 102], [490, 102], [502, 126], [302, 162], [378, 162], [342, 210], [202, 262], [250, 274], [342, 250], [498, 254], [178, 314], [230, 294], [274, 290], [322, 298], [350, 282], [354, 314], [478, 282], [486, 318], [206, 354], [318, 346], [458, 358], [182, 366], [230, 366], [382, 370], [410, 362], [494, 366]],
  river: [[174, 118], [226, 110], [294, 82], [326, 102], [550, 102], [190, 158], [222, 142], [306, 170], [342, 178], [158, 234], [170, 202], [434, 210], [578, 222], [214, 314], [554, 358], [438, 442], [482, 450], [166, 482], [234, 502], [266, 514], [306, 522], [350, 530], [174, 594], [206, 574], [262, 582], [422, 594], [146, 654], [230, 646], [266, 670], [610, 674], [202, 698], [246, 718], [338, 690], [250, 754], [290, 734], [638, 762]],
  mountains: [[126, 198], [174, 174], [214, 162], [430, 190], [470, 186], [90, 226], [238, 202], [314, 238], [366, 226], [430, 218], [62, 258], [126, 266], [246, 242], [246, 270], [306, 274], [430, 250], [94, 298], [158, 302], [270, 306], [294, 318], [370, 282], [466, 310], [70, 326], [306, 382]]
};

// js/data/townbuilt.js
var TOWN_BUILT = {
  townhall: { "scene": "plaza", "name": "Town hall", "sprite": "built-townhall", "at": [284, 2], "size": [119, 99], "base": 96, "block": [284, 62, 398, 96], "cover": [284, 2, 402, 100], "place": "townhall", "spot": [341, 110], "face": "up", "label": [341, 8], "to": "townhall", "takes": "town" },
  clocktower: { "scene": "plaza", "name": "Clock tower", "sprite": "built-clocktower", "at": [85, 306], "size": [35, 79], "base": 380, "block": [85, 346, 115, 380], "cover": [85, 306, 119, 384] },
  garden: { "scene": "plaza", "name": "Flower garden", "sprite": "built-garden", "at": [554, 328], "size": [53, 57], "base": 380, "block": [554, 346, 601, 380], "cover": [554, 328, 606, 384] }
};

// js/game/townbuilt.js
var BUILT = /* @__PURE__ */ new Set();
var PICK = null;
var BEGUN = [];
var builtTown = (id) => featureOn("buildings") && BUILT.has(id);
var builtList = () => [...BUILT].sort();
var isBuilding = (id) => typeof id === "string" && T.town.projects.some((p) => p.id === id);
function setBuilt(ids) {
  const next = new Set((Array.isArray(ids) ? ids : []).filter(isBuilding));
  if (next.size === BUILT.size && [...next].every((id) => BUILT.has(id))) return false;
  BUILT.clear();
  for (const id of next) BUILT.add(id);
  return true;
}
function setTownPick(id) {
  const next = isBuilding(id) ? id : null;
  if (next === PICK) return false;
  PICK = next;
  return true;
}
var townPick = () => PICK;
function setTownBegun(ids) {
  const next = [...new Set((Array.isArray(ids) ? ids : []).filter(isBuilding))].sort();
  if (next.join() === BEGUN.join()) return false;
  BEGUN = next;
  return true;
}
var townBegun = () => BEGUN;
var underBuilt = (scene, [x, y]) => Object.entries(TOWN_BUILT).some(([id, b]) => b.scene === scene && builtTown(id) && x >= b.cover[0] && x <= b.cover[2] && y >= b.cover[1] && y <= b.cover[3]);

// js/game/event.js
function eventAt(now) {
  const span = seasonSpan(now);
  return span && T.event[span.season] ? { ...T.event[span.season], ...span } : null;
}
var GIFT_SCENES = Object.keys(GIFT_SPOTS);
var slotsOf2 = (event2, scene) => event2 && GIFT_SPOTS[scene] ? event2.gifts.slots[scene] || 0 : 0;
var giftKey = (scene, slot) => `${scene}.${slot}`;
function giftAt(event2, scene, slot, gen) {
  const n = slotsOf2(event2, scene);
  if (!Number.isInteger(slot) || slot < 0 || slot >= n || !Number.isInteger(gen) || gen < 0) return null;
  const mine = GIFT_SPOTS[scene].filter((_, i) => i % n === slot);
  const half = mine.filter((_, i) => i % 2 === gen % 2);
  const near2 = half.length ? half : mine;
  const clear = near2.filter((p) => !underBuilt(scene, p));
  const from = clear.length ? clear : near2;
  const rng = makeRng(hashSeed("gift", event2.id, scene, slot, gen));
  const at2 = from[rng.int(from.length)];
  const [lo, hi] = event2.gifts.flakes;
  return { scene, slot, gen, at: [...at2], flakes: lo + rng.int(hi - lo + 1), look: rng.int(4) };
}
var shopItem = (event2, id) => event2 && event2.shop.find((x) => x.id === id) || null;
function dealOf(event2, dateKey) {
  if (!event2) return null;
  return event2.shop[makeRng(hashSeed("deal", event2.id, dateKey)).int(event2.shop.length)].id;
}
function priceOf(event2, item, dateKey) {
  return dealOf(event2, dateKey) === item.id ? Math.ceil(item.price * event2.dealPct / 100) : item.price;
}
function weekOf(now) {
  const d = new Date(now);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - (d.getUTCDay() + 6) % 7)).toISOString().slice(0, 10);
}
function stockLeft(save, event2, item, now) {
  if (item.limit == null) return Infinity;
  const rec = save.event;
  const bought = rec?.id === event2.id && rec.week === weekOf(now) ? rec.bought[item.id] || 0 : 0;
  return Math.max(0, item.limit - bought);
}
var BOOSTS = Object.keys(T.items).filter((id) => T.items[id].ms);
var boostOn = (save, id, now) => Boolean(save.boosts?.[id] && save.boosts[id].until > now);
function boostShare(save, id, from, to) {
  const b = save.boosts?.[id];
  if (!b) return 0;
  if (to <= from) return b.from <= to && b.until > to ? 1 : 0;
  const overlap = Math.min(to, b.until) - Math.max(from, b.from);
  return Math.max(0, Math.min(1, overlap / (to - from)));
}
function boosted(n, id, share = 1, extra = 0) {
  const pct = T.items[id][id === "luck" ? "coinPct" : "xpPct"] || 0;
  return Math.floor(n * (100 + pct * share + extra) / 100);
}
var moveNow = null;
var setMoveNow = (t) => {
  moveNow = Number.isFinite(t) ? t : null;
};
var treasureBonuses = () => ({
  ...T.fishing.treasureBonus,
  ...T.mining?.treasureBonus || {},
  ...T.boots?.walkPct > 0 ? { swift_boots: { walkPct: T.boots.walkPct } } : {},
  ...T.giantRelics?.bonus || {},
  ...T.merchants?.treasureBonus || {},
  ...relicBonuses()
});
var relicBonuses = () => Object.fromEntries(Object.entries(T.relics?.list || {}).map(([id, r]) => [id, r.bonus]));
function treasurePct(save, key, now = moveNow ?? Date.now()) {
  const held = new Set(Object.values(save.cards || {}).map((c) => c.id));
  return Object.entries(treasureBonuses()).reduce((a, [id, b]) => a + (held.has(id) ? b[key] || 0 : 0), 0) + petPct(save, key, now) + jewelPct(save, key);
}
function withTreasures(unit, save) {
  if (!unit) return unit;
  const dmg = treasurePct(save, "dmgPct");
  const heal2 = treasurePct(save, "healPct");
  const hp = treasurePct(save, "hpPct");
  const relics2 = relicPassives(save);
  if (!dmg && !heal2 && !hp && !relics2.length) return unit;
  return {
    ...unit,
    dmg: Math.round(unit.dmg * (100 + dmg) / 100),
    maxHp: Math.round(unit.maxHp * (100 + hp) / 100),
    passives: [...unit.passives, ...heal2 ? [{ name: "Moonbloom", triggers: [{ on: "turnStart", effects: [{ op: "heal", to: "self", pctMax: heal2 }] }] }] : [], ...relics2]
  };
}
var withFury = (unit) => unit && { ...unit, dmg: Math.round(unit.dmg * (100 + T.items.fury.dmgPct) / 100) };
var FIGHT_DISHES = ["river_chowder", "hunters_stew"];
function withDishes(unit, ids) {
  if (!unit || !ids.length) return unit;
  const sum = (key) => ids.reduce((a, id) => a + (T.items[id][key] || 0), 0);
  const dmg = sum("dmgPct"), hp = sum("hpPct"), heal2 = sum("healPct");
  return {
    ...unit,
    dmg: Math.round(unit.dmg * (100 + dmg) / 100),
    maxHp: Math.round(unit.maxHp * (100 + hp) / 100),
    passives: heal2 ? [...unit.passives, { name: T.items.hunters_stew.name, triggers: [{ on: "turnStart", effects: [{ op: "heal", to: "self", pctMax: heal2 }] }] }] : unit.passives
  };
}
var furious = (unit, save, now) => withDishes(boostOn(save, "fury", now) ? withFury(unit) : unit, FIGHT_DISHES.filter((id) => boostOn(save, id, now)));

// js/game/fishing.js
var F2 = () => T.fishing;
var WATERS = ["lake", "river"];
var waterOf = (id) => CARDS[id]?.water || "lake";
var fishBy = (water2) => {
  const out = {};
  for (const id of CARD_IDS) if (CARDS[id].kind === "fish" && waterOf(id) === water2) (out[CARDS[id].rarity] ||= []).push(id);
  return out;
};
var FISH_OF = Object.fromEntries(WATERS.map((w) => [w, fishBy(w)]));
var FISH = FISH_OF.lake;
var WATER_CREATURES = (() => {
  const out = {};
  for (const id of CARD_IDS) if (CARDS[id].kind === "creature" && CARDS[id].element === "water" && !CARDS[id].run) (out[CARDS[id].rarity] ||= []).push(id);
  return out;
})();
var RUN_CREATURES = CARD_IDS.filter((id) => CARDS[id].kind === "creature" && CARDS[id].run);
var WATER_MATERIAL = CARD_IDS.find((id) => CARDS[id].kind === "material" && CARDS[id].rarity === "junk" && !CARDS[id].wild && CARDS[id].element === "water");
var fishOf = (water2 = "lake") => Object.keys(F2().fish).flatMap((r) => FISH_OF[water2][r] || []);
var FISH_IDS = WATERS.flatMap((w) => fishOf(w));
var TREASURE_IDS = CARD_IDS.filter((id) => CARDS[id].kind === "treasure" && CARDS[id].source === "water");
var TREASURES_OF2 = { lake: TREASURE_IDS, river: CARD_IDS.filter((id) => CARDS[id].kind === "treasure" && CARDS[id].source === "river") };
var setKey = (water2, rarity) => water2 === "lake" ? rarity : `${water2}:${rarity}`;
var setOf = (water2, rarity) => (water2 === "river" ? F2().river.sets : F2().sets)[rarity];
var masteryXpFor = (L3) => F2().xpBase + F2().xpStep * (L3 - 1);
function masteryInfo(xp) {
  let level = 1;
  let left = Math.max(0, Math.floor(xp || 0));
  while (level < F2().maxLevel && left >= masteryXpFor(level)) {
    left -= masteryXpFor(level);
    level++;
  }
  const max = level >= F2().maxLevel;
  return { level, into: max ? 0 : left, need: max ? 0 : masteryXpFor(level), max };
}
var masteryLevel = (xp) => masteryInfo(xp).level;
var trackBetween = (from, to) => Object.entries(F2().track).map(([lv, r]) => ({ level: Number(lv), ...r })).filter((r) => r.level > from && r.level <= to);
var riverOpen = (save) => isOpen(save, "lake") && masteryLevel(save?.fishing?.xp || 0) >= F2().river.mastery;
var rodOf = (save) => {
  const id = T.fishing.rods[save?.fishing?.rod] ? save.fishing.rod : "wooden";
  return { id, ...T.fishing.rods[id] };
};
var autoMsOf = (save, now = 0) => Math.round(rodOf(save).autoMs * (100 - (dishOn(save, "smoked_fish", now) ? T.items.smoked_fish.autoPct : 0) - treasurePct(save, "autoPct", now || void 0)) / 100);
var dishOn = (save, id, now) => Boolean(save?.boosts?.[id] && save.boosts[id].until > now);
var ROD_IDS = Object.keys(T.fishing.rods);
var BUILT_IDS = ROD_IDS.filter((id) => T.fishing.rods[id].built);
var nextBuilt = (rod) => BUILT_IDS.find((id) => ROD_IDS.indexOf(id) > ROD_IDS.indexOf(T.fishing.rods[rod] ? rod : "wooden")) || null;
function partsWanted(rod) {
  const next = nextBuilt(rod);
  return next ? { rod: next, parts: T.fishing.rods[next].parts || [], partIn: T.fishing.rods[next].partIn || F2().river.run.partIn } : { rod: null, parts: [], partIn: 0 };
}
function runAt(now) {
  const R4 = F2().river.run;
  const turn = Math.floor(now / R4.moveMs);
  const n = RIVER_SPOTS.runs.length;
  const round = (b2) => {
    const order2 = [...Array(n).keys()];
    for (let k = n - 1; k > 0; k--) {
      const j = hashSeed("fish-run", b2, k) % (k + 1);
      [order2[k], order2[j]] = [order2[j], order2[k]];
    }
    return order2;
  };
  const b = Math.floor(turn / n);
  const order = round(b);
  if (n > 2 && order[0] === round(b - 1)[n - 1]) [order[0], order[1]] = [order[1], order[0]];
  const i = order[turn - b * n];
  return { at: RIVER_SPOTS.runs[i], r: R4.r, i, until: (turn + 1) * R4.moveMs };
}
function inRun(save, at2, now) {
  if (!Array.isArray(at2) || at2.length !== 2 || !at2.every(Number.isFinite)) return false;
  const run3 = runAt(now);
  return Math.hypot(at2[0] - run3.at[0], at2[1] - run3.at[1]) <= run3.r * (rodOf(save).runWide || 1);
}
function xpTimes(save, c, now = 0) {
  let k = 1;
  if (c?.run) k *= F2().river.run.xpPct / 100 * (dishOn(save, "feast", now) ? T.items.feast.runTimes : 1);
  if (dishOn(save, "grilled_dace", now)) k *= (100 + T.items.grilled_dace.fishXpPct) / 100;
  return k;
}
function rollOtter(rng) {
  const O2 = F2().river.otters;
  const rarities = Object.keys(O2).filter((r) => O2[r]?.weight);
  const rarity = rarities[rng.weighted(rarities.map((r) => O2[r].weight))];
  return { rarity, skin: rng.pick(O2[rarity].skins) };
}
var baitOf = (save) => {
  const b = save?.fishing?.use;
  return b && T.fishing.bait[b] && save.fishing.bait?.[b] > 0 ? b : null;
};
var baitOpen = (save, id) => masteryLevel(save.fishing.xp) >= (T.fishing.bait[id]?.mastery || 1);
function caughtOf(save, id) {
  const c = save?.fishing?.caught;
  return c && typeof c === "object" ? Number.isInteger(c[id]) && c[id] > 0 ? c[id] : 0 : save?.index?.[id]?.n || 0;
}
var caughtFromIndex = (save) => Object.fromEntries(FISH_IDS.filter((id) => save?.index?.[id]?.n > 0).map((id) => [id, save.index[id].n]));
function keepCaught(save) {
  if (!save?.fishing) return;
  const c = save.fishing.caught;
  if (!c || typeof c !== "object" || Array.isArray(c)) save.fishing.caught = caughtFromIndex(save);
}
function countCaught(save, id) {
  if (!FISH_IDS.includes(id) || !save?.fishing) return;
  keepCaught(save);
  save.fishing.caught[id] = (save.fishing.caught[id] || 0) + 1;
}
function dayStats(save, dateKey) {
  const t = save.fishing?.today;
  return t && t.d === dateKey && t.fish ? { best: t.g, bestFish: t.bestFish, bestN: 0, fish: t.fish, xp: t.xp } : { best: -1, bestFish: null, bestN: 0, fish: 0, xp: t && t.d === dateKey ? t.xp : 0 };
}
function everStats(save) {
  let best = -1, bestFish = null, fish2 = 0;
  for (const id of FISH_IDS) {
    const n = caughtOf(save, id);
    if (!n) continue;
    const ix = save.index?.[id] || {};
    fish2 += n;
    if ((ix.g || 0) > best) {
      best = ix.g || 0;
      bestFish = id;
    }
  }
  return { best: fish2 ? best : -1, bestFish, fish: fish2, xp: save.fishing?.xp || 0 };
}
function countToday(save, dateKey, id, xp, g = 0) {
  const t = save.fishing.today?.d === dateKey ? save.fishing.today : { d: dateKey, g: 0, bestFish: null, fish: 0, xp: 0 };
  t.xp += xp;
  if (id && FISH_IDS.includes(id)) {
    t.fish += 1;
    if (!t.bestFish || g > t.g) {
      t.g = g;
      t.bestFish = id;
    }
  }
  save.fishing.today = t;
}
var perksOf = (level) => ({ rare: 1 + (level - 1) * F2().rarePerLevel / 100, zone: (level - 1) * F2().zonePerLevel });
var RARE = /* @__PURE__ */ new Set(["uncommon", "rare", "superior", "epic", "heroic"]);
function fishOdds(level, auto = false, more = 1, water2 = "lake") {
  const k = perksOf(level).rare * (auto ? F2().auto.rarePct / 100 : 1) * more;
  const w = Object.entries(F2().fish).filter(([r]) => FISH_OF[water2][r]?.length).map(([r, n]) => [r, RARE.has(r) ? n * k : n]);
  const all = w.reduce((a, [, n]) => a + n, 0);
  return w.map(([r, n]) => [r, n * 100 / all]);
}
var MUTATED_OF = Object.fromEntries(Object.entries(T.packs).filter(([, p]) => p.of).map(([id, p]) => [p.of, id]));
var packsAt = (level = 1) => Object.entries(F2().packs).filter(([, p]) => level >= p.mastery).map(([id, p]) => [id, p.weight]);
function poolOdds(auto = false, level = 1) {
  const k = auto ? F2().auto.rarePct / 100 : 1;
  const pool = { ...F2().pool, pack: packsAt(level).reduce((a, [, n]) => a + n, 0) };
  const w = Object.entries(pool).map(([kind, n]) => [kind, kind === "fish" || kind === "junk" ? n : n * k]);
  const all = w.reduce((a, [, n]) => a + n, 0);
  return w.map(([kind, n]) => [kind, n * 100 / all]);
}
function fishGrams(seed, no, rarity, big = 1) {
  const [lo, hi] = F2().kg[rarity] || F2().kg.common;
  const rng = makeRng(hashSeed(seed, "kg", no));
  let u = 0;
  for (let i = 0; i < Math.max(1, big); i++) u = Math.max(u, rng.next());
  return Math.round((lo + (hi - lo) * u ** F2().kgSkew) * 1e3);
}
function rollCatch(seed, no, level = 1, auto = false, more = 1, big = 1, { water: water2 = "lake", run: run3 = false, otter = false, rod = null, parts = null, night: night2 = false } = {}) {
  const luck3 = makeRng(hashSeed(seed, "treasure", no));
  const treasures = otter ? [] : TREASURES_OF2[water2];
  if (treasures.length && luck3.next() * F2().treasureIn < 1) return { kind: "card", id: luck3.pick(treasures), rarity: "treasure" };
  if (run3) {
    const R4 = F2().river.run;
    const r = makeRng(hashSeed(seed, "run", no));
    if (RUN_CREATURES.length && r.next() * R4.creatureIn < 1) return { kind: "card", id: r.pick(RUN_CREATURES), rarity: "superior", run: true };
    if (r.next() * R4.otterIn < 1) return { kind: "otter", ...rollOtter(r), run: true };
    const want = partsWanted(rod), roll = r.next();
    if (want.parts.length && roll * want.partIn < 1) {
      const part = r.pick(want.parts);
      if (!(parts?.[part] > 0)) return { kind: "part", part, rarity: "rare", run: true };
    }
    if (r.next() * R4.roeIn < 1) return { kind: "roe", n: R4.roeN, rarity: "rare", run: true };
  }
  const rng = makeRng(hashSeed(seed, "fish", no));
  const pool = poolOdds(auto, level);
  const kind = pool[rng.weighted(pool.map(([, n]) => n))][0];
  const tag = run3 ? { run: true } : {};
  if (kind === "fish") {
    const odds = fishOdds(level, auto, more * (night2 ? nightRare() : 1), water2);
    const rarity = odds[rng.weighted(odds.map(([, n]) => n))][0];
    const ids = FISH_OF[water2][rarity];
    const id = night2 ? ids[rng.weighted(ids.map((x) => nightWeight(water2, x)))] : rng.pick(ids);
    return { kind: "card", id, rarity, g: fishGrams(seed, no, rarity, big), ...tag };
  }
  if (kind === "creature") {
    const tiers = Object.entries(F2().creature).filter(([r]) => WATER_CREATURES[r]?.length);
    const rarity = tiers[rng.weighted(tiers.map(([, n]) => n))][0];
    return { kind: "card", id: rng.pick(WATER_CREATURES[rarity]), rarity, ...tag };
  }
  if (kind === "junk") return { kind: "card", id: rollWater(rng, water2 === "river" ? "river" : "water"), rarity: "junk", ...tag };
  if (kind === "charm") return { kind: "card", id: T.upgrade.charm, rarity: "junk", ...tag };
  const packs = packsAt(level);
  const pack = packs[rng.weighted(packs.map(([, n]) => n))][0];
  const mutated = MUTATED_OF[pack] && rng.next() * 100 < (F2().packMutatedPct || 0) ? MUTATED_OF[pack] : null;
  return { kind: "pack", pack: mutated || pack, rarity: "junk", ...mutated ? { mutated: true } : {}, ...tag };
}
var nightRare = () => T.night.life.fish.rarePct / 100;
var nightFish = (water2 = "lake") => (T.night.life.fish[water2] || []).filter((id) => waterOf(id) === water2 && CARDS[id]?.kind === "fish");
var nightWeight = (water2, id) => nightFish(water2).includes(id) ? T.night.life.fish.weight : 1;
function catchXp(c, auto = false, times = 1) {
  const base = c.kind !== "card" ? F2().xpOther : CARDS[c.id].kind === "treasure" ? F2().xpTreasure : CARDS[c.id].kind === "fish" ? F2().xp[c.rarity] ?? F2().xpOther : F2().xpOther;
  return Math.round(base * (auto ? F2().auto.xpPct / 100 : 1) * times);
}
function catchCards(save, c, auto = false, times = 1) {
  const out = c.kind === "card" ? [c.id] : [];
  const xp = save.fishing.xp;
  for (const r of trackBetween(masteryLevel(xp), masteryLevel(xp + catchXp(c, auto, times)))) {
    for (const [id, n] of Object.entries(r.cards || {})) for (let i = 0; i < n; i++) out.push(id);
  }
  return out;
}

// js/game/river.js
var R3 = () => T.fishing.river;
var newRiver = () => ({ parts: {}, otters: [], otterNo: 0, work: null, made: 0, otterRod: null, pieces: 0, maps: 0, dug: 0, bottles: 0, bottleAt: 0, board: null, damAt: 0, dams: 0, shed: [], rackUp: 0, dried: 0, pans: [], panUp: 0 });
function cleanRiver(r) {
  const o = r && typeof r === "object" && !Array.isArray(r) ? r : {};
  const whole5 = (n) => Number.isInteger(n) && n >= 0 ? n : 0;
  const O2 = R3().otters;
  const otters = (Array.isArray(o.otters) ? o.otters : []).filter((x) => x && Number.isInteger(x.no) && x.no >= 0 && O2[x.rarity]?.skins?.includes(x.skin)).map((x) => ({ no: x.no, rarity: x.rarity, skin: x.skin })).slice(0, O2.keep);
  const w = o.work;
  const work = w && otters.some((x) => x.no === w.no) && Number.isFinite(w.since) && w.since >= 0 ? { no: w.no, since: w.since } : null;
  return {
    parts: Object.fromEntries(Object.entries(o.parts && typeof o.parts === "object" ? o.parts : {}).filter(([k, n]) => R3().parts[k] && Number.isInteger(n) && n > 0)),
    otters,
    otterNo: Math.max(whole5(o.otterNo), ...otters.map((x) => x.no + 1)),
    work,
    made: whole5(o.made),
    otterRod: T.fishing.rods[o.otterRod] && !T.fishing.rods[o.otterRod].built ? o.otterRod : null,
    pieces: whole5(o.pieces),
    maps: whole5(o.maps),
    dug: whole5(o.dug),
    bottles: whole5(o.bottles),
    bottleAt: whole5(o.bottleAt),
    // (the old fisher's one request a day, `hut` and `hutTaken`, until his board took its place, 0.48.28: dropped)
    board: cleanBoard(o.board),
    damAt: whole5(o.damAt),
    dams: whole5(o.dams),
    // (the upgrades made; what was left on a rack or a pan when they stopped taking time: taken off as it is)
    rackUp: Math.min(whole5(o.rackUp), R3().shed.ups.length),
    // (driftwood dried into a Log until bark took its place: still a Log; Hardwood into Bog Oak until Finewood took
    // its place, 0.48.25: still a Bog Oak)
    shed: (Array.isArray(o.shed) ? o.shed : []).map((x) => ({ driftwood: { wood: "bark" }, hardwood: { wood: "finewood" } })[x?.wood] || x).filter((x) => x && Object.hasOwn(R3().shed.dry, x.wood)).map((x) => ({ wood: x.wood })).slice(0, 3),
    dried: whole5(o.dried),
    panUp: Math.min(whole5(o.panUp), R3().cookUps.length),
    pans: (Array.isArray(o.pans) ? o.pans : []).filter((x) => x && R3().cook[x.dish]).map((x) => ({ dish: x.dish })).slice(0, 3)
  };
}
function rodBuild(save, id) {
  const rod = Object.hasOwn(T.fishing.rods, id) ? T.fishing.rods[id] : null;
  if (!rod?.built) return null;
  const inHand = rodOf(save).id;
  const owned = ROD_IDS.indexOf(inHand) >= ROD_IDS.indexOf(id);
  const level = { need: rod.mastery || 1, ok: masteryLevel(save.fishing?.xp || 0) >= (rod.mastery || 1) };
  const from = rod.from ? { id: rod.from, ok: inHand === rod.from } : null;
  const held = save.river?.parts || {};
  const parts = (rod.parts || []).map((k) => ({ k, name: R3().parts[k], have: held[k] > 0 ? held[k] : 0, ok: held[k] > 0 }));
  const use = {};
  let fish2 = null;
  if (rod.fish) {
    const [rarity, need3] = rod.fish;
    const kinds = FISH_IDS.filter((x) => CARDS[x].rarity === rarity && heldOf(save, x) > 0).sort((p, q) => heldOf(save, q) - heldOf(save, p) || (p < q ? -1 : 1));
    let left = need3, have = 0;
    for (const x of kinds) {
      have += heldOf(save, x);
      const k = Math.min(left, heldOf(save, x));
      if (k > 0) {
        use[x] = k;
        left -= k;
      }
    }
    fish2 = { rarity, need: need3, have, ok: have >= need3 };
  }
  const needs2 = Object.entries(rod.needs || {}).map(([x, need3]) => ({ id: x, need: need3, have: heldOf(save, x), ok: heldOf(save, x) >= need3 }));
  for (const x of needs2) use[x.id] = (use[x.id] || 0) + x.need;
  const coins = { need: rod.price, have: save.coins || 0, ok: (save.coins || 0) >= rod.price };
  const missing = parts.filter((x) => !x.ok).map((x) => x.name);
  const short = needs2.filter((x) => !x.ok).map((x) => CARDS[x.id].name);
  const why = owned ? "owned" : !level.ok ? "level" : from && !from.ok ? "from" : missing.length ? "parts" : fish2 && !fish2.ok ? "fish" : short.length ? "needs" : !coins.ok ? "coins" : null;
  return { id, rod, owned, level, from, parts, fish: fish2, needs: needs2, coins, missing, short, ok: !why, why, use };
}
function otterPace(rarity, rod) {
  const o = R3().otters[rarity];
  const autoMs = T.fishing.rods[rod]?.autoMs || T.fishing.rods.wooden.autoMs;
  return { slow: o.slow, basket: o.basket, every: Math.round(autoMs * o.slow) };
}
function workingOtter(save) {
  const r = save.river;
  const w = r?.work;
  const otter = w && r.otters.find((x) => x.no === w.no);
  return otter && r.otterRod ? { ...otter, ...w, ...otterPace(otter.rarity, r.otterRod) } : null;
}
function basketOf(save, now) {
  const o = workingOtter(save);
  if (!o) return { n: 0, full: false, fullAt: null, next: null };
  const n = Math.max(0, Math.min(o.basket, Math.floor((now - o.since) / o.every)));
  const full = n >= o.basket;
  return { n, full, fullAt: o.since + o.basket * o.every, next: full ? null : o.since + (n + 1) * o.every };
}
function basketCatches(save, now) {
  const o = workingOtter(save);
  if (!o) return [];
  const { n } = basketOf(save, now);
  const level = masteryLevel(save.fishing.xp);
  const seed = hashSeed(save.seed, "otter");
  return Array.from({ length: n }, (_, i) => rollCatch(seed, save.river.made + i, level, true, rodOf({ fishing: { rod: save.river.otterRod } }).rare, 1, { water: "river", otter: true }));
}
var bottleNext = (save) => (save.river?.bottleAt || 0) + R3().bottle.everyMs;
function bottleOf(seed, no) {
  const B4 = R3().bottle;
  const rng = makeRng(hashSeed(seed, "bottle", no));
  const note = Math.floor(rng.next() * NOTES.length);
  if (rng.next() * B4.packIn < 1) return { note, pack: B4.pack };
  if (rng.next() * B4.pieceIn < 1) return { note, piece: true };
  const span = ([lo, hi]) => lo + Math.floor(rng.next() * (hi - lo + 1));
  if (rng.next() < 0.5) return { note, bait: [rng.pick(B4.baitOf), span(B4.bait)] };
  return { note, coins: span(B4.coins) };
}
var NOTES = [
  "If you find this, the trout are biting by the stones at dawn. \u2014 M.",
  "Dear finder: I lost my best lure up here. Keep what you find instead!",
  "Day 12 on the river. The otters stole my lunch again.",
  "The old fisher says the big ones leap where the water shines.",
  "Hello from upstream! Pass it on.",
  "Whoever reads this: the beavers know more than they let on.",
  "Four pieces make the map. I only ever found three.",
  "The mill wheel sings at night. Or maybe that was me."
];
var digSpotOf = (save) => save.river?.maps > 0 ? hashSeed(save.seed, "dig", save.river.dug) % RIVER_SPOTS.digs.length : -1;
function chestOf(seed, no) {
  const C2 = R3().map.chest;
  const rng = makeRng(hashSeed(seed, "chest", no));
  const coins = C2.coins[0] + Math.floor(rng.next() * (C2.coins[1] - C2.coins[0] + 1));
  const find = rng.next() * C2.findIn < 1 ? rareFind(rng) : null;
  return { coins, packs: { ...C2.packs }, find };
}
var rareFind = (rng) => {
  const pool = Object.keys(CARDS).filter((id) => CARDS[id].kind === "material" && CARDS[id].source === "river" && CARDS[id].rarity === "rare");
  return rng.pick(pool);
};
var B = () => R3().board;
var riverFish2 = (rarities) => fishOf("river").filter((id) => rarities.includes(CARDS[id].rarity));
function readKey(key) {
  const m = typeof key === "string" && /^(bring|catch):([a-z_]+(?:,[a-z_]+)*)$/.exec(key);
  if (!m) return null;
  const ids = m[2].split(","), kinds = B()[m[1]].kinds;
  if (ids.length !== kinds.length || new Set(ids).size !== ids.length) return null;
  return ids.every((id, i) => CARDS[id]?.kind === "fish" && CARDS[id].water === "river" && kinds[i].includes(CARDS[id].rarity)) ? { type: m[1], ids } : null;
}
function fisherOrderAt(key, level) {
  const k = readKey(key);
  if (!k) return null;
  const o = B()[k.type];
  const grow = k.type === "bring" ? 1 + Math.max(0, level - R3().mastery) * B().grow : 1;
  const needs2 = Object.fromEntries(k.ids.map((id) => [id, Math.max(1, Math.round(o.n[CARDS[id].rarity] * grow))]));
  const sum = (f) => Object.entries(needs2).reduce((a, [id, n]) => a + f(CARDS[id]) * n, 0);
  return { key, type: k.type, needs: needs2, coins: Math.round(sum((c) => c.price) * o.times / 5) * 5, xp: Math.round(sum((c) => T.fishing.xp[c.rarity]) * o.xp) };
}
function drawFisherOrder(seed, day, slot, roll, not) {
  const rng = makeRng(hashSeed(seed, "fisher", day, slot, roll));
  const type = rng.next() * 100 < B().catchPct ? "catch" : "bring";
  const asked = new Set(not.flatMap((key) => readKey(key)?.ids || []));
  const ids = [];
  for (const rarities of B()[type].kinds) {
    const pool = riverFish2(rarities).filter((id) => !ids.includes(id));
    const fresh = pool.filter((id) => !asked.has(id));
    ids.push(rng.pick(fresh.length ? fresh : pool));
  }
  return `${type}:${ids.join(",")}`;
}
function fisherPack(seed, day, slot, roll) {
  const r = makeRng(hashSeed(seed, "fisher-pack", day, slot, roll)).next() * 100;
  let at2 = 0;
  for (const [pack, pct] of Object.entries(B().pack)) {
    at2 += pct;
    if (r < at2) return pack;
  }
  return null;
}
function fisherBoard(save, day) {
  const b = save.river?.board;
  if (b && b.day === day) return b;
  const keys = [];
  for (let k = 0; k < B().count; k++) keys.push(drawFisherOrder(save.seed, day, k, 0, keys));
  return { day, level: masteryLevel(save.fishing?.xp || 0), keys, rolls: keys.map(() => 0), done: keys.map(() => false), taken: keys.map(() => false), got: keys.map(() => 0), rerolls: 0 };
}
function fisherOrders(save, day) {
  const b = fisherBoard(save, day);
  return b.keys.map((key, slot) => ({ slot, ...fisherOrderAt(key, b.level), pack: fisherPack(save.seed, day, slot, b.rolls[slot]), done: b.done[slot], taken: b.taken[slot], got: b.got[slot] }));
}
var catchNeed = (o) => Object.values(o.needs)[0];
var fisherReady = (save, o) => !o.done && (o.type === "catch" ? o.taken && o.got >= catchNeed(o) : Object.entries(o.needs).every(([id, n]) => heldOf(save, id) >= n));
var fisherRerollCost = (save, day) => fisherBoard(save, day).rerolls ? B().reroll : 0;
function fisherRerolled(save, day, slot) {
  const b = fisherBoard(save, day);
  const rolls = b.rolls.map((r, k) => k === slot ? r + 1 : r);
  const keys = b.keys.map((key, k) => k === slot ? drawFisherOrder(save.seed, day, slot, rolls[slot], b.keys) : key);
  return { ...b, keys, rolls, done: [...b.done], taken: b.taken.map((x, k) => x && k !== slot), got: b.got.map((n, k) => k === slot ? 0 : n), rerolls: b.rerolls + 1 };
}
function fisherCaught(save, day, id) {
  const b = save.river?.board;
  if (!b || b.day !== day) return false;
  let hit2 = false;
  const got = b.got.map((g, k) => {
    const o = !b.done[k] && b.taken[k] ? fisherOrderAt(b.keys[k], b.level) : null;
    if (o?.type !== "catch" || !o.needs[id] || g >= o.needs[id]) return g;
    hit2 = true;
    return g + 1;
  });
  if (hit2) save.river.board = { ...b, got };
  return hit2;
}
function cleanBoard(b) {
  const n = B().count;
  const list = (a, ok) => Array.isArray(a) && a.length === n && a.every(ok);
  const whole5 = (x) => Number.isInteger(x) && x >= 0;
  if (!b || typeof b !== "object" || !/^\d{4}-\d{2}-\d{2}$/.test(b.day) || !Number.isInteger(b.level) || b.level < 1 || !whole5(b.rerolls)) return null;
  if (!list(b.keys, (k) => !!readKey(k)) || !list(b.rolls, whole5) || !list(b.got, whole5)) return null;
  if (!list(b.done, (x) => typeof x === "boolean") || !list(b.taken, (x) => typeof x === "boolean")) return null;
  return { day: b.day, level: b.level, keys: [...b.keys], rolls: [...b.rolls], done: [...b.done], taken: [...b.taken], got: [...b.got], rerolls: b.rerolls };
}
var damNext = (save) => (save.river?.damAt || 0) + R3().dam.everyMs;
var damFind = (seed, no) => makeRng(hashSeed(seed, "dam", no)).next() * R3().dam.toothIn < 1 ? "beaver_tooth" : "willow_twig";
var shedKnows = (save, wood) => (save.river?.rackUp || 0) >= R3().shed.dry[wood].up;
var shedFrom = (wood) => R3().shed.dry[wood].from || wood;
function shedUse(save, wood, n = 1) {
  const d = R3().shed.dry[wood], from = shedFrom(wood);
  const have = heldOf(save, from);
  return { need: d.n * n, have, ok: have >= d.n * n, use: { [from]: d.n * n } };
}
var cookKnows = (save, dish) => (save.river?.panUp || 0) >= R3().cook[dish].up;
function upNext(save, list, done, recipes2) {
  const want = list[done || 0];
  if (!want) return null;
  const needs2 = Object.entries(want).map(([id, need3]) => ({ id, need: need3, have: heldOf(save, id) }));
  const opens = Object.keys(recipes2).filter((id) => recipes2[id].up === (done || 0) + 1);
  return { needs: needs2, opens, ok: needs2.every((n) => n.have >= n.need), use: Object.fromEntries(needs2.map((n) => [n.id, n.need])) };
}
var panNext = (save) => upNext(save, R3().cookUps, save.river?.panUp, R3().cook);
var rackNext = (save) => upNext(save, R3().shed.ups, save.river?.rackUp, R3().shed.dry);
function cookState(save, dish, n = 1) {
  const c = R3().cook[dish];
  const kinds = Object.keys(save.stacks || {}).filter((id) => CARDS[id]?.kind === "fish" && CARDS[id].water === "river" && CARDS[id].rarity === c.fish[0]).sort((p, q) => heldOf(save, q) - heldOf(save, p) || (p < q ? -1 : 1));
  const use = {};
  const fishNeed = c.fish[1] * n;
  let left = fishNeed, fishHave = 0;
  for (const id of kinds) {
    fishHave += heldOf(save, id);
    const k = Math.min(left, heldOf(save, id));
    if (k > 0) {
      use[id] = k;
      left -= k;
    }
  }
  const needs2 = Object.entries(c.needs).map(([id, need3]) => ({ id, need: need3 * n, have: heldOf(save, id) }));
  for (const x of needs2) use[x.id] = (use[x.id] || 0) + x.need;
  return { fish: { rarity: c.fish[0], need: fishNeed, have: fishHave }, needs: needs2, ok: fishHave >= fishNeed && needs2.every((x) => x.have >= x.need), use };
}

// js/data/mine.js
var MINE = {
  "dir": "mine",
  "size": [1600, 1536],
  "core": [0, 0, 1600, 1536],
  "view": [124, 200],
  "spawn": [800, 1526],
  "cell": 4,
  "ground": "ground",
  "front": "front",
  "tile": "tile",
  "grid": [100, 96, 16],
  "start": [50, 93, 4.4, 2.2],
  "exit": [49, 50],
  "tiles": {
    "top-dirt": [0, 0, 128, 128],
    "top-stone": [128, 0, 128, 128],
    "top-hard": [256, 0, 128, 128],
    "top-wall": [384, 0, 128, 128],
    "fog": [0, 128, 128, 128],
    "floor": [128, 128, 128, 128],
    "face-dirt": [256, 128, 128, 8],
    "face-stone": [384, 128, 128, 8],
    "face-hard": [0, 256, 128, 8],
    "face-wall": [128, 256, 128, 8],
    "ore-coal-0": [256, 256, 16, 10],
    "ore-coal-1": [272, 256, 16, 10],
    "ore-copper-0": [288, 256, 16, 10],
    "ore-copper-1": [304, 256, 16, 10],
    "ore-tin-0": [320, 256, 16, 10],
    "ore-tin-1": [336, 256, 16, 10],
    "ore-iron-0": [352, 256, 16, 10],
    "ore-iron-1": [368, 256, 16, 10],
    "ore-gold-0": [384, 256, 16, 10],
    "ore-gold-1": [400, 256, 16, 10],
    "ore-quartz-0": [416, 256, 16, 10],
    "ore-quartz-1": [432, 256, 16, 10],
    "ore-obsidian-0": [448, 256, 16, 10],
    "ore-obsidian-1": [464, 256, 16, 10],
    "ore-gem-0": [480, 256, 16, 10],
    "ore-gem-1": [496, 256, 16, 10],
    "find-geode": [0, 266, 16, 14],
    "find-fossil": [16, 266, 16, 14],
    "find-chest": [32, 266, 16, 14],
    "find-crystal": [48, 266, 16, 14],
    "crack-0": [64, 266, 16, 16],
    "crack-1": [80, 266, 16, 16],
    "crack-2": [96, 266, 16, 16],
    "rubble-0": [112, 266, 16, 16],
    "rubble-1": [128, 266, 16, 16],
    "rubble-2": [144, 266, 16, 16],
    "ore-anthracite-0": [160, 266, 16, 10],
    "ore-anthracite-1": [176, 266, 16, 10],
    "ore-silver-0": [192, 266, 16, 10],
    "ore-silver-1": [208, 266, 16, 10],
    "ore-fluorite-0": [224, 266, 16, 10],
    "ore-fluorite-1": [240, 266, 16, 10],
    "ore-mithril-0": [256, 266, 16, 10],
    "ore-mithril-1": [272, 266, 16, 10],
    "top-dirt-deep": [288, 266, 128, 128],
    "top-stone-deep": [0, 394, 128, 128],
    "top-hard-deep": [128, 394, 128, 128],
    "top-wall-deep": [256, 394, 128, 128],
    "floor-deep": [384, 394, 128, 128],
    "face-dirt-deep": [0, 522, 128, 8],
    "face-stone-deep": [128, 522, 128, 8],
    "face-hard-deep": [256, 522, 128, 8],
    "face-wall-deep": [384, 522, 128, 8],
    "ore-cobalt-0": [0, 1562, 16, 10],
    "ore-cobalt-1": [16, 1562, 16, 10],
    "ore-moonstone-0": [32, 1562, 16, 10],
    "ore-moonstone-1": [48, 1562, 16, 10],
    "ore-platinum-0": [64, 1562, 16, 10],
    "ore-platinum-1": [80, 1562, 16, 10],
    "ore-adamantite-0": [96, 1562, 16, 10],
    "ore-adamantite-1": [112, 1562, 16, 10],
    "ore-orichalcum-0": [128, 1562, 16, 10],
    "ore-orichalcum-1": [144, 1562, 16, 10],
    "ore-sunstone-0": [160, 1562, 16, 10],
    "ore-sunstone-1": [176, 1562, 16, 10],
    "ore-starmetal-0": [192, 1562, 16, 10],
    "ore-starmetal-1": [208, 1562, 16, 10],
    "ore-void-0": [224, 1562, 16, 10],
    "ore-void-1": [240, 1562, 16, 10],
    "find-bigchest": [256, 1562, 16, 14]
  },
  "colours": { "dirt": ["#d0a468", "#ac8050", "#7e5636", "#3e2818"], "stone": ["#a19bae", "#7b7488", "#5a546a", "#3d384c"], "hard": ["#7c8296", "#5c6174", "#444858", "#2b2e3b"], "wall": ["#4a4458", "#383344", "#2a2633", "#1a1722"] },
  "period": 8,
  "blocks": [[761, 1512, 778, 1517], [789, 1474, 811, 1479], [753, 1472, 759, 1477], [837, 1472, 843, 1477], [823, 1508, 838, 1513]],
  "places": {
    "out": { "name": "Way out", "sprite": "out", "at": [760, 1492], "size": [20, 26], "base": 1517, "spot": [800, 1526], "face": "down", "label": [770, 1491], "to": "mountains" }
  },
  "props": [
    { "sprite": "track", "at": [787, 1475], "size": [26, 61], "base": 1475 },
    { "sprite": "minecart", "at": [788, 1461], "size": [25, 19], "base": 1479 },
    { "sprite": "lantern", "at": [752, 1456], "size": [9, 22], "base": 1477 },
    { "sprite": "lantern", "at": [836, 1456], "size": [9, 22], "base": 1477 },
    { "sprite": "crate", "at": [822, 1498], "size": [18, 16], "base": 1513 }
  ]
};

// js/data/mine-deep.js
var MINE2 = {
  "dir": "mine",
  "size": [2240, 2176],
  "core": [0, 0, 2240, 2176],
  "view": [124, 200],
  "spawn": [1128, 1116],
  "cell": 4,
  "ground": "ground2",
  "front": "front",
  "tile": "tile",
  "grid": [140, 136, 16],
  "start": [70, 68, 4.6, 3.4],
  "tiles": {
    "top-dirt": [288, 266, 128, 128],
    "top-stone": [0, 394, 128, 128],
    "top-hard": [128, 394, 128, 128],
    "top-wall": [256, 394, 128, 128],
    "fog": [0, 128, 128, 128],
    "floor": [384, 394, 128, 128],
    "face-dirt": [0, 522, 128, 8],
    "face-stone": [128, 522, 128, 8],
    "face-hard": [256, 522, 128, 8],
    "face-wall": [384, 522, 128, 8],
    "ore-coal-0": [256, 256, 16, 10],
    "ore-coal-1": [272, 256, 16, 10],
    "ore-copper-0": [288, 256, 16, 10],
    "ore-copper-1": [304, 256, 16, 10],
    "ore-tin-0": [320, 256, 16, 10],
    "ore-tin-1": [336, 256, 16, 10],
    "ore-iron-0": [352, 256, 16, 10],
    "ore-iron-1": [368, 256, 16, 10],
    "ore-gold-0": [384, 256, 16, 10],
    "ore-gold-1": [400, 256, 16, 10],
    "ore-quartz-0": [416, 256, 16, 10],
    "ore-quartz-1": [432, 256, 16, 10],
    "ore-obsidian-0": [448, 256, 16, 10],
    "ore-obsidian-1": [464, 256, 16, 10],
    "ore-gem-0": [480, 256, 16, 10],
    "ore-gem-1": [496, 256, 16, 10],
    "find-geode": [0, 266, 16, 14],
    "find-fossil": [16, 266, 16, 14],
    "find-chest": [32, 266, 16, 14],
    "find-crystal": [48, 266, 16, 14],
    "crack-0": [64, 266, 16, 16],
    "crack-1": [80, 266, 16, 16],
    "crack-2": [96, 266, 16, 16],
    "rubble-0": [112, 266, 16, 16],
    "rubble-1": [128, 266, 16, 16],
    "rubble-2": [144, 266, 16, 16],
    "ore-anthracite-0": [160, 266, 16, 10],
    "ore-anthracite-1": [176, 266, 16, 10],
    "ore-silver-0": [192, 266, 16, 10],
    "ore-silver-1": [208, 266, 16, 10],
    "ore-fluorite-0": [224, 266, 16, 10],
    "ore-fluorite-1": [240, 266, 16, 10],
    "ore-mithril-0": [256, 266, 16, 10],
    "ore-mithril-1": [272, 266, 16, 10],
    "ore-cobalt-0": [0, 1562, 16, 10],
    "ore-cobalt-1": [16, 1562, 16, 10],
    "ore-moonstone-0": [32, 1562, 16, 10],
    "ore-moonstone-1": [48, 1562, 16, 10],
    "ore-platinum-0": [64, 1562, 16, 10],
    "ore-platinum-1": [80, 1562, 16, 10],
    "ore-adamantite-0": [96, 1562, 16, 10],
    "ore-adamantite-1": [112, 1562, 16, 10],
    "ore-orichalcum-0": [128, 1562, 16, 10],
    "ore-orichalcum-1": [144, 1562, 16, 10],
    "ore-sunstone-0": [160, 1562, 16, 10],
    "ore-sunstone-1": [176, 1562, 16, 10],
    "ore-starmetal-0": [192, 1562, 16, 10],
    "ore-starmetal-1": [208, 1562, 16, 10],
    "ore-void-0": [224, 1562, 16, 10],
    "ore-void-1": [240, 1562, 16, 10],
    "find-bigchest": [256, 1562, 16, 14]
  },
  "colours": { "dirt": ["#a8845e", "#866444", "#5e4430", "#30221a"], "stone": ["#8f96ab", "#6c7389", "#4f556a", "#33384b"], "hard": ["#61697f", "#474d61", "#33384a", "#1d202c"], "wall": ["#3c3a4c", "#2d2b3b", "#211f2c", "#14131c"] },
  "period": 8,
  "blocks": [[1119, 1093, 1136, 1098], [1073, 1086, 1079, 1091], [1173, 1086, 1179, 1091], [1155, 1114, 1170, 1119]],
  "places": {
    "out": { "name": "Way out", "sprite": "rope", "at": [1118, 1043], "size": [20, 56], "base": 1098, "spot": [1128, 1116], "face": "up", "label": [1128, 1067], "to": "mountains" }
  },
  "props": [
    { "sprite": "lantern", "at": [1072, 1070], "size": [9, 22], "base": 1091 },
    { "sprite": "lantern", "at": [1172, 1070], "size": [9, 22], "base": 1091 },
    { "sprite": "crate", "at": [1154, 1104], "size": [18, 16], "base": 1119 }
  ]
};
var MINE3 = {
  "dir": "mine",
  "size": [2400, 2336],
  "core": [0, 0, 2400, 2336],
  "view": [124, 200],
  "spawn": [1208, 1196],
  "cell": 4,
  "ground": "ground3",
  "front": "front",
  "tile": "tile",
  "grid": [150, 146, 16],
  "start": [75, 73, 4.6, 3.4],
  "tiles": {
    "top-dirt": [0, 530, 128, 128],
    "top-stone": [128, 530, 128, 128],
    "top-hard": [256, 530, 128, 128],
    "top-wall": [384, 530, 128, 128],
    "fog": [0, 128, 128, 128],
    "floor": [0, 658, 128, 128],
    "face-dirt": [128, 658, 128, 8],
    "face-stone": [256, 658, 128, 8],
    "face-hard": [384, 658, 128, 8],
    "face-wall": [0, 786, 128, 8],
    "ore-coal-0": [256, 256, 16, 10],
    "ore-coal-1": [272, 256, 16, 10],
    "ore-copper-0": [288, 256, 16, 10],
    "ore-copper-1": [304, 256, 16, 10],
    "ore-tin-0": [320, 256, 16, 10],
    "ore-tin-1": [336, 256, 16, 10],
    "ore-iron-0": [352, 256, 16, 10],
    "ore-iron-1": [368, 256, 16, 10],
    "ore-gold-0": [384, 256, 16, 10],
    "ore-gold-1": [400, 256, 16, 10],
    "ore-quartz-0": [416, 256, 16, 10],
    "ore-quartz-1": [432, 256, 16, 10],
    "ore-obsidian-0": [448, 256, 16, 10],
    "ore-obsidian-1": [464, 256, 16, 10],
    "ore-gem-0": [480, 256, 16, 10],
    "ore-gem-1": [496, 256, 16, 10],
    "find-geode": [0, 266, 16, 14],
    "find-fossil": [16, 266, 16, 14],
    "find-chest": [32, 266, 16, 14],
    "find-crystal": [48, 266, 16, 14],
    "crack-0": [64, 266, 16, 16],
    "crack-1": [80, 266, 16, 16],
    "crack-2": [96, 266, 16, 16],
    "rubble-0": [112, 266, 16, 16],
    "rubble-1": [128, 266, 16, 16],
    "rubble-2": [144, 266, 16, 16],
    "ore-anthracite-0": [160, 266, 16, 10],
    "ore-anthracite-1": [176, 266, 16, 10],
    "ore-silver-0": [192, 266, 16, 10],
    "ore-silver-1": [208, 266, 16, 10],
    "ore-fluorite-0": [224, 266, 16, 10],
    "ore-fluorite-1": [240, 266, 16, 10],
    "ore-mithril-0": [256, 266, 16, 10],
    "ore-mithril-1": [272, 266, 16, 10],
    "ore-cobalt-0": [0, 1562, 16, 10],
    "ore-cobalt-1": [16, 1562, 16, 10],
    "ore-moonstone-0": [32, 1562, 16, 10],
    "ore-moonstone-1": [48, 1562, 16, 10],
    "ore-platinum-0": [64, 1562, 16, 10],
    "ore-platinum-1": [80, 1562, 16, 10],
    "ore-adamantite-0": [96, 1562, 16, 10],
    "ore-adamantite-1": [112, 1562, 16, 10],
    "ore-orichalcum-0": [128, 1562, 16, 10],
    "ore-orichalcum-1": [144, 1562, 16, 10],
    "ore-sunstone-0": [160, 1562, 16, 10],
    "ore-sunstone-1": [176, 1562, 16, 10],
    "ore-starmetal-0": [192, 1562, 16, 10],
    "ore-starmetal-1": [208, 1562, 16, 10],
    "ore-void-0": [224, 1562, 16, 10],
    "ore-void-1": [240, 1562, 16, 10],
    "find-bigchest": [256, 1562, 16, 14]
  },
  "colours": { "dirt": ["#8e8ca4", "#6c6a84", "#4c4a62", "#272536"], "stone": ["#82a0d4", "#5d78b2", "#41588c", "#28365c"], "hard": ["#5269a6", "#3a4f84", "#283962", "#16203c"], "wall": ["#2f3759", "#232a45", "#191e33", "#0e1120"] },
  "period": 8,
  "blocks": [[1199, 1173, 1216, 1178], [1153, 1166, 1159, 1171], [1253, 1166, 1259, 1171], [1235, 1194, 1250, 1199]],
  "places": {
    "out": { "name": "Way out", "sprite": "rope", "at": [1198, 1123], "size": [20, 56], "base": 1178, "spot": [1208, 1196], "face": "up", "label": [1208, 1147], "to": "mountains" }
  },
  "props": [
    { "sprite": "lantern", "at": [1152, 1150], "size": [9, 22], "base": 1171 },
    { "sprite": "lantern", "at": [1252, 1150], "size": [9, 22], "base": 1171 },
    { "sprite": "crate", "at": [1234, 1184], "size": [18, 16], "base": 1199 }
  ]
};
var MINE4 = {
  "dir": "mine",
  "size": [2560, 2496],
  "core": [0, 0, 2560, 2496],
  "view": [124, 200],
  "spawn": [1288, 1276],
  "cell": 4,
  "ground": "ground4",
  "front": "front",
  "tile": "tile",
  "grid": [160, 156, 16],
  "start": [80, 78, 4.6, 3.4],
  "tiles": {
    "top-dirt": [128, 786, 128, 128],
    "top-stone": [256, 786, 128, 128],
    "top-hard": [384, 786, 128, 128],
    "top-wall": [0, 914, 128, 128],
    "fog": [0, 128, 128, 128],
    "floor": [128, 914, 128, 128],
    "face-dirt": [256, 914, 128, 8],
    "face-stone": [384, 914, 128, 8],
    "face-hard": [0, 1042, 128, 8],
    "face-wall": [128, 1042, 128, 8],
    "ore-coal-0": [256, 256, 16, 10],
    "ore-coal-1": [272, 256, 16, 10],
    "ore-copper-0": [288, 256, 16, 10],
    "ore-copper-1": [304, 256, 16, 10],
    "ore-tin-0": [320, 256, 16, 10],
    "ore-tin-1": [336, 256, 16, 10],
    "ore-iron-0": [352, 256, 16, 10],
    "ore-iron-1": [368, 256, 16, 10],
    "ore-gold-0": [384, 256, 16, 10],
    "ore-gold-1": [400, 256, 16, 10],
    "ore-quartz-0": [416, 256, 16, 10],
    "ore-quartz-1": [432, 256, 16, 10],
    "ore-obsidian-0": [448, 256, 16, 10],
    "ore-obsidian-1": [464, 256, 16, 10],
    "ore-gem-0": [480, 256, 16, 10],
    "ore-gem-1": [496, 256, 16, 10],
    "find-geode": [0, 266, 16, 14],
    "find-fossil": [16, 266, 16, 14],
    "find-chest": [32, 266, 16, 14],
    "find-crystal": [48, 266, 16, 14],
    "crack-0": [64, 266, 16, 16],
    "crack-1": [80, 266, 16, 16],
    "crack-2": [96, 266, 16, 16],
    "rubble-0": [112, 266, 16, 16],
    "rubble-1": [128, 266, 16, 16],
    "rubble-2": [144, 266, 16, 16],
    "ore-anthracite-0": [160, 266, 16, 10],
    "ore-anthracite-1": [176, 266, 16, 10],
    "ore-silver-0": [192, 266, 16, 10],
    "ore-silver-1": [208, 266, 16, 10],
    "ore-fluorite-0": [224, 266, 16, 10],
    "ore-fluorite-1": [240, 266, 16, 10],
    "ore-mithril-0": [256, 266, 16, 10],
    "ore-mithril-1": [272, 266, 16, 10],
    "ore-cobalt-0": [0, 1562, 16, 10],
    "ore-cobalt-1": [16, 1562, 16, 10],
    "ore-moonstone-0": [32, 1562, 16, 10],
    "ore-moonstone-1": [48, 1562, 16, 10],
    "ore-platinum-0": [64, 1562, 16, 10],
    "ore-platinum-1": [80, 1562, 16, 10],
    "ore-adamantite-0": [96, 1562, 16, 10],
    "ore-adamantite-1": [112, 1562, 16, 10],
    "ore-orichalcum-0": [128, 1562, 16, 10],
    "ore-orichalcum-1": [144, 1562, 16, 10],
    "ore-sunstone-0": [160, 1562, 16, 10],
    "ore-sunstone-1": [176, 1562, 16, 10],
    "ore-starmetal-0": [192, 1562, 16, 10],
    "ore-starmetal-1": [208, 1562, 16, 10],
    "ore-void-0": [224, 1562, 16, 10],
    "ore-void-1": [240, 1562, 16, 10],
    "find-bigchest": [256, 1562, 16, 14]
  },
  "colours": { "dirt": ["#b27a5a", "#8e583e", "#653a28", "#341c13"], "stone": ["#bc7e66", "#985a48", "#713f33", "#46241e"], "hard": ["#8e4c3c", "#6c3529", "#4d251d", "#2c1410"], "wall": ["#4b2b29", "#39201f", "#291717", "#190d0d"] },
  "period": 8,
  "blocks": [[1279, 1253, 1296, 1258], [1233, 1246, 1239, 1251], [1333, 1246, 1339, 1251], [1315, 1274, 1330, 1279]],
  "places": {
    "out": { "name": "Way out", "sprite": "rope", "at": [1278, 1203], "size": [20, 56], "base": 1258, "spot": [1288, 1276], "face": "up", "label": [1288, 1227], "to": "mountains" }
  },
  "props": [
    { "sprite": "lantern", "at": [1232, 1230], "size": [9, 22], "base": 1251 },
    { "sprite": "lantern", "at": [1332, 1230], "size": [9, 22], "base": 1251 },
    { "sprite": "crate", "at": [1314, 1264], "size": [18, 16], "base": 1279 }
  ]
};
var MINE5 = {
  "dir": "mine",
  "size": [2720, 2656],
  "core": [0, 0, 2720, 2656],
  "view": [124, 200],
  "spawn": [1368, 1356],
  "cell": 4,
  "ground": "ground5",
  "front": "front",
  "tile": "tile",
  "grid": [170, 166, 16],
  "start": [85, 83, 4.6, 3.4],
  "tiles": {
    "top-dirt": [256, 1042, 128, 128],
    "top-stone": [384, 1042, 128, 128],
    "top-hard": [0, 1170, 128, 128],
    "top-wall": [128, 1170, 128, 128],
    "fog": [0, 128, 128, 128],
    "floor": [256, 1170, 128, 128],
    "face-dirt": [384, 1170, 128, 8],
    "face-stone": [0, 1298, 128, 8],
    "face-hard": [128, 1298, 128, 8],
    "face-wall": [256, 1298, 128, 8],
    "ore-coal-0": [256, 256, 16, 10],
    "ore-coal-1": [272, 256, 16, 10],
    "ore-copper-0": [288, 256, 16, 10],
    "ore-copper-1": [304, 256, 16, 10],
    "ore-tin-0": [320, 256, 16, 10],
    "ore-tin-1": [336, 256, 16, 10],
    "ore-iron-0": [352, 256, 16, 10],
    "ore-iron-1": [368, 256, 16, 10],
    "ore-gold-0": [384, 256, 16, 10],
    "ore-gold-1": [400, 256, 16, 10],
    "ore-quartz-0": [416, 256, 16, 10],
    "ore-quartz-1": [432, 256, 16, 10],
    "ore-obsidian-0": [448, 256, 16, 10],
    "ore-obsidian-1": [464, 256, 16, 10],
    "ore-gem-0": [480, 256, 16, 10],
    "ore-gem-1": [496, 256, 16, 10],
    "find-geode": [0, 266, 16, 14],
    "find-fossil": [16, 266, 16, 14],
    "find-chest": [32, 266, 16, 14],
    "find-crystal": [48, 266, 16, 14],
    "crack-0": [64, 266, 16, 16],
    "crack-1": [80, 266, 16, 16],
    "crack-2": [96, 266, 16, 16],
    "rubble-0": [112, 266, 16, 16],
    "rubble-1": [128, 266, 16, 16],
    "rubble-2": [144, 266, 16, 16],
    "ore-anthracite-0": [160, 266, 16, 10],
    "ore-anthracite-1": [176, 266, 16, 10],
    "ore-silver-0": [192, 266, 16, 10],
    "ore-silver-1": [208, 266, 16, 10],
    "ore-fluorite-0": [224, 266, 16, 10],
    "ore-fluorite-1": [240, 266, 16, 10],
    "ore-mithril-0": [256, 266, 16, 10],
    "ore-mithril-1": [272, 266, 16, 10],
    "ore-cobalt-0": [0, 1562, 16, 10],
    "ore-cobalt-1": [16, 1562, 16, 10],
    "ore-moonstone-0": [32, 1562, 16, 10],
    "ore-moonstone-1": [48, 1562, 16, 10],
    "ore-platinum-0": [64, 1562, 16, 10],
    "ore-platinum-1": [80, 1562, 16, 10],
    "ore-adamantite-0": [96, 1562, 16, 10],
    "ore-adamantite-1": [112, 1562, 16, 10],
    "ore-orichalcum-0": [128, 1562, 16, 10],
    "ore-orichalcum-1": [144, 1562, 16, 10],
    "ore-sunstone-0": [160, 1562, 16, 10],
    "ore-sunstone-1": [176, 1562, 16, 10],
    "ore-starmetal-0": [192, 1562, 16, 10],
    "ore-starmetal-1": [208, 1562, 16, 10],
    "ore-void-0": [224, 1562, 16, 10],
    "ore-void-1": [240, 1562, 16, 10],
    "find-bigchest": [256, 1562, 16, 14]
  },
  "colours": { "dirt": ["#9a7ca2", "#7a5c84", "#573f60", "#2d1f33"], "stone": ["#a48cce", "#8169ac", "#5e4a86", "#3b2d58"], "hard": ["#6c4f9e", "#523b7d", "#3b2b5c", "#231837"], "wall": ["#3b2d51", "#2d233f", "#21192f", "#130e1c"] },
  "period": 8,
  "blocks": [[1359, 1333, 1376, 1338], [1313, 1326, 1319, 1331], [1413, 1326, 1419, 1331], [1395, 1354, 1410, 1359]],
  "places": {
    "out": { "name": "Way out", "sprite": "rope", "at": [1358, 1283], "size": [20, 56], "base": 1338, "spot": [1368, 1356], "face": "up", "label": [1368, 1307], "to": "mountains" }
  },
  "props": [
    { "sprite": "lantern", "at": [1312, 1310], "size": [9, 22], "base": 1331 },
    { "sprite": "lantern", "at": [1412, 1310], "size": [9, 22], "base": 1331 },
    { "sprite": "crate", "at": [1394, 1344], "size": [18, 16], "base": 1359 }
  ]
};
var MINE6 = {
  "dir": "mine",
  "size": [2880, 2816],
  "core": [0, 0, 2880, 2816],
  "view": [124, 200],
  "spawn": [1448, 1436],
  "cell": 4,
  "ground": "ground6",
  "front": "front",
  "tile": "tile",
  "grid": [180, 176, 16],
  "start": [90, 88, 4.6, 3.4],
  "tiles": {
    "top-dirt": [384, 1298, 128, 128],
    "top-stone": [0, 1426, 128, 128],
    "top-hard": [128, 1426, 128, 128],
    "top-wall": [256, 1426, 128, 128],
    "fog": [0, 128, 128, 128],
    "floor": [384, 1426, 128, 128],
    "face-dirt": [0, 1554, 128, 8],
    "face-stone": [128, 1554, 128, 8],
    "face-hard": [256, 1554, 128, 8],
    "face-wall": [384, 1554, 128, 8],
    "ore-coal-0": [256, 256, 16, 10],
    "ore-coal-1": [272, 256, 16, 10],
    "ore-copper-0": [288, 256, 16, 10],
    "ore-copper-1": [304, 256, 16, 10],
    "ore-tin-0": [320, 256, 16, 10],
    "ore-tin-1": [336, 256, 16, 10],
    "ore-iron-0": [352, 256, 16, 10],
    "ore-iron-1": [368, 256, 16, 10],
    "ore-gold-0": [384, 256, 16, 10],
    "ore-gold-1": [400, 256, 16, 10],
    "ore-quartz-0": [416, 256, 16, 10],
    "ore-quartz-1": [432, 256, 16, 10],
    "ore-obsidian-0": [448, 256, 16, 10],
    "ore-obsidian-1": [464, 256, 16, 10],
    "ore-gem-0": [480, 256, 16, 10],
    "ore-gem-1": [496, 256, 16, 10],
    "find-geode": [0, 266, 16, 14],
    "find-fossil": [16, 266, 16, 14],
    "find-chest": [32, 266, 16, 14],
    "find-crystal": [48, 266, 16, 14],
    "crack-0": [64, 266, 16, 16],
    "crack-1": [80, 266, 16, 16],
    "crack-2": [96, 266, 16, 16],
    "rubble-0": [112, 266, 16, 16],
    "rubble-1": [128, 266, 16, 16],
    "rubble-2": [144, 266, 16, 16],
    "ore-anthracite-0": [160, 266, 16, 10],
    "ore-anthracite-1": [176, 266, 16, 10],
    "ore-silver-0": [192, 266, 16, 10],
    "ore-silver-1": [208, 266, 16, 10],
    "ore-fluorite-0": [224, 266, 16, 10],
    "ore-fluorite-1": [240, 266, 16, 10],
    "ore-mithril-0": [256, 266, 16, 10],
    "ore-mithril-1": [272, 266, 16, 10],
    "ore-cobalt-0": [0, 1562, 16, 10],
    "ore-cobalt-1": [16, 1562, 16, 10],
    "ore-moonstone-0": [32, 1562, 16, 10],
    "ore-moonstone-1": [48, 1562, 16, 10],
    "ore-platinum-0": [64, 1562, 16, 10],
    "ore-platinum-1": [80, 1562, 16, 10],
    "ore-adamantite-0": [96, 1562, 16, 10],
    "ore-adamantite-1": [112, 1562, 16, 10],
    "ore-orichalcum-0": [128, 1562, 16, 10],
    "ore-orichalcum-1": [144, 1562, 16, 10],
    "ore-sunstone-0": [160, 1562, 16, 10],
    "ore-sunstone-1": [176, 1562, 16, 10],
    "ore-starmetal-0": [192, 1562, 16, 10],
    "ore-starmetal-1": [208, 1562, 16, 10],
    "ore-void-0": [224, 1562, 16, 10],
    "ore-void-1": [240, 1562, 16, 10],
    "find-bigchest": [256, 1562, 16, 14]
  },
  "colours": { "dirt": ["#6c5c54", "#4f433d", "#37302a", "#1c1814"], "stone": ["#5d595b", "#444042", "#2f2c2e", "#1a1819"], "hard": ["#403c3e", "#2d2a2c", "#1f1c1e", "#100f10"], "wall": ["#272325", "#1c191a", "#141213", "#0a0909"] },
  "period": 8,
  "blocks": [[1439, 1413, 1456, 1418], [1393, 1406, 1399, 1411], [1493, 1406, 1499, 1411], [1475, 1434, 1490, 1439]],
  "places": {
    "out": { "name": "Way out", "sprite": "rope", "at": [1438, 1363], "size": [20, 56], "base": 1418, "spot": [1448, 1436], "face": "up", "label": [1448, 1387], "to": "mountains" }
  },
  "props": [
    { "sprite": "lantern", "at": [1392, 1390], "size": [9, 22], "base": 1411 },
    { "sprite": "lantern", "at": [1492, 1390], "size": [9, 22], "base": 1411 },
    { "sprite": "crate", "at": [1474, 1424], "size": [18, 16], "base": 1439 }
  ]
};

// js/game/night.js
var HOUR = 60 * 60 * 1e3;
var DAY3 = 24 * HOUR;
var fmt = null;
function wall(now) {
  if (!fmt || fmt.resolvedOptions().timeZone !== T.night.zone) {
    fmt = new Intl.DateTimeFormat("en-US", { timeZone: T.night.zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
  }
  const p = Object.fromEntries(fmt.formatToParts(now).map((x) => [x.type, x.value]));
  return Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour) % 24, Number(p.minute), Number(p.second)) + (now % 1e3 + 1e3) % 1e3;
}
var hourOf = (now) => (wall(now) % DAY3 + DAY3) % DAY3 / HOUR;
function isNight(now) {
  const h = hourOf(now);
  const { from, to } = T.night;
  return from > to ? h >= from || h < to : h >= from && h < to;
}
var nightLife = (now) => Number.isFinite(now) && featureOn("nightlife") && isNight(now);
function nightKey(now) {
  if (!isNight(now)) return null;
  const w = wall(now);
  return new Date(hourOf(now) >= T.night.from ? w : w - DAY3).toISOString().slice(0, 10);
}
function marketOffers(key) {
  if (!key) return [];
  const { count, countWeights, pool } = T.night.market;
  const rng = makeRng(hashSeed("night-market", key));
  const n = count[rng.weighted(countWeights)];
  const left = pool.slice();
  const out = [];
  while (out.length < n && left.length) out.push(left.splice(rng.weighted(left.map((o) => o.weight)), 1)[0]);
  return out.map((o) => {
    if (!o.pick) return o;
    const ids = Object.keys(CARDS).filter((id) => CARDS[id].kind === o.pick.kind && (!o.pick.rarity || CARDS[id].rarity === o.pick.rarity) && !CARDS[id].made && !CARDS[id].run).sort();
    const card = ids[makeRng(hashSeed("night-market", key, o.id)).int(ids.length)];
    return { ...o, card, coins: o.prices?.[card] ?? o.coins };
  });
}
var marketOffer = (now, id) => marketOffers(nightKey(now)).find((o) => o.id === id) || null;
function marketLeft(save, now, offer) {
  const key = nightKey(now);
  const bought = key && save.night?.key === key ? save.night.bought[offer.id] || 0 : 0;
  return Math.max(0, offer.limit - bought);
}

// js/game/boots.js
var BOOTS2 = "swift_boots";
var bootsIn = (kind) => T.boots?.mine?.[kind] || 0;
function rollBoots(seed, day, cell, kind, floor = 1) {
  const pct = bootsIn(kind);
  if (!(pct > 0)) return null;
  const rng = makeRng(floor > 1 ? hashSeed(seed, "mine-relic", day, cell, floor) : hashSeed(seed, "mine-relic", day, cell));
  return rng.next() * 100 < pct ? BOOTS2 : null;
}

// js/game/relics.js
var RELICS = Object.keys(T.relics.list);
var relicsOf = (floor) => RELICS.filter((id) => T.relics.list[id].floor === floor);
var relicIn = (floor) => T.relics.chest[floor] || 0;
function rollRelic2(seed, day, cell, kind, floor = 1) {
  const pct = kind === "chest" ? relicIn(floor) : kind === "bigchest" ? relicIn(floor) * 2 : 0;
  const ids = relicsOf(floor);
  if (!(pct > 0) || !ids.length) return null;
  const rng = makeRng(hashSeed(seed, "mine-relic2", day, cell, floor));
  return rng.next() * 100 < pct ? rng.pick(ids) : null;
}
function charmOn(save, day, cell, floor, now, pct = treasurePct(save, "geodePct", now)) {
  return pct > 0 && makeRng(hashSeed(save.seed, "mine-geode", day, cell, floor)).next() * 100 < pct;
}
var withCharm = (r, save, day, cell, floor, now, pct) => charmOn(save, day, cell, floor, now, pct) ? { ...r, cards: [...r.cards, "geode"] } : r;

// js/game/minetreasure.js
var MINE_TREASURES = CARD_IDS.filter((id) => CARDS[id].kind === "treasure" && CARDS[id].source === "mine");
var diceOf = (what, seed, day, cell, floor = 1) => makeRng(floor > 1 ? hashSeed(seed, what, day, cell, floor) : hashSeed(seed, what, day, cell));
function rollTreasure(seed, day, cell, floor = 1) {
  if (!MINE_TREASURES.length) return null;
  const rng = diceOf("mine-treasure", seed, day, cell, floor);
  return rng.next() * T.mining.treasureIn < 1 ? rng.pick(MINE_TREASURES) : null;
}
var fortuneOn = (seed, day, cell, floor, pct) => pct > 0 && diceOf("mine-fortune", seed, day, cell, floor).next() * 100 < pct;
function withFortune(r, seed, day, cell, floor, pct) {
  return r.cards.length && fortuneOn(seed, day, cell, floor, pct) ? { ...r, cards: [...r.cards, ...r.cards] } : r;
}
function fossilXp(xp, pct, seed, ...key) {
  if (!(pct > 0) || !(xp > 0)) return xp;
  const more = xp * pct / 100, whole5 = Math.floor(more);
  return xp + whole5 + (makeRng(hashSeed(seed, "mine-xp", ...key)).next() < more - whole5 ? 1 : 0);
}
var rockXp = (xp, pct, seed, day, cell, floor = 1) => fossilXp(xp, pct, seed, day, cell, ...floor > 1 ? [floor] : []);
function claimTreasures(save, op) {
  const out = [], seen = /* @__PURE__ */ new Set();
  for (const c of Array.isArray(op.claims) ? op.claims : []) {
    const [day, cell, n, broke, at2 = 1] = Array.isArray(c) ? c : [];
    if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isInteger(cell) || !Number.isInteger(n) || !isFloor(at2)) continue;
    const kind = mineLayout(day, at2).kinds[cell];
    if (!isRock(kind)) continue;
    const key = gotKey(day, at2), at22 = `${key}#${cell}`;
    if (seen.has(at22) || save.mining?.got?.[key]?.includes(cell)) continue;
    seen.add(at22);
    if (!broke || kind === "gate") continue;
    const id = rollTreasure(save.seed, day, cell, at2);
    if (id) out.push({ id, day, cell, floor: at2 });
    const boots2 = rollBoots(save.seed, day, cell, kind, at2);
    if (boots2) out.push({ id: boots2, day, cell, floor: at2 });
    const relic = rollRelic2(save.seed, day, cell, kind, at2);
    if (relic) out.push({ id: relic, day, cell, floor: at2 });
  }
  return out;
}

// js/game/mineitems.js
var K = () => T.mining.kit;
var BLAST_KINDS = ["dynamite", "charge", "drill"];
var USE_KINDS = ["flare", "ladder", "warp", "tonic", "bell", "brew"];
var DEEP_ITEMS = ["flare", "ladder", "drill", "tonic", "bell", "brew", "warp", "charge"];
var DIRS = ["up", "down", "left", "right"];
var FLARE_CELL = 65535;
var runs = (save, kind, now) => (save?.mining?.[kind] || 0) > now;
var tonicTimes = (save, now) => runs(save, "tonic", now) ? K().tonic.times : 1;
var bellOn = (save, day, floor, now) => {
  const b = save?.mining?.bell;
  return !!b && b.day === day && b.floor === floor && b.until > now;
};
var fortuneAt = (save, now) => treasurePct(save, "fortunePct", now) + (runs(save, "brew", now) ? K().brew.pct : 0);
var flareWhy = (day, floor) => mineLayout(day, floor).gate === null ? "There is no way down from this floor." : "";
var FLARE_LIT = "A flare burns on this floor already today.";
var FLARE_OPEN = "The way down is open already.";
function useItem(s, kind, floor, op, ctx) {
  const k = K()[kind], now = ctx.now, day = ctx.dateKey;
  if (kind === "flare") {
    const why = flareWhy(day, floor);
    if (why) throw new Error(why);
    if (!op.lit) throw new Error(FLARE_LIT);
    return {};
  }
  if (kind === "ladder") {
    const to = s.mining.down?.[day] || 1;
    if (to <= floor) throw new Error(to > 1 ? "You are as deep as you went today." : "Climb down a floor first: the ladder goes to the deepest you reached today.");
    return { to };
  }
  if (kind === "warp") return {};
  if (kind === "bell") {
    const from2 = bellOn(s, day, floor, now) ? s.mining.bell.until : now;
    if (from2 + k.ms > now + k.most) throw new Error("The bell is still ringing.");
    s.mining.bell = { day, floor, until: from2 + k.ms };
    return { until: s.mining.bell.until };
  }
  const from = Math.max(now, s.mining[kind] || 0);
  if (from + k.ms > now + k.most) throw new Error(kind === "tonic" ? "You have had enough tonic for now." : "You have had enough brew for now.");
  s.mining[kind] = from + k.ms;
  return { until: s.mining[kind] };
}
function drillCells(lay, hits, cell, dir) {
  const { g } = lay;
  const [dx, dy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir] || [0, 0];
  if (!dx && !dy) return [];
  const out = [];
  let x = cell % g.cols, y = Math.floor(cell / g.cols);
  for (let n = 0; n < K().drill.length; n++, x += dx, y += dy) {
    if (x < 1 || y < 1 || x >= g.cols - 1 || y >= g.rows - 1) break;
    const i = y * g.cols + x;
    if (lay.kinds[i] === "wall") break;
    if (isRock(lay.kinds[i]) && i !== lay.gate && !broken(lay, hits, i)) out.push(i);
  }
  return out;
}

// js/game/minework.js
var M = () => T.mining;
function smeltPrice(id, n = 1) {
  const r = Object.hasOwn(M().smelt, id) ? M().smelt[id] : null;
  return r ? { coins: 0, needs: Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v * n])) } : null;
}
var SUPPLIES = ["support", "lantern", "rail", "dynamite"];
var KIT_KINDS = [...SUPPLIES, ...DEEP_ITEMS];
var KIT_NAMES = {
  support: "Support",
  lantern: "Lantern",
  rail: "Rails",
  dynamite: "Dynamite",
  flare: "Flare",
  ladder: "Rope Ladder",
  drill: "Drill",
  tonic: "Miner's Tonic",
  bell: "Echo Bell",
  brew: "Lucky Brew",
  warp: "Warp Stone",
  charge: "Blasting Charge"
};
function kitPrice(kind, n = 1) {
  const k = KIT_KINDS.includes(kind) ? M().kit[kind] : null;
  return k ? { coins: 0, needs: Object.fromEntries(Object.entries(k.needs).map(([id, v]) => [id, v * n])) } : null;
}
var THING_CODE = { support: "s", lantern: "l", rail: "r" };
var CODE_THING = { s: "support", l: "lantern", r: "rail" };
var near = (i, j, r, g) => {
  const [x, y] = cellXY(i, g), [u, v] = cellXY(j, g);
  return (x - u) ** 2 + (y - v) ** 2 <= r * r;
};
function hitTimes(things, cell, g = geoOf(1)) {
  const k = M().kit.support;
  for (const [j, what] of things || []) if (what === "support" && near(cell, j, k.r, g)) return k.times;
  return 1;
}
var canPut = (lay, hits, things, cell, reached) => Number.isInteger(cell) && reached.has(cell) && cellXY(cell, lay.g)[1] < lay.g.rows - 1 && cell !== lay.gate && cell !== lay.g.rope && !things.has(cell);
var blastHard = (kind = "dynamite") => M().kit[kind]?.hard ?? Infinity;
var tooHardFor = (lay, cell, kind = "dynamite") => hardAt(lay, cell) > blastHard(kind);
function blastCells(lay, hits, cell, kind = "dynamite") {
  const r = M().kit[kind].r, most = blastHard(kind);
  const { g } = lay;
  const [x, y] = cellXY(cell, g);
  const out = [];
  for (let dy = -Math.floor(r); dy <= Math.floor(r); dy++) {
    for (let dx = -Math.floor(r); dx <= Math.floor(r); dx++) {
      const nx = x + dx, ny = y + dy;
      if (dx * dx + dy * dy > r * r || nx < 1 || ny < 1 || nx >= g.cols - 1 || ny >= g.rows - 1) continue;
      const i = ny * g.cols + nx;
      if (isRock(lay.kinds[i]) && i !== lay.gate && !broken(lay, hits, i) && hardAt(lay, i) <= most) out.push(i);
    }
  }
  return out;
}
var toolCells = (lay, hits, cell, tool, dir) => tool === "drill" ? drillCells(lay, hits, cell, dir) : blastCells(lay, hits, cell, tool);
var O = () => M().orders;
var worthOf = (id) => CARDS[id] ? coinsOf({ id, n: 0, q: {}, xp: 0 }) : 0;
function orderAt(id, level) {
  const o = O().list.find((x) => x.id === id);
  if (!o) return null;
  const needs2 = Object.fromEntries(Object.entries(o.needs).map(([k, n]) => [k, Math.max(1, Math.round(n * (1 + level * O().grow)))]));
  const worth = Object.entries(needs2).reduce((a, [k, n]) => a + worthOf(k) * n, 0);
  return { id, name: o.name, needs: needs2, coins: Math.round(worth * O().coinsPct / 100 / 5) * 5, xp: Math.round(worth * O().xpPct / 100) };
}
var ordersFor = (level) => O().list.filter((o) => o.from <= level).map((o) => o.id);
function drawOrder(seed, day, slot, roll, level, not) {
  const ids = ordersFor(level).filter((id) => !not.includes(id));
  const pool = ids.length ? ids : ordersFor(level);
  return pool[makeRng(hashSeed(seed, "order", day, slot, roll)).int(pool.length)];
}
function orderPack(seed, day, slot, roll, level) {
  const packs = Object.entries(O().pack);
  if (level < O().packFrom) return packs[0][0];
  let r = makeRng(hashSeed(seed, "order-pack", day, slot, roll)).next() * packs.reduce((a, [, n]) => a + n, 0);
  for (const [pack, n] of packs) {
    if (r < n) return pack;
    r -= n;
  }
  return packs[0][0];
}
var orderGift = (save, day, slot, roll, level) => drawBonus(save, makeRng(hashSeed(save.seed, "order-gift", day, slot, roll)), { pack: orderPack(save.seed, day, slot, roll, level) });
function boardOf(save, day) {
  const b = save.mining?.orders;
  if (b && b.day === day) return b;
  const level = miningInfo(save.mining?.xp).level;
  const ids = [];
  for (let k = 0; k < O().count; k++) ids.push(drawOrder(save.seed, day, k, 0, level, ids));
  return { day, level, ids, rolls: ids.map(() => 0), done: ids.map(() => false), rerolls: 0, gifts: ids.map((id, k) => orderGift(save, day, k, 0, level)) };
}
function ordersDay(s, day) {
  if (typeof day !== "string" || !s.mining || !isOpen(s, "mountains")) return;
  const b = s.mining.orders;
  if (b?.day === day && b.gifts) return;
  s.mining.orders = b?.day === day ? { ...b, gifts: boardOrders(s, day).map((o) => o.gift) } : boardOf(s, day);
}
function boardOrders(save, day) {
  const b = boardOf(save, day), fossil = treasurePct(save, "mineXpPct"), seal = treasurePct(save, "orderPct");
  return b.ids.map((id, slot) => {
    const o = orderAt(id, b.level);
    return { slot, ...o, ...o ? { xp: fossilXp(o.xp, fossil, save.seed, "order", day, slot, b.rolls[slot]), coins: sealed(o.coins, seal) } : {}, gift: b.gifts?.[slot] || orderGift(save, day, slot, b.rolls[slot], b.level), done: !!b.done[slot] };
  });
}
var sealed = (coins, pct) => pct > 0 ? Math.round(coins * (100 + pct) / 100 / 5) * 5 : coins;
var rerollCost = (save, day) => boardOf(save, day).rerolls ? O().reroll : 0;
function rerolled(save, day, slot) {
  const b = boardOf(save, day);
  const rolls = b.rolls.map((r, k) => k === slot ? r + 1 : r);
  const ids = b.ids.map((id, k) => k === slot ? drawOrder(save.seed, day, slot, rolls[slot], b.level, b.ids) : id);
  const gifts = b.ids.map((id, k) => k === slot ? orderGift(save, day, k, rolls[k], b.level) : b.gifts?.[k] || orderGift(save, day, k, b.rolls[k], b.level));
  return { ...b, ids, rolls, done: [...b.done], rerolls: b.rerolls + 1, gifts };
}
var scrapPrice = (id) => CARDS[id]?.kind === "material" && CARDS[id].source !== "jeweler" && CARDS[id].rarity !== "event" && id !== T.upgrade.charm ? Math.floor(coinsOf({ id, n: 0, q: {}, xp: 0 }) * M().scrapPct / 100) : 0;

// js/game/pickaxes.js
var P = () => T.pickaxes.tiers;
var PICK_IDS = Object.keys(T.pickaxes.tiers);
function pickOf(save) {
  const id = typeof save?.mining?.pick === "string" && Object.hasOwn(P(), save.mining.pick) ? save.mining.pick : PICK_IDS[0];
  return { id, ...P()[id] };
}
var pickUnits = (id) => Math.round(P()[id].power * UNIT);
var pickHard = (id) => P()[id]?.hardness ?? 0;
var swingHits = (save, things, cell, lay, now = Date.now()) => swingCut(save, hardAt(lay, cell), now) * tonicTimes(save, now) * hitTimes(things, cell, lay.g);
function swingCut(save, rock, now = Date.now()) {
  const id = pickOf(save).id, units = pickUnits(id), pick = pickHard(id);
  let n = hardCut(units, pick, rock);
  if (!n && rock <= pick + treasurePct(save, "tipHard", now)) n = Math.floor(units / T.relics.tipCut);
  const more = n ? treasurePct(save, "swingPct", now) : 0;
  return more > 0 ? Math.floor(n * (100 + more) / 100) : n;
}
var pickBefore = (id) => PICK_IDS.indexOf(id) > 0 ? PICK_IDS[PICK_IDS.indexOf(id) - 1] : null;
function pickPrice(id) {
  if (typeof id !== "string" || !Object.hasOwn(P(), id) || !pickBefore(id)) return null;
  return { coins: P()[id].coins || 0, needs: { ...P()[id].needs || {} } };
}
var pickHeld = (save, id) => PICK_IDS.indexOf(id) >= 0 && PICK_IDS.indexOf(id) <= PICK_IDS.indexOf(pickOf(save).id);
var pickLevelOk = (save, id) => miningInfo(save?.mining?.xp).level >= (P()[id]?.level ?? Infinity);
function pickWhy(save, id) {
  const price = pickPrice(id);
  if (!price) return "The tool shed makes no such pickaxe.";
  const p = P()[id];
  if (pickHeld(save, id)) return `You have the ${p.name} or a better one.`;
  const before2 = pickBefore(id);
  if (pickOf(save).id !== before2) return `It is made from the ${P()[before2].name}.`;
  if (!pickLevelOk(save, id)) return `${p.name}: Mining level ${p.level} first.`;
  const short = Object.entries(price.needs).filter(([k, n]) => heldOf(save, k) < n);
  if (short.length) return `It takes ${short.map(([k, n]) => `${n - heldOf(save, k)} more ${CARDS[k].name}`).join(" and ")}.`;
  if ((save.coins || 0) < price.coins) return `You need ${price.coins - (save.coins || 0)} more coins.`;
  return "";
}

// js/game/bonus.js
var B2 = () => T.bonus;
var rowsAt = (rows, level) => rows.filter(([from, id]) => from <= level && CARDS[id]).slice(-B2().recent);
function nextPick(save) {
  if (!isOpen(save, "mountains")) return null;
  const next = PICK_IDS[PICK_IDS.indexOf(pickOf(save).id) + 1];
  return next && pickPrice(next) ? next : null;
}
function partFrom(id) {
  const row = B2().ores.find(([, x]) => x === id);
  if (row) return row[0];
  const smelt = T.mining?.smelt?.[id];
  if (smelt) {
    const of = Object.keys(smelt).map(partFrom).filter(Number.isFinite);
    return of.length ? Math.max(...of) : Infinity;
  }
  const mined = Object.values(T.mining?.loot || {}).some((list) => list.some(([x]) => x === id));
  return mined ? Infinity : Math.min(...B2().ores.map(([lv]) => lv));
}
var pickParts = (save, level) => {
  const next = nextPick(save);
  return next ? Object.entries(pickPrice(next).needs).filter(([id]) => partFrom(id) <= level) : [];
};
function bonusKinds(save, { level = playerLevel(save) } = {}) {
  const w = B2().weights, out = [["pack", w.pack]];
  if (isOpen(save, "mountains")) {
    if (pickParts(save, level).length) out.push(["pick", w.pick]);
    if (rowsAt(B2().ores, level).length) out.push(["ore", w.ore]);
    if (rowsAt(B2().geodes, level).length) out.push(["geode", w.geode]);
  }
  if (isOpen(save, "magic")) out.push(["dust", w.dust]);
  return out;
}
function drawBonus(save, rng, { pack, level = playerLevel(save) }) {
  const kinds = bonusKinds(save, { level });
  let r = rng.next() * kinds.reduce((a, [, w]) => a + w, 0), kind = kinds[0][0];
  for (const [k, w] of kinds) {
    if (r < w) {
      kind = k;
      break;
    }
    r -= w;
  }
  const between = ([, id, lo, hi]) => ({ cards: { [id]: lo + rng.int(hi - lo + 1) } });
  if (kind === "pick") {
    const needs2 = pickParts(save, level);
    const short = needs2.filter(([id2, n2]) => heldOf(save, id2) < n2);
    const [id, n] = (short.length ? short : needs2)[rng.int((short.length ? short : needs2).length)];
    return { cards: { [id]: Math.max(1, Math.ceil(n / B2().pickShare)) } };
  }
  if (kind === "ore") {
    const rows = rowsAt(B2().ores, level);
    return between(rows[rng.int(rows.length)]);
  }
  if (kind === "geode") {
    const rows = rowsAt(B2().geodes, level);
    return between(rows[rng.int(rows.length)]);
  }
  if (kind === "dust") return { dust: B2().dust[0] + Math.round(B2().dust[1] * playerLevel(save)) };
  return { packs: { [pack]: 1 } };
}
function giveBonus(s, gift, now) {
  for (const [id, n] of Object.entries(gift?.packs || {})) s.packs[id] = (s.packs[id] || 0) + n;
  for (const [id, n] of Object.entries(gift?.cards || {})) for (let k = 0; k < n; k++) putStack(s, { id }, now);
  if (gift?.dust > 0) s.dust = (s.dust || 0) + gift.dust;
}
function isBonus(g) {
  if (!g || typeof g !== "object" || Array.isArray(g) || Object.keys(g).length !== 1) return false;
  if ("dust" in g) return Number.isSafeInteger(g.dust) && g.dust > 0;
  const of = g.packs || g.cards, list = of && typeof of === "object" && !Array.isArray(of) ? Object.entries(of) : [];
  return list.length === 1 && list.every(([id, n]) => Number.isSafeInteger(n) && n > 0 && Object.hasOwn(g.packs ? T.packs : CARDS, id));
}

// js/game/mine.js
var M2 = () => T.mining;
var lastFloor = () => 1 + Object.keys(M2().floors || {}).length;
var isFloor = (f) => Number.isInteger(f) && f >= 1 && f <= lastFloor();
var floorMore = (f) => ({ hp: M2().deeper.hp ** (f - 1), hard: M2().deeper.hard * (f - 1), xp: M2().deeper.xp ** (f - 1) });
var floorTune = (f) => ({ ...f > 1 ? M2().floors[f] : { level: 1, bands: M2().bands, caverns: M2().caverns, pockets: M2().pockets, finds: M2().finds, findsFrom: M2().findsFrom, ores: M2().ores, gate: M2().gate }, ...floorMore(f) });
var SCENE_OF = { 1: MINE, 2: MINE2, 3: MINE3, 4: MINE4, 5: MINE5, 6: MINE6 };
var floorScene = (f) => SCENE_OF[f] || (f > 1 ? MINE2 : MINE);
var geos = /* @__PURE__ */ new Map();
function geoOf(floor = 1) {
  if (geos.has(floor)) return geos.get(floor);
  const S = floorScene(floor);
  const [cols, rows, cell] = S.grid;
  const [sx, sy, srx, sry] = S.start;
  const maxD = Math.max(...[[0, 0], [cols, 0], [0, rows], [cols, rows]].map(([x, y]) => Math.hypot(x - sx, y - sy)));
  const exit = S.exit || [];
  const rope = exit.length ? null : Math.floor(sy) * cols + Math.floor(sx);
  const g = { floor, cols, rows, cell, size: cols * rows, start: exit.length ? (rows - 1) * cols + exit[0] : rope, exit, rope, sx, sy, srx, sry, maxD };
  geos.set(floor, g);
  return g;
}
var G1 = geoOf(1);
var [COLS, ROWS, CELL] = [G1.cols, G1.rows, G1.cell];
var SIZE = G1.size;
var isRock = (kind) => Object.prototype.hasOwnProperty.call(M2().hp, kind);
var UNIT = 8;
var HIT_MOST = 1e4;
var hpOf = (kind, floor = 1) => isRock(kind) ? M2().hp[kind] * UNIT * floorMore(floor).hp : kind === "wall" ? Infinity : 0;
var hpAt = (lay, i) => hpOf(lay.kinds[i], lay.floor);
var xpOf = (kind, floor = 1) => (M2().xp[kind] || 0) * floorMore(floor).xp;
var hardOf = (kind, floor = 1) => isRock(kind) ? M2().hardness[kind] + floorMore(floor).hard : Infinity;
var hardAt = (lay, i) => hardOf(lay.kinds[i], lay.floor);
var hardCut = (units, pick, rock) => rock <= pick ? units : rock === pick + 1 ? Math.floor(units / 2) : 0;
var ORE_KINDS = ["coal", "copper", "tin", "iron", "gold", "quartz", "obsidian", "gem"];
var DEEP_KINDS = ["anthracite", "silver", "fluorite", "mithril", "cobalt", "moonstone", "platinum", "adamantite", "orichalcum", "sunstone", "starmetal", "void"];
var FIND_KINDS = ["geode", "fossil", "chest", "crystal", "bigchest"];
var BASE_KINDS = ["dirt", "stone", "hard"];
var ROCK_KINDS = [...BASE_KINDS, ...ORE_KINDS, ...DEEP_KINDS, ...FIND_KINDS, "gate"];
var ALL_ORES = [...ORE_KINDS, ...DEEP_KINDS];
var at = (cx, cy, g = G1) => cy * g.cols + cx;
var cellXY = (i, g = G1) => [i % g.cols, Math.floor(i / g.cols)];
function sides(i, g = G1) {
  const [x, y] = cellXY(i, g);
  const out = [];
  if (x > 0) out.push(i - 1);
  if (x < g.cols - 1) out.push(i + 1);
  if (y > 0) out.push(i - g.cols);
  if (y < g.rows - 1) out.push(i + g.cols);
  return out;
}
function round8(i, g = G1) {
  const [x, y] = cellXY(i, g);
  const out = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if ((dx || dy) && x + dx >= 0 && y + dy >= 0 && x + dx < g.cols && y + dy < g.rows) out.push(at(x + dx, y + dy, g));
    }
  }
  return out;
}
var inStart = (cx, cy, g) => ((cx + 0.5 - g.sx) / g.srx) ** 2 + ((cy + 0.5 - g.sy) / g.sry) ** 2 <= 1;
var depthOf = (cx, cy, g = G1) => Math.min(1, Math.hypot(cx + 0.5 - g.sx, cy + 0.5 - g.sy) / g.maxD);
function vnoise(seed, x, y, size) {
  const v = (i2, j2) => hashSeed(seed, i2, j2) / 4294967296;
  const gx = x / size, gy = y / size;
  const i = Math.floor(gx), j = Math.floor(gy);
  let fx = gx - i, fy = gy - j;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const top = v(i, j) + (v(i + 1, j) - v(i, j)) * fx;
  const bot = v(i, j + 1) + (v(i + 1, j + 1) - v(i, j + 1)) * fx;
  return top + (bot - top) * fy;
}
var layouts = /* @__PURE__ */ new Map();
function mineLayout(day, floor = 1) {
  const key = `${day}/${floor}`;
  if (layouts.has(key)) return layouts.get(key);
  const g = geoOf(floor), F5 = floorTune(floor);
  const { cols: COLS2, rows: ROWS2, size: SIZE2 } = g;
  const seeds = floor > 1 ? [day, floor] : [day];
  const rng = makeRng(hashSeed("mine", ...seeds));
  const nseed = hashSeed("mine-rock", ...seeds);
  const depth = (cx, cy) => depthOf(cx, cy, g);
  const xy = (i) => cellXY(i, g);
  const side = (i) => sides(i, g);
  const kinds = new Array(SIZE2);
  const border = (cx, cy) => cx === 0 || cx === COLS2 - 1 || cy === 0 || cy === ROWS2 - 1;
  for (let cy = 0; cy < ROWS2; cy++) {
    for (let cx = 0; cx < COLS2; cx++) {
      const i = at(cx, cy, g);
      if (cy === ROWS2 - 1 && g.exit.includes(cx)) kinds[i] = "open";
      else if (border(cx, cy)) kinds[i] = "wall";
      else if (inStart(cx, cy, g)) kinds[i] = "open";
      else {
        const d = depth(cx, cy);
        const v = vnoise(nseed, cx, cy, 6) * 0.7 + vnoise(nseed + 1, cx, cy, 2.5) * 0.3;
        const band = F5.bands.find((x) => d < x.to) || F5.bands.at(-1);
        kinds[i] = v < band.dirt ? "dirt" : v > 1 - band.hard ? "hard" : "stone";
      }
    }
  }
  const inside = (cx, cy) => cx > 0 && cy > 0 && cx < COLS2 - 1 && cy < ROWS2 - 1;
  const rockAt = (i) => BASE_KINDS.includes(kinds[i]);
  const span = ([lo, hi]) => lo + rng.int(hi - lo + 1);
  const caves = [];
  for (let n = span(F5.caverns), tries = 0; caves.length < n && tries < 500; tries++) {
    const cx = 4 + rng.int(COLS2 - 8), cy = 3 + rng.int(ROWS2 - 10);
    const d = depth(cx, cy);
    if (d < 0.18 || caves.some((c) => Math.hypot(c.cx - cx, c.cy - cy) < 12)) continue;
    caves.push({ cx, cy, rx: 1.6 + rng.next() * 2.6, ry: 1.3 + rng.next() * 1.8, d });
  }
  for (const c of caves) {
    const near2 = [];
    for (let cy = Math.max(1, Math.floor(c.cy - c.ry - 2)); cy <= Math.min(ROWS2 - 2, Math.ceil(c.cy + c.ry + 2)); cy++) {
      for (let cx = Math.max(1, Math.floor(c.cx - c.rx - 2)); cx <= Math.min(COLS2 - 2, Math.ceil(c.cx + c.rx + 2)); cx++) {
        const wob = vnoise(nseed + 7, cx, cy, 1.5) * 0.5;
        if (((cx - c.cx) / c.rx) ** 2 + ((cy - c.cy) / c.ry) ** 2 <= 0.75 + wob) kinds[at(cx, cy, g)] = "open";
        else near2.push(at(cx, cy, g));
      }
    }
    if (rng.next() < 0.45) kinds[at(c.cx, c.cy, g)] = "chest";
    if (c.d > 0.55 && rng.next() < 0.7) {
      const rim = near2.filter((i) => rockAt(i) && side(i).some((j) => kinds[j] === "open"));
      for (let k = 0; k < 1 + rng.int(2) && rim.length; k++) kinds[rim.splice(rng.int(rim.length), 1)[0]] = "crystal";
    }
  }
  const P3 = F5.pockets;
  for (let k = 0; k < P3.count; k++) {
    const cx = 1 + rng.int(COLS2 - 2), cy = 1 + rng.int(ROWS2 - 3);
    const d = depth(cx, cy);
    if (d < P3.from || rng.next() > P3.keep + (1 - P3.keep) * d || !rockAt(at(cx, cy, g))) continue;
    const band = F5.ores.find((b) => d < b.to) || F5.ores.at(-1);
    const names = Object.keys(band.kinds);
    const kind = names[rng.weighted(names.map((n) => band.kinds[n]))];
    const cells = [at(cx, cy, g)];
    kinds[cells[0]] = kind;
    for (let size = span(P3.size), tries = 0; cells.length < size && tries < 40; tries++) {
      const next = rng.pick(side(rng.pick(cells)));
      const [nx, ny] = xy(next);
      if (inside(nx, ny) && rockAt(next) && depth(nx, ny) >= P3.from) {
        kinds[next] = kind;
        cells.push(next);
      }
    }
  }
  for (const [kind, n] of Object.entries(F5.finds)) {
    for (let k = 0, tries = 0; k < n && tries < 400; tries++) {
      const cx = 1 + rng.int(COLS2 - 2), cy = 1 + rng.int(ROWS2 - 3);
      if (depth(cx, cy) < F5.findsFrom || !rockAt(at(cx, cy, g))) continue;
      kinds[at(cx, cy, g)] = kind;
      k++;
    }
  }
  let gate = null, gateLook = null, bigChest = null, room = [];
  if (floor < lastFloor() && F5.gate) {
    const grng = makeRng(hashSeed("mine-gate", day, floor));
    const [r0, r1] = F5.gate.rows || [0, ROWS2], side0 = F5.gate.side || 0;
    const fits2 = (i, ok) => {
      const [x, y] = xy(i);
      return (F5.gate.anywhere || y >= r0 && y <= r1 && x >= side0 && x < COLS2 - side0) && ok(kinds[i]);
    };
    const { rx, ry } = M2().gateRoom;
    const oval = (i) => {
      const [gx, gy] = xy(i), out2 = [];
      for (let y = gy - Math.ceil(ry); y <= gy + Math.ceil(ry); y++) {
        for (let x = gx - Math.ceil(rx); x <= gx + Math.ceil(rx); x++) if (((x - gx) / rx) ** 2 + ((y - gy) / ry) ** 2 <= 1) out2.push([x, y]);
      }
      return out2;
    };
    const solid = new Uint8Array(SIZE2);
    for (let i = 0; i < SIZE2; i++) solid[i] = isRock(kinds[i]) && !side(i).some((j) => kinds[j] === "open") ? 1 : 0;
    const roomFits = (i) => solid[i] === 1 && oval(i).every(([x, y]) => inside(x, y) && solid[at(x, y, g)] === 1);
    for (const roomy of [true, false]) {
      for (const ok of F5.gate.anywhere ? [(k) => BASE_KINDS.includes(k)] : [(k) => k === "hard", (k) => BASE_KINDS.includes(k)]) {
        const list = [];
        for (let i = 0; i < SIZE2; i++) if (fits2(i, ok) && (!roomy || roomFits(i))) list.push(i);
        if (list.length) {
          gate = list[grng.int(list.length)];
          break;
        }
      }
      if (gate !== null) break;
    }
    if (gate !== null) {
      gateLook = kinds[gate];
      kinds[gate] = "gate";
    }
    if (gate !== null) {
      const gy = xy(gate)[1];
      for (const [x, y] of oval(gate)) {
        const i = at(x, y, g);
        if (!inside(x, y) || i === gate || !isRock(kinds[i])) continue;
        if (side(i).some((j) => kinds[j] === "open")) continue;
        room.push(i);
      }
      const was = new Map(room.map((i) => [i, kinds[i]]));
      for (const i of room) kinds[i] = "open";
      const pieceOf = (without) => {
        let best = [];
        const seen = /* @__PURE__ */ new Set([without, gate]);
        for (const i0 of room) {
          if (seen.has(i0)) continue;
          const piece = [i0];
          seen.add(i0);
          for (let k = 0; k < piece.length; k++) for (const j of side(piece[k])) if (!seen.has(j) && was.has(j)) {
            seen.add(j);
            piece.push(j);
          }
          if (piece.length > best.length) best = piece;
        }
        return best;
      };
      const by = sides(gate, g).filter((i) => was.has(i));
      const flank = by.filter((i) => xy(i)[1] === gy);
      const order = [...grng.shuffle([...flank]), ...grng.shuffle(by.filter((i) => !flank.includes(i)))];
      let keep = pieceOf(null);
      for (const c of order) {
        const piece = pieceOf(c);
        if (piece.length && side(c).some((j) => piece.includes(j)) && side(gate).some((j) => piece.includes(j))) {
          bigChest = c;
          keep = piece;
          break;
        }
      }
      for (const i of room) if (i !== bigChest && !keep.includes(i)) kinds[i] = was.get(i);
      room = room.filter((i) => i === bigChest || keep.includes(i));
      if (bigChest !== null) kinds[bigChest] = "bigchest";
    }
  }
  const out = { day, floor, g, kinds, gate, gateLook, bigChest, room };
  layouts.set(key, out);
  if (layouts.size > 14) layouts.delete(layouts.keys().next().value);
  return out;
}
var broken = (lay, hits, i) => isRock(lay.kinds[i]) && (hits.get(i) || 0) >= hpAt(lay, i);
var floorAt = (lay, hits, i) => lay.kinds[i] === "open" || i === lay.gate || broken(lay, hits, i);
function reachedFloor(lay, hits) {
  const { g } = lay;
  const seen = /* @__PURE__ */ new Set([g.start]);
  const todo = [g.start];
  while (todo.length) {
    for (const j of sides(todo.pop(), g)) if (!seen.has(j) && floorAt(lay, hits, j)) {
      seen.add(j);
      if (j !== lay.gate) todo.push(j);
    }
  }
  return seen;
}
var canHit = (lay, hits, i, reached = reachedFloor(lay, hits)) => Number.isInteger(i) && i >= 0 && i < lay.g.size && isRock(lay.kinds[i]) && i !== lay.gate && !broken(lay, hits, i) && sides(i, lay.g).some((j) => reached.has(j) && j !== lay.gate);
var gateOpen = (lay, hits, reached = reachedFloor(lay, hits)) => lay.gate !== null && reached.has(lay.gate);
var newMining = () => ({ xp: 0, at: 0, got: {}, cells: 0, hits: 0, found: {}, kit: {}, orders: null, filled: 0, scrapped: 0, smelted: 0, put: 0, veins: 0, down: {}, pick: "wooden", log: {}, today: null, boardDay: "", won: [] });
function hitsAllowed(m, now) {
  const since = now - (m?.at || 0);
  return Math.max(0, Math.min(M2().burst, Math.floor(since / M2().hitMs) + M2().slack));
}
var MINE_V = 7;
var DEEP_V = 7;
var mineKey = (day, floor = 1) => floor > 1 ? `${day}v${DEEP_V}${String(floor).padStart(2, "0")}` : `${day}v${MINE_V}`;
function keyOf(key) {
  if (typeof key !== "string") return null;
  const day = key.slice(0, 10);
  for (let f = 1; f <= lastFloor(); f++) if (key === mineKey(day, f)) return { day, floor: f };
  return null;
}
var gotKey = (day, floor = 1) => mineKey(day, floor);
function dayKeyOf(k) {
  const m = typeof k === "string" && /^(\d{4}-\d{2}-\d{2})(?:\/(\d{1,2}))?$/.exec(k);
  const floor = m ? m[2] ? Number(m[2]) : 1 : 0;
  return m && isFloor(floor) && (floor > 1 || !m[2]) ? { day: m[1], floor } : null;
}
function gotOfLayout(got, v) {
  const out = {};
  for (const [k, cells] of Object.entries(got && typeof got === "object" && !Array.isArray(got) ? got : {})) {
    const m = /^(\d{4}-\d{2}-\d{2})(?:\/(\d{1,2}))?$/.exec(k);
    const key = m ? `${m[1]}v${v}${m[2] ? m[2].padStart(2, "0") : ""}` : k;
    out[key] = Array.isArray(out[key]) && Array.isArray(cells) ? [.../* @__PURE__ */ new Set([...out[key], ...cells])] : cells;
  }
  return out;
}
var wentDown = (m, day, floor) => floor === 1 || Number.isInteger(m?.down?.[day]) && m.down[day] >= floor;
var atAfter = (m, now, used) => Math.max(m?.at || 0, now - M2().burst * M2().hitMs) + used * M2().hitMs;
var miningXpFor = (L3) => M2().xpBase + M2().xpStep * (L3 - 1);
function miningInfo(xp) {
  let level = 1;
  let left = Math.max(0, Math.floor(xp || 0));
  while (level < M2().maxLevel && left >= miningXpFor(level)) {
    left -= miningXpFor(level);
    level++;
  }
  const max = level >= M2().maxLevel;
  return { level, into: max ? 0 : left, need: max ? 0 : miningXpFor(level), max };
}
var miningTrackBetween = (from, to) => Object.entries(M2().track || {}).map(([lv, r]) => ({ level: Number(lv), ...r })).filter((r) => r.level > from && r.level <= to).sort((a, b) => a.level - b.level);
function rollFinds(seed, day, cell, kind, floor = 1, level = 1) {
  const r = rollLoot(makeRng(floor > 1 ? hashSeed(seed, "mine", day, cell, floor) : hashSeed(seed, "mine", day, cell)), M2().loot[kind]);
  const pack = isRock(kind) && kind !== "gate" ? rockPack(seed, day, cell, floor, level) : null;
  if (pack) r.packs[pack] = (r.packs[pack] || 0) + 1;
  return r;
}
function rockPack(seed, day, cell, floor = 1, level = 1) {
  const R4 = M2().rockPack;
  if (!R4 || !(R4.oneIn > 0) || !T.packs[R4.pack]) return null;
  const rng = makeRng(floor > 1 ? hashSeed(seed, "mine-pack", day, cell, floor) : hashSeed(seed, "mine-pack", day, cell));
  if (rng.next() * R4.oneIn >= 1) return null;
  return level >= R4.advancedFrom && T.packs[R4.advanced] && rng.next() * 100 < R4.advancedPct ? R4.advanced : R4.pack;
}
function soilPick(rng) {
  const ids = Object.keys(M2().soil);
  return ids[rng.weighted(ids.map((id) => M2().soil[id]))];
}
function rollLoot(rng, list) {
  const out = { cards: [], coins: 0, packs: {} };
  for (const [id, pct, n] of list || []) {
    if (rng.next() * 100 >= pct) continue;
    if (id === "coins") out.coins += n[0] + rng.int(n[1] - n[0] + 1);
    else if (id.startsWith("pack:")) out.packs[id.slice(5)] = (out.packs[id.slice(5)] || 0) + n;
    else for (let k = 0; k < n; k++) out.cards.push(id === "gem" ? rng.pick(T.forage.gems) : id === "soil" ? soilPick(rng) : id);
  }
  return out;
}
var veinNight = (now) => nightLife(now) ? nightKey(now) : null;
var veinSets = /* @__PURE__ */ new Map();
function veinsOf(day, night2) {
  if (!day || !night2) return /* @__PURE__ */ new Set();
  const key = `${day}/${night2}`;
  if (veinSets.has(key)) return veinSets.get(key);
  const V = M2().veins;
  const { kinds } = mineLayout(day);
  const rng = makeRng(hashSeed("mine-vein", day, night2));
  const out = /* @__PURE__ */ new Set();
  for (let tries = 0; out.size < V.count && tries < V.count * 60; tries++) {
    const cx = 1 + rng.int(COLS - 2), cy = 1 + rng.int(ROWS - 2);
    const i = at(cx, cy);
    if (kinds[i] !== "stone" && kinds[i] !== "hard" || depthOf(cx, cy) < V.from || out.has(i) || round8(i).some((j) => out.has(j))) continue;
    out.add(i);
  }
  veinSets.set(key, out);
  if (veinSets.size > 8) veinSets.delete(veinSets.keys().next().value);
  return out;
}
var rollVein = (seed, day, cell) => rollLoot(makeRng(hashSeed(seed, "mine-vein", day, cell)), M2().veins.loot);
var HIT_SWINGS = 40;
var HIT_LIST = 60;
function cleanHits(list, most = HIT_SWINGS, floor = 1) {
  if (!Array.isArray(list) || list.length > HIT_LIST || !isFloor(floor)) return null;
  const size = geoOf(floor).size;
  const out = [];
  for (const h of list) {
    if (!Array.isArray(h) || h.length !== 2) return null;
    const [cell, n] = h;
    if (!Number.isInteger(cell) || cell < 0 || cell >= size || !Number.isInteger(n) || n < 1 || n > most) return null;
    out.push([cell, n]);
  }
  return out;
}
function cleanMining(m) {
  const o = m && typeof m === "object" && !Array.isArray(m) ? m : {};
  const whole5 = (n) => Number.isInteger(n) && n >= 0 ? n : 0;
  const got = {}, most = Math.max(...Array.from({ length: lastFloor() }, (_, f) => geoOf(f + 1).size));
  for (const [k, cells] of Object.entries(o.got && typeof o.got === "object" ? o.got : {})) {
    const was = dayKeyOf(k), key = was ? mineKey(was.day, was.floor) : k, at2 = keyOf(key);
    if (!Array.isArray(cells) || !(at2 || /^\d{4}-\d{2}-\d{2}v\d{1,4}$/.test(key))) continue;
    const size = at2 ? geoOf(at2.floor).size : most;
    const list2 = cells.filter((c) => Number.isInteger(c) && c >= 0 && c < size);
    got[key] = (got[key] ? [.../* @__PURE__ */ new Set([...got[key], ...list2])] : list2).slice(0, size);
  }
  const down = {};
  for (const [day, f] of Object.entries(o.down && typeof o.down === "object" && !Array.isArray(o.down) ? o.down : {})) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(day) && isFloor(f) && f > 1) down[day] = f;
  }
  for (const day of Object.keys(down).sort().reverse().slice(M2().keepDays)) delete down[day];
  const found = {};
  for (const [k, n] of Object.entries(o.found && typeof o.found === "object" ? o.found : {})) if (isRock(k) && whole5(n)) found[k] = n;
  const kit = {};
  for (const k of Object.keys(M2().kit)) if (whole5(o.kit?.[k])) kit[k] = o.kit[k];
  const b = o.orders;
  const list = (x, ok) => Array.isArray(x) && x.length > 0 && x.length <= 6 && x.every(ok);
  const orders = b && typeof b === "object" && /^\d{4}-\d{2}-\d{2}$/.test(b.day) && Number.isInteger(b.level) && b.level >= 1 && list(b.ids, (id) => typeof id === "string" && T.mining.orders.list.some((x) => x.id === id)) && list(b.rolls, (r) => Number.isInteger(r) && r >= 0) && list(b.done, (d) => typeof d === "boolean") && b.rolls.length === b.ids.length && b.done.length === b.ids.length && whole5(b.rerolls) === b.rerolls ? {
    day: b.day,
    level: b.level,
    ids: [...b.ids],
    rolls: [...b.rolls],
    done: [...b.done],
    rerolls: b.rerolls,
    // (each order's gift as drawn with it: a broken list is drawn again, as for a board kept before there were any)
    ...list(b.gifts, isBonus) && b.gifts.length === b.ids.length ? { gifts: structuredClone(b.gifts) } : {}
  } : null;
  const log = {};
  for (const [id, n] of Object.entries(o.log && typeof o.log === "object" && !Array.isArray(o.log) ? o.log : {}).slice(0, 200)) if (/^[a-z][a-z0-9_]{0,40}$/.test(id) && whole5(n) > 0) log[id] = n;
  const t = o.today;
  const today2 = t && typeof t === "object" && /^\d{4}-\d{2}-\d{2}$/.test(t.d) ? { d: t.d, cells: whole5(t.cells), xp: whole5(t.xp) } : null;
  const until = (n) => Number.isFinite(n) && n > 0 ? n : 0;
  const rung = o.bell;
  const bell = rung && typeof rung === "object" && /^\d{4}-\d{2}-\d{2}$/.test(rung.day) && isFloor(rung.floor) && until(rung.until) ? { day: rung.day, floor: rung.floor, until: rung.until } : null;
  return {
    xp: whole5(o.xp),
    at: Number.isFinite(o.at) && o.at >= 0 ? o.at : 0,
    got,
    cells: whole5(o.cells),
    hits: whole5(o.hits),
    found,
    kit,
    orders,
    filled: whole5(o.filled),
    scrapped: whole5(o.scrapped),
    smelted: whole5(o.smelted),
    put: whole5(o.put),
    veins: whole5(o.veins),
    down,
    pick: typeof o.pick === "string" && Object.hasOwn(T.pickaxes.tiers, o.pick) ? o.pick : "wooden",
    log,
    today: today2,
    boardDay: typeof o.boardDay === "string" ? o.boardDay.slice(0, 10) : "",
    // (the day the leaderboard's prizes were last looked for)
    won: (Array.isArray(o.won) ? o.won : []).filter((k) => typeof k === "string" && k.length <= 24).slice(-200),
    // (the prizes paid: 'day/tab')
    ...until(o.tonic) ? { tonic: o.tonic } : {},
    ...until(o.brew) ? { brew: o.brew } : {},
    ...bell ? { bell } : {},
    // (the cards the Fortune Stone added to this player's finds, for good: the stats page's. Kept once there are some)
    ...whole5(o.stoneAdded) ? { stoneAdded: o.stoneAdded } : {}
  };
}

// js/data/museum.js
var MUSEUM_DRAWN = { "lake": ["minnow", "perch", "bluegill", "roach", "smelt", "trout", "carp", "bass", "bream", "tench", "catfish", "salmon", "eel", "zander", "koi", "sturgeon", "muskie", "mahseer", "golden_trout", "paddlefish", "arapaima", "alligator_gar", "taimen", "tigerfish", "sawfish", "starlight_koi", "glacier_pike", "storm_eel", "abyss_angler", "sunscale_dragonfish"], "river": ["dace", "gudgeon", "bleak", "stone_loach", "ruffe", "chub", "grayling", "barbel", "brook_trout", "nase", "brown_trout", "ide", "burbot", "asp", "walleye", "steelhead", "huchen", "nile_perch", "peacock_bass", "golden_dorado", "wels_catfish", "giant_snakehead", "mekong_catfish", "piraiba", "river_stingray", "rapids_serpent", "moonlit_salmon", "ember_trout", "mossback_pike", "crystal_gar"], "stones": ["cobblestone", "pebble", "gravel", "sand", "clay", "flint", "coal", "lichen", "copper_ore", "iron_ore", "tin_ore", "salt_crystals"], "gems": ["gold_nugget", "fossil", "geode", "quartz", "obsidian_shard", "rune_stone", "amethyst", "ruby", "sapphire", "emerald"] };
var MUSEUM_CASES = ["creatures", "equipment", "blessings", "nature", "curios"];

// js/game/museum.js
var RARITY2 = ["junk", "common", "basic", "uncommon", "rare", "superior", "epic", "heroic", "event"];
var WINGS = ["lake", "river", "stones", "gems", ...MUSEUM_CASES];
var isItem = (id) => !CARDS[id] && !!T.items[id];
var thingName = (id) => CARDS[id]?.name || T.items[id]?.name || id;
var thingRarity = (id) => CARDS[id]?.rarity || T.items[id]?.rarity || "common";
function wingFor(id) {
  const c = CARDS[id];
  if (!c) return T.items[id] && !T.items[id].relic ? "curios" : null;
  if (c.kind === "fish") return c.water === "river" ? "river" : "lake";
  if (c.kind === "creature") return "creatures";
  if (c.kind === "equipment") return "equipment";
  if (c.kind === "blessing") return "blessings";
  if (c.kind !== "material") return null;
  if (MUSEUM_DRAWN.stones.includes(id)) return "stones";
  if (MUSEUM_DRAWN.gems.includes(id) || c.type === "gem" || c.source === "rock" && c.type === "magic") return "gems";
  if (["stone", "soil", "metal"].includes(c.type)) return "stones";
  return c.source ? "nature" : "curios";
}
var byRarity = (a, b) => RARITY2.indexOf(thingRarity(a)) - RARITY2.indexOf(thingRarity(b)) || thingName(a).localeCompare(thingName(b));
var WING_THINGS = Object.fromEntries(WINGS.map((w) => {
  const all = [...Object.keys(CARDS), ...Object.keys(T.items)].filter((id) => wingFor(id) === w);
  const drawn = (MUSEUM_DRAWN[w] || []).filter((id) => all.includes(id));
  return [w, [...drawn, ...all.filter((id) => !drawn.includes(id)).sort(byRarity)]];
}));
var THINGS = WINGS.flatMap((w) => WING_THINGS[w]);
var WING_OF = Object.fromEntries(WINGS.flatMap((w) => WING_THINGS[w].map((id) => [id, w])));
var wingOf = (id) => WING_OF[id] || null;
var newMuseum = () => ({ given: [], firsts: [], wish: { day: "", done: [] }, held: { coins: 0, dust: 0 } });
var given = (save, id) => save.museum.given.includes(id);
function giftPay(n) {
  const g = T.museum.gift;
  return { coins: g.coins + g.coinsPer * n, dust: g.dust + Math.floor((n - 1) / g.dustEvery) };
}
var dragonHeld = (save) => ({ coins: save.museum?.held?.coins || 0, dust: save.museum?.held?.dust || 0 });
function spareCopy(save, id, busy = /* @__PURE__ */ new Set()) {
  return spareCopies(save, id, busy)[0] || null;
}
var isSpare = (c, busy = /* @__PURE__ */ new Set()) => !c.lock && !busy.has(uidOf(c)) && !(Number.isInteger(c.st) && c.st > 0);
function spareCopies(save, id, busy = /* @__PURE__ */ new Set()) {
  const free = Object.values(save.cards).filter((c) => c.id === id && isSpare(c, busy));
  return free.sort((a, b) => (a.m ? 1 : 0) - (b.m ? 1 : 0) || upgradeOf(a) - upgradeOf(b) || (a.xp || 0) - (b.xp || 0) || a.n - b.n);
}
function wishesOf(dateKey) {
  const pool = THINGS.filter((id) => isStack(id) && T.museum.wish.rarities.includes(thingRarity(id)));
  const rng = makeRng(hashSeed("museum-wish", dateKey)), out = [];
  while (out.length < Math.min(T.museum.wish.visitors, pool.length)) {
    const id = pool[Math.floor(rng.next() * pool.length)];
    if (!out.includes(id)) out.push(id);
  }
  return out;
}
var wishDone = (save, dateKey, i) => save.museum.wish.day === dateKey && save.museum.wish.done.includes(i);
var VISITOR_CAPES = ["none", "none", "none", ...PARTS.cape.filter((c) => c !== "none")];

// js/data/families.js
var FAMILIES = {
  hunters: { name: "Hunters", two: { mods: [{ mod: "dealPct", pct: 20, when: "firstAttack" }] }, three: { mods: [{ mod: "dealPct", pct: 40, when: "firstAttack" }] } },
  wings: { name: "Wings", two: { mods: [{ mod: "evadeFirstHit", pct: 20 }] }, three: { mods: [{ mod: "evadeFirstHit", pct: 40 }] } },
  sea: { name: "Sea", two: { triggers: [{ on: "turnStart", effects: [{ op: "heal", to: "self", pctMax: 2 }] }] }, three: { triggers: [{ on: "turnStart", effects: [{ op: "heal", to: "self", pctMax: 4 }] }] } },
  shells: { name: "Shells", two: { triggers: [{ on: "battleStart", effects: [{ op: "shield", to: "self", pctMax: 10 }] }] }, three: { triggers: [{ on: "battleStart", effects: [{ op: "shield", to: "self", pctMax: 20 }] }] } },
  bugs: { name: "Bugs", two: { triggers: [{ on: "battleStart", effects: [{ op: "charge", to: "self", n: 1 }] }] }, three: { triggers: [{ on: "battleStart", effects: [{ op: "charge", to: "self", n: 2 }] }] } },
  scales: { name: "Scales", two: { mods: [{ mod: "dealPct", pct: 12, when: "targetBelowHalf" }] }, three: { mods: [{ mod: "dealPct", pct: 25, when: "targetBelowHalf" }] } },
  beasts: { name: "Beasts", two: { mods: [{ mod: "takePct", pct: -6 }] }, three: { mods: [{ mod: "takePct", pct: -12 }] } }
};
var MEMBERS = {
  hunters: ["ember_fox", "badger", "ember_lynx", "timber_wolf", "blaze_tiger", "smoke_panther", "sun_lion", "gale_kitsune", "cinder_kirin", "jade_qilin", "flame_chimera"],
  wings: ["gale_hawk", "storm_owl", "dusk_bat", "cloud_swift", "breeze_sparrow", "squall_gull", "reed_duck", "mist_crane", "storm_raven", "zip_hummingbird", "drift_pelican", "hover_kestrel", "frost_penguin", "flame_falcon", "scarlet_ibis", "thunder_eagle", "tempest_condor", "zephyr_peacock", "storm_petrel", "cyclone_harrier", "gale_frigatebird", "paradise_bird", "gale_quetzal", "aurora_swan", "harpy_eagle", "flare_cassowary", "sunfire_phoenix", "thunderbird", "storm_griffin", "cloud_pegasus", "holly_robin"],
  sea: ["river_otter", "pike", "moon_jelly", "seahorse", "tide_starfish", "ink_octopus", "manta_ray", "coral_axolotl", "surf_dolphin", "tide_orca", "abyss_shark", "storm_marlin", "kelp_seadragon", "pearl_walrus", "lantern_angler", "aurora_beluga", "prism_shrimp", "glacier_narwhal", "giant_otter", "pink_river_dolphin", "tide_leviathan", "abyss_kraken", "coral_hippocamp", "koi_dragon"],
  shells: ["reef_crab", "snapping_turtle", "hedgehog", "lava_snail", "armadillo", "thorn_porcupine", "crystal_pangolin", "geode_tortoise", "coral_sea_turtle"],
  bugs: ["cinder_moth", "fire_ant", "dragonfly", "stag_beetle", "coal_scorpion", "ember_firefly", "leaf_ladybug", "swallowtail", "flare_hornet", "jade_mantis", "solar_scarab"],
  scales: ["fire_salamander", "lava_toad", "pond_frog", "ash_viper", "spark_gecko", "lava_crocodile", "magma_komodo", "bloom_chameleon", "giant_salamander", "ember_drake", "lava_wyrm", "frost_wyvern", "sky_serpent", "sand_basilisk"],
  beasts: ["wild_boar", "burrow_mole", "cinder_hare", "rock_goat", "dust_meerkat", "sky_squirrel", "cinder_bull", "bramble_stag", "mud_hippo", "clay_beaver", "moss_bear", "mammoth", "granite_rhino", "oak_gorilla", "inferno_ram", "sequoia_moose", "opal_anteater", "geode_golem", "grove_treant", "spore_behemoth", "frost_stag", "yule_boar", "ginger_golem"]
};
var FAMILY_OF = Object.fromEntries(Object.entries(MEMBERS).flatMap(([f, ids]) => ids.map((id) => [id, f])));

// js/game/stages.js
var CREATURES = CARD_IDS.filter((id) => CARDS[id].kind === "creature" && CARDS[id].rarity === "common");
var stageMult = (n) => T.stage.start + T.stage.growA * Math.pow(Math.max(0, n - 1), T.stage.growPow);
function stageInfo(n) {
  const block = Math.floor((n - 1) / T.stage.areaSize);
  const element = T.elements[block % T.elements.length];
  return {
    n,
    element,
    boss: n % T.stage.areaSize === 0,
    lap: Math.floor(block / T.elements.length) + 1,
    mult: stageMult(n),
    level: Math.max(1, 1 + Math.round((stageMult(n) - 1) * 100 / T.level.statPct))
  };
}
function stageEnemies(n) {
  const info = stageInfo(n);
  const rng = makeRng(hashSeed("stage", n));
  const of = (element) => rng.pick(CREATURES.filter((id) => CARDS[id].element === element));
  const [a, b] = rng.shuffle(T.elements.filter((el) => el !== info.element));
  const ids = [of(a), of(info.element), of(b)];
  if (info.boss) return [null, wildUnit(ids[1], info.mult, { elder: true }), null];
  return ids.map((id) => wildUnit(id, info.mult));
}
var stagePack = (n) => T.rewards.trail[Math.min(T.rewards.trail.length - 1, Math.floor((Math.max(1, n) - 1) / T.rewards.every))];
var stageReward = (n) => stageInfo(n).boss ? { pack: stagePack(n), count: T.rewards.boss, extra: T.rewards.bossExtra } : { pack: stagePack(n), count: T.rewards.stage };
function dailyPack(level = 1) {
  const row = (T.rewards.dailyByLevel || []).find(([from, pack]) => level >= from && T.packs[pack]);
  return row ? row[1] : T.rewards.pack;
}
var dailyReward = (level = 1) => ({ pack: dailyPack(level), count: T.rewards.daily });
var mutatedOf = (pack) => Object.keys(T.packs).find((id) => T.packs[id].of === pack) || null;
function dailyBonus(seed, dateKey, level = 1) {
  const bonus2 = T.rewards.dailyBonus;
  const pack = bonus2 && mutatedOf(dailyPack(level));
  if (!pack) return null;
  return makeRng(hashSeed(seed, "daily-bonus", dateKey)).next() * 100 < bonus2.pct ? { pack, count: 1 } : null;
}
var farmXp = (n) => Math.round(T.farm.xpBase + T.farm.xpPerStage * n);
var feedBonus = (cleared) => T.feed.bonusXp + Math.round(T.feed.farmWins * farmXp(cleared));
var feedGain = (card, cleared) => feedXpOf(card) + feedBonus(cleared) + (T.feed.rarityXp[CARDS[card.id]?.rarity] || 0);
function dailyEnemies(seed, dateKey, cleared) {
  const rng = makeRng(hashSeed(seed, "daily", dateKey));
  const mult = stageMult(cleared + 1) * T.stage.dailyPct / 100;
  return rng.shuffle(CREATURES).slice(0, 3).map((id) => wildUnit(id, mult));
}

// js/game/deep.js
var D = () => T.deep;
var DAY4 = 24 * 3600 * 1e3;
function weekKey(now) {
  const d = new Date(now);
  const back = (d.getUTCDay() + 6) % 7;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - back * DAY4).toISOString().slice(0, 10);
}
function weekFamily(week) {
  const ids = Object.keys(FAMILIES);
  const n = Math.round(Date.parse(`${week}T00:00:00Z`) / (7 * DAY4));
  return ids[(n % ids.length + ids.length) % ids.length];
}
function deepInfo(n) {
  const as = D().from + D().step * (Math.max(1, n) - 1);
  return { n, boss: n % D().bossEvery === 0, mult: stageMult(as), as };
}
function deepEnemies(week, n) {
  const info = deepInfo(n);
  const fam = weekFamily(week);
  const rng = makeRng(hashSeed("deep", week, n));
  const pool = Object.keys(FAMILY_OF).filter((id) => FAMILY_OF[id] === fam && D().rarities.includes(CARDS[id].rarity));
  if (info.boss) return [null, wildUnit(rng.pick(pool), info.mult, { elder: true }), null];
  return [0, 1, 2].map(() => wildUnit(rng.pick(pool), info.mult));
}
var deepDust = (n) => deepInfo(n).boss ? D().bossDust : D().dust;
var deepNow = (save, week) => save.deep?.week === week ? { cleared: save.deep.cleared, at: save.deep.at } : { cleared: 0, at: 0 };
var deepRow = (save, now) => {
  const w = weekKey(now), d = deepNow(save, w);
  const ever3 = save.deep.best >= d.cleared ? { stage: save.deep.best, at: save.deep.bestAt } : { stage: d.cleared, at: d.at };
  return d.cleared ? { week: w, stage: d.cleared, at: d.at, ever: ever3 } : null;
};

// js/game/town.js
var DAY5 = 24 * 3600 * 1e3;
var WEEK_RE = /^\d{4}-\d{2}-\d{2}$/;
var isTownKey = (key) => typeof key === "string" && (WEEK_RE.test(key) || T.town.projects.some((p) => p.id === key));
var ORDER_WEEK = { townhall: "2026-12-21" };
var CARRIED = Object.fromEntries(Object.entries(ORDER_WEEK).map(([id, week]) => [week, id]));
function townCurrent(now, built = builtList(), pick = townPick()) {
  const week = weekKey(now);
  const open = T.town.projects.filter((p) => (!p.from || p.from <= week) && !built.includes(p.id));
  return (open.find((p) => p.id === pick) || open[0])?.id || null;
}
var boardOn = (built = builtList(), shown = featureOn("buildings")) => shown && built.includes("townhall");
function townPosted(now, built = builtList(), pick = townPick(), begun = townBegun(), shown = featureOn("buildings")) {
  if (!boardOn(built, shown)) {
    const one = townCurrent(now, built, pick);
    return one ? [one] : [];
  }
  const week = weekKey(now);
  const open = T.town.projects.filter((p) => (!p.from || p.from <= week) && !built.includes(p.id)).map((p) => p.id);
  const most = T.town.posted;
  const on2 = open.filter((id) => begun.includes(id)).slice(0, most);
  if (pick && open.includes(pick) && !on2.includes(pick) && on2.length < most) on2.push(pick);
  for (const id of open) if (on2.length < most && !on2.includes(id)) on2.push(id);
  return open.filter((id) => on2.includes(id));
}
var inWeek = (x, week) => !x?.from || x.from <= week;
var rowId = (x) => typeof x === "string" ? x : x?.id;
function projectOf(week) {
  const list = T.town.projects.filter((p) => inWeek(p, week));
  const n = Math.round(Date.parse(`${week}T00:00:00Z`) / (7 * DAY5));
  return list[(n % list.length + list.length) % list.length];
}
var worthOf2 = (id) => T.market.material[CARDS[id]?.rarity] ?? 20;
var pointsOf = (id) => Math.max(1, Math.round(worthOf2(id) / T.town.pointWorth));
var piecePay = (id) => Math.max(1, Math.round(worthOf2(id) * T.town.payPct / 100));
function townOrder(key) {
  const week = WEEK_RE.test(key) ? key : null;
  const p = week ? projectOf(week) : T.town.projects.find((x) => x.id === key);
  if (!p) return { week: key, project: null, name: "", rows: [] };
  const seed = week || ORDER_WEEK[p.id] || p.id, asOf = week || ORDER_WEEK[p.id] || p.from || "";
  const rows = [];
  p.rows.forEach((list, i) => {
    const ids = list.filter((x) => !x?.from || x.from <= asOf).map(rowId).filter((id2) => CARDS[id2] && !rows.some((r) => r.id === id2));
    if (!ids.length) return;
    const id = ids[hashSeed("town", seed, i) % ids.length];
    const worth = T.town.rowWorth[CARDS[id].rarity] ?? T.town.rowWorth.junk;
    rows.push({ id, need: Math.max(1, Math.round(worth / worthOf2(id))) });
  });
  return { week: key, project: p.id, name: p.name, rows };
}
function filledOf(order, totals) {
  let got = 0, all = 0;
  for (const r of order.rows) {
    all += r.need * worthOf2(r.id);
    got += Math.min(r.need, Math.max(0, totals[r.id] || 0)) * worthOf2(r.id);
  }
  return all ? got / all : 0;
}
function marksOf(order, totals) {
  const pct = filledOf(order, totals) * 100;
  return T.town.marks.filter((m) => pct >= m.at - 1e-9).length;
}
function townState(week, rows, user = null) {
  const order = townOrder(week);
  const asked = new Set(order.rows.map((r) => r.id));
  const totals = {}, mineBy = {}, by = /* @__PURE__ */ new Map();
  for (const row of Array.isArray(rows) ? rows : []) {
    const [who, name, item, n] = row;
    if (!asked.has(item) || !(Number.isInteger(n) && n > 0)) continue;
    totals[item] = (totals[item] || 0) + n;
    if (who === user) mineBy[item] = (mineBy[item] || 0) + n;
    const b = by.get(who) || { name: "", pts: 0, me: who === user };
    b.pts += n * pointsOf(item);
    if (typeof name === "string" && name) b.name = name;
    by.set(who, b);
  }
  const top = [...by.values()].sort((a, b) => b.pts - a.pts || a.name.localeCompare(b.name)).slice(0, T.town.top);
  return { week, order, totals, reached: marksOf(order, totals), pct: Math.floor(filledOf(order, totals) * 100), mine: by.get(user)?.pts || 0, mineBy, top, givers: by.size };
}
function givesOf(order, items) {
  if (!items || typeof items !== "object" || Array.isArray(items)) throw new Error("Pick what to give.");
  const out = {};
  for (const [id, n] of Object.entries(items)) {
    if (!order.rows.some((r) => r.id === id)) throw new Error("The town does not need that now.");
    if (!Number.isInteger(n) || n < 0 || n > T.town.most) throw new Error("That is not a number to give.");
    if (n) out[id] = n;
  }
  if (!Object.keys(out).length) throw new Error("Pick what to give.");
  return out;
}
var newTown = () => ({ parts: {} });
var townOf = (s) => s.town || newTown();
var newPart = () => ({ pts: 0, paid: 0, at: 0, closed: false });
var partOf = (t, key) => t?.parts?.[key] || newPart();
function cleanTown(t) {
  if (!t || typeof t !== "object") return void 0;
  const whole5 = (n, most) => Number.isInteger(n) && n >= 0 ? Math.min(n, most) : 0;
  const M5 = T.town.marks.length;
  const part = (p, closed) => ({ pts: whole5(p.pts, 1e9), paid: whole5(p.paid, M5), at: Number.isFinite(p.at) && p.at >= 0 ? p.at : 0, closed, ...p.done === true ? { done: true } : {} });
  const parts = {};
  if (t.parts && typeof t.parts === "object" && !Array.isArray(t.parts)) {
    for (const [key, p] of Object.entries(t.parts)) {
      if (!isTownKey(key) || !p || typeof p !== "object") continue;
      const on2 = CARRIED[key];
      if (!on2 || !parts[on2]) parts[on2 || key] = part(p, !on2 && p.closed === true);
    }
  } else {
    const left = t.paidOf && typeof t.paidOf === "object" ? Object.entries(t.paidOf).filter(([id]) => T.town.projects.some((p) => p.id === id)) : [];
    for (const [id, n] of left) parts[id] = { ...newPart(), paid: whole5(n, M5), closed: true };
    if (isTownKey(t.week)) {
      const on2 = CARRIED[t.week];
      parts[on2 || t.week] = part(t, !on2 && t.closed === true);
    }
  }
  const out = { parts };
  if (WEEK_RE.test(t.wk) && whole5(t.wkPts, 1e9)) Object.assign(out, { wk: t.wk, wkPts: whole5(t.wkPts, 1e9) });
  return Object.keys(parts).length || out.wk ? out : void 0;
}
var weekPts = (t, wk) => (t?.wk === wk ? t.wkPts : t?.parts?.[wk]?.pts) || 0;
function partFor(t, key, built = builtList()) {
  const p = partOf(t, key);
  return (p.done || p.closed && p.paid >= T.town.marks.length) && !built.includes(key) ? newPart() : p;
}
function townDueKey(t, now, posted = townPosted(now), built = builtList()) {
  let best = null;
  for (const [key, p] of Object.entries(t?.parts || {})) {
    if (p.paid >= T.town.marks.length) continue;
    const due = built.includes(key) ? !p.done : posted.includes(key) ? p.closed || p.pts >= T.town.least && !(now - p.at < T.town.checkMs && now >= p.at) : !p.closed && p.pts >= T.town.least;
    if (due && (!best || p.at < best.at)) best = { key, at: p.at };
  }
  return best?.key ?? null;
}

// js/game/bingo.js
var B3 = () => T.bingo;
var WEEK_RE2 = /^\d{4}-\d{2}-\d{2}$/;
var SIDE = 4;
var SQUARES = SIDE * SIDE;
var ALL2 = [...Array(SQUARES).keys()];
var LINES = [
  ...[0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => r * SIDE + c)),
  ...[0, 1, 2, 3].map((c) => [0, 1, 2, 3].map((r) => r * SIDE + c)),
  [0, 5, 10, 15],
  [3, 6, 9, 12]
];
var FULL = LINES.length;
var whole2 = (n) => Number.isSafeInteger(n) && n > 0 ? n : 0;
var COUNTS = {
  fish: (s) => everStats(s).fish,
  forest: (s) => s.counters?.forestWon,
  packs: (s) => s.counters?.pack,
  shake: (s) => s.counters?.shake,
  cave: (s) => s.counters?.fought,
  // (fights ended, won or lost, below)
  town: { weekly: (s, week) => weekPts(s.town, week) },
  // (the points given that week, to any project)
  upgrade: (s) => s.counters?.upgrade,
  craft: (s) => s.counters?.craft,
  dust: (s) => s.counters?.dusted,
  trips: (s) => s.counters?.expedition,
  found: (s) => Object.keys(s.index || {}).length,
  geode: (s) => (s.counters?.geode || 0) + (s.counters?.smallGeode || 0),
  // (a Small Geode cracked counts too)
  chips: (s) => s.casino?.ever?.bet,
  deep: { weekly: (s, week) => deepNow(s, week).cleared },
  bottle: (s) => s.river?.bottles,
  dig: (s) => s.river?.dug,
  dry: (s) => s.river?.dried,
  dam: (s) => s.river?.dams,
  merchant: (s) => s.counters?.merchant,
  museum: (s) => s.museum?.given?.length
};
var ever = (id, s) => typeof COUNTS[id] === "function" ? whole2(COUNTS[id](s)) : 0;
var poolOf2 = (week) => Object.entries(B3().tasks).filter(([id, t]) => COUNTS[id] && !(t.from && t.from > week)).map(([id]) => id);
var cards = /* @__PURE__ */ new Map();
function bingoCard(week) {
  if (!cards.has(week)) {
    if (cards.size > 8) cards.clear();
    cards.set(week, makeRng(hashSeed("bingo", week)).shuffle(poolOf2(week)).slice(0, SQUARES));
  }
  return cards.get(week);
}
function countsOf(s) {
  const out = {};
  for (const [id, c] of Object.entries(COUNTS)) if (typeof c === "function") out[id] = whole2(c(s));
  return out;
}
function progressOf(s, week) {
  const b = s.bingo;
  return bingoCard(week).map((id) => {
    const c = COUNTS[id];
    if (c.weekly) return whole2(c.weekly(s, week));
    if (b?.week !== week) return 0;
    const now = ever(id, s);
    return Math.max(0, now - (Object.hasOwn(b.base, id) ? b.base[id] : now));
  });
}
function bingoNew(s, week) {
  const card = bingoCard(week), did = s.bingo?.week === week ? s.bingo.did : [];
  return progressOf(s, week).flatMap((n, q) => n >= B3().tasks[card[q]].goal && !did.includes(q) ? [q] : []);
}
function linesOf(done) {
  const set = new Set(done);
  const out = LINES.flatMap((l, i) => l.every((q) => set.has(q)) ? [i] : []);
  if (ALL2.every((q) => set.has(q))) out.push(FULL);
  return out;
}
var lineBoard = (line2) => line2 === FULL ? "card" : `line${line2}`;
var linePrize = (line2) => {
  const p = line2 === FULL ? B3().card : B3().line;
  return { coins: p.coins || 0, dust: p.dust || 0, packs: { ...p.packs || {} } };
};
var squaresOf = (list) => [...new Set((Array.isArray(list) ? list : []).filter((q) => Number.isInteger(q) && q >= 0 && q < SQUARES))].sort((a, b) => a - b);
var linesIn = (list) => [...new Set((Array.isArray(list) ? list : []).filter((l) => Number.isInteger(l) && l >= 0 && l <= FULL))].sort((a, b) => a - b);
function bingoWeek(before2, s, now) {
  if (!Number.isFinite(now)) return;
  const week = weekKey(now), b = s.bingo;
  if (b?.week && b.week >= week) return;
  const last = b?.week && !b.closed && b.did.length && b.paid.length <= FULL ? { week: b.week, did: b.did, paid: b.paid } : null;
  s.bingo = { week, base: countsOf(before2), did: [], paid: [], at: 0, closed: false, ...last ? { last } : {} };
}
function bingoDue(s, now) {
  const b = s.bingo, out = [];
  if (!b) return out;
  if (b.last) out.push(b.last.week);
  if (b.week === weekKey(now) && !b.closed && b.did.length && b.paid.length <= FULL && !(now - b.at < B3().checkMs && now >= b.at)) out.push(b.week);
  return out;
}
function bingoPay(w, { did = [], done = [], closed = false, letter = false } = {}) {
  const mine = squaresOf([...w.did, ...did]);
  const full = mine.length ? linesOf([...done, ...mine]) : [];
  const due = full.filter((l) => !w.paid.includes(l));
  return { part: { ...w, did: mine, paid: linesIn([...w.paid, ...due]), closed: w.closed === true || closed }, due, letter };
}
function bingoBoard(week, rows, user) {
  const squares = ALL2.map(() => ({ first: null, n: 0, mine: false }));
  const players = /* @__PURE__ */ new Set();
  for (const r of Array.isArray(rows) ? rows : []) {
    if (!Array.isArray(r)) continue;
    const [q, who, name, look2, hat] = r;
    if (!Number.isInteger(q) || q < 0 || q >= SQUARES) continue;
    const sq = squares[q];
    sq.n += 1;
    players.add(who);
    if (who === user) sq.mine = true;
    if (!sq.first) sq.first = { name: String(name || ""), look: String(look2 || ""), hat: String(hat || ""), me: who === user };
  }
  const done = ALL2.filter((q) => squares[q].n > 0);
  return { week, squares, done, lines: linesOf(done), players: players.size };
}
function cleanBingo(b) {
  if (!b || typeof b !== "object" || typeof b.week !== "string" || !WEEK_RE2.test(b.week)) return void 0;
  const base = {};
  for (const [id, n] of Object.entries(b.base && typeof b.base === "object" ? b.base : {})) if (typeof COUNTS[id] === "function" && Number.isSafeInteger(n) && n >= 0) base[id] = n;
  const l = b.last;
  const last = l && typeof l === "object" && typeof l.week === "string" && WEEK_RE2.test(l.week) && l.week < b.week ? { week: l.week, did: squaresOf(l.did), paid: linesIn(l.paid) } : null;
  return { week: b.week, base, did: squaresOf(b.did), paid: linesIn(b.paid), at: Number.isFinite(b.at) && b.at >= 0 ? b.at : 0, closed: b.closed === true, ...last ? { last } : {} };
}

// js/game/shop.js
var WEEK_RE3 = /^\d{4}-\d{2}-\d{2}$/;
var SHOP_PACKS = T.shop.packs.filter((id) => T.packs[id]?.price != null && T.shop.week[id] > 0);
var shopLevel = (id) => T.shop.from[id] || 1;
var shopOpen = (save, id) => SHOP_PACKS.includes(id) && playerLevel(save) >= shopLevel(id);
var openPacks = (save) => SHOP_PACKS.filter((id) => shopOpen(save, id));
function shopDeal(save, dateKey) {
  const open = openPacks(save);
  return open.length ? open[makeRng(hashSeed("shop-deal", dateKey)).int(open.length)] : null;
}
var shopPrice = (save, id, dateKey) => {
  const price = T.packs[id].price;
  return shopDeal(save, dateKey) === id ? Math.ceil(price * T.shop.dealPct / 100) : price;
};
var shopBought = (save, id, now) => save.shop?.week === weekOf(now) ? save.shop.bought[id] || 0 : 0;
var shopLeft = (save, id, now) => Math.max(0, (SHOP_PACKS.includes(id) ? T.shop.week[id] : 0) - shopBought(save, id, now));
function shopAdd(save, id, now) {
  const week = weekOf(now);
  const bought = save.shop?.week === week ? save.shop.bought : {};
  return { week, bought: { ...bought, [id]: (bought[id] || 0) + 1 } };
}
function cleanShop(x) {
  if (!x || typeof x !== "object" || typeof x.week !== "string" || !WEEK_RE3.test(x.week)) return void 0;
  const b = x.bought && typeof x.bought === "object" && !Array.isArray(x.bought) ? x.bought : {};
  return { week: x.week, bought: Object.fromEntries(Object.entries(b).filter(([id, n]) => SHOP_PACKS.includes(id) && Number.isInteger(n) && n > 0 && n <= 1e6)) };
}

// js/data/merchant-spots.js
var MERCHANT_SPOTS = {
  plaza: [[326, 338]],
  forest: [[706, 1090]],
  lake: [[462, 370]],
  river: [[254, 774]]
};

// js/game/merchant.js
var M3 = () => T.merchants;
var MERCHANT_KINDS = Object.keys(T.merchants.kinds);
var MATS_OF = Object.fromEntries(["junk", "uncommon", "rare", "epic"].map((tier) => [
  tier,
  CARD_IDS.filter((id) => CARDS[id].kind === "material" && CARDS[id].source && !CARDS[id].made && CARDS[id].rarity === tier)
]));
var tens = (n) => Math.max(10, Math.round(n / 10) * 10);
var tensDown = (n) => Math.max(10, Math.floor(n / 10) * 10);
function packCoins(id) {
  const c = M3().peddler;
  const p = T.packs[id];
  if (!p) return null;
  if (p.price != null) return tens(p.price * c.pct / 100);
  if (p.mutation && T.packs[p.of]?.price != null) return tens(T.packs[p.of].price * c.mutatedTimes);
  return c.coins[id] ?? null;
}
var POOLS2 = {};
function poolOf3(kind) {
  if (POOLS2[kind]) return POOLS2[kind];
  const m = M3();
  const out = [];
  const add = (id, give, get, limit, weight = 1) => out.push({ id, give, get, limit, weight });
  const rare = (c) => {
    for (const [id, t] of Object.entries(c.rare || {})) if (t.card ? CARDS[t.card] : T.packs[id]) add(`rare:${id}`, { ...t.give }, t.card ? { card: t.card } : { pack: id }, t.limit, t.weight);
  };
  const mid = (c) => {
    for (const [id, t] of Object.entries(c.mid || {})) if (!t.get.pack || T.packs[t.get.pack]) add(`mid:${id}`, { ...t.give }, { ...t.get }, t.limit ?? 1);
  };
  if (kind === "peddler") {
    const c = m.peddler;
    for (const [id, p] of Object.entries(T.packs)) {
      const coins = packCoins(id);
      if (coins != null) add(`buy:${id}`, { coins }, { pack: id }, p.mutation ? c.mutatedLimit : c.limit);
      if (p.up && T.packs[p.up]) add(`swap:${id}`, { packs: [id, c.swapOf?.[id] ?? c.swap] }, { pack: p.up }, c.swapLimit);
    }
    add("mystery", { coins: c.mystery.coins }, { mystery: true }, c.mystery.limit);
    mid(c);
  } else if (kind === "fishmonger") {
    const c = m.fishmonger;
    const fish2 = CARD_IDS.filter((id) => CARDS[id].kind === "fish");
    const rarities = Object.keys(RARITY).filter((r) => fish2.some((id) => CARDS[id].rarity === r));
    for (const r of rarities) {
      const [n, pack] = c.packs[r] || [];
      if (pack && T.packs[pack]) add(`fish:${r}`, { fish: [r, n] }, { pack }, c.limit);
      const [k, item] = c.items[r] || [];
      if (item && T.items[item]) add(`fishitem:${r}`, { fish: [r, k] }, { item }, c.limit);
      if (c.coins[r]) {
        const cheapest = Math.min(...fish2.filter((id) => CARDS[id].rarity === r).map((id) => CARDS[id].price));
        add(`fishcoins:${r}`, { fish: [r, c.coins[r]] }, { coins: tens(cheapest * c.coins[r] * c.coinTimes) }, c.limit);
      }
    }
    for (const [id, b] of Object.entries(T.fishing.bait)) if (b.mastery) add(`bait:${id}`, { fish: c.bait.fish }, { bait: [id, c.bait.n] }, c.limit);
    for (const [id, def] of Object.entries(T.items)) if ((def.farmWins || def.levels) && !def.cookOnly) add(`treat:${id}`, { fish: c.treat.fish }, { item: id }, c.limit);
    mid(c);
  } else if (kind === "collector") {
    const c = m.collector;
    const tiers = Object.keys(MATS_OF).filter((t) => MATS_OF[t].length);
    tiers.forEach((t, i) => {
      if (c.up[t] && tiers[i + 1]) add(`up:${t}`, { mat: [t, c.up[t]] }, { mat: tiers[i + 1] }, c.upLimit);
    });
    for (const [pack, [t, n]] of Object.entries(c.packs)) if (T.packs[pack]) add(`matpack:${pack}`, { mat: [t, n] }, { pack }, c.packLimit);
    for (const [t, [n, coins]] of Object.entries(c.coins)) add(`matcoins:${t}`, { mat: [t, n] }, { coins }, 1);
    mid(c);
    rare(c);
  } else if (kind === "curio") {
    const c = m.curio;
    for (const [id, def] of Object.entries(T.items)) if (def.ms && !def.relic) add(`boost:${id}`, { ...c.boost }, { item: id }, 1);
    if (CARDS.forge_charm) add("charm", { ...c.charm }, { card: "forge_charm" }, 1);
    for (const [pack, give] of Object.entries(c.packs)) if (T.packs[pack]) add(`curio:${pack}`, { ...give }, { pack }, 1);
    mid(c);
    rare(c);
  }
  return POOLS2[kind] = out;
}
function pricedFor(save, offer) {
  const pct = offer ? Math.min(90, treasurePct(save, "merchantPct")) : 0;
  if (!pct) return offer;
  const g = offer.give, give = { ...g };
  const less = (n) => Math.max(1, Math.floor(n * (100 - pct) / 100));
  if (g.coins) give.coins = tensDown(g.coins * (100 - pct) / 100);
  for (const k of ["fish", "mat", "packs"]) if (g[k]) give[k] = [g[k][0], less(g[k][1])];
  return { ...offer, give, cut: pct };
}
function mysteryPack(seed, no) {
  const w = Object.fromEntries(Object.keys(T.packs).filter((id) => packCoins(id)).map((id) => [id, 1e4 / packCoins(id)]));
  return weighted(makeRng(hashSeed(seed, "merchant-mystery", no)), w);
}
function weighted(rng, weights) {
  const list = Object.entries(weights);
  let r = rng.next() * list.reduce((a, [, w]) => a + w, 0);
  for (const [id, w] of list) if ((r -= w) < 0) return id;
  return list[list.length - 1][0];
}
function visitOf(no) {
  if (!Number.isInteger(no) || no < 0) return null;
  const m = M3();
  const rng = makeRng(hashSeed("merchant", no));
  if (rng.next() >= m.chance) return null;
  const kind = weighted(rng, Object.fromEntries(MERCHANT_KINDS.map((k) => [k, m.kinds[k].weight])));
  const scene = weighted(rng, m.scenes);
  const spots = MERCHANT_SPOTS[scene] || [];
  if (!spots.length) return null;
  const start = no * m.everyMs + rng.int(m.arriveMs);
  return { id: no, kind, name: m.kinds[kind].name, scene, at: [...spots[0]], start, end: start + m.stayMs };
}
function offersOf(visit, seed) {
  const pool = poolOf3(visit.kind);
  const rng = makeRng(hashSeed("merchant-offers", visit.id, seed >>> 0));
  const left = pool.map((_, i) => i);
  const picked = [];
  while (picked.length < M3().kinds[visit.kind].offers && left.length) {
    const at2 = rng.weighted(left.map((i) => pool[i].weight));
    picked.push(left.splice(at2, 1)[0]);
  }
  return picked.sort((a, b) => a - b).map((i) => pool[i]);
}
function merchantAt(now, grace = 0) {
  const no = Math.floor(now / M3().everyMs);
  for (const n of [no, no - 1]) {
    const v = visitOf(n);
    if (v && v.start <= now && now < v.end + grace) return v;
  }
  return null;
}
function tradesLeft(save, visit, offer) {
  const took = save.merchant?.visit === visit.id ? save.merchant.bought[offer.id] || 0 : 0;
  return Math.max(0, offer.limit - took);
}
function payable(save, kind, tier) {
  return Object.keys(save.stacks || {}).filter((id) => {
    const d = CARDS[id];
    return kind === "fish" ? d.kind === "fish" && d.rarity === tier : d.kind === "material" && !!d.source && !d.made && d.rarity === tier;
  });
}
var heldOf2 = (save, kind, tier) => payable(save, kind, tier).reduce((a, id) => a + save.stacks[id], 0);
var PICK_MOST = (() => {
  const most = (kind) => Math.max(0, ...Object.keys(RARITY).map((tier) => CARD_IDS.filter((id) => {
    const d = CARDS[id];
    return d.rarity === tier && (kind === "fish" ? d.kind === "fish" : d.kind === "material" && !!d.source && !d.made);
  }).length));
  return most("fish") + most("mat");
})();
function cardsToGive(save, offer, chosen = null, times = 1) {
  const out = {};
  for (const kind of ["fish", "mat"]) {
    const want = offer.give[kind];
    if (!want) continue;
    const [tier, per] = want;
    const n = per * times;
    const ids = payable(save, kind, tier);
    if (heldOf2(save, kind, tier) < n) return null;
    if (chosen) {
      const mine = Object.entries(chosen).filter(([id]) => ids.includes(id) || CARDS[id] && (kind === "fish" ? CARDS[id].kind === "fish" : CARDS[id].kind === "material"));
      if (mine.some(([id, k]) => !ids.includes(id) || !(Number.isInteger(k) && k > 0) || k > save.stacks[id])) return false;
      if (mine.reduce((a, [, k]) => a + k, 0) !== n) return false;
      for (const [id, k] of mine) out[id] = k;
      continue;
    }
    const held = (id) => save.stacks[id];
    ids.sort((a, b) => (kind === "fish" ? CARDS[a].price - CARDS[b].price : held(b) - held(a)) || (a < b ? -1 : 1));
    let left = n;
    for (const lastToo of [false, true]) {
      for (const id of ids) {
        if (!left) break;
        const room = held(id) - (out[id] || 0) - (lastToo ? 0 : 1);
        const k = Math.min(left, Math.max(0, room));
        if (k) {
          out[id] = (out[id] || 0) + k;
          left -= k;
        }
      }
    }
  }
  if (chosen && Object.keys(chosen).some((id) => !(id in out))) return false;
  return out;
}
function cardGot(save, offer, k = 0, seed = save.seed) {
  if (offer.get.card) return CARDS[offer.get.card] ? offer.get.card : null;
  if (offer.get.mat) {
    const pool = MATS_OF[offer.get.mat];
    return pool.length ? pool[makeRng(hashSeed(seed, "merchant-mat", (save.counters.merchant || 0) + k)).int(pool.length)] : null;
  }
  return null;
}

// js/game/folk.js
var F3 = () => T.folk;
var HOUR2 = 3600 * 1e3;
var FOLK = Object.keys(T.folk.people);
var person = (id) => typeof id === "string" && Object.hasOwn(F3().people, id) ? F3().people[id] : null;
var FOLK_MAPS = Object.keys(GIFT_SPOTS);
function folkWhere(id, now) {
  const p = person(id);
  if (!p || !Number.isFinite(now)) return null;
  const h = hourOf(now), hours = [...p.hours].sort((a, b) => a[0] - b[0]);
  const at2 = hours.filter(([from]) => from <= h).at(-1) || hours.at(-1);
  return FOLK_MAPS.includes(at2[1]) ? at2[1] : null;
}
function folkAbout(id, now, open = () => true) {
  const maps = [folkWhere(id, now), folkWhere(id, now - F3().graceMs)].filter(Boolean);
  return maps.find(open) || maps[0] || null;
}
function canGet(save, id, river2) {
  const c = CARDS[id];
  if (!c) return false;
  if (c.kind === "fish") return c.water === "river" ? river2 : isOpen(save, "lake");
  if (c.source === "water") return isOpen(save, "lake");
  if (c.source === "river") return river2;
  return isOpen(save, "forest");
}
var TASK_OPEN = {
  fish: (s) => isOpen(s, "lake"),
  forest: (s) => isOpen(s, "forest"),
  shake: () => true,
  cave: () => true,
  trips: (s) => isOpen(s, "trips"),
  geode: (s) => isOpen(s, "mountains"),
  bottle: (s, river2) => river2,
  dam: (s, river2) => river2,
  dry: (s, river2) => river2,
  packs: () => true,
  upgrade: (s) => isOpen(s, "forge"),
  craft: (s) => isOpen(s, "forge"),
  dust: (s) => isOpen(s, "magic"),
  museum: (s) => isOpen(s, "museum"),
  merchant: (s) => isOpen(s, "merchants")
};
var canDo = (save, task, river2) => typeof COUNTS[task] === "function" && !!F3().quest.goals[task] && !!TASK_OPEN[task]?.(save, river2);
function folkBoard(save, day) {
  const b = save.folk;
  if (b && b.day === day) return b;
  return { day, level: playerLevel(save), river: riverOpen(save), base: countsOf(save), done: [] };
}
function folkKept(save, day) {
  const b = folkBoard(save, day);
  if (b.gifts && b.asks) return b;
  const jobs = Object.values(folkJobs(save, day));
  return {
    ...b,
    gifts: b.gifts || Object.fromEntries(jobs.map((j) => [j.who, j.gift])),
    asks: b.asks || Object.fromEntries(jobs.filter((j) => j.kind === "ask").map((j) => [j.who, { id: j.id, n: j.n, pay: j.pay }]))
  };
}
function folkDay(before2, s, day) {
  if (typeof day !== "string" || s.folk?.day === day && s.folk.gifts && s.folk.asks) return;
  if (s.folk?.day !== day) {
    s.folk = folkKept(before2, day);
    return;
  }
  const kept2 = folkKept(before2, day);
  s.folk = { ...s.folk, gifts: s.folk.gifts || kept2.gifts, asks: s.folk.asks || kept2.asks };
}
var round5 = (n) => Math.max(5, Math.round(n / 5) * 5);
var askWorth = (id) => CARDS[id]?.kind === "fish" ? CARDS[id].price || 0 : T.market.material[CARDS[id]?.rarity] ?? 20;
var askPart = (id, n, level) => Math.min(1, askWorth(id) * n / (F3().ask.fullPerLevel * Math.max(1, level)));
var askKind = (id) => CARDS[id]?.kind === "fish" ? "fish" : T.packs.mining?.cards?.includes(id) ? "ore" : "material";
function askTop(id, held) {
  const A = F3().ask, [, hi] = A.count[CARDS[id]?.rarity] || [1, 1];
  return Math.min(A.most, Math.max(hi, Math.round(held * A.share / 100)));
}
function kindPack(kind, level, share) {
  const rows = (F3().ask.packs[kind] || []).filter(([lv, id]) => level >= lv && packCoins(id));
  const fit = rows.filter(([, id]) => packCoins(id) <= share);
  return (fit.length ? fit.reduce((a, b) => packCoins(b[1]) > packCoins(a[1]) ? b : a) : rows[0])?.[1] || null;
}
function randomPacks(share) {
  const all = Object.keys(T.packs).filter((id) => packCoins(id));
  const fit = all.filter((id) => packCoins(id) <= share);
  return Object.fromEntries((fit.length ? fit : all).map((id) => [id, 1e4 / packCoins(id)]));
}
function payThings(least, worth) {
  const [a, b] = least, w = askWorth;
  if (!a) return {};
  const alone = (id) => ({ [id]: Math.max(1, Math.round(worth / w(id))) });
  const ways = [];
  if (b) {
    const na = Math.max(1, Math.round(worth / 2 / w(a)));
    const nb = Math.round((worth - na * w(a)) / w(b));
    if (nb >= 1) ways.push({ [a]: na, [b]: nb });
  }
  ways.push(alone(a));
  if (b) ways.push(alone(b));
  const off = (way) => Math.abs(Object.entries(way).reduce((t, [id, n]) => t + n * w(id), 0) - worth);
  return ways.reduce((best, way) => off(way) < off(best) ? way : best);
}
function askOf(save, ids, rng, level) {
  const A = F3().ask;
  const id = ids[rng.weighted(ids.map((x) => 1 + Math.sqrt(heldOf(save, x))))];
  const n = 1 + rng.int(askTop(id, heldOf(save, id)));
  const worth = askWorth(id) * n;
  const others = rng.shuffle(ids.filter((x) => x !== id)).sort((a, b) => heldOf(save, a) - heldOf(save, b));
  const fit = others.filter((x) => askWorth(x) <= worth);
  const least = fit.length ? fit.slice(0, A.kinds) : [...others].sort((a, b) => askWorth(a) - askWorth(b)).slice(0, 1);
  const share = worth * (least.length ? A.packPct : 100) / 100;
  const pick = rng.int(A.randomOneIn) === 0 ? Object.entries(randomPacks(share)) : null;
  const pack = pick ? pick[rng.weighted(pick.map(([, w]) => w))][0] : kindPack(askKind(least[0] || id), level, share);
  const k = pack ? Math.max(least.length ? 0 : 1, Math.floor(share / packCoins(pack) + rng.next())) : 0;
  return { id, n, pay: { cards: payThings(least, worth), packs: k > 0 ? { [pack]: k } : {} } };
}
function folkJobs(save, day) {
  const b = folkBoard(save, day), level = b.level, river2 = !!b.river;
  const at2 = { ...save, player: { ...save.player, xp: playerXpFor(level) } };
  const rng = makeRng(hashSeed(save.seed, "folk", day));
  const pack = dailyPack(level);
  const xpOf2 = (pct) => Math.round(playerXpForNext(level) * pct / 100);
  const out = {};
  const packOf2 = (who) => (person(who).packs || []).filter(([lv, id]) => level >= lv && T.packs[id]).at(-1)?.[1] || pack;
  const giftOf2 = (who) => drawBonus(at2, makeRng(hashSeed(save.seed, "folk-gift", day, who)), { pack: packOf2(who) });
  const askers = FOLK.filter((id) => person(id).asks?.some((x) => canGet(at2, x, river2)));
  for (const who of rng.shuffle(askers).slice(0, F3().asks)) {
    const ids = person(who).asks.filter((x) => canGet(at2, x, river2));
    rng.next();
    rng.next();
    const ask = b.asks?.[who] || askOf(at2, ids, makeRng(hashSeed(save.seed, "folk-ask", day, who)), level);
    const part = askPart(ask.id, ask.n, level);
    const gift = b.gifts && Object.hasOwn(b.gifts, who) ? b.gifts[who] : makeRng(hashSeed(save.seed, "folk-gift-part", day, who)).next() < part ? giftOf2(who) : null;
    out[who] = { who, kind: "ask", id: ask.id, n: ask.n, pay: ask.pay, gift, xp: Math.max(1, Math.round(xpOf2(F3().ask.xpPct) * part)) };
  }
  const questers = FOLK.filter((id) => person(id).quests?.some((t) => canDo(at2, t, river2))).slice(0, F3().quests);
  for (const who of questers) {
    const tasks = person(who).quests.filter((t) => canDo(at2, t, river2));
    const task = tasks[rng.int(tasks.length)];
    out[who] = { who, kind: "quest", task, n: F3().quest.goals[task], coins: round5(F3().quest.coins + F3().quest.coinsPerLevel * level), gift: b.gifts?.[who] || giftOf2(who), xp: xpOf2(F3().quest.xpPct[task] ?? 1) };
  }
  return out;
}
function questDone(save, day, task) {
  const b = folkBoard(save, day), c = COUNTS[task];
  if (typeof c !== "function") return 0;
  const now = Number(c(save)) || 0;
  return Math.max(0, now - (Object.hasOwn(b.base, task) ? b.base[task] : now));
}
var jobReady = (save, day, job) => job.kind === "ask" ? heldOf(save, job.id) >= job.n : questDone(save, day, job.task) >= job.n;
function cleanFolk(b) {
  if (!b || typeof b !== "object" || typeof b.day !== "string" || !Number.isSafeInteger(b.level) || b.level < 1 || typeof b.river !== "boolean") return null;
  if (!b.base || typeof b.base !== "object" || Array.isArray(b.base) || !Object.values(b.base).every((n) => Number.isSafeInteger(n) && n >= 0)) return null;
  if (!Array.isArray(b.done) || !b.done.every((id) => person(id))) return null;
  const list = (x, ok) => x && typeof x === "object" && !Array.isArray(x) && Object.entries(x).every(([who, v]) => person(who) && ok(v, who));
  const out = { ...b };
  if (b.gifts !== void 0 && !list(b.gifts, (g) => g === null || isBonus(g))) delete out.gifts;
  if (b.asks !== void 0 && !list(b.asks, isAsk)) delete out.asks;
  return out.gifts === b.gifts && out.asks === b.asks ? b : out;
}
function isAsk(a, who) {
  const counts = (x, ok) => x && typeof x === "object" && !Array.isArray(x) && Object.entries(x).every(([id, n]) => ok(id) && Number.isSafeInteger(n) && n > 0);
  return !!a && typeof a === "object" && !!person(who).asks?.includes(a.id) && Number.isSafeInteger(a.n) && a.n > 0 && !!a.pay && typeof a.pay === "object" && counts(a.pay.cards, (id) => Object.hasOwn(CARDS, id) && (CARDS[id].kind === "fish" || CARDS[id].kind === "material")) && counts(a.pay.packs, (id) => Object.hasOwn(T.packs, id));
}

// js/game/lend.js
var HELPER_SLOT = 2;
var EMPTY = { uid: null, take: null, paid: 0, week: "", wins: 0, lookAt: 0, lentAt: 0 };
var WEEK = /^\d{4}-\d{2}-\d{2}$/;
var whole3 = (n) => Number.isSafeInteger(n) && n >= 0;
function lendOf(save) {
  const l = save?.lend;
  return l && typeof l === "object" ? { ...EMPTY, ...l } : { ...EMPTY };
}
var isHandle = (x) => typeof x === "string" && /^[0-9a-z]{2,16}$/.test(x);
function cleanLend(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const uid = typeof raw.uid === "string" && raw.uid.length <= 80 ? raw.uid : null;
  const out = {
    uid,
    take: isHandle(raw.take) ? raw.take : null,
    paid: whole3(raw.paid) ? raw.paid : 0,
    week: typeof raw.week === "string" && WEEK.test(raw.week) ? raw.week : "",
    wins: whole3(raw.wins) ? raw.wins : 0,
    lookAt: whole3(raw.lookAt) ? raw.lookAt : 0,
    lentAt: whole3(raw.lentAt) ? raw.lentAt : 0
  };
  return Object.entries(out).some(([key, v]) => v !== EMPTY[key]) ? out : null;
}
var weekWins = () => Math.max(0, Math.floor(T.lend.weekMost / Math.max(1, T.lend.dust)));
function lentHelper(save, away = []) {
  const uid = lendOf(save).uid;
  const c = uid ? save.cards?.[uid] : null;
  if (!c || CARDS[c.id]?.kind !== "creature" || away.includes(uid)) return null;
  const teams = [save.squad, ...Array.isArray(save.teams) ? save.teams : []].filter(Array.isArray);
  const slot = teams.flat().find((x) => x && x.c === uid) || {};
  const gear = (role, kind) => {
    const g = typeof slot[role] === "string" ? save.cards[slot[role]] : null;
    return g && CARDS[g.id]?.kind === kind ? { uid: slot[role], card: g } : null;
  };
  return { uid, c, e: gear("e", "equipment"), b: gear("b", "blessing") };
}
function lendRow(save, away = []) {
  const h = lentHelper(save, away);
  if (!h) return null;
  const cards2 = { [h.uid]: h.c };
  if (h.e) cards2[h.e.uid] = h.e.card;
  if (h.b) cards2[h.b.uid] = h.b.card;
  return { uid: h.uid, e: h.e?.uid ?? null, b: h.b?.uid ?? null, cards: structuredClone(cards2) };
}
function lendKey(name, row) {
  if (!row) return "none";
  const cards2 = Object.fromEntries(Object.entries(row.cards || {}).map(([uid, c]) => [uid, { ...c, xp: CARDS[c.id]?.kind === "creature" ? cardLevel(c) : c.xp }]));
  return JSON.stringify([name, row.uid, row.e, row.b, cards2]);
}
function helperFrom(row, cards2) {
  if (!row || typeof row !== "object" || typeof row.uid !== "string" || !cards2 || typeof cards2 !== "object") return null;
  const of = (uid, kind) => {
    const card = typeof uid === "string" ? cards2[uid] : null;
    return card && typeof card === "object" && CARDS[card.id]?.kind === kind ? card : null;
  };
  const c = of(row.uid, "creature");
  return c ? { c, e: of(row.e, "equipment"), b: of(row.b, "blessing") } : null;
}
function helperOk(h) {
  const is = (card, kind) => card && typeof card === "object" && CARDS[card.id]?.kind === kind && Number.isFinite(card.xp) && card.xp >= 0;
  return !!h && typeof h === "object" && is(h.c, "creature") && (h.e == null || is(h.e, "equipment")) && (h.b == null || is(h.b, "blessing"));
}
function helperUnit(h, name = "") {
  const unit = unitOf(h.c, h.e || null, h.b || null);
  return { ...unit, lent: String(name || "").slice(0, 20) };
}
var helperFights = (save, mode) => !!lendOf(save).take && T.lend.modes.includes(mode);
function lendDue(save, now) {
  const l = lendOf(save);
  if (!l.uid && !(l.lentAt && now - l.lentAt < T.lend.afterMs)) return false;
  return now - l.lookAt >= T.lend.checkMs || now < l.lookAt;
}

// js/game/save.js
var SAVE_VERSION = 26;
var OWN_COUNTS = 7;
var emptySquad = () => [0, 1, 2].map(() => ({ c: null, e: null, b: null }));
var newFishing = () => ({ xp: 0, casts: 0, caught: {}, pending: null, lastCast: 0, lastAuto: 0, rod: "wooden", bait: {}, use: null, sets: [], boardDay: "", won: [], first: false, today: null, autoWater: "lake" });
var HOLDING = ["boardWon", "casinoWon", "mineWon", "eventEnd", "deepWon", "museumFirst", "townMark", "giantWon", "lendWon", "bingoLine"];
function keepLetters(list) {
  let drop = Math.max(0, list.length - T.letters.keep);
  return list.filter((l) => drop > 0 && !l.held ? (drop--, false) : true);
}
var newDeep = () => ({ week: "", cleared: 0, at: 0, best: 0, bestAt: 0, boardWeek: "", won: [], first: false, podium: false });
var PRIZES_KEPT = 200;
var CLAIMS_KEPT = 200;
var SENT_KEPT = 5;
var newCasino = () => ({ chips: 0, day: "", cashed: 0, spun: "", flip: null, bj: null, hl: null, drink: null, today: null, ever: null, boardDay: "", won: [], first: false });
function newSave(seed, now) {
  return {
    v: SAVE_VERSION,
    seed: seed >>> 0,
    createdAt: now,
    coins: T.start.coins,
    dust: 0,
    // Stardust (the Magic shop: js/game/magic.js)
    packs: { ...T.start.packs },
    cards: {},
    // uid -> { id, n, q, xp, at }, see js/game/cards.js
    stacks: {},
    // fish and materials, held as counts: card id -> how many (isStack in js/game/cards.js)
    serials: {},
    // count (a design, or a design's variation) -> cards created so far
    index: {},
    // card id -> { n, first, best }, and gold / rainbow: how many of the n were that variation; a fish's g: its heaviest (grams)
    counters: { pack: 0, battle: 0, farm: 0, expedition: 0, craft: 0, forest: 0, buy: 0, upgrade: 0, shake: 0, geode: 0, merchant: 0, fought: 0 },
    squad: emptySquad(),
    // the team in use: three slots of { c, e, b }, uids or null
    team: 0,
    // which of the teams the squad is
    teams: Array.from({ length: T.teams.count }, () => null),
    // the other teams, as they were left; null for an empty one and where the squad is
    loadouts: Array.from({ length: T.expedition.loadouts }, () => []),
    // creatures kept together for expeditions (the Squad tab)
    artVotes: {},
    // what the player thinks of a card's picture: { id: 1 (likes it) or -1 }, for the owner's stats page
    progress: { cleared: 0 },
    player: { xp: 0 },
    // the player's own XP; the level is worked out from it (js/game/player.js)
    farm: { on: false, stage: 0, creditMs: 0, wins: 0, losses: 0, coinCarry: 0 },
    expeditions: [],
    // { no, tier, start, cards: [uid] }
    daily: { date: null, done: false },
    advent: { year: null, days: [], got: {} },
    // the advent calendar's doors opened in that year (days of the month), and the pack each gave
    sent: [],
    // the moves already done, by page: [page id, last move's number] (server/play.js)
    forest: { buddy: null, claimed: [], joined: null, grassAt: 0, fought: null },
    // the creature brought to the Forest (a uid; null: the squad's first), the boss fights whose loot was taken ('<boss>.<attempt>'), the boss last joined ('b<n>': the server pays its won fight if the player is away), and when a creature last jumped out of the tall grass
    merchant: null,
    // the travelling merchant's visit last traded with (js/game/merchant.js): { visit (its window's number), bought: { trade id: n } }
    casino: newCasino(),
    deep: newDeep(),
    // the Cave's weekly Deep (js/game/deep.js)
    museum: newMuseum(),
    // the museum on the Plaza: what was given, the visitors' finds of the day, and what the dragon holds to claim (js/game/museum.js)
    trade: { open: [], got: [] },
    // the cards put up at the Auction House: [{ id: the listing's, card, price, ends, auction? }]; got: the ids of what the Market kept for the player, given (js/game/trade.js)             // the casino's chips, the chips cashed out on `day`, the day of the last free spin, a coin flip's pot still on the table
    night: null,
    // what was bought at the night market, the night it was in (js/game/night.js): { key ('YYYY-MM-DD'), bought: { offer id: n } }
    // (and night life's own that night: leaf, moths, stars: js/game/nightlife.js)
    badges: [],
    // badges kept for good once earned (js/game/sheet.js BADGES: 'first-winter', 'giant', 'town-gold')
    event: null,
    // the event the player took part in: { id ('winter-2026'), flakes (its currency), bought: { shop item: n } this week, week (its Monday, 'YYYY-MM-DD') }
    items: {},
    // things to use up (T.items): id -> how many
    owed: {},
    // cards the server still has to give (card id -> how many): it does at the next request
    boosts: {},
    // boosts that were used: id -> { from, until } (ms)
    hat: null,
    // what the character wears on its head ('santa'), for everyone to see
    closet: [],
    // the hats, capes, tops, hairstyles, dyes, boots and accessories that are the player's (js/data/looks.js), worn or not
    outfits: [],
    // looks kept at the clothes shop's mirror ({ look, hat? } or null for an empty place), and how many places there are
    outfitSlots: T.clothes.outfits.free,
    pets: newPets(),
    // the pet shop's pets, tags and food (js/game/pets.js says what each part is)
    aura: 0,
    // until when a fire of gold burns round the character (a treasure found: js/game/ops.js addCards)
    letters: [],
    // { at, kind, ..., read }: what the game wrote to the player (the end of an event)
    seen: [],
    // the places the player has opened (place ids): the others wear a sparkle
    fishing: newFishing(),
    // the Lake: fishing XP, casts so far, the cast waiting to be reeled, when the rod last fished
    river: newRiver(),
    // the River's own things (js/game/river.js): otters, rod parts, the map, the hut, the dam
    mining: newMining(),
    // the mine under the Mountains (js/game/mine.js): Mining XP, the lamp, the finds taken
    clock: { lastSeen: now },
    away: null,
    // { ms, fights, wins, xp, pxp, coins } (pxp: the player's own XP): what the Farm did while away, waiting to be shown
    battle: null,
    // { mode, stage, date, seed, sides, actions }
    settings: { speed: 1 }
  };
}
var MIGRATIONS = {
  // 3 -> 4: a card's separate stat rolls become one quality, 0 to 100, as near to the old rolls as it gets
  3: (s) => ({
    ...s,
    v: 4,
    cards: Object.fromEntries(Object.entries(s.cards || {}).map(([uid, card]) => {
      const { r, ...rest } = card;
      const base = CARDS[card.id]?.base || {};
      const span = T.roll.maxPct - T.roll.minPct;
      const each = Object.keys(base).filter((key) => Number.isFinite(r?.[key])).map((key) => ((r[key] + 0.5) / base[key] * 100 - 100 - T.roll.minPct) * 100 / span);
      const q = each.length ? Math.round(each.reduce((a, b) => a + b, 0) / each.length) : 50;
      return [uid, { ...rest, q: Math.max(0, Math.min(99, q)) }];
    }))
  }),
  // 4 -> 5: every stat has a quality of its own. A card from before keeps the stats it had: each of
  // its stats takes the one quality the card rolled
  4: (s) => ({
    ...s,
    v: 5,
    cards: Object.fromEntries(Object.entries(s.cards || {}).map(([uid, card]) => [uid, CARDS[card?.id] ? { ...card, q: evenQuality(card.id, card.q) } : card]))
  }),
  // 5 -> 6: the shape is the same. New cards (Basic and Uncommon creatures, materials) and a second pack
  5: (s) => ({ ...s, v: 6 }),
  // 6 -> 7: a golden or rainbow card goes under a key of its own count ('ember_fox__gold#4'), and the
  // squad and the expeditions follow. It keeps its number here; the server gives it one of the new
  // count (server/play.js), so that every count runs from 1 with none twice.
  6: (s) => {
    const out = { ...s, v: 7, serials: { ...s.serials || {} } };
    for (const card of Object.values(out.cards || {})) {
      if (!variationOf(card)) continue;
      const count = countOf(card.id, card.m);
      if (Number.isInteger(card.n)) out.serials[count] = Math.max(out.serials[count] || 0, card.n);
    }
    return rekey(out);
  },
  // 7 -> 8: teams. The squad becomes the first of them, and the others start empty
  7: (s) => ({ ...s, v: 8, team: 0, teams: Array.from({ length: T.teams.count }, () => null) }),
  // 8 -> 9: the Forge makes a card (a new design, and a count of what was made), and the index says
  // which golden and rainbow cards were found. Before, it did not keep that: the cards held now are counted
  8: (s) => {
    const index = Object.fromEntries(Object.entries(s.index || {}).map(([id, ix]) => [id, { ...ix }]));
    for (const card of Object.values(s.cards || {})) {
      const m = variationOf(card);
      if (m && index[card.id]) index[card.id][m] = (index[card.id][m] || 0) + 1;
    }
    return { ...s, v: 9, index, counters: { ...s.counters || {}, craft: 0 } };
  },
  // 9 -> 10: XP is counted five times finer (so that every Farm stage gives a whole point more than the
  // one before): every XP number in the save is multiplied by five. What a level costs was multiplied
  // by five as well, so every card is at the level it was, as far into it as it was.
  9: (s) => {
    const five = (n) => Number.isFinite(n) ? n * 5 : n;
    const cards2 = Object.fromEntries(Object.entries(s.cards || {}).map(([uid, card]) => [uid, card && typeof card === "object" ? { ...card, xp: five(card.xp), ...card.cx !== void 0 ? { cx: five(card.cx) } : {} } : card]));
    return { ...s, v: 10, cards: cards2, away: s.away && typeof s.away === "object" ? { ...s.away, xp: five(s.away.xp) } : s.away };
  },
  // 10 -> 11: the player has a level of their own. A save from before starts with the XP of the stages
  // it has beaten and of the Farm fights it has had (earlierXp in js/game/player.js).
  10: (s) => ({ ...s, v: 11, player: { xp: earlierXp(s) } }),
  // 11 -> 12: the advent calendar's chances changed, so a door no longer works out what it held: the
  // save keeps the pack each door gave. A save from before gets what its doors held then.
  11: (s) => {
    const adv = s.advent && typeof s.advent === "object" ? s.advent : {};
    const days = Number.isInteger(adv.year) && Array.isArray(adv.days) ? adv.days.filter((d) => Number.isInteger(d)) : [];
    const date = (day) => `${adv.year}-${String(T.advent.month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return { ...s, v: 12, advent: { ...adv, got: Object.fromEntries(days.map((day) => [day, adventPackBefore(s.seed, date(day))])) } };
  },
  // 12 -> 13: the Forest. A save from before has brought nobody there and taken nothing.
  12: (s) => ({ ...s, v: 13, forest: { buddy: null, claimed: [] }, counters: { ...s.counters, forest: 0 } }),
  // 13 -> 14: the winter event. A save from before took part in none, and has nothing to use up.
  13: (s) => ({ ...s, v: 14, event: null, items: {}, boosts: {}, hat: null, letters: [], counters: { ...s.counters, buy: 0 } }),
  // 14 -> 15: the places opened. A save from before did not keep them: those the save shows were used
  // count as opened (the chest with cards in it, the cave with a stage won, ...); the rest get the sparkle.
  14: (s) => ({ ...s, v: 15, seen: usedPlaces(s) }),
  // 17 -> 18: rods and bait at the Lake; the Forge Charm is a card now (the ones held are owed as cards)
  17: (s) => {
    const { charm = 0, ...items } = s.items || {};
    return { ...s, v: 18, items, owed: charm > 0 ? { forge_charm: charm } : {}, fishing: { ...s.fishing, rod: "wooden", bait: {}, use: null } };
  },
  // 18 -> 19: fish are weighed: the day's best catch is its heaviest fish (one caught before is counted
  // with no weight: 0 g); a treasure found puts a fire round the player for an hour (none yet)
  18: (s) => {
    const t = s.fishing?.today;
    const today2 = t && typeof t === "object" ? { d: t.d, g: 0, bestFish: t.bestFish || null, fish: t.fish || 0, xp: t.xp || 0 } : null;
    return { ...s, v: 19, aura: 0, fishing: s.fishing ? { ...s.fishing, today: today2 } : s.fishing };
  },
  // 19 -> 20: travelling merchants. A save from before traded with none.
  19: (s) => ({ ...s, v: 20, merchant: null, counters: { ...s.counters, merchant: 0 } }),
  // 20 -> 21: the night market. A save from before bought nothing at it.
  20: (s) => ({ ...s, v: 21, night: null }),
  // 21 -> 22: the casino and the Market. A save from before has no chips and nothing up for sale.
  21: (s) => ({ ...s, v: 22, casino: newCasino(), trade: { open: [], got: [] } }),
  // 23 -> 24: a look is hair, skin and clothes (js/game/profile.js), where it was a cloak's colour; a colour
  // chosen before still reads, as that player's cape
  // (the hat of the Event Shop, and the hairstyle and hair colour worn, chosen when they were free: kept as the player's)
  23: (s) => ({ ...s, v: 24, closet: [s.hat, ...["hair", "hairc"].map((k) => readLook(s.profile?.look)?.[k])].filter((id) => id && kindOf(id)) }),
  // 24 -> 25: every level from 2 to 20 opens one part of the game (B37, 0.48.27): what the levels had opened for a save
  // from before stays open for it (js/game/player.js keptOf), till its own level opens it again. And the mine's cells
  // taken, kept by the day till then, go under the key of the layout they were taken in, 0.48.17's (v5: js/game/mine.js
  // gotKey), so the day's rock of the new layout gives them once more (bug hunt 7)
  24: (s) => ({ ...s, v: 25, player: { ...s.player || { xp: 0 }, kept: keptOf(s) }, ...s.mining?.got ? { mining: { ...s.mining, got: gotOfLayout(s.mining.got, 5) } } : {} }),
  // 25 -> 26: each fishing level takes 4 times the XP (B35, 2027-01-01: T.fishing xpBase / xpStep x4): the fishing XP
  // held, and the day's for the fishing board, are multiplied by 4 with it, so every level and every bar stay where they were
  25: (s) => ({ ...s, v: 26, ...s.fishing ? { fishing: { ...s.fishing, xp: (s.fishing.xp || 0) * 4, ...s.fishing.today ? { today: { ...s.fishing.today, xp: (s.fishing.today.xp || 0) * 4 } } : {} } } : {} }),
  // 22 -> 23: fish and materials are held as counts, not one card each: those held join their counts
  // (in validate, which does it for any such card still there), a fish's weight its kind's heaviest
  22: (s) => ({ ...s, v: 23, stacks: {} }),
  // 16 -> 17: fishing at the Lake
  16: (s) => ({ ...s, v: 17, fishing: newFishing() }),
  // 15 -> 16: an equipment or blessing no longer gains XP: it is upgraded at the Forge, +1 to +10, each
  // + worth about two of its old levels. A save from before gets +1 for every two levels it had gained,
  // and its XP goes.
  15: (s) => ({
    ...s,
    v: 16,
    counters: { ...s.counters, upgrade: 0 },
    cards: Object.fromEntries(Object.entries(s.cards || {}).map(([uid, card]) => {
      const kind = CARDS[card?.id]?.kind;
      if (kind !== "equipment" && kind !== "blessing") return [uid, card];
      const level = Math.min(levelOf(card.xp || 0), T.level.max[CARDS[card.id].rarity] ?? Infinity);
      const { cx, ...rest } = card;
      return [uid, { ...rest, xp: 0, u: Math.min(T.upgrade.max, Math.floor((level - 1) / 2)) }];
    }))
  })
};
var PLACE_ID = /^[a-z][a-z0-9_]{0,19}$/;
function usedPlaces(s) {
  const c = s.counters || {};
  const used = {
    chest: Object.keys(s.cards || {}).length > 0,
    shop: (c.pack || 0) > 0,
    cave: (s.progress?.cleared || 0) > 0,
    farm: (s.farm?.stage || 0) > 0,
    trips: (c.expedition || 0) > 0 || (s.expeditions || []).length > 0,
    forge: (c.craft || 0) > 0,
    camp: (c.forest || 0) > 0 || !!s.forest?.buddy,
    event: !!s.event,
    advent: (s.advent?.days || []).length > 0
  };
  return Object.keys(used).filter((id) => used[id]);
}
var variationOf = (card) => card && typeof card.m === "string" && Object.hasOwn(T.mutations, card.m) && CARDS[card.id] && statKeys(card.id).length ? card.m : null;
function rekey(save) {
  const to = {};
  const cards2 = {};
  for (const [uid, card] of Object.entries(save.cards || {})) {
    if (card && !variationOf(card)) delete card.m;
    const key = card && CARDS[card.id] ? uidOf(card) : uid;
    if (cards2[key]) fail(`two of its cards are ${key}`);
    cards2[key] = card;
    to[uid] = key;
  }
  save.cards = cards2;
  if (Array.isArray(save.squad)) {
    for (const slot of save.squad) for (const role of ["c", "e", "b"]) if (slot && slot[role] != null) slot[role] = to[slot[role]] ?? null;
  }
  if (Array.isArray(save.teams)) {
    for (const team of save.teams) {
      if (Array.isArray(team)) {
        for (const slot of team) for (const role of ["c", "e", "b"]) if (slot && slot[role] != null) slot[role] = to[slot[role]] ?? null;
      }
    }
  }
  if (Array.isArray(save.expeditions)) {
    for (const e of save.expeditions) if (e && Array.isArray(e.cards)) e.cards = e.cards.map((uid) => to[uid]).filter(Boolean);
  }
  return save;
}
function fail(why) {
  throw new Error(`This save cannot be used: ${why}.`);
}
function validate(save) {
  const isObj2 = (x) => x && typeof x === "object" && !Array.isArray(x);
  if (!isObj2(save)) fail("it is not a save");
  if (save.v !== SAVE_VERSION) fail("its version is not supported");
  if (!Number.isFinite(save.seed)) fail("the seed is missing");
  if (!Number.isFinite(save.coins) || save.coins < 0) fail("the coin count is broken");
  if (!(Number.isInteger(save.dust) && save.dust >= 0 && save.dust <= 1e12)) save.dust = 0;
  if (save.book !== void 0) {
    if (Array.isArray(save.book)) save.book = [...new Set(save.book.filter((k) => typeof k === "string" && k.length <= 40))];
    else delete save.book;
  }
  if (save.luck !== void 0) {
    const l = save.luck;
    if (isObj2(l) && Number.isFinite(l.xp) && l.xp >= 0) save.luck = { xp: Math.floor(Math.min(l.xp, 1e12)), paid: Number.isInteger(l.paid) && l.paid >= 1 ? l.paid : 1 };
    else delete save.luck;
  }
  for (const key of ["packs", "cards", "serials", "index", "counters", "progress", "farm", "daily", "clock", "settings"]) {
    if (!isObj2(save[key])) fail(`"${key}" is missing`);
  }
  if (!Array.isArray(save.squad) || save.squad.length !== 3) fail("the squad is broken");
  if (!Array.isArray(save.expeditions)) fail("the expeditions are broken");
  if ("giant" in save && !isObj2(save.giant)) delete save.giant;
  if ("seats" in save && !(isObj2(save.seats) && typeof save.seats.now === "string" && Array.isArray(save.seats.gone) && save.seats.gone.every((x) => typeof x === "string"))) delete save.seats;
  {
    const st = isObj2(save.stacks) ? save.stacks : {};
    save.stacks = Object.fromEntries(Object.entries(st).filter(([id, n]) => isStack(id) && Number.isInteger(n) && n > 0 && n <= 1e9));
    for (const [uid, card] of Object.entries(save.cards)) {
      if (!isStack(card?.id)) continue;
      save.stacks[card.id] = (save.stacks[card.id] || 0) + 1;
      const ix = save.index[card.id];
      if (Number.isInteger(card.g) && card.g > 0 && card.g <= 1e6 && isObj2(ix)) ix.g = Math.max(Number.isInteger(ix.g) ? ix.g : 0, card.g);
      delete save.cards[uid];
    }
    for (const ix of Object.values(save.index)) if (isObj2(ix) && "g" in ix && !(Number.isInteger(ix.g) && ix.g > 0 && ix.g <= 1e6)) delete ix.g;
  }
  for (const [uid, card] of Object.entries(save.cards)) {
    const def = CARDS[card?.id];
    if (!def) fail(`it holds an unknown card (${uid})`);
    if (!Number.isFinite(card.xp) || card.xp < 0) fail(`card ${uid} has broken XP`);
    if (!(def.kind === "creature" && Number.isInteger(card.st) && card.st > 0 && card.st <= 1e3)) delete card.st;
    card.xp = Math.min(card.xp, xpCapOf(card));
    if (Number.isInteger(card.cx) && card.cx > 0 && statKeys(card.id).length) card.cx = Math.min(card.cx, Math.floor(card.xp));
    else delete card.cx;
    if (!variationOf(card)) delete card.m;
    const kind = CARDS[card.id].kind;
    if (kind === "treasure" && typeof card.by === "string" && card.by.trim()) card.by = card.by.trim().slice(0, 40);
    else delete card.by;
    if (!(kind === "treasure" && CARDS[card.id].source === "giant" && Number.isSafeInteger(card.traded) && card.traded > 0)) delete card.traded;
    if (kind === "fish" && Number.isInteger(card.g) && card.g > 0 && card.g <= 1e6) {
    } else delete card.g;
    if ((kind === "equipment" || kind === "blessing") && Number.isInteger(card.u) && card.u > 0) card.u = Math.min(card.u, T.upgrade.max);
    else if (card.id === "fortune_stone" && Number.isInteger(card.u) && card.u > 0) card.u = Math.min(card.u, T.fortune.steps.length);
    else delete card.u;
    if (uid !== uidOf(card)) fail(`card ${uid} is mislabelled`);
    if (card.lock !== true) delete card.lock;
    const isQ = (q) => Number.isInteger(q) && q >= 0 && q <= 100;
    if (!statKeys(card.id).length) {
      card.q = {};
      card.xp = 0;
      continue;
    }
    const rolled = isObj2(card.q) ? statKeys(card.id).filter((key) => isQ(card.q[key])) : [];
    if (!rolled.length) fail(`card ${uid} has no quality`);
    const even = Math.round(rolled.reduce((sum, key) => sum + card.q[key], 0) / rolled.length);
    card.q = Object.fromEntries(statKeys(card.id).map((key) => [key, isQ(card.q[key]) ? card.q[key] : even]));
  }
  if (!Number.isInteger(save.present)) delete save.present;
  const adv = isObj2(save.advent) ? save.advent : {};
  save.advent = {
    year: Number.isInteger(adv.year) ? adv.year : null,
    days: Number.isInteger(adv.year) && Array.isArray(adv.days) ? [...new Set(adv.days.filter((d) => Number.isInteger(d) && d >= 1 && d <= 31))] : []
  };
  {
    const kept3 = Array.isArray(save.badges) ? save.badges.filter((b) => typeof b === "string" && b.length <= 32) : [];
    if (save.event?.id === "winter-2026") kept3.push("first-winter");
    save.badges = [...new Set(kept3)].slice(0, 64);
  }
  const fo = isObj2(save.forest) ? save.forest : {};
  save.forest = {
    buddy: typeof fo.buddy === "string" && save.cards[fo.buddy] && CARDS[save.cards[fo.buddy].id].kind === "creature" ? fo.buddy : null,
    claimed: Array.isArray(fo.claimed) ? fo.claimed.filter((k) => typeof k === "string" && /^b?\d{1,9}\.\d{1,4}$/.test(k)).slice(-CLAIMS_KEPT) : [],
    joined: typeof fo.joined === "string" && /^b\d{1,9}$/.test(fo.joined) ? fo.joined : null,
    grassAt: Number.isFinite(fo.grassAt) && fo.grassAt >= 0 ? fo.grassAt : 0,
    // (the creature, with what it carried, that last joined a boss: its claim's XP goes to it; uids kept as they are,
    // a card no longer held takes nothing)
    fought: isObj2(fo.fought) && typeof fo.fought.c === "string" && fo.fought.c.length <= 64 ? { c: fo.fought.c, e: typeof fo.fought.e === "string" && fo.fought.e.length <= 64 ? fo.fought.e : null, b: typeof fo.fought.b === "string" && fo.fought.b.length <= 64 ? fo.fought.b : null } : null
  };
  if (!Number.isInteger(save.counters.forest) || save.counters.forest < 0) save.counters.forest = 0;
  save.sent = (Array.isArray(save.sent) ? save.sent : []).filter((x) => Array.isArray(x) && x.length === 2 && typeof x[0] === "string" && x[0].length <= 24 && Number.isSafeInteger(x[1]) && x[1] >= 0).slice(-SENT_KEPT);
  const count = (x) => Number.isInteger(x) && x > 0;
  const ev = isObj2(save.event) ? save.event : null;
  save.event = ev && typeof ev.id === "string" && /^[a-z]+-\d{4}$/.test(ev.id) && T.event[ev.id.split("-")[0]] ? {
    id: ev.id,
    flakes: count(ev.flakes) ? ev.flakes : 0,
    bought: Object.fromEntries(Object.entries(isObj2(ev.bought) ? ev.bought : {}).filter(([id, n]) => T.event[ev.id.split("-")[0]].shop.some((x) => x.id === id) && count(n))),
    // (the week `bought` counts for, its Monday: none in a save from before the limits were weekly)
    ...typeof ev.week === "string" && /^\d{4}-\d{2}-\d{2}$/.test(ev.week) ? { week: ev.week } : {}
  } : null;
  const nt = isObj2(save.night) ? save.night : null;
  const ints = (list, most2) => [...new Set((Array.isArray(list) ? list : []).filter((x) => Number.isInteger(x) && x >= 0))].slice(0, most2);
  const lamps = (list) => [...new Set((Array.isArray(list) ? list : []).filter((x) => typeof x === "string" && /^[a-z]{1,20}\.\d{1,3}$/.test(x)))].slice(0, 50);
  const life = nt ? { leaf: ints(nt.leaf, 50), moths: lamps(nt.moths), stars: ints(nt.stars, 50) } : {};
  save.night = nt && typeof nt.key === "string" && /^\d{4}-\d{2}-\d{2}$/.test(nt.key) ? {
    key: nt.key,
    bought: Object.fromEntries(Object.entries(isObj2(nt.bought) ? nt.bought : {}).filter(([id, n]) => T.night.market.pool.some((o) => o.id === id) && count(n))),
    ...Object.fromEntries(Object.entries(life).filter(([, list]) => list.length))
  } : null;
  if (isObj2(save.items) && count(save.items.boots)) {
    const owed = isObj2(save.owed) ? save.owed : {};
    save.owed = { ...owed, swift_boots: (count(owed.swift_boots) ? owed.swift_boots : 0) + Math.min(save.items.boots, 100) };
  }
  save.items = Object.fromEntries(Object.entries(isObj2(save.items) ? save.items : {}).filter(([id, n]) => T.items[id] && count(n)));
  save.boosts = Object.fromEntries(Object.entries(isObj2(save.boosts) ? save.boosts : {}).filter(([id, b]) => T.items[id]?.ms && isObj2(b) && Number.isFinite(b.from) && Number.isFinite(b.until) && b.from < b.until).map(([id, b]) => [id, { from: b.from, until: b.until }]));
  save.closet = [...new Set(Array.isArray(save.closet) ? save.closet : [])].filter((id) => typeof id === "string" && kindOf(id) !== null && !Object.hasOwn(HAT_NEEDS, id));
  save.hat = Object.hasOwn(HAT_NAMES, save.hat ?? "") && (save.closet.includes(save.hat) || Object.hasOwn(HAT_NEEDS, save.hat)) ? save.hat : null;
  if (save.badge !== void 0 && !(typeof save.badge === "string" && /^[a-z0-9-]{1,32}$/.test(save.badge))) delete save.badge;
  const { free, most } = T.clothes.outfits;
  save.outfitSlots = Number.isInteger(save.outfitSlots) ? Math.min(most, Math.max(free, save.outfitSlots)) : free;
  save.outfits = (Array.isArray(save.outfits) ? save.outfits : []).slice(0, save.outfitSlots).map((o) => isObj2(o) && isLook(o.look) ? { look: o.look, ...Object.hasOwn(HAT_NAMES, o.hat ?? "") ? { hat: o.hat } : {} } : null);
  save.pets = cleanPets(save.pets);
  save.aura = Number.isFinite(save.aura) && save.aura > 0 ? save.aura : 0;
  save.letters = keepLetters((Array.isArray(save.letters) ? save.letters : []).filter((l) => isObj2(l) && Number.isFinite(l.at) && typeof l.kind === "string").map((l) => ({ ...l, read: l.read === true, held: l.held === true && HOLDING.includes(l.kind) })));
  if (!Number.isInteger(save.counters.buy) || save.counters.buy < 0) save.counters.buy = 0;
  if (!Number.isInteger(save.counters.upgrade) || save.counters.upgrade < 0) save.counters.upgrade = 0;
  const mer = isObj2(save.merchant) ? save.merchant : null;
  save.merchant = mer && Number.isInteger(mer.visit) && mer.visit >= 0 ? {
    visit: mer.visit,
    bought: Object.fromEntries(Object.entries(isObj2(mer.bought) ? mer.bought : {}).filter(([id, n]) => /^[a-z_]{1,12}(:[a-z_]{1,24})?$/.test(id) && count(n)).slice(0, 20))
  } : null;
  {
    const t = isObj2(save.trade) ? save.trade : {};
    save.trade = {
      open: (Array.isArray(t.open) ? t.open : []).filter((l) => isObj2(l) && Number.isSafeInteger(l.id) && l.id > 0 && isObj2(l.card) && CARDS[l.card.id] && Number.isInteger(l.card.n) && Number.isSafeInteger(l.price) && l.price > 0 && Number.isFinite(l.ends)).slice(0, T.trade.most || Infinity).map((l) => ({ id: l.id, card: l.card, price: l.price, ends: l.ends, ...l.auction === true ? { auction: true } : {} })),
      got: (Array.isArray(t.got) ? t.got : []).filter((id) => Number.isSafeInteger(id) && id > 0).slice(-T.trade.keepGot),
      // the listings of a game started over (its own, and those it bid on): what they bring pays nobody
      ...Array.isArray(t.dead) && t.dead.length ? { dead: t.dead.filter((id) => Number.isSafeInteger(id) && id > 0).slice(-200) } : {}
    };
  }
  if ("swap" in save) {
    const w = isObj2(save.swap) ? save.swap : {};
    const ids = (a) => (Array.isArray(a) ? a : []).filter((id) => Number.isSafeInteger(id) && id > 0).slice(-T.swap.keep);
    save.swap = { sent: ids(w.sent), took: ids(w.took), hearts: Number.isSafeInteger(w.hearts) && w.hearts > 0 ? w.hearts : 0 };
  }
  {
    const c = isObj2(save.casino) ? save.casino : {};
    const whole5 = (n) => Number.isInteger(n) && n >= 0 ? n : 0;
    const stats = (t) => ({ bet: whole5(t.bet), net: Number.isSafeInteger(t.net) ? t.net : 0, win: whole5(t.win), game: typeof t.game === "string" && /^[a-z]{1,12}$/.test(t.game) ? t.game : null });
    const f = c.flip;
    save.casino = {
      chips: whole5(c.chips),
      day: typeof c.day === "string" ? c.day.slice(0, 10) : "",
      cashed: whole5(c.cashed),
      spun: typeof c.spun === "string" ? c.spun.slice(0, 10) : "",
      flip: isObj2(f) && Number.isInteger(f.pot) && f.pot > 0 && Number.isInteger(f.n) && f.n >= 1 && f.n <= T.casino.flip.most ? { pot: f.pot, n: f.n, bet: whole5(f.bet), ...typeof f.d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(f.d) ? { d: f.d } : {} } : null,
      bj: null,
      hl: null,
      // a drink from the bar in hand: which, and until when
      drink: isObj2(c.drink) && Object.hasOwn(T.casino.bar.drinks, c.drink.id) && Number.isFinite(c.drink.until) && c.drink.until > 0 ? { id: c.drink.id, until: c.drink.until } : null,
      // the leaderboard's numbers: of a day, and of all time (js/game/casino.js casinoStaked)
      today: isObj2(c.today) && typeof c.today.d === "string" ? { d: c.today.d.slice(0, 10), ...stats(c.today) } : null,
      ever: isObj2(c.ever) ? stats(c.ever) : null,
      boardDay: typeof c.boardDay === "string" ? c.boardDay.slice(0, 10) : "",
      // (the day the leaderboard's prizes were last looked for)
      won: (Array.isArray(c.won) ? c.won : []).filter((k) => typeof k === "string" && k.length <= 24).slice(-PRIZES_KEPT),
      // (the prizes paid: 'day/tab')
      // whether they were ever first on a tab of it (the badge); a first from before this was kept: told by its letter
      first: c.first === true || save.letters.some((l) => l.kind === "casinoWon" && l.place === 1)
    };
    const card = (n) => Number.isInteger(n) && n >= 0 && n <= 51;
    const bj = c.bj;
    if (isObj2(bj) && Number.isInteger(bj.bet) && bj.bet > 0 && Array.isArray(bj.me) && bj.me.length >= 2 && bj.me.length <= 11 && bj.me.every(card) && card(bj.up)) save.casino.bj = { bet: bj.bet, me: [...bj.me], up: bj.up, ...typeof bj.d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(bj.d) ? { d: bj.d } : {} };
    const hl = c.hl;
    if (isObj2(hl) && Number.isInteger(hl.bet) && hl.bet > 0 && card(hl.card) && Number.isInteger(hl.pot) && hl.pot > 0 && Number.isInteger(hl.n) && hl.n >= 0 && hl.n < T.casino.hilo.most) {
      save.casino.hl = { bet: hl.bet, card: hl.card, pot: hl.pot, n: hl.n, ...typeof hl.d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(hl.d) ? { d: hl.d } : {} };
    }
  }
  {
    const d = isObj2(save.deep) ? save.deep : {};
    const day = (x) => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x) ? x : "";
    save.deep = {
      week: day(d.week),
      cleared: Number.isInteger(d.cleared) && d.cleared >= 0 && d.cleared <= 1e6 ? d.cleared : 0,
      at: Number.isFinite(d.at) && d.at >= 0 ? d.at : 0,
      boardWeek: day(d.boardWeek),
      won: (Array.isArray(d.won) ? d.won : []).filter((k) => day(k)).slice(-PRIZES_KEPT),
      best: Number.isInteger(d.best) && d.best >= 0 && d.best <= 1e6 ? d.best : 0,
      bestAt: Number.isFinite(d.bestAt) && d.bestAt >= 0 ? d.bestAt : 0,
      first: d.first === true,
      podium: d.podium === true || d.first === true
    };
    if (!save.deep.week) {
      save.deep.cleared = 0;
      save.deep.at = 0;
    }
    if (save.deep.cleared > save.deep.best) {
      save.deep.best = save.deep.cleared;
      save.deep.bestAt = save.deep.at;
    }
  }
  {
    const m = isObj2(save.museum) ? save.museum : {};
    const w = isObj2(m.wish) ? m.wish : { day: m.wish, done: [0] };
    const day = typeof w.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(w.day) ? w.day : "";
    const k = isObj2(m.held) ? m.held : {};
    const amount = (n) => Number.isInteger(n) && n > 0 && n <= 1e12 ? n : 0;
    save.museum = {
      given: [...new Set(Array.isArray(m.given) ? m.given : [])].filter((id) => THINGS.includes(id)),
      // (the finds whose Hall of Firsts prize was paid, kept over a start-over: not paid again; a letter still held
      // names some of them too)
      firsts: [.../* @__PURE__ */ new Set([
        ...Array.isArray(m.firsts) ? m.firsts : [],
        ...(Array.isArray(save.letters) ? save.letters : []).flatMap((l) => l?.kind === "museumFirst" && Array.isArray(l.finds) ? l.finds : [])
      ])].filter((id) => THINGS.includes(id)),
      wish: { day, done: day && Array.isArray(w.done) ? [...new Set(w.done.filter((n) => Number.isInteger(n) && n >= 0 && n < T.museum.wish.visitors))] : [] },
      held: { coins: amount(k.coins), dust: amount(k.dust) }
    };
  }
  {
    const t = cleanTown(save.town);
    if (t) save.town = t;
    else delete save.town;
    const b = cleanBingo(save.bingo);
    if (b) save.bingo = b;
    else delete save.bingo;
  }
  {
    const l = cleanLend(save.lend);
    if (l) save.lend = l;
    else delete save.lend;
  }
  for (const key of ["shake", "geode", "merchant"]) if (!Number.isInteger(save.counters[key]) || save.counters[key] < 0) save.counters[key] = 0;
  if (!Number.isSafeInteger(save.counters.fought) || save.counters.fought < 0) {
    const begun = Number.isSafeInteger(save.counters.battle) && save.counters.battle > 0 ? save.counters.battle : 0;
    save.counters.fought = Math.max(0, begun - (save.battle ? 1 : 0));
  }
  for (const key of ["star", "dusted", "forestWon", "smallGeode"]) if (key in save.counters && !(Number.isInteger(save.counters[key]) && save.counters[key] >= 0)) delete save.counters[key];
  delete save.counters.bought;
  {
    const sh = cleanShop(save.shop);
    if (sh) save.shop = sh;
    else delete save.shop;
  }
  if ("folk" in save) {
    const f = cleanFolk(save.folk);
    if (f) save.folk = f;
    else delete save.folk;
  }
  {
    const f = isObj2(save.fishing) ? save.fishing : {};
    const whole5 = (n) => Number.isInteger(n) && n >= 0 ? n : 0;
    const p = f.pending;
    const okCatch = (c) => isObj2(c) && typeof c.rarity === "string" && (c.kind === "card" ? !!CARDS[c.id] : c.kind === "pack" ? !!T.packs[c.pack] : c.kind === "part" ? !!T.fishing.river.parts[c.part] : c.kind === "roe" ? Number.isInteger(c.n) && c.n > 0 : c.kind === "otter" && !!T.fishing.river.otters[c.rarity]?.skins?.includes(c.skin));
    save.fishing = {
      xp: whole5(f.xp),
      casts: whole5(f.casts),
      lastCast: whole5(f.lastCast),
      lastAuto: whole5(f.lastAuto),
      pending: isObj2(p) && Number.isInteger(p.no) && p.no >= 0 && Number.isFinite(p.at) && okCatch(p.catch) ? { no: p.no, at: p.at, catch: p.catch, ...p.water === "river" ? { water: "river" } : {} } : null,
      autoWater: f.autoWater === "river" ? "river" : "lake",
      // (where the rod fishes by itself: the Lake or the River)
      // (each fish caught, not bought: the boards and the sets go by it. A save from before: its index counts, the best known)
      caught: isObj2(f.caught) ? Object.fromEntries(Object.entries(f.caught).filter(([id, n]) => FISH_IDS.includes(id) && Number.isInteger(n) && n > 0)) : caughtFromIndex(save),
      rod: T.fishing.rods[f.rod] ? f.rod : "wooden",
      bait: Object.fromEntries(Object.entries(isObj2(f.bait) ? f.bait : {}).filter(([id, n]) => T.fishing.bait[id] && Number.isInteger(n) && n > 0)),
      sets: [...new Set((Array.isArray(f.sets) ? f.sets : []).filter((r) => typeof r === "string" && T.fishing.sets[r.replace(/^river:/, "")]))],
      boardDay: typeof f.boardDay === "string" ? f.boardDay.slice(0, 10) : "",
      // (the day the leaderboard's prizes were last looked for)
      // whether they were ever first on a tab of its leaderboard (the badge); a first from before this was kept: told by
      // its letter (one with no place is from when only the first was paid)
      first: f.first === true || save.letters.some((l) => l.kind === "boardWon" && (l.place ?? 1) === 1),
      won: (Array.isArray(f.won) ? f.won : []).filter((k) => typeof k === "string" && k.length <= 24).slice(-PRIZES_KEPT),
      // (the prizes paid: 'day/board')     // (the rarities whose every fish was caught: rewarded)
      // the day's numbers for the leaderboard (js/game/fishing.js dayStats): of one day, whole, a known fish
      today: (() => {
        const t = f.today;
        if (!isObj2(t) || typeof t.d !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(t.d)) return null;
        const fish2 = FISH_IDS.includes(t.bestFish) && whole5(t.fish) ? t.bestFish : null;
        return { d: t.d, g: fish2 ? whole5(t.g) : 0, bestFish: fish2, fish: whole5(t.fish), xp: whole5(t.xp) };
      })()
    };
    save.fishing.use = save.fishing.bait[f.use] ? f.use : null;
  }
  save.river = cleanRiver(save.river);
  save.mining = cleanMining(save.mining);
  {
    const o = isObj2(save.owed) ? save.owed : {};
    save.owed = Object.fromEntries(Object.entries(o).filter(([id, n]) => CARDS[id] && Number.isInteger(n) && n > 0 && n <= 1e4));
    for (const [id, n] of Object.entries(save.owed)) if (isStack(id)) {
      save.stacks[id] = (save.stacks[id] || 0) + n;
      delete save.owed[id];
    }
  }
  save.seen = [...new Set((Array.isArray(save.seen) ? save.seen : []).filter((id) => typeof id === "string" && PLACE_ID.test(id)))].slice(0, T.seenMax);
  const got = isObj2(adv.got) ? adv.got : {};
  save.advent.got = Object.fromEntries(save.advent.days.filter((d) => T.packs[got[d]]).map((d) => [d, got[d]]));
  for (const [id, n] of Object.entries(save.packs)) {
    if (T.packs[id]) continue;
    delete save.packs[id];
    if (Number.isInteger(n) && n > 0) save.packs[T.rewards.pack] = (save.packs[T.rewards.pack] || 0) + n;
  }
  const kinds = { c: "creature", e: "equipment", b: "blessing" };
  for (const slot of save.squad) {
    for (const role of Object.keys(kinds)) {
      const card = save.cards[slot[role]];
      if (!card || CARDS[card.id].kind !== kinds[role]) slot[role] = null;
    }
  }
  const lo = Array.isArray(save.loadouts) ? save.loadouts : [];
  save.loadouts = Array.from({ length: T.expedition.loadouts }, (_, i) => [...new Set(Array.isArray(lo[i]) ? lo[i] : [])].filter((uid) => typeof uid === "string" && CARDS[save.cards[uid]?.id]?.kind === "creature").slice(0, T.expedition.maxCards));
  save.artVotes = Object.fromEntries(Object.entries(save.artVotes && typeof save.artVotes === "object" && !Array.isArray(save.artVotes) ? save.artVotes : {}).filter(([id, v]) => CARDS[id] && (v === 1 || v === -1)));
  save.team = Number.isInteger(save.team) && save.team >= 0 && save.team < T.teams.count ? save.team : 0;
  const kept2 = Array.isArray(save.teams) ? save.teams : [];
  save.teams = Array.from({ length: T.teams.count }, (_, i) => {
    if (i === save.team) return null;
    const seen = /* @__PURE__ */ new Set();
    const team = emptySquad().map((slot, n) => {
      for (const role of Object.keys(kinds)) {
        const uid = Array.isArray(kept2[i]) && isObj2(kept2[i][n]) ? kept2[i][n][role] : null;
        const card = typeof uid === "string" ? save.cards[uid] : null;
        if (card && CARDS[card.id].kind === kinds[role] && !seen.has(uid)) {
          slot[role] = uid;
          seen.add(uid);
        }
      }
      return slot;
    });
    return seen.size ? team : null;
  });
  for (const e of save.expeditions) e.cards = (e.cards || []).filter((uid) => save.cards[uid] && CARDS[save.cards[uid].id].kind === "creature");
  save.expeditions = save.expeditions.filter((e) => e.cards.length && T.expedition.tiers.some((t) => t.id === e.tier) && Number.isFinite(e.start));
  const out = new Set(save.expeditions.flatMap((e) => e.cards));
  for (const slot of save.squad) if (out.has(slot.c)) slot.c = null;
  if (save.profile !== void 0) {
    let ok = isObj2(save.profile) && isLook(save.profile.look);
    try {
      ok = ok && cleanName(save.profile.name) === save.profile.name;
    } catch {
      ok = false;
    }
    if (ok) save.profile = { name: save.profile.name, look: ownLook(save, save.profile.look), ...save.profile.fixed === true ? { fixed: true } : {} };
    else delete save.profile;
  }
  if (!Number.isFinite(save.clock.lastSeen)) fail("the clock is broken");
  if (!Number.isInteger(save.progress.cleared) || save.progress.cleared < 0) fail("the progress is broken");
  const paid = save.player?.paid;
  const keeps = Array.isArray(save.player?.kept) ? [...new Set(save.player.kept.filter((id) => typeof id === "string" && Object.hasOwn(T.player.unlocks, id)))] : [];
  save.player = {
    xp: Number.isFinite(save.player?.xp) && save.player.xp > 0 ? Math.floor(save.player.xp) : 0,
    ...Number.isInteger(paid) && paid > 1 && paid <= 1e3 ? { paid } : {},
    ...keeps.length ? { kept: keeps } : {}
  };
  save.farm.stage = Math.min(save.farm.stage | 0, save.progress.cleared);
  if (save.farm.stage < 1) save.farm.on = false;
  return save;
}
function migrate(raw, extra = {}) {
  const migrations = { ...MIGRATIONS, ...extra };
  let save;
  try {
    save = typeof raw === "string" ? JSON.parse(raw) : structuredClone(raw);
  } catch {
    fail("it is not readable");
  }
  if (!save || typeof save !== "object" || !Number.isInteger(save.v)) fail("it is not a DreamGravity save");
  if (save.v > SAVE_VERSION) fail("it comes from a newer version of the game");
  while (save.v < SAVE_VERSION) {
    const step2 = migrations[save.v];
    if (!step2) throw Object.assign(new Error("This save cannot be used: it is from before card numbers were shared, when everyone started again."), { tooOld: true });
    const from = save.v;
    save = step2(save);
    if (save.v !== from + 1) fail(`the step from version ${from} is broken`);
  }
  return validate(save);
}
function startOver(old, fresh, also = [], firsts = []) {
  const s = structuredClone(fresh);
  if (old?.profile) s.profile = old.profile;
  if (typeof old?.badge === "string") s.badge = old.badge;
  s.fishing.won = [...old?.fishing?.won || []];
  s.fishing.boardDay = old?.fishing?.boardDay || "";
  s.casino.won = [...old?.casino?.won || []];
  s.casino.boardDay = old?.casino?.boardDay || "";
  s.mining.won = [...old?.mining?.won || []];
  s.mining.boardDay = old?.mining?.boardDay || "";
  s.forest.claimed = [...old?.forest?.claimed || []];
  if (old?.advent) s.advent = structuredClone(old.advent);
  if (Number.isInteger(old?.present)) s.present = old.present;
  for (const k of ["won", "boardWeek", "first", "podium"]) if (old?.deep?.[k] !== void 0) s.deep[k] = structuredClone(old.deep[k]);
  s.sent = structuredClone(old?.sent || []);
  if (old?.giant) s.giant = structuredClone(old.giant);
  s.letters = structuredClone((old?.letters || []).filter((l) => l?.held));
  for (const k of ["fishing", "casino"]) if (old?.[k]?.first !== void 0) s[k].first = structuredClone(old[k].first);
  if (old?.seats) s.seats = structuredClone(old.seats);
  if (old?.swap) s.swap = structuredClone(old.swap);
  s.badges = [.../* @__PURE__ */ new Set([...old?.badges || [], ...s.badges || []])];
  s.museum.firsts = [.../* @__PURE__ */ new Set([...old?.museum?.firsts || [], ...(old?.letters || []).flatMap((l) => l?.kind === "museumFirst" && Array.isArray(l.finds) ? l.finds : []), ...firsts])];
  if (old?.town) s.town = structuredClone(old.town);
  if (old?.lend) s.lend = { ...structuredClone(old.lend), uid: null, take: null };
  if (old?.bingo) s.bingo = { ...structuredClone(old.bingo), base: countsOf(s) };
  const dead = [...old?.trade?.dead || [], ...(old?.trade?.open || []).map((l) => l.id), ...also];
  if (dead.length) s.trade.dead = [...new Set(dead)].slice(-200);
  return s;
}

// js/game/packs.js
var KINDS = ["creature", "equipment", "blessing", "material", "fish"];
function packPool(pack, kind, element = null) {
  const ok = (id) => CARDS[id]?.kind === kind && (!element || CARDS[id].element === element);
  if (pack.cards) return pack.cards.filter(ok);
  return CARD_IDS.filter((id) => ok(id) && (pack.wildOnly ? CARDS[id].wild : pack.wild || !CARDS[id].wild) && !CARDS[id].run && !CARDS[id].made);
}
function packOf(packId) {
  const pack = T.packs[packId];
  if (!pack) throw new Error(`unknown pack: ${packId}`);
  return pack;
}
var PACKS_IN_PACK = () => Object.keys(T.packs).filter((id) => !T.packs[id].contains);
var PACK_OF_PACKS_POOL = () => PACKS_IN_PACK().filter((id) => T.packs[id].holds.creature);
function lean(weights, pts) {
  if (!(pts > 0) || weights.length < 2) return weights;
  const total = weights.reduce((a, b) => a + b, 0);
  const move = Math.min(weights[0], total * pts / 100);
  const out = weights.slice();
  out[0] -= move;
  out[out.length - 1] += move;
  return out;
}
var byRarity2 = (list) => list.slice().sort((a, b) => (RARITY[a]?.order ?? 0) - (RARITY[b]?.order ?? 0));
function rollDesign(rng, pool, odds, luck3 = 0) {
  const rarities = byRarity2(Object.keys(odds).filter((r) => odds[r] > 0 && pool.some((id) => CARDS[id].rarity === r)));
  if (!rarities.length) throw new Error("That pack has nothing to give.");
  const rarity = rarities[rng.weighted(lean(rarities.map((r) => odds[r]), luck3))];
  return rng.pick(pool.filter((id) => CARDS[id].rarity === rarity));
}
function rollDesigns(pack, rng, luck3 = 0) {
  const of = (kind, element) => packPool(pack, kind, element);
  const elements = rng.shuffle(T.elements);
  const out = [];
  const kinds = pack.holds.any ? Array.from({ length: pack.holds.any }, () => Object.keys(pack.any)[rng.weighted(Object.values(pack.any))]) : [];
  for (const kind of KINDS) {
    const n = pack.holds.any ? kinds.filter((k) => k === kind).length : pack.holds[kind] || 0;
    for (let i = 0; i < n; i++) {
      out.push(rollDesign(rng, of(kind, kind === "creature" ? elements[i % elements.length] : null), pack.odds, luck3));
    }
  }
  if (pack.extra && rng.next() * 100 < pack.extra.pct + luck3) {
    const pool = CARD_IDS.filter((id) => CARDS[id].rarity === pack.extra.rarity && !CARDS[id].wild && !CARDS[id].run);
    if (pool.length) out.push(rng.pick(pool));
  }
  return out;
}
function openPack(packId, { seed, packNo, serials, given: given2 = null, now, luck: luck3 = 0 }) {
  const rng = makeRng(hashSeed(seed, "pack", packNo));
  const next = T.packs[packId]?.up;
  const up = next && T.packs[next] && makeRng(hashSeed(seed, "pack-up", packNo)).next() * 100 < T.packUpPct + luck3 ? next : null;
  const pack = packOf(up || packId);
  if (pack.contains === "pack") return { cards: [], serials: { ...serials }, pack: rng.pick(PACK_OF_PACKS_POOL()) };
  const giver = serialGiver(serials, given2);
  const cards2 = rollDesigns(pack, rng, luck3).map((id) => mint(id, rng, 0, now));
  if (pack.mutation) {
    const kinds = Object.keys(pack.mutation);
    for (const card of cards2) if (statKeys(card.id).length) card.m = kinds[rng.weighted(lean(kinds.map((kind) => pack.mutation[kind]), luck3))];
  }
  if (pack.many) {
    for (const card of cards2) {
      const [lo, hi] = pack.many[CARDS[card.id].rarity] || [1, 1];
      const x = lo + rng.int(hi - lo + 1);
      if (x > 1) card.x = x;
    }
  }
  for (const card of cards2) card.n = giver.next(countOf(card.id, card.m));
  return { cards: cards2, serials: giver.counters, ...bonusOf(pack, rng), ...up ? { up } : {} };
}
function bonusOf(pack, rng) {
  if (!pack.bonus) return {};
  let roll = rng.next() * 100;
  for (const [id, pct] of Object.entries(pack.bonus)) {
    if (roll < pct) return { bonus: id };
    roll -= pct;
  }
  return {};
}
var packCounts = (packId, { seed, packNo, luck: luck3 = 0 }) => openPack(packId, { seed, packNo, serials: {}, now: 0, luck: luck3 }).cards.map((c) => countOf(c.id, c.m));

// js/data/statuses.js
var STATUSES = {
  burn: { name: "Burning", kind: "tick", bad: true, icon: "st-burn", text: "Takes {power} damage at the start of its turn." },
  weaken: { name: "Weakened", kind: "timed", bad: true, icon: "st-weaken", text: "Deals {power}% less damage." },
  boost: { name: "Boosted", kind: "timed", bad: false, icon: "st-boost", text: "Deals {power}% more damage." },
  stun: { name: "Stunned", kind: "timed", bad: true, icon: "st-stun", text: "Skips its next turn." },
  taunt: { name: "Guarding", kind: "timed", bad: false, icon: "st-taunt", text: "Enemies must target it." },
  primed: { name: "Primed", kind: "timed", bad: false, icon: "st-boost", text: "Its next attack hits double." }
};

// js/game/effects.js
var alive = (u) => !!u && u.hp > 0;
var allies = (s, u) => s.units.filter((x) => x && x.side === u.side && x.hp > 0);
var enemies = (s, u) => s.units.filter((x) => x && x.side !== u.side && x.hp > 0);
var statusOf = (u, id) => u.statuses.find((x) => x.id === id);
var modsOf = (u) => u.passives.flatMap((p) => p.mods || []);
function rand(s) {
  const r = step(s.rng);
  s.rng = r.a;
  return r.value;
}
function holds2(when, src, tgt) {
  switch (when) {
    case void 0:
    case null:
      return true;
    case "firstAttack":
      return !src.attacked;
    case "targetBurning":
      return !!statusOf(tgt, "burn");
    case "targetBelowHalf":
      return tgt.hp * 2 < tgt.maxHp;
    case "selfBelowHalf":
      return src.hp * 2 < src.maxHp;
    case "targetMoreHealth":
      return tgt.maxHp > src.maxHp;
    default:
      throw new Error(`unknown condition: ${when}`);
  }
}
var fatiguePct = (round) => 100 + Math.max(0, round - T.battle.fatigueFrom + 1) * T.battle.fatiguePct;
var evadePct = (tgt) => Math.max(0, ...modsOf(tgt).filter((m) => m.mod === "evadeFirstHit").map((m) => m.pct));
function hitAmount(s, src, tgt, pct, { indirect = false } = {}) {
  let bonus2 = (statusOf(src, "boost")?.power || 0) - (statusOf(src, "weaken")?.power || 0);
  if (!indirect && statusOf(src, "primed")) bonus2 += 100;
  for (const m of modsOf(src)) if (m.mod === "dealPct" && holds2(m.when, src, tgt)) bonus2 += m.pct;
  for (const a of allies(s, src)) {
    if (a !== src) {
      for (const m of modsOf(a)) if (m.mod === "auraDealPct") bonus2 += m.pct;
    }
  }
  bonus2 = Math.max(-90, bonus2);
  let take = 100;
  for (const m of modsOf(tgt)) if (m.mod === "takePct") take += m.pct;
  take = Math.max(10, take);
  let amount = Math.floor(src.dmg * pct * (100 + bonus2) / 1e4);
  amount = Math.floor(amount * elementPct(src.element, tgt.element) * fatiguePct(s.round) * take / 1e6);
  if (!tgt.evaded) {
    const evade = evadePct(tgt);
    if (evade) amount = Math.floor(amount * (100 - evade) / 100);
  }
  return Math.max(1, amount);
}
var endurer = (u) => u.passives.find((p) => (p.mods || []).some((m) => m.mod === "endure")) || null;
function damage(s, tgt, amount, ev, { from = null, pierce = false, kind = "hit", strong = false, weak = false } = {}) {
  if (!alive(tgt)) return 0;
  let absorbed = 0;
  if (!pierce && tgt.shield > 0) {
    absorbed = Math.min(tgt.shield, amount);
    tgt.shield -= absorbed;
  }
  let lost = Math.min(tgt.hp, amount - absorbed);
  const could = lost >= tgt.hp && !tgt.endured ? endurer(tgt) : null;
  const once = could?.mods.find((m) => m.mod === "endure" && m.once);
  const side = once ? `${tgt.side}:${could.name}${once.of != null ? `:${once.of}` : ""}` : null;
  const endures = could && !(side && (s.once || []).includes(side)) ? could : null;
  if (endures) {
    tgt.endured = true;
    if (side) (s.once ||= []).push(side);
    lost = tgt.hp - 1;
    ev.push({ t: "trigger", unit: tgt.id, name: endures.name });
  }
  tgt.hp -= lost;
  if (tgt.hp <= 0) {
    tgt.statuses = [];
    tgt.shield = 0;
  }
  ev.push({ t: "damage", unit: tgt.id, from, amount, absorbed, lost, hp: tgt.hp, shield: tgt.shield, kind, strong, weak });
  if (tgt.hp <= 0) {
    ev.push({ t: "death", unit: tgt.id });
    fire(s, tgt, "death", { attacker: from == null ? null : s.units[from] }, ev, { posthumous: true });
  }
  return lost;
}
function heal(s, tgt, amount, ev, by = tgt) {
  if (!alive(tgt)) return 0;
  const gained = Math.min(tgt.maxHp - tgt.hp, Math.max(0, amount));
  if (gained <= 0) return 0;
  tgt.hp += gained;
  ev.push({ t: "heal", unit: tgt.id, by: by.id, amount: gained, hp: tgt.hp });
  return gained;
}
function lowest(list, f) {
  return list.length ? [list.reduce((a, b) => f(b) < f(a) ? b : a)] : [];
}
function select(s, to, ctx) {
  const me = ctx.actor;
  switch (to) {
    case "self":
      return [me];
    case "target":
      return ctx.target ? [ctx.target] : [];
    case "attacker":
      return ctx.attacker ? [ctx.attacker] : [];
    case "allEnemies":
      return enemies(s, me);
    case "allAllies":
      return allies(s, me);
    case "randomEnemy": {
      const list = enemies(s, me);
      return list.length ? [list[Math.floor(rand(s) * list.length)]] : [];
    }
    case "weakestEnemy":
      return lowest(enemies(s, me), (u) => u.hp);
    case "weakestAlly":
      return lowest(allies(s, me), (u) => u.hp / u.maxHp);
    default:
      throw new Error(`unknown target: ${to}`);
  }
}
function strike(s, src, tgt, e, ctx, ev) {
  if (!alive(src) && !ctx.posthumous || !alive(tgt)) return;
  if (!ctx.indirect) {
    for (const p of src.passives) if ((p.mods || []).some((m) => m.told && m.mod === "dealPct" && holds2(m.when, src, tgt))) ev.push({ t: "trigger", unit: src.id, name: p.name });
  }
  const el = elementPct(src.element, tgt.element);
  const amount = hitAmount(s, src, tgt, e.pct, { indirect: !!ctx.indirect });
  const evade = tgt.evaded ? 0 : evadePct(tgt);
  if (evade) {
    tgt.evaded = true;
    ev.push({ t: "evade", unit: tgt.id, pct: evade });
  }
  if (!ctx.indirect && statusOf(src, "primed")) ctx.usedPrimed = true;
  const lost = damage(s, tgt, amount, ev, {
    from: src.id,
    pierce: !!e.pierce,
    kind: ctx.indirect ? "reflect" : "hit",
    strong: el > 100,
    weak: el < 100
  });
  ctx.dealt = true;
  if (e.leech && lost > 0) heal(s, src, Math.floor(lost * e.leech / 100), ev);
  if (ctx.indirect) {
    if (e.chain && ctx.passive && !alive(tgt)) firePassive(s, src, ctx.passive, "kill", { target: tgt }, ev, !!ctx.posthumous);
    return;
  }
  fire(s, src, "attack", { target: tgt }, ev);
  if (alive(tgt)) fire(s, tgt, "damaged", { attacker: src }, ev);
  else fire(s, src, "kill", { target: tgt }, ev);
}
function addStatus(s, tgt, e, ctx, ev) {
  if (!alive(tgt)) return;
  const def = STATUSES[e.id];
  if (!def) throw new Error(`unknown status: ${e.id}`);
  let power = e.power || 0;
  if (e.id === "burn") power = Math.max(1, Math.floor(ctx.actor.dmg * power / 100));
  const fresh = def.kind === "timed" && s.turnOf === tgt.id;
  let st = statusOf(tgt, e.id);
  if (st) {
    st.turns = Math.max(st.turns, e.turns);
    st.power = Math.max(st.power, power);
  } else {
    st = { id: e.id, turns: e.turns, power };
    tgt.statuses.push(st);
  }
  if (fresh) st.fresh = true;
  ev.push({ t: "status", unit: tgt.id, by: ctx.actor.id, id: e.id, turns: st.turns, power: st.power });
}
function run(s, effects, ctx, ev) {
  for (const e of effects) {
    if (!ctx.posthumous && !alive(ctx.actor)) return;
    switch (e.op) {
      case "damage":
        for (let h = 0; h < (e.hits || 1); h++) {
          for (const tgt of select(s, e.to, ctx)) strike(s, ctx.actor, tgt, e, ctx, ev);
        }
        break;
      case "heal":
        for (const tgt of select(s, e.to, ctx)) heal(s, tgt, Math.floor(tgt.maxHp * e.pctMax / 100), ev, ctx.actor);
        break;
      case "shield":
        for (const tgt of select(s, e.to, ctx)) {
          if (!alive(tgt)) continue;
          tgt.shield = Math.max(tgt.shield, Math.floor(tgt.maxHp * e.pctMax / 100));
          ev.push({ t: "shield", unit: tgt.id, by: ctx.actor.id, shield: tgt.shield });
        }
        break;
      case "status":
        for (const tgt of select(s, e.to, ctx)) addStatus(s, tgt, e, ctx, ev);
        break;
      case "charge":
        for (const tgt of select(s, e.to, ctx)) {
          if (!alive(tgt)) continue;
          tgt.charge = Math.max(0, Math.min(tgt.cost, tgt.charge + e.n));
          ev.push({ t: "charge", unit: tgt.id, charge: tgt.charge });
        }
        break;
      case "cleanse":
        for (const tgt of select(s, e.to, ctx)) {
          if (!alive(tgt) || !tgt.statuses.some((x) => STATUSES[x.id].bad)) continue;
          tgt.statuses = tgt.statuses.filter((x) => !STATUSES[x.id].bad);
          ev.push({ t: "cleanse", unit: tgt.id });
        }
        break;
      default:
        throw new Error(`unknown op: ${e.op}`);
    }
  }
}
function fire(s, unit, on2, extra, ev, { posthumous = false } = {}) {
  if (!unit || !posthumous && !alive(unit)) return;
  for (const p of unit.passives) firePassive(s, unit, p, on2, extra, ev, posthumous);
}
function firePassive(s, unit, p, on2, extra, ev, posthumous = false) {
  for (const tr of p.triggers || []) {
    if (tr.on !== on2) continue;
    if (tr.once) {
      const key = `${unit.side}:${p.name}`;
      if ((s.once ||= []).includes(key)) continue;
      s.once.push(key);
    }
    const out = [];
    run(s, tr.effects, { actor: unit, indirect: true, posthumous, passive: p, ...extra }, out);
    if (out.length) ev.push({ t: "trigger", unit: unit.id, name: p.name }, ...out);
  }
}
function tick(s, u, ev) {
  for (const st of [...u.statuses]) {
    if (STATUSES[st.id].kind !== "tick") continue;
    if (st.id === "burn") damage(s, u, st.power, ev, { kind: "burn" });
    if (!alive(u)) return;
    st.turns--;
    ev.push(st.turns <= 0 ? { t: "expire", unit: u.id, id: st.id } : { t: "turns", unit: u.id, id: st.id, turns: st.turns });
  }
  u.statuses = u.statuses.filter((x) => x.turns > 0);
}
function countDown(u, ev) {
  if (!alive(u)) return;
  for (const st of u.statuses) {
    if (STATUSES[st.id].kind !== "timed") continue;
    if (st.fresh) delete st.fresh;
    else {
      st.turns--;
      ev.push(st.turns <= 0 ? { t: "expire", unit: u.id, id: st.id } : { t: "turns", unit: u.id, id: st.id, turns: st.turns });
    }
  }
  u.statuses = u.statuses.filter((x) => x.turns > 0);
}

// js/game/battle.js
function createBattle({ seed, sides: sides2, first = 0 }) {
  const units = [];
  sides2.forEach((specs, side) => {
    for (let slot = 0; slot < 3; slot++) {
      const spec = specs[slot];
      units.push(spec ? {
        ...structuredClone(spec),
        id: side * 3 + slot,
        side,
        slot,
        hp: spec.maxHp,
        shield: 0,
        charge: 0,
        statuses: [],
        attacked: false,
        evaded: false
      } : null);
    }
  });
  if (!units.slice(0, 3).some(Boolean) || !units.slice(3).some(Boolean)) throw new Error("both sides need a creature");
  familyPassives(units);
  const lists = [0, 1].map((side) => units.filter((u) => u && u.side === side).flatMap((u) => new Array(u.turns || 1).fill(u.id)).slice(0, 3));
  const order = [];
  for (let i = 0; i < 3; i++) {
    for (const side of [first, 1 - first]) if (lists[side][i] != null) order.push(lists[side][i]);
  }
  const s = { seed: seed >>> 0, rng: seed >>> 0, round: 1, order, ptr: -1, turnOf: null, active: null, winner: null, units };
  const ev = [{ t: "start", first }];
  for (const id of new Set(order)) fire(s, s.units[id], "battleStart", {}, ev);
  nextTurn(s, ev);
  return { state: s, events: ev };
}
function familyPassives(units) {
  for (const side of [0, 1]) {
    const mine = units.filter((u) => u && u.side === side);
    const count = {};
    for (const u of mine) {
      const f = FAMILY_OF[u.cardId];
      if (f) count[f] = (count[f] || 0) + 1;
    }
    for (const u of mine) {
      const f = FAMILY_OF[u.cardId];
      if (!f || count[f] < 2) continue;
      u.family = { id: f, n: count[f] };
      u.passives = [...u.passives, { name: FAMILIES[f].name, ...structuredClone(FAMILIES[f][count[f] >= 3 ? "three" : "two"]) }];
    }
  }
}
function checkEnd(s, ev) {
  if (s.winner != null) return true;
  const a = s.units.some((u) => u && u.side === 0 && u.hp > 0);
  const b = s.units.some((u) => u && u.side === 1 && u.hp > 0);
  if (a && b) return false;
  finish(s, a ? 0 : 1, ev);
  return true;
}
function finish(s, winner, ev) {
  s.winner = winner;
  s.active = null;
  s.turnOf = null;
  ev.push({ t: "end", winner });
}
function healthShare(s, side) {
  let hp = 0;
  let max = 0;
  for (const u of s.units) if (u && u.side === side) {
    hp += Math.max(0, u.hp);
    max += u.maxHp;
  }
  return hp / max;
}
function nextTurn(s, ev) {
  for (; ; ) {
    if (checkEnd(s, ev)) return;
    s.ptr++;
    if (s.ptr >= s.order.length) {
      s.ptr = 0;
      s.round++;
      for (const u2 of s.units) if (u2) u2.evaded = false;
      if (s.round > T.battle.maxRounds) {
        finish(s, healthShare(s, 0) > healthShare(s, 1) ? 0 : 1, ev);
        return;
      }
      ev.push({ t: "round", round: s.round });
    }
    const u = s.units[s.order[s.ptr]];
    if (!alive(u)) continue;
    s.turnOf = u.id;
    ev.push({ t: "turn", unit: u.id, round: s.round });
    if (u.charge < u.cost) {
      u.charge++;
      ev.push({ t: "charge", unit: u.id, charge: u.charge });
    }
    tick(s, u, ev);
    if (alive(u)) fire(s, u, "turnStart", {}, ev);
    if (checkEnd(s, ev)) return;
    if (!alive(u)) {
      s.turnOf = null;
      continue;
    }
    if (statusOf(u, "stun")) {
      ev.push({ t: "skip", unit: u.id });
      countDown(u, ev);
      s.turnOf = null;
      continue;
    }
    s.active = u.id;
    return;
  }
}
function legalActions(s) {
  if (s.winner != null || s.active == null) return [];
  const u = s.units[s.active];
  const foes = enemies(s, u);
  const guards = foes.filter((f) => statusOf(f, "taunt"));
  const targets = guards.length ? guards : foes;
  const out = targets.map((t) => ({ type: "attack", target: t.id }));
  if (u.charge >= u.cost) {
    if (u.ability.target === "enemy") for (const t of targets) out.push({ type: "ability", target: t.id });
    else out.push({ type: "ability", target: null });
  }
  return out;
}
function applyAction(state, action) {
  if (state.winner != null) throw new Error("the battle is over");
  const target = action.target ?? null;
  if (!legalActions(state).some((a) => a.type === action.type && a.target === target)) {
    throw new Error(`illegal action: ${JSON.stringify(action)}`);
  }
  const s = structuredClone(state);
  const ev = [];
  const u = s.units[s.active];
  const ctx = { actor: u, target: target == null ? null : s.units[target] };
  s.active = null;
  if (action.type === "attack") {
    ev.push({ t: "action", unit: u.id, type: "attack", target, name: "Attack" });
    run(s, [{ op: "damage", to: "target", pct: 100 }], ctx, ev);
  } else {
    u.charge = 0;
    ev.push({ t: "action", unit: u.id, type: "ability", target, name: u.ability.name });
    ev.push({ t: "charge", unit: u.id, charge: 0 });
    run(s, u.ability.effects, ctx, ev);
  }
  if (ctx.dealt) u.attacked = true;
  if (ctx.usedPrimed && alive(u)) {
    u.statuses = u.statuses.filter((x) => x.id !== "primed");
    ev.push({ t: "expire", unit: u.id, id: "primed" });
  }
  countDown(u, ev);
  s.turnOf = null;
  nextTurn(s, ev);
  return { state: s, events: ev };
}
function replay({ seed, sides: sides2, first = 0, actions = [], enemy }) {
  let { state, events } = createBattle({ seed, sides: sides2, first });
  const all = [...events];
  let used = 0;
  while (state.winner == null) {
    const side = state.units[state.active].side;
    let action;
    if (side === 1) action = enemy(state);
    else if (used < actions.length) action = actions[used++];
    else break;
    const r = applyAction(state, action);
    state = r.state;
    all.push(...r.events);
  }
  return { state, events: all, used };
}
function playOut({ seed, sides: sides2, first = 0, policies }) {
  let { state, events } = createBattle({ seed, sides: sides2, first });
  const all = [...events];
  while (state.winner == null) {
    const r = applyAction(state, policies[state.units[state.active].side](state));
    state = r.state;
    all.push(...r.events);
  }
  return { state, events: all };
}

// js/game/ai.js
function wants(s, u) {
  switch (u.ability.ai) {
    case "noShield":
      return u.shield === 0;
    case "twoEnemies":
      return enemies(s, u).length >= 2;
    case "twoAllies":
      return allies(s, u).length >= 2;
    case "allyHurt":
      return allies(s, u).some((a) => a.hp * 5 < a.maxHp * 4);
    // somebody is below four fifths
    default:
      return true;
  }
}
function abilityPct(u) {
  const d = u.ability.effects.find((e) => e.op === "damage");
  return d ? d.pct * (d.hits || 1) : 100;
}
function bestTarget(s, u, actions, pct) {
  let pick = actions[0];
  let top = -Infinity;
  for (const a of actions) {
    const t = s.units[a.target];
    const dmg = hitAmount(s, u, t, pct);
    const kills = dmg >= t.hp + t.shield;
    const score = (kills ? 1e9 + t.dmg * 1e3 : 0) + dmg * 1e3 - t.hp;
    if (score > top) {
      top = score;
      pick = a;
    }
  }
  return pick;
}
function autoAction(s) {
  const u = s.units[s.active];
  const legal = legalActions(s);
  const abilities = legal.filter((a) => a.type === "ability");
  if (abilities.length && wants(s, u)) {
    return u.ability.target === "enemy" ? bestTarget(s, u, abilities, abilityPct(u)) : abilities[0];
  }
  return bestTarget(s, u, legal.filter((a) => a.type === "attack"), 100);
}

// js/game/present.js
function presentDay(dateKey) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey || "");
  if (!m) return null;
  const year = Number(m[1]), month = Number(m[2]), date = Number(m[3]);
  const { month: pm, day: pd, days = 1 } = T.present;
  if (month === pm && date >= pd && date < pd + days) return { year, day: true, after: false };
  if (month > pm || month === pm && date >= pd + days) return { year, day: false, after: true };
  return month <= 6 ? { year: year - 1, day: false, after: true } : { year, day: false, after: false };
}
var presentPacks = () => Object.keys(T.packs).map((id) => [id, T.present.each]);
var presentOpened = (save, year) => save.present === year;

// js/game/prizes.js
var P2 = () => T.prizes;
function packRank(id) {
  const p = T.packs[id];
  if (!p) return 0;
  if (Number.isFinite(p.rank)) return p.rank;
  if (p.contains === "pack") {
    const others = Object.keys(T.packs).filter((k) => T.packs[k].contains !== "pack" && !T.packs[k].given && !T.packs[k].board);
    return others.reduce((a, k) => a + packRank(k), 0) / others.length;
  }
  const odds = Object.entries(p.odds || {});
  const all = odds.reduce((a, [, n]) => a + n, 0) || 1;
  return odds.reduce((a, [r, n]) => a + (RARITY[r]?.order ?? 0) * n, 0) / all + (p.mutation ? 1 : 0);
}
var inBand = (from, to) => Object.keys(T.packs).filter((id) => {
  const r = packRank(id);
  return !T.packs[id].given && !T.packs[id].board && r >= from && r <= to && r <= P2().most;
});
var ownInBand = (family, from, to) => Object.keys(T.packs).filter((id) => {
  const r = packRank(id);
  return T.packs[id].board && (family === null || T.packs[id].board === family) && !T.packs[id].given && r >= from && r <= to;
});
function prizeFor(kind, board, key, place, of = null, base = {}) {
  const bands = P2()[kind];
  const quiet3 = of != null && of < P2().quiet;
  const band = bands[Math.min(place - 1 + (quiet3 ? 1 : 0), bands.length - 1)];
  const rng = makeRng(hashSeed("prize", board, key, place));
  const up = inBand(band.to + 1e-9, band.to + 1);
  let pool = rng.next() * 100 < P2().upPct && up.length ? up : inBand(band.from, band.to);
  if (!pool.length) {
    const mid = (band.from + band.to) / 2;
    pool = [Object.keys(T.packs).filter((id) => !T.packs[id].given && !T.packs[id].board && packRank(id) <= P2().most).sort((a, b) => Math.abs(packRank(a) - mid) - Math.abs(packRank(b) - mid))[0]];
  }
  let pack = rng.pick(pool);
  const own = ownInBand(String(board).split(".")[0], band.from, band.to);
  let mine = false;
  if (own.length) {
    const r = makeRng(hashSeed("prize-own", board, key, place));
    if (r.next() * 100 < P2().ownPct) {
      pack = r.pick(own);
      mine = true;
    }
  }
  const any = mine ? [] : ownInBand(null, band.from, band.to);
  if (any.length) {
    const r = makeRng(hashSeed("prize-any", board, key, place));
    if (r.next() * 100 < (P2().anyPct || 0)) pack = r.pick(any);
  }
  const half = (n) => quiet3 ? Math.ceil(n / 2) : n;
  return {
    packs: { [pack]: 1 },
    ...base.chips ? { chips: half(base.chips) } : {},
    ...base.dust ? { dust: half(base.dust) } : {},
    ...base.coins ? { coins: half(base.coins) } : {}
  };
}

// js/game/idle.js
var coinsPerHour = (stage) => T.farm.coinBase + T.farm.coinMul * Math.pow(stage, T.farm.coinPow);
function advanceClock(clock2, wall2, visible, exact = false) {
  if (!visible) return { clock: clock2, openMs: 0, awayMs: 0 };
  const gap = wall2 - clock2.lastSeen;
  if (!(gap > 0)) return { clock: clock2, openMs: 0, awayMs: 0 };
  const next = { ...clock2, lastSeen: wall2 };
  if (exact) return { clock: next, openMs: 0, awayMs: gap };
  if (gap >= T.clock.minGapMs) return { clock: next, openMs: 0, awayMs: gap };
  return { clock: next, openMs: Math.min(gap, T.clock.maxTickMs), awayMs: 0 };
}

// js/game/expeditions.js
var tierOf = (id) => T.expedition.tiers.find((t) => t.id === id) || null;
var returnsAt = (exp) => exp.start + tierOf(exp.tier).ms;
var awayUids = (save) => save.expeditions.flatMap((e) => e.cards);
var luckOf = (card) => (T.expedition.luck.rarity[CARDS[card.id].rarity] ?? 0) + cardLevel(card);
function oddsOf(tier, luck3 = 0, element = "fire") {
  const t = tierOf(tier);
  const common = RARITY.common.order;
  const pool = CARD_IDS.filter((id) => (CARDS[id].kind === "equipment" || CARDS[id].kind === "blessing") && CARDS[id].element === element);
  const rarities = [...new Set(pool.map((id) => CARDS[id].rarity))].filter((r) => RARITY[r].weight > 0).sort((a, b) => RARITY[a].order - RARITY[b].order);
  const boost = 1 + Math.max(0, luck3) / T.expedition.luck.per;
  const weights = rarities.map((r) => {
    const steps = rarities.filter((x) => RARITY[x].order > common && RARITY[x].order <= RARITY[r].order).length;
    return RARITY[r].weight * (RARITY[r].order > common ? t.rarePct / 100 : 1) * boost ** steps;
  });
  const all = weights.reduce((a, b) => a + b, 0);
  return rarities.map((r, i) => [r, weights[i] / all]);
}
function expeditionLoot({ seed, no, tier, elements, luck: luck3 = [], serials, given: given2 = null, now }) {
  const t = tierOf(tier);
  if (!t) throw new Error(`unknown expedition: ${tier}`);
  const rng = makeRng(hashSeed(seed, "expedition", no));
  const giver = serialGiver(serials, given2);
  const cards2 = elements.map((element, i) => {
    const kind = rng.next() < 0.5 ? "equipment" : "blessing";
    const pool = CARD_IDS.filter((id2) => CARDS[id2].kind === kind && CARDS[id2].element === element);
    const odds = oddsOf(tier, luck3[i] || 0, element).filter(([r]) => pool.some((id2) => CARDS[id2].rarity === r));
    const rarity = odds[rng.weighted(odds.map(([, p]) => p))][0];
    const id = rng.pick(pool.filter((x) => CARDS[x].rarity === rarity));
    return mint(id, rng, giver.next(id), now);
  });
  return { cards: cards2, serials: giver.counters };
}
var lootCounts = (ctx) => expeditionLoot({ ...ctx, serials: {}, given: null, now: 0 }).cards.map((c) => countOf(c.id, c.m));

// js/game/stock.js
var DAY6 = 864e5;
var GRACE_MS = 10 * 6e4;
var SOLD = [
  ...Object.keys(HAT_NAMES),
  ...Object.keys(CAPES),
  ...Object.keys(TOPS),
  ...Object.keys(HAIRS),
  ...Object.keys(DYES),
  ...BOOTS,
  ...Object.values(ACCESSORIES).flatMap((place) => Object.keys(place))
].filter(forSale);
var NOW_AND_THEN = /* @__PURE__ */ new Set([...Object.values(SEASONAL).flat(), ...WEEKLY]);
var ALWAYS = SOLD.filter((id) => !NOW_AND_THEN.has(id));
var seasonOf = (now) => ["winter", "spring", "summer", "autumn"][Math.floor((new Date(now).getUTCMonth() + 1) % 12 / 3)];
var weekOf2 = (now) => Math.floor((Math.floor(now / DAY6) + 3) / 7);
var dayOf = (now) => Math.floor(now / DAY6);
var shuffled = (ids, ...seed) => [...ids].sort((a, b) => hashSeed(...seed, a) - hashSeed(...seed, b) || (a < b ? -1 : 1));
function weeklyAt(now) {
  const week = weekOf2(now);
  return Object.fromEntries(Object.entries(T.clothes.weekly).map(([kind, n]) => {
    const pool = WEEKLY.filter((id) => kindOf(id) === kind);
    return [kind, pool.length <= n ? pool : turnOf(pool, n, week, "weekly", kind)];
  }));
}
function turnOf(pool, n, week, ...seed) {
  if (pool.length <= n) return [...pool];
  const turns = Math.ceil(pool.length / n);
  const order = shuffled(pool, ...seed, Math.floor(week / turns));
  const from = week % turns * n;
  return Array.from({ length: n }, (_, i) => order[(from + i) % order.length]);
}
var seasonalAt = (now) => turnOf(SEASONAL[seasonOf(now)], T.clothes.season, weekOf2(now), "season", seasonOf(now));
var stockAt = (now) => /* @__PURE__ */ new Set([...ALWAYS, ...seasonalAt(now), ...Object.values(weeklyAt(now)).flat()]);
function saleAt(save, now) {
  const stock = [...stockAt(now)].filter((id) => !["hairc", "boots"].includes(kindOf(id)));
  return shuffled(stock, "sale", dayOf(now), save.seed).filter((id) => !save.closet.includes(id)).slice(0, T.clothes.sale.stands);
}
var priceAt = (save, id, now) => {
  const price = T.clothes.prices[kindOf(id)];
  return saleAt(save, now).includes(id) ? Math.round(price * (1 - T.clothes.sale.off) / 10) * 10 : price;
};
function chargeAt(save, id, now) {
  const at2 = [now, now - GRACE_MS].filter((t) => stockAt(t).has(id));
  return at2.length ? Math.min(...at2.map((t) => priceAt(save, id, t))) : null;
}

// js/game/rewards.js
var LEVEL_CLOTHES = { galaxy: 30 };
var EARNED_BY = {
  captain: (s) => masteryLevel(s.fishing?.xp || 0) >= 21,
  // fishing level 21
  miner: (s) => (s.progress?.cleared || 0) >= T.stage.areaSize,
  // the Cave's first boss beaten
  knight: (s) => (s.forest?.claimed?.length || 0) > 0,
  // a Forest party boss fight won (and its loot taken)
  candlecrown: (s) => (s.advent?.days?.length || 0) >= T.advent.days,
  // every door of a year's advent calendar opened
  galaxy: (s) => playerLevel(s) >= LEVEL_CLOTHES.galaxy
  // player level 30
};
function earnRewards(s) {
  if (!Array.isArray(s.closet)) return [];
  const got = Object.keys(EARNED_BY).filter((id) => !s.closet.includes(id) && EARNED_BY[id](s));
  if (got.length) s.closet = [...s.closet, ...got];
  return got;
}

// js/game/book.js
var BOOK_TABS = ["", ...Object.keys(T.mutations)];
var CREATURES2 = CARD_IDS.filter((id) => CARDS[id].kind === "creature");
var KEPT = /* @__PURE__ */ new Map();
var kept = (key, make) => KEPT.has(key) ? KEPT.get(key) : KEPT.set(key, make()).get(key);
var tabIds = (tab) => tab ? CREATURES2.filter((id) => CARDS[id].rarity !== "event") : CREATURES2;
var tabRarities = (tab) => kept(`r|${tab}`, () => [...new Set(tabIds(tab).map((id) => CARDS[id].rarity))].sort((a, b) => RARITY[a].order - RARITY[b].order));
var rowIds = (tab, rarity) => kept(`${tab}|${rarity}`, () => tabIds(tab).filter((id) => CARDS[id].rarity === rarity).sort((a, b) => T.elements.indexOf(CARDS[a].element) - T.elements.indexOf(CARDS[b].element)));
var familyIds = (f) => (MEMBERS[f] || []).filter((id) => CARDS[id] && CARDS[id].rarity !== "event");
var FAMILY_IDS = Object.keys(FAMILIES);
var rowKey = (tab, rarity) => tab ? `${tab}:${rarity}` : rarity;
var familyKey = (f) => `family:${f}`;
var rowReward = (tab, rarity) => T.book.rows[tab || ""]?.[rarity];
var familyDust = (f) => T.book.families[f] > 0 ? T.book.families[f] + (T.book.perEpic || 0) * familyIds(f).filter((id) => CARDS[id].rarity === "epic").length : 0;
var foundOn = (s, id, tab) => (tab ? s.index?.[id]?.[tab] : s.index?.[id]?.n) || 0;
var whole4 = (s, ids, tab) => ids.length > 0 && ids.every((id) => foundOn(s, id, tab) > 0);
var paidOf = (s) => Array.isArray(s.book) ? s.book : [];
function claimBook(s, kind, id) {
  const none = () => new Error("The Index has no such row.");
  if (typeof id !== "string") throw none();
  let d, ids;
  if (kind === "family") {
    if (!FAMILY_IDS.includes(id) || !(familyDust(id) > 0)) throw none();
    d = { key: familyKey(id), family: id, dust: familyDust(id) };
    ids = familyIds(id);
  } else if (kind === "row") {
    const [tab, rarity] = id.includes(":") ? id.split(":") : ["", id];
    if (!BOOK_TABS.includes(tab) || !tabRarities(tab).includes(rarity) || !rowReward(tab, rarity) || rowKey(tab, rarity) !== id) throw none();
    d = { key: id, tab, rarity, packs: { ...rowReward(tab, rarity).packs } };
    ids = rowIds(tab, rarity);
  } else throw none();
  if (paidOf(s).includes(d.key)) throw new Error("That was claimed already.");
  if (!whole4(s, ids, d.tab || "")) throw new Error(`Find every creature of the ${d.family ? "family" : "row"} first.`);
  for (const [pack, n] of Object.entries(d.packs || {})) s.packs[pack] = (s.packs[pack] || 0) + n;
  if (d.dust) s.dust = (s.dust || 0) + d.dust;
  s.book = [...paidOf(s), d.key];
  return d;
}
var hasCrest = (s, f) => paidOf(s).includes(familyKey(f));

// js/game/luck.js
var L = () => T.luck;
var luckXpForNext = (lv) => L().xpBase + L().xpStep * (Math.max(1, lv) - 1);
var luckXpFor = (lv) => {
  const n = Math.max(0, lv - 1);
  return n * L().xpBase + L().xpStep * n * (n - 1) / 2;
};
function luckLevelInfo(xp) {
  const x = Math.max(0, Math.floor(xp) || 0);
  const a = L().xpStep / 2, b = L().xpBase - L().xpStep / 2;
  let n = a > 0 ? Math.floor((-b + Math.sqrt(b * b + 4 * a * x)) / (2 * a)) : Math.floor(x / L().xpBase);
  while (n > 0 && luckXpFor(n + 1) > x) n--;
  while (luckXpFor(n + 2) <= x) n++;
  const level = n + 1;
  return { level, into: x - luckXpFor(level), need: luckXpForNext(level) };
}
var luckOff = () => liveOff("luck");
var luckXp = (save) => Math.max(0, Math.floor(save?.luck?.xp) || 0);
var luckLevel = (save) => luckLevelInfo(luckXp(save)).level;
var levelPts = (lv) => Math.round(Math.max(0, lv - 1) * L().pts * 1e6) / 1e6;
function luckPts(save, where = "pack") {
  if (luckOff()) return 0;
  const pts = levelPts(luckLevel(save));
  return where === "casino" ? Math.min(L().casino.most, pts) : pts;
}
function luckPrize(lv) {
  const P3 = L().prize;
  return { packs: { [P3.pack]: 1, ...lv % P3.every === 0 ? { [P3.big]: 1 } : {} } };
}
var casinoLuckXp = (bet) => Math.min(L().casino.dayMost, Math.floor(Math.max(0, bet || 0) / L().casino.chipsPerXp));
var betOn = (save, dateKey) => save?.casino?.today?.d === dateKey ? save.casino.today.bet || 0 : 0;
function luckXpOf(before2, s, op, result, dateKey) {
  const X = L().xp;
  let xp = 0;
  switch (op.type) {
    case "openPack":
      xp = X.pack;
      break;
    case "upgrade":
      xp = X.upgrade;
      break;
    case "smithReroll":
      xp = X.reroll;
      break;
    case "openGeode":
      xp = X.geode;
      break;
    case "merchantTrade":
      if (result?.offer === "mystery") xp = X.mystery * (result.times || 1);
      break;
    default:
      break;
  }
  if (/^casino/.test(op.type) && dateKey) xp += Math.max(0, casinoLuckXp(betOn(s, dateKey)) - casinoLuckXp(betOn(before2, dateKey)));
  return xp;
}
function luckDue(s) {
  const lv = luckLevel(s);
  const paid = Math.max(1, Math.floor(s.luck?.paid) || 1);
  const due = [];
  for (let l = paid + 1; l <= lv; l++) due.push({ level: l, ...luckPrize(l) });
  return due;
}
function earnLuck(before2, s, op, result, ctx = {}) {
  if (luckOff()) return null;
  const xp = luckXpOf(before2, s, op, result, ctx.dateKey);
  if (xp > 0) s.luck = { paid: 1, ...s.luck, xp: luckXp(s) + xp };
  if (!s.luck) return null;
  const due = luckDue(s);
  for (const d of due) for (const [pack, n] of Object.entries(d.packs)) s.packs[pack] = (s.packs[pack] || 0) + n;
  if (due.length) s.luck.paid = due.at(-1).level;
  if (!xp && !due.length) return null;
  return { ...xp ? { xp } : {}, level: luckLevel(s), ...due.length ? { paid: due } : {} };
}

// js/game/smithy.js
function rerollPrice(card) {
  const def = CARDS[card?.id];
  if (def?.kind !== "equipment") return null;
  const R4 = T.smithy.reroll;
  return { coins: R4.coins[def.rarity] ?? R4.coins.event, needs: R4.needs[def.rarity] ?? R4.needs.event };
}
function smeltOdds(rarity) {
  const S = T.smithy.smelt, odds = S.odds[rarity] ?? S.odds.event;
  return Object.entries(odds).map(([tier, pct]) => ({ tier, pct, ids: S.pool[tier] }));
}
function rollSmelt(rng, rarity, hits) {
  const odds = smeltOdds(rarity);
  return Array.from({ length: T.smithy.smelt.base + hits }, () => rng.pick(odds[rng.weighted(odds.map((o) => o.pct))].ids));
}
function payState(save, price) {
  const needs2 = Object.entries(price.needs).map(([id, need3]) => ({ id, need: need3, have: heldOf(save, id) }));
  return { ok: save.coins >= price.coins && needs2.every((n) => n.have >= n.need), coins: { need: price.coins, have: save.coins }, needs: needs2 };
}

// js/game/magic.js
var starsOf = (card) => Number.isInteger(card?.st) && card.st > 0 ? card.st : 0;
function starPrice(card) {
  if (CARDS[card?.id]?.kind !== "creature") return null;
  const S = T.magic.star, cap = maxLevelOf(card), next = starsOf(card) + 1;
  const dust = Math.ceil((S.first[CARDS[card.id].rarity] ?? S.first.epic) * S.grow ** (next - 1) - 1e-9);
  return {
    dust,
    coins: S.coins + (S.coinsPerDust || 0) * dust,
    // (dearer with its Stardust: T.magic.star.coinsPerDust)
    copy: next % S.copyEvery === 0,
    cap: cap + 1
  };
}
function dustOf(card) {
  const def = CARDS[card?.id];
  if (def?.kind !== "creature") return 0;
  return (T.magic.dust[def.rarity] ?? T.magic.dust.event) * (T.magic.dustMutation[card.m] ?? 1);
}

// js/game/jeweler.js
function polishPrice(id, n = 1) {
  const p = T.jeweler.polish[id];
  return p ? { coins: p.coins * n, needs: { [p.from]: n } } : null;
}
var jewelPrice = (id) => Object.hasOwn(T.jeweler.jewels, id) ? T.jeweler.jewels[id] : null;

// js/game/levelups.js
var LEVELS = {
  fishing: (s) => masteryLevel(s?.fishing?.xp || 0),
  mining: (s) => miningInfo(s?.mining?.xp || 0).level,
  luck: (s) => luckLevel(s)
};
var playerShare = (save, pct) => Math.round(playerXpForNext(playerLevel(save)) * (pct || 0) / 100);
var orderPlayerXp = (save) => playerShare(save, T.player.orderPct);
function earnLevelUps(before2, s) {
  const out = {};
  let xp = 0;
  for (const [k, level] of Object.entries(LEVELS)) {
    const n = level(s) - level(before2);
    if (n > 0) {
      out[k] = n;
      xp += n * playerShare(s, T.player.levelUps?.[k]);
    }
  }
  if (!xp) return null;
  gainPlayerXp(s, xp);
  return { xp, ...out };
}

// js/game/forest.js
var SPOTS2 = T.forest.rings.flatMap((ring, r) => Array.from({ length: ring.spots }, () => r)).map((ring, spot) => ({ spot, ring }));
var byTier = {};
for (const id of CARD_IDS) {
  const def = CARDS[id];
  if (def.kind === "creature" && !def.run) (byTier[def.rarity] ||= []).push(id);
}
var levelMult = (L3) => 1 + (L3 - 1) * T.level.statPct / 100;
function stageOfLevel(L3) {
  let n = 1;
  while (n < 500 && stageInfo(n).level < L3) n++;
  return n;
}
function pickTier(rng, tiers) {
  const names = Object.keys(tiers).filter((r) => byTier[r]?.length);
  return names[rng.weighted(names.map((r) => tiers[r]))];
}
function wildAt(spot, gen) {
  const at2 = SPOTS2[spot];
  if (!at2 || !Number.isInteger(gen) || gen < 0) return null;
  const ring = T.forest.rings[at2.ring];
  const rng = makeRng(hashSeed("forest", spot, gen));
  const tier = pickTier(rng, ring.tiers);
  const id = rng.pick(byTier[tier]);
  const [lo, hi] = ring.levels;
  const level = lo + Math.floor(rng.next() * (hi - lo + 1));
  return { spot, gen, ring: at2.ring, id, level, unit: wildUnit(id, levelMult(level)) };
}
var nightPool = (tier) => (T.night.life?.forest.pool[tier] || []).filter((id) => byTier[tier]?.includes(id));
function ringLevels(ring, L3 = 0) {
  const r = T.forest.rings[ring];
  if (!r) return null;
  const [lo, hi] = r.levels, f = r.follow;
  return f && L3 > 0 ? [Math.max(lo, L3 - f.under), Math.max(hi, L3 + f.over)] : [lo, hi];
}
function grassWild(seed, no, ring, night2 = false, L3 = 0) {
  const r = T.forest.rings[ring];
  if (!r || !Number.isInteger(no) || no < 0) return null;
  const rng = makeRng(hashSeed(seed, "forest-grass", no));
  const tier = pickTier(rng, r.tiers);
  const dark = night2 ? nightPool(tier) : [];
  const id = rng.pick(dark.length ? dark : byTier[tier]);
  const [lo, hi] = ringLevels(ring, L3);
  const level = lo + Math.floor(rng.next() * (hi - lo + 1));
  return { spot: null, gen: no, ring, id, level, unit: wildUnit(id, levelMult(level)), ...dark.length ? { night: true } : {} };
}
function buddyOf(save, away = []) {
  const owned = (uid) => uid && save.cards[uid] && CARDS[save.cards[uid].id].kind === "creature" && !away.includes(uid);
  const c = owned(save.forest?.buddy) ? save.forest.buddy : save.squad.map((slot2) => slot2.c).find(owned) || null;
  if (!c) return null;
  const teams = [save.squad, ...save.teams.filter(Boolean)];
  const slot = teams.flat().find((x) => x.c === c);
  const has = (uid) => uid && save.cards[uid] ? uid : null;
  return { c, e: has(slot?.e), b: has(slot?.b) };
}
function buddyLevel(save, away = []) {
  const b = buddyOf(save, away);
  return b ? cardLevel(save.cards[b.c]) : 0;
}
function buddyUnit(save, away = []) {
  const b = buddyOf(save, away);
  return b ? withTreasures(unitOf(save.cards[b.c], save.cards[b.e] || null, save.cards[b.b] || null), save) : null;
}
var fallingPct = (rule, over) => Math.max(rule.min, rule.pct - rule.perLevel * Math.max(0, over));
var materialOf = (element) => CARD_IDS.find((id) => CARDS[id].kind === "material" && !CARDS[id].wild && CARDS[id].element === element);
var MATERIALS = CARD_IDS.filter((id) => CARDS[id].kind === "material" && CARDS[id].rarity === "junk" && !CARDS[id].wild);
var nightPack = () => {
  const k = T.night.life.forest.packPct / 100, P3 = T.forest.pack;
  return { pct: P3.pct * k, perLevel: P3.perLevel * k, min: P3.min * k };
};
var dayPackOf = (level) => T.forest.packs.find((p) => level < p.below).pack;
function nightPackOdds(day, level) {
  const odds = T.night.life?.forest.packOdds?.[day] || {};
  const out = /* @__PURE__ */ new Map([[day, 0]]);
  let left = 0;
  for (const [id, w] of Object.entries(odds)) {
    if (!(w > 0) || !T.packs[id]) continue;
    if (id === day || level >= shopLevel(T.packs[id].of || id)) out.set(id, (out.get(id) || 0) + w);
    else left += w;
  }
  out.set(day, out.get(day) + left);
  const list = [...out].filter(([, w]) => w > 0);
  return list.length ? list : [[day, 1]];
}
function nightPackFor(save, day, no, base = save.seed) {
  const odds = nightPackOdds(day, playerLevel(save));
  return odds[makeRng(hashSeed(base, "forest-night-pack", no)).weighted(odds.map(([, w]) => w))][0];
}
function forestFight({ save, wild: wild2, unit, no, serials, given: given2 = null, now, seed: base = save.seed }) {
  const seed = hashSeed(base, "forest", no);
  const sides2 = [[unit], [wild2.unit]];
  const { state } = playOut({ seed, sides: sides2, policies: [autoAction, autoAction] });
  const won = state.winner === 0;
  const out = { seed, sides: sides2, won, coins: 0, pack: null, charm: false, junk: [], cards: [], serials, xp: 0, stage: stageOfLevel(wild2.level) };
  if (!won) return out;
  const F5 = T.forest;
  const rng = makeRng(hashSeed(base, "forest-loot", no));
  const over = unit.level - wild2.level;
  out.coins = Math.round(F5.coinBase + F5.coinPerLevel * wild2.level);
  if (rng.next() * 100 < fallingPct(F5.junk, over)) out.junk.push(materialOf(CARDS[wild2.id].element));
  if (rng.next() * 100 < fallingPct(wild2.night ? nightPack() : F5.pack, over)) {
    const day = dayPackOf(wild2.level);
    out.pack = wild2.night ? nightPackFor(save, day, no, base) : day;
  }
  out.charm = makeRng(hashSeed(base, "forest-charm", no)).next() * 100 < fallingPct(F5.charm, over);
  const giver = serialGiver(serials, given2);
  out.cards = [...out.junk, ...out.charm ? [T.upgrade.charm] : []].map((id) => mint(id, rng, giver.next(countOf(id)), now));
  out.serials = giver.counters;
  return out;
}
var forestCounts = (args) => forestFight({ ...args, serials: {}, given: null, now: 0 }).cards.map((c) => countOf(c.id, c.m));
function bossById(id) {
  const m = /^b(\d{1,9})$/.exec(String(id));
  if (!m) return null;
  const rng = makeRng(hashSeed("forest-boss", Number(m[1])));
  return { id: String(id), cardId: rng.pick(byTier[pickTier(rng, T.forest.boss.tiers)]) };
}
function bossDue(rec) {
  const B4 = T.forest.boss;
  return rec.start + B4.ms + Math.max(B4.minGapMs, B4.gapMs - rec.cut);
}
var bossOf = (rec) => rec?.n > 0 ? { ...bossById(`b${rec.n}`), start: rec.start, end: rec.start + T.forest.boss.ms } : null;
function bossShown(rec, now) {
  const b = bossOf(rec);
  return b && now >= b.start && now < b.end + T.forest.boss.lingerMs ? b : null;
}
function bossAt(rec, now) {
  const b = bossOf(rec);
  return b && now >= b.start && now < b.end ? b : null;
}
function bossUnit(boss) {
  const B4 = T.forest.boss;
  const unit = wildUnit(boss.cardId, levelMult(B4.level), { elder: true });
  unit.maxHp = Math.round(unit.maxHp * B4.healthPct / 100);
  unit.dmg = Math.round(unit.dmg * B4.damagePct / 100);
  unit.level = B4.level;
  return unit;
}
function bossState(boss, joins, now) {
  const B4 = T.forest.boss;
  const by = {};
  for (const j of joins) (by[j.attempt] ||= []).push(j);
  const attempts = Object.keys(by).map(Number).sort((a, b) => a - b).map((attempt) => {
    const members = by[attempt].sort((a, b) => a.at - b.at || (a.user < b.user ? -1 : 1)).slice(0, B4.party);
    let startsAt = members.length >= B4.party ? members[B4.party - 1].at : members.length >= 2 ? members[1].at + B4.waitMs : null;
    if (members.length >= 2 && boss.end != null && startsAt > boss.end) startsAt = boss.end;
    const started = startsAt != null && now >= startsAt;
    const won = started ? bossFight(boss, attempt, members.map((m) => m.unit)).won : null;
    return { attempt, members, startsAt, started, won };
  });
  const beaten = attempts.some((a) => a.won);
  const last = attempts[attempts.length - 1];
  const open = !last ? 0 : last.started ? last.attempt + 1 : last.attempt;
  return { attempts, beaten, open };
}
function bossFight(boss, attempt, units) {
  const seed = hashSeed("forest-boss", boss.id, attempt);
  const sides2 = [units.slice(0, T.forest.boss.party), [bossUnit(boss)]];
  const r = playOut({ seed, sides: sides2, policies: [autoAction, autoAction] });
  return { seed, sides: sides2, won: r.state.winner === 0, events: r.events };
}
function bossLoot({ save, boss, attempt, serials, given: given2 = null, now }) {
  const B4 = T.forest.boss;
  const rng = makeRng(hashSeed(save.seed, "forest-boss-loot", boss.id, attempt));
  const pack = rng.next() * 100 < B4.rarerPct ? B4.rarer : B4.pack;
  const giver = serialGiver(serials, given2);
  const ids = Array.from({ length: B4.junk }, () => rng.pick(MATERIALS));
  const cards2 = ids.map((id) => mint(id, rng, giver.next(countOf(id)), now));
  return { pack, coins: B4.coins, cards: cards2, serials: giver.counters, stage: stageOfLevel(B4.level) };
}
var bossCounts = (args) => bossLoot({ ...args, serials: {}, given: null, now: 0 }).cards.map((c) => countOf(c.id, c.m));

// js/game/casino.js
var C = () => T.casino;
var SYMBOLS = () => Object.keys(C().slots.weight);
var ELEMENTS = ["fire", "water", "earth", "air"];
var LUCK = {
  casinoFlip: 1,
  casinoSlots: 3,
  casinoShell: 1,
  casinoWheel: 1,
  casinoRoulette: 1,
  casinoDeal: 4,
  casinoHit: 13,
  casinoStand: 12,
  casinoHiLo: 1,
  casinoDice: 4,
  casinoDuel: 4
};
function luckOf2(n) {
  let h = n >>> 0 ^ 2654435769;
  h = Math.imul(h ^ h >>> 16, 2246822507);
  h = Math.imul(h ^ h >>> 13, 3266489909);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function luckFor(op, n) {
  const l = op.luck;
  if (!Array.isArray(l) || l.length < n || !l.slice(0, n).every((x) => typeof x === "number" && x >= 0 && x < 1)) throw new Error("The casino only plays with the server.");
  return l.slice(0, n);
}
var betOk = (bet, [least, most]) => Number.isInteger(bet) && bet >= least && bet <= most;
var payOf = (bet, times) => Math.floor(bet * times + 1e-9);
function reelOf(x) {
  const w = C().slots.weight;
  const total = Object.values(w).reduce((a, b) => a + b, 0);
  let at2 = x * total;
  for (const [sym, n] of Object.entries(w)) {
    if (at2 < n) return sym;
    at2 -= n;
  }
  return SYMBOLS()[SYMBOLS().length - 1];
}
function slotsPay([a, b, c]) {
  const S = C().slots;
  const lines = [];
  if (a === b && b === c) lines.push({ times: S.three[a] ?? S.element, line: "three" });
  const stars = [a, b, c].filter((s) => s === "star").length;
  if (S.stars[stars]) lines.push({ times: S.stars[stars], line: "stars" });
  if (a === b && ELEMENTS.includes(a)) lines.push({ times: S.pair, line: "pair" });
  return lines.reduce((best, l) => l.times > best.times ? l : best, { times: 0, line: null });
}
var sliceOf = (x) => Math.min(C().wheel.slices.length - 1, Math.floor(x * C().wheel.slices.length));
var POCKETS = 37;
var RED = /* @__PURE__ */ new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
var numberOf = (x) => Math.min(POCKETS - 1, Math.floor(x * POCKETS));
var SPOTS3 = (() => {
  const out = {};
  const add = (nums) => {
    out[nums.join("-")] = nums;
  };
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  for (let n = 0; n <= 36; n++) add([n]);
  for (let n = 1; n <= 36; n++) {
    if (n % 3) add([n, n + 1]);
    if (n <= 33) add([n, n + 3]);
    if (n % 3 === 1) add([n, n + 1, n + 2]);
    if (n % 3 && n <= 32) add([n, n + 1, n + 3, n + 4]);
    if (n % 3 === 1 && n <= 31) add(range(n, n + 5));
  }
  for (const nums of [[0, 1], [0, 2], [0, 3], [0, 1, 2], [0, 2, 3]]) add(nums);
  const all = range(1, 36);
  Object.assign(out, {
    red: all.filter((n) => RED.has(n)),
    black: all.filter((n) => !RED.has(n)),
    odd: all.filter((n) => n % 2),
    even: all.filter((n) => n % 2 === 0),
    low: range(1, 18),
    high: range(19, 36),
    dozen1: range(1, 12),
    dozen2: range(13, 24),
    dozen3: range(25, 36),
    col1: all.filter((n) => n % 3 === 1),
    col2: all.filter((n) => n % 3 === 2),
    col3: all.filter((n) => n % 3 === 0)
  });
  return out;
})();
var roulettePays = (spot, n) => SPOTS3[spot]?.includes(n) ? 36 / SPOTS3[spot].length : 0;
var houseCreature = (element) => Object.values(CARDS).find((c) => c.kind === "creature" && c.element === element && c.rarity === "common")?.id || Object.values(CARDS).find((c) => c.kind === "creature" && c.element === element)?.id;
var cardOf = (x) => Math.min(51, Math.floor(x * 52));
var rankOf = (n) => n % 13 + 1;
function handTotal(cards2) {
  let t = 0;
  let elder = false;
  for (const c of cards2) {
    t += Math.min(10, rankOf(c));
    elder ||= rankOf(c) === 1;
  }
  return elder && t + 10 <= 21 ? t + 10 : t;
}
var isNatural = (cards2) => cards2.length === 2 && handTotal(cards2) === 21;
function dealerHand(up, luck3) {
  const hand = [up];
  for (let i = 0; handTotal(hand) < C().twentyOne.stands; i++) {
    const x = i < luck3.length ? luck3[i] : luckOf2(Math.floor(luck3[i % luck3.length] * 4294967296) + i);
    hand.push(cardOf(x));
  }
  return hand;
}
var hiloWins = (rank, guess) => guess === "hi" ? 13 - rank : rank - 1;
var hiloPot = (pot, rank, guess, bet) => Math.min(bet * C().hilo.cap, payOf(pot, C().hilo.keep * 13 / hiloWins(rank, guess)));
function casinoToday(s, dateKey) {
  if (s.casino.day !== dateKey) s.casino = { ...s.casino, day: dateKey, cashed: 0 };
  return s.casino;
}
var canCash = (s, dateKey) => Math.max(0, C().cashCap - (s.casino.day === dateKey ? s.casino.cashed : 0));
var freeSpin = (s, dateKey) => s.casino.spun !== dateKey;
var blank = () => ({ bet: 0, net: 0, win: 0, game: null });
var todayOf = (s, dateKey) => {
  if (s.casino.today?.d !== dateKey) s.casino.today = { d: dateKey, ...blank() };
  if (!s.casino.ever) s.casino.ever = blank();
  return [s.casino.today, s.casino.ever];
};
function casinoStaked(s, dateKey, n) {
  for (const t of todayOf(s, dateKey)) {
    t.bet += n;
    t.net -= n;
  }
}
function casinoPaid(s, dateKey, game, bet, paid, from = dateKey) {
  if (from !== dateKey && !s.casino.ever) s.casino.ever = blank();
  const rows = from === dateKey ? todayOf(s, dateKey) : [...s.casino.today?.d === from ? [s.casino.today] : [], s.casino.ever];
  for (const t of rows) {
    t.net += paid;
    if (paid - bet > t.win) {
      t.win = paid - bet;
      t.game = game;
    }
  }
}
function casinoStats(save, dateKey) {
  const t = save.casino?.today;
  const e = save.casino?.ever;
  return {
    day: t && t.d === dateKey && t.bet > 0 ? { bet: t.bet, net: t.net, win: t.win, game: t.game } : null,
    ever: e && e.bet > 0 ? { bet: e.bet, net: e.net, win: e.win, game: e.game } : null
  };
}

// js/game/trade.js
var M4 = () => T.trade;
var isBazaar = (id) => isStack(id);
var priceOk = (price) => Number.isSafeInteger(price) && price >= 1 && price <= M4().top;
var askOk = (price) => priceOk(price) && price >= (M4().least ?? 1);
var qtyOk = (n) => Number.isSafeInteger(n) && n >= 1 && n <= M4().bazaar.most;
var feeK = () => Math.round(M4().fee * 1e4);
var feeOf = (price) => {
  const k = feeK();
  return k > 0 && price > 1 ? Math.max(1, Math.floor(price * k / 1e4)) : 0;
};
var afterFee = (price) => price - feeOf(price);
var FOREVER_MS = 100 * 365 * 864e5;
var hoursOk = (h) => M4().auction.hours.includes(h);
var upFor = (auction, hours) => auction ? hours * 36e5 : M4().days ? M4().days * 864e5 : FOREVER_MS;
function stillResting(card, now) {
  const left = tradeableAt(card) - now;
  if (!(left > 0)) return null;
  const days = Math.ceil(left / 864e5), hours = Math.ceil(left / 36e5);
  return days > 1 ? `This relic can be traded again in ${days} days.` : hours > 1 ? `This relic can be traded again in ${hours} hours.` : "This relic can be traded again in an hour.";
}
function cantSell(save, uid, teams, now = Date.now()) {
  const card = save.cards[uid];
  if (!card || !CARDS[card.id]) return "You do not have that card.";
  if (teams.has(uid)) return "Cards in one of your teams cannot be sold. Take them out first.";
  if (awayUids(save).includes(uid)) return "That card is out on an expedition.";
  if (card.lock) return "That card is locked. Unlock it first.";
  return stillResting(card, now);
}
function cantList(save, uid, teams, now = Date.now()) {
  const why = cantSell(save, uid, teams, now);
  if (why) return why;
  if (isBazaar(save.cards[uid].id)) return `${CARDS[save.cards[uid].id].name} is traded at the Bazaar.`;
  if (M4().most && (save.trade?.open || []).length >= M4().most) return `You can have ${M4().most} cards up at once.`;
  return null;
}
function listingOf(card, price) {
  const def = CARDS[card.id];
  return { uid: uidOf(card), id: card.id, kind: def.kind, rarity: def.rarity, price, card };
}
var SW = () => T.swap;
function swapIn(save) {
  const w = save.swap && typeof save.swap === "object" ? save.swap : {};
  save.swap = { sent: Array.isArray(w.sent) ? w.sent : [], took: Array.isArray(w.took) ? w.took : [], hearts: Number.isSafeInteger(w.hearts) ? w.hearts : 0 };
  return save.swap;
}
function swapSide(raw) {
  if (raw == null) return { cards: [], stacks: {} };
  if (typeof raw !== "object" || Array.isArray(raw)) throw new Error("That is not an offer.");
  const cards2 = raw.cards ?? [];
  if (!Array.isArray(cards2) || !cards2.every((u) => typeof u === "string" && u.length > 0 && u.length <= 80)) throw new Error("You do not have that card.");
  if (new Set(cards2).size !== cards2.length) throw new Error("A card is in the offer twice.");
  if (cards2.length > SW().cards) throw new Error(`${SW().cards} cards at most on each side.`);
  const st = raw.stacks ?? {};
  if (!st || typeof st !== "object" || Array.isArray(st)) throw new Error("That is not an offer.");
  const entries = Object.entries(st);
  if (entries.length > SW().stacks) throw new Error(`${SW().stacks} kinds of fish and materials at most on each side.`);
  for (const [id, n] of entries) {
    if (!Object.hasOwn(CARDS, id) || !isStack(id)) throw new Error("That is not a fish or material.");
    if (!Number.isSafeInteger(n) || n < 1 || n > SW().stackMost) throw new Error(`From 1 to ${SW().stackMost} of one kind.`);
  }
  return { cards: [...cards2], stacks: Object.fromEntries(entries) };
}
var swapEmpty = (side) => !side?.cards?.length && !Object.keys(side?.stacks || {}).length;
var swapCount = (side) => (side?.cards?.length || 0) + Object.values(side?.stacks || {}).reduce((a, n) => a + n, 0);
function cantSwap(save, side, teams, now = Date.now()) {
  for (const uid of side.cards) {
    const why = cantSell(save, uid, teams, now);
    if (why) return why;
    if (isStack(save.cards[uid].id)) return "You do not have that card.";
  }
  for (const [id, n] of Object.entries(side.stacks)) if (heldOf(save, id) < n) return `You have ${heldOf(save, id)} ${CARDS[id].name}.`;
  return null;
}
function swapShelf(save, teams, now = Date.now()) {
  const away = new Set(awayUids(save));
  const cards2 = Object.values(save.cards || {}).filter((c) => CARDS[c.id] && !isStack(c.id) && !c.lock && !teams.has(uidOf(c)) && !away.has(uidOf(c)) && !(tradeableAt(c) > now));
  const stacks = Object.fromEntries(Object.entries(save.stacks || {}).filter(([id, n]) => Object.hasOwn(CARDS, id) && isStack(id) && n > 0));
  return { cards: cards2, stacks };
}
var friendHandle = (user) => `${hashSeed("swap", user).toString(36)}${hashSeed(user, "post").toString(36)}`;

// js/data/night-spots.js
var MOONLEAF_SPOTS = {
  forest: [[226, 206], [830, 198], [534, 314], [1266, 318], [206, 338], [878, 322], [258, 438], [374, 422], [1038, 470], [762, 506], [826, 598], [942, 638], [1206, 618], [510, 698], [666, 710], [866, 762], [1130, 798], [706, 814], [1002, 806], [338, 914], [498, 894], [886, 890], [1150, 898], [466, 1022], [738, 1022], [938, 998], [590, 1058], [878, 1098], [1006, 1058], [670, 1146]]
};
var MOTH_LAMPS = {
  plaza: [[62, 128, 62, 162], [272, 128, 274, 162], [408, 128, 410, 162], [618, 128, 618, 162], [62, 240, 62, 274], [272, 240, 274, 274], [408, 240, 410, 274], [618, 240, 618, 274], [296, 351, 298, 386], [384, 351, 386, 386]],
  outpost: [[293, 76, 290, 94], [251, 98, 250, 118], [321, 110, 318, 130], [313, 152, 310, 170]]
};

// js/game/nightlife.js
var L2 = () => T.night.life;
var recOf = (save, key) => key && save?.night?.key === key ? save.night : null;
function nightRec(s, key) {
  if (s.night?.key !== key) s.night = { key, bought: {} };
  return s.night;
}
function leafSpots(key) {
  if (!key) return [];
  const all = MOONLEAF_SPOTS.forest || [];
  const n = Math.min(L2().moonleaf.perNight, all.length);
  return Array.from({ length: n }, (_, spot) => {
    const mine = all.filter((_2, i) => i % n === spot);
    return { spot, at: mine[makeRng(hashSeed("moonleaf", key, spot)).int(mine.length)].slice(0, 2) };
  });
}
function leavesOut(save, now) {
  if (!nightLife(now)) return [];
  const key = nightKey(now);
  const picked = recOf(save, key)?.leaf || [];
  return leafSpots(key).filter((l) => !picked.includes(l.spot));
}
function leafFind(rng) {
  const F5 = L2().moonleaf.finds;
  const ids = Object.keys(F5);
  return ids[rng.weighted(ids.map((id) => F5[id]))];
}
var mothsLeft = (save, now) => nightLife(now) ? Math.max(0, L2().moths.perNight - (recOf(save, nightKey(now))?.moths || []).length) : 0;
function mothsOut(save, now, scene) {
  const lamps = Object.hasOwn(MOTH_LAMPS, scene) ? MOTH_LAMPS[scene] : null;
  const left = lamps ? mothsLeft(save, now) : 0;
  if (!left) return [];
  const key = nightKey(now);
  const caught = recOf(save, key)?.moths || [];
  const order = makeRng(hashSeed("moths", key, scene)).shuffle(lamps.map((_, i) => i));
  return order.filter((i) => !caught.includes(`${scene}.${i}`)).slice(0, Math.min(L2().moths.slots[scene] || 0, left)).map((lamp) => ({ lamp, at: lamps[lamp].slice(0, 2), stand: lamps[lamp].slice(2, 4) }));
}
function mothDust(rng) {
  const D2 = L2().moths.dust;
  const amounts = Object.keys(D2);
  return Number(amounts[rng.weighted(amounts.map((a) => D2[a]))]);
}
function starAt(turn) {
  const S = L2().stars;
  if (!Number.isSafeInteger(turn) || turn < 0) return null;
  const rng = makeRng(hashSeed("star", turn));
  if (rng.next() * 100 >= S.chance) return null;
  const from = turn * S.everyMs + Math.floor(rng.next() * Math.max(1, S.everyMs - S.showMs));
  if (!nightLife(from) || !nightLife(from + S.showMs)) return null;
  const scene = S.scenes[rng.int(S.scenes.length)];
  const x0 = 0.55 + rng.next() * 0.4, y0 = 0.16 + rng.next() * 0.18;
  const path = [x0, y0, x0 - 0.45 - rng.next() * 0.2, y0 + 0.12 + rng.next() * 0.12].map((v) => Math.round(v * 1e3) / 1e3);
  return { turn, scene, from, until: from + S.showMs, path };
}
var starsLeft = (save, now) => nightLife(now) ? Math.max(0, L2().stars.perNight - (recOf(save, nightKey(now))?.stars || []).length) : 0;
var starCaught = (save, now, turn) => (recOf(save, nightKey(now))?.stars || []).includes(turn);
var XP_KINDS = {
  player: { need: (s) => playerXpForNext(playerLevel(s)) },
  fishing: { need: (s) => s.fishing ? masteryInfo(s.fishing.xp).need : 0 },
  luck: { need: (s) => luckOff() ? 0 : luckXpForNext(luckLevel(s)) },
  // (the Mountains' Mining XP, once they are open to the player)
  mining: { need: (s) => s.mining && featureOn("mountains") && isOpen(s, "mountains") ? miningInfo(s.mining.xp).need : 0 }
};
function starXp(save, rng) {
  const X = L2().stars.xp;
  const kinds = Object.keys(X).filter((k) => Object.hasOwn(XP_KINDS, k) && XP_KINDS[k].need(save) > 0);
  if (!kinds.length) return null;
  const kind = kinds[rng.weighted(kinds.map((k) => X[k].weight))];
  const [lo, hi] = X[kind].share;
  return { kind, xp: Math.max(X[kind].least, Math.round(XP_KINDS[kind].need(save) * (lo + rng.next() * (hi - lo)) / 100)) };
}

// js/game/fortune.js
var F4 = () => T.fortune;
var SHARD = "fortune_shard";
var STONE = "fortune_stone";
var stoneMax = () => F4().steps.length;
var NOT = /* @__PURE__ */ new Set(["dirt", "chest", "bigchest", "gate"]);
var stoneRock = (kind) => isRock(kind) && !NOT.has(kind);
var stoneLevelOf = (card) => Number.isInteger(card?.u) && card.u >= 1 ? Math.min(card.u, stoneMax()) : 1;
function heldStone(save) {
  let best = null;
  for (const c of Object.values(save?.cards || {})) {
    if (c?.id !== STONE) continue;
    if (!best || stoneLevelOf(c) > stoneLevelOf(best) || stoneLevelOf(c) === stoneLevelOf(best) && c.n < best.n) best = c;
  }
  return best;
}
var stoneLevel = (save) => {
  const c = heldStone(save);
  return c ? stoneLevelOf(c) : 0;
};
function stoneTimes(level, floor, pick = null) {
  const k = Math.min(level, floor - 1);
  if (k < 1) return 1;
  const own = typeof pick === "string" && Object.hasOwn(F4().byPick || {}, pick) ? F4().byPick[pick][k - 1] : void 0;
  return Number.isFinite(own) ? own : F4().steps[k - 1].times;
}
var shardInOf = (floor) => {
  const list = [].concat(F4().shardIn);
  return list[Math.min(Math.max(1, floor), list.length) - 1];
};
function stoneNext(save) {
  const level = stoneLevel(save);
  if (level >= stoneMax()) return null;
  const s = F4().steps[level];
  return { to: level + 1, needs: { ...s.needs }, coins: s.coins };
}
function stoneWhy(save) {
  const next = stoneNext(save);
  if (!next) return `The ${CARDS[STONE].name} is at +${stoneMax()} already.`;
  const short = Object.entries(next.needs).filter(([k, n]) => heldOf(save, k) < n);
  if (short.length) return `It takes ${short.map(([k, n]) => `${n - heldOf(save, k)} more ${CARDS[k].name}`).join(" and ")}.`;
  if ((save.coins || 0) < next.coins) return `You need ${next.coins - (save.coins || 0)} more coins.`;
  return "";
}
var dice = (what, seed, day, cell, floor = 1) => makeRng(floor > 1 ? hashSeed(seed, what, day, cell, floor) : hashSeed(seed, what, day, cell));
var shardOn = (seed, day, cell, kind, floor = 1) => stoneRock(kind) && shardInOf(floor) > 0 && !!CARDS[SHARD] && dice("mine-shard", seed, day, cell, floor).next() * shardInOf(floor) < 1;
function withStone(r, seed, day, cell, kind, floor, level, pick = null) {
  const times = stoneRock(kind) ? stoneTimes(level, floor, pick) : 1;
  if (!(times > 1) || !r.cards.length) return r;
  const whole5 = Math.floor(times), part = times - whole5, rng = dice("mine-stone", seed, day, cell, floor);
  const cards2 = r.cards.flatMap((id) => Array(whole5 + (rng.next() < part ? 1 : 0)).fill(id));
  return { ...r, cards: cards2, stone: cards2.length - r.cards.length };
}
var withShard = (r, seed, day, cell, kind, floor) => shardOn(seed, day, cell, kind, floor) ? { ...r, cards: [...r.cards, SHARD], shard: true } : r;
function rockFinds(save, day, cell, kind, floor, o) {
  const seed = save.seed;
  const stoned = withStone(rollFinds(seed, day, cell, kind, floor, o.level), seed, day, cell, kind, floor, o.stone || 0, pickOf(save).id);
  return withShard(withCharm(withFortune(stoned, seed, day, cell, floor, o.fortune || 0), save, day, cell, floor, o.now, o.charm), seed, day, cell, kind, floor);
}

// js/game/minelog.js
var MINE_FINDS = (() => {
  const out = /* @__PURE__ */ new Set();
  for (const list of [...Object.values(T.mining.loot), T.mining.veins.loot]) {
    for (const [id] of list) {
      if (id === "coins" || id.startsWith("pack:")) continue;
      for (const one of id === "gem" ? T.forage.gems : id === "soil" ? Object.keys(T.mining.soil) : [id]) out.add(one);
    }
  }
  return [...out, SHARD, BOOTS2, ...RELICS, ...MINE_TREASURES];
})();
function logFinds(s, ids) {
  const log = s.mining.log || (s.mining.log = {});
  for (const id of ids) log[id] = (log[id] || 0) + 1;
}
function today(s, dateKey) {
  if (s.mining.today?.d !== dateKey) s.mining.today = { d: dateKey, cells: 0, xp: 0 };
  return s.mining.today;
}
function countBlock(s, dateKey) {
  s.mining.cells++;
  today(s, dateKey).cells++;
}
function gainMiningXp(s, xp, dateKey, now = 0) {
  if (!(xp > 0)) return [];
  if (s.mining.orders?.day !== dateKey) s.mining.orders = boardOf(s, dateKey);
  const was = miningInfo(s.mining.xp).level;
  s.mining.xp += xp;
  today(s, dateKey).xp += xp;
  const paid = miningTrackBetween(was, miningInfo(s.mining.xp).level);
  for (const r of paid) {
    for (const [pack, n] of Object.entries(r.packs || {})) s.packs[pack] = (s.packs[pack] || 0) + n;
    for (const [id, n] of Object.entries(r.cards || {})) for (let k = 0; k < n; k++) putStack(s, { id }, now);
  }
  return paid;
}
function mineStats(save, dateKey) {
  const m = save?.mining, t = m?.today;
  return {
    day: t && t.d === dateKey && (t.cells > 0 || t.xp > 0) ? { cells: t.cells, xp: t.xp } : null,
    ever: m && (m.cells > 0 || m.xp > 0) ? { cells: m.cells, xp: m.xp } : null
  };
}

// js/game/giant.js
var G = () => T.giant;
var DAY7 = 24 * 3600 * 1e3;
var GIANT_ID = "moss_giant";
var GIANT_NAME = "Moss Giant";
var oldestWeek = (week, prev = null) => {
  const cut = new Date(Date.parse(`${week}T00:00:00Z`) - (G().weeksKept - 1) * 7 * DAY7).toISOString().slice(0, 10);
  return prev && WEEK2.test(prev) && prev < cut ? prev : cut;
};
var WEEK2 = /^\d{4}-\d{2}-\d{2}$/;
var dayKeyOf2 = (ms) => new Date(ms).toISOString().slice(0, 10);
var bornOf = (life, before2) => Math.max(Date.parse(`${life.week}T00:00:00Z`), Number.isFinite(before2?.fellAt) ? before2.fellAt + G().rest : -Infinity);
function nextHp(last, before2) {
  const stood = Math.max(3600 * 1e3, last.fellAt - bornOf(last, before2));
  const want = last.hp / stood * G().lasts * DAY7;
  const hi = Math.floor(last.hp * G().grow), lo = Math.ceil(last.hp * G().shrink);
  return Math.max(G().least, Math.min(hi, Math.max(lo, Math.round(want / 100) * 100)));
}
var startHp = () => Math.max(G().least, Math.round(G().start * G().swings * G().lasts * G().swing / 100) * 100);
function giantLife(lives, now) {
  const [last, before2] = Array.isArray(lives) ? lives.filter((x) => x && WEEK2.test(x.week)) : [];
  if (!last) {
    const week = dayKeyOf2(now);
    return { week, hp: startHp(), dealt: 0, fellAt: null, next: null, born: Date.parse(`${week}T00:00:00Z`) };
  }
  const born = bornOf(last, before2);
  if (!Number.isFinite(last.fellAt)) return { week: last.week, hp: last.hp, dealt: last.dealt, fellAt: null, next: null, born, prev: before2?.week ?? null };
  const next = last.fellAt + G().rest;
  if (now < next) return { week: last.week, hp: last.hp, dealt: last.dealt, fellAt: last.fellAt, next, born, prev: before2?.week ?? null };
  const hp = last.weekly ? startHp() : nextHp(last, before2);
  return { week: dayKeyOf2(next), hp, dealt: 0, fellAt: null, next: null, born: next, prev: last.week };
}
var LEVEL_MULT = () => 1 + (G().level - 1) * T.level.statPct / 100;
function giantUnit(left) {
  const dmg = Math.round(G().damage * LEVEL_MULT());
  return {
    cardId: GIANT_ID,
    name: GIANT_NAME,
    element: "earth",
    level: G().level,
    dmg,
    maxHp: Math.max(1, Math.round(left)),
    cost: 3,
    ability: { name: "Rockfall", cost: 3, target: "none", ai: "always", effects: [{ op: "damage", to: "allEnemies", pct: G().rockPct }] },
    passives: [],
    elder: true,
    turns: G().turns
  };
}
function giantFight({ seed, squad, left }) {
  const sides2 = [squad, [giantUnit(left)]];
  let { state, events } = createBattle({ seed, sides: sides2 });
  const all = [...events];
  while (state.winner == null && state.round <= G().rounds) {
    const r = applyAction(state, autoAction(state));
    state = r.state;
    all.push(...r.events);
  }
  const g = state.units[3];
  const hpLeft = Math.max(0, g.hp);
  return { seed, sides: sides2, events: all, dealt: Math.max(0, g.maxHp - hpLeft), fell: hpLeft <= 0 };
}
function giantOf(save) {
  const g = save?.giant || {};
  return {
    week: typeof g.week === "string" ? g.week : "",
    dealt: Number.isFinite(g.dealt) ? g.dealt : 0,
    day: typeof g.day === "string" ? g.day : "",
    n: Number.isInteger(g.n) ? g.n : 0,
    done: Array.isArray(g.done) ? g.done : [],
    lookAt: Number.isFinite(g.lookAt) ? g.lookAt : 0
  };
}
var swingsOf = (save) => G().swings + relicSum(save, "swings");
var swingsLeft = (save, dateKey) => {
  const g = giantOf(save);
  return Math.max(0, swingsOf(save) - (g.day === dateKey ? g.n : 0));
};
function giantDue(save, now) {
  const g = giantOf(save);
  if (!g.week || g.done.includes(g.week)) return false;
  return now - g.lookAt >= G().checkMs || now < g.lookAt;
}
var shareOf = (mine, hp) => hp > 0 && mine > 0 ? Math.min(1, mine / hp) : 0;
function giantLoot(share) {
  if (!(share >= G().minShare)) return null;
  const band = G().bands.filter((b) => share >= b.from).at(-1);
  return {
    coins: Math.round(G().coins.base + G().coins.per * share),
    dust: Math.round(G().dust.base + G().dust.per * share),
    packs: { ...band?.packs || {} }
  };
}
var catapultRows = () => G().catapult.rows.filter((r) => CARDS[r.id] && Number.isInteger(r.need) && r.need > 0);
function catapultState(rows, user = null) {
  const order = catapultRows();
  const asked = new Set(order.map((r) => r.id));
  const got = {}, mine = {}, by = /* @__PURE__ */ new Map();
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!Array.isArray(row)) continue;
    const [who, name, item, n] = row;
    if (!asked.has(item) || !(Number.isInteger(n) && n > 0)) continue;
    const me = user != null && who === user;
    got[item] = (got[item] || 0) + n;
    if (me) mine[item] = (mine[item] || 0) + n;
    const b = by.get(who) || { name: "", n: 0, me };
    b.n += n;
    if (typeof name === "string" && name) b.name = name;
    by.set(who, b);
  }
  let all = 0, have = 0;
  const list = order.map((r) => {
    const g = Math.min(r.need, got[r.id] || 0);
    all += r.need * worthOf2(r.id);
    have += g * worthOf2(r.id);
    return { id: r.id, need: r.need, got: g, mine: mine[r.id] || 0 };
  });
  const built = list.length > 0 && list.every((r) => r.got >= r.need);
  const pct = built ? 100 : all ? Math.min(99, Math.floor(have * 100 / all)) : 0;
  const stage = built ? 3 : G().catapult.stages.filter((at2) => pct >= at2).length;
  const builders = [...by.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name)).slice(0, 5);
  return { rows: list, built, stage, pct, builders };
}
function catapultGives(items) {
  if (!items || typeof items !== "object" || Array.isArray(items)) throw new Error("Pick what to give.");
  const rows = catapultRows();
  const out = {};
  for (const [id, n] of Object.entries(items)) {
    if (!rows.some((r) => r.id === id)) throw new Error("The catapult does not take that.");
    if (!Number.isInteger(n) || n < 0 || n > G().catapult.most) throw new Error("That is not a number to give.");
    if (n) out[id] = n;
  }
  if (!Object.keys(out).length) throw new Error("Pick what to give.");
  return out;
}
var boulderMost = (hp) => Math.max(1, Math.round(Math.max(0, Number(hp) || 0) * G().catapult.boulderPct / 100));
var boulderOf = (left, dealt, hp) => Math.max(0, Math.min(boulderMost(hp), Math.round(left - dealt)));
function togetherWith(by, user, now) {
  let best = null;
  for (const x of Array.isArray(by) ? by : []) {
    if (!x || x.user === user || !Number.isFinite(x.at) || x.at > now || now - x.at > G().together.ms) continue;
    if (!best || x.at > best.at) best = x;
  }
  return best ? { name: typeof best.name === "string" ? best.name : "", at: best.at } : null;
}
var withTogether = (unit) => unit && { ...unit, dmg: Math.round(unit.dmg * (100 + G().together.pct) / 100) };

// js/game/sheet.js
var HATS = Object.keys(HAT_NAMES);
var ever2 = (s, m) => Object.values(s.index || {}).some((ix) => ix?.[m] > 0);
var CREST_PLATES = { hunters: "#e0702a", wings: "#7ab8e8", sea: "#2f7fd0", shells: "#c8905a", bugs: "#6ab84a", scales: "#3a9a6a", beasts: "#8a5a30" };
var BADGES = [
  { id: "cave-boss", group: "Bosses", name: "Beat a Cave boss", icon: "elder", plate: "#8a94b0", has: (s) => s.progress.cleared >= T.stage.areaSize },
  { id: "forest-boss", group: "Bosses", name: "Beat a Forest boss", icon: "elder", plate: "#4a9a3a", has: (s) => (s.forest?.claimed || []).length > 0 },
  // every fish of a water, Common to Epic (its sets: save.fishing.sets, js/game/fishing.js setKey)
  { id: "fish-lake", group: "Fishing", name: "Every Lake fish", icon: "fish", plate: "#4aa8ff", has: (s) => Object.keys(T.fishing.sets).every((r) => (s.fishing?.sets || []).includes(setKey("lake", r))) },
  { id: "fish-river", group: "Fishing", name: "Every River fish", icon: "fish", plate: "#3ab89a", has: (s) => Object.keys(T.fishing.river.sets).every((r) => (s.fishing?.sets || []).includes(setKey("river", r))) },
  // (one of the Treasure rarity or a Giant's relic, here and on the profile's shelf: not the Swift Boots, js/game/cards.js)
  { id: "treasure", group: "Treasure", name: "Holds a treasure", icon: "crown", plate: "#c9a24e", has: (s) => Object.values(s.cards).some((c) => isShownTreasure(c.id)) },
  { id: "perfect", group: "Collection", name: "A perfect card", icon: "star", plate: "#e8ecf4", has: (s) => Object.values(s.cards).some((c) => CARDS[c.id] && isPerfect(c)) },
  { id: "golden", group: "Collection", name: "Found a golden card", icon: "star", plate: "#ffd24a", has: (s) => ever2(s, "gold") },
  { id: "rainbow", group: "Collection", name: "Found a rainbow card", icon: "star", plate: "rainbow", has: (s) => ever2(s, "rainbow") },
  // (Every advent door, a badge for all the calendar's doors: taken out at the owner's word, 2026-12-30. A save that kept
  // its id keeps it, shown nowhere: js/game/save.js)
  { id: "first-winter", group: "Event", name: "Winter 2026", icon: "edition-winter-2026", plate: "#6fc3ff", has: (s) => (s.badges || []).includes("first-winter") || s.event?.id === "winter-2026" },
  { id: "champion", group: "Leaderboard", name: "First on the fishing leaderboard", icon: "cup", plate: "#ffd24a", has: (s) => s.fishing?.first === true },
  { id: "high-roller", group: "Leaderboard", name: "First on the casino leaderboard", icon: "chip", plate: "#8a4fc8", has: (s) => s.casino?.first === true },
  { id: "deepest", group: "Leaderboard", name: "Deepest of a week in the Deep", icon: "cup", plate: "#3a6ae8", has: (s) => s.deep?.first === true },
  { id: "deep-three", group: "Leaderboard", name: "Among the first three of a week in the Deep", icon: "star", plate: "#7a8ac8", has: (s) => s.deep?.podium === true },
  // a family's page of the Library's Index all found (and its Stardust paid: js/game/book.js): the family's crest
  ...FAMILY_IDS.map((f) => ({ id: `family-${f}`, group: "Families", name: `Every ${FAMILIES[f].name} creature`, icon: `crest-${f}`, plate: CREST_PLATES[f] || "#8a94b0", has: (s) => hasCrest(s, f) })),
  // (these came with the badges worn by the name: js/ui/badges.js. The Giant's and the town's are kept for good once
  // paid, js/game/ops.js keepBadge; before that, their letters say so)
  { id: "giant", group: "Bosses", name: "Helped fell the Giant", icon: "elder", plate: "#1f6f66", has: (s) => (s.badges || []).includes("giant") || (s.letters || []).some((l) => l?.kind === "giantWon") },
  { id: "forged", group: "Collection", name: `An item at +${T.upgrade.max}`, icon: "anvil", plate: "#5f677d", has: (s) => Object.values(s.cards).some((c) => (c.u || 0) >= T.upgrade.max) },
  { id: "museum-first", group: "Plaza", name: "First to give a find to the Museum", icon: "star", plate: "#a8406a", has: (s) => (s.museum?.firsts || []).length > 0 },
  {
    id: "town-gold",
    group: "Plaza",
    name: "Built a town project to its gold mark",
    icon: "star",
    plate: "#b8742a",
    has: (s) => (s.badges || []).includes("town-gold") || (s.town?.paid || 0) >= T.town.marks.length || (s.letters || []).some((l) => l?.kind === "townMark" && l.board === T.town.marks.at(-1).id)
  }
];
var BADGE_IDS = BADGES.map((b) => b.id);
var BADGE_BY_ID = new Map(BADGES.map((b) => [b.id, b]));
var CREATURES_BY_ELEMENT = Object.fromEntries(T.elements.map((el) => [el, CARD_IDS.filter((id) => CARDS[id].kind === "creature" && CARDS[id].element === el)]));

// js/game/ops.js
var ofPlayers = (n) => Number.isInteger(n) && n > 0 ? n : null;
var KIND = { c: "creature", e: "equipment", b: "blessing" };
function squadUnits(save) {
  return save.squad.map((slot) => withTreasures(unitOf(save.cards[slot.c] || null, save.cards[slot.e] || null, save.cards[slot.b] || null), save));
}
function squadUids(save) {
  return save.squad.flatMap((slot) => [slot.c, slot.e, slot.b]).filter((uid) => uid && save.cards[uid]);
}
var teamsOf = (save) => save.teams.map((team, i) => i === save.team ? save.squad : team || emptySquad());
function teamUids(save) {
  return [...new Set(teamsOf(save).flatMap((team) => team.flatMap((slot) => [slot.c, slot.e, slot.b])))].filter((uid) => uid && save.cards[uid]);
}
var busyUids = (save) => /* @__PURE__ */ new Set([...teamUids(save), ...awayUids(save)]);
function fightingUids(save) {
  return save.squad.filter((slot) => save.cards[slot.c]).flatMap((slot) => [slot.c, slot.e, slot.b]).filter((uid) => uid && save.cards[uid]);
}
function noBattle(s) {
  if (s.battle) throw new Error("Finish the battle first.");
}
function addCards(s, cards2, now) {
  if (cards2.some((card) => isShownTreasure(card.id))) s.aura = now + T.profile.auraMs;
  return cards2.map((card) => {
    if (isStack(card.id)) {
      if (CARDS[card.id]?.kind === "fish") keepCaught(s);
      return putStack(s, card, now);
    }
    const uid = uidOf(card);
    if (s.cards[uid]) throw new Error("That card number is already in your collection.");
    s.cards[uid] = card;
    const ix = s.index[card.id] || (s.index[card.id] = { n: 0, first: now, best: 0 });
    const isNew = ix.n === 0;
    ix.n++;
    if (card.m) ix[card.m] = (ix[card.m] || 0) + 1;
    ix.best = Math.max(ix.best, valueOf(card));
    return { uid, isNew };
  });
}
function bestSquad(s) {
  const out = new Set(awayUids(s));
  const by = (kind) => Object.values(s.cards).filter((c) => CARDS[c.id].kind === kind && !out.has(uidOf(c))).sort((a, b) => valueOf(b) - valueOf(a) || a.at - b.at || (uidOf(a) < uidOf(b) ? -1 : 1));
  const creatures = by("creature").slice(0, 3);
  const spare = { e: by("equipment"), b: by("blessing") };
  const squad = creatures.map((c) => ({ c: uidOf(c), e: null, b: null }));
  while (squad.length < 3) squad.push({ c: null, e: null, b: null });
  for (const role of ["e", "b"]) {
    for (const card of spare[role]) {
      const open = squad.filter((slot) => slot.c && !slot[role]);
      if (!open.length) break;
      const match = open.find((slot) => fits(CARDS[card.id], CARDS[s.cards[slot.c].id]));
      (match || open[0])[role] = uidOf(card);
    }
  }
  return squad;
}
var fightMs = (events) => T.farm.pauseMs + T.farm.actionMs * events.filter((e) => e.t === "action").length;
function farmSides(s, fury = false, dishes2 = []) {
  const squad = squadUnits(s).map((unit) => withDishes(fury ? withFury(unit) : unit, dishes2));
  return squad.some(Boolean) && s.farm.stage >= 1 ? [squad, stageEnemies(s.farm.stage)] : null;
}
var giantSquad = (save, now, together = false) => squadUnits(save).map((unit) => {
  const u = withDishes(boostOn(save, "fury", now) ? withFury(unit) : unit, FIGHT_DISHES.filter((id) => boostOn(save, id, now)));
  return together ? withTogether(u) : u;
});
function giantCan(s, ctx, week = null) {
  noBattle(s);
  if (!featureOn("giant")) throw new Error("That is not open yet.");
  if (!isOpen(s, "hollow")) throw new Error(featureOn("hollow") ? `Giant's Hollow opens at level ${unlockLevel("hollow")}.` : `The Giant opens at level ${unlockLevel("hollow")}.`);
  if (swingsLeft(s, ctx.dateKey) < 1) throw new Error("No swings left today. Come back tomorrow.");
  const g = giantOf(s);
  if (week && g.week && g.week !== week && !g.done.includes(g.week)) throw new Error("The last Giant is still being counted. Try again in a moment.");
  if (!giantSquad(s, ctx.now).some(Boolean)) throw new Error("Put a creature in your squad first.");
}
var giantSeed = (save, op, week, day) => hashSeed(diceSeed(save, op), "giant", week, day, giantOf(save).day === day ? giantOf(save).n : 0);
function farmRun(s, span = [0, 0]) {
  const out = { n: 0, wins: 0, xp: 0, coins: 0, fights: [], player: gainPlayerXp(s, 0) };
  const share = (id) => boostShare(s, id, span[0], span[1]);
  const sides2 = farmSides(s, share("fury") >= 0.5, FIGHT_DISHES.filter((id) => share(id) >= 0.5));
  if (!sides2) {
    s.farm.on = false;
    s.farm.creditMs = 0;
    return out;
  }
  const stage = s.farm.stage;
  const each = farmXp(stage);
  let used = 0;
  let wonMs = 0;
  while (out.n < T.farm.sample) {
    const seed = hashSeed(s.seed, "farm", s.counters.farm + out.n);
    const r = playOut({ seed, sides: sides2, policies: [autoAction, autoAction] });
    const ms = fightMs(r.events);
    if (s.farm.creditMs - used < ms) break;
    const won = r.state.winner === 0;
    used += ms;
    out.n++;
    if (won) {
      out.wins++;
      wonMs += ms;
    }
    out.fights.push({ seed, sides: sides2, stage, won, ms, xp: won ? each : 0, levelUps: [] });
  }
  if (out.n === T.farm.sample) {
    const more = Math.floor((s.farm.creditMs - used) * out.n / used);
    if (more > 0) {
      const share2 = more / out.n;
      out.fights = [];
      out.wins += Math.round(out.wins * share2);
      wonMs += wonMs * share2;
      used += Math.round(used * share2);
      out.n += more;
    }
  }
  s.farm.creditMs -= used;
  s.counters.farm += out.n;
  s.farm.wins += out.wins;
  s.farm.losses += out.n - out.wins;
  out.xp = boosted(out.wins * each, "study", share("study"), treasurePct(s, "xpPct"));
  if (out.wins) {
    const levelUps = [];
    for (const uid of fightingUids(s)) {
      const before2 = levelOf(s.cards[uid].xp);
      gainFarmXp(s.cards[uid], out.xp);
      const after2 = levelOf(s.cards[uid].xp);
      if (after2 > before2) levelUps.push({ uid, level: after2 });
    }
    const last = out.fights.findLast((f) => f.won);
    if (last) last.levelUps = levelUps;
    s.farm.coinCarry = (s.farm.coinCarry || 0) + coinsPerHour(stage) * wonMs / 36e5 * (100 + T.items.luck.coinPct * share("luck") + T.items.golden_pie.coinPct * share("golden_pie") + treasurePct(s, "coinPct")) / 100;
    out.coins = Math.floor(s.farm.coinCarry);
    s.farm.coinCarry -= out.coins;
    s.coins += out.coins;
    out.player = gainPlayerXp(s, boosted(out.wins * winXp.farm(stage), "study", share("study"), treasurePct(s, "xpPct")));
  }
  return out;
}
function geodeNext(save, op) {
  const cut = geodeCutOf(op.id ?? "geode");
  if (!cut) return null;
  const no = save.counters?.[cut.counter] || 0;
  return { cut, no, got: crackGeode(save.seed, no, cut.odds, cut.id) };
}
function mintPlan(save, op, now = 0) {
  return countsOf2(save, op, now).filter((count) => !isStack(count));
}
function countsOf2(save, op, now) {
  if (op.type === "openPack" && T.packs[op.pack]) return packCounts(op.pack, { seed: diceSeed(save, op), packNo: save.counters.pack, luck: luckPts(save, "pack") });
  if (op.type === "eventBuy") {
    const id = shopCard(shopItem(eventAt(now), op.item));
    return id ? [countOf(id)] : [];
  }
  if (op.type === "craft") return T.recipes[op.recipe] ? [countOf(T.recipes[op.recipe].makes)] : [];
  if (op.type === "claimExpedition") {
    const e = save.expeditions.find((x) => x.no === op.no);
    if (!e) return [];
    const held = e.cards.filter((uid) => save.cards[uid]).map((uid) => save.cards[uid]);
    return lootCounts({ seed: diceSeed(save, op), no: e.no, tier: e.tier, elements: held.map((c) => CARDS[c.id].element), luck: held.map(luckOf) });
  }
  if (op.type === "forestFight") {
    const wild2 = wildAt(op.spot, op.gen);
    const unit = furious(buddyUnit(save, awayUids(save)), save, now);
    return wild2 && unit ? forestCounts({ save, wild: wild2, unit, no: save.counters.forest, seed: diceSeed(save, op) }) : [];
  }
  if (op.type === "forestGrass") {
    const seed = diceSeed(save, op);
    const wild2 = grassWild(seed, save.counters.forest, op.ring, nightLife(now), buddyLevel(save, awayUids(save)));
    const unit = furious(buddyUnit(save, awayUids(save)), save, now);
    return wild2 && unit ? forestCounts({ save, wild: wild2, unit, no: save.counters.forest, seed }) : [];
  }
  if (op.type === "forestClaim") {
    const boss = bossById(op.boss);
    return boss && Number.isInteger(op.attempt) ? bossCounts({ save, boss, attempt: op.attempt }) : [];
  }
  if (op.type === "fishReel") {
    const p = save.fishing?.pending;
    return p && op.hits === T.fishing.hits && now - p.at <= T.fishing.maxReelMs ? catchCards(save, p.catch, false, xpTimes(save, p.catch, now)).map((id) => countOf(id)) : [];
  }
  if (op.type === "fishAuto") return save.fishing ? catchCards(save, autoCatch(save, now), true, xpTimes(save, null, now)).map((id) => countOf(id)) : [];
  if (op.type === "otterBasket") return save.river ? basketCatches(save, now).filter((c) => c.kind === "card").map((c) => countOf(c.id)) : [];
  if (op.type === "riverDig") {
    const f = save.river && chestOf(save.seed, save.river.dug).find;
    return f ? [countOf(f)] : [];
  }
  if (op.type === "hutGive") {
    const o = save.river && save.fishing && now ? fisherOrders(save, dateKeyAt(now))[op.slot] : null;
    return o?.key ? trackIds(save, o.xp).map((id) => countOf(id)) : [];
  }
  if (op.type === "damTap") return save.river ? [countOf(damFind(save.seed, save.river.dams))] : [];
  if (op.type === "shedTake") {
    const r = save.river?.shed?.[op.rack];
    return r ? [countOf(T.fishing.river.shed.dry[r.wood].to)] : [];
  }
  if (op.type === "dry") {
    const d = Object.hasOwn(T.fishing.river.shed.dry, op.wood) ? T.fishing.river.shed.dry[op.wood] : null;
    const n = op.n ?? 1;
    return d && Number.isInteger(n) && n >= 1 && n <= T.fishing.river.shed.most ? Array(n).fill(countOf(d.to)) : [];
  }
  if (op.type === "payOwed") return owedList(save).map((id) => countOf(id));
  if (op.type === "shake") {
    const r = shakeRoll(save, op);
    return r ? [countOf(r.id)] : [];
  }
  if (op.type === "nightBuy") {
    const o = marketOffer(now, op.item);
    return o?.kind === "card" ? [countOf(o.card, o.m)] : [];
  }
  if (op.type === "starCatch") {
    const g = starRoll(save, op);
    return g?.kind === "fishing" ? trackIds(save, g.xp).map((id) => countOf(id)) : [];
  }
  if (op.type === "merchantTrade") {
    const offer = merchantOffer(save, op, now);
    const times = Number.isInteger(op.times) && offer ? Math.max(1, Math.min(op.times, offer.limit)) : 1;
    return offer ? Array.from({ length: times }, (_, k) => cardGot(save, offer, k, diceSeed(save, op))).filter(Boolean).map((id) => countOf(id)) : [];
  }
  if (op.type === "openGeode") {
    const g = geodeNext(save, op);
    return g && heldOf(save, g.cut.id) ? [countOf(g.got.id)] : [];
  }
  if (op.type === "mineHit") return claimTreasures(save, op).map((t) => countOf(t.id));
  if (op.type === "stoneMake") return heldStone(save) ? [] : [countOf(STONE)];
  if (op.type === "giantPrize") {
    const id = prizeRelic(save, op);
    return id ? [countOf(id)] : [];
  }
  return [];
}
function prizeRelic(save, op) {
  const week = String(op.week || "");
  if (!WEEK2.test(week) || giantOf(save).done.includes(week) || !op.fell) return null;
  const share = shareOf(Number(op.mine) || 0, Number(op.hp) || 0);
  return giantLoot(share) ? rollRelic(save.seed, week, share, op.top === true) : null;
}
function merchantOffer(save, op, now) {
  const v = merchantAt(now, T.merchants.graceMs);
  return v && v.id === op.visit ? offersOf(v, save.seed).find((o) => o.id === op.offer) || null : null;
}
function shakeRoll(save, op) {
  const spot = shakeAt(op.scene, op.kind, op.slot, op.gen);
  return spot && rollShake(diceSeed(save, op), shakeKey(op.scene, op.kind, op.slot), op.gen, op.kind, 1 + treasurePct(save, "foragePct") / 100);
}
var starRoll = (save, op) => starXp(save, makeRng(hashSeed(diceSeed(save, op), "star", op.star)));
var SCENE_LOCK = { forest: "forest", lake: "lake", mountains: "mountains", hollow: "hollow" };
var DOWN_HIDDEN = "Find the way down first: its room is hidden in the top of the mine.";
var downHidden = (floor) => floor <= 2 ? DOWN_HIDDEN : "Find the way down first: its room is hidden somewhere in the rock of the floor above.";
function mineFloor(s, op, ctx, digs) {
  const floor = op.floor ?? 1;
  if (!isFloor(floor)) throw new Error("There is no such floor in the mine.");
  if (floor > 1 && digs && !wentDown(s.mining, op.day ?? ctx.dateKey, floor)) throw new Error(downHidden(floor));
  return floor;
}
function sceneCheck(s, scene) {
  if (typeof scene !== "string") throw new Error("That is not open yet.");
  if (!featureOn(scene)) throw new Error("That is not open yet.");
  if (SCENE_LOCK[scene] && !isOpen(s, SCENE_LOCK[scene])) throw new Error(`That opens at level ${unlockLevel(SCENE_LOCK[scene])}.`);
  if (scene === "river" && !riverOpen(s)) throw new Error(`The River opens at fishing level ${T.fishing.river.mastery}.`);
}
function sceneOpen(s, scene) {
  try {
    sceneCheck(s, scene);
    return true;
  } catch {
    return false;
  }
}
function waterCheck(s, water2) {
  if (water2 === "river") {
    if (!riverOpen(s)) throw new Error(`The River opens at fishing level ${T.fishing.river.mastery}.`);
    return "river";
  }
  if (!isOpen(s, "lake")) throw new Error(`The Lake opens at level ${unlockLevel("lake")}.`);
  return "lake";
}
var pearl = (save) => 1 + treasurePct(save, "rarePct") / 100;
var autoCatch = (save, now) => rollCatch(save.seed, save.fishing.casts, masteryLevel(save.fishing.xp), true, rodOf(save).rare * pearl(save), 1, { water: save.fishing.autoWater === "river" ? "river" : "lake", night: nightLife(now) });
var dateKeyAt = (now) => new Date(now).toISOString().slice(0, 10);
var trackIds = (save, xp) => {
  const out = [];
  for (const r of trackBetween(masteryLevel(save.fishing.xp), masteryLevel(save.fishing.xp + xp))) for (const [id, n] of Object.entries(r.cards || {})) for (let i = 0; i < n; i++) out.push(id);
  return out;
};
function gainMastery(s, xp, day = null) {
  const before2 = masteryLevel(s.fishing.xp);
  if (day && s.river && s.river.board?.day !== day && masteryLevel(s.fishing.xp + xp) > before2) s.river.board = fisherBoard(s, day);
  s.fishing.xp += xp;
  const level = masteryLevel(s.fishing.xp);
  const rewards = trackBetween(before2, level);
  for (const r of rewards) {
    for (const [pack, n] of Object.entries(r.packs || {})) s.packs[pack] = (s.packs[pack] || 0) + n;
    for (const [item, n] of Object.entries(r.items || {})) s.items[item] = (s.items[item] || 0) + n;
    if (r.coins) s.coins += r.coins;
  }
  return { xp, level, levelUp: level > before2 ? level : null, rewards };
}
function fishSet(s, id) {
  if (CARDS[id]?.kind !== "fish") return null;
  const water2 = waterOf(id);
  const r = CARDS[id].rarity;
  const key = setKey(water2, r);
  const set = setOf(water2, r);
  if (!set || s.fishing.sets.includes(key) || !fishOf(water2).filter((f) => CARDS[f].rarity === r).every((f) => caughtOf(s, f) > 0)) return null;
  s.fishing.sets = [...s.fishing.sets, key];
  for (const [pack, n] of Object.entries(set.packs || {})) s.packs[pack] = (s.packs[pack] || 0) + n;
  s.coins += set.coins || 0;
  return { rarity: r, water: water2, coins: set.coins || 0, packs: { ...set.packs } };
}
function mintIds(s, ids, given2, key, now) {
  if (!ids.length) return [];
  const rng = makeRng(hashSeed(s.seed, ...key));
  const giver = serialGiver(s.serials, given2);
  const cards2 = ids.map((id) => mint(id, rng, giver.next(countOf(id)), now));
  s.serials = giver.counters;
  return addCards(s, cards2, now);
}
function mintTreasure(s, t, given2, now) {
  const rng = makeRng(hashSeed(s.seed, "mine-treasure", t.day, t.cell, t.floor));
  const giver = serialGiver(s.serials, given2);
  const card = mint(t.id, rng, giver.next(countOf(t.id)), now);
  card.by = profileOf(s).name;
  s.serials = giver.counters;
  return addCards(s, [card], now);
}
function relicCard(s, id, week, given2, now) {
  const giver = serialGiver(s.serials, given2);
  const card = mint(id, makeRng(hashSeed(s.seed, "giant-relic-card", week)), giver.next(countOf(id)), now);
  card.by = profileOf(s).name;
  s.serials = giver.counters;
  return card;
}
var takeUse = (s, use) => {
  for (const [id, n] of Object.entries(use)) takeStack(s, id, n);
};
var owedList = (save) => Object.keys(save.owed || {}).sort().flatMap((id) => Array(save.owed[id]).fill(id));
function landCatch(s, c, { auto, given: given2, now, cast, day, times = 1 }) {
  const out = { caught: true, kind: c.kind, rarity: c.rarity, cards: [], pack: null, ...c.run ? { run: true } : {} };
  let grams = c.kind === "card" && CARDS[c.id]?.kind === "fish" ? Number.isInteger(c.g) && c.g > 0 ? c.g : fishGrams(s.seed, cast, c.rarity) : 0;
  if (grams && dishOn(s, "feast", now)) grams *= T.items.feast.kgTimes;
  if (grams) out.g = grams;
  const ids = catchCards(s, c, auto, times);
  if (ids.length) {
    const rng = makeRng(hashSeed(s.seed, "fish-mint", cast));
    const giver = serialGiver(s.serials, given2);
    const cards2 = ids.map((id) => mint(id, rng, giver.next(countOf(id)), now));
    for (const card of cards2) if (CARDS[card.id].kind === "treasure") card.by = profileOf(s).name;
    if (grams && cards2[0]?.id === c.id) cards2[0].g = grams;
    s.serials = giver.counters;
    out.cards = addCards(s, cards2, now);
  }
  if (c.kind === "card") countCaught(s, c.id);
  if (c.kind === "card" && day && CARDS[c.id]?.kind === "fish" && fisherCaught(s, day, c.id)) out.board = true;
  if (c.kind === "pack") {
    s.packs[c.pack] = (s.packs[c.pack] || 0) + 1;
    out.pack = c.pack;
  }
  if (c.kind === "part") {
    s.river.parts[c.part] = (s.river.parts[c.part] || 0) + 1;
    out.part = c.part;
  }
  if (c.kind === "roe") {
    s.fishing.bait.roe = (s.fishing.bait.roe || 0) + c.n;
    out.roe = c.n;
  }
  if (c.kind === "otter") {
    const kept2 = s.river.otters.length < T.fishing.river.otters.keep;
    if (kept2) s.river.otters = [...s.river.otters, { no: s.river.otterNo, rarity: c.rarity, skin: c.skin }];
    out.otter = { no: kept2 ? s.river.otterNo : null, rarity: c.rarity, skin: c.skin, kept: kept2 };
    if (kept2) s.river.otterNo += 1;
  }
  const set = c.kind === "card" ? fishSet(s, c.id) : null;
  if (set) out.set = set;
  const m = gainMastery(s, catchXp(c, auto, times), day);
  if (day) countToday(s, day, c.kind === "card" ? c.id : null, m.xp, grams);
  return Object.assign(out, m);
}
function forestPaid(s, wild2, unit, op, ctx, seed = s.seed) {
  const no = s.counters.forest;
  s.counters.forest = no + 1;
  const f = forestFight({ save: s, wild: wild2, unit, no, serials: s.serials, given: op.serials || null, now: ctx.now, seed });
  const out = { won: f.won, seed: f.seed, sides: f.sides, coins: 0, pack: null, charm: false, cards: [], player: gainPlayerXp(s, 0), xp: 0 };
  if (!f.won) return out;
  s.counters.forestWon = (s.counters.forestWon || 0) + 1;
  s.serials = f.serials;
  out.coins = luck2(s, f.coins, ctx.now);
  s.coins += out.coins;
  if (f.pack) {
    s.packs[f.pack] = (s.packs[f.pack] || 0) + 1;
    out.pack = f.pack;
  }
  out.charm = f.charm;
  out.cards = addCards(s, f.cards, ctx.now);
  out.player = gainPlayerXp(s, study(s, winXp.hand(f.stage), ctx.now));
  out.xp = forestXp(s, f.stage, T.forest.xpWins, ctx.now);
  return out;
}
function forestXp(s, stage, wins, now, who = null) {
  const b = who || buddyOf(s, awayUids(s));
  if (!b || !s.cards[b.c] || CARDS[s.cards[b.c].id].kind !== "creature") return 0;
  const xp = boosted(farmXp(stage) * wins, "study", boostOn(s, "study", now) ? 1 : 0, treasurePct(s, "xpPct"));
  let got = 0;
  for (const uid of [b.c, b.e, b.b]) if (uid && s.cards[uid]) {
    const took = gainFarmXp(s.cards[uid], xp);
    if (uid === b.c) got = took;
  }
  return got;
}
function upgradeMaterial(s, element, material2 = null) {
  if (material2) return heldOf(s, material2) >= 1 ? { id: material2 } : null;
  const ids = Object.keys(s.stacks || {}).filter((id) => CARDS[id].kind === "material" && CARDS[id].rarity === "junk" && !CARDS[id].wild && (element === "any" || CARDS[id].element === element));
  if (!ids.length) return null;
  return { id: ids.sort((a, b) => heldOf(s, b) - heldOf(s, a) || (a < b ? -1 : 1))[0] };
}
var shopCard = (item) => item?.kind === "card" ? item.card : null;
function settleEvent(s, now) {
  const rec = s.event;
  if (!rec || eventAt(now)?.id === rec.id) return null;
  const season = rec.id.split("-")[0];
  const per = T.event[season]?.coinsPer ?? 0;
  const out = { event: rec.id, flakes: rec.flakes, coins: rec.flakes * per };
  s.event = null;
  if (out.flakes > 0) s.letters = keepLetters([...s.letters || [], { at: now, kind: "eventEnd", ...out, read: false, held: true }]);
  return out;
}
var keepBadge = (s, id) => {
  if (!(s.badges || []).includes(id)) s.badges = [...s.badges || [], id];
};
var EVENT_BADGES = { "winter-2026": "first-winter" };
function eventRec(s, ev, now) {
  settleEvent(s, now);
  if (!s.event) s.event = { id: ev.id, flakes: 0, bought: {}, week: weekOf(now) };
  if (EVENT_BADGES[s.event.id]) keepBadge(s, EVENT_BADGES[s.event.id]);
  if (s.event.week !== weekOf(now)) {
    s.event.week = weekOf(now);
    s.event.bought = {};
  }
  return s.event;
}
function addFlakes(s, ev, n, now) {
  if (!ev || !(n > 0)) return 0;
  eventRec(s, ev, now).flakes += n;
  return n;
}
var luck2 = (s, n, now) => boosted(n, "luck", boostOn(s, "luck", now) ? 1 : 0, treasurePct(s, "coinPct") + (boostOn(s, "golden_pie", now) ? T.items.golden_pie.coinPct : 0));
var study = (s, n, now) => boosted(n, "study", boostOn(s, "study", now) ? 1 : 0, treasurePct(s, "xpPct"));
function stake(s, bet, range) {
  if (!betOk(bet, range)) throw new Error(`A bet is ${range[0]} to ${range[1]} chips.`);
  if (s.casino.chips < bet) throw new Error("You do not have that many chips.");
  s.casino.chips -= bet;
}
function twentyOneEnd(s, ctx, luck3) {
  const c = s.casino;
  const { bet, me, up, d } = c.bj;
  const dealer = dealerHand(up, luck3);
  const mine = handTotal(me);
  const theirs = handTotal(dealer);
  const win = theirs > 21 || mine > theirs ? payOf(bet, T.casino.twentyOne.win) : mine === theirs ? bet : 0;
  c.chips += win;
  c.bj = null;
  casinoPaid(s, ctx.dateKey, "twentyone", bet, win, d || ctx.dateKey);
  return { me, dealer, win, done: true };
}
function bazaarQty(s, item, qty) {
  bazaarItem(item);
  if (!qtyOk(qty)) throw new Error(`From 1 to ${T.trade.bazaar.most} at once.`);
  if (heldOf(s, item) < qty) throw new Error(`You have ${heldOf(s, item)} ${CARDS[item].name}.`);
  return qty;
}
var addStack = (s, id, n, now) => n > 0 ? addCards(s, Array.from({ length: n }, () => ({ id })), now) : [];
var countIn = (x) => Number.isInteger(x?.count) ? x.count : Array.isArray(x?.cards) ? x.cards.length : 0;
function bazaarItem(item) {
  if (!isBazaar(item)) throw new Error("That is not traded at the Bazaar.");
}
function tradeOpen(s, op) {
  if (!isOpen(s, "market")) throw new Error(`The Market opens at level ${unlockLevel("market")}.`);
  if (op.verified !== true) throw new Error("The Market is for players who have confirmed their email.");
}
var SWAP_ROWS = /* @__PURE__ */ new Set(["swap", "gift", "heart", "swapBack", "declined", "expired"]);
function swapOpen(s, op) {
  if (!isOpen(s, "market")) throw new Error(`Gifts and swaps open at level ${unlockLevel("market")}.`);
  if (op.verified !== true) throw new Error("Gifts and swaps are for players who have confirmed their email.");
}
var swapId = (id) => {
  if (!Number.isSafeInteger(id) || id < 1) throw new Error("There is no such offer.");
  return id;
};
function casinoOpen(s) {
  if (!isOpen(s, "casino")) throw new Error(`The casino opens at level ${unlockLevel("casino")}.`);
}
function applyOp(save, op, ctx = {}) {
  checkOp(op);
  const shut = offFor(op, save);
  if (shut) throw new Error(offWords(shut));
  const s = structuredClone(save);
  ordersDay(s, ctx.dateKey);
  setMoveNow(ctx.now);
  let result;
  try {
    result = run2(s, op, ctx) || {};
  } finally {
    setMoveNow(null);
  }
  if (Array.isArray(s.loadouts)) s.loadouts = s.loadouts.map((l) => Array.isArray(l) ? l.filter((uid) => s.cards[uid]) : l);
  if (!Number.isFinite(s.coins) || s.coins < 0) throw new Error("That move went wrong.");
  const earned = earnRewards(s);
  const pets2 = earnPets(s);
  earnLuck(save, s, op, result, ctx);
  bingoWeek(save, s, ctx.now);
  folkDay(save, s, ctx.dateKey);
  const lift = earnLevelUps(save, s);
  const track = earnTrack(s);
  const got = { ...earned.length ? { earned } : {}, ...pets2.length ? { pets: pets2 } : {}, ...lift ? { lift } : {}, ...track.length ? { track } : {} };
  return { save: s, result: Object.keys(got).length ? { ...result, ...got } : result };
}
var BUILT_IN = new Set(Object.getOwnPropertyNames(Object.prototype));
var UID_LISTS = { feed: ["fodder"], startExpedition: ["cards"], setLoadout: ["cards"], magicDust: ["uids"], smithSmelt: ["uids"] };
var diceSeed = (s, op) => {
  const x = Array.isArray(op.luck) ? op.luck[0] : null;
  return typeof x === "number" && x >= 0 && x < 1 ? hashSeed(s.seed, "dice", Math.floor(x * 2 ** 32)) : s.seed;
};
var TEXT_KEYS = /* @__PURE__ */ new Set(["scene", "pack", "recipe", "item", "pet", "hat", "tag", "meal", "bait", "rod", "dish", "gem", "drink", "wood", "find", "card", "water", "kind", "who"]);
function checkOp(op) {
  if (!op || typeof op !== "object") throw new Error("That move is not allowed.");
  for (const [key, v] of Object.entries(op)) {
    if (typeof v === "string" && BUILT_IN.has(v)) throw new Error("That move is not allowed.");
    if ((key === "uid" || key === "target" || key === "copy") && v != null && typeof v !== "string") throw new Error("You do not have that card.");
    if (TEXT_KEYS.has(key) && v != null && typeof v !== "string") throw new Error("That move is not allowed.");
  }
  for (const key of UID_LISTS[op.type] || []) {
    const list = op[key];
    if (list != null && !(Array.isArray(list) && list.every((uid) => typeof uid === "string"))) throw new Error("You do not have that card.");
  }
}
function run2(s, op, ctx) {
  switch (op.type) {
    case "openPack": {
      if (!T.packs[op.pack]) throw new Error("There is no such pack.");
      if (!(s.packs[op.pack] > 0)) throw new Error("You have no pack of that kind.");
      s.packs[op.pack]--;
      const opened = openPack(op.pack, { seed: diceSeed(s, op), packNo: s.counters.pack++, serials: s.serials, given: op.serials || null, now: ctx.now, luck: luckPts(s, "pack") });
      s.serials = opened.serials;
      if (opened.pack) s.packs[opened.pack] = (s.packs[opened.pack] || 0) + 1;
      if (opened.bonus) s.packs[opened.bonus] = (s.packs[opened.bonus] || 0) + 1;
      return { cards: addCards(s, opened.cards, ctx.now), ...opened.pack ? { pack: opened.pack } : {}, ...opened.bonus ? { bonus: opened.bonus } : {}, ...opened.up ? { up: opened.up } : {} };
    }
    case "openAdvent": {
      const today2 = adventDay(ctx.dateKey);
      if (!today2) throw new Error("The advent calendar is not open today.");
      if (!isOpen(s, "advent")) throw new Error(`The advent calendar opens at level ${unlockLevel("advent")}.`);
      const day = op.day ?? today2.day;
      if (!Number.isInteger(day) || day < 1 || day > T.advent.days) throw new Error("The calendar has no such door.");
      if (day > today2.day) throw new Error("That door cannot be opened yet.");
      const opened = adventOpened(s, today2.year);
      if (opened.includes(day)) throw new Error("You have opened that door.");
      const pack = adventPack(s.seed, adventDate(today2.year, day));
      const got = s.advent.year === today2.year ? s.advent.got : {};
      s.advent = { year: today2.year, days: [...opened, day].sort((a, b) => a - b), got: { ...got, [day]: pack } };
      s.packs[pack] = (s.packs[pack] || 0) + 1;
      return { pack, day };
    }
    // The big present in front of the Christmas tree (js/game/present.js): Christmas Day to the 31st, once a year,
    // for every level: every pack the game has, T.present.each of each, to the chest.
    case "openPresent": {
      const d = presentDay(ctx.dateKey);
      if (!d || !d.day) throw new Error(`The present opens on ${T.present.day} December.`);
      if (presentOpened(s, d.year)) throw new Error("You have opened this year's present.");
      const packs = Object.fromEntries(presentPacks());
      for (const [id, n] of Object.entries(packs)) s.packs[id] = (s.packs[id] || 0) + n;
      s.present = d.year;
      return { packs };
    }
    // A pack bought at the Shop (js/game/shop.js): from its level, up to its limit this week, the day's deal for less.
    case "buyPack": {
      const pack = T.packs[op.pack];
      if (!pack || !SHOP_PACKS.includes(op.pack)) throw new Error("That pack is not for sale.");
      if (!shopOpen(s, op.pack)) throw new Error(`The Shop sells the ${pack.name} from level ${shopLevel(op.pack)}.`);
      if (shopLeft(s, op.pack, ctx.now) <= 0) throw new Error("You have bought all you may of that this week.");
      const price = shopPrice(s, op.pack, ctx.dateKey);
      if (s.coins < price) throw new Error(`You need ${price - s.coins} more coins.`);
      s.coins -= price;
      s.packs[op.pack] = (s.packs[op.pack] || 0) + 1;
      s.shop = shopAdd(s, op.pack, ctx.now);
      return { pack: op.pack, price, left: shopLeft(s, op.pack, ctx.now) };
    }
    case "setSquad": {
      noBattle(s);
      const { slot, role, uid = null } = op;
      if (!Number.isInteger(slot) || !s.squad[slot] || !Object.hasOwn(KIND, role)) throw new Error("There is no such squad slot.");
      if (uid != null) {
        const card = s.cards[uid];
        if (!card) throw new Error("You do not have that card.");
        if (CARDS[card.id].kind !== KIND[role]) throw new Error(`That slot takes ${KIND[role] === "equipment" ? "equipment" : "a " + KIND[role]}.`);
        if (awayUids(s).includes(uid)) throw new Error("That creature is out on an expedition.");
        for (const other of s.squad) if (other[role] === uid) other[role] = null;
      }
      s.squad[slot][role] = uid;
      return {};
    }
    case "autoSquad": {
      noBattle(s);
      s.squad = bestSquad(s);
      return {};
    }
    // The Forge: the cards a recipe needs are used up, the oldest of each design first, and the card
    // it makes is created. (Materials are in no squad and on no expedition, so nothing is left hanging.)
    case "craft": {
      const recipe = T.recipes[op.recipe];
      if (!recipe) throw new Error("There is no such recipe.");
      if (!isOpen(s, "forge")) throw new Error(`The Forge opens at level ${unlockLevel("forge")}.`);
      if (recipe.event && eventAt(ctx.now)?.season !== recipe.event) throw new Error("That recipe is for the event only.");
      const used = [];
      for (const [id, n] of Object.entries(recipe.needs)) {
        const have = isStack(id) ? heldOf(s, id) : Object.values(s.cards).filter((c) => c.id === id && !c.lock).length;
        if (have < n) throw new Error(`You need ${n === 1 ? "a" : n} ${CARDS[id].name}${isStack(id) ? "" : " (not locked)"} for that.`);
      }
      const coins = recipe.coins || 0;
      if (s.coins < coins) throw new Error(`You need ${coins - s.coins} more coins.`);
      s.coins -= coins;
      for (const [id, n] of Object.entries(recipe.needs)) {
        if (isStack(id)) {
          takeStack(s, id, n);
          used.push({ id, n });
          continue;
        }
        const cards2 = Object.values(s.cards).filter((c) => c.id === id && !c.lock).sort((a, b) => a.at - b.at || a.n - b.n).slice(0, n);
        for (const card of cards2) delete s.cards[uidOf(card)];
        used.push({ id, n, uids: cards2.map(uidOf) });
      }
      const rng = makeRng(hashSeed(diceSeed(s, op), "craft", s.counters.craft || 0));
      s.counters.craft = (s.counters.craft || 0) + 1;
      const giver = serialGiver(s.serials, op.serials || null);
      const made2 = mint(recipe.makes, rng, giver.next(countOf(recipe.makes)), ctx.now);
      s.serials = giver.counters;
      return { cards: addCards(s, [made2], ctx.now), used };
    }
    // An equipment or blessing goes up one + at the Forge, or tries to: it costs coins and a material of
    // its element whatever comes of it; it works by upgradeChance (more with a Forge Charm, which is
    // used up); a try that fails costs what was paid, and the item keeps its +.
    case "upgrade": {
      const at2 = op.at === "anvil" || op.at === "magic" ? op.at : "forge";
      if (at2 === "anvil" && !isOpen(s, "smithy")) throw new Error(`The blacksmith opens at level ${unlockLevel("smithy")}.`);
      if (at2 === "forge" && !isOpen(s, "forge")) throw new Error(`The Forge opens at level ${unlockLevel("forge")}.`);
      if (at2 === "magic" && !isOpen(s, "magic")) throw new Error(`The Magic shop opens at level ${unlockLevel("magic")}.`);
      const card = s.cards[op.uid];
      if (!card) throw new Error("You do not have that card.");
      const blessing2 = CARDS[card.id].kind === "blessing";
      if (blessing2 && at2 !== "magic") throw new Error("Blessings are upgraded at the Magic shop.");
      if (!blessing2 && at2 === "magic") throw new Error("The Magic shop upgrades blessings only.");
      const cost = upgradeCost(card);
      if (!cost) throw new Error(["equipment", "blessing"].includes(CARDS[card.id].kind) ? "It is at its highest already." : "Only equipment and blessings are upgraded.");
      if (s.coins < cost.coins) throw new Error(`You need ${cost.coins - s.coins} more coins.`);
      const mat = upgradeMaterial(s, cost.element, cost.material);
      if (!mat) throw new Error(cost.material ? `Not enough ${CARDS[cost.material].name}.` : cost.element === "any" ? "You need a material." : `You need a material of ${T.elementNames[cost.element].toLowerCase()}.`);
      const charm = op.charm === true;
      if (charm && !heldOf(s, T.upgrade.charm)) throw new Error("You have no Forge Charm.");
      s.coins -= cost.coins;
      takeStack(s, mat.id);
      if (charm) takeStack(s, T.upgrade.charm);
      const chance = Math.min(100, upgradeChance(cost.to, charm, at2, CARDS[card.id].rarity) + luckPts(s, "upgrade"));
      const rng = makeRng(hashSeed(diceSeed(s, op), "upgrade", s.counters.upgrade));
      s.counters.upgrade += 1;
      const from = upgradeOf(card);
      const ok = rng.next() * 100 < chance;
      const two = ok && at2 === "anvil" && cost.to < T.upgrade.max && rng.next() * 100 < T.upgrade.twoPct;
      if (ok) card.u = cost.to + (two ? 1 : 0);
      return { ok, from, to: upgradeOf(card), chance, coins: cost.coins, material: mat.id, charm, at: at2, ...two ? { two: true } : {} };
    }
    // ---- fishing at the Lake (js/game/fishing.js). A cast hooks something (the save keeps it till the
    // reel); the reel says how many of the needle's taps hit: all of them land it. Casts come
    // T.fishing.castMs apart at least. The rod that fishes by itself lands a catch every rod's autoMs,
    // counted from when it was turned on (fishAutoOn) or last landed one; fishing by hand and by itself
    // do not go together: a cast puts the rod's own wait back to its start, and while a cast waits to
    // be reeled in the rod catches nothing; turning the rod on lets a cast that is out go.
    // The rod owned and the bait chosen (one used up a cast) make rarer fish likelier.
    // At the River (`water` 'river', from fishing level T.fishing.river.mastery) a cast is the same, with the
    // River's fish and finds; a float `at` [x, y] in the fish run (js/game/fishing.js inRun) adds the run's.
    case "fishCast": {
      const water2 = waterCheck(s, op.water);
      const F5 = T.fishing;
      if (ctx.now - s.fishing.lastCast < F5.castMs) throw new Error("Wait a moment before casting again.");
      const bait = baitOf(s);
      if (bait && --s.fishing.bait[bait] <= 0) {
        delete s.fishing.bait[bait];
        s.fishing.use = null;
      }
      const no = s.fishing.casts;
      const run3 = water2 === "river" && inRun(s, op.at, ctx.now);
      const c = rollCatch(s.seed, no, masteryLevel(s.fishing.xp), false, rodOf(s).rare * (bait ? F5.bait[bait].rare : 1) * pearl(s), bait && F5.bait[bait].big || 1, { water: water2, run: run3, rod: s.fishing.rod, parts: s.river?.parts, night: nightLife(ctx.now) });
      s.fishing.casts = no + 1;
      s.fishing.lastCast = ctx.now;
      s.fishing.lastAuto = ctx.now;
      s.fishing.pending = { no, at: ctx.now, catch: c, water: water2 };
      return { no, rarity: c.rarity, bait, run: run3 };
    }
    case "fishReel": {
      const p = s.fishing.pending;
      if (!p) throw new Error("Cast first.");
      const hits = op.hits;
      if (!Number.isInteger(hits) || hits < 0 || hits > T.fishing.hits) throw new Error("That is not a reel.");
      s.fishing.pending = null;
      const late = ctx.now - p.at > T.fishing.maxReelMs;
      if (ctx.now - p.at < T.fishing.minReelMs) throw new Error("Too quick: wait for a bite.");
      if (late || hits < T.fishing.hits) return { caught: false, rarity: p.catch.rarity, ...p.catch.run ? { run: true } : {} };
      return landCatch(s, p.catch, { auto: false, given: op.serials || null, now: ctx.now, cast: p.no, day: ctx.dateKey, times: xpTimes(s, p.catch, ctx.now) });
    }
    case "fishAutoOn": {
      s.fishing.autoWater = waterCheck(s, op.water);
      const out = s.fishing.pending?.at;
      s.fishing.lastAuto = out != null ? Math.min(ctx.now, Math.max(out, ctx.now - autoMsOf(s, ctx.now))) : ctx.now;
      s.fishing.pending = null;
      return { at: ctx.now + autoMsOf(s, ctx.now) };
    }
    case "fishAuto": {
      waterCheck(s, s.fishing.autoWater);
      if (s.fishing.pending && ctx.now - s.fishing.pending.at <= T.fishing.maxReelMs) throw new Error("Reel in the cast first.");
      if (ctx.now - s.fishing.lastAuto < autoMsOf(s, ctx.now)) throw new Error("The rod is still waiting for a bite.");
      const no = s.fishing.casts;
      const c = autoCatch(s, ctx.now);
      s.fishing.casts = no + 1;
      s.fishing.lastAuto = ctx.now;
      return { ...landCatch(s, c, { auto: true, given: op.serials || null, now: ctx.now, cast: no, day: ctx.dateKey, times: xpTimes(s, null, ctx.now) }), auto: true };
    }
    // The fishing shop: a better rod (the mastery it needs, its price; never a worse one than owned),
    // bait (`n` of a kind), and which bait the next casts use (null: none).
    case "buyRod": {
      if (op.water != null) waterCheck(s, op.water);
      const rod = T.fishing.rods[op.rod];
      if (!rod || !isOpen(s, "lake")) throw new Error("There is no such rod.");
      if (rod.built) throw new Error(`The ${rod.name} is not sold: it is built at the River's mill.`);
      if (ROD_IDS.indexOf(op.rod) <= ROD_IDS.indexOf(rodOf(s).id)) throw new Error("You have that rod or a better one.");
      if (masteryLevel(s.fishing.xp) < rod.mastery) throw new Error(`${rod.name}: fishing level ${rod.mastery} first.`);
      if (s.coins < rod.price) throw new Error(`You need ${rod.price - s.coins} more coins.`);
      s.coins -= rod.price;
      s.fishing.rod = op.rod;
      return { rod: op.rod, coins: rod.price };
    }
    case "buyBait": {
      if (op.water != null) waterCheck(s, op.water);
      const bait = Object.hasOwn(T.fishing.bait, op.bait) ? T.fishing.bait[op.bait] : null;
      const n = op.n ?? 1;
      if (!bait || !isOpen(s, "lake") || bait.sold === false) throw new Error("There is no such bait.");
      if (!Number.isInteger(n) || n < 1 || n > 100) throw new Error("That is not a number of bait.");
      if (!baitOpen(s, op.bait)) throw new Error(`${bait.name} is sold from fishing level ${bait.mastery}.`);
      if (s.coins < bait.price * n) throw new Error(`You need ${bait.price * n - s.coins} more coins.`);
      s.coins -= bait.price * n;
      s.fishing.bait[op.bait] = (s.fishing.bait[op.bait] || 0) + n;
      if (!baitOf(s)) s.fishing.use = op.bait;
      return { bait: op.bait, n, coins: bait.price * n };
    }
    // (made by the server only, at a day's change, for a player among the first three (`place`) on a tab of
    // the fishing leaderboard)
    case "boardPrize": {
      const place = op.place || 1;
      const key = `${op.day}/${op.board}`;
      if (!T.fishing.board.prizes[place - 1] || !["best", "most", "mastery"].includes(op.board)) throw new Error("There is no such leaderboard.");
      const prize = prizeFor("daily", `fishing.${op.board}`, String(op.day || ""), place, ofPlayers(op.of), T.fishing.board.prizes[place - 1]);
      if (s.fishing.won.includes(key)) return { board: op.board, again: true };
      s.fishing.won = [...s.fishing.won, key].slice(-PRIZES_KEPT);
      if (place === 1) s.fishing.first = true;
      s.letters = keepLetters([...s.letters || [], { at: ctx.now, kind: "boardWon", board: op.board, day: String(op.day || ""), place, packs: prize.packs || {}, coins: prize.coins || 0, read: false, held: true }]);
      return { board: op.board, place, ...prize };
    }
    // (made by the server only, when a week starts, for a player among the first three (`place`) of the Deep's
    // week before (`week`): its prize, by letter, and the badges)
    case "deepPrize": {
      const week = String(op.week || "");
      if (!T.deep.prizes[op.place - 1] || !/^\d{4}-\d{2}-\d{2}$/.test(week)) throw new Error("There is no such prize.");
      const prize = prizeFor("weekly", "deep", week, op.place, ofPlayers(op.of), T.deep.prizes[op.place - 1]);
      if (s.deep.won.includes(week)) return { week, again: true };
      s.deep = { ...s.deep, won: [...s.deep.won, week].slice(-PRIZES_KEPT), podium: true, first: s.deep.first || op.place === 1 };
      s.letters = keepLetters([...s.letters || [], { at: ctx.now, kind: "deepWon", week, place: op.place, packs: prize.packs || {}, dust: prize.dust || 0, coins: 0, read: false, held: true }]);
      return { week, place: op.place, ...prize };
    }
    // A place on a tab of the casino's leaderboard when the day changed (`place` 1..3): its prize, by letter.
    case "casinoPrize": {
      const key = `${op.day}/${op.board}`;
      if (!T.casino.board.prizes[op.place - 1] || !["win", "net", "bet"].includes(op.board)) throw new Error("There is no such leaderboard.");
      const prize = prizeFor("daily", `casino.${op.board}`, String(op.day || ""), op.place, ofPlayers(op.of), T.casino.board.prizes[op.place - 1]);
      if (s.casino.won.includes(key)) return { board: op.board, again: true };
      s.casino.won = [...s.casino.won, key].slice(-PRIZES_KEPT);
      if (op.place === 1) s.casino.first = true;
      s.letters = keepLetters([...s.letters || [], { at: ctx.now, kind: "casinoWon", board: op.board, day: String(op.day || ""), place: op.place, packs: prize.packs || {}, chips: prize.chips || 0, coins: 0, read: false, held: true }]);
      return { board: op.board, place: op.place, ...prize };
    }
    // (made by the server only, at a day's change, for a player among the first three (`place`) on a tab of the mine's
    // leaderboard, the blocks or the Mining XP, of the day before: its prize, by letter)
    case "minePrize": {
      const key = `${op.day}/${op.board}`;
      if (!T.mining.board.prizes[op.place - 1] || !["blocks", "level"].includes(op.board)) throw new Error("There is no such leaderboard.");
      const prize = prizeFor("daily", `mine.${op.board}`, String(op.day || ""), op.place, ofPlayers(op.of), T.mining.board.prizes[op.place - 1]);
      if (s.mining.won.includes(key)) return { board: op.board, again: true };
      s.mining.won = [...s.mining.won, key].slice(-PRIZES_KEPT);
      s.letters = keepLetters([...s.letters || [], { at: ctx.now, kind: "mineWon", board: op.board, day: String(op.day || ""), place: op.place, packs: prize.packs || {}, coins: prize.coins || 0, read: false, held: true }]);
      return { board: op.board, place: op.place, ...prize };
    }
    // ---- the Market (js/game/trade.js). Each move is first only checked (asked without the server's part);
    // the server then does what touches others, and the move is made with what it says.
    //
    // The Auction House. Putting a card up (`uid`): for `price` to buy it now, or (`auction`) with `price` the
    // starting bid, for `hours`. The server gives the listing (`listing` { id, ends }) once it is kept.
    case "tradeList": {
      tradeOpen(s, op);
      const why = cantList(s, op.uid, new Set(teamUids(s)), ctx.now);
      if (why) throw new Error(why);
      const card = s.cards[op.uid];
      if (!askOk(op.price)) throw new Error(`A price is a whole number of coins, from ${T.trade.least} to ${T.trade.top.toLocaleString("en")}.`);
      if (op.auction && !hoursOk(op.hours)) throw new Error(`An auction lasts ${T.trade.auction.hours.join(", ")} hours.`);
      if (!op.listing) return { card, price: op.price, check: true };
      delete s.cards[op.uid];
      s.trade.open = [...s.trade.open, { id: op.listing.id, card, price: op.price, ends: op.listing.ends, ...op.auction ? { auction: true } : {} }];
      return { id: op.listing.id, price: op.price, ends: op.listing.ends };
    }
    // Taking a card back (`id`): the server says it was still up, with no bid on it (`back`).
    case "tradeCancel": {
      const l = s.trade.open.find((x) => x.id === op.id);
      if (!l) throw new Error("That card is not up at the Market.");
      if (!op.back) return { check: true };
      s.trade.open = s.trade.open.filter((x) => x !== l);
      s.cards[uidOf(l.card)] = l.card;
      return { id: l.id, uid: uidOf(l.card) };
    }
    // Buying a card now (`id`): the server gives the listing it marked bought (`listing` { id, card, price });
    // asked without one, the move is only checked against `price`.
    case "tradeBuy": {
      tradeOpen(s, op);
      const l = op.listing;
      const price = l ? l.price : op.price;
      if (!Number.isSafeInteger(price) || price < 1) throw new Error("There is no such card at the Market.");
      if (s.coins < price) throw new Error(`That costs ${price} coins.`);
      if (!l) return { check: true };
      if (s.cards[uidOf(l.card)]) throw new Error("That card number is already in your collection.");
      s.coins -= price;
      const [got] = addCards(s, [arrived(l.card, ctx.now)], ctx.now);
      return { uid: got.uid, isNew: got.isNew, price };
    }
    // A bid of `amount` in an auction (`id`): the coins are held from now (`bid`: the server took it). An
    // outbid player gets them back; the winner gets the card when the auction is over (marketGot).
    case "tradeBid": {
      tradeOpen(s, op);
      if ((s.trade.dead || []).includes(op.id)) throw new Error("Your old game had a part in that auction. Bid on another card.");
      if (!priceOk(op.amount)) throw new Error("A bid is a whole number of coins.");
      if (s.coins < op.amount) throw new Error(`You have ${s.coins} coins: not enough for a bid of ${op.amount}.`);
      if (!op.bid) return { check: true };
      s.coins -= op.amount;
      return { id: op.id, amount: op.amount, ends: op.bid.ends };
    }
    // The Bazaar. Selling now: `qty` of `item` (a fish or material) to the best buy orders, none for less than
    // `least` each. The server gives what each went for (`fills`: [price]); the rest stay.
    case "bazaarSell": {
      tradeOpen(s, op);
      const qty = bazaarQty(s, op.item, op.qty);
      if (!priceOk(op.least)) throw new Error("A price is a whole number of coins.");
      if (!op.fills) return { check: true, n: qty };
      const sold = Math.min(qty, op.fills.length);
      takeStack(s, op.item, sold);
      const coins = op.fills.reduce((a, b) => a + afterFee(b), 0);
      s.coins += coins;
      return { sold, coins };
    }
    // Buying now: up to `qty` of `item` from the cheapest sell offers, none for more than `most` each. The
    // server gives how many and what they cost (`got` { count, spent }).
    case "bazaarBuy": {
      tradeOpen(s, op);
      bazaarItem(op.item);
      if (!qtyOk(op.qty)) throw new Error(`From 1 to ${T.trade.bazaar.most} at once.`);
      if (!priceOk(op.most)) throw new Error("A price is a whole number of coins.");
      if (s.coins < 1) throw new Error("You have no coins.");
      if (!op.got) return { check: true };
      if (op.got.spent > s.coins) throw new Error("Not enough coins.");
      s.coins -= op.got.spent;
      const n = countIn(op.got);
      addStack(s, op.item, n, ctx.now);
      return { bought: n, spent: op.got.spent };
    }
    // An order that waits: `side` buy or sell, `qty` of `item` at `price` each (a buy's coins are held, a
    // sell's fish or materials). It first meets the other side where prices cross; the server gives the order
    // kept (`placed` { id, fills: [{ price }], left }). A buy filled for less than its price gets the difference
    // back at once.
    case "bazaarOrder": {
      tradeOpen(s, op);
      bazaarItem(op.item);
      if (!askOk(op.price)) throw new Error(`A price is a whole number of coins, from ${T.trade.least} to ${T.trade.top.toLocaleString("en")}.`);
      if (op.side === "buy") {
        if (!qtyOk(op.qty)) throw new Error(`From 1 to ${T.trade.bazaar.most} at once.`);
        if (s.coins < op.price * op.qty) throw new Error(`That needs ${op.price * op.qty} coins.`);
        if (!op.placed) return { check: true };
        const fills = op.placed.fills;
        s.coins -= fills.reduce((a, f) => a + f.price, 0) + op.price * op.placed.left;
        addStack(s, op.item, fills.length, ctx.now);
        return { id: op.placed.id, filled: fills.length, left: op.placed.left };
      }
      if (op.side !== "sell") throw new Error("An order buys or sells.");
      const qty = bazaarQty(s, op.item, op.qty);
      if (!op.placed) return { check: true, n: qty };
      takeStack(s, op.item, qty);
      const coins = op.placed.fills.reduce((a, f) => a + afterFee(f.price), 0);
      s.coins += coins;
      return { id: op.placed.id, filled: op.placed.fills.length, left: op.placed.left, coins };
    }
    // Cancelling an order (`id`): what it still held comes back (`back` { coins, item, count }; an order from
    // before counts held whole cards: `cards`).
    case "bazaarCancel": {
      tradeOpen(s, op);
      if (!op.back) return { check: true };
      s.coins += op.back.coins || 0;
      const item = op.back.item || op.back.cards?.[0]?.id;
      const n = isStack(item) ? countIn(op.back) : 0;
      if (n) s.stacks[item] = heldOf(s, item) + n;
      return { coins: op.back.coins || 0, cards: n };
    }
    // ---- the post box (js/game/trade.js): gifts and swaps with a friend. Each move is first only checked; the
    // server then does its part (server/play.js), and the move is made with what it says.
    //
    // An offer to a friend (`to`: their handle; the server finds them): `give`, what the player lays down (it leaves
    // the save at once, held by the server), and `ask`, what of the friend's they would like (nothing: a gift).
    // The server gives the offer it keeps (`placed` { id }).
    case "swapOffer": {
      swapOpen(s, op);
      const give = swapSide(op.give);
      const ask = swapSide(op.ask);
      if (swapEmpty(give)) throw new Error("Lay down something to give.");
      if (typeof op.to !== "string" || !op.to) throw new Error("Pick a friend first.");
      const why = cantSwap(s, give, new Set(teamUids(s)), ctx.now);
      if (why) throw new Error(why);
      const cards2 = give.cards.map((uid) => s.cards[uid]);
      if (!op.placed) return { check: true, give: { cards: cards2, stacks: give.stacks }, ask, gift: swapEmpty(ask) };
      const id = swapId(op.placed.id);
      for (const uid of give.cards) delete s.cards[uid];
      for (const [item, n] of Object.entries(give.stacks)) takeStack(s, item, n);
      const w = swapIn(s);
      w.sent = [...w.sent.filter((x) => x !== id), id].slice(-T.swap.keep);
      return { id, gift: swapEmpty(ask), n: swapCount(give) };
    }
    // Accepting an offer a friend sent (`id`). The server gives it (`offer` { id, give: { cards: [card], stacks },
    // ask: { cards: [card], stacks } }) and, once it took it for this player, `settled` { heart }: the friend's
    // things come in, and what they asked for goes (to them, by the server). A heart: the first gift of the day
    // between the two.
    case "swapAccept": {
      swapOpen(s, op);
      const o = op.offer;
      if (!o || typeof o !== "object" || swapId(o.id) !== op.id) throw new Error("There is no such offer.");
      const w = swapIn(s);
      if (w.took.includes(o.id)) throw new Error("You took that offer already.");
      const asked = (Array.isArray(o.ask?.cards) ? o.ask.cards : []).filter((c) => c && CARDS[c.id]);
      const ask = swapSide({ cards: asked.map(uidOf), stacks: o.ask?.stacks || {} });
      const why = cantSwap(s, ask, new Set(teamUids(s)), ctx.now);
      if (why) throw new Error(why === "You do not have that card." ? "You no longer have a card it asks for." : why);
      const gave = (Array.isArray(o.give?.cards) ? o.give.cards : []).filter((c) => c && CARDS[c.id] && !isStack(c.id) && Number.isSafeInteger(c.n));
      const stacks = swapSide({ stacks: o.give?.stacks || {} }).stacks;
      if (gave.some((c) => s.cards[uidOf(c)])) throw new Error("That card number is already in your collection.");
      if (!op.settled) return { check: true, ask: { cards: ask.cards.map((uid) => s.cards[uid]), stacks: ask.stacks } };
      for (const uid of ask.cards) delete s.cards[uid];
      for (const [item, n] of Object.entries(ask.stacks)) takeStack(s, item, n);
      const got = addCards(s, gave.map((c) => arrived(structuredClone(c), ctx.now)), ctx.now);
      for (const [item, n] of Object.entries(stacks)) addStack(s, item, n, ctx.now);
      w.took = [...w.took.filter((x) => x !== o.id), o.id].slice(-T.swap.keep);
      if (op.settled.heart) w.hearts++;
      return { id: o.id, cards: got.map((c) => c.uid), stacks, gave: swapCount(ask), heart: !!op.settled.heart };
    }
    // Taking back an offer sent (`id`), or declining one that came: the server marks it (`done`), and what it held
    // goes back to its sender (the Market's way: marketGot).
    case "swapCancel":
    case "swapDecline": {
      swapId(op.id);
      return op.done ? { id: op.id } : { check: true };
    }
    // What the Market kept for this player while they were away (never a move of the page's): `rows`
    // [{ id, coins, cards, what, item, n, count, listing, back }]: coins for what sold, cards bought or won or
    // come back, coins of a bid outdone. All of it at once, each row once (its id kept), with one letter.
    case "marketGot": {
      const seen = new Set(s.trade.got);
      const dead = new Set(s.trade.dead || []);
      const deadRow = (r) => {
        const of = r.listing || r.bidOf;
        return !!of && dead.has(of);
      };
      const gone = (op.rows || []).filter((r) => !seen.has(r.id) && deadRow(r));
      if (gone.length) s.trade.got = [...s.trade.got, ...gone.map((r) => r.id)].slice(-T.trade.keepGot);
      const rows = (op.rows || []).filter((r) => !seen.has(r.id) && !deadRow(r));
      if (!rows.length) return { again: true };
      const lines = [];
      const swaps = [];
      let coins = 0;
      for (const r of rows) {
        if (r.listing) s.trade.open = s.trade.open.filter((x) => x.id !== r.listing);
        coins += r.coins || 0;
        const all = (r.cards || []).filter((c) => c && CARDS[c.id]);
        const cards2 = all.filter((c) => !isStack(c.id) && !s.cards[uidOf(c)]);
        const stacked = all.filter((c) => isStack(c.id)).flatMap((c) => Array(Number.isSafeInteger(c.count) && c.count > 1 ? Math.min(c.count, T.swap.stackMost) : 1).fill(c.id));
        if (r.what === "heart") swapIn(s).hearts++;
        if (SWAP_ROWS.has(r.what)) {
          if (r.back) for (const c of cards2) s.cards[uidOf(c)] = c;
          else addCards(s, cards2.map((c) => arrived(c, ctx.now)), ctx.now);
          if (r.back) for (const id of stacked) s.stacks[id] = heldOf(s, id) + 1;
          else addCards(s, stacked.map((id) => ({ id })), ctx.now);
          const got = {};
          for (const c of all) got[c.id] = (got[c.id] || 0) + (isStack(c.id) ? Math.min(Math.max(1, c.count | 0), T.swap.stackMost) : 1);
          if (r.what !== "swapBack") swaps.push({ what: r.what, got: Object.entries(got).slice(0, 20) });
          continue;
        }
        if (!all.length && r.what === "bzBought" && isStack(r.item)) stacked.push(...Array(Math.min(countIn(r), 1e6)).fill(r.item));
        if (r.back) for (const c of cards2) s.cards[uidOf(c)] = c;
        else addCards(s, cards2.map((c) => arrived(c, ctx.now)), ctx.now);
        if (r.back) for (const id of stacked) s.stacks[id] = heldOf(s, id) + 1;
        else addCards(s, stacked.map((id) => ({ id })), ctx.now);
        const line2 = { what: r.what, item: r.item, n: r.n ?? null, count: r.count || cards2.length + stacked.length || 1, coins: r.coins || 0 };
        const same = line2.n === null && lines.find((x) => x.n === null && x.what === line2.what && x.item === line2.item);
        if (same) {
          same.count += line2.count;
          same.coins += line2.coins;
        } else lines.push(line2);
      }
      s.coins += coins;
      s.trade.got = [...s.trade.got, ...rows.map((r) => r.id)].slice(-T.trade.keepGot);
      if (lines.length) s.letters = keepLetters([...s.letters || [], { at: ctx.now, kind: "market", lines: lines.slice(0, 40), more: Math.max(0, lines.length - 40), coins, read: false }]);
      if (swaps.length) s.letters = keepLetters([...s.letters || [], { at: ctx.now, kind: "swap", lines: swaps.slice(0, 20), more: Math.max(0, swaps.length - 20), read: false }]);
      return { rows: rows.length, coins };
    }
    // ---- the River (js/game/river.js)
    // A rod of the mill's workshop (T.fishing.rods, `built`; `rod`, the Leaping Salmon Rod when it says none: a page from
    // before there were more): one of each of its parts, the rod it is made of (used up: it was the one in hand, the new
    // one is now), its fish and cards, and its price in coins (js/game/river.js rodBuild).
    case "buildRod": {
      if (!riverOpen(s)) throw new Error(`The River opens at fishing level ${T.fishing.river.mastery}.`);
      const id = op.rod ?? "leaping";
      const b = typeof id === "string" ? rodBuild(s, id) : null;
      if (!b) throw new Error("There is no such rod.");
      const rod = b.rod;
      if (b.why === "owned") throw new Error(rodOf(s).id === id ? `You have the ${rod.name}.` : `You have a better rod than the ${rod.name}.`);
      if (b.why === "level") throw new Error(`${rod.name}: fishing level ${rod.mastery} first.`);
      if (b.why === "from") throw new Error(`The ${rod.name} is made of the ${T.fishing.rods[rod.from].name}: build that first.`);
      if (b.why === "parts") throw new Error(`Still missing: ${b.missing.join(", ")} (fishing spots give them).`);
      if (b.why === "fish") throw new Error(`You need ${b.fish.need} ${RARITY[b.fish.rarity].name} fish for that.`);
      if (b.why === "needs") {
        const x = b.needs.find((y) => !y.ok);
        throw new Error(`You need ${x.need} ${CARDS[x.id].name} for that.`);
      }
      if (b.why === "coins") throw new Error(`You need ${rod.price - s.coins} more coins.`);
      s.coins -= rod.price;
      for (const { k } of b.parts) if (--s.river.parts[k] <= 0) delete s.river.parts[k];
      takeUse(s, b.use);
      s.fishing.rod = id;
      return { rod: id, coins: rod.price, ...rod.from ? { from: rod.from } : {}, used: b.use };
    }
    // The otters' rod (one for whichever otter works): a rod of the shop, at its price, a better one than theirs.
    case "buyOtterRod": {
      if (!riverOpen(s)) throw new Error(`The River opens at fishing level ${T.fishing.river.mastery}.`);
      const rod = Object.hasOwn(T.fishing.rods, op.rod) ? T.fishing.rods[op.rod] : null;
      if (!rod || rod.built) throw new Error("There is no such rod.");
      if (s.river.otterRod && ROD_IDS.indexOf(op.rod) <= ROD_IDS.indexOf(s.river.otterRod)) throw new Error("The otters have that rod or a better one.");
      if (masteryLevel(s.fishing.xp) < rod.mastery) throw new Error(`${rod.name}: fishing level ${rod.mastery} first.`);
      if (basketOf(s, ctx.now).n) throw new Error("Empty the otters' basket first.");
      if (s.coins < rod.price) throw new Error(`You need ${rod.price - s.coins} more coins.`);
      s.coins -= rod.price;
      s.river.otterRod = op.rod;
      if (s.river.work) s.river.work.since = ctx.now;
      return { rod: op.rod, coins: rod.price };
    }
    // An otter goes to work (another one stops), or the one at work stops: only with its basket empty.
    case "otterWork": {
      const otter = s.river.otters.find((x) => x.no === op.no);
      if (!otter) throw new Error("There is no such otter.");
      if (!s.river.otterRod) throw new Error("Buy the otters a rod at the mill first.");
      if (basketOf(s, ctx.now).n) throw new Error("Empty the otters' basket first.");
      s.river.work = { no: otter.no, since: ctx.now };
      return { no: otter.no, ...basketOf(s, ctx.now) };
    }
    case "otterStop": {
      if (!s.river.work) throw new Error("No otter is at work.");
      if (basketOf(s, ctx.now).n) throw new Error("Empty the otters' basket first.");
      s.river.work = null;
      return {};
    }
    // The basket by the otters' house emptied: what the otter caught (cards, packs), no fishing XP; full, it starts again now.
    case "otterBasket": {
      const o = workingOtter(s);
      if (!o) throw new Error("No otter is at work.");
      const b = basketOf(s, ctx.now);
      const got = basketCatches(s, ctx.now);
      if (!got.length) throw new Error("The basket is empty.");
      const cards2 = mintIds(s, got.filter((c) => c.kind === "card").map((c) => c.id), op.serials || null, ["otter-mint", s.river.made], ctx.now);
      const packs = {};
      for (const c of got) if (c.kind === "pack") {
        s.packs[c.pack] = (s.packs[c.pack] || 0) + 1;
        packs[c.pack] = (packs[c.pack] || 0) + 1;
      }
      for (const c of got) if (c.kind === "card") countCaught(s, c.id);
      const sets = got.filter((c) => c.kind === "card").map((c) => fishSet(s, c.id)).filter(Boolean);
      s.river.made += got.length;
      s.river.work.since = b.full ? ctx.now : o.since + got.length * o.every;
      return { n: got.length, cards: cards2, packs, sets };
    }
    // A message in a bottle, caught as it drifts by (one every T.fishing.river.bottle.everyMs at most).
    case "riverBottle": {
      if (!riverOpen(s)) throw new Error(`The River opens at fishing level ${T.fishing.river.mastery}.`);
      if (ctx.now < bottleNext(s)) throw new Error("No bottle has drifted by yet.");
      const b = bottleOf(s.seed, s.river.bottles);
      s.river.bottles += 1;
      s.river.bottleAt = ctx.now;
      const out = { note: NOTES[b.note] };
      if (b.pack) {
        s.packs[b.pack] = (s.packs[b.pack] || 0) + 1;
        out.pack = b.pack;
      }
      if (b.bait) {
        s.fishing.bait[b.bait[0]] = (s.fishing.bait[b.bait[0]] || 0) + b.bait[1];
        out.bait = b.bait;
      }
      if (b.coins) {
        s.coins += b.coins;
        out.coins = b.coins;
      }
      if (b.piece) {
        s.river.pieces += 1;
        out.piece = true;
        if (s.river.pieces >= T.fishing.river.map.pieces) {
          s.river.pieces -= T.fishing.river.map.pieces;
          s.river.maps += 1;
          out.map = true;
        }
      }
      out.pieces = s.river.pieces;
      return out;
    }
    // Digging where the Treasure Map marks (`spot`, one of js/data/river-spots.js digs): the Buried Chest.
    case "riverDig": {
      if (!riverOpen(s)) throw new Error(`The River opens at fishing level ${T.fishing.river.mastery}.`);
      if (!(s.river.maps > 0)) throw new Error("You have no Treasure Map.");
      if (op.spot !== digSpotOf(s)) throw new Error("Nothing is buried here. The map marks another place.");
      const c = chestOf(s.seed, s.river.dug);
      s.river.maps -= 1;
      s.river.dug += 1;
      s.coins += c.coins;
      for (const [pack, n] of Object.entries(c.packs)) s.packs[pack] = (s.packs[pack] || 0) + n;
      const cards2 = c.find ? mintIds(s, [c.find], op.serials || null, ["chest-mint", s.river.dug], ctx.now) : [];
      return { coins: c.coins, packs: c.packs, cards: cards2 };
    }
    // The old fisher's hut: the day's three fish brought, for coins, a River find and fishing XP (once a day).
    // The old fisher's request taken on for the day (a quest: shown on the screen till it is brought, then when to come back).
    // The old fisher's board (js/game/river.js fisherBoard; B37): three orders a day. A bring order is given from the
    // bag at once; a catch order is taken on first (its fish counted as they are caught: landCatch), then given. Each
    // pays coins, fishing XP, the player's XP and now and then a pack. One drawn again: the first a day free, then
    // T.fishing.river.board.reroll coins. `id`: the order's key, as the page saw it (a new day's board: refused).
    case "hutTake":
    case "hutGive":
    case "hutReroll": {
      if (!riverOpen(s)) throw new Error(`The River opens at fishing level ${T.fishing.river.mastery}.`);
      const b = fisherBoard(s, ctx.dateKey);
      const o = Number.isInteger(op.slot) ? fisherOrders(s, ctx.dateKey)[op.slot] : null;
      if (!o?.key) throw new Error("There is no such order.");
      if (op.id !== void 0 && op.id !== o.key) throw new Error("The orders have changed. Look at the board again.");
      if (o.done) throw new Error("The old fisher has that one already.");
      if (op.type === "hutReroll") {
        const cost = fisherRerollCost(s, ctx.dateKey);
        if (s.coins < cost) throw new Error(`You need ${cost - s.coins} more coins.`);
        s.coins -= cost;
        s.river.board = fisherRerolled(s, ctx.dateKey, op.slot);
        return { slot: op.slot, id: s.river.board.keys[op.slot], coins: cost };
      }
      const [fish2] = Object.keys(o.needs);
      if (op.type === "hutTake") {
        if (o.type !== "catch") throw new Error("That one is given from your bag: nothing to take on.");
        if (o.taken) throw new Error("You have taken that one on already.");
        s.river.board = { ...b, taken: b.taken.map((x, k) => x || k === op.slot) };
        return { slot: op.slot, id: o.key };
      }
      if (!fisherReady(s, o)) {
        if (o.type === "catch") throw new Error(o.taken ? `Catch ${catchNeed(o) - o.got} more ${CARDS[fish2].name}.` : "Take that one on first, then catch them.");
        throw new Error(`The old fisher wants ${Object.entries(o.needs).map(([id, n]) => `${n} ${CARDS[id].name}`).join(" and ")}.`);
      }
      if (o.type === "bring") for (const [id, n] of Object.entries(o.needs)) takeStack(s, id, n);
      s.river.board = { ...b, done: b.done.map((x, k) => x || k === op.slot) };
      s.coins += o.coins;
      if (o.pack) s.packs[o.pack] = (s.packs[o.pack] || 0) + 1;
      const ids = trackIds(s, o.xp);
      const m = gainMastery(s, o.xp, ctx.dateKey);
      const player = gainPlayerXp(s, orderPlayerXp(s));
      const cards2 = mintIds(s, ids, op.serials || null, ["hut-mint", ctx.dateKey, op.slot, b.rolls[op.slot]], ctx.now);
      return { slot: op.slot, id: o.key, coins: o.coins, pack: o.pack, cards: cards2, player, ...m };
    }
    // The beaver dam, tapped (every T.fishing.river.dam.everyMs): a Willow Twig, or a Beaver Tooth.
    case "damTap": {
      if (!riverOpen(s)) throw new Error(`The River opens at fishing level ${T.fishing.river.mastery}.`);
      if (ctx.now < damNext(s)) throw new Error("The beavers are busy. Come back a little later.");
      const id = damFind(s.seed, s.river.dams);
      const cards2 = mintIds(s, [id], op.serials || null, ["dam-mint", s.river.dams], ctx.now);
      s.river.dams += 1;
      s.river.damAt = ctx.now;
      return { cards: cards2 };
    }
    // The drying shed (T.fishing.river.shed): `n` lots of a wood dried at once into the next wood up, once the
    // shed has been upgraded far enough for it.
    case "dry": {
      if (!riverOpen(s)) throw new Error(`The River opens at fishing level ${T.fishing.river.mastery}.`);
      const S = T.fishing.river.shed;
      const d = Object.hasOwn(S.dry, op.wood) ? S.dry[op.wood] : null;
      if (!d) throw new Error("That does not dry into anything.");
      if (!shedKnows(s, op.wood)) throw new Error("The shed needs an upgrade for that.");
      const n = op.n ?? 1;
      if (!Number.isInteger(n) || n < 1 || n > S.most) throw new Error(`From 1 to ${S.most} at one go.`);
      const u = shedUse(s, op.wood, n);
      if (!u.ok) throw new Error(`It takes ${u.need} ${CARDS[shedFrom(op.wood)].name}.`);
      takeUse(s, u.use);
      const cards2 = mintIds(s, Array(n).fill(d.to), op.serials || null, ["shed-mint", s.river.dried], ctx.now);
      s.river.dried += n;
      return { cards: cards2 };
    }
    // An upgrade of the drying shed, for its cards (T.fishing.river.shed.ups): the next woods dry there.
    case "rackAdd": {
      if (!riverOpen(s)) throw new Error(`The River opens at fishing level ${T.fishing.river.mastery}.`);
      const nx = rackNext(s);
      if (!nx) throw new Error("The shed is upgraded all the way.");
      if (!nx.ok) throw new Error(`The upgrade takes ${nx.needs.map((x) => `${x.need} ${CARDS[x.id].name}`).join(", ")}.`);
      takeUse(s, nx.use);
      s.river.rackUp += 1;
      return { up: s.river.rackUp };
    }
    // What was left on a rack when drying stopped taking time (0.47.51): taken off, dry.
    case "shedTake": {
      if (!riverOpen(s)) throw new Error(`The River opens at fishing level ${T.fishing.river.mastery}.`);
      const r = Number.isInteger(op.rack) ? s.river.shed[op.rack] : null;
      if (!r) throw new Error("Nothing is drying there.");
      const cards2 = mintIds(s, [T.fishing.river.shed.dry[r.wood].to], op.serials || null, ["shed-mint", s.river.dried], ctx.now);
      s.river.shed.splice(op.rack, 1);
      s.river.dried += 1;
      return { cards: cards2 };
    }
    // Cooking `n` of a dish at the campfire (T.fishing.river.cook) at once: River fish and other cards in, the
    // dishes among the things to use (T.items); once the campfire has been upgraded far enough for it.
    case "cook": {
      if (!riverOpen(s)) throw new Error(`The River opens at fishing level ${T.fishing.river.mastery}.`);
      if (!Object.hasOwn(T.fishing.river.cook, op.dish)) throw new Error("There is no such dish.");
      if (!cookKnows(s, op.dish)) throw new Error("The campfire needs an upgrade for that.");
      const n = op.n ?? 1;
      if (!Number.isInteger(n) || n < 1 || n > T.fishing.river.cookMost) throw new Error(`From 1 to ${T.fishing.river.cookMost} at one go.`);
      const st = cookState(s, op.dish, n);
      if (!st.ok) throw new Error(`${T.items[op.dish].name} needs ${st.fish.need} ${st.fish.rarity} River fish${st.needs.map((x) => `, ${x.need} ${CARDS[x.id].name}`).join("")}.`);
      takeUse(s, st.use);
      s.items[op.dish] = (s.items[op.dish] || 0) + n;
      return { dish: op.dish, n, used: Object.values(st.use).reduce((a, k) => a + k, 0) };
    }
    // An upgrade of the campfire, for its cards (T.fishing.river.cookUps): the next dishes are cooked there.
    case "panAdd": {
      if (!riverOpen(s)) throw new Error(`The River opens at fishing level ${T.fishing.river.mastery}.`);
      const nx = panNext(s);
      if (!nx) throw new Error("The campfire is upgraded all the way.");
      if (!nx.ok) throw new Error(`The upgrade takes ${nx.needs.map((x) => `${x.need} ${CARDS[x.id].name}`).join(", ")}.`);
      takeUse(s, nx.use);
      s.river.panUp += 1;
      return { up: s.river.panUp };
    }
    // What was left on a pan when cooking stopped taking time (0.47.51): taken off, ready.
    case "cookTake": {
      if (!riverOpen(s)) throw new Error(`The River opens at fishing level ${T.fishing.river.mastery}.`);
      const p = Number.isInteger(op.pan) ? s.river.pans[op.pan] : null;
      if (!p) throw new Error("Nothing is cooking there.");
      s.items[p.dish] = (s.items[p.dish] || 0) + 1;
      s.river.pans.splice(op.pan, 1);
      return { dish: p.dish };
    }
    case "setBait": {
      if (op.bait != null && !(s.fishing.bait[op.bait] > 0)) throw new Error("You have none of that bait.");
      s.fishing.use = op.bait ?? null;
      return {};
    }
    // Cards the save is owed (what used to be counted and is a card now): the server gives them
    // as soon as it sees them, numbered like any other.
    case "payOwed": {
      const ids = owedList(s);
      if (!ids.length) return { cards: [] };
      const rng = makeRng(hashSeed(s.seed, "owed", s.counters.pack));
      const giver = serialGiver(s.serials, op.serials || null);
      const cards2 = ids.map((id) => mint(id, rng, giver.next(countOf(id)), ctx.now));
      s.serials = giver.counters;
      s.owed = {};
      return { cards: addCards(s, cards2, ctx.now) };
    }
    // Sells every fish of a design (`id`), or every fish held (no id), for their price.
    case "sellFish": {
      const ids = Object.keys(s.stacks).filter((id) => CARDS[id].kind === "fish" && (op.id == null || id === op.id));
      if (!ids.length) throw new Error("You have no fish to sell.");
      let coins = 0, n = 0;
      for (const id of ids) {
        const k = heldOf(s, id);
        coins += CARDS[id].price * k;
        n += k;
        takeStack(s, id, k);
      }
      coins = Math.floor(coins * (100 + treasurePct(s, "sellPct")) / 100);
      s.coins += coins;
      return { coins, n };
    }
    // Another team comes into use: the squad is put away as it is, and that team becomes the squad.
    // A card locked (`on`) or unlocked: a locked card cannot be fed, smelted, put up at the Market nor used at the Forge.
    case "lockCard": {
      const card = Object.hasOwn(s.cards, op.uid) ? s.cards[op.uid] : null;
      if (!card) throw new Error("You do not have that card.");
      if (op.on) card.lock = true;
      else delete card.lock;
      return { on: !!card.lock };
    }
    // An expedition loadout (`no`) set to these creatures (`cards`, maxCards at most; none: emptied).
    case "setLoadout": {
      if (!Number.isInteger(op.no) || op.no < 0 || op.no >= T.expedition.loadouts) throw new Error("There is no such loadout.");
      const cards2 = [...new Set(Array.isArray(op.cards) ? op.cards : [])];
      if (cards2.length > T.expedition.maxCards) throw new Error(`A loadout holds ${T.expedition.maxCards} creatures at most.`);
      for (const uid of cards2) {
        if (typeof uid !== "string" || !s.cards[uid]) throw new Error("You do not have that card.");
        if (CARDS[s.cards[uid].id].kind !== "creature") throw new Error("Only creatures go on expeditions.");
      }
      s.loadouts = s.loadouts.map((l, i) => i === op.no ? cards2 : l);
      return {};
    }
    case "rateArt": {
      if (!knowsCard(s, op.card)) throw new Error("You have not found that card.");
      if (![1, -1, 0].includes(op.vote)) throw new Error("That is not a vote.");
      const votes = { ...s.artVotes };
      if (op.vote) votes[op.card] = op.vote;
      else delete votes[op.card];
      s.artVotes = votes;
      return {};
    }
    case "setTeam": {
      noBattle(s);
      const to = op.team;
      if (!Number.isInteger(to) || to < 0 || to >= T.teams.count) throw new Error("There is no such team.");
      if (to === s.team) return {};
      const next = (s.teams[to] || emptySquad()).map((slot) => Object.fromEntries(Object.keys(KIND).map((role) => [role, s.cards[slot[role]] ? slot[role] : null])));
      const away = awayUids(s);
      const gone = next.map((slot) => slot.c).find((uid) => away.includes(uid));
      if (gone) throw new Error(`${CARDS[s.cards[gone].id].name} of that team is out on an expedition.`);
      s.teams[s.team] = s.squad.some((slot) => slot.c || slot.e || slot.b) ? s.squad : null;
      s.teams[to] = null;
      s.squad = next;
      s.team = to;
      return {};
    }
    case "feed": {
      noBattle(s);
      const target = s.cards[op.target];
      if (!target) throw new Error("You do not have that card.");
      if (!hasLevels(target)) throw new Error(CARDS[target.id].kind === "material" ? "That card has no levels to gain." : "Equipment and blessings are upgraded at the Forge.");
      if (isMaxLevel(target)) throw new Error("That creature is at its top level: feeding it gives nothing.");
      const fodder = [...new Set(op.fodder || [])];
      if (!fodder.length) throw new Error("Choose at least one card to feed.");
      const busy = new Set(squadUids(s));
      const kept2 = new Set(teamUids(s));
      const out = new Set(awayUids(s));
      let gain = 0;
      for (const uid of fodder) {
        if (uid === op.target) throw new Error("A card cannot be fed to itself.");
        if (!s.cards[uid]) throw new Error("You do not have that card.");
        if (busy.has(uid)) throw new Error("Cards in your squad cannot be fed. Take them out first.");
        if (kept2.has(uid)) throw new Error("Cards in one of your teams cannot be fed. Take them out first.");
        if (out.has(uid)) throw new Error("Cards on an expedition cannot be fed.");
        if (s.cards[uid].lock) throw new Error("A locked card cannot be fed. Unlock it first.");
        if (!hasStats(s.cards[uid])) throw new Error("Materials are kept for crafting.");
        gain += feedGain(s.cards[uid], s.progress.cleared);
      }
      for (const uid of fodder) delete s.cards[uid];
      const before2 = levelOf(target.xp);
      gain = gainXp(target, gain);
      const ix = s.index[target.id];
      if (ix) ix.best = Math.max(ix.best, valueOf(target));
      return { gain, before: before2, level: levelOf(target.xp) };
    }
    case "startBattle": {
      noBattle(s);
      const squad = squadUnits(s);
      let lent = null;
      if (op.gone && lendOf(s).take) s.lend = { ...lendOf(s), take: null };
      else if (op.helper != null && helperFights(s, op.mode)) {
        if (!helperOk(op.helper) || !isHandle(op.helper.to)) throw new Error("That helper cannot fight.");
        if (op.helper.to !== lendOf(s).take) throw new Error("That is not the helper you took.");
        squad[HELPER_SLOT] = withTreasures(helperUnit(op.helper, op.helper.name), s);
        lent = { to: op.helper.to, name: String(op.helper.name || "").slice(0, 40), id: op.helper.c.id };
      }
      for (let i = 0; i < squad.length; i++) squad[i] = furious(squad[i], s, ctx.now);
      if (!squad.some(Boolean)) throw new Error("Put a creature in your squad first.");
      let stage = null;
      let enemies2;
      if (op.mode === "trail") {
        stage = op.stage ?? s.progress.cleared + 1;
        if (!Number.isInteger(stage) || stage < 1 || stage > s.progress.cleared + 1) throw new Error("That stage is not open yet.");
        enemies2 = stageEnemies(stage);
      } else if (op.mode === "deep") {
        if (!isOpen(s, "deep")) throw new Error(`The Deep opens at level ${unlockLevel("deep")}.`);
        const week = weekKey(ctx.now);
        stage = deepNow(s, week).cleared + 1;
        enemies2 = deepEnemies(week, stage);
      } else if (op.mode === "daily") {
        if (!isOpen(s, "hunt")) throw new Error(`The Daily Hunt opens at level ${unlockLevel("hunt")}.`);
        if (s.daily.date === ctx.dateKey && s.daily.done) throw new Error("You already won today's hunt. Come back tomorrow.");
        enemies2 = dailyEnemies(s.seed, ctx.dateKey, s.progress.cleared);
      } else {
        throw new Error("There is no such battle.");
      }
      s.battle = {
        mode: op.mode,
        stage,
        date: ctx.dateKey ?? null,
        ...op.mode === "deep" ? { week: weekKey(ctx.now) } : {},
        seed: hashSeed(s.seed, "battle", s.counters.battle++),
        sides: [squad, enemies2],
        actions: [],
        ...lent ? { helper: lent } : {}
      };
      return op.gone ? { gone: true } : {};
    }
    case "battleAction": {
      if (!s.battle) throw new Error("There is no battle going on.");
      s.battle.actions.push({ type: op.action.type, target: op.action.target ?? null });
      const r = replay({ ...s.battle, enemy: autoAction });
      if (r.used !== s.battle.actions.length) throw new Error("The battle is already over.");
      return { over: r.state.winner != null };
    }
    case "finishBattle": {
      if (!s.battle) throw new Error("There is no battle going on.");
      const b = s.battle;
      const winner = replay({ ...b, enemy: autoAction }).state.winner;
      if (winner == null) throw new Error("The battle is not over yet.");
      s.battle = null;
      s.counters.fought = (s.counters.fought || 0) + 1;
      const won = winner === 0;
      const out = { won, mode: b.mode, stage: b.stage, firstClear: false, pack: null, count: 0, player: null };
      if (b.helper) out.helper = { ...b.helper };
      let reward = null;
      let pxp = won ? winXp.hand(b.mode === "trail" ? b.stage : s.progress.cleared + 1) : 0;
      if (won && b.mode === "trail" && b.stage === s.progress.cleared + 1) {
        s.progress.cleared = b.stage;
        out.firstClear = true;
        reward = stageReward(b.stage);
        pxp = winXp.newStage(b.stage);
      } else if (won && b.mode === "deep") {
        pxp = winXp.hand(s.progress.cleared + 1);
        if (b.week === weekKey(ctx.now) && b.stage === deepNow(s, b.week).cleared + 1) {
          s.deep = { ...s.deep, week: b.week, cleared: b.stage, at: ctx.now, ...b.stage > s.deep.best ? { best: b.stage, bestAt: ctx.now } : {} };
          out.dust = deepDust(b.stage);
          s.dust += out.dust;
          out.firstClear = true;
        }
      } else if (won && b.mode === "daily" && !(s.daily.date === b.date && s.daily.done)) {
        pxp = winXp.daily(s.progress.cleared + 1);
        s.daily = { date: b.date, done: true };
        reward = "daily";
      }
      out.player = gainPlayerXp(s, study(s, pxp, ctx.now));
      if (reward === "daily") reward = dailyBonus(s.seed, b.date, playerLevel(s)) || dailyReward(playerLevel(s));
      if (reward && reward.count > 0) {
        out.pack = reward.pack;
        out.count = reward.count;
        s.packs[reward.pack] = (s.packs[reward.pack] || 0) + reward.count;
        if (reward.extra) {
          out.extra = reward.extra;
          s.packs[reward.extra] = (s.packs[reward.extra] || 0) + 1;
        }
      }
      return out;
    }
    case "leaveBattle": {
      if (s.battle) s.counters.fought = (s.counters.fought || 0) + 1;
      s.battle = null;
      return {};
    }
    // ---- helpers lent to friends (js/game/lend.js)
    // The creature this player lends their friends (`uid`; null: none). It stays theirs, and fights for them as before.
    case "lendSet": {
      const l = lendOf(s);
      if (op.uid != null) {
        const card = s.cards[op.uid];
        if (!card || CARDS[card.id].kind !== "creature") throw new Error("Pick one of your creatures.");
        if (awayUids(s).includes(op.uid)) throw new Error("That creature is out on an expedition.");
      }
      s.lend = { ...l, uid: op.uid ?? null, lentAt: ctx.now };
      return {};
    }
    // A friend's helper taken into slot 3 for the Cave's fights (`to`: the friend's handle), or sent back (null). The
    // squad stays as it is: the Farm, the Deep and the rest go on with the player's own slot 3.
    case "lendTake": {
      noBattle(s);
      if (op.to != null && !isHandle(op.to)) throw new Error("There is no such helper.");
      s.lend = { ...lendOf(s), take: op.to ?? null };
      return {};
    }
    // (made by the server only: what this player's helper won for friends, as the database counts it: `total` wins of
    // all time, `wins` of them in the week `week`, with `by`, the friends' names. What was not paid yet is, on one letter
    // that keeps counting until it is claimed)
    case "lendPaid": {
      const l = lendOf(s);
      const total = Number.isSafeInteger(op.total) && op.total >= 0 ? op.total : l.paid;
      const n = Math.max(0, total - l.paid);
      const week = typeof op.week === "string" && /^\d{4}-\d{2}-\d{2}$/.test(op.week) ? op.week : l.week;
      s.lend = { ...l, paid: Math.max(l.paid, total), week, wins: Number.isSafeInteger(op.wins) && op.wins >= 0 ? op.wins : l.wins, lookAt: ctx.now };
      if (!n) return { n: 0, dust: 0 };
      const dust = n * T.lend.dust;
      const by = (Array.isArray(op.by) ? op.by : []).filter((x) => typeof x === "string" && x).map((x) => x.slice(0, 40));
      const id = CARDS[op.id]?.kind === "creature" ? op.id : s.cards[l.uid] ? s.cards[l.uid].id : null;
      const open = (s.letters || []).findIndex((x) => x.kind === "lendWon" && x.held);
      if (open < 0) s.letters = keepLetters([...s.letters || [], { at: ctx.now, kind: "lendWon", id, n, dust, by: [...new Set(by)].slice(-5), read: false, held: true }]);
      else {
        const x = s.letters[open];
        s.letters = s.letters.map((y, i) => i !== open ? y : { ...x, id: id || x.id, n: (x.n || 0) + n, dust: (x.dust || 0) + dust, by: [.../* @__PURE__ */ new Set([...x.by || [], ...by])].slice(-5), read: false });
      }
      return { n, dust };
    }
    // ---- the Giant (js/game/giant.js). A swing: only the server makes it. It looks which Giant stands and how much
    // health it has left, plays the swing (the same fight as here), adds what it took to the shared bar, and puts in
    // `hit`: { week (the Giant: the day it came), left (the health before), used (what was counted: no more than was
    // left), total (the bar's damage after it), hp (the Giant's whole health), fell (this swing felled it) }. The swing
    // counts for the day either way.
    case "giantHit": {
      const h = op.hit;
      const whole5 = (x) => Number.isSafeInteger(x) && x >= 0;
      giantCan(s, ctx, typeof h?.week === "string" ? h.week : null);
      if (!h || typeof h !== "object" || !WEEK2.test(h.week) || ![h.left, h.used, h.total, h.hp].every(whole5) || h.left < 1) throw new Error("Only the server can swing at the Giant.");
      const together = h.together === true;
      const boulder = Number.isSafeInteger(h.boulder) && h.boulder > 0 ? Math.min(h.boulder, boulderMost(h.hp)) : 0;
      const g = giantOf(s);
      const day = ctx.dateKey;
      const f = giantFight({ seed: giantSeed(s, op, h.week, day), squad: giantSquad(s, ctx.now, together), left: h.left });
      const used = Math.min(h.used, h.left);
      const done = g.done.includes(h.week) ? g.done.filter((w) => w !== h.week) : g.done;
      s.giant = { ...g, week: h.week, dealt: (g.week === h.week ? g.dealt : 0) + used, day, n: (g.day === day ? g.n : 0) + 1, lookAt: ctx.now, done };
      return {
        week: h.week,
        seed: f.seed,
        sides: f.sides,
        left: h.left,
        dealt: used,
        total: h.total,
        hp: h.hp,
        fell: !!h.fell,
        swings: swingsLeft(s, day),
        mine: s.giant.dealt,
        together,
        friend: together && typeof h.friend === "string" ? h.friend.slice(0, 40) : null,
        boulder
      };
    }
    // ---- the catapult in Giant's Hollow (js/game/giant.js): materials given into everybody's counts. Checked here first
    // (what is asked, held), then the server gives them to the standing Giant's catapult (`week`: that Giant, the
    // server's), each row up to what it still asks, and makes the move again with what it took (`used`): only that
    // leaves the save. Nothing is paid for it: built, it throws a boulder with every swing at that Giant.
    case "giantBuild": {
      noBattle(s);
      sceneCheck(s, "hollow");
      if (!featureOn("giant")) throw new Error("That is not open yet.");
      const week = String(op.week || "");
      if (!WEEK2.test(week)) throw new Error("The catapult cannot be reached now. Try again.");
      const asked = catapultGives(op.items);
      for (const [id, n] of Object.entries(asked)) if (heldOf(s, id) < n) throw new Error(`You have ${heldOf(s, id)} ${CARDS[id].name}.`);
      if (op.used === void 0) return { week, asked };
      const used = {};
      let pieces = 0;
      for (const [id, n] of Object.entries(op.used && typeof op.used === "object" ? op.used : {})) {
        if (!Object.hasOwn(asked, id) || !Number.isInteger(n) || n <= 0) continue;
        const k = Math.min(n, asked[id]);
        takeStack(s, id, k);
        used[id] = k;
        pieces += k;
      }
      if (!pieces) throw new Error("The catapult has all it needs of that.");
      return { week, used, pieces };
    }
    // (made by the server only, once for each Giant a save swung at: it fell (`fell`), and this save took `mine` of its
    // `hp`: its loot by that share, by letter; or, one of the weeks before, it escaped at its week's end and pays nothing.
    // `top`: this save dealt the most of its health (ties too): a relic is likelier (js/game/giantrelics.js). A relic
    // that drops is made here, numbered by the server's `serials`, and kept in the letter till it is claimed.)
    case "giantPrize": {
      const week = String(op.week || "");
      if (!WEEK2.test(week)) throw new Error("There is no such Giant.");
      const g = giantOf(s);
      if (g.done.includes(week)) return { week, again: true };
      const id = prizeRelic(s, op);
      s.giant = { ...g, done: [...g.done, week].slice(-PRIZES_KEPT) };
      if (!op.fell) return { week, escaped: true };
      const share = shareOf(Number(op.mine) || 0, Number(op.hp) || 0);
      const won = giantLoot(share);
      if (!won) return { week, share };
      const loot = giantPay(s, won);
      const relic = id ? relicCard(s, id, week, Array.isArray(op.serials) ? op.serials : null, ctx.now) : null;
      keepBadge(s, "giant");
      s.letters = keepLetters([...s.letters || [], { at: ctx.now, kind: "giantWon", week, share: Math.round(share * 1e3) / 1e3, packs: loot.packs, coins: loot.coins, dust: loot.dust, ...relic ? { relic } : {}, read: false, held: true }]);
      return { week, share, ...loot, ...relic ? { relic: { id: relic.id, n: relic.n } } : {} };
    }
    // ---- the Forest (js/game/forest.js)
    case "forestBuddy": {
      const card = s.cards[op.uid];
      if (!card || CARDS[card.id].kind !== "creature") throw new Error("Pick one of your creatures.");
      if (awayUids(s).includes(op.uid)) throw new Error("That creature is out on an expedition.");
      s.forest.buddy = op.uid;
      return {};
    }
    // A fight with a wild creature. Only the server can play it: it takes the creature for this
    // player first (it is shared), and says so with `taken`. Won or lost, the creature is gone.
    case "forestFight": {
      if (!isOpen(s, "forest")) throw new Error(`The Forest opens at level ${unlockLevel("forest")}.`);
      if (featureOn("grass")) throw new Error("No creature stands there now: they hide in the tall grass.");
      const wild2 = wildAt(op.spot, op.gen);
      if (!wild2) throw new Error("There is no such creature.");
      const unit = furious(buddyUnit(s, awayUids(s)), s, ctx.now);
      if (!unit) throw new Error("Bring a creature to the Forest first.");
      if (!op.taken) throw new Error("That creature is not there any more.");
      return forestPaid(s, wild2, unit, op, ctx, diceSeed(s, op));
    }
    // A creature that jumped out of the tall grass at the player (the page rolled it as they walked; the server
    // only allows one every T.forest.grass.gapMs). Only theirs: nothing shared is taken. Paid as one of a spot.
    case "forestGrass": {
      if (!isOpen(s, "forest")) throw new Error(`The Forest opens at level ${unlockLevel("forest")}.`);
      if (!featureOn("grass")) throw new Error("Nothing lives in the grass.");
      if (!Number.isInteger(op.ring) || !T.forest.rings[op.ring]) throw new Error("There is no such grass.");
      const unit = furious(buddyUnit(s, awayUids(s)), s, ctx.now);
      if (!unit) throw new Error("Bring a creature to the Forest first.");
      if (ctx.now - s.forest.grassAt < T.forest.grass.gapMs) throw new Error("Nothing stirs in the grass yet.");
      s.forest.grassAt = ctx.now;
      const dice2 = diceSeed(s, op);
      return forestPaid(s, grassWild(dice2, s.counters.forest, op.ring, nightLife(ctx.now), buddyLevel(s, awayUids(s))), unit, op, ctx, dice2);
    }
    // What a won boss fight gives one of its party, once. The server puts the party in `party` (the
    // units in the order they joined) after checking the player was one of them and the fight is on.
    case "forestClaim": {
      const boss = bossById(op.boss);
      if (!boss || !Number.isInteger(op.attempt) || !Array.isArray(op.party) || !op.party.length) throw new Error("There is no such boss fight.");
      const key = `${boss.id}.${op.attempt}`;
      if (s.forest.claimed.includes(key)) throw new Error("You already took what that fight gave.");
      if (!bossFight(boss, op.attempt, op.party).won) throw new Error("That fight was lost.");
      s.forest.claimed = [...s.forest.claimed, key].slice(-CLAIMS_KEPT);
      const loot = bossLoot({ save: s, boss, attempt: op.attempt, serials: s.serials, given: op.serials || null, now: ctx.now });
      s.serials = loot.serials;
      const coins = luck2(s, loot.coins, ctx.now);
      s.coins += coins;
      s.packs[loot.pack] = (s.packs[loot.pack] || 0) + 1;
      const ev = eventAt(Number.isFinite(op.start) ? op.start : ctx.now);
      return {
        pack: loot.pack,
        coins,
        cards: addCards(s, loot.cards, ctx.now),
        player: gainPlayerXp(s, study(s, winXp.daily(loot.stage), ctx.now)),
        xp: forestXp(s, loot.stage, T.forest.xpWins * 10, ctx.now, s.forest.fought),
        flakes: ev && eventAt(ctx.now)?.id === ev.id ? addFlakes(s, ev, ev.boss, ctx.now) : 0
      };
    }
    case "farm": {
      const stage = op.stage ?? s.farm.stage;
      if (op.on) {
        if (!Number.isInteger(stage) || stage < 1 || stage > s.progress.cleared) throw new Error("Auto can only replay stages you have already beaten.");
        if (!squadUnits(s).some(Boolean)) throw new Error("Put a creature in your squad first.");
      }
      if (stage !== s.farm.stage || !op.on) s.farm.creditMs = 0;
      if (stage !== s.farm.stage) {
        s.farm.wins = 0;
        s.farm.losses = 0;
      }
      s.farm.on = !!op.on;
      s.farm.stage = Math.max(0, Math.min(stage | 0, s.progress.cleared));
      return {};
    }
    case "tick": {
      const r = advanceClock(s.clock, op.wall, op.visible, !!op.exact);
      s.clock = r.clock;
      let done = { n: 0, wins: 0, xp: 0, coins: 0, fights: [], player: gainPlayerXp(s, 0) };
      const ms = r.openMs + r.awayMs;
      if (s.farm.on && ms > 0) {
        s.farm.creditMs += ms;
        done = farmRun(s, [op.wall - ms, op.wall]);
      }
      if (s.away) s.away = null;
      const ended = settleEvent(s, op.wall);
      return { openMs: r.openMs, awayMs: r.awayMs, coins: done.coins, fights: done.fights, fought: done.n, wins: done.wins, xp: done.xp, player: done.player, ended };
    }
    case "startExpedition": {
      if (!isOpen(s, "trips")) throw new Error(`Expeditions open at level ${unlockLevel("trips")}.`);
      const tier = tierOf(op.tier);
      if (!tier) throw new Error("There is no such expedition.");
      if (s.expeditions.length >= T.expedition.slots) throw new Error("All your expeditions are out. Wait for one to come back.");
      const cards2 = [...new Set(op.cards || [])];
      if (!cards2.length) throw new Error("Choose at least one creature to send.");
      if (cards2.length > T.expedition.maxCards) throw new Error(`An expedition takes ${T.expedition.maxCards} creatures at most.`);
      const squad = new Set(squadUids(s));
      const out = new Set(awayUids(s));
      for (const uid of cards2) {
        const card = s.cards[uid];
        if (!card) throw new Error("You do not have that card.");
        if (CARDS[card.id].kind !== "creature") throw new Error("Only creatures go on expeditions.");
        if (squad.has(uid)) throw new Error("Creatures in your squad cannot go. Take them out first.");
        if (out.has(uid)) throw new Error("That creature is already out on an expedition.");
      }
      s.expeditions.push({ no: s.counters.expedition++, tier: tier.id, start: ctx.now, cards: cards2 });
      return {};
    }
    case "claimExpedition": {
      const i = s.expeditions.findIndex((e2) => e2.no === op.no);
      if (i < 0) throw new Error("There is no such expedition.");
      const e = s.expeditions[i];
      if (ctx.now < returnsAt(e)) throw new Error("That expedition is not back yet.");
      s.expeditions.splice(i, 1);
      const held = e.cards.filter((uid) => s.cards[uid]).map((uid) => s.cards[uid]);
      const loot = expeditionLoot({ seed: diceSeed(s, op), no: e.no, tier: e.tier, elements: held.map((c) => CARDS[c.id].element), luck: held.map(luckOf), serials: s.serials, given: op.serials || null, now: ctx.now });
      s.serials = loot.serials;
      return { cards: addCards(s, loot.cards, ctx.now) };
    }
    // (the "While you were away" summary closed: a page from before 0.48.23 still sends it)
    case "dismissAway": {
      s.away = null;
      return {};
    }
    case "setting": {
      s.settings[op.key] = op.value;
      return {};
    }
    // the name and the cloak other players see: either or both may be given
    case "setProfile": {
      const { name, look: look2 } = profileOf(s);
      const next = { name, look: look2, ...s.profile?.fixed ? { fixed: true } : {} };
      if (op.name !== void 0) {
        if (next.fixed) throw new Error("Your name is already chosen. Write to us to change it.");
        next.name = cleanName(op.name);
        next.fixed = true;
      }
      if (op.look !== void 0) {
        if (!isLook(op.look)) throw new Error("There is no such look.");
        const parts = readLook(op.look);
        for (const part of SOLD_PARTS) if (!mayWear(s, part, parts[part])) throw new Error(`That ${{ hair: "hairstyle", hairc: "hair colour", boots: "pair of boots", face: "accessory", neck: "accessory", back: "accessory", jewel: "piece of jewellery" }[part] || part} is not yours yet.`);
        next.look = op.look;
      }
      if (op.hat !== void 0) {
        if (op.hat !== null && !Object.hasOwn(HAT_NAMES, op.hat ?? "")) throw new Error("There is no such hat.");
        if (op.hat !== null && needs(s, op.hat)) throw new Error(needsSay(op.hat));
        if (op.hat !== null && !mayWear(s, "hat", op.hat)) throw new Error("That hat is not yours yet.");
        s.hat = op.hat;
        if (op.name === void 0 && op.look === void 0) return {};
      }
      s.profile = next;
      return {};
    }
    // A badge worn by the name, for everybody to see (js/game/sheet.js BADGES; js/ui/badges.js): one the player has
    // (`badge`: its id), or none (null). It shows while they have it (sheet.js wornBadge).
    case "wearBadge": {
      if (op.badge === null) {
        delete s.badge;
        return { badge: null };
      }
      const b = BADGES.find((x) => x.id === op.badge);
      if (!b) throw new Error("There is no such badge.");
      if (!b.has(s)) throw new Error("That badge is not yours yet.");
      s.badge = b.id;
      return { badge: b.id };
    }
    // Hats, capes, tops, hairstyles, hair dyes, boots and accessories bought at the clothes shop (js/ui/clothes.js), for coins:
    // all of `items` or none, one of each kind at most, and only what is on its stands (js/game/stock.js), at what it costs
    // there. They are the player's for good (save.closet), and put on at once.
    case "clothesBuy": {
      if (!isOpen(s, "clothes")) throw new Error(`The clothes shop opens at level ${unlockLevel("clothes")}.`);
      const items = [...new Set(Array.isArray(op.items) ? op.items : [])];
      if (!items.length || !items.every((id) => typeof id === "string" && forSale(id))) throw new Error("The shop has no such thing.");
      if (new Set(items.map(kindOf)).size !== items.length) throw new Error("One of each at a time.");
      if (items.some((id) => s.closet.includes(id))) throw new Error("That is yours already.");
      const charges = items.map((id) => chargeAt(s, id, ctx.now));
      if (charges.includes(null)) throw new Error("That is not in the shop today.");
      const price = charges.reduce((sum, p) => sum + p, 0);
      if (s.coins < price) throw new Error(`You need ${price - s.coins} more coins.`);
      s.coins -= price;
      s.closet = [...s.closet, ...items];
      for (const id of items) {
        if (kindOf(id) === "hat") {
          s.hat = id;
          continue;
        }
        const { name, look: look2 } = profileOf(s);
        s.profile = { name, look: writeLook({ ...readLook(look2), [kindOf(id)]: id }), ...s.profile?.fixed ? { fixed: true } : {} };
      }
      return { items, price };
    }
    // A look kept at the clothes shop's mirror (js/ui/screens/wardrobe.js), to put on at once: in one of the player's
    // places for outfits (T.clothes.outfits: `free` of them, the others bought), of what is theirs to wear.
    case "outfitSave": {
      if (!isOpen(s, "clothes")) throw new Error(`The clothes shop opens at level ${unlockLevel("clothes")}.`);
      const slots = s.outfitSlots;
      if (!Number.isInteger(op.slot) || op.slot < 0 || op.slot >= slots) throw new Error("There is no such outfit.");
      if (!isLook(op.look)) throw new Error("There is no such look.");
      const parts = readLook(op.look);
      for (const part of SOLD_PARTS) if (!mayWear(s, part, parts[part])) throw new Error("Something in that look is not yours yet.");
      const hat = op.hat ?? null;
      if (hat !== null && (!Object.hasOwn(HAT_NAMES, hat) || !mayWear(s, "hat", hat))) throw new Error("That hat is not yours yet.");
      const kept2 = [...s.outfits];
      while (kept2.length < op.slot) kept2.push(null);
      kept2[op.slot] = { look: op.look, ...hat ? { hat } : {} };
      s.outfits = kept2;
      return { slot: op.slot };
    }
    case "outfitBuy": {
      if (!isOpen(s, "clothes")) throw new Error(`The clothes shop opens at level ${unlockLevel("clothes")}.`);
      const { most, price } = T.clothes.outfits;
      if (s.outfitSlots >= most) throw new Error(`${most} outfits are the most there can be.`);
      if (s.coins < price) throw new Error(`You need ${price - s.coins} more coins.`);
      s.coins -= price;
      s.outfitSlots += 1;
      return { slots: s.outfitSlots, price };
    }
    // ---- the blacksmith (js/game/smithy.js; js/ui/smithy.js)
    // An equipment's stats rolled again at the grindstone (as a new card's are: js/game/cards.js mint); its +, level and
    // number stay. What comes is what it has, better or worse.
    case "smithReroll": {
      if (!isOpen(s, "smithy")) throw new Error(`The blacksmith opens at level ${unlockLevel("smithy")}.`);
      const card = s.cards[op.uid];
      if (!card) throw new Error("You do not have that card.");
      const price = rerollPrice(card);
      if (!price) throw new Error("Only equipment is ground again.");
      if (isPerfect(card)) throw new Error("A perfect card is not ground again.");
      const st = payState(s, price);
      if (!st.ok) throw new Error(s.coins < price.coins ? `You need ${price.coins - s.coins} more coins.` : `It takes ${st.needs.map((n) => `${n.need} ${CARDS[n.id].name}`).join(" and ")}.`);
      const charms = op.charm === true ? statKeys(card.id).length : 0;
      if (charms && heldOf(s, T.upgrade.charm) < charms) throw new Error(`It takes ${charms} ${CARDS[T.upgrade.charm].name}${charms === 1 ? "" : "s"}.`);
      s.coins -= price.coins;
      for (const n of st.needs) takeStack(s, n.id, n.need);
      if (charms) takeStack(s, T.upgrade.charm, charms);
      const rng = makeRng(hashSeed(diceSeed(s, op), "reroll", s.counters.reroll || 0));
      s.counters.reroll = (s.counters.reroll || 0) + 1;
      const from = { ...card.q };
      const rolled = mint(card.id, rng, card.n, card.at, luckPts(s, "reroll")).q;
      card.q = charms ? Object.fromEntries(Object.entries(rolled).map(([key, q]) => [key, Math.max(q, from[key] ?? 0)])) : rolled;
      const ix = s.index[card.id];
      if (ix) ix.best = Math.max(ix.best, valueOf(card));
      return { uid: op.uid, from, to: { ...card.q }, coins: price.coins, ...charms ? { charms } : {} };
    }
    // An equipment smelted in the blacksmith's furnace: it is gone, and materials come out of it, drawn from
    // T.smithy.smelt's pool with its rarity's odds: one, and one more for each of the heat game's `hits` (the player
    // pumps the bellows while the needle is in the white heat: js/ui/smithy.js). One in use, or locked, is not smelted.
    // Several at once (`uids`, as many as T.smithy.smelt.most): one heat game for them all, its hits for each, and
    // each drawn as if smelted on its own (`all`: what each gave).
    case "smithSmelt": {
      noBattle(s);
      if (!isOpen(s, "smithy")) throw new Error(`The blacksmith opens at level ${unlockLevel("smithy")}.`);
      const uids = op.uids != null ? [...new Set(Array.isArray(op.uids) ? op.uids : [])] : [op.uid];
      if (!uids.length) throw new Error("Choose at least one equipment.");
      if (uids.length > T.smithy.smelt.most) throw new Error(`${T.smithy.smelt.most} at once at most.`);
      const busy = busyUids(s);
      for (const uid of uids) {
        const card = s.cards[uid];
        if (!card) throw new Error("You do not have that card.");
        if (CARDS[card.id].kind !== "equipment") throw new Error("Only equipment is smelted.");
        if (card.lock) throw new Error("A locked card cannot be smelted. Unlock it first.");
        if (busy.has(uid)) throw new Error("That is in a team or out on an expedition. Take it out first.");
      }
      const hits = op.hits ?? 0;
      if (!Number.isInteger(hits) || hits < 0 || hits > T.smithy.smelt.rounds) throw new Error("That is not a heat.");
      const all = uids.map((uid) => {
        const item = s.cards[uid].id;
        const rng = makeRng(hashSeed(diceSeed(s, op), "smelt", s.counters.smelt || 0));
        s.counters.smelt = (s.counters.smelt || 0) + 1;
        delete s.cards[uid];
        return { uid, item, got: rollSmelt(rng, CARDS[item].rarity, hits) };
      });
      const got = all.flatMap((x) => x.got);
      addCards(s, got.map((id) => ({ id })), ctx.now);
      return { uid: all[0].uid, item: all[0].item, hits, got, ...all.length > 1 ? { all } : {} };
    }
    // ---- the museum on the Plaza (js/game/museum.js; its numbers: js/data/tuning/museum.js)
    // One of a thing given for good (a card, a stack's one, an item), one at a time, for its reward, which the
    // dragon holds till it is claimed there (museumClaim): nothing comes at once. A numbered card given is the
    // plainest spare one (spareCopy): one locked, in a team, out or with stars is kept. (The Hall of Firsts is the
    // server's: server/play.js.)
    case "museumGive": {
      if (!isOpen(s, "museum")) throw new Error(`The museum opens at level ${unlockLevel("museum")}.`);
      const id = op.find;
      if (typeof id !== "string" || !wingOf(id)) throw new Error("The museum does not take that.");
      if (given(s, id)) throw new Error(`${thingName(id)} is in your museum already.`);
      if (isItem(id)) {
        if (!(s.items[id] > 0)) throw new Error(`You have no ${thingName(id)}.`);
        s.items[id] -= 1;
        if (!s.items[id]) delete s.items[id];
      } else if (isStack(id)) takeStack(s, id);
      else {
        noBattle(s);
        const card = op.uid != null ? typeof op.uid === "string" && Object.hasOwn(s.cards, op.uid) ? s.cards[op.uid] : null : spareCopy(s, id, busyUids(s));
        if (op.uid != null && (!card || card.id !== id)) throw new Error("That card is not yours.");
        if (!card || !isSpare(card, busyUids(s))) throw new Error(`No spare ${thingName(id)}: one that is locked, in a team, out on an expedition or with stars is kept.`);
        delete s.cards[uidOf(card)];
      }
      s.museum.given = [...s.museum.given, id];
      const r = giftPay(s.museum.given.length);
      const held = dragonHeld(s);
      s.museum.held = { coins: held.coins + r.coins, dust: held.dust + r.dust };
      return { find: id, coins: r.coins, dust: r.dust, held: { ...s.museum.held } };
    }
    // All the dragon holds for the player (every gift's pay since they last claimed), paid at once. (Not shut by
    // the museum's switch: what was earned is paid, as the casino's prizes and the Forest's loot are.)
    case "museumClaim": {
      if (!isOpen(s, "museum")) throw new Error(`The museum opens at level ${unlockLevel("museum")}.`);
      const held = dragonHeld(s);
      if (!(held.coins > 0 || held.dust > 0)) throw new Error("The dragon holds nothing for you yet.");
      s.coins += held.coins;
      s.dust += held.dust;
      s.museum.held = { coins: 0, dust: 0 };
      return { coins: held.coins, dust: held.dust };
    }
    // A visitor's find of the day (the same for everybody; `n`: which visitor): one given to them (not to the museum),
    // for coins and a little Stardust, paid at once (no longer held by the dragon: the owner, 2026-12-28). Each
    // visitor once a day.
    // A townsperson's job of the day done (js/game/folk.js): a request's things given (folkGive), or a quest's task
    // done enough times since the day began (folkClaim). A request pays the things and packs kept with the day's
    // board (what was shown all day: folkKept), a quest coins; either player XP and its gift (js/game/bonus.js).
    case "folkGive":
    case "folkClaim": {
      const p = person(op.who);
      if (!p) throw new Error("There is nobody of that name.");
      const where = folkAbout(op.who, ctx.now, (map) => sceneOpen(s, map));
      if (!where) throw new Error(`${p.name} has gone home for the night.`);
      sceneCheck(s, where);
      const day = ctx.dateKey, b = folkKept(s, day), job = folkJobs({ ...s, folk: b }, day)[op.who];
      if (!job || job.kind !== (op.type === "folkGive" ? "ask" : "quest")) throw new Error(`${p.name} has nothing for you today.`);
      if (b.done.includes(op.who)) throw new Error(`${p.name} thanks you again. Come back tomorrow!`);
      if (!jobReady(s, day, job)) {
        if (job.kind === "ask") throw new Error(`It takes ${job.n - heldOf(s, job.id)} more ${CARDS[job.id].name}.`);
        throw new Error(`${T.bingo.tasks[job.task].name}: ${questDone(s, day, job.task)} of ${job.n}.`);
      }
      if (job.kind === "ask") {
        takeStack(s, job.id, job.n);
        giveBonus(s, job.pay, ctx.now);
      }
      s.folk = { ...b, done: [...b.done, op.who] };
      s.coins += job.coins || 0;
      giveBonus(s, job.gift, ctx.now);
      const player = gainPlayerXp(s, job.xp);
      return { who: op.who, kind: job.kind, coins: job.coins || 0, ...job.pay ? { pay: job.pay } : {}, gift: job.gift, xp: job.xp, player };
    }
    case "museumWish": {
      if (!isOpen(s, "museum")) throw new Error(`The museum opens at level ${unlockLevel("museum")}.`);
      const wishes = wishesOf(ctx.dateKey);
      if (!Number.isInteger(op.n) || op.n < 0 || op.n >= wishes.length) throw new Error("There is no such visitor.");
      if (wishDone(s, ctx.dateKey, op.n)) throw new Error("This visitor has had a find from you today. Come back tomorrow.");
      const id = wishes[op.n];
      takeStack(s, id);
      const done = s.museum.wish.day === ctx.dateKey ? s.museum.wish.done : [];
      s.museum.wish = { day: ctx.dateKey, done: [...done, op.n] };
      const W = T.museum.wish;
      s.coins += W.coins;
      s.dust += W.dust;
      return { find: id, coins: W.coins, dust: W.dust };
    }
    // (made by the server only: the player was the first of everybody to give `find` (the Hall of Firsts). Its prize
    // comes by letter, one letter for all such gifts until it is claimed.)
    case "museumFirst": {
      const id = op.find;
      if (typeof id !== "string" || !wingOf(id) || !given(s, id)) throw new Error("The museum does not have that from you.");
      const firsts = s.museum.firsts || [];
      if (firsts.includes(id)) return { find: id, coins: 0, dust: 0, again: true };
      s.museum.firsts = [...firsts, id];
      const r = giftPay(s.museum.given.indexOf(id) + 1), coins = r.coins * T.museum.first, dust = r.dust * T.museum.first;
      const open = (s.letters || []).findIndex((l) => l.kind === "museumFirst" && l.held);
      if (open < 0) s.letters = keepLetters([...s.letters || [], { at: ctx.now, kind: "museumFirst", finds: [id], n: 1, coins, dust, read: false, held: true }]);
      else {
        const l = s.letters[open];
        s.letters = s.letters.map((x, i) => i !== open ? x : { ...l, finds: [...l.finds, id].slice(-T.museum.firstNames), n: l.n + 1, coins: l.coins + coins, dust: l.dust + dust, read: false });
      }
      return { find: id, coins, dust };
    }
    // ---- town projects at the Plaza's lot, or on the board in the town hall once it stands (js/game/town.js; its
    // numbers: js/data/tuning/town.js)
    // Materials given to the order of a project on the board (`project`: its key; none, from a page of before 0.48.48:
    // the first; js/game/town.js townPosted: each kept till its building is built). The counts are everybody's, the
    // server's (server/play.js): `used` ({ id: n }) is what they took (a row full takes no more), `pts` the player's points
    // in it after it. Without `used` it is only checked (the server's look before it asks the counts). Each piece pays at once.
    case "townGive": {
      sceneCheck(s, "plaza");
      if (!featureOn("town")) throw new Error("That is not open yet.");
      if (!isOpen(s, "town")) throw new Error(`Town projects open at level ${unlockLevel("town")}.`);
      const posted = townPosted(ctx.now);
      if (!posted.length) throw new Error("Every building in town is built. New ones are coming.");
      const week = op.project === void 0 ? posted[0] : op.project;
      if (!posted.includes(week)) throw new Error("The town does not need that now.");
      const order = townOrder(week);
      const asked = givesOf(order, op.items);
      for (const [id, n] of Object.entries(asked)) if (heldOf(s, id) < n) throw new Error(`You have ${heldOf(s, id)} ${CARDS[id].name}.`);
      if (op.used === void 0) return { week, asked };
      const used = {};
      let coins = 0, pieces = 0, pts = 0;
      for (const [id, n] of Object.entries(op.used && typeof op.used === "object" ? op.used : {})) {
        if (!Object.hasOwn(asked, id) || !Number.isInteger(n) || n <= 0) continue;
        const k = Math.min(n, asked[id]);
        takeStack(s, id, k);
        used[id] = k;
        coins += k * piecePay(id);
        pieces += k;
        pts += k * pointsOf(id);
      }
      if (!pieces) throw new Error("The town has all it needs of that.");
      s.coins += coins;
      const t = townOf(s), had = partFor(t, week), wk = weekKey(ctx.now);
      const part = { ...had, pts: Math.max(had.pts + pts, Number.isSafeInteger(op.pts) ? op.pts : 0), closed: false };
      s.town = { ...t, parts: { ...t.parts || {}, [week]: part }, wk, wkPts: weekPts(t, wk) + pts };
      return { week, used, coins, pieces, pts: part.pts };
    }
    // (made by the server only: server/play.js) The marks order `week` has reached (`reached`, by everybody's; `pts`: the
    // player's points in it): each one not paid yet pays them, once they gave T.town.least points, by letter (`letter`:
    // they were away) or at once (they gave the piece that reached it). `closed`: nothing more to look for while its
    // project is off the board (or it is an order of before); `settled`: its project is built, and this was the look after.
    case "townMarks": {
      if (!isTownKey(op.week)) return { week: op.week, paid: [] };
      const was = townOf(s), t = partOf(was, op.week);
      const pts = Number.isSafeInteger(op.pts) && op.pts >= 0 ? Math.max(op.pts, t.pts) : t.pts;
      const reached = Number.isInteger(op.reached) ? Math.min(Math.max(op.reached, 0), T.town.marks.length) : 0;
      const before2 = Number.isInteger(op.before) ? Math.min(Math.max(op.before, 0), T.town.marks.length) : 0;
      const from = Math.max(t.paid, before2);
      const due = pts >= T.town.least ? Math.max(reached, from) : from;
      const project = townOrder(op.week).project;
      const paid = [];
      for (let k = from; k < due; k++) {
        const m = T.town.marks[k];
        const prize = { coins: m.coins || 0, dust: m.dust || 0, packs: { ...m.packs || {} } };
        if (op.letter) s.letters = keepLetters([...s.letters || [], { at: ctx.now, kind: "townMark", board: m.id, week: op.week, project, ...prize, read: false, held: true }]);
        else {
          s.coins += prize.coins;
          s.dust += prize.dust;
          for (const [id, n] of Object.entries(prize.packs)) if (T.packs[id]) s.packs[id] = (s.packs[id] || 0) + n;
        }
        paid.push({ mark: m.id, ...prize });
      }
      const part = { pts, paid: due, at: ctx.now, closed: op.closed === true, ...op.settled === true || t.done ? { done: true } : {} };
      s.town = { ...was, parts: { ...was.parts || {}, [op.week]: part } };
      if (due >= T.town.marks.length) keepBadge(s, "town-gold");
      return { week: op.week, paid, letter: !!op.letter };
    }
    // (made by the server only: server/play.js) The town hall's bingo (js/game/bingo.js): the squares of `week` the
    // player did and told just now (`did`), and every square anybody did (`done`, the server's card): each line they
    // fill pays the player, once they did a square of the week, by letter (`letter`: filled by others while they were
    // away) or at once. `closed`: the week is over, and nothing more is looked for. (The week before: its `last`.)
    case "bingoLines": {
      const b = s.bingo;
      const old = !!b?.last && b.last.week === op.week;
      if (!b || b.week !== op.week && !old) return { week: op.week, did: [], paid: [] };
      const r = bingoPay(old ? b.last : b, { did: old ? [] : squaresOf(op.did), done: squaresOf(op.done), closed: op.closed === true || old });
      const paid = [];
      for (const line2 of r.due) {
        const prize = linePrize(line2);
        if (op.letter) s.letters = keepLetters([...s.letters || [], { at: ctx.now, kind: "bingoLine", board: lineBoard(line2), week: op.week, ...prize, read: false, held: true }]);
        else {
          s.coins += prize.coins;
          s.dust += prize.dust;
          for (const [id, n] of Object.entries(prize.packs)) if (T.packs[id]) s.packs[id] = (s.packs[id] || 0) + n;
        }
        paid.push({ line: line2, ...prize });
      }
      if (old) {
        const { last, ...rest } = b;
        s.bingo = rest;
      } else s.bingo = { ...r.part, at: ctx.now };
      return { week: op.week, did: old ? [] : squaresOf(op.did).filter((q) => !b.did.includes(q)), paid, letter: !!op.letter };
    }
    // ---- the Magic shop (js/game/magic.js; its numbers: js/data/tuning/magic.js)
    // Spare creatures turned into Stardust: they are gone. One in a team, out on an expedition, locked, or with
    // stars (the Stardust they cost would be lost) is kept.
    case "magicDust": {
      noBattle(s);
      if (!isOpen(s, "magic")) throw new Error(`The Magic shop opens at level ${unlockLevel("magic")}.`);
      const uids = [...new Set(Array.isArray(op.uids) ? op.uids : [])];
      if (!uids.length) throw new Error("Choose at least one creature.");
      if (uids.length > T.magic.dustMost) throw new Error(`${T.magic.dustMost} at once at most.`);
      const busy = busyUids(s);
      let dust = 0;
      for (const uid of uids) {
        const card = s.cards[uid];
        if (!card) throw new Error("You do not have that card.");
        if (CARDS[card.id].kind !== "creature") throw new Error("Only creatures turn into Stardust.");
        if (card.lock) throw new Error("A locked card is kept. Unlock it first.");
        if (busy.has(uid)) throw new Error("That is in a team or out on an expedition. Take it out first.");
        if (starsOf(card)) throw new Error("A creature with stars is kept.");
        dust += dustOf(card);
      }
      for (const uid of uids) delete s.cards[uid];
      s.dust += dust;
      s.counters.dusted = (s.counters.dusted || 0) + uids.length;
      return { dust, n: uids.length };
    }
    // A star for a creature: its level cap one higher, for Stardust and coins (starPrice), and every few stars a
    // copy of the same creature too (`copy`: its uid; a spare one, as for Stardust).
    case "magicStar": {
      noBattle(s);
      if (!isOpen(s, "magic")) throw new Error(`The Magic shop opens at level ${unlockLevel("magic")}.`);
      const card = s.cards[op.uid];
      if (!card) throw new Error("You do not have that card.");
      const price = starPrice(card);
      if (!price) throw new Error("Only creatures get stars.");
      if (s.dust < price.dust) throw new Error(`You need ${price.dust - s.dust} more Stardust.`);
      if (s.coins < price.coins) throw new Error(`You need ${price.coins - s.coins} more coins.`);
      let copy = null;
      if (price.copy) {
        copy = s.cards[op.copy];
        if (!copy || op.copy === op.uid || copy.id !== card.id) throw new Error(`This star also takes another ${CARDS[card.id].name}.`);
        if (copy.lock) throw new Error("A locked card is kept. Unlock it first.");
        if (busyUids(s).has(op.copy)) throw new Error("That copy is in a team or out on an expedition. Take it out first.");
        if (starsOf(copy)) throw new Error("A creature with stars is kept.");
      }
      s.dust -= price.dust;
      s.coins -= price.coins;
      if (copy) delete s.cards[op.copy];
      card.st = starsOf(card) + 1;
      s.counters.star = (s.counters.star || 0) + 1;
      return { uid: op.uid, stars: card.st, cap: price.cap, dust: price.dust, coins: price.coins, ...copy ? { copy: op.copy } : {} };
    }
    // ---- the pet shop (js/game/pets.js; js/ui/petshop.js)
    // Gems polished at the jeweler's wheel: `n` rough ones and coins make as many polished (counts, not numbered cards).
    case "jewelPolish": {
      if (!isOpen(s, "jeweler")) throw new Error(`The jeweler opens at level ${unlockLevel("jeweler")}.`);
      const n = op.n ?? 1;
      if (!Number.isInteger(n) || n < 1 || n > T.jeweler.polishMost) throw new Error("That is not a number of gems.");
      const price = polishPrice(op.gem, n);
      if (!price) throw new Error("There is no such gem to polish.");
      const st = payState(s, price);
      if (!st.ok) throw new Error(s.coins < price.coins ? `You need ${price.coins - s.coins} more coins.` : `It takes ${n} ${CARDS[T.jeweler.polish[op.gem].from].name}.`);
      s.coins -= price.coins;
      for (const x of st.needs) takeStack(s, x.id, x.need);
      addCards(s, Array.from({ length: n }, () => ({ id: op.gem })), ctx.now);
      return { gem: op.gem, n, coins: price.coins };
    }
    // A piece of jewellery made at the jeweler's bench of polished gems, gold and coins (a count; one is worn: T.jeweler.wear).
    case "jewelMake": {
      if (!isOpen(s, "jeweler")) throw new Error(`The jeweler opens at level ${unlockLevel("jeweler")}.`);
      const price = jewelPrice(op.item);
      if (!price) throw new Error("The jeweler makes no such thing.");
      const st = payState(s, price);
      if (!st.ok) throw new Error(s.coins < price.coins ? `You need ${price.coins - s.coins} more coins.` : `It takes ${st.needs.map((x) => `${x.need} ${CARDS[x.id].name}`).join(" and ")}.`);
      s.coins -= price.coins;
      for (const x of st.needs) takeStack(s, x.id, x.need);
      const [got] = addCards(s, [{ id: op.item }], ctx.now);
      return { item: op.item, coins: price.coins, isNew: got.isNew };
    }
    // A pet bought (a baby): it follows the player at once.
    case "petBuy": {
      if (!isOpen(s, "petshop")) throw new Error(`The pet shop opens at level ${unlockLevel("petshop")}.`);
      if (!Object.hasOwn(PETS, op.pet) || PETS[op.pet].special) throw new Error("The shop has no such pet.");
      if (Object.hasOwn(s.pets.have, op.pet)) throw new Error("That pet is yours already.");
      if (s.coins < T.pets.price) throw new Error(`You need ${T.pets.price - s.coins} more coins.`);
      s.coins -= T.pets.price;
      s.pets.have[op.pet] = { tag: null, fedAt: 0, days: 0, last: null, meal: null };
      s.pets.with = op.pet;
      return { pet: op.pet, price: T.pets.price };
    }
    // A tag of a kind (T.pets.tags), the player's for good: it goes on the pet following them if that one has none.
    case "petTagBuy": {
      if (!isOpen(s, "petshop")) throw new Error(`The pet shop opens at level ${unlockLevel("petshop")}.`);
      if (!Object.hasOwn(T.pets.tags, op.tag)) throw new Error("The shop has no such tag.");
      if (s.pets.tags.includes(op.tag)) throw new Error("That tag is yours already.");
      if (s.coins < T.pets.tagPrice) throw new Error(`You need ${T.pets.tagPrice - s.coins} more coins.`);
      s.coins -= T.pets.tagPrice;
      s.pets.tags = [...s.pets.tags, op.tag];
      const pet = following(s);
      if (pet && !s.pets.have[pet].tag) s.pets.have[pet].tag = op.tag;
      return { tag: op.tag, price: T.pets.tagPrice };
    }
    case "petFoodBuy": {
      if (!isOpen(s, "petshop")) throw new Error(`The pet shop opens at level ${unlockLevel("petshop")}.`);
      if (!Number.isInteger(op.n) || op.n < 1 || op.n > 100) throw new Error("That is not a number of meals.");
      if (mealsOf(s) + op.n > T.pets.foodMost) throw new Error(`${T.pets.foodMost} meals are the most there can be.`);
      const price = op.n * T.pets.foodPrice;
      if (s.coins < price) throw new Error(`You need ${price - s.coins} more coins.`);
      s.coins -= price;
      addMeals(s, "plain", op.n);
      return { food: mealsOf(s), price };
    }
    // Pet food made at the shop's table, of fish and other cards (T.pets.food): `n` batches at once (1 if not said).
    case "petFoodMake": {
      if (!isOpen(s, "petshop")) throw new Error(`The pet shop opens at level ${unlockLevel("petshop")}.`);
      if (!Object.hasOwn(T.pets.food, op.recipe)) throw new Error("There is no such food.");
      const n = op.n ?? 1;
      if (!Number.isInteger(n) || n < 1 || n > T.pets.mixMost) throw new Error("That is not a number of batches.");
      const only = op.fish ?? null;
      if (only !== null && (!Array.isArray(only) || !only.length || only.length > 200 || new Set(only).size !== only.length || only.some((id) => typeof id !== "string" || CARDS[id]?.kind !== "fish" || CARDS[id].rarity !== T.pets.food[op.recipe].fish[0]))) throw new Error("Those are not fish for it.");
      const makes = T.pets.food[op.recipe].makes;
      if (mealsOf(s) + makes * n > T.pets.foodMost) throw new Error(`${T.pets.foodMost} meals are the most there can be.`);
      for (let i = 0; i < n; i++) {
        const st = foodState(s, op.recipe, only);
        if (!st.ok) throw new Error(`It needs ${st.fish.need} ${st.fish.rarity} fish${st.needs.map((x) => `, ${x.need} ${CARDS[x.id].name}`).join("")}${n > 1 ? " a batch" : ""}.`);
        takeUse(s, st.use);
      }
      addMeals(s, op.recipe, makes * n);
      return { food: mealsOf(s), made: makes * n };
    }
    // Which pet follows the player (null: none).
    case "petFollow": {
      if (op.pet !== null && !Object.hasOwn(s.pets.have, op.pet)) throw new Error("That pet is not yours.");
      s.pets.with = op.pet;
      return { pet: op.pet };
    }
    // A tag of the player's put on one of their pets (null: taken off).
    case "petTag": {
      if (!Object.hasOwn(s.pets.have, op.pet)) throw new Error("That pet is not yours.");
      if (op.tag !== null && !s.pets.tags.includes(op.tag)) throw new Error("That tag is not yours.");
      s.pets.have[op.pet].tag = op.tag;
      return { pet: op.pet, tag: op.tag };
    }
    // A meal for the pet following the player, the one chosen (`meal`) or else the best the player has (T.pets.meals): fed for T.pets.fedMs, a day more
    // towards being grown, and what it ate is what the day's pat brings by (T.pets.gift).
    case "petFeed": {
      const pet = following(s);
      if (!pet) throw new Error("No pet is with you.");
      if (isFed(s, pet, ctx.now)) throw new Error("It is not hungry yet.");
      if (op.meal != null && !(T.pets.meals.includes(op.meal) && (s.pets.food?.[op.meal] || 0) > 0)) throw new Error("You have none of that food.");
      const meal = op.meal ?? bestMeal(s);
      if (!meal) throw new Error("You have no pet food.");
      const x = s.pets.have[pet], today2 = dateKeyAt(ctx.now);
      s.pets.food[meal] -= 1;
      if (!s.pets.food[meal]) delete s.pets.food[meal];
      x.fedAt = ctx.now;
      x.meal = meal;
      if (x.last !== today2) {
        x.days += 1;
        x.last = today2;
      }
      return { pet, meal, food: mealsOf(s), days: x.days, grown: x.days === T.pets.growDays };
    }
    // The pet following the player patted, once a day (UTC): what it brings comes of the save's seed and the day.
    case "petPat": {
      if (!mayPat(s, ctx.now)) throw new Error(following(s) ? "It was patted today already." : "No pet is with you.");
      if (!isFed(s, following(s), ctx.now)) throw new Error("It is hungry. Feed it first.");
      const today2 = dateKeyAt(ctx.now);
      s.pets.patDay = today2;
      const meal = s.pets.have[following(s)].meal || "plain";
      const gift = giftOf(makeRng(hashSeed(diceSeed(s, op), "pat", today2)).next, meal);
      if (gift.pack) s.packs[gift.pack] = (s.packs[gift.pack] || 0) + 1;
      const cards2 = gift.material ? addStack(s, gift.material, 1, ctx.now) : [];
      return { pet: following(s), meal, ...gift, cards: cards2 };
    }
    // ---- the event (js/game/event.js)
    // A gift picked up. Only the server can say the player got it first: it takes the gift for them
    // (gifts are shared) and says so with `taken`.
    // Shaking a sparkling tree, bush or stone (js/game/forage.js): the server says whether this player
    // was first (`taken`); what falls out comes of their own luck, numbered like any card.
    case "shake": {
      if (!SHAKE_SCENES.includes(op.scene)) throw new Error("There is nothing to shake there.");
      sceneCheck(s, op.scene);
      const spot = shakeAt(op.scene, op.kind, op.slot, op.gen);
      if (!spot) throw new Error("There is nothing to shake there.");
      if (spot.night && !nightLife(ctx.now)) throw new Error("The fireflies come out at night.");
      if (!op.taken) throw new Error("Someone got to it first.");
      const r = shakeRoll(s, op);
      s.counters.shake = (s.counters.shake || 0) + 1;
      if (!r) return { kind: op.kind, tier: null, cards: [] };
      const rng = makeRng(hashSeed(s.seed, "shake-mint", shakeKey(op.scene, op.kind, op.slot), op.gen));
      const giver = serialGiver(s.serials, op.serials || null);
      const made2 = mint(r.id, rng, giver.next(countOf(r.id)), ctx.now);
      if (CARDS[r.id].kind === "treasure") made2.by = profileOf(s).name;
      s.serials = giver.counters;
      return { kind: op.kind, tier: r.tier, cards: addCards(s, [made2], ctx.now) };
    }
    // The mine (js/game/mine.js): the hits the server counted on the shared rock of the floor `floor` (`done`: [[cell,
    // n]], each n what was counted), and the cells that gave way that this player hit (`claims`: [[day, cell, n, broke,
    // floor]], from the server, of any floor). A cell's finds are taken once; only the player whose hit broke it gets
    // them, and its Mining XP (the owner, 2026-12-25: "the last hitter gets the rewards", "all to the last hitter").
    // `veins`: [[day, night, cell]], the glowing veins this player's hits broke at night (the server's word): with the
    // cell's claim, its crystal more (rollVein), once as the claim is.
    case "mineHit": {
      sceneCheck(s, "mountains");
      const floor = mineFloor(s, op, ctx, (Array.isArray(op.done) ? op.done : op.hits || []).length > 0 || op.blast != null);
      const done = Array.isArray(op.done) ? cleanHits(op.done.filter((h) => h[1] > 0), 1e6, floor) : cleanHits(op.hits || [], 40, floor);
      if (!done) throw new Error("That is not a way to dig.");
      const used = Number.isInteger(op.swings) && op.swings >= 0 ? op.swings : done.reduce((a, [, n]) => a + n, 0);
      const blasted = op.blast != null && Array.isArray(op.blasted) ? op.blasted.filter((h) => Array.isArray(h) && Number.isInteger(h[0]) && Number.isInteger(h[1]) && h[1] > 0) : [];
      const tool = op.blast != null ? op.tool ?? "dynamite" : null;
      if (tool !== null && !BLAST_KINDS.includes(tool)) throw new Error("That is not a way to dig.");
      if (tool !== null) {
        if (!((s.mining.kit[tool] || 0) > 0)) throw new Error(tool === "dynamite" ? "You have no dynamite. The tool shed makes it." : `You have no ${KIT_NAMES[tool]}. The tool shed makes it.`);
        s.mining.kit[tool]--;
        if (!s.mining.kit[tool]) delete s.mining.kit[tool];
      }
      const was = miningInfo(s.mining.xp).level;
      if (used) s.mining.at = atAfter(s.mining, ctx.now, used);
      s.mining.hits += used;
      let xp = used * T.mining.xpHit;
      const finds = [];
      const veins = Array.isArray(op.veins) ? op.veins.filter((v) => Array.isArray(v) && v.length === 3 && /^\d{4}-\d{2}-\d{2}$/.test(v[1])) : [];
      const claimed = Array.isArray(op.claims) && op.claims.length > 0;
      const fortune2 = claimed ? fortuneAt(s, ctx.now) : 0, fossil = claimed ? treasurePct(s, "mineXpPct", ctx.now) : 0;
      const charm = claimed ? treasurePct(s, "geodePct", ctx.now) : 0;
      const stone = claimed ? stoneLevel(s) : 0;
      const dug = claimed ? claimTreasures(s, op).map((t, k) => ({ ...t, cards: mintTreasure(s, t, Array.isArray(op.serials) ? [op.serials[k]] : null, ctx.now) })) : [];
      logFinds(s, dug.map((t) => t.id));
      for (const c of Array.isArray(op.claims) ? op.claims : []) {
        const [day, cell, n, broke, at2 = 1] = Array.isArray(c) ? c : [];
        if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isInteger(cell) || !Number.isInteger(n) || !isFloor(at2)) continue;
        const kind = mineLayout(day, at2).kinds[cell];
        if (!isRock(kind)) continue;
        const key = gotKey(day, at2);
        const got = s.mining.got[key] || (s.mining.got[key] = []);
        if (got.includes(cell)) continue;
        got.push(cell);
        if (!broke) continue;
        if (kind === "gate") continue;
        const r = rockFinds(s, day, cell, kind, at2, { level: was, stone, fortune: fortune2, charm, now: ctx.now });
        if (r.stone) s.mining.stoneAdded = (s.mining.stoneAdded || 0) + r.stone;
        s.coins += r.coins;
        for (const [pack, k] of Object.entries(r.packs)) s.packs[pack] = (s.packs[pack] || 0) + k;
        const cards2 = mintIds(s, r.cards, null, at2 > 1 ? ["mine", day, cell, at2] : ["mine", day, cell], ctx.now);
        countBlock(s, ctx.dateKey);
        logFinds(s, r.cards);
        s.mining.found[kind] = (s.mining.found[kind] || 0) + 1;
        xp += rockXp(xpOf(kind, at2), fossil, s.seed, day, cell, at2);
        const vein = at2 === 1 ? veins.find(([d, night2, i]) => d === day && i === cell && veinsOf(day, night2).has(cell)) : null;
        let glow = [];
        const packs = { ...r.packs };
        let coins = r.coins;
        if (vein) {
          const v = rollVein(s.seed, day, cell);
          glow = mintIds(s, v.cards, null, ["mine-vein", day, cell], ctx.now);
          logFinds(s, v.cards);
          s.coins += v.coins;
          coins += v.coins;
          for (const [pack, k] of Object.entries(v.packs)) {
            s.packs[pack] = (s.packs[pack] || 0) + k;
            packs[pack] = (packs[pack] || 0) + k;
          }
          s.mining.veins = (s.mining.veins || 0) + 1;
          xp += fossilXp(T.mining.veins.xp, fossil, s.seed, "vein", day, cell);
        }
        const found = dug.filter((t) => t.day === day && t.cell === cell && t.floor === at2).flatMap((t) => t.cards);
        finds.push({
          day,
          cell,
          kind,
          ...at2 > 1 ? { floor: at2 } : {},
          cards: [...cards2, ...glow],
          coins,
          packs,
          ...vein ? { glow } : {},
          ...found.length ? { treasures: found } : {},
          ...r.stone ? { stone: r.stone } : {},
          ...r.shard ? { shard: true } : {}
        });
      }
      const days = [...new Set(Object.keys(s.mining.got).map((k) => k.slice(0, 10)))].sort().reverse().slice(0, T.mining.keepDays);
      for (const k of Object.keys(s.mining.got)) if (!days.includes(k.slice(0, 10))) delete s.mining.got[k];
      const rewards = gainMiningXp(s, xp, ctx.dateKey, ctx.now);
      const now = miningInfo(s.mining.xp);
      return { used, done: [...done, ...blasted], ...op.blast != null ? { blast: op.blast, blasted: blasted.map(([c]) => c), ...tool !== "dynamite" ? { tool } : {} } : {}, xp, finds, level: now.level, levelUp: now.level > was, ...rewards.length ? { rewards } : {} };
    }
    // ---- what the mined things are for (js/game/minework.js; the menus: js/ui/screens/mountains.js)
    // Smelted at the Mountains' smelter: ore (sand, clay) and coal into `n` ingots (glass, bricks), counts like any material.
    case "smelt": {
      sceneCheck(s, "mountains");
      const n = op.n ?? 1;
      if (typeof op.item !== "string") throw new Error("The smelter makes no such thing.");
      if (!Number.isInteger(n) || n < 1 || n > T.mining.smeltMost) throw new Error("That is not a number to smelt.");
      const price = smeltPrice(op.item, n);
      if (!price) throw new Error("The smelter makes no such thing.");
      const st = payState(s, price);
      if (!st.ok) throw new Error(`It takes ${st.needs.map((x) => `${x.need} ${CARDS[x.id].name}`).join(" and ")}.`);
      for (const x of st.needs) takeStack(s, x.id, x.need);
      addStack(s, op.item, n, ctx.now);
      s.mining.smelted += n;
      return { item: op.item, n };
    }
    // Supplies made at the tool shed (held as counts in the save, put down in the mine: minePut, or dynamite: mineHit).
    case "kitMake": {
      sceneCheck(s, "mountains");
      const n = op.n ?? 1;
      if (!Number.isInteger(n) || n < 1 || n > T.mining.kitMost) throw new Error("That is not a number to make.");
      const price = kitPrice(op.kind, n);
      if (!price) throw new Error("The tool shed makes no such thing.");
      const st = payState(s, price);
      if (!st.ok) throw new Error(`It takes ${st.needs.map((x) => `${x.need} ${CARDS[x.id].name}`).join(" and ")}.`);
      for (const x of st.needs) takeStack(s, x.id, x.need);
      const made2 = n * T.mining.kit[op.kind].makes;
      s.mining.kit[op.kind] = (s.mining.kit[op.kind] || 0) + made2;
      return { kind: op.kind, made: made2 };
    }
    // A pickaxe made at the tool shed (js/game/pickaxes.js): from the one before it (it goes into the new one), at its
    // Mining level, of its cards and coins. The best one held is the one the mine is dug with.
    case "pickMake": {
      sceneCheck(s, "mountains");
      const why = pickWhy(s, op.pick);
      if (why) throw new Error(why);
      const price = pickPrice(op.pick);
      for (const [id, n] of Object.entries(price.needs)) takeStack(s, id, n);
      s.coins -= price.coins;
      s.mining.pick = op.pick;
      return { pick: op.pick, coins: price.coins };
    }
    // The Fortune Stone (js/game/fortune.js) made at the tool shed, +1, by a player who holds none (numbered, `serials`:
    // the server's), or the best one held raised a step, of the step's cards and coins. `to`: its level now.
    case "stoneMake": {
      sceneCheck(s, "mountains");
      const why = stoneWhy(s);
      if (why) throw new Error(why);
      const had = heldStone(s), next = stoneNext(s);
      for (const [id, n] of Object.entries(next.needs)) takeStack(s, id, n);
      s.coins -= next.coins;
      if (had) {
        had.u = next.to;
        return { to: next.to, coins: next.coins, uid: uidOf(had) };
      }
      const giver = serialGiver(s.serials, op.serials || null);
      const made2 = mint(STONE, makeRng(hashSeed(s.seed, "fortune-stone")), giver.next(countOf(STONE)), ctx.now);
      made2.u = next.to;
      s.serials = giver.counters;
      const cards2 = addCards(s, [made2], ctx.now);
      return { to: next.to, coins: next.coins, uid: cards2[0]?.uid ?? uidOf(made2), cards: cards2 };
    }
    // Supplies put down in today's mine, on the cells the server took (`put`: server/play.js minePutDo), on its floor `floor`.
    case "minePut": {
      sceneCheck(s, "mountains");
      mineFloor(s, op, ctx, true);
      if (!Object.hasOwn(THING_CODE, op.kind)) throw new Error("That cannot be put down.");
      const put = Array.isArray(op.put) ? op.put.filter(Number.isInteger) : [];
      if (!put.length) throw new Error("That goes on the dug floor, where nothing is yet.");
      if ((s.mining.kit[op.kind] || 0) < put.length) throw new Error(`You have ${s.mining.kit[op.kind] ? `only ${s.mining.kit[op.kind]}` : "no"} ${KIT_NAMES[op.kind]}. The tool shed makes them.`);
      s.mining.kit[op.kind] -= put.length;
      if (!s.mining.kit[op.kind]) delete s.mining.kit[op.kind];
      s.mining.put += put.length;
      return { kind: op.kind, put };
    }
    // An item of the deep floors used where the player is, on its floor (js/game/mineitems.js useItem): a Flare (lit
    // once the server put its light on the floor: `lit`, server/play.js mineUseDo), a Rope Ladder (`to`: the floor it
    // goes down to), a Warp Stone, a Miner's Tonic, an Echo Bell, a Lucky Brew (`until`). One used.
    case "mineUse": {
      sceneCheck(s, "mountains");
      const floor = mineFloor(s, op, ctx, true);
      if (!USE_KINDS.includes(op.kind)) throw new Error("That cannot be used here.");
      if ((op.day ?? ctx.dateKey) !== ctx.dateKey) throw new Error("A new mine has opened: what you hold is still yours.");
      if (!((s.mining.kit[op.kind] || 0) > 0)) throw new Error(`You have no ${KIT_NAMES[op.kind]}. The tool shed makes it.`);
      const out = useItem(s, op.kind, floor, op, ctx);
      s.mining.kit[op.kind]--;
      if (!s.mining.kit[op.kind]) delete s.mining.kit[op.kind];
      return { kind: op.kind, floor, ...out };
    }
    // Down the shaft to a floor below (js/game/mine.js): open from the floor's Mining level, from the floor above (reached
    // that day), once its way down is broken (`open`: the server's word, server/play.js mineDownDo). Kept for the day
    // (`down`): the floor's hits are taken from this player that day.
    case "mineDown": {
      sceneCheck(s, "mountains");
      const floor = op.floor;
      if (!isFloor(floor) || floor < 2) throw new Error("There is no such floor in the mine.");
      const need3 = floorTune(floor).level;
      if (miningInfo(s.mining.xp).level < need3) throw new Error(`The way down opens at Mining level ${need3}.`);
      if (!wentDown(s.mining, ctx.dateKey, floor - 1)) throw new Error("Climb down to the floor above it first.");
      if (!op.open) throw new Error(downHidden(floor));
      s.mining.down = { ...s.mining.down, [ctx.dateKey]: Math.max(floor, s.mining.down?.[ctx.dateKey] || 0) };
      for (const d of Object.keys(s.mining.down).sort().reverse().slice(T.mining.keepDays)) delete s.mining.down[d];
      return { floor, day: ctx.dateKey };
    }
    // An order of the day's board filled: its materials given, its coins, Mining XP and its gift (js/game/bonus.js) taken.
    case "orderFill": {
      sceneCheck(s, "mountains");
      const b = boardOf(s, ctx.dateKey), shown = boardOrders(s, ctx.dateKey);
      const o = shown[op.slot];
      if (!Number.isInteger(op.slot) || !o) throw new Error("There is no such order.");
      if (op.id !== void 0 && op.id !== o.id) throw new Error("The orders have changed. Look at the board again.");
      if (o.done) throw new Error("That order is filled already.");
      const st = payState(s, { coins: 0, needs: o.needs });
      if (!st.ok) throw new Error(`It takes ${st.needs.filter((x) => x.have < x.need).map((x) => `${x.need - x.have} more ${CARDS[x.id].name}`).join(" and ")}.`);
      for (const x of st.needs) takeStack(s, x.id, x.need);
      s.mining.orders = { ...b, gifts: b.gifts || shown.map((x) => x.gift), done: b.done.map((d, k) => d || k === op.slot) };
      s.coins += o.coins;
      const was = miningInfo(s.mining.xp).level;
      const rewards = gainMiningXp(s, o.xp, ctx.dateKey, ctx.now);
      giveBonus(s, o.gift, ctx.now);
      s.mining.filled++;
      const lv = miningInfo(s.mining.xp).level;
      const player = gainPlayerXp(s, orderPlayerXp(s));
      return { slot: op.slot, id: o.id, coins: o.coins, xp: o.xp, gift: o.gift, level: lv, levelUp: lv > was, player, ...rewards.length ? { rewards } : {} };
    }
    // One order of the day's board drawn again: the first of a day free, then T.mining.orders.reroll coins.
    case "orderReroll": {
      sceneCheck(s, "mountains");
      const b = boardOf(s, ctx.dateKey);
      if (!Number.isInteger(op.slot) || op.slot < 0 || op.slot >= b.ids.length) throw new Error("There is no such order.");
      if (op.id !== void 0 && op.id !== b.ids[op.slot]) throw new Error("The orders have changed. Look at the board again.");
      if (b.done[op.slot]) throw new Error("That order is filled already.");
      const cost = rerollCost(s, ctx.dateKey);
      if (s.coins < cost) throw new Error(`You need ${cost - s.coins} more coins.`);
      s.coins -= cost;
      s.mining.orders = rerolled(s, ctx.dateKey, op.slot);
      return { slot: op.slot, id: s.mining.orders.ids[op.slot], coins: cost };
    }
    // Materials sold to the scrap cart: a quarter of their Market worth each.
    case "scrapSell": {
      sceneCheck(s, "mountains");
      if (typeof op.id !== "string") throw new Error("The cart takes only materials.");
      const n = op.n ?? 1;
      const each = scrapPrice(op.id);
      if (!each) throw new Error("The cart takes only materials.");
      if (!Number.isInteger(n) || n < 1 || n > T.mining.scrapMost) throw new Error("That is not a number to sell.");
      if (heldOf(s, op.id) < n) throw new Error(`You have ${heldOf(s, op.id)} ${CARDS[op.id].name}.`);
      if (jewelOf(s) === op.id) throw new Error("You are wearing that.");
      takeStack(s, op.id, n);
      s.coins += each * n;
      s.mining.scrapped += each * n;
      return { id: op.id, n, coins: each * n };
    }
    // A Geode opened: a gem, or it breaks into a rock material of a lower tier. The Geode is used up.
    // (at the geode cutter in the Mountains, for coins)
    case "openGeode": {
      sceneCheck(s, "mountains");
      const g = geodeNext(s, op);
      if (!g) throw new Error("The geode cutter cracks no such thing.");
      if (!heldOf(s, g.cut.id)) throw new Error(g.cut.id === "geode" ? "You have no Geode." : "You have no Small Geode.");
      const price = g.cut.coins;
      if (s.coins < price) throw new Error(`The geode cutter asks ${price} coins.`);
      s.coins -= price;
      s.counters[g.cut.counter] = g.no + 1;
      takeStack(s, g.cut.id);
      const rng = makeRng(hashSeed(s.seed, `${g.cut.id}-mint`, g.no));
      const giver = serialGiver(s.serials, op.serials || null);
      const made2 = mint(g.got.id, rng, giver.next(countOf(g.got.id)), ctx.now);
      s.serials = giver.counters;
      return { id: g.cut.id, gem: g.got.gem, coins: price, cards: addCards(s, [made2], ctx.now) };
    }
    case "pickGift": {
      const ev = eventAt(ctx.now);
      if (!ev) throw new Error("There are no gifts now.");
      const gift = giftAt(ev, op.scene, op.slot, op.gen);
      if (!gift) throw new Error("There is no such gift.");
      sceneCheck(s, op.scene);
      if (!op.taken) throw new Error("Someone got to it first.");
      return { flakes: addFlakes(s, ev, gift.flakes, ctx.now), total: s.event.flakes };
    }
    // Something bought in the event's shop, with its currency. `element`: of which, for a material.
    case "eventBuy": {
      const ev = eventAt(ctx.now);
      if (!ev) throw new Error("The event shop is closed.");
      const item = shopItem(ev, op.item);
      if (!item) throw new Error("The shop has no such thing.");
      if (item.kind === "item" && T.items[item.item]?.relic && s.items[item.item] > 0) throw new Error("You have it already.");
      const rec = eventRec(s, ev, ctx.now);
      if (stockLeft(s, ev, item, ctx.now) <= 0) throw new Error("You have bought all you may of that this week.");
      const price = priceOf(ev, item, ctx.dateKey);
      if (rec.flakes < price) throw new Error(`You need ${price - rec.flakes} more ${ev.currency.toLowerCase()}.`);
      const out = { item: item.id, price, cards: [] };
      if (item.kind === "pack") {
        s.packs[item.pack] = (s.packs[item.pack] || 0) + 1;
        out.pack = item.pack;
      } else if (item.kind === "hat") {
        if (s.closet.includes(item.hat)) throw new Error("You have it already.");
        s.closet = [...s.closet, item.hat];
        s.hat = item.hat;
      } else if (item.kind === "item") {
        s.items[item.item] = (s.items[item.item] || 0) + 1;
      } else {
        const id = shopCard(item);
        if (!id) throw new Error("That cannot be bought.");
        const rng = makeRng(hashSeed(diceSeed(s, op), "event-buy", s.counters.buy || 0));
        s.counters.buy = (s.counters.buy || 0) + 1;
        const giver = serialGiver(s.serials, op.serials || null);
        const made2 = mint(id, rng, giver.next(countOf(id)), ctx.now);
        s.serials = giver.counters;
        out.cards = addCards(s, [made2], ctx.now);
      }
      rec.flakes -= price;
      rec.bought[item.id] = (rec.bought[item.id] || 0) + 1;
      return out;
    }
    // Something bought at the night market, for coins: one of tonight's things (js/game/night.js).
    case "nightBuy": {
      if (!isOpen(s, "nightshop")) throw new Error(`The night market opens at level ${unlockLevel("nightshop")}.`);
      const key = nightKey(ctx.now);
      if (!key) throw new Error("The night market opens at night.");
      const offer = marketOffer(ctx.now, op.item);
      if (!offer) throw new Error("The night market has no such thing tonight.");
      if (marketLeft(s, ctx.now, offer) <= 0) throw new Error("You have bought all you may of that tonight.");
      if (s.coins < offer.coins) throw new Error(`You need ${offer.coins - s.coins} more coins.`);
      if (s.night?.key !== key) s.night = { key, bought: {} };
      const out = { item: offer.id, price: offer.coins, cards: [] };
      if (offer.kind === "pack") {
        s.packs[offer.pack] = (s.packs[offer.pack] || 0) + 1;
        out.pack = offer.pack;
      } else if (offer.kind === "item") {
        s.items[offer.item] = (s.items[offer.item] || 0) + 1;
      } else {
        const rng = makeRng(hashSeed(diceSeed(s, op), "night-buy", s.counters.buy || 0));
        s.counters.buy = (s.counters.buy || 0) + 1;
        const giver = serialGiver(s.serials, op.serials || null);
        const made2 = mint(offer.card, rng, giver.next(countOf(offer.card, offer.m)), ctx.now);
        if (offer.m) made2.m = offer.m;
        s.serials = giver.counters;
        out.cards = addCards(s, [made2], ctx.now);
      }
      s.coins -= offer.coins;
      s.night.bought[offer.id] = (s.night.bought[offer.id] || 0) + 1;
      return out;
    }
    // ---- night life's own (js/game/nightlife.js): each a player's own, so many a night; what it gives is the move's
    // dice (the server's: DICE in server/play.js)
    // A moonleaf walked into in the Forest: a Moonleaf, Nightshade or Rare Petals.
    case "leafPick": {
      if (!nightLife(ctx.now)) throw new Error("Moonleaf glows at night only.");
      sceneCheck(s, "forest");
      const key = nightKey(ctx.now);
      if (!leavesOut(s, ctx.now).some((l) => l.spot === op.spot)) throw new Error("Nothing grows there now.");
      const id = leafFind(makeRng(hashSeed(diceSeed(s, op), "moonleaf", key, op.spot)));
      const rec = nightRec(s, key);
      rec.leaf = [...rec.leaf || [], op.spot];
      return { spot: op.spot, cards: addStack(s, id, 1, ctx.now) };
    }
    // A moth caught by a lamp of the Plaza or the outpost: a little Stardust.
    case "mothCatch": {
      if (!nightLife(ctx.now)) throw new Error("The moths come out at night.");
      sceneCheck(s, op.scene);
      if (mothsLeft(s, ctx.now) <= 0) throw new Error("No more moths tonight.");
      if (!mothsOut(s, ctx.now, op.scene).some((m) => m.lamp === op.lamp)) throw new Error("It flew off.");
      const key = nightKey(ctx.now);
      const dust = mothDust(makeRng(hashSeed(diceSeed(s, op), "moth", key, op.scene, op.lamp)));
      s.dust = (s.dust || 0) + dust;
      const rec = nightRec(s, key);
      rec.moths = [...rec.moths || [], `${op.scene}.${op.lamp}`];
      return { scene: op.scene, lamp: op.lamp, dust, left: mothsLeft(s, ctx.now) };
    }
    // A shooting star tapped while it crossed the sky over the Lake or the River (`star`: its turn): XP of a kind
    // the dice draw. The server takes the tap a little after it is gone (T.night.life.stars.graceMs: the way there).
    case "starCatch": {
      if (!nightLife(ctx.now)) throw new Error("Shooting stars come at night.");
      const st = starAt(op.star);
      if (!st) throw new Error("That was no shooting star.");
      sceneCheck(s, st.scene);
      if (ctx.now < st.from || ctx.now > st.until + T.night.life.stars.graceMs) throw new Error("It is gone.");
      if (starCaught(s, ctx.now, op.star)) throw new Error("You caught that one.");
      if (starsLeft(s, ctx.now) <= 0) throw new Error("No more stars tonight.");
      const got = starRoll(s, op);
      const rec = nightRec(s, nightKey(ctx.now));
      rec.stars = [...rec.stars || [], op.star];
      if (!got) return { star: op.star, kind: null, xp: 0, cards: [] };
      const out = { star: op.star, kind: got.kind, xp: got.xp, cards: [] };
      if (got.kind === "player") out.player = gainPlayerXp(s, got.xp);
      else if (got.kind === "luck") s.luck = { paid: 1, ...s.luck, xp: Math.max(0, Math.floor(s.luck?.xp) || 0) + got.xp };
      else if (got.kind === "mining") {
        const was = miningInfo(s.mining.xp).level;
        const rewards = gainMiningXp(s, got.xp, ctx.dateKey, ctx.now);
        const lv = miningInfo(s.mining.xp).level;
        Object.assign(out, { level: lv, levelUp: lv > was ? lv : null, ...rewards.length ? { rewards } : {} });
      } else if (got.kind === "fishing") {
        const ids = trackIds(s, got.xp);
        const m = gainMastery(s, got.xp, ctx.dateKey);
        out.cards = mintIds(s, ids, op.serials || null, ["star-mint", op.star], ctx.now);
        Object.assign(out, { level: m.level, levelUp: m.levelUp, rewards: m.rewards });
      }
      return out;
    }
    // A trade with the travelling merchant here now (js/game/merchant.js): what the offer asks is
    // taken (coins, packs, and fish or found materials, picked by cardsToGive), and what it gives is added.
    // `times`: the trade made so many times over at once (none said: once), all of them or none.
    case "merchantTrade": {
      if (!isOpen(s, "merchants")) throw new Error(`The travelling merchants come to you from level ${unlockLevel("merchants")}.`);
      const v = merchantAt(ctx.now, T.merchants.graceMs);
      if (!v || v.id !== op.visit) throw new Error("The merchant has moved on.");
      sceneCheck(s, v.scene);
      const offer = pricedFor(s, offersOf(v, s.seed).find((o) => o.id === op.offer));
      if (!offer) throw new Error("The merchant has no such thing for you.");
      const left = tradesLeft(s, v, offer);
      if (left <= 0) throw new Error("You have taken all you may of that.");
      const times = op.times ?? 1;
      if (!Number.isInteger(times) || times < 1) throw new Error("That is not a number of times.");
      if (times > left) throw new Error(`You may take that ${left} more ${left === 1 ? "time" : "times"}.`);
      const coins = (offer.give.coins || 0) * times;
      if (s.coins < coins) throw new Error(`You need ${coins - s.coins} more coins.`);
      const [packIn, packsPer] = offer.give.packs || [];
      const packsN = packsPer * times;
      if (packIn && !((s.packs[packIn] || 0) >= packsN)) throw new Error(packsN === 1 ? `You need 1 ${T.packs[packIn].name}.` : `You need ${packsN} ${T.packs[packIn].name}s.`);
      const isPick = (x) => x && typeof x === "object" && !Array.isArray(x) && Object.keys(x).length <= PICK_MOST && Object.entries(x).every(([id, n]) => isStack(id) && Number.isInteger(n) && n > 0);
      if (op.cards != null && !isPick(op.cards)) throw new Error("Those are not cards to trade.");
      const given2 = cardsToGive(s, offer, op.cards ?? null, times);
      if (given2 === false) throw new Error("Those cards are not what the merchant asks for.");
      if (!given2) throw new Error("You do not have enough to trade.");
      const get = offer.get;
      if (get.item && T.items[get.item]?.relic && (times > 1 || s.items[get.item] > 0)) throw new Error("You have it already.");
      s.coins -= coins;
      if (packIn && (s.packs[packIn] -= packsN) <= 0) delete s.packs[packIn];
      takeUse(s, given2);
      const no = s.counters.merchant || 0;
      const each = Array.from({ length: times }, (_, k) => k);
      const out = { offer: offer.id, times, given: Object.values(given2).reduce((a, n) => a + n, 0), cards: [] };
      const packs = each.flatMap((k) => get.mystery ? [mysteryPack(diceSeed(s, op), no + k)] : Array(get.pack ? get.n || 1 : 0).fill(get.pack)).filter(Boolean);
      for (const pack of packs) s.packs[pack] = (s.packs[pack] || 0) + 1;
      if (packs.length) {
        out.pack = packs[0];
        out.packs = packs;
      }
      if (get.bait) {
        s.fishing.bait[get.bait[0]] = (s.fishing.bait[get.bait[0]] || 0) + get.bait[1] * times;
        out.bait = get.bait;
      }
      if (get.item) {
        s.items[get.item] = (s.items[get.item] || 0) + times;
        out.item = get.item;
      }
      if (get.coins) {
        s.coins += get.coins * times;
        out.coins = get.coins * times;
      }
      const ids = each.map((k) => cardGot(s, offer, k, diceSeed(s, op))).filter(Boolean);
      if (ids.length) {
        const giver = serialGiver(s.serials, op.serials || null);
        const made2 = ids.map((id, k) => mint(id, makeRng(hashSeed(diceSeed(s, op), "merchant-mint", no + k)), giver.next(countOf(id)), ctx.now));
        for (const card of made2) if (CARDS[card.id].kind === "treasure") card.by = profileOf(s).name;
        s.serials = giver.counters;
        out.cards = addCards(s, made2, ctx.now);
      }
      s.counters.merchant = no + times;
      if (s.merchant?.visit !== v.id) s.merchant = { visit: v.id, bought: {} };
      s.merchant.bought[offer.id] = (s.merchant.bought[offer.id] || 0) + times;
      return out;
    }
    // ---- the casino (js/game/casino.js): chips for coins and back, and the games, played with chips.
    // A game's luck is the server's (op.luck): without it the move is refused.
    case "casinoBuy": {
      casinoOpen(s);
      const n = op.n;
      if (!Number.isInteger(n) || n < 1) throw new Error("That is not a number of chips.");
      const coins = n * T.casino.chipCoins;
      if (s.coins < coins) throw new Error(`You need ${coins - s.coins} more coins.`);
      s.coins -= coins;
      s.casino.chips += n;
      return { chips: n, coins };
    }
    // A drink at the bar upstairs, for chips: in hand for a while (one at a time: a new one takes its place).
    case "casinoDrink": {
      casinoOpen(s);
      const B4 = T.casino.bar;
      const d = Object.hasOwn(B4.drinks, op.drink) ? B4.drinks[op.drink] : null;
      if (!d) throw new Error("The bar does not serve that.");
      if (s.casino.chips < d.chips) throw new Error(`${d.name} costs ${d.chips} chips.`);
      s.casino.chips -= d.chips;
      s.casino.drink = { id: op.drink, until: (ctx.now ?? Date.now()) + B4.ms };
      return { drink: op.drink, chips: d.chips };
    }
    case "casinoCash": {
      casinoOpen(s);
      const left = canCash(s, ctx.dateKey);
      if (!left) throw new Error("You have cashed out all the chips you can today: more tomorrow.");
      const n = op.n ?? Math.min(s.casino.chips, left);
      if (!Number.isInteger(n) || n < 1) throw new Error("That is not a number of chips.");
      if (n > s.casino.chips) throw new Error("You do not have that many chips.");
      if (n > left) throw new Error(`You can cash out ${left} more chips today.`);
      const coins = n * T.casino.chipCoins;
      const today2 = casinoToday(s, ctx.dateKey);
      today2.chips -= n;
      today2.cashed += n;
      s.coins += coins;
      return { chips: n, coins };
    }
    // A coin flip: `call` heads or tails with a `bet`; then, with a pot on the table, `again` (flip it
    // all once more) or `take` (it goes to the chips). The last flip a pot may have takes it by itself.
    case "casinoFlip": {
      casinoOpen(s);
      const F5 = T.casino.flip;
      const c = s.casino;
      if (op.take) {
        if (!c.flip) throw new Error("There is nothing on the table.");
        const pot2 = c.flip.pot;
        c.chips += pot2;
        casinoPaid(s, ctx.dateKey, "flip", c.flip.bet ?? 0, pot2, c.flip.d || ctx.dateKey);
        c.flip = null;
        return { took: pot2 };
      }
      if (op.call !== "heads" && op.call !== "tails") throw new Error("Call heads or tails.");
      let stake2;
      if (op.again) {
        if (!c.flip) throw new Error("There is nothing on the table to flip again.");
        stake2 = c.flip.pot;
      } else {
        if (c.flip) throw new Error("Take the pot on the table, or flip it again.");
        if (!betOk(op.bet, F5.bet)) throw new Error(`A bet is ${F5.bet[0]} to ${F5.bet[1]} chips.`);
        if (c.chips < op.bet) throw new Error("You do not have that many chips.");
        stake2 = op.bet;
      }
      const [x] = luckFor(op, 1);
      const e = luckPts(s, "casino") / 100;
      const side = e > 0 ? (op.call === "heads" ? x < 0.5 + e : x >= 0.5 - e) ? op.call : op.call === "heads" ? "tails" : "heads" : x < 0.5 ? "heads" : "tails";
      const n = op.again ? c.flip.n + 1 : 1;
      const bet = op.again ? c.flip.bet ?? 0 : stake2;
      const day = op.again && c.flip.d || ctx.dateKey;
      if (!op.again) {
        c.chips -= stake2;
        casinoStaked(s, ctx.dateKey, stake2);
      }
      if (side !== op.call) {
        c.flip = null;
        casinoPaid(s, ctx.dateKey, "flip", bet, 0, day);
        return { side, won: false, lost: stake2 };
      }
      const pot = payOf(stake2, F5.pays);
      if (n >= F5.most) {
        c.chips += pot;
        c.flip = null;
        casinoPaid(s, ctx.dateKey, "flip", bet, pot, day);
        return { side, won: true, pot, n, took: pot };
      }
      c.flip = { pot, n, bet, d: day };
      return { side, won: true, pot, n };
    }
    case "casinoSlots": {
      casinoOpen(s);
      const S = T.casino.slots;
      if (!betOk(op.bet, S.bet)) throw new Error(`A bet is ${S.bet[0]} to ${S.bet[1]} chips.`);
      if (s.casino.chips < op.bet) throw new Error("You do not have that many chips.");
      const reels = luckFor(op, 3).map(reelOf);
      const { times, line: line2 } = slotsPay(reels);
      const win = payOf(op.bet, times);
      s.casino.chips += win - op.bet;
      casinoStaked(s, ctx.dateKey, op.bet);
      casinoPaid(s, ctx.dateKey, "slots", op.bet, win);
      return { reels, line: line2, times, win, bet: op.bet };
    }
    // The shell game: the gem was hidden before the cups were moved, so there is nothing to follow.
    case "casinoShell": {
      casinoOpen(s);
      const S = T.casino.shell;
      if (!betOk(op.bet, S.bet)) throw new Error(`A bet is ${S.bet[0]} to ${S.bet[1]} chips.`);
      if (![0, 1, 2].includes(op.cup)) throw new Error("Pick one of the three cups.");
      if (s.casino.chips < op.bet) throw new Error("You do not have that many chips.");
      const [x] = luckFor(op, 1);
      const e = luckPts(s, "casino") / 100;
      const gem = e > 0 && (x - op.cup / 3 + 1) % 1 < 1 / 3 + e ? op.cup : Math.min(2, Math.floor(x * 3));
      const win = gem === op.cup ? payOf(op.bet, S.pays) : 0;
      s.casino.chips += win - op.bet;
      casinoStaked(s, ctx.dateKey, op.bet);
      casinoPaid(s, ctx.dateKey, "shell", op.bet, win);
      return { gem, cup: op.cup, win, bet: op.bet };
    }
    // The Wheel of Fortune: paid with chips, or `free` once a day (the server says whether the
    // account has a confirmed email: op.verified).
    case "casinoWheel": {
      casinoOpen(s);
      const W = T.casino.wheel;
      const times = op.free || op.times === void 0 ? 1 : op.times;
      if (!W.times.includes(times)) throw new Error(`A spin is bet ${W.times.join(", ")} times over.`);
      if (op.free) {
        if (op.verified !== true) throw new Error("The free spin is for players who have confirmed their email.");
        if (!freeSpin(s, ctx.dateKey)) throw new Error("Your free spin is used today. Come back tomorrow.");
      } else if (s.casino.chips < W.cost * times) throw new Error(`A spin costs ${W.cost * times} chips.`);
      const [x] = luckFor(op, 1);
      const slice = sliceOf(x);
      const prize = W.slices[slice];
      if (op.free) s.casino.spun = ctx.dateKey;
      else s.casino.chips -= W.cost * times;
      if (prize.chips) s.casino.chips += prize.chips * times;
      if (prize.pack) s.packs[prize.pack] = (s.packs[prize.pack] || 0) + times;
      if (!op.free) casinoStaked(s, ctx.dateKey, W.cost * times);
      casinoPaid(s, ctx.dateKey, "wheel", op.free ? 0 : W.cost * times, (prize.chips || 0) * times);
      return { slice, prize, times, free: !!op.free };
    }
    // ---- upstairs. Roulette: `bets` { spot: chips } (js/game/casino.js SPOTS), on as many spots as the
    // table has room for; all of them together are the spin's bet.
    case "casinoRoulette": {
      casinoOpen(s);
      const R4 = T.casino.roulette;
      const bets = op.bets && typeof op.bets === "object" && !Array.isArray(op.bets) ? Object.entries(op.bets) : [];
      if (!bets.length || bets.length > R4.spots) throw new Error(`Put chips on 1 to ${R4.spots} places on the table.`);
      for (const [spot, n] of bets) {
        if (!Object.hasOwn(SPOTS3, spot)) throw new Error("There is no such bet on the table.");
        if (!Number.isInteger(n) || n < 1) throw new Error("A bet is a whole number of chips.");
      }
      const total = bets.reduce((t, [, n]) => t + n, 0);
      stake(s, total, R4.bet);
      const [x] = luckFor(op, 1);
      const number = numberOf(x);
      const wins = Object.fromEntries(bets.map(([spot, n]) => [spot, payOf(n, roulettePays(spot, number))]).filter(([, w]) => w));
      const win = Object.values(wins).reduce((t, w) => t + w, 0);
      s.casino.chips += win;
      casinoStaked(s, ctx.dateKey, total);
      casinoPaid(s, ctx.dateKey, "roulette", total, win);
      return { number, wins, win };
    }
    // Twenty-One: `bet` deals two cards to the player and one up to the dealer. Then `casinoHit` (one more
    // card: over 21 loses, 21 stands by itself) or `casinoStand` (the dealer draws to 17 or more). Nearer 21
    // wins twice the bet; 21 in the first two cards 2.2 times; the same total gives the bet back. The
    // dealer's second card is drawn when they play: nothing on the page shows it before.
    case "casinoDeal": {
      casinoOpen(s);
      const c = s.casino;
      if (c.bj) throw new Error("Finish the hand on the table first.");
      stake(s, op.bet, T.casino.twentyOne.bet);
      casinoStaked(s, ctx.dateKey, op.bet);
      const [a, b, u, hole] = luckFor(op, 4).map(cardOf);
      const me = [a, b];
      if (isNatural(me)) {
        const dealer = [u, hole];
        const win = isNatural(dealer) ? op.bet : payOf(op.bet, T.casino.twentyOne.natural);
        c.chips += win;
        casinoPaid(s, ctx.dateKey, "twentyone", op.bet, win);
        return { me, dealer, win, natural: true, done: true };
      }
      c.bj = { bet: op.bet, me, up: u, d: ctx.dateKey };
      return { me, up: u, done: false };
    }
    case "casinoHit": {
      casinoOpen(s);
      const c = s.casino;
      if (!c.bj) throw new Error("There is no hand on the table.");
      const l = luckFor(op, 13);
      c.bj.me = [...c.bj.me, cardOf(l[0])];
      const total = handTotal(c.bj.me);
      if (total > 21) {
        const out = { me: c.bj.me, bust: true, win: 0, done: true };
        casinoPaid(s, ctx.dateKey, "twentyone", c.bj.bet, 0, c.bj.d || ctx.dateKey);
        c.bj = null;
        return out;
      }
      if (total === 21) return { ...twentyOneEnd(s, ctx, l.slice(1)), hit: true };
      return { me: c.bj.me, done: false };
    }
    case "casinoStand": {
      casinoOpen(s);
      if (!s.casino.bj) throw new Error("There is no hand on the table.");
      return twentyOneEnd(s, ctx, luckFor(op, 12));
    }
    // High or low: `bet` turns a card up; then `guess` 'hi' or 'lo' for the next (the same rank loses):
    // right, the pot grows by what the guess's chance pays, less the house's share; `take` it after a
    // right guess. The last guess a round may have takes it by itself.
    case "casinoHiLo": {
      casinoOpen(s);
      const H = T.casino.hilo;
      const c = s.casino;
      if (op.take) {
        if (!c.hl || c.hl.n < 1) throw new Error("There is nothing to take yet.");
        const pot2 = c.hl.pot;
        c.chips += pot2;
        casinoPaid(s, ctx.dateKey, "hilo", c.hl.bet, pot2, c.hl.d || ctx.dateKey);
        c.hl = null;
        return { took: pot2 };
      }
      if (op.guess === void 0) {
        if (c.hl) throw new Error("Guess the next card, or take the pot.");
        stake(s, op.bet, H.bet);
        casinoStaked(s, ctx.dateKey, op.bet);
        const [x2] = luckFor(op, 1);
        c.hl = { bet: op.bet, card: cardOf(x2), pot: op.bet, n: 0, d: ctx.dateKey };
        return { card: c.hl.card };
      }
      if (!c.hl) throw new Error("Turn a card up first.");
      if (op.guess !== "hi" && op.guess !== "lo") throw new Error("Guess higher or lower.");
      const rank = rankOf(c.hl.card);
      if (!hiloWins(rank, op.guess)) throw new Error(op.guess === "hi" ? "Nothing is higher." : "Nothing is lower.");
      const [x] = luckFor(op, 1);
      const next = cardOf(x);
      const right = op.guess === "hi" ? rankOf(next) > rank : rankOf(next) < rank;
      if (!right) {
        const lost = c.hl.pot;
        casinoPaid(s, ctx.dateKey, "hilo", c.hl.bet, 0, c.hl.d || ctx.dateKey);
        c.hl = null;
        return { card: next, right: false, lost };
      }
      const pot = hiloPot(c.hl.pot, rank, op.guess, c.hl.bet);
      const n = c.hl.n + 1;
      if (n >= H.most) {
        c.chips += pot;
        casinoPaid(s, ctx.dateKey, "hilo", c.hl.bet, pot, c.hl.d || ctx.dateKey);
        c.hl = null;
        return { card: next, right: true, pot, took: pot };
      }
      c.hl = { ...c.hl, card: next, pot, n };
      return { card: next, right: true, pot };
    }
    // The dice: the player's two dice and the dealer's. A `bet` `on` 'beat' wins when the player's are
    // higher (the same is the house's); `on` 'doubles' when the player's two dice are the same.
    case "casinoDice": {
      casinoOpen(s);
      const D2 = T.casino.dice;
      if (op.on !== "beat" && op.on !== "doubles") throw new Error("Bet on beating the dealer, or on doubles.");
      stake(s, op.bet, D2.bet);
      const l = luckFor(op, 4);
      let [a, b, c, d] = l.map((x) => Math.min(6, Math.floor(x * 6) + 1));
      const e = luckPts(s, "casino") / 100;
      if (e > 0) {
        const y = luckOf2(Math.floor(l[0] * 4294967296) ^ Math.floor(l[3] * 4294967296));
        if (op.on === "beat" && a + b < c + d && y < e / (575 / 1296)) [a, b, c, d] = [c, d, a, b];
        else if (op.on === "doubles" && a !== b && y < e / (5 / 6)) b = a;
      }
      const won = op.on === "beat" ? a + b > c + d : a === b;
      const win = won ? payOf(op.bet, op.on === "beat" ? D2.beat : D2.doubles) : 0;
      s.casino.chips += win;
      casinoStaked(s, ctx.dateKey, op.bet);
      casinoPaid(s, ctx.dateKey, "dice", op.bet, win);
      return { me: [a, b], dealer: [c, d], win };
    }
    // The creature duel: the player puts down one of their creatures (`uid`; its stats do not count and it
    // is never lost). The dealer draws an element, all four alike, and one of their creatures of the same
    // tier: the element that beats the other wins, otherwise a die each (an even chance).
    case "casinoDuel": {
      casinoOpen(s);
      const lent = op.lend !== void 0;
      if (lent && !ELEMENTS.includes(op.lend)) throw new Error("The house lends a creature of fire, water, earth or air.");
      const card = lent ? { id: houseCreature(op.lend) } : s.cards[op.uid];
      const def = card && CARDS[card.id];
      if (!def || def.kind !== "creature") throw new Error("Put down one of your creatures.");
      stake(s, op.bet, T.casino.duel.bet);
      const [e, p, coin, face] = luckFor(op, 4);
      const element = ELEMENTS[Math.min(3, Math.floor(e * 4))];
      const creatures = Object.values(CARDS).filter((c) => c.kind === "creature" && c.element === element);
      const same = creatures.filter((c) => c.rarity === def.rarity);
      const pool = same.length ? same : creatures;
      const theirs = pool[Math.min(pool.length - 1, Math.floor(p * pool.length))].id;
      const by = T.beats[def.element] === element ? "element" : T.beats[element] === def.element ? "element" : "dice";
      const won = by === "element" ? T.beats[def.element] === element : coin < 0.5 + luckPts(s, "casino") / 100;
      let dice2 = null;
      if (by === "dice") {
        const k = Math.min(14, Math.floor(face * 15));
        let hi = 2;
        let left = k;
        while (left >= hi - 1) {
          left -= hi - 1;
          hi++;
        }
        dice2 = won ? [hi, left + 1] : [left + 1, hi];
      }
      const win = won ? payOf(op.bet, T.casino.duel.pays) : 0;
      s.casino.chips += win;
      casinoStaked(s, ctx.dateKey, op.bet);
      casinoPaid(s, ctx.dateKey, "duel", op.bet, win);
      return { mine: card.id, theirs, element, by, dice: dice2, win };
    }
    // One of the things that are used up (T.items): a boost starts (or runs on longer), Hot Cocoa
    // gives a creature (`uid`) XP.
    case "useItem": {
      const def = T.items[op.item];
      if (!def) throw new Error("There is no such thing.");
      if (!(s.items[op.item] > 0)) throw new Error(`You have no ${def.name}.`);
      if (def.relic) throw new Error(`The ${def.name} is kept, not used up.`);
      let out = { item: op.item };
      if (def.ms) {
        const b = s.boosts[op.item];
        const running = b && b.until > ctx.now;
        s.boosts[op.item] = { from: running ? b.from : ctx.now, until: (running ? b.until : ctx.now) + def.ms };
        out.until = s.boosts[op.item].until;
      } else {
        const card = s.cards[op.uid];
        if (!card || CARDS[card.id].kind !== "creature") throw new Error("Pick one of your creatures.");
        if (isMaxLevel(card)) throw new Error("That creature is at its highest level.");
        const before2 = levelOf(card.xp);
        const gain = gainXp(card, def.levels ? totalXpFor(before2 + def.levels) - totalXpFor(before2) : farmXp(Math.max(1, s.progress.cleared)) * def.farmWins);
        const ix = s.index[card.id];
        if (ix) ix.best = Math.max(ix.best, valueOf(card));
        out = { ...out, uid: op.uid, gain, before: before2, level: levelOf(card.xp) };
      }
      if (--s.items[op.item] <= 0) delete s.items[op.item];
      return out;
    }
    // a whole row (`kind` 'row', `id` 'common', 'gold:rare') or family page ('family', 'wings') of the Library's
    // Index, claimed there: its packs or Stardust, once (js/game/book.js; it never pays by itself)
    case "bookClaim": {
      return { book: claimBook(s, op.kind, op.id) };
    }
    // a place opened for the first time: its sparkle goes (js/ui/main.js)
    case "seePlace": {
      if (typeof op.place !== "string" || !PLACE_ID.test(op.place)) throw new Error("No such place.");
      if (!s.seen.includes(op.place) && s.seen.length < T.seenMax) s.seen.push(op.place);
      return {};
    }
    case "readLetters": {
      s.letters = s.letters.map((l) => ({ ...l, read: true }));
      return {};
    }
    // the letters whose prize was claimed, thrown away (the mailbox closed). (A prize is never paid twice by its
    // letter: each is kept paid elsewhere, fishing.won, casino.won, forest.claimed, the event's end.)
    case "dropClaimed": {
      const n = s.letters.length;
      s.letters = s.letters.filter((l) => !l.claimed);
      return { n: n - s.letters.length };
    }
    // the mailbox's Delete all: every letter but those still holding a prize (never lost so), or only those of
    // `kinds` (the senders the mailbox's filter shows), and none written after `upTo` (come while it asked: unseen).
    // @returns { n } letters gone
    case "dropLetters": {
      const kinds = op.kinds ?? null, upTo = op.upTo ?? Infinity;
      if (kinds !== null && !(Array.isArray(kinds) && kinds.length <= 20 && kinds.every((k) => typeof k === "string"))) throw new Error("No such letters.");
      if (typeof upTo !== "number" || Number.isNaN(upTo)) throw new Error("No such letters.");
      const n = s.letters.length;
      s.letters = s.letters.filter((l) => l.held || l.at > upTo || kinds && !kinds.includes(l.kind));
      return { n: n - s.letters.length };
    }
    // the prize a letter holds (the one written at `at`, of `kind`), or of every letter holding one
    // when none is named: its packs and coins go to the player. @returns { n letters, coins, packs }
    case "claimLetter": {
      const all = op.at == null;
      const out = { n: 0, coins: 0, chips: 0, dust: 0, packs: {} };
      const cards2 = [];
      s.letters = s.letters.map((l) => {
        if (!l.held || !all && (l.at !== op.at || l.kind !== op.kind || op.board != null && l.board !== op.board)) return l;
        out.n += 1;
        const coins = Number.isInteger(l.coins) && l.coins > 0 ? Math.min(l.coins, 1e9) : 0;
        s.coins += coins;
        out.coins += coins;
        const dust = Number.isInteger(l.dust) && l.dust > 0 ? Math.min(l.dust, 1e9) : 0;
        s.dust += dust;
        out.dust += dust;
        const chips = Number.isInteger(l.chips) && l.chips > 0 ? Math.min(l.chips, 1e9) : 0;
        s.casino.chips += chips;
        out.chips += chips;
        for (const [id, n] of Object.entries(l.packs && typeof l.packs === "object" ? l.packs : {})) {
          if (!T.packs[id] || !Number.isInteger(n) || n < 1 || n > 100) continue;
          s.packs[id] = (s.packs[id] || 0) + n;
          out.packs[id] = (out.packs[id] || 0) + n;
        }
        const r = l.relic;
        if (r && typeof r === "object" && CARDS[r.id]?.source === "giant" && Number.isInteger(r.n) && r.n > 0 && !s.cards[uidOf(r)]) {
          const [got] = addCards(s, [{ id: r.id, n: r.n, q: {}, xp: 0, at: Number.isFinite(r.at) ? r.at : ctx.now, ...typeof r.by === "string" ? { by: r.by.slice(0, 40) } : {} }], ctx.now);
          cards2.push({ uid: got.uid, id: r.id, n: r.n, isNew: got.isNew });
        }
        return { ...l, held: false, claimed: true, read: true };
      });
      if (!out.n) throw new Error(all ? "There is nothing to claim." : "That letter holds nothing to claim.");
      return cards2.length ? { ...out, cards: cards2 } : out;
    }
    default:
      throw new Error(`unknown op: ${op.type}`);
  }
}

// js/game/polls.js
var POLL = { q: 160, answer: 60, min: 2, max: 10, days: [1, 3, 7, 14, 0], note: 200 };
var POLL_SHOWN_MS = 7 * 864e5;
var line = (x) => String(x ?? "").replace(/[\p{Cc}\p{Cf}]+/gu, " ").replace(/\s+/g, " ").trim();
var cleanNote = (x) => line(x).slice(0, POLL.note);

// js/game/feedback.js
var FEEDBACK = { kinds: ["bug", "idea", "feedback", "balance", "question", "other"], text: 1e3, reply: 1e3, perDay: 10 };
var FEEDBACK_SHOWN_MS = 60 * 864e5;
function cleanText(x, max) {
  return String(x ?? "").replace(/\r\n?/g, "\n").replace(/[^\S\n]+/g, " ").replace(/[\p{Cc}\p{Cf}]/gu, (c) => c === "\n" ? c : "").split("\n").map((l) => l.trim()).join("\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
}
var word = (x, n) => String(x ?? "").replace(/[\p{Cc}\p{Cf}]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, n);
function cleanInfo(info) {
  const i = info && typeof info === "object" ? info : {};
  const out = { v: word(i.v, 20), place: word(i.place, 24), screen: word(i.screen, 20), ua: word(i.ua, 160) };
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v));
}
function cleanFeedback({ kind, text, info } = {}) {
  if (!FEEDBACK.kinds.includes(kind)) throw new Error("Pick what it is about.");
  const out = { kind, text: cleanText(text, FEEDBACK.text + 1), info: cleanInfo(info) };
  if (!out.text) throw new Error("Write something first.");
  if (out.text.length > FEEDBACK.text) throw new Error(`A message has ${FEEDBACK.text} letters at most.`);
  return out;
}

// js/game/fightstats.js
function fightTally({ state, events }) {
  const units = state.units.filter(Boolean);
  const side = Object.fromEntries(units.map((u) => [u.id, u.side]));
  const out = Object.fromEntries(units.map((u) => [u.id, { dmg: 0, taken: 0, heal: 0, alive: u.hp > 0 }]));
  const shield = {};
  const burner = {};
  for (const e of events) {
    switch (e.t) {
      case "damage": {
        const by = e.kind === "burn" ? burner[e.unit] : e.from;
        out[e.unit].taken += e.lost;
        if (by != null && side[by] !== side[e.unit]) out[by].dmg += e.lost;
        shield[e.unit] = e.shield;
        break;
      }
      case "heal":
        out[e.by].heal += e.amount;
        break;
      case "shield":
        out[e.by].heal += Math.max(0, e.shield - (shield[e.unit] || 0));
        shield[e.unit] = e.shield;
        break;
      case "status":
        if (e.id === "burn") burner[e.unit] = e.by;
        break;
      default:
    }
  }
  return out;
}
var alike = {};
function alikeOf(id) {
  const { kind, rarity } = CARDS[id];
  return alike[`${kind}.${rarity}`] ||= Object.keys(CARDS).filter((x) => CARDS[x].kind === kind && CARDS[x].rarity === rarity);
}
function swapped(save, uids, rng) {
  const cards2 = { ...save.cards };
  for (const uid of uids) {
    const card = cards2[uid];
    if (!card) continue;
    const id = rng.pick(alikeOf(card.id));
    const q = Object.values(card.q || {});
    cards2[uid] = { ...card, id, q: evenQuality(id, q.length ? q.reduce((a, b) => a + b, 0) / q.length : 50) };
  }
  return { ...save, cards: cards2 };
}
function evenChance({ save, uids, build, enemies: enemies2, rng, times = 24 }) {
  let won = 0;
  for (let i = 0; i < times; i++) {
    const sides2 = [build(swapped(save, uids, rng)), enemies2];
    if (playOut({ seed: rng.int(2147483647), sides: sides2, policies: [autoAction, autoAction] }).state.winner === 0) won++;
  }
  return won / times;
}

// js/game/social.js
var EVERY = { chat: 1500, wave: 1500, heart: 1500, snow: 1e3, hit: 250, met: 1e3 };
var MOST = { chat: 60, wave: 60, heart: 60, snow: 120, hit: 120, met: 40 };
var SOCIAL = Object.keys(MOST);
function cleanSocial(raw, ms = Infinity) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out = {}, since = Number.isFinite(ms) ? Math.max(0, ms) : Infinity;
  for (const k of SOCIAL) {
    const n = raw[k];
    if (!Number.isInteger(n) || n <= 0) continue;
    const take = Math.min(n, MOST[k], Math.floor(since / EVERY[k]));
    if (take > 0) out[k] = take;
  }
  return out;
}

// server/record.js
var MARKET = ["tradeList", "tradeCancel", "tradeBuy", "tradeBid", "bazaarSell", "bazaarBuy", "bazaarOrder", "bazaarCancel"];
var TRADE = /* @__PURE__ */ new Set([...MARKET, "marketGot", "swapOffer", "swapAccept", "swapCancel", "swapDecline"]);
var PLACE = {
  startBattle: "cave",
  farm: "cave",
  forestFight: "forest",
  forestClaim: "forest",
  startExpedition: "expeditions",
  fishCast: "water",
  fishAutoOn: "water",
  riverBottle: "water",
  riverDig: "water",
  otterWork: "water",
  otterBasket: "water",
  cook: "water",
  damTap: "water",
  hutGive: "water",
  hutTake: "water",
  hutReroll: "water",
  mineHit: "mine",
  minePut: "mine",
  mineDown: "mine",
  smelt: "mine",
  kitMake: "mine",
  stoneMake: "mine",
  orderFill: "mine",
  orderReroll: "mine",
  scrapSell: "mine",
  folkGive: "folk",
  folkClaim: "folk",
  giantHit: "giant",
  giantBuild: "giant",
  forestGrass: "forest",
  museumGive: "museum",
  museumWish: "museum",
  magicStar: "magic",
  magicDust: "magic",
  smithReroll: "smith",
  smithSmelt: "smith",
  jewelPolish: "smith",
  jewelMake: "smith",
  petBuy: "pets",
  petTagBuy: "pets",
  petFoodBuy: "pets",
  petFoodMake: "pets",
  petFeed: "pets",
  petPat: "pets",
  clothesBuy: "clothes",
  outfitBuy: "clothes",
  dry: "water",
  shedTake: "water",
  cookTake: "water",
  rackAdd: "water",
  panAdd: "water",
  buildRod: "water",
  buyPack: "shop",
  craft: "forge",
  upgrade: "forge",
  nightBuy: "night",
  leafPick: "night",
  mothCatch: "night",
  starCatch: "night",
  merchantTrade: "merchant",
  shake: "forage",
  pickGift: "forage",
  ...Object.fromEntries(MARKET.map((t) => [t, "market"])),
  ...Object.fromEntries(["Flip", "Slots", "Shell", "Wheel", "Roulette", "Deal", "HiLo", "Dice", "Duel"].map((g) => [`casino${g}`, "casino"]))
};
var TABLE = {
  casinoSlots: "slots",
  casinoWheel: "wheel",
  casinoShell: "shell",
  casinoFlip: "flip",
  casinoRoulette: "roulette",
  casinoDeal: "twentyone",
  casinoHit: "twentyone",
  casinoStand: "twentyone",
  casinoHiLo: "hilo",
  casinoDice: "dice",
  casinoDuel: "duel"
};
var ROUND = { flip: "flip", twentyone: "bj", hilo: "hl" };
var STEPS = [50, 100, 150, 200, 300, 500, 1e3, 2e3, 5e3, 6e4];
var SLOW_MS = 2e3;
var EVEN = [0.25, 0.75];
var FARM_LOOKS = 3;
function recorder() {
  const all = {};
  const me = { here: 1 };
  const cards2 = {};
  const stages = [];
  const later = [];
  const add = (to, key, n = 1) => {
    if (n) to[key] = key.startsWith("max.") ? Math.max(to[key] || 0, n) : (to[key] || 0) + n;
  };
  const cardOf2 = (mode, id) => cards2[`${mode}.${id}`] ||= { n: 0, w: 0, en: 0, ew: 0, ex: 0, dn: 0, dmg: 0, team: 0, taken: 0, heal: 0, alive: 0 };
  const gotOf = (result, after2) => (result?.cards || []).map((c) => c.id ? { id: c.id } : after2.cards[c.uid]).filter((c) => c && CARDS[c.id]);
  function packOut(op, result, after2) {
    if (!result) return;
    const p = result.up || op.pack;
    if (result.up) add(all, `pk.up.${op.pack}`);
    if (result.pack) add(all, `pk.p.${op.pack}.${result.pack}`);
    if (result.bonus) add(all, `pk.b.${p}.${result.bonus}`);
    add(all, `pk.n.${p}`);
    for (const c of gotOf(result, after2)) {
      add(all, `pk.r.${p}.${CARDS[c.id].rarity}`);
      add(all, `pk.c.${p}.${c.id}`);
      if (c.m) add(all, `pk.m.${p}.${c.m}`);
    }
  }
  function fought(mode, save, slots, n, w, chance = null) {
    const even = chance != null && chance >= EVEN[0] && chance <= EVEN[1];
    add(all, `fights.${mode}`, n);
    if (even) add(all, `even.${mode}`, n);
    for (const id of new Set(slots.flatMap((x) => [x.c, x.e, x.b]).map((uid) => save.cards[uid]?.id).filter(Boolean))) {
      const c = cardOf2(mode, id);
      c.n += n;
      c.w += w;
      if (even) {
        c.en += n;
        c.ew += w;
        c.ex += n * chance;
      }
    }
  }
  function looked(mode, fight) {
    const did = fightTally(fight);
    const mine = fight.state.units.filter((u) => u && u.side === 0);
    const team = mine.reduce((a, u) => a + did[u.id].dmg, 0);
    for (const u of mine) {
      const c = cardOf2(mode, u.cardId);
      c.dn++;
      c.team += team;
      c.alive += did[u.id].alive ? 1 : 0;
      for (const k of ["dmg", "taken", "heal"]) c[k] += did[u.id][k];
    }
  }
  function features(before2, after2, op, t, r, now) {
    const dust = (after2.dust || 0) - (before2.dust || 0);
    if (dust) add(all, `dust${dust > 0 ? "+" : "-"}.${t}`, Math.abs(dust));
    const n = (x) => Number.isFinite(x) ? x : 0;
    if (t === "orderFill" && typeof r.id === "string") add(all, `order.fill.${r.id}`);
    if (t === "orderReroll" && r && !r.error) add(all, "order.reroll");
    if (r.gift && (t === "orderFill" || t === "folkGive" || t === "folkClaim")) {
      const src = t === "orderFill" ? "order" : "folk";
      for (const [id, k] of Object.entries(r.gift.packs || {})) add(all, `gift.${src}.p.${id}`, n(k));
      for (const [id, k] of Object.entries(r.gift.cards || {})) add(all, `gift.${src}.c.${id}`, n(k));
      if (r.gift.dust > 0) add(all, `gift.${src}.dust`, n(r.gift.dust));
    }
    if (t === "giantHit") {
      add(all, "giant.swing");
      add(all, "giant.dmg", n(r.dealt));
      if (r.boulder) add(all, "giant.boulder");
      if (r.together) add(all, "giant.together");
      if (r.fell) add(all, "giant.fell");
    }
    if (t === "giantBuild" && r.used) add(all, "giant.build", n(r.pieces) || 1);
    if (t === "giantPrize" && !r.again) {
      add(all, r.escaped ? "giant.escaped" : r.coins || r.packs ? "giant.paid" : "giant.short");
      if (r.relic?.id) add(all, `giant.relic.${r.relic.id}`);
    }
    if ((t === "forestGrass" || t === "forestFight") && r.won !== void 0) {
      const ring = t === "forestGrass" ? op.ring : "old";
      add(all, `forest.n.${ring}`);
      if (r.won) add(all, `forest.won.${ring}`);
    }
    if (t === "forestClaim" && (r.pack || r.coins)) {
      add(all, "boss.claim");
      if (Array.isArray(op.party)) add(all, `boss.party.${op.party.length}`);
    }
    const mode = before2.battle?.mode;
    if (op.type === "finishBattle" && mode === "deep") {
      add(all, `deep.try.${before2.battle.stage}`);
      if (r.won) add(all, `deep.won.${before2.battle.stage}`);
      add(all, "deep.dust", n(r.dust));
    }
    if (t === "leaveBattle" && mode === "deep") add(all, "deep.left");
    if (t === "deepPrize" && !r.again && op.place) add(all, `deep.prize.${op.place}`);
    if (t === "minePrize" && !r.again && op.place) add(all, `mine.prize.${op.board}.${op.place}`);
    if (t === "fishCast") {
      add(all, `fish.cast.${op.water === "river" ? "river" : "lake"}`);
      if (r.bait) add(all, `fish.bait.${r.bait}`);
    }
    if (t === "fishReel" || t === "fishAuto") {
      const water2 = (t === "fishAuto" ? before2.fishing?.autoWater : before2.fishing?.pending?.water) === "river" ? "river" : "lake";
      const how = t === "fishAuto" ? "auto" : "hand";
      if (r.rarity) add(all, `fish.${r.caught ? "land" : "lost"}.${how}.${water2}.${r.rarity}`);
      if (r.caught && r.kind) add(all, `fish.kind.${r.kind}`);
      if (r.caught && r.kind === "pack" && typeof r.pack === "string") add(all, `fish.pack.${how}.${r.pack}`);
      if (r.caught && r.kind === "part" && typeof r.part === "string") add(all, `river.part.${r.part}`);
    }
    if (t === "otterBasket") for (const [id, k] of Object.entries(r.packs && typeof r.packs === "object" ? r.packs : {})) add(all, `fish.pack.otter.${id}`, n(k));
    if (t === "mineHit" && Array.isArray(r.finds)) {
      const RP = T.mining.rockPack, rock = RP ? [RP.pack, RP.advanced] : [];
      add(all, "mine.rocks", r.finds.length);
      for (const f of r.finds) for (const [id, k] of Object.entries(f?.packs || {})) if (rock.includes(id)) add(all, `mine.pack.${id}`, n(k));
      for (const f of r.finds) {
        if (f?.shard) add(all, "mine.shard");
        if (n(f?.stone) > 0) {
          const at2 = Number.isInteger(f.floor) ? f.floor : 1;
          add(all, `mine.stone.${at2}`);
          add(all, `mine.stone.added.${at2}`, n(f.stone));
        }
      }
    }
    if (t === "stoneMake" && Number.isInteger(r.to)) add(all, `stone.make.${r.to}`);
    const fxp = n(after2.fishing?.xp) - n(before2.fishing?.xp);
    if (fxp > 0) {
      add(all, "fish.xp", fxp);
      add(all, "fish.level", masteryLevel(after2.fishing.xp) - masteryLevel(before2.fishing.xp));
    }
    const RIVER = { otterWork: "otters", otterBasket: "basket", hutGive: "hut", damTap: "dam", dry: "shed", cook: "campfire", riverBottle: "bottle", riverDig: "dig", buildRod: "rod", buyOtterRod: "otterrod", rackAdd: "shedup", panAdd: "campfireup" };
    if (RIVER[t]) {
      const packs = Object.values(r.packs && typeof r.packs === "object" ? r.packs : {}).reduce((a, k) => a + n(k), 0) + (typeof r.pack === "string" ? 1 : 0);
      const got = (Array.isArray(r.cards) ? r.cards.length : 0) + packs + (t === "cook" ? n(r.n) : 0) + (Array.isArray(r.bait) ? n(r.bait[1]) : 0) + (r.piece ? 1 : 0);
      add(all, `river.n.${RIVER[t]}`);
      add(all, `river.got.${RIVER[t]}`, got);
      if (after2.coins > before2.coins) add(all, `river.coins.${RIVER[t]}`, after2.coins - before2.coins);
    }
    if (t === "cook" && r.dish) add(all, `river.dish.${r.dish}`, n(r.n) || 1);
    if (t === "buildRod" && typeof r.rod === "string") add(all, `river.rod.${r.rod}`);
    if (t === "museumGive" && r.find) {
      add(all, "museum.give");
      add(all, `museum.wing.${wingOf(r.find) || "other"}`);
    }
    if (t === "museumWish" && r.find) add(all, "museum.wish");
    if (t === "museumFirst" && r.find && !r.again) {
      add(all, "museum.first");
      add(all, "museum.first.coins", n(r.coins));
      add(all, "museum.first.dust", n(r.dust));
    }
    if (t === "magicStar" && r.stars) {
      add(all, `magic.star.${r.stars}`);
      if (r.copy) add(all, "magic.copy");
    }
    if (t === "magicDust") {
      add(all, "magic.dusted", n(r.n));
      add(all, "magic.dust", n(r.dust));
    }
    if (t === "upgrade" && r.from !== void 0) {
      const at2 = r.at || "forge", to = n(r.from) + 1;
      add(all, `up.${at2}.${to}.try`);
      if (r.ok) add(all, `up.${at2}.${to}.ok`);
      if (r.two) add(all, `up.${at2}.${to}.two`);
    }
    if (t === "craft" && typeof op.recipe === "string") add(all, `craft.${op.recipe}`);
    if (t === "smithReroll" && r.to) {
      const total = (q) => Object.values(q || {}).reduce((a, v) => a + n(v), 0);
      const d = total(r.to) - total(r.from);
      add(all, `reroll.${d > 0 ? "up" : d < 0 ? "down" : "same"}`);
    }
    if (t === "smithSmelt" && r.item) add(all, `smelt.hits.${n(r.hits)}`, Array.isArray(r.all) ? r.all.length : 1);
    if (t === "jewelPolish" && r.gem) add(all, `jewel.polish.${r.gem}`, n(r.n));
    if (t === "jewelMake" && r.item) add(all, `jewel.make.${r.item}`);
    if (t === "petBuy" && r.pet) add(all, `pet.buy.${r.pet}`);
    if (t === "petTagBuy" && r.tag) add(all, `pet.tag.${r.tag}`);
    if (t === "petFoodBuy" && r.price) add(all, "pet.bought.plain", n(op.n));
    if (t === "petFoodMake" && r.made && typeof op.recipe === "string") add(all, `pet.made.${op.recipe}`, n(r.made));
    if (t === "petFeed") {
      add(all, "pet.feed");
      if (r.grown) add(all, "pet.grown");
    }
    if (t === "petPat") add(all, `pet.pat.${r.pack ? "pack" : r.material ? "material" : "nothing"}`);
    if (t === "clothesBuy") {
      for (const id of Array.isArray(r.items) ? r.items : []) if (typeof id === "string") add(all, `clothes.${id}`);
    }
    if (t === "outfitBuy") add(all, "outfit.slot", n(r.slots) || 1);
    if (t === "merchantTrade" && r.offer) add(all, `merch.${merchantAt(now, T.merchants.graceMs)?.kind || "other"}`, n(r.times) || 1);
    if (t === "nightBuy" && r.item) add(all, `night.buy.${r.item}`);
    if (t === "leafPick") add(all, "night.leaf");
    if (t === "mothCatch" && r.dust) add(all, "night.moth");
    if (t === "starCatch" && r.kind) add(all, `night.star.${r.kind}`);
    if (t === "townGive" && r.used) {
      add(all, `town.give.${r.week}`);
      add(all, `town.pieces.${r.week}`, n(r.pieces));
    }
    if (t === "townMarks") {
      for (const p of r.paid || []) if (p?.mark) add(all, `town.mark.${p.mark}`);
    }
    if (t === "bingoLines") add(all, "bingo.line", (r.paid || []).length);
    const lv = n(after2.luck?.paid) - n(before2.luck?.paid);
    if (lv > 0) add(all, "luck.lv", lv);
    const lx = n(after2.luck?.xp) - n(before2.luck?.xp);
    if (lx > 0) add(all, "luck.xp", lx);
    if (t === "lendSet") add(all, op.uid ? "lend.set" : "lend.unset");
    if (t === "lendTake") add(all, "lend.take");
    if (t === "lendPaid") add(all, "lend.paid", n(r.n));
    if (op.type === "finishBattle" && r.helper) {
      add(all, "lend.fight");
      if (r.won) add(all, "lend.win");
    }
    if (t === "wearBadge" && r.badge) add(all, `badge.wear.${r.badge}`);
    for (const b of after2.badges || []) if (typeof b === "string" && !(before2.badges || []).includes(b)) add(all, `badge.got.${b}`);
    if (t === "seePlace" && typeof op.place === "string" && !(before2.seen || []).includes(op.place) && (after2.seen || []).includes(op.place)) add(all, `seen.${op.place}`);
    if (after2.settings?.lang === "en" || after2.settings?.lang === "es") add(me, `lang.${after2.settings.lang}`);
  }
  return {
    /** A move that was made: the save before and after it, the move and what it gave. */
    move(before2, after2, op, result, now) {
      const t = op.type === "finishBattle" && before2.battle?.mode === "daily" ? "dailyHunt" : op.type;
      const coins = after2.coins - before2.coins;
      add(all, `${TRADE.has(t) ? "trade" : "coin"}${coins > 0 ? "+" : "-"}.${t}`, Math.abs(coins));
      if (coins > 0) add(me, "max.coins", coins);
      const place = op.away ? null : t === "startBattle" && op.mode === "deep" ? "deep" : PLACE[t];
      if (place) add(me, place);
      if (t === "openPack") {
        add(all, `pack-.${op.pack}`);
        add(me, "opened");
        packOut(op, result, after2);
      }
      if (t === "shake") {
        add(all, `shake.n.${op.scene}.${op.kind}`);
        add(all, `shake.tier.${op.kind}.${result?.tier || "none"}`);
        for (const c of gotOf(result, after2)) add(all, `shake.got.${c.id}`);
      }
      if (after2.folk?.day && after2.folk.day !== before2.folk?.day && featureOn("folk")) {
        for (const j of Object.values(folkJobs(after2, after2.folk.day))) {
          add(all, `folk.offer.${j.who}`);
          if (j.task) add(all, `folk.task.offer.${j.task}`);
          if (j.kind === "ask") {
            add(all, `folk.asked.${j.id}`);
            add(all, `folk.askedn.${j.id}`, j.n);
          }
        }
      }
      if ((t === "folkGive" || t === "folkClaim") && result?.who) {
        add(all, `folk.done.${result.who}`);
        add(all, "folk.xp", result.xp || 0);
        const task = folkJobs(after2, after2.folk.day)[result.who]?.task;
        if (task) add(all, `folk.task.done.${task}`);
        for (const [id, k] of Object.entries(result.pay?.cards || {})) add(all, `folk.pay.c.${id}`, k);
        for (const [id, k] of Object.entries(result.pay?.packs || {})) add(all, `folk.pay.p.${id}`, k);
      }
      features(before2, after2, op, t, result || {}, now);
      if (t === "rateArt") {
        const was = before2.artVotes?.[op.card] || 0, now_ = after2.artVotes?.[op.card] || 0;
        if (was !== now_) {
          if (was) add(all, `art.${was > 0 ? "up" : "down"}.${op.card}`, -1);
          if (now_) add(all, `art.${now_ > 0 ? "up" : "down"}.${op.card}`, 1);
        }
      }
      if (TABLE[t]) {
        const g = TABLE[t], a = before2.casino?.ever || { bet: 0, net: 0 }, b = after2.casino?.ever || a;
        const bet = b.bet - a.bet, back = b.net - a.net + bet;
        if (op.free) {
          add(all, `chip.${g}.free`);
          add(all, `chip.${g}.gift`, back);
        } else {
          if (bet) {
            add(all, `chip.${g}.n`);
            add(me, `casino.${g}`);
          }
          add(all, `chip.${g}.bet`, bet);
          add(all, `chip.${g}.back`, back);
          if (back) add(all, `max.win.${g}`, Math.max(0, back - (bet || before2.casino?.[ROUND[g]]?.bet || 0)));
        }
      }
      for (const k of Object.keys(after2.packs)) {
        const got = after2.packs[k] - (before2.packs[k] || 0);
        if (got > 0) add(all, `pack+.${k}.${t}`, got);
      }
      if (!TRADE.has(t)) {
        for (const uid of Object.keys(before2.cards)) if (!after2.cards[uid]) add(all, `gone.${t}.${before2.cards[uid].id}`);
        const a = before2.stacks || {}, b = after2.stacks || {};
        const gift = (t === "folkGive" || t === "orderFill") && result?.gift?.cards ? result.gift.cards : {};
        for (const id of /* @__PURE__ */ new Set([...Object.keys(a), ...Object.keys(b)])) {
          const got = Object.hasOwn(gift, id) && gift[id] > 0 ? gift[id] : 0;
          const d = (b[id] || 0) - (a[id] || 0) - got;
          if (got) add(all, `in.${id}`, got);
          if (d > 0) add(all, `in.${id}`, d);
          if (d < 0) add(all, `out.${t}.${id}`, -d);
        }
      }
      if ((op.type === "finishBattle" || t === "leaveBattle") && before2.battle) {
        const b = before2.battle;
        if (b.mode === "trail" && b.stage === before2.progress.cleared + 1) stages.push({ stage: b.stage, won: op.type === "finishBattle" && !!result.won });
        if (op.type === "finishBattle") later.push(() => {
          const chance = evenChance({ save: before2, uids: squadUids(before2), build: (s) => squadUnits(s).map((u) => furious(u, s, now)), enemies: b.sides[1], rng: makeRng(b.seed) });
          fought("hand", before2, before2.squad, 1, result.won ? 1 : 0, chance);
          looked("hand", replay({ ...b, enemy: autoAction }));
        });
      }
      if (t === "forestFight" || t === "forestGrass") later.push(() => {
        const slot = buddyOf(before2, awayUids(before2));
        const chance = evenChance({ save: before2, uids: Object.values(slot).filter(Boolean), build: (s) => [furious(buddyUnit(s, awayUids(s)), s, now)], enemies: result.sides[1], rng: makeRng(result.seed) });
        fought("forest", before2, [slot], 1, result.won ? 1 : 0, chance);
        looked("forest", playOut({ seed: result.seed, sides: result.sides, policies: [autoAction, autoAction] }));
      });
      if (t === "tick" && result.fought > 0) later.push(() => {
        fought("farm", before2, before2.squad, result.fought, result.wins);
        for (const f of (result.fights || []).slice(0, FARM_LOOKS)) looked("farm", playOut({ seed: f.seed, sides: f.sides, policies: [autoAction, autoAction] }));
      });
    },
    /** A move that was refused. */
    refused() {
      add(all, "refused");
      add(me, "refused");
    },
    /** What the player did with the others, as their page counted it (`raw`), `ms` after their last request: only as much
     *  as could be done in that time (js/game/social.js cleanSocial). */
    social(raw, ms) {
      for (const [k, n] of Object.entries(cleanSocial(raw, ms))) {
        add(all, `social.${k}`, n);
        add(me, `social.${k}`, n);
      }
    },
    /** How long the request took, and the first move in it. */
    took(ms, first) {
      add(all, "move.n");
      add(all, `move.${STEPS.find((s) => ms <= s) ?? STEPS.at(-1)}`);
      if (ms > SLOW_MS) add(all, "move.slow");
      add(all, `max.ms.${first || "none"}`, Math.round(ms));
    },
    /** Everything counted, as db.statsAdd takes it. (The work put off is done here, once.) */
    rows() {
      for (const f of later.splice(0)) f();
      return { all, me, cards: cards2, stages };
    }
  };
}

// server/lend.js
var DAY_MS = 864e5;
var sinceOf = (now) => now - T.lend.seenDays * DAY_MS;
var on = () => featureOn("lend");
async function quiet(call) {
  try {
    return await call();
  } catch {
    return null;
  }
}
async function lendLook(user, verified, db, now) {
  if (!on()) return { result: { now, helpers: [], mine: null } };
  if (!verified) return { result: { now, verified: false, helpers: [], mine: null } };
  const rows = await quiet(() => db.lendList(sinceOf(now), T.lend.most + 1));
  if (!rows) return { error: "Your friends' helpers cannot be seen now. Try again later." };
  const week = weekKey(now);
  const own = rows.find((r) => r.user === user) || await quiet(() => db.lendMine(user));
  const helpers = rows.filter((r) => r.user !== user).slice(0, T.lend.most).flatMap((r) => {
    const h = helperFrom(r.helper, r.helper?.cards);
    const full = r.week === week && Number(r.wins) >= weekWins();
    return h && typeof r.handle === "string" ? [{ to: r.handle, name: String(r.name || ""), c: h.c, e: h.e, b: h.b, full }] : [];
  });
  return { result: { now, verified: true, week, helpers, mine: { wins: own && own.week === week ? Number(own.wins) || 0 : 0, most: weekWins() } } };
}
async function lendFight(op, { user, verified, save, db, now }) {
  if (!on() || !verified || !helperFights(save, op.mode)) return;
  let got;
  try {
    got = await db.lendGet(lendOf(save).take, sinceOf(now));
  } catch {
    return;
  }
  const h = got && got.user !== user ? helperFrom(got.helper, got.cards) : null;
  if (!h) {
    op.gone = true;
    return;
  }
  op.helper = { to: lendOf(save).take, name: String(got.name || ""), c: h.c, e: h.e, b: h.b };
}
async function lendWon(helper, { user, verified, save, db, now }) {
  if (!on() || !verified || typeof helper?.to !== "string") return;
  await quiet(() => db.lendWin(helper.to, user, profileOf(save).name, weekKey(now), weekWins()));
}
async function lendSettle(save, user, verified, db, now, made2, put) {
  if (!on() || !lendDue(save, now)) return;
  if (verified && lendOf(save).uid) await quiet(() => db.lendSet(user, { handle: friendHandle(user), name: profileOf(save).name, helper: lendRow(save, awayUids(save)), now }));
  const r = await quiet(() => db.lendMine(user));
  if (!r) {
    put({ ...save, lend: { ...lendOf(save), lookAt: now } });
    return;
  }
  made2({ type: "lendPaid", total: Number(r.total) || 0, week: r.week || "", wins: Number(r.wins) || 0, by: Array.isArray(r.by) ? r.by : [], id: r.id ?? null });
}
var lendSeen = (save) => lendKey(profileOf(save).name, lendRow(save, awayUids(save)));
async function lendShare(save, user, verified, before2, db, now) {
  if (!on() || !verified || lendSeen(save) === before2) return;
  await quiet(() => db.lendSet(user, { handle: friendHandle(user), name: profileOf(save).name, helper: lendRow(save, awayUids(save)), now }));
}

// server/play.js
var MOVES = {
  tradeList: ["uid", "price", "auction", "hours"],
  tradeCancel: ["id"],
  tradeBuy: ["id"],
  tradeBid: ["id", "amount"],
  bazaarSell: ["item", "qty", "least"],
  bazaarBuy: ["item", "qty", "most"],
  bazaarOrder: ["item", "side", "price", "qty"],
  bazaarCancel: ["id"],
  openPack: ["pack"],
  buyPack: ["pack"],
  openAdvent: ["day"],
  openPresent: [],
  setSquad: ["slot", "role", "uid"],
  autoSquad: [],
  setTeam: ["team"],
  craft: ["recipe"],
  feed: ["target", "fodder"],
  lockCard: ["uid", "on"],
  setLoadout: ["no", "cards"],
  rateArt: ["card", "vote"],
  startBattle: ["mode", "stage"],
  battleAction: ["action"],
  finishBattle: [],
  leaveBattle: [],
  farm: ["on", "stage"],
  startExpedition: ["tier", "cards"],
  claimExpedition: ["no"],
  dismissAway: [],
  setting: ["key", "value"],
  setProfile: ["name", "look", "hat"],
  wearBadge: ["badge"],
  // (a badge worn by the name: js/game/sheet.js BADGES)
  clothesBuy: ["items"],
  outfitSave: ["slot", "look", "hat"],
  outfitBuy: [],
  petBuy: ["pet"],
  petTagBuy: ["tag"],
  petFoodBuy: ["n"],
  petFoodMake: ["recipe", "n", "fish"],
  petFollow: ["pet"],
  petTag: ["pet", "tag"],
  petFeed: ["meal"],
  petPat: [],
  forestBuddy: ["uid"],
  forestFight: ["spot", "gen"],
  forestGrass: ["ring"],
  forestClaim: ["boss", "attempt"],
  pickGift: ["scene", "slot", "gen"],
  eventBuy: ["item"],
  nightBuy: ["item"],
  useItem: ["item", "uid"],
  readLetters: [],
  dropClaimed: [],
  dropLetters: ["kinds", "upTo"],
  claimLetter: ["at", "kind", "board"],
  bookClaim: ["kind", "id"],
  // (a whole row or family page of the Library's Index: js/game/book.js)
  seePlace: ["place"],
  upgrade: ["uid", "charm", "at"],
  smithReroll: ["uid", "charm"],
  smithSmelt: ["uid", "uids", "hits"],
  jewelPolish: ["gem", "n"],
  jewelMake: ["item"],
  magicDust: ["uids"],
  magicStar: ["uid", "copy"],
  museumGive: ["find", "uid"],
  museumWish: ["n"],
  museumClaim: [],
  folkGive: ["who"],
  folkClaim: ["who"],
  townGive: ["items", "project"],
  giantHit: [],
  giantBuild: ["items"],
  // (the catapult in Giant's Hollow: js/game/giant.js)
  fishCast: ["water", "at"],
  fishReel: ["hits"],
  fishAuto: [],
  fishAutoOn: ["water"],
  sellFish: ["id"],
  buyRod: ["rod", "water"],
  buyBait: ["bait", "n", "water"],
  setBait: ["bait"],
  shake: ["scene", "kind", "slot", "gen"],
  mineHit: ["hits", "blast", "tool", "dir", "day", "floor"],
  mineUse: ["kind", "day", "floor"],
  // (an item of the deep floors used where the player is: js/game/mineitems.js)
  minePut: ["kind", "cells", "day", "floor"],
  mineDown: ["floor", "day"],
  smelt: ["item", "n"],
  kitMake: ["kind", "n"],
  orderFill: ["slot", "id"],
  orderReroll: ["slot", "id"],
  scrapSell: ["id", "n"],
  pickMake: ["pick"],
  // (a pickaxe made at the tool shed: js/game/pickaxes.js)
  stoneMake: [],
  // (the Fortune Stone made, or raised a step, at the tool shed: js/game/fortune.js)
  // night life's own (js/game/nightlife.js): moonleaf in the Forest, moths by the lamps, shooting stars
  leafPick: ["spot"],
  mothCatch: ["scene", "lamp"],
  starCatch: ["star"],
  openGeode: ["uid", "id"],
  merchantTrade: ["visit", "offer", "cards", "times"],
  casinoBuy: ["n"],
  casinoCash: ["n"],
  casinoFlip: ["bet", "call", "again", "take"],
  casinoSlots: ["bet"],
  casinoShell: ["bet", "cup"],
  casinoWheel: ["free", "times"],
  casinoRoulette: ["bets"],
  casinoDrink: ["drink"],
  casinoDeal: ["bet"],
  casinoHit: [],
  casinoStand: [],
  casinoHiLo: ["bet", "guess", "take"],
  casinoDice: ["bet", "on"],
  casinoDuel: ["bet", "uid", "lend"],
  // the River (js/game/river.js)
  buildRod: ["rod"],
  // (which rod of the mill's workshop: none, the Leaping Salmon Rod)
  buyOtterRod: ["rod"],
  otterWork: ["no"],
  otterStop: [],
  otterBasket: [],
  riverBottle: [],
  riverDig: ["spot"],
  hutGive: ["slot", "id"],
  // (the old fisher's board: js/game/river.js fisherBoard)
  hutTake: ["slot", "id"],
  hutReroll: ["slot", "id"],
  dry: ["wood", "n"],
  shedTake: ["rack"],
  rackAdd: [],
  damTap: [],
  cook: ["dish", "n"],
  cookTake: ["pan"],
  panAdd: [],
  // the post box (gifts and swaps with a friend: js/game/trade.js)
  swapOffer: ["to", "give", "ask"],
  swapAccept: ["id"],
  swapCancel: ["id"],
  swapDecline: ["id"],
  // helpers lent to friends (js/game/lend.js, server/lend.js)
  lendSet: ["uid"],
  lendTake: ["to"]
};
var MINTS = [
  "openPack",
  "claimExpedition",
  "craft",
  "forestFight",
  "forestGrass",
  "forestClaim",
  "eventBuy",
  "nightBuy",
  "fishReel",
  "fishAuto",
  "payOwed",
  "shake",
  "openGeode",
  "merchantTrade",
  "otterBasket",
  "riverDig",
  "hutGive",
  "damTap",
  "shedTake",
  "dry",
  "starCatch",
  "stoneMake"
];
var DICE = ["openPack", "upgrade", "smithReroll", "smithSmelt", "craft", "eventBuy", "nightBuy", "merchantTrade", "claimExpedition", "petPat", "shake", "leafPick", "mothCatch", "starCatch", "forestGrass", "forestFight"];
var OTTER_SEEN_MS = 60 * 60 * 1e3;
var MAX_MOVES = 400;
var FIND_MS = 24 * 3600 * 1e3;
var MINT_MAX = 12;
async function mintAll(db, user, counts) {
  const out = [];
  for (let i = 0; i < counts.length; i += MINT_MAX) out.push(...await db.mint(user, counts.slice(i, i + MINT_MAX)));
  return out;
}
var dateKeyOf = (now) => new Date(now).toISOString().slice(0, 10);
function plain(v, depth = 0) {
  if (typeof v === "string") return !BUILT_IN.has(v);
  if (v === null || typeof v !== "object") return true;
  if (depth >= 4) return false;
  if (Array.isArray(v)) return v.length <= 5e3 && v.every((x) => plain(x, depth + 1));
  const keys = Object.keys(v);
  return keys.length <= 200 && keys.every((k) => !BUILT_IN.has(k) && plain(v[k], depth + 1));
}
function refusal(e) {
  if (e?.constructor === Error) return e.message;
  return "That move went wrong, and was not made.";
}
function clean(op) {
  if (!Object.hasOwn(MOVES, op?.type)) return null;
  const fields = MOVES[op.type];
  const out = { type: op.type };
  for (const key of fields) if (op[key] !== void 0) out[key] = op[key];
  if (!plain(out)) return null;
  if (out.type === "setting" && out.key === "xps") return typeof out.value === "string" && /^(?:[a-z]{1,8}(?:,[a-z]{1,8}){0,11})?$/.test(out.value) ? out : null;
  if (out.type === "setting" && !(out.key === "speed" && (out.value === 1 || out.value === 2) || out.key === "finds" && ["card", "line", "chat"].includes(out.value) || out.key === "chat" && (out.value === "one" || out.value === "two") || out.key === "aura" && (out.value === "on" || out.value === "off") || out.key === "lang" && ["en", "es"].includes(out.value) || out.key === "wallet" && typeof out.value === "string" && out.value.length <= 40 && (out.value === "" || out.value.split(",").every((k) => ["dust", "chips", "event", "packs"].includes(k))))) return null;
  return out;
}
var SWITCH_MS = 15 * 1e3;
var SWITCH_FRESH_MS = 2 * 1e3;
var switchRead = { at: -Infinity, off: [...STARTS_OFF], next: null };
async function switchesNow(db, now, fresh = false) {
  if (now - switchRead.at < (fresh ? SWITCH_FRESH_MS : SWITCH_MS) && now >= switchRead.at) return switchRead.off;
  try {
    switchRead = { at: now, off: await offNow(db), next: await db.nextUpdate?.() ?? null };
  } catch {
    switchRead = { ...switchRead, at: now };
  }
  return switchRead.off;
}
var otherVersion = (ver) => ver !== void 0 && ver !== VERSION;
async function offNow(db) {
  const off = (await db.switchesOff?.() || []).filter((id) => id !== NEXT_UPDATE);
  if (!STARTS_OFF.length) return off;
  const on2 = new Set(await db.switchesOn?.() || []);
  return [...off, ...STARTS_OFF.filter((id) => !on2.has(id) && !off.includes(id))];
}
var BUILT_MS = 60 * 1e3;
var builtRead = -Infinity;
async function builtNow(db, now) {
  if (!(featureOn("town") || featureOn("buildings")) || now - builtRead < BUILT_MS && now >= builtRead) return;
  builtRead = now;
  const got = await quiet2(() => db.townNow());
  if (got) {
    setBuilt(got.built);
    setTownPick(got.pick);
    setTownBegun(got.begun);
  }
}
async function townBuild(db, st, now) {
  if (st.reached < T.town.marks.length || builtList().includes(st.order.project) || !isBuilding(st.order.project)) return;
  const ids = await quiet2(() => db.townBuild(st.order.project, weekKey(now)));
  if (ids) setBuilt(ids);
}
async function play(args) {
  const off = await switchesNow(args.db, args.now, Array.isArray(args.ops) && args.ops.some((o) => o?.type === "switchLook"));
  setLiveOff(off);
  if (otherVersion(args.ver)) return { status: 200, body: { v: SAVE_VERSION, ver: VERSION, results: [], now: args.now, off, next: switchRead.next } };
  await builtNow(args.db, args.now);
  const out = await playMoves(args);
  if (out.status === 200 && out.body) Object.assign(out.body, { off, ver: VERSION, next: switchRead.next, built: builtList(), ...townPick() ? { townPick: townPick() } : {}, ...townBegun().length ? { townBegun: townBegun() } : {} });
  return out;
}
async function playMoves({ user, verified = false, ops, db, now, seed, base = null, seat = null, social = null, defer = (f) => f() }) {
  let listedNow = [];
  let boughtNow = [];
  let bidNow = [];
  let placedNow = [];
  let cancelledNow = [];
  let swapped2 = false;
  const begun = clock();
  if (!Array.isArray(ops) || ops.length > MAX_MOVES) return { status: 400, body: { error: "Too many moves at once." } };
  const mail = { n: 0 };
  if (ops.length && ops.every((o) => LOOKS.has(o?.type))) {
    const results = [];
    for (const raw of ops) {
      try {
        results.push(await look(raw, { user, verified, db, now, dateKey: dateKeyOf(now), mail }));
      } catch (e) {
        if (e.constructor !== Error) throw e;
        results.push({ error: e.message });
        break;
      }
    }
    return { status: 200, body: { v: SAVE_VERSION, results, now } };
  }
  const t0 = performance.now();
  const rec = recorder();
  const row = await db.lock(user, now, () => newSave(seed(), now));
  if (!row) return { status: 409, body: { error: "Another move is still being worked on. Try again." } };
  try {
    const before2 = printsOf(row.inline ? {} : row.data?.cards);
    let save = migrate(row.data);
    if (row.data?.v < OWN_COUNTS) save = await recount(save, user, db);
    if (typeof seat === "string" && SEAT.test(seat)) {
      const seats = save.seats || { now: null, gone: [] };
      if (seats.gone.includes(seat)) {
        await db.unlock(user, now);
        return { status: 423, body: { error: ELSEWHERE, elsewhere: true } };
      }
      if (seats.now !== seat) save.seats = { now: seat, gone: [seats.now, ...seats.gone].filter(Boolean).slice(0, SEATS_KEPT) };
    }
    const ctx = { now, dateKey: dateKeyOf(now) };
    const lendBefore = lendSeen(save);
    const lendWins = [];
    try {
      rec.social(social, now - (save.clock?.lastSeen ?? now));
    } catch {
    }
    const made2 = (op) => {
      const out = applyOp(save, op, ctx);
      try {
        rec.move(save, out.save, op, out.result, now);
      } catch {
      }
      save = out.save;
      return out;
    };
    made2({ type: "tick", wall: now, visible: true, exact: true });
    if (Object.keys(save.owed || {}).length) {
      const counts = mintPlan(save, { type: "payOwed" }, now);
      made2({ type: "payOwed", serials: await mintAll(db, user, counts) });
    }
    if (save.forest?.joined) {
      save = await payBoss(save, user, db, now, ctx, (a, b, op, r) => {
        try {
          rec.move(a, b, { ...op, away: true }, r, now);
        } catch {
        }
      });
    }
    let boardNew = false;
    if (save.fishing.boardDay !== ctx.dateKey) {
      const due = await quiet2(() => db.boardPrizes(user, ctx.dateKey));
      if (due) {
        for (const p of due) made2({ type: "boardPrize", board: p.board, day: p.day, place: p.place || 1, of: p.of ?? null });
        save.fishing.boardDay = ctx.dateKey;
        boardNew = true;
      }
    }
    let casinoNew = false;
    if (save.casino.boardDay !== ctx.dateKey) {
      const due = await quiet2(() => db.casinoPrizes(user, ctx.dateKey));
      if (due) {
        for (const p of due) made2({ type: "casinoPrize", board: p.board, day: p.day, place: p.place, of: p.of ?? null });
        save.casino.boardDay = ctx.dateKey;
        casinoNew = true;
      }
    }
    let mineNew = false;
    if (save.mining.boardDay !== ctx.dateKey) {
      const due = await quiet2(() => db.minePrizes(user, ctx.dateKey));
      if (due) {
        for (const p of due) made2({ type: "minePrize", board: p.board, day: p.day, place: p.place, of: p.of ?? null });
        save.mining.boardDay = ctx.dateKey;
        mineNew = true;
      }
    }
    let deepNew = false;
    const week = weekKey(now);
    if (save.deep.boardWeek !== week) {
      const due = await quiet2(() => db.deepPrizes(user, week));
      if (due) {
        for (const p of due) made2({ type: "deepPrize", week: p.week, place: p.place, of: p.of ?? null });
        save.deep.boardWeek = week;
        deepNew = true;
      }
    }
    const townParts = save.town?.parts || {};
    const townLegacy = Object.keys(ORDER_WEEK).find((p) => !townParts[p] && Object.keys(townParts).some((k) => /^\d{4}-\d{2}-\d{2}$/.test(k) && k > ORDER_WEEK[p]));
    let townBefore;
    if (townLegacy) {
      const rows = await quiet2(() => db.townLook(ORDER_WEEK[townLegacy]));
      if (rows) {
        const st = townState(ORDER_WEEK[townLegacy], rows, user);
        townBefore = st.mine >= T.town.least ? st.reached : 0;
      }
    }
    const townTo = townDueKey(save.town, now) || (townBefore !== void 0 ? townLegacy : null);
    if (townTo) {
      const rows = await quiet2(() => db.townLook(townTo));
      if (rows) {
        const st = townState(townTo, rows, user);
        await townBuild(db, st, now);
        made2({
          type: "townMarks",
          week: townTo,
          reached: st.reached,
          pts: st.mine,
          letter: true,
          closed: !townPosted(now).includes(townTo),
          ...builtList().includes(townTo) ? { settled: true } : {},
          ...townTo === townLegacy && townBefore !== void 0 ? { before: townBefore } : {}
        });
      }
    }
    if (featureOn("bingo")) {
      for (const bw of bingoDue(save, now)) {
        const rows = await quiet2(() => db.bingoLook(bw));
        if (rows) made2({ type: "bingoLines", week: bw, done: bingoBoard(bw, rows, user).done, letter: true, closed: bw !== week });
      }
    }
    if (giantDue(save, now) || ops.some((o) => o?.type === "giantClaim") && now - giantOf(save).lookAt >= GIANT_CLAIM_MS) await giantSettle(save, user, db, now, made2, (s) => {
      save = s;
    });
    await lendSettle(save, user, verified, db, now, made2, (s) => {
      save = s;
    });
    let owedGiven = [];
    if (!("owed" in row)) await quiet2(() => db.marketSweep(now));
    const owed = "owed" in row ? row.owed : await quiet2(() => db.marketOwed(user));
    if (owed?.length) {
      made2({ type: "marketGot", rows: owed });
      owedGiven = owed.map((r) => r.id);
    }
    const statsBefore = JSON.stringify([dayStats(save, ctx.dateKey), everStats(save)]);
    const casinoBefore = JSON.stringify(casinoStats(save, ctx.dateKey));
    const mineBefore = JSON.stringify(mineStats(save, ctx.dateKey));
    const deepBefore = JSON.stringify(deepRow(save, now));
    const otterBefore = JSON.stringify(otterRow(save, now));
    const results = [];
    const doneOf = (page) => save.sent.find((x) => x[0] === page)?.[1] ?? -1;
    const markDone = (page, seq) => {
      save = { ...save, sent: [...save.sent.filter((x) => x[0] !== page), [page, seq]].slice(-5) };
    };
    for (const raw of ops) {
      const numbered = typeof raw?.page === "string" && raw.page.length >= 4 && raw.page.length <= 24 && Number.isSafeInteger(raw.seq) && raw.seq >= 0;
      if (numbered && raw.seq <= doneOf(raw.page)) {
        results.push({ result: {}, again: true });
        continue;
      }
      if (results.length && clock() - begun > MOVES_MS) {
        results.push({ error: TOO_LONG });
        break;
      }
      if (raw?.type === "restart") {
        const leads = await quiet2(() => db.tradeLeading(user));
        const forgot = await quiet2(() => db.marketForget(user));
        if (!forgot) for (const o of await quiet2(() => db.bazaarMine(user)) || []) await quiet2(() => db.bazaarCancel(o.id, user));
        const firsts = (await quiet2(() => db.museumFirsts()) || []).filter((r) => r.user === user).map((r) => r.find);
        await quiet2(() => db.swapForget?.(user));
        save = startOver(save, newSave(seed(), now), leads || [], firsts);
        if (numbered) markDone(raw.page, raw.seq);
        results.push({ result: {} });
        continue;
      }
      if (LOOKS.has(raw?.type)) {
        try {
          results.push(await look(raw, { user, verified, db, now, dateKey: ctx.dateKey, mail }));
        } catch (e) {
          results.push({ error: refusal(e) });
          break;
        }
        continue;
      }
      if (raw?.type === "giantClaim") {
        if (numbered) markDone(raw.page, raw.seq);
        results.push({ result: { giant: giantOf(save) } });
        continue;
      }
      if (raw?.type === "forestJoin") {
        try {
          await forestJoin(save, user, raw.boss, db, now);
          results.push({ result: await forestLook(user, db, now) });
        } catch (e) {
          results.push({ error: refusal(e) });
          break;
        }
        continue;
      }
      const op = clean(raw);
      if (!op) {
        results.push({ error: "That move is not allowed." });
        break;
      }
      const marks = [listedNow.length, boughtNow.length, bidNow.length, placedNow.length, cancelledNow.length];
      if (LUCK[op.type]) op.luck = Array.from({ length: LUCK[op.type] }, () => luckOf2(seed()));
      if (DICE.includes(op.type)) op.luck = [luckOf2(seed())];
      if (op.type === "casinoWheel") op.verified = verified;
      try {
        if (op.type === "forestFight") {
          if (!Number.isInteger(op.spot) || !Number.isInteger(op.gen)) throw new Error("There is no such creature.");
          applyOp(save, { ...op, taken: true, serials: mintPlan(save, op, now).map((_, i) => Number.MAX_SAFE_INTEGER - i) }, ctx);
          if (!await db.forestTake(op.spot, op.gen, now, T.forest.respawnMs)) throw new Error("Someone else got to it first.");
          op.taken = true;
        }
        if (op.type === "pickGift") {
          applyOp(save, { ...op, taken: true }, ctx);
          const ev = eventAt(now);
          if (!await db.giftTake(`${ev.id}/${giftKey(op.scene, op.slot)}`, op.gen, now, ev.gifts.respawnMs)) throw new Error("Someone got to it first.");
          op.taken = true;
        }
        if (op.type === "shake") {
          if (typeof op.scene !== "string" || typeof op.kind !== "string" || !Number.isInteger(op.slot) || !Number.isInteger(op.gen)) throw new Error("There is nothing to shake there.");
          applyOp(save, { ...op, taken: true, serials: mintPlan(save, op, now).map((_, i) => Number.MAX_SAFE_INTEGER - i) }, ctx);
          if (verified) await quiet2(() => db.seen(user, now));
          if (!await db.shakeTake(shakeKey(op.scene, op.kind, op.slot), op.gen, now, await shakeRespawn(db, now))) throw new Error("Someone got to it first.");
          op.taken = true;
        }
        if ((op.type === "mineHit" || op.type === "minePut" || op.type === "mineDown" || op.type === "mineUse") && mineTooMany(mail, "mineMoves")) throw new Error(TOO_MANY);
        if (op.type === "mineHit") await mineDig(save, user, op, db, now, ctx);
        if (op.type === "mineHit") {
          const counts = mintPlan(save, op, now);
          if (counts.length) {
            applyOp(save, { ...op, serials: counts.map((_, i) => Number.MAX_SAFE_INTEGER - i) }, ctx);
            op.serials = await mintAll(db, user, counts);
          }
        }
        if (op.type === "mineDown") await mineDownDo(save, op, db, ctx);
        if (op.type === "minePut") await minePutDo(save, user, op, db, ctx);
        if (op.type === "mineUse") await mineUseDo(save, user, op, db, ctx);
        if (op.type === "forestClaim") {
          const boss = await bossFor(op.boss, db, now);
          const at2 = boss && bossState(boss, await db.forestJoins(boss.id), now).attempts.find((a) => a.attempt === op.attempt);
          if (!at2 || !at2.started || !at2.members.some((m) => m.user === user)) throw new Error("You were not in that fight.");
          op.party = at2.members.map((m) => m.unit);
          if (Number.isFinite(boss.start)) op.start = boss.start;
        }
        let townAfter = null;
        if (op.type === "townGive") {
          const { result } = applyOp(save, op, ctx);
          const order = townOrder(result.week);
          const r = await quiet2(() => db.townGive(user, profileOf(save).name, result.week, result.asked, Object.fromEntries(order.rows.map((x) => [x.id, x.need]))));
          if (!r) throw new Error("The town board cannot be reached now. Try again.");
          townAfter = townState(result.week, r.rows, user);
          op.used = r.used;
          op.pts = townAfter.mine;
          op.project = result.week;
          setTownBegun([...townBegun(), result.week]);
        }
        let builtAfter = null;
        if (op.type === "giantBuild") {
          const g = await giantCall(() => giantShared(db, now, true));
          if (g.fellAt != null) throw new Error("The Giant is down. Build the catapult when the next one comes.");
          op.week = g.week;
          const { result } = applyOp(save, op, ctx);
          const caps = Object.fromEntries(catapultRows().map((r2) => [r2.id, r2.need]));
          const r = await quiet2(() => db.giantBuild(user, profileOf(save).name, result.week, result.asked, caps));
          if (!r) throw new Error("The catapult cannot be reached now. Try again.");
          op.used = r.used;
          builtAfter = catapultState(r.rows, user);
        }
        if (TRADES.includes(op.type)) op.verified = verified;
        if (op.type === "tradeList") {
          const { result } = applyOp(save, op, ctx);
          const ends = now + upFor(!!op.auction, op.hours);
          const id = await market2(() => db.tradeAdd({ seller: user, name: profileOf(save).name, count: countOf(result.card.id, result.card.m), ...listingOf(result.card, op.price), auction: !!op.auction, listed: now, ends }));
          listedNow.push(id);
          op.listing = { id, ends };
        }
        if (op.type === "tradeCancel") {
          applyOp(save, op, ctx);
          if (!await market2(() => db.tradeCancel(op.id, user))) throw new Error("That card was just bought, or its time is up: it comes back by itself.");
          cancelledNow.push({ id: op.id });
          op.back = true;
        }
        if (op.type === "tradeBuy") {
          const l = await market2(() => db.tradeGet(op.id, now));
          if (!l) throw new Error("That card is gone from the Market.");
          if (l.seller === user) throw new Error("That card is yours.");
          if (l.auction) throw new Error("That card is up for auction: bid on it.");
          applyOp(save, { ...op, price: l.price }, ctx);
          const got = await market2(() => db.tradeBuy(op.id, user, now, profileOf(save).name));
          if (!got) throw new Error("Somebody bought it first.");
          boughtNow.push(op.id);
          op.listing = got;
        }
        if (op.type === "tradeBid") {
          applyOp(save, op, ctx);
          const r = await market2(() => db.tradeBid(op.id, user, profileOf(save).name, op.amount, now));
          if (r.why) throw new Error(r.why);
          bidNow.push({ id: op.id, amount: op.amount });
          op.bid = { ends: r.ends };
        }
        if (op.type === "bazaarSell") {
          applyOp(save, op, ctx);
          const r = await market2(() => db.bazaarTrade({ user, name: profileOf(save).name, item: op.item, side: "sell", price: op.least, qty: op.qty, rest: false, now }));
          if (!r.fills.length) throw new Error("Nobody is buying that at your price now. Put up a sell offer instead.");
          op.fills = r.fills.map((f) => f.price);
        }
        if (op.type === "bazaarBuy") {
          applyOp(save, op, ctx);
          const r = await market2(() => db.bazaarTrade({ user, name: profileOf(save).name, item: op.item, side: "buy", price: op.most, qty: op.qty, budget: save.coins, rest: false, now }));
          if (!r.fills.length) throw new Error("Nothing is up for sale at your price now. Place a buy order instead.");
          op.got = { count: r.fills.length, spent: r.fills.reduce((a, f) => a + f.price, 0) };
        }
        if (op.type === "bazaarOrder") {
          applyOp(save, op, ctx);
          const r = await market2(() => db.bazaarTrade({
            user,
            name: profileOf(save).name,
            item: op.item,
            side: op.side,
            price: op.price,
            qty: op.qty,
            rest: true,
            now
          }));
          if (r.id != null) placedNow.push(r.id);
          op.placed = { id: r.id, fills: r.fills, left: r.left };
        }
        if (op.type === "bazaarCancel") {
          applyOp(save, op, ctx);
          const back = await market2(() => db.bazaarCancel(op.id, user));
          if (!back) throw new Error("That order was filled, or is gone.");
          cancelledNow.push({ id: op.id, bazaar: true });
          op.back = back;
        }
        if (SWAPS.includes(op.type)) {
          op.verified = verified;
          swapped2 = true;
          await swapStep(op, { user, save, db, now, ctx, rev: row.rev });
        }
        if (op.type === "giantHit") {
          if (!verified) throw new Error("Add an email in Settings to fight the Giant.");
          giantCan(save, ctx);
          const g = await giantCall(() => giantShared(db, now, true));
          if (g.fellAt != null) throw new Error("The Giant is down. A new one comes a day after it falls.");
          const week2 = g.week;
          const had = giantOf(save);
          if (had.week && had.week !== week2 && !had.done.includes(had.week)) await giantSettle(save, user, db, now, made2, (s) => {
            save = s;
          }, g);
          giantCan(save, ctx, week2);
          op.luck = [luckOf2(seed())];
          const left = g.hp - g.dealt;
          const hollow = featureOn("hollow");
          const friend = hollow ? togetherWith(g.by, user, now) : null;
          const f = giantFight({ seed: giantSeed(save, op, week2, ctx.dateKey), squad: giantSquad(save, now, !!friend), left });
          const boulder = hollow && catapultState(g.parts).built ? boulderOf(left, f.dealt, g.hp) : 0;
          const r = await giantCall(() => db.giantHit(user, week2, profileOf(save).name, f.dealt + boulder, g.hp, now, oldestWeek(week2, g.prev)));
          giantCache.delete(giantKey(db));
          op.hit = { week: week2, left, used: r.used, total: r.dealt, hp: r.hp, fell: r.fell, ...friend ? { together: true, friend: friend.name } : {}, ...boulder ? { boulder } : {} };
        }
        if (op.type === "startBattle") await lendFight(op, { user, verified, save, db, now });
        if (MINTS.includes(op.type)) {
          const counts = mintPlan(save, op, now);
          applyOp(save, { ...op, serials: counts.map((_, i) => Number.MAX_SAFE_INTEGER - i) }, ctx);
          op.serials = await mintAll(db, user, counts);
        }
        const out = made2(op);
        if (op.type === "finishBattle" && out.result?.won && out.result.helper) lendWins.push(out.result.helper);
        if (builtAfter) {
          giantCache.delete(giantKey(db));
          out.result = { ...out.result, catapult: builtAfter };
        }
        if (townAfter) {
          await townBuild(db, townAfter, now);
          const done = builtList().includes(townAfter.week);
          const marks2 = made2({
            type: "townMarks",
            week: townAfter.week,
            reached: townAfter.reached,
            pts: townAfter.mine,
            closed: done,
            ...done ? { settled: true } : {},
            ...townBefore !== void 0 && townAfter.week === townLegacy ? { before: townBefore } : {}
          });
          out.result = { ...out.result, marks: marks2.result.paid, town: townLook(townAfter) };
        }
        if (op.type === "swapCancel") {
          const back = (await quiet2(() => db.marketOwed(user)) || []).filter((r) => !owedGiven.includes(r.id));
          if (back.length) {
            made2({ type: "marketGot", rows: back });
            owedGiven.push(...back.map((r) => r.id));
          }
        }
        if (op.type === "fishReel" || op.type === "fishAuto" || op.type === "shake" || op.type === "merchantTrade") {
          for (const c of out.result?.cards || []) {
            const card = save.cards[c.uid];
            if (card && CARDS[card.id]?.kind === "treasure") await quiet2(() => db.findAdd({ user, name: profileOf(save).name, card: card.id, n: card.n, at: now }));
          }
        }
        if (op.type === "mineHit") {
          for (const c of (out.result?.finds || []).flatMap((f) => f.treasures || [])) {
            const card = save.cards[c.uid];
            if (card && CARDS[card.id]?.kind === "treasure") await quiet2(() => db.findAdd({ user, name: profileOf(save).name, card: card.id, n: card.n, at: now }));
          }
        }
        if (op.type === "giantHit" && out.result?.fell) await giantSettle(save, user, db, now, made2, (s) => {
          save = s;
        });
        if ((op.type === "forestFight" || op.type === "forestGrass") && out.result?.won) await db.forestBossCut(T.forest.boss.cutMs);
        if (op.type === "museumGive" && verified && await quiet2(() => db.museumFirst(user, profileOf(save).name, op.find, now))) made2({ type: "museumFirst", find: op.find });
        if (numbered) markDone(raw.page, raw.seq);
        results.push({ result: out.result });
      } catch (e) {
        for (const id of listedNow.splice(marks[0])) await quiet2(() => db.tradeCancel(id, user));
        for (const id of boughtNow.splice(marks[1])) await quiet2(() => db.tradeUnbuy(id, user));
        for (const b of bidNow.splice(marks[2])) await quiet2(() => db.tradeUnbid(b.id, user, b.amount));
        await undoMore(db, user, placedNow.splice(marks[3]), cancelledNow.splice(marks[4]));
        results.push({ error: refusal(e) });
        break;
      }
    }
    if (featureOn("bingo") && builtTown("townhall")) {
      const did = bingoNew(save, week);
      if (did.length) {
        const p = profileOf(save, now);
        const rows = await quiet2(() => db.bingoDo(user, p.name, p.look, p.hat || "", week, did));
        if (rows) made2({ type: "bingoLines", week, did, done: bingoBoard(week, rows, user).done });
      }
    }
    const changes = changesOf(before2, save.cards);
    const rev = await db.write(user, withoutCards(save), row.rev, { ...changes, fresh: !!row.inline, owed: owedGiven });
    listedNow = [];
    boughtNow = [];
    bidNow = [];
    placedNow = [];
    cancelledNow = [];
    const stats = dayStats(save, ctx.dateKey), ever3 = everStats(save);
    const casino2 = casinoStats(save, ctx.dateKey);
    const otter = otterRow(save, now);
    const name = profileOf(save).name;
    if (results.some((r) => r.error)) rec.refused();
    const first = ops[0]?.type;
    rec.took(performance.now() - t0, !ops.length ? "none" : Object.hasOwn(MOVES, first) || LOOKS.has(first) ? first : "other");
    await defer(async () => {
      if (verified && save.fishing.boardDay === ctx.dateKey && (boardNew || JSON.stringify([stats, ever3]) !== statsBefore)) {
        await quiet2(() => db.boardSet(user, { name, day: ctx.dateKey, ...stats, ever: ever3 }));
      }
      if (verified && casino2.ever && save.casino.boardDay === ctx.dateKey && (casinoNew || JSON.stringify(casino2) !== casinoBefore)) {
        await quiet2(() => db.casinoSet(user, { name, date: ctx.dateKey, day: casino2.day, ever: casino2.ever }));
      }
      const mined = mineStats(save, ctx.dateKey);
      if (verified && mined.ever && save.mining.boardDay === ctx.dateKey && (mineNew || JSON.stringify(mined) !== mineBefore)) {
        await quiet2(() => db.mineBoardSet(user, { name, date: ctx.dateKey, day: mined.day, ever: mined.ever }));
      }
      const deep3 = deepRow(save, now);
      if (verified && deep3 && save.deep.boardWeek === week && (deepNew || JSON.stringify(deep3) !== deepBefore)) {
        await quiet2(() => db.deepSet(user, { name, ...deep3 }));
      }
      if (JSON.stringify(otter) !== otterBefore) await quiet2(() => db.otterSet(user, otter));
      if (swapped2) await quiet2(() => db.swapSettle(user, now));
      await lendShare(save, user, verified, lendBefore, db, now);
      for (const h of lendWins) await lendWon(h, { user, verified, save, db, now });
      await quiet2(() => db.statsAdd(user, ctx.dateKey, rec.rows()));
    });
    if (!row.inline && Number.isInteger(base) && base === row.rev) return { status: 200, body: { save: withoutCards(save), cards: changes, rev, results, now } };
    return { status: 200, body: { save, rev, results, now } };
  } catch (e) {
    for (const id of listedNow) await quiet2(() => db.tradeCancel(id, user));
    for (const id of boughtNow) await quiet2(() => db.tradeUnbuy(id, user));
    for (const b of bidNow) await quiet2(() => db.tradeUnbid(b.id, user, b.amount));
    await undoMore(db, user, placedNow, cancelledNow);
    await db.unlock(user, now);
    await quiet2(() => db.statsAdd(user, dateKeyOf(now), { all: { error: 1 }, me: {}, cards: {}, stages: [] }));
    throw e;
  }
}
var SEAT = /^[a-z0-9]{6,24}$/;
var SEATS_KEPT = 12;
var ELSEWHERE = "Your game goes on on another device.";
var MAIL_OPS = /* @__PURE__ */ new Map([["pollLook", "read"], ["feedbackLook", "read"], ["pollVote", "write"], ["pollDrop", "write"], ["feedbackDrop", "write"]]);
var MAIL_MOST = 5;
var MAIL_MS = 6e4;
var MAIL_PER_REQUEST = 3;
var MAIL_USERS = 5e3;
var TOO_MANY = "Too many at once. Try again in a minute.";
var mailTimes = /* @__PURE__ */ new Map();
function mailTooMany(user, type, now, mail) {
  if (++mail.n > MAIL_PER_REQUEST) return true;
  const k = `${user}|${MAIL_OPS.get(type)}`;
  const times = (mailTimes.get(k) || []).filter((t) => now - t < MAIL_MS && t <= now);
  if (times.length >= MAIL_MOST) {
    mailTimes.set(k, times);
    return true;
  }
  times.push(now);
  mailTimes.delete(k);
  mailTimes.set(k, times);
  if (mailTimes.size > MAIL_USERS) mailTimes.delete(mailTimes.keys().next().value);
  return false;
}
var LOOKS = /* @__PURE__ */ new Set([
  "swapLook",
  "boardLook",
  "tradeLook",
  "casinoBoardLook",
  "deepLook",
  "mineBoardLook",
  "museumLook",
  "findLook",
  "otterLook",
  "bossLook",
  "forestLook",
  "giftLook",
  "shakeLook",
  "townLook",
  "bingoLook",
  "giantLook",
  "mineLook",
  "pollLook",
  "pollVote",
  "pollDrop",
  "feedbackLook",
  "feedbackSend",
  "feedbackDrop",
  "switchLook",
  "lendLook"
]);
async function look(raw, { user, verified, db, now, dateKey, mail = { n: 0 } }) {
  if (MAIL_OPS.has(raw.type) && mailTooMany(user, raw.type, now, mail)) return { error: TOO_MANY };
  if (raw.type === "mineLook" && mineTooMany(mail, "mineLooks")) return { error: TOO_MANY };
  mail.looks = (mail.looks || 0) + 1;
  if (mail.looks > LOOK_MOST || raw.type === "feedbackSend" && (mail.sent = (mail.sent || 0) + 1) > 1) return { error: TOO_MANY };
  switch (raw.type) {
    case "switchLook":
      return { result: {} };
    case "boardLook": {
      const top = await quiet2(() => db.boardTop(user, T.fishing.board.top, dateKey));
      return top ? { result: { now, verified, ...top } } : { error: "The leaderboard cannot be read now. Try again later." };
    }
    case "tradeLook": {
      const list = await quiet2(() => db.tradeBrowse(now, T.trade.browse));
      if (!list) return { error: "The Market cannot be reached now. Try again later." };
      const [prices, book2, orders] = await Promise.all([quiet2(() => db.tradePrices(now)), quiet2(() => db.bazaarBook(T.trade.bazaar.depth)), quiet2(() => db.bazaarMine(user))]);
      return { result: {
        now,
        verified,
        prices: prices || {},
        book: book2 || {},
        orders: orders || [],
        list: list.map(({ seller, name, bidder, ...l }) => ({ ...l, mine: seller === user, lead: !!bidder && bidder === user }))
      } };
    }
    case "casinoBoardLook": {
      const top = await quiet2(() => db.casinoTop(user, T.casino.board.top, dateKey));
      return top ? { result: { now, verified, ...top } } : { error: "The leaderboard cannot be read now. Try again later." };
    }
    case "mineBoardLook": {
      const top = await quiet2(() => db.mineBoardTop(user, T.mining.board.top, dateKey));
      return top ? { result: { now, verified, ...top } } : { error: "The leaderboard cannot be read now. Try again later." };
    }
    case "deepLook": {
      const top = await quiet2(() => db.deepTop(user, T.deep.top, weekKey(now)));
      return top ? { result: { now, verified, ...top } } : { error: "The leaderboard cannot be read now. Try again later." };
    }
    case "museumLook": {
      const rows = await quiet2(() => db.museumFirsts());
      return rows ? { result: { now, verified, firsts: rows.map(({ user: u, ...r }) => ({ ...r, me: u === user })) } } : { error: "The Hall of Firsts cannot be read now. Try again later." };
    }
    case "townLook": {
      const keys = townPosted(now);
      if (!keys.length) return { result: { now, rest: true } };
      const all = await Promise.all(keys.map((key) => quiet2(() => db.townLook(key))));
      if (all.some((rows) => !rows)) return { error: "The town board cannot be read now. Try again later." };
      const sts = keys.map((key, i) => townState(key, all[i], user));
      for (const st of sts) await townBuild(db, st, now);
      return { result: { now, ...townLook(sts[0]), boards: sts.map(townLook) } };
    }
    case "bingoLook": {
      if (!featureOn("bingo") || !builtTown("townhall")) return { error: "That is not open yet." };
      const week = weekKey(now);
      const rows = await quiet2(() => db.bingoLook(week));
      return rows ? { result: { now, ...bingoBoard(week, rows, user) } } : { error: "The bingo card cannot be read now. Try again later." };
    }
    case "findLook": {
      if (verified) await quiet2(() => db.seen(user, now));
      const finds = await quiet2(() => db.findsSince(now - FIND_MS));
      return { result: { now, finds: (finds || []).map(({ user: u, ...f }) => ({ ...f, me: u === user })) } };
    }
    case "otterLook": {
      const rows = await quiet2(() => db.ottersAt(now - OTTER_SEEN_MS));
      return { result: { now, otters: (rows || []).map(({ user: u, ...o }) => ({ ...o, me: u === user })) } };
    }
    case "pollLook":
      return pollsOf(user, verified, db, now);
    // (the mailbox: what the owner asks the players)
    case "pollVote": {
      if (!verified) return { error: "Add an email in Settings to vote." };
      if (!Number.isSafeInteger(raw.poll) || !Number.isInteger(raw.pick) || raw.pick < 0) return { error: "There is no such answer." };
      const note = typeof raw.note === "string" ? cleanNote(raw.note) || null : null;
      const taken = await quiet2(() => db.pollVote(user, raw.poll, raw.pick, now, note));
      if (taken === false) return { error: "That poll is closed." };
      return taken ? pollsOf(user, verified, db, now) : { error: "Your vote did not get through. Try again." };
    }
    case "pollDrop": {
      if (!verified) return { error: "Add an email in Settings first." };
      if (!Number.isSafeInteger(raw.poll) || raw.poll < 1) return { error: "There is no such letter." };
      const gone = await quiet2(() => db.pollDrop(user, raw.poll));
      return gone == null ? { error: "The letter could not be deleted. Try again." } : pollsOf(user, verified, db, now);
    }
    case "feedbackLook":
      return feedbackOf(user, verified, db, now);
    // (the mailbox: the player's messages, and the owner's answers)
    case "feedbackSend": {
      if (!verified) return { error: "Add an email in Settings to send messages." };
      let m;
      try {
        m = cleanFeedback(raw);
      } catch (e) {
        return { error: e.message };
      }
      const sent = await quiet2(() => db.feedbackSend(user, m.kind, m.text, m.info, now));
      if (sent === "many") return { error: "That is a lot of messages for one day. Try again tomorrow." };
      return sent === "ok" ? feedbackOf(user, verified, db, now) : { error: "Your message did not get through. Try again." };
    }
    case "feedbackDrop": {
      if (!verified) return { error: "Add an email in Settings first." };
      if (!Number.isSafeInteger(raw.id) || raw.id < 1) return { error: "There is no such letter." };
      const gone = await quiet2(() => db.feedbackDrop(user, raw.id));
      return gone == null ? { error: "The letter could not be deleted. Try again." } : feedbackOf(user, verified, db, now);
    }
    case "swapLook":
      return swapLook(raw, { user, verified, db, now });
    case "lendLook":
      return lendLook(user, verified, db, now);
    // (friends' helpers: server/lend.js)
    case "giantLook": {
      const r = await quiet2(() => giantSeen(user, db, now));
      return r ? { result: r } : { error: "The Giant cannot be seen now. Try again later." };
    }
    case "bossLook":
      return { result: await bossLook(db, now) };
    // (anywhere: is a boss out? for the notice every player gets)
    case "giftLook":
      return { result: await giftLook(db, now) };
    case "shakeLook":
      return { result: await shakeLook(user, db, now, raw.scene, verified) };
    case "mineLook": {
      const floor = raw.floor ?? 1;
      if (!isFloor(floor)) return { error: "There is no such floor in the mine." };
      const m = await db.mineLook(mineKey(dateKey, floor));
      return { result: { day: dateKey, ...floor > 1 ? { floor } : {}, cells: m.hits, things: m.things } };
    }
    default:
      return { result: await forestLook(user, db, now) };
  }
}
var MINE_PER_REQUEST = { mineLooks: 2, mineMoves: 4 };
function mineTooMany(count, what) {
  count[what] = (count[what] || 0) + 1;
  return count[what] > MINE_PER_REQUEST[what];
}
var DAY_MS2 = 24 * 3600 * 1e3;
var MINE_LATE_MS = 90 * 1e3;
function mineDayOf(op, now, today2) {
  const d = op.day ?? today2;
  if (d === today2) return today2;
  return d === dateKeyOf(now - DAY_MS2) && now - Date.parse(`${today2}T00:00:00Z`) < MINE_LATE_MS ? d : null;
}
var mineDays = (now) => Array.from({ length: T.mining.keepDays }, (_, k) => dateKeyOf(now - k * DAY_MS2));
var VEIN_LATE_MS = 30 * 1e3;
async function mineDig(save, user, op, db, now, ctx) {
  const floor = op.floor ?? 1;
  if (!isFloor(floor)) throw new Error("There is no such floor in the mine.");
  const hits = cleanHits(op.hits || [], 40, floor);
  if (!hits) throw new Error("That is not a way to dig.");
  const blast = op.blast ?? null;
  const tool = blast === null ? null : op.tool ?? "dynamite";
  if (blast !== null && (!Number.isInteger(blast) || !BLAST_KINDS.includes(tool) || tool === "drill" && !DIRS.includes(op.dir))) throw new Error("That is not a way to dig.");
  const day = mineDayOf(op, now, ctx.dateKey);
  if (day !== ctx.dateKey && blast !== null) throw new Error(tool === "dynamite" ? "A new mine has opened: the dynamite is still yours." : "A new mine has opened: what you hold is still yours.");
  if (!day) hits.length = 0;
  applyOp(save, { ...op, done: [], claims: [], swings: 0, blasted: blast === null ? null : [] }, ctx);
  if (floor > 1 && (hits.length || blast !== null) && !wentDown(save.mining, day, floor)) throw new Error(downHidden(floor));
  const lay = mineLayout(day || ctx.dateKey, floor), days = mineDays(now);
  const look2 = hits.length || blast !== null ? await db.mineLook(mineKey(day, floor)) : { hits: [], things: [] };
  const state = new Map(look2.hits);
  const things = new Map(look2.things.map(([c, code]) => [c, CODE_THING[code]]));
  let left = hitsAllowed(save.mining, now);
  let reached = reachedFloor(lay, state);
  const night2 = veinNight(now) || veinNight(now - VEIN_LATE_MS);
  const glowing = day && night2 && floor === 1 ? veinsOf(day, night2) : /* @__PURE__ */ new Set();
  const veins = [];
  const glowed = (cell, r) => {
    if (r.broke && glowing.has(cell)) veins.push([day, night2, cell]);
  };
  if (blast !== null && !canHit(lay, state, blast, reached)) throw new Error(tool === "dynamite" ? "Dynamite goes on rock beside the floor you can reach." : "That goes on rock beside the floor you can reach.");
  if (blast !== null && tool !== "drill" && tooHardFor(lay, blast, tool)) throw new Error(tool === "dynamite" ? `Too hard: needs a ${KIT_NAMES.charge}` : `Too hard for a ${KIT_NAMES[tool]}.`);
  const done = [];
  let swings = 0;
  for (const [cell, n] of hits) {
    const want = Math.min(n, left);
    if (want < 1) break;
    if (!canHit(lay, state, cell, reached)) continue;
    const each = swingHits(save, things, cell, lay, now), hp = hpAt(lay, cell);
    if (!each) continue;
    const r = await hitRock(db, user, mineKey(day, floor), cell, Math.min(want * each, hp - (state.get(cell) || 0)), hp, mineKey(days.at(-1)));
    state.set(cell, r.hits);
    if (r.hits >= hp) reached = reachedFloor(lay, state);
    if (r.used) {
      const sw = Math.ceil(r.used / each);
      done.push([cell, r.used]);
      left -= sw;
      swings += sw;
    }
    glowed(cell, r);
  }
  op.done = done;
  op.swings = swings;
  if (blast !== null && !canHit(lay, state, blast, reached)) {
    op.blast = null;
    op.blasted = null;
  } else if (blast !== null) {
    const blasted = [];
    for (const cell of toolCells(lay, state, blast, tool, op.dir)) {
      const hp = hpAt(lay, cell);
      const r = await hitRock(db, user, mineKey(day, floor), cell, Math.max(1, hp - (state.get(cell) || 0)), hp, mineKey(days.at(-1)));
      state.set(cell, r.hits);
      if (r.used) blasted.push([cell, r.used]);
      glowed(cell, r);
    }
    op.blasted = blasted;
  }
  op.veins = veins;
  const keys = days.flatMap((d) => Array.from({ length: lastFloor() }, (_, k) => [d, k + 1]));
  const got = Object.fromEntries(keys.map(([d, f]) => [mineKey(d, f), save.mining?.got?.[gotKey(d, f)] || []]));
  op.claims = (await db.mineMine(user, keys.map(([d, f]) => mineKey(d, f)), got)).map(([key, ...rest]) => {
    const k = keyOf(key);
    return k ? [k.day, ...rest.slice(0, 3), k.floor] : null;
  }).filter((c) => c && c[1] < geoOf(c[4]).size);
}
async function hitRock(db, user, key, cell, n, hp, oldest) {
  let r = null, used = 0;
  for (let left = n; left > 0; ) {
    const ask = Math.min(left, HIT_MOST);
    r = await db.mineHit(user, key, cell, ask, hp, oldest);
    used += r.used;
    left -= ask;
    if (r.used < ask || r.broke) break;
  }
  return { hits: r.hits, used, broke: r.broke };
}
async function mineDownDo(save, op, db, ctx) {
  if ((op.day ?? ctx.dateKey) !== ctx.dateKey) throw new Error("A new mine has opened: its way down is somewhere else today.");
  if (!isFloor(op.floor) || op.floor < 2) throw new Error("There is no such floor in the mine.");
  applyOp(save, { ...op, open: true }, ctx);
  const above = mineLayout(ctx.dateKey, op.floor - 1);
  const look2 = await db.mineLook(mineKey(ctx.dateKey, op.floor - 1));
  if (!gateOpen(above, new Map(look2.hits))) throw new Error(downHidden(op.floor));
  op.open = true;
}
async function mineUseDo(save, user, op, db, ctx) {
  if ((op.day ?? ctx.dateKey) !== ctx.dateKey) throw new Error("A new mine has opened: what you hold is still yours.");
  if (op.kind !== "flare") return;
  applyOp(save, { ...op, lit: true }, ctx);
  const lay = mineLayout(ctx.dateKey, op.floor ?? 1);
  if (reachedFloor(lay, new Map((await db.mineLook(mineKey(ctx.dateKey, op.floor ?? 1))).hits)).has(lay.gate)) throw new Error(FLARE_OPEN);
  const r = await db.mineHit(user, mineKey(ctx.dateKey, op.floor ?? 1), FLARE_CELL, 1, 1, mineKey(mineDays(ctx.now).at(-1)));
  if (!r.used) throw new Error(FLARE_LIT);
  op.lit = true;
}
async function minePutDo(save, user, op, db, ctx) {
  const cells = Array.isArray(op.cells) && op.cells.length >= 1 && op.cells.length <= 40 && op.cells.every(Number.isInteger) ? [...new Set(op.cells)] : null;
  if (!cells || !Object.hasOwn(THING_CODE, op.kind)) throw new Error("That cannot be put down.");
  if ((op.day ?? ctx.dateKey) !== ctx.dateKey) throw new Error("A new mine has opened: what you put down is still yours.");
  applyOp(save, { ...op, put: cells }, ctx);
  const floor = op.floor ?? 1;
  const day = ctx.dateKey, lay = mineLayout(day, floor);
  const look2 = await db.mineLook(mineKey(day, floor));
  const state = new Map(look2.hits), things = new Map(look2.things.map(([c, code]) => [c, CODE_THING[code]]));
  const reached = reachedFloor(lay, state);
  const ok = cells.filter((c) => canPut(lay, state, things, c, reached));
  if (!ok.length) throw new Error(cells.length > 1 ? "Those go on the dug floor, one a cell." : "That goes on the dug floor, where nothing is yet.");
  const put = await db.minePut(user, mineKey(day, floor), ok, THING_CODE[op.kind], T.mining.thingsMost);
  if (!put.length) throw new Error(things.size >= T.mining.thingsMost ? "Today's mine is full of things." : "Somebody put something there first.");
  op.put = put;
}
function townLook(st) {
  return {
    week: st.week,
    project: st.order.project,
    rows: st.order.rows.map((r) => ({ ...r, got: st.totals[r.id] || 0, mine: st.mineBy[r.id] || 0 })),
    reached: st.reached,
    pct: st.pct,
    mine: st.mine,
    top: st.top,
    givers: st.givers
  };
}
async function pollsOf(user, verified, db, now) {
  const polls = verified ? await quiet2(() => db.pollsFor(user, now)) : [];
  return polls ? { result: { now, polls } } : { error: "The polls cannot be read now." };
}
async function feedbackOf(user, verified, db, now) {
  const list = verified ? await quiet2(() => db.feedbackFor(user, now)) : [];
  return list ? { result: { now, messages: list } } : { error: "Your messages cannot be read now." };
}
function otterRow(save, now) {
  const o = workingOtter(save);
  return o ? { name: profileOf(save).name, rarity: o.rarity, skin: o.skin, since: o.since, fullAt: basketOf(save, now).fullAt } : null;
}
async function recount(save, user, db) {
  const cards2 = Object.values(save.cards).filter((card) => card.m).sort((a, b) => a.at - b.at || a.n - b.n || (a.id < b.id ? -1 : 1));
  const numbers = await mintAll(db, user, cards2.map((card) => countOf(card.id, card.m)));
  cards2.forEach((card, j) => {
    card.n = numbers[j];
  });
  return rekey(save);
}
async function bossFor(id, db, now) {
  const last = bossOf(await db.forestBoss(now));
  return last?.id === String(id) ? last : bossById(id);
}
async function payBoss(save, user, db, now, ctx, paid = () => {
}) {
  const boss = await bossFor(save.forest.joined, db, now);
  if (!boss) return { ...save, forest: { ...save.forest, joined: null } };
  const st = bossState(boss, await db.forestJoins(boss.id), now);
  let waiting = false;
  for (const a of st.attempts) {
    if (!a.members.some((m) => m.user === user)) continue;
    if (!a.started) {
      if (a.startsAt != null || boss.end != null && now < boss.end) waiting = true;
      continue;
    }
    if (now < a.startsAt + T.forest.boss.payMs) {
      waiting = true;
      continue;
    }
    if (!a.won || save.forest.claimed.includes(`${boss.id}.${a.attempt}`)) continue;
    const op = { type: "forestClaim", boss: boss.id, attempt: a.attempt, party: a.members.map((m) => m.unit), ...Number.isFinite(boss.start) ? { start: boss.start } : {} };
    const counts = mintPlan(save, op, now);
    op.serials = await mintAll(db, user, counts);
    const out = applyOp(save, op, ctx);
    const r = out.result;
    paid(save, out.save, op, r);
    save = out.save;
    save.letters = keepLetters([...save.letters || [], {
      at: now,
      kind: "bossWon",
      boss: boss.cardId,
      pack: r.pack,
      coins: r.coins,
      flakes: r.flakes || 0,
      cards: (r.cards || []).map((c) => gotCard(save, c)?.id).filter(Boolean),
      read: false
    }]);
  }
  return waiting ? save : { ...save, forest: { ...save.forest, joined: null } };
}
async function forestJoin(save, user, bossId, db, now) {
  const boss = bossAt(await db.forestBoss(now), now);
  if (!boss || String(bossId) !== boss.id) throw new Error("The boss is not here.");
  if (!isOpen(save, "forest")) throw new Error(`The Forest opens at level ${unlockLevel("forest")}.`);
  if (liveOff("forest")) throw new Error(offWords(offSwitch("forest")));
  const unit = furious(buddyUnit(save, awayUids(save)), save, now);
  if (!unit) throw new Error("Bring a creature to the Forest first.");
  const B4 = T.forest.boss;
  for (let tries = 0; tries < 2; tries++) {
    const st = bossState(boss, await db.forestJoins(boss.id), now);
    if (st.beaten) throw new Error("The boss was beaten already.");
    if (st.attempts.some((a) => !a.started && a.members.some((m) => m.user === user))) {
      save.forest.joined = boss.id;
      return;
    }
    if (await db.forestJoin({ boss: boss.id, attempt: st.open, user, name: profileOf(save).name, unit, now, party: B4.party, waitMs: B4.waitMs })) {
      save.forest.joined = boss.id;
      save.forest.fought = buddyOf(save, awayUids(save));
      return;
    }
  }
  throw new Error("The fight is starting without you. Try the next one.");
}
async function forestLook(user, db, now) {
  const spots = Object.fromEntries(Object.entries(await db.forestSpots()).map(([spot, r]) => [spot, { gen: r.gen, back: r.gone == null ? 0 : r.gone + T.forest.respawnMs }]));
  const rec = await db.forestBoss(now);
  const boss = bossShown(rec, now);
  let fights = null;
  if (boss) {
    const st = bossState(boss, await db.forestJoins(boss.id), now);
    fights = {
      over: now >= boss.end,
      beaten: st.beaten,
      open: st.open,
      attempts: st.attempts.map((a) => ({
        attempt: a.attempt,
        startsAt: a.startsAt,
        started: a.started,
        won: a.won,
        members: a.members.map((m) => ({ name: m.name, unit: m.unit, at: m.at, me: m.user === user }))
      }))
    };
  }
  return { now, spots, boss: boss && { ...boss, ...fights }, next: { start: bossDue(rec) } };
}
async function bossLook(db, now) {
  const rec = await db.forestBoss(now);
  const boss = bossAt(rec, now);
  const beaten = boss ? bossState(boss, await db.forestJoins(boss.id), now).beaten : false;
  return { now, boss: boss && { id: boss.id, start: boss.start, end: boss.end, beaten }, next: { start: bossDue(rec) } };
}
async function giftLook(db, now) {
  const ev = eventAt(now);
  if (!ev) return { now, event: null, gifts: {} };
  const taken = await db.giftSpots(ev.id);
  const gifts = {};
  for (const scene of GIFT_SCENES) {
    gifts[scene] = {};
    for (let slot = 0; slot < slotsOf2(ev, scene); slot++) {
      const r = taken[giftKey(scene, slot)];
      gifts[scene][slot] = { gen: r?.gen ?? 0, back: r?.gone == null ? 0 : r.gone + ev.gifts.respawnMs };
    }
  }
  return { now, event: ev.id, gifts };
}
async function shakeRespawn(db, now) {
  return respawnFor(await quiet2(() => db.onlineSince(now - T.forage.onlineMs)) || 1);
}
async function shakeLook(user, db, now, scene = null, verified = false) {
  if (verified) await quiet2(() => db.seen(user, now));
  const online = Math.max(1, await quiet2(() => db.onlineSince(now - T.forage.onlineMs)) || 1);
  const respawnMs = respawnFor(online);
  const taken = await db.shakeSpots();
  const shakes = {};
  const one = SHAKE_SCENES.includes(scene) ? scene : null;
  for (const s of ALL_SLOTS) {
    if (one && s.scene !== one) continue;
    const key = shakeKey(s.scene, s.kind, s.slot);
    const r = taken[key];
    shakes[key] = { gen: r?.gen ?? 0, back: r?.gone == null ? 0 : r.gone + respawnMs };
  }
  return { now, online, respawnMs, shakes, ...one ? { scene: one } : {} };
}
var TRADES = ["tradeList", "tradeBuy", "tradeBid", "bazaarSell", "bazaarBuy", "bazaarOrder", "bazaarCancel"];
async function market2(call) {
  try {
    return await call();
  } catch {
    throw new Error("The Market cannot be reached now. Try again later.");
  }
}
async function quiet2(call) {
  try {
    return await call();
  } catch {
    return null;
  }
}
var LOCK_MS = 15e3;
var MOVES_MS = LOCK_MS / 2;
var TOO_LONG = "That took too long: the rest of your moves were not made. Try again.";
var clock = () => performance.now();
var LOOK_MOST = 12;
async function undoMore(db, user, placed, cancelled) {
  for (const id of placed) await quiet2(() => db.bazaarCancel(id, user));
  for (const c of cancelled) await quiet2(() => c.bazaar ? db.bazaarUncancel(c.id, user) : db.tradeUncancel(c.id, user));
}
var SWAPS = ["swapOffer", "swapAccept", "swapCancel", "swapDecline"];
var dayStartOf = (now) => Math.floor(now / DAY_MS2) * DAY_MS2;
var nameOf = (r) => (typeof r.name === "string" && r.name ? r.name : defaultProfile(r.seed).name).slice(0, 40);
async function swapFriends(db, user, now) {
  const rows = await market2(() => db.swapPlayers(now - T.swap.seenDays * DAY_MS2, T.swap.friends));
  return (rows || []).filter((r) => r.user !== user && isOpen({ player: { xp: Number(r.xp) || 0, kept: Array.isArray(r.kept) ? r.kept : [] } }, "market")).map((r) => ({ user: r.user, to: friendHandle(r.user), name: nameOf(r), lv: playerLevelInfo(Number(r.xp) || 0).level }));
}
async function swapStep(op, { user, save, db, now, ctx, rev }) {
  if (op.type === "swapOffer") {
    const { result } = applyOp(save, op, ctx);
    const friend = (await swapFriends(db, user, now)).find((f) => f.to === op.to);
    if (!friend) throw new Error("That friend cannot get offers now.");
    const ask = swapSide(op.ask);
    let asked = { cards: [], stacks: {} };
    if (!swapEmpty(ask)) {
      const theirs = await market2(() => db.swapHeld(friend.user));
      if (!theirs) throw new Error("That friend cannot get offers now.");
      const shelf = swapShelf(theirs, new Set(teamUids(theirs)), now);
      const byUid = new Map(shelf.cards.map((c) => [uidOf(c), c]));
      const cards2 = ask.cards.map((uid) => byUid.get(uid));
      if (cards2.some((c) => !c)) throw new Error(`${friend.name} cannot give one of those now.`);
      for (const [id, n] of Object.entries(ask.stacks)) if ((shelf.stacks[id] || 0) < n) throw new Error(`${friend.name} has fewer than that.`);
      asked = { cards: cards2, stacks: ask.stacks };
    }
    const r2 = await market2(() => db.swapAdd({
      from: user,
      fromName: profileOf(save).name,
      to: friend.user,
      toName: friend.name,
      kind: swapEmpty(ask) ? "gift" : "swap",
      give: result.give,
      ask: asked,
      rev,
      now,
      ends: now + T.swap.days * DAY_MS2,
      dayStart: dayStartOf(now),
      perDay: T.swap.perDay,
      open: T.swap.open
    }));
    if (r2?.why) throw new Error(r2.why);
    op.placed = { id: r2.id };
    return;
  }
  if (op.type === "swapAccept") {
    const o = await market2(() => db.swapGet(op.id));
    if (!o || o.to !== user || o.state !== "open") throw new Error("That offer is gone.");
    const offer = { id: o.id, give: o.give, ask: o.ask };
    const { result } = applyOp(save, { ...op, offer }, ctx);
    const r2 = await market2(() => db.swapAccept(op.id, user, rev, now, ctx.dateKey, result.ask));
    if (r2?.why) throw new Error(r2.why);
    op.offer = offer;
    op.settled = { heart: !!r2.heart };
    return;
  }
  applyOp(save, op, ctx);
  const r = await market2(() => db.swapEnd(op.id, user, op.type === "swapCancel" ? "cancel" : "decline", now));
  if (!r?.ok) throw new Error(r?.why || "That offer was answered already.");
  op.done = true;
}
async function swapLook(raw, { user, verified, db, now }) {
  if (!verified) return { result: { now, verified, in: [], out: [], today: 0, friends: [] } };
  await quiet2(() => db.swapSettle(user, now));
  const list = await quiet2(() => db.swapList(user, now, dayStartOf(now)));
  if (!list) return { error: "The post box cannot be reached now. Try again later." };
  const out = { now, verified, in: list.in, out: list.out, today: list.today };
  if (raw.friends === true || typeof raw.to === "string") {
    const friends = await quiet2(() => swapFriends(db, user, now));
    if (!friends) return { error: "The post box cannot be reached now. Try again later." };
    out.friends = friends.map(({ user: _, ...f }) => f);
    const friend = typeof raw.to === "string" ? friends.find((f) => f.to === raw.to) : null;
    if (friend) {
      const theirs = await quiet2(() => db.swapHeld(friend.user));
      if (theirs) out.theirs = { to: friend.to, ...swapShelf(theirs, new Set(teamUids(theirs)), now) };
    }
  }
  return { result: out };
}
var GIANT_CACHE_MS = 15 * 1e3;
var GIANT_CLAIM_MS = 20 * 1e3;
var giantCache = /* @__PURE__ */ new WeakMap();
var LIVE2 = {};
var giantKey = (db) => db.perRequest ? LIVE2 : db;
async function giantShared(db, now, fresh = false) {
  const c = giantCache.get(giantKey(db));
  if (!fresh && c && now - c.at < GIANT_CACHE_MS && now >= c.at && !(c.v.next != null && now >= c.v.next)) return c.v;
  const life = giantLife(await db.giantLives(), now);
  const r = await db.giantLook(life.week, "");
  const fellAt = r.fellAt ?? life.fellAt;
  const v = {
    ...r,
    week: life.week,
    prev: life.prev ?? null,
    born: life.born,
    hp: r.hp ?? life.hp,
    dealt: r.hp == null ? 0 : r.dealt,
    fellAt,
    next: fellAt != null ? fellAt + T.giant.rest : null,
    by: Array.isArray(r.by) ? r.by : [],
    parts: Array.isArray(r.parts) ? r.parts : []
  };
  giantCache.set(giantKey(db), { at: now, v });
  return v;
}
async function giantSeen(user, db, now) {
  const g = await giantShared(db, now);
  const last = g.by.filter((x) => x.user !== user && Number.isFinite(x.at)).sort((a, b) => b.at - a.at)[0] || null;
  return {
    now,
    week: g.week,
    next: g.next,
    ends: g.next,
    hp: g.hp,
    dealt: g.dealt,
    fell: g.fellAt != null,
    players: g.by.length,
    mine: g.by.find((x) => x.user === user)?.n || 0,
    top: g.by.slice(0, 5).map((x) => ({ name: x.name, n: x.n, me: x.user === user })),
    last: last && { at: last.at, name: last.name },
    catapult: catapultState(g.parts, user)
  };
}
async function giantCall(call) {
  try {
    return await call();
  } catch {
    throw new Error("The Giant cannot be reached now. Try again later.");
  }
}
async function giantSettle(save, user, db, now, made2, put, life = null) {
  const g = giantOf(save);
  if (!g.week || g.done.includes(g.week)) return;
  const r = await quiet2(() => db.giantLook(g.week, ""));
  if (!r) return;
  if (r.fellAt != null) {
    const mine = r.by.find((x) => x.user === user)?.n || 0;
    const op = { type: "giantPrize", week: g.week, fell: true, mine, hp: r.hp, ...mine > 0 && r.by.every((x) => !(x.n > mine)) ? { top: true } : {} };
    const counts = mintPlan(save, op, now);
    if (counts.length) {
      const serials = await quiet2(() => mintAll(db, user, counts));
      if (!serials) return;
      op.serials = serials;
    }
    const out = made2(op);
    const relic = out.result?.relic;
    if (relic) await quiet2(() => db.findAdd({ user, name: profileOf(save).name, card: relic.id, n: relic.n, at: now }));
    return;
  }
  const standing = r.hp == null ? null : life || await quiet2(() => giantShared(db, now));
  if (r.hp == null || standing && standing.week !== g.week) made2({ type: "giantPrize", week: g.week, fell: false });
  else put({ ...save, giant: { ...g, lookAt: now } });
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

// server/edge.js
var checkToken = tokenChecker({ url: Deno.env.get("SUPABASE_URL") });
var iso = (ms) => new Date(ms).toISOString();
var CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};
var json2 = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
var must = ({ data, error }) => {
  if (error) throw new Error(`database: ${error.message}`);
  return data;
};
function saveOf({ data, rev, cards: cards2, owed }) {
  const more = owed === void 0 ? {} : { owed: owed === null ? null : owed.map(owedOf) };
  if (cards2 == null) return { data, rev: Number(rev), inline: true, ...more };
  const held = {};
  for (const [uid, row] of Object.entries(cards2)) held[uid] = unpackCard(uid, row);
  return { data: { ...data, cards: held }, rev: Number(rev), inline: false, ...more };
}
var owedOf = (r) => ({
  id: Number(r.id),
  coins: Number(r.coins),
  cards: r.cards || [],
  what: r.what,
  item: r.item,
  n: r.n == null ? null : Number(r.n),
  count: r.count,
  listing: r.listing == null ? null : Number(r.listing),
  back: r.back,
  bidOf: r.bid_of == null ? null : Number(r.bid_of)
});
function database(admin) {
  return {
    perRequest: true,
    // (made anew for each request: what server/play.js keeps a while, it keeps under one key)
    async lock(user, now, fresh) {
      const got = must(await admin.rpc("play_begin", { p_user: user, p_now: iso(now), p_until: iso(now + LOCK_MS) }));
      if (got) return saveOf(got);
      const made2 = await admin.from("saves").insert({ user_id: user, data: fresh(), rev: 1, lock_until: iso(now + LOCK_MS) }).select("data, rev");
      if (made2.error) {
        if (made2.error.code === "23505") return null;
        throw new Error(`database: ${made2.error.message}`);
      }
      return { data: made2.data[0].data, rev: 1, inline: true };
    },
    async mint(user, counts) {
      return must(await admin.rpc("mint_cards", { owner: user, ids: counts })).map(Number);
    },
    async write(user, rest, rev, { put = {}, drop = [], fresh = false, owed = [] } = {}) {
      const rows = Object.fromEntries(Object.entries(put).map(([uid, card]) => [uid, packCard(uid, card)]));
      return Number(must(await admin.rpc("save_write", { p_user: user, p_data: rest, p_rev: rev, p_put: rows, p_drop: drop, p_fresh: fresh, p_owed: owed })));
    },
    async switchesOff() {
      return must(await admin.from("switches").select("id").eq("off", true)).map((r) => r.id);
    },
    // (the next update's time the owner set, or null: the switches' row 'nextupdate', off while set: server/play.js NEXT_UPDATE)
    async nextUpdate() {
      const row = must(await admin.from("switches").select("changed_at").eq("id", "nextupdate").eq("off", true))[0];
      return row ? Date.parse(row.changed_at) : null;
    },
    // (the switches switched on again, or on for the first time: one that starts off is off until it is)
    async switchesOn() {
      return must(await admin.from("switches").select("id").eq("off", false)).map((r) => r.id);
    },
    async forestSpots() {
      const rows = must(await admin.from("forest_spots").select("spot, gen, gone_at"));
      return Object.fromEntries(rows.map((r) => [r.spot, { gen: Number(r.gen), gone: r.gone_at ? Date.parse(r.gone_at) : null }]));
    },
    async forestTake(spot, gen, now, respawnMs) {
      return must(await admin.rpc("forest_take", { p_spot: spot, p_gen: gen, p_now: new Date(now).toISOString(), p_respawn_ms: respawnMs })) === true;
    },
    async giftSpots(event2) {
      const rows = must(await admin.from("gift_spots").select("slot, gen, gone_at").like("slot", `${event2}/%`));
      return Object.fromEntries(rows.map((r) => [r.slot.slice(event2.length + 1), { gen: Number(r.gen), gone: r.gone_at ? Date.parse(r.gone_at) : null }]));
    },
    async giftTake(slot, gen, now, respawnMs) {
      return must(await admin.rpc("gift_take", { p_slot: slot, p_gen: gen, p_now: new Date(now).toISOString(), p_respawn_ms: respawnMs })) === true;
    },
    async shakeSpots() {
      const rows = must(await admin.from("shake_spots").select("spot, gen, gone_at"));
      return Object.fromEntries((rows || []).map((r) => [r.spot, { gen: Number(r.gen), gone: r.gone_at ? Date.parse(r.gone_at) : null }]));
    },
    async shakeTake(key, gen, now, respawnMs) {
      return must(await admin.rpc("shake_take", { p_spot: key, p_gen: gen, p_now: new Date(now).toISOString(), p_respawn_ms: respawnMs })) === true;
    },
    async mineHit(user, day, cell, n, hp, oldest) {
      const r = must(await admin.rpc("mine_hit", { p_user: user, p_day: day, p_cell: cell, p_n: n, p_hp: hp, p_oldest: oldest }));
      return { hits: Number(r.hits), used: Number(r.used), broke: r.broke === true };
    },
    // (one short text for the whole day, "cell:hits,...|cell:code,...": no row cap, and little to send)
    async mineLook(day) {
      const [hits = "", things = ""] = String(must(await admin.rpc("mine_look", { p_day: day })) || "").split("|");
      return {
        hits: hits.split(",").filter(Boolean).map((p) => p.split(":").map(Number)),
        things: things.split(",").filter(Boolean).map((p) => {
          const [c, code] = p.split(":");
          return [Number(c), code];
        })
      };
    },
    async minePut(user, day, cells, code, most) {
      return (must(await admin.rpc("mine_put", { p_user: user, p_day: day, p_cells: cells, p_code: code, p_most: most })) || []).map(Number);
    },
    async mineMine(user, days, got = {}) {
      const rows = must(await admin.rpc("mine_mine", { p_user: user, p_days: days, p_got: got }));
      return (rows || []).map(([day, cell, n, broke]) => [day, Number(cell), Number(n), broke === true]);
    },
    async seen(user, now) {
      must(await admin.from("players_seen").upsert({ user_id: user, seen_at: new Date(now).toISOString() }));
    },
    async onlineSince(since) {
      const r = await admin.from("players_seen").select("user_id", { count: "exact", head: true }).gte("seen_at", new Date(since).toISOString());
      if (r.error) throw new Error(`database: ${r.error.message}`);
      return r.count || 0;
    },
    async forestBoss(now) {
      const B4 = T.forest.boss;
      const r = must(await admin.rpc("forest_boss_turn", { p_now: new Date(now).toISOString(), p_ms: B4.ms, p_gap_ms: B4.gapMs, p_min_gap_ms: B4.minGapMs }));
      return { n: Number(r.n), start: Number(r.start), cut: Number(r.cut) };
    },
    async forestBossCut(ms) {
      must(await admin.rpc("forest_boss_cut", { p_ms: ms }));
    },
    async forestJoins(boss) {
      const rows = must(await admin.from("forest_joins").select("attempt, user_id, name, unit, joined_at").eq("boss", boss));
      return rows.map((r) => ({ attempt: Number(r.attempt), user: r.user_id, name: r.name, unit: r.unit, at: Date.parse(r.joined_at) }));
    },
    async forestJoin({ boss, attempt, user, name, unit, now, party, waitMs }) {
      return must(await admin.rpc("forest_join", {
        p_boss: boss,
        p_attempt: attempt,
        p_owner: user,
        p_name: name,
        p_unit: unit,
        p_now: new Date(now).toISOString(),
        p_party: party,
        p_wait_ms: waitMs
      })) === true;
    },
    async boardSet(user, e) {
      if (!e.fish && !e.ever?.fish) {
        must(await admin.from("fish_board").delete().eq("user_id", user));
        return;
      }
      const ever3 = e.ever?.fish ? { e_best: e.ever.best, e_best_fish: e.ever.bestFish, e_fish: e.ever.fish, e_xp: e.ever.xp } : {};
      must(await admin.from("fish_board").upsert({ user_id: user, day: e.day, name: e.name, best: e.best, best_fish: e.bestFish, best_n: e.bestN || 0, fish: e.fish, xp: e.xp, ...ever3, updated_at: (/* @__PURE__ */ new Date()).toISOString() }));
    },
    async boardTop(user, n, day) {
      return must(await admin.rpc("fish_board_top", { p_user: user, p_n: n, p_day: day }));
    },
    async otterSet(user, row) {
      if (!row) {
        must(await admin.from("river_otters").delete().eq("user_id", user));
        return;
      }
      must(await admin.from("river_otters").upsert({ user_id: user, name: row.name, rarity: row.rarity, skin: row.skin, since: new Date(row.since).toISOString(), full_at: new Date(row.fullAt).toISOString() }));
    },
    async ottersAt(since) {
      const rows = must(await admin.from("river_otters").select("user_id, name, rarity, skin, since, full_at").gte("full_at", new Date(since).toISOString()).limit(50));
      return (rows || []).map((r) => ({ user: r.user_id, name: r.name, rarity: r.rarity, skin: r.skin, since: Date.parse(r.since), fullAt: Date.parse(r.full_at) }));
    },
    // what happened, for the owner's stats page (tools/supabase/schema.sql, "stats")
    async statsAdd(user, day, { all, me, cards: cards2, stages }) {
      must(await admin.rpc("stats_add", { p_user: user, p_day: day, p_all: all, p_me: me, p_cards: cards2, p_stages: stages }));
    },
    // the owner's polls (tools/supabase/schema.sql, "polls")
    async pollsFor(user, now) {
      return must(await admin.rpc("polls_for", { p_user: user, p_now: iso(now) }));
    },
    async pollVote(user, id, pick, now, note = null) {
      return must(await admin.rpc("poll_vote", { p_user: user, p_poll: id, p_pick: pick, p_now: iso(now), p_note: note }));
    },
    async pollDrop(user, id) {
      return must(await admin.rpc("poll_drop", { p_user: user, p_poll: id }));
    },
    // what the players tell the owner (tools/supabase/schema.sql, "feedback")
    async feedbackSend(user, kind, text, info, now) {
      return must(await admin.rpc("feedback_send", { p_user: user, p_kind: kind, p_body: text, p_info: info, p_now: iso(now) }));
    },
    async feedbackFor(user, now) {
      return must(await admin.rpc("feedback_for", { p_user: user, p_now: iso(now) }));
    },
    async feedbackDrop(user, id) {
      return must(await admin.rpc("feedback_drop", { p_user: user, p_id: id }));
    },
    async findAdd(e) {
      must(await admin.from("treasure_finds").insert({ user_id: e.user, name: e.name, card: e.card, n: e.n, at: new Date(e.at).toISOString() }));
    },
    async findsSince(since) {
      const rows = must(await admin.from("treasure_finds").select("id, user_id, name, card, n, at").gte("at", new Date(since).toISOString()).order("at", { ascending: false }).limit(20));
      return (rows || []).map((r) => ({ id: r.id, user: r.user_id, name: r.name, card: r.card, n: r.n, at: Date.parse(r.at) }));
    },
    async boardPrizes(user, day) {
      return must(await admin.rpc("fish_prizes_due", { p_user: user, p_day: day }));
    },
    // the casino's leaderboard (tools/supabase/schema.sql casino_board)
    async casinoSet(user, e) {
      must(await admin.from("casino_board").upsert({
        user_id: user,
        name: e.name,
        day: e.date,
        d_bet: e.day?.bet ?? null,
        d_net: e.day?.net ?? null,
        d_win: e.day?.win ?? null,
        d_game: e.day?.game ?? null,
        e_bet: e.ever?.bet || 0,
        e_net: e.ever?.net || 0,
        e_win: e.ever?.win || 0,
        e_game: e.ever?.game ?? null,
        updated_at: (/* @__PURE__ */ new Date()).toISOString()
      }));
    },
    async casinoTop(user, n, day) {
      return must(await admin.rpc("casino_board_top", { p_user: user, p_n: n, p_day: day }));
    },
    async casinoPrizes(user, day) {
      return must(await admin.rpc("casino_prizes_due", { p_user: user, p_day: day }));
    },
    // the mine's leaderboard (tools/supabase/schema.sql mine_board)
    async mineBoardSet(user, e) {
      must(await admin.from("mine_board").upsert({
        user_id: user,
        name: e.name,
        day: e.date,
        d_cells: e.day?.cells ?? null,
        d_xp: e.day?.xp ?? null,
        e_cells: e.ever?.cells || 0,
        e_xp: e.ever?.xp || 0,
        updated_at: (/* @__PURE__ */ new Date()).toISOString()
      }));
    },
    async mineBoardTop(user, n, day) {
      return must(await admin.rpc("mine_board_top", { p_user: user, p_n: n, p_day: day }));
    },
    async minePrizes(user, day) {
      return must(await admin.rpc("mine_prizes_due", { p_user: user, p_day: day }));
    },
    // the Deep's leaderboard (tools/supabase/schema.sql deep_board)
    async deepSet(user, e) {
      must(await admin.from("deep_board").upsert({ user_id: user, name: e.name, week: e.week, stage: e.stage, reached_ms: Math.round(e.at), ...e.ever?.stage ? { e_stage: e.ever.stage, e_ms: Math.round(e.ever.at) } : {}, updated_at: (/* @__PURE__ */ new Date()).toISOString() }));
    },
    async deepTop(user, n, week) {
      return must(await admin.rpc("deep_board_top", { p_user: user, p_n: n, p_week: week }));
    },
    async deepPrizes(user, week) {
      return must(await admin.rpc("deep_prizes_due", { p_user: user, p_week: week }));
    },
    // the Giant (tools/supabase/schema.sql giant_weeks, giant_hits): one atomic add, one look
    async giantHit(user, week, name, n, hp, now, oldest) {
      const r = must(await admin.rpc("giant_hit", { p_user: user, p_week: week, p_name: name, p_n: n, p_hp: hp, p_now: new Date(now).toISOString(), p_oldest: oldest }));
      return { dealt: Number(r.dealt), used: Number(r.used), fell: r.fell === true, hp: Number(r.hp) };
    },
    async giantLook(week, prev) {
      const r = must(await admin.rpc("giant_look", { p_week: week, p_prev: prev })) || {};
      return {
        hp: r.hp == null ? null : Number(r.hp),
        dealt: Number(r.dealt) || 0,
        fellAt: r.fell == null ? null : Number(r.fell),
        before: Number(r.before) || 0,
        by: (r.by || []).map(([user, name, n, at2]) => ({ user, name: String(name || ""), n: Number(n) || 0, at: at2 == null ? null : Number(at2) })),
        parts: (Array.isArray(r.parts) ? r.parts : []).map(([user, name, item, n]) => [user, String(name || ""), String(item || ""), Number(n) || 0])
      };
    },
    // the two newest Giants (tools/supabase/schema.sql giant_lives, 0.48.21): which stands now is worked out from them
    async giantLives() {
      const r = must(await admin.rpc("giant_lives", {})) || [];
      return (Array.isArray(r) ? r : []).map((x) => ({
        week: String(x.week || ""),
        hp: Number(x.hp) || 0,
        dealt: Number(x.dealt) || 0,
        fellAt: x.fell == null ? null : Number(x.fell),
        weekly: x.weekly === true
      }));
    },
    // Giant's Hollow's catapult (tools/supabase/schema.sql giant_parts, giant_build): a week's pieces as [[user, name, item, n]]
    async giantBuild(user, name, week, gives, caps) {
      const r = must(await admin.rpc("giant_build", { p_user: user, p_name: name, p_week: week, p_gives: gives, p_caps: caps }));
      return { used: r?.used || {}, rows: (r?.rows || []).map(([u, nm, item, n]) => [u, String(nm || ""), String(item || ""), Number(n) || 0]) };
    },
    // the museum's Hall of Firsts (tools/supabase/schema.sql museum_firsts): the first to give a find keeps it
    async museumFirst(user, name, find, at2) {
      const rows = must(await admin.from("museum_firsts").upsert({ find, user_id: user, name, at_ms: Math.round(at2) }, { onConflict: "find", ignoreDuplicates: true }).select("find"));
      if (rows.length > 0) return true;
      const had = must(await admin.from("museum_firsts").select("user_id").eq("find", find).limit(1));
      return had[0]?.user_id === user;
    },
    async museumFirsts() {
      const rows = must(await admin.from("museum_firsts").select("find, user_id, name, at_ms").limit(500));
      return rows.map((r) => ({ find: r.find, user: r.user_id, name: r.name, at: Number(r.at_ms) }));
    },
    // town projects (tools/supabase/schema.sql town_gives, town_give, town_look): a week's gifts as [[user, name, item, n]]
    async townGive(user, name, week, gives, caps) {
      const r = must(await admin.rpc("town_give", { p_user: user, p_name: name, p_week: week, p_gives: gives, p_caps: caps }));
      return { used: r?.used || {}, rows: r?.rows || [] };
    },
    async townLook(week) {
      return must(await admin.rpc("town_look", { p_week: week })) || [];
    },
    // town buildings and the town hall's bingo (tools/supabase/schema.sql: town_built, bingo_done)
    async townBuilt() {
      return must(await admin.from("town_built").select("id")).map((r) => r.id).sort();
    },
    async townBuild(id, week) {
      return must(await admin.rpc("town_build", { p_id: id, p_week: week })) || [];
    },
    // (the buildings standing and the project the owner put on the lot: town_now)
    async townNow() {
      const r = must(await admin.rpc("town_now"));
      return { built: (r?.built || []).sort(), pick: r?.pick || null, begun: (r?.begun || []).sort() };
    },
    async bingoDo(user, name, look2, hat, week, squares) {
      return must(await admin.rpc("bingo_do", { p_user: user, p_name: name, p_look: look2, p_hat: hat, p_week: week, p_squares: squares })) || [];
    },
    async bingoLook(week) {
      return (must(await admin.rpc("bingo_look", { p_week: week })) || []).map((r) => [r[0], r[1], r[2], r[3], r[4], Number(r[5])]);
    },
    // the Market (tools/supabase/schema.sql: market_listings, market_orders, market_owed, market_sales)
    async tradeAdd(l) {
      const rows = must(await admin.from("market_listings").insert({
        seller: l.seller,
        name: l.name,
        count: l.count,
        n: l.card.n,
        card: l.card,
        card_id: l.id,
        kind: l.kind,
        rarity: l.rarity,
        price: l.price,
        auction: !!l.auction,
        listed_at: iso(l.listed),
        ends_at: iso(l.ends)
      }).select("id"));
      return Number(rows[0].id);
    },
    async tradeGet(id, now) {
      const rows = must(await admin.from("market_listings").select("id, seller, price, auction, bid, bidder").eq("id", id).eq("state", "open").gt("ends_at", iso(now)));
      const r = rows[0];
      return r ? { id: Number(r.id), seller: r.seller, price: Number(r.price), auction: r.auction, bid: Number(r.bid), bidder: r.bidder } : null;
    },
    async tradeBuy(id, buyer, now) {
      const r = must(await admin.rpc("market_buy", { p_id: id, p_buyer: buyer, p_now: iso(now) }));
      return r ? { id: Number(r.id), card: r.card, price: Number(r.price), seller: r.seller } : null;
    },
    async tradeUnbuy(id, buyer) {
      must(await admin.rpc("market_unbuy", { p_id: id, p_buyer: buyer }));
    },
    async tradeCancel(id, seller) {
      const rows = must(await admin.from("market_listings").update({ state: "cancelled" }).eq("id", id).eq("seller", seller).eq("state", "open").is("bidder", null).select("id"));
      return rows.length > 0;
    },
    async tradeBid(id, user, name, amount, now) {
      const r = must(await admin.rpc("market_bid", { p_id: id, p_user: user, p_name: name, p_amount: amount, p_now: iso(now), p_pct: T.trade.auction.stepPct, p_late_ms: T.trade.auction.late }));
      return r.why ? { why: r.why, least: r.least } : { ends: Number(r.ends) };
    },
    async tradeUnbid(id, user, amount) {
      must(await admin.rpc("market_unbid", { p_id: id, p_user: user, p_amount: amount }));
    },
    async marketSweep(now) {
      return must(await admin.rpc("market_sweep", { p_now: iso(now) }));
    },
    async marketOwed(user) {
      const rows = must(await admin.from("market_owed").select("id, coins, cards, what, item, n, count, listing, back, bid_of").eq("player", user).eq("state", "open").order("id").limit(200));
      return rows.map(owedOf);
    },
    async marketOwedDone(user, ids) {
      must(await admin.from("market_owed").update({ state: "given" }).eq("player", user).in("id", ids));
    },
    async tradePrices(now) {
      return must(await admin.rpc("market_prices", { p_now: iso(now) })) || {};
    },
    async tradeLeading(user) {
      const rows = must(await admin.from("market_listings").select("id").eq("state", "open").eq("auction", true).eq("bidder", user).limit(1e3));
      return rows.map((r) => Number(r.id));
    },
    async tradeBrowse(now, n) {
      const rows = must(await admin.from("market_listings").select("id, seller, name, card, price, auction, bid, bidder, bids, ends_at").eq("state", "open").gt("ends_at", iso(now)).order("id", { ascending: false }).limit(n));
      return rows.map((r) => ({
        id: Number(r.id),
        seller: r.seller,
        name: r.name,
        card: r.card,
        price: Number(r.price),
        auction: r.auction,
        bid: Number(r.bid),
        bidder: r.bidder,
        bids: r.bids,
        ends: Date.parse(r.ends_at)
      }));
    },
    async bazaarTrade({ user, name, item, side, price, qty = 0, budget = null, rest, now }) {
      const r = must(await admin.rpc("bazaar_trade", {
        p_user: user,
        p_name: name,
        p_item: item,
        p_side: side,
        p_price: price,
        p_qty: qty,
        p_cards: null,
        p_budget: Number.isFinite(budget) ? budget : null,
        p_rest: !!rest,
        p_now: iso(now)
      }));
      return { id: r.id == null ? null : Number(r.id), fills: (r.fills || []).map((f) => ({ price: Number(f.price) })), left: r.left };
    },
    async bazaarCancel(id, user) {
      const r = must(await admin.rpc("bazaar_cancel", { p_id: id, p_user: user }));
      return r ? { item: r.item, side: r.side, coins: Number(r.coins), count: Number(r.count) || 0 } : null;
    },
    async bazaarBook(depth) {
      return must(await admin.rpc("bazaar_book", { p_depth: depth })) || {};
    },
    async bazaarMine(user) {
      const rows = must(await admin.from("market_orders").select("id, side, item, price, qty, left_n, at").eq("player", user).eq("state", "open").order("id"));
      return rows.map((r) => ({ id: Number(r.id), side: r.side, item: r.item, price: Number(r.price), qty: r.qty, left: r.left_n, at: Date.parse(r.at) }));
    },
    // (a request whose save was not written: what it took back is put up again, as it was. Nobody can touch a cancelled one)
    async tradeUncancel(id, seller) {
      must(await admin.from("market_listings").update({ state: "open" }).eq("id", id).eq("seller", seller).eq("state", "cancelled"));
    },
    async bazaarUncancel(id, user) {
      must(await admin.from("market_orders").update({ state: "open" }).eq("id", id).eq("player", user).eq("state", "cancelled"));
    },
    // (starting over: the old game's orders off the book, what its listings and bids bring marked given as it comes)
    async marketForget(user) {
      return must(await admin.rpc("market_forget", { p_user: user }));
    },
    // the post box (tools/supabase/schema.sql swap_offers): gifts and swaps between friends
    async swapPlayers(since, n) {
      return (must(await admin.rpc("swap_players", { p_since: iso(since), p_n: n })) || []).map((r) => ({ user: r.user, name: r.name ?? null, seed: Number(r.seed), xp: Number(r.xp) || 0, kept: Array.isArray(r.kept) ? r.kept : [] }));
    },
    async swapHeld(user) {
      const r = must(await admin.rpc("swap_held", { p_user: user }));
      return r ? saveOf({ data: r.data, rev: 0, cards: r.cards }).data : null;
    },
    async swapAdd({ from, fromName, to, toName, kind, give, ask, rev, now, ends, dayStart, perDay, open }) {
      const r = must(await admin.rpc("swap_add", {
        p_sender: from,
        p_sender_name: fromName,
        p_taker: to,
        p_taker_name: toName,
        p_kind: kind,
        p_give: give,
        p_ask: ask,
        p_rev: rev,
        p_now: iso(now),
        p_ends: iso(ends),
        p_day_start: iso(dayStart),
        p_per_day: perDay,
        p_open: open
      }));
      return r?.why ? { why: r.why } : { id: Number(r.id) };
    },
    async swapGet(id) {
      const r = must(await admin.rpc("swap_get", { p_id: id }));
      return r ? { ...r, id: Number(r.id) } : null;
    },
    async swapAccept(id, user, rev, now, day, took) {
      const r = must(await admin.rpc("swap_accept", { p_id: id, p_user: user, p_rev: rev, p_now: iso(now), p_day: day, p_took: took }));
      return r?.why ? { why: r.why } : { heart: r?.heart === true };
    },
    async swapEnd(id, user, how, now) {
      const r = must(await admin.rpc("swap_end", { p_id: id, p_user: user, p_how: how, p_now: iso(now) }));
      return r?.ok ? { ok: true } : { why: r?.why || "That offer was answered already." };
    },
    async swapSettle(user, now) {
      return must(await admin.rpc("swap_settle", { p_user: user, p_now: iso(now) }));
    },
    async swapList(user, now, dayStart) {
      const r = must(await admin.rpc("swap_list", { p_user: user, p_now: iso(now), p_day_start: iso(dayStart) }));
      const at2 = (o) => ({ ...o, id: Number(o.id), at: Number(o.at), ends: Number(o.ends) });
      return { in: (r?.in || []).map(at2), out: (r?.out || []).map(at2), today: Number(r?.today) || 0 };
    },
    async swapForget(user) {
      return must(await admin.rpc("swap_forget", { p_user: user }));
    },
    // helpers lent to friends (tools/supabase/schema.sql lend_helpers: server/lend.js)
    async lendSet(user, { handle, name, helper, now }) {
      must(await admin.rpc("lend_set", { p_user: user, p_handle: handle, p_name: name, p_helper: helper, p_now: iso(now) }));
    },
    async lendList(since, n) {
      return (must(await admin.rpc("lend_list", { p_since: iso(since), p_n: n })) || []).map((r) => ({ user: r.user, handle: r.handle, name: r.name || "", helper: r.helper, week: r.week || "", wins: Number(r.wins) || 0 }));
    },
    async lendGet(handle, since) {
      const r = must(await admin.rpc("lend_get", { p_handle: handle, p_since: iso(since) }));
      if (!r) return null;
      const cards2 = {};
      for (const [uid, row] of Object.entries(r.cards || {})) cards2[uid] = r.packed ? unpackCard(uid, row) : row;
      return { user: r.user, name: r.name || "", helper: r.helper, cards: cards2 };
    },
    async lendWin(handle, from, fromName, week, most) {
      return must(await admin.rpc("lend_win", { p_handle: handle, p_from: from, p_from_name: fromName, p_week: week, p_most: most })) === true;
    },
    async lendMine(user) {
      const r = must(await admin.rpc("lend_mine", { p_user: user })) || {};
      return { total: Number(r.total) || 0, week: r.week || "", wins: Number(r.wins) || 0, by: Array.isArray(r.by) ? r.by : [], id: r.id ?? null };
    },
    async unlock(user, now) {
      let q = admin.from("saves").update({ lock_until: null }).eq("user_id", user);
      if (now != null) q = q.eq("lock_until", iso(now + LOCK_MS));
      await q;
    }
  };
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json2(405, { error: "POST only." });
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL"), Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false, autoRefreshToken: false } });
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    let who = null;
    const local = await checkToken(token).catch(() => null);
    if (local?.bad) return json2(401, { error: "Sign in first." });
    if (local?.user) who = { user: local.user, verified: !local.user.is_anonymous && !!local.user.email };
    else {
      const { data, error: whoError } = await admin.auth.getUser(token);
      if (!data?.user) return whoError && !(whoError.status >= 400 && whoError.status < 500) ? json2(503, { error: "The sign-in could not be checked. Try again in a moment." }) : json2(401, { error: "Sign in first." });
      who = { user: data.user, verified: !data.user.is_anonymous && !!data.user.email && !!data.user.email_confirmed_at };
    }
    let body;
    try {
      body = await req.json();
    } catch {
      return json2(400, { error: "Not a move list." });
    }
    const out = await play({
      user: who.user.id,
      ops: body?.ops ?? [],
      base: Number.isInteger(body?.base) ? body.base : null,
      seat: typeof body?.seat === "string" ? body.seat : null,
      db: database(admin),
      now: Date.now(),
      ver: typeof body?.ver === "string" ? body.ver : null,
      // (a page before 0.48.53 says none: an old one, never played: server/play.js otherVersion)
      social: body?.social ?? null,
      // (what the player did with the others, counted by the page: checked in server/record.js)
      // (a confirmed email, not a guest: only such players are on leaderboards. In a token, `email` is there only
      // once confirmed: an email being added waits elsewhere until its link is followed)
      verified: who.verified,
      // what others see of the player (leaderboards, otters) is finished after the answer has gone
      defer: (f) => {
        const p = f();
        if (globalThis.EdgeRuntime?.waitUntil) globalThis.EdgeRuntime.waitUntil(p);
        else return p;
      },
      seed: () => crypto.getRandomValues(new Uint32Array(1))[0]
    });
    return json2(out.status, out.body);
  } catch {
    return json2(500, { error: "The server had a problem. Try again." });
  }
});
