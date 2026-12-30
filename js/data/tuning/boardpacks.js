// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.
// One file a feature, so that features built side by side do not change the same lines.

// The fishing and mining packs (the owner, 2026-12-30: "create a mining pack (drops ores) and a fishing pack (gives fish)
// (low grade packs and mid grade packs)"), each a low one and a mid one (`up`: the low one may turn into the mid one as
// it opens, as every pack with an `up`). Where they come from:
// - their own leaderboard's prizes (`board`: the fishing one's, the mine's): a place's pack is one of its board's own in
//   `T.prizes.ownPct` of a hundred (js/game/prizes.js), `rank` deciding which place: a low one #2's and #3's, a mid one
//   #1's. No other board draws them;
// - the townsfolk who work at it (T.folk.people `packs`: Marina the sailor, Dusty the miner) and the Mountains' order
//   board (T.mining.orders.pack), when their gift is a pack.
// `cards`: the only designs it holds (the mine's ores: its later floors' are in neither); `many`: how many of each card
// drawn come, by its rarity (ores come by the handful; a fish one by one). Every number mine.
const LOW_ORES = ['coal', 'copper_ore', 'tin_ore', 'iron_ore', 'gold_nugget'];
const MID_ORES = ['coal', 'anthracite', 'copper_ore', 'tin_ore', 'iron_ore', 'gold_nugget', 'silver_ore', 'cobalt_ore', 'mithril_ore'];

export const boardPacks = {
    fishing: { name: 'Fishing Pack', up: 'fishing_advanced', board: 'fishing', rank: 2.6, price: null, holds: { fish: 3 },
        odds: { common: 40, basic: 32, uncommon: 18, rare: 8, superior: 2 } },
    fishing_advanced: { name: 'Advanced Fishing Pack', board: 'fishing', rank: 4, price: null, holds: { fish: 3 },
        odds: { uncommon: 45, rare: 33, superior: 16, epic: 5, heroic: 1 } },
    mining: { name: 'Mining Pack', up: 'mining_advanced', board: 'mine', rank: 2.6, price: null, holds: { material: 3 }, cards: LOW_ORES,
        odds: { uncommon: 85, rare: 15 }, many: { uncommon: [6, 12], rare: [2, 4] } },
    mining_advanced: { name: 'Advanced Mining Pack', board: 'mine', rank: 4, price: null, holds: { material: 3 }, cards: MID_ORES,
        odds: { uncommon: 50, rare: 42, epic: 8 }, many: { uncommon: [10, 20], rare: [3, 6], epic: [1, 2] } },
};
