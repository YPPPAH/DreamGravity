// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.

// The Plaza's blacksmith (js/ui/smithy.js; the rules: js/game/smithy.js). At the
// grindstone an equipment's stats are rolled again (its +, level and number kept) for coins and ores. At the anvil the
// Forge's upgrades are done too (T.upgrade: the same costs, a better chance than at the Forge).
export const smithy = {
    // a roll again at the grindstone: coins by the equipment's rarity, and a material of its own for each rarity (an
    // event's equipment: coins and the event's own money, Candy Canes)
    reroll: {
        coins: { common: 400, basic: 600, uncommon: 1000, rare: 1800, superior: 2500, event: 2500 },
        needs: { common: { cobblestone: 1 }, basic: { tin_ore: 1 }, uncommon: { copper_ore: 1 }, rare: { obsidian_shard: 1 },
            superior: { gold_nugget: 1 }, event: { candy_cane: 2 } },
    },
    // Smelting an equipment in the furnace: `base` materials, and one more for each point of a game at the fire (one of
    // three at random, each scored 0 to `rounds`; `hard` makes it harder by the equipment's rarity). Each material is drawn from `pool`, its tier by `odds` (per cent, by the equipment's rarity).
    smelt: {
        base: 1, rounds: 3,
        most: 100,             // pieces smelted at once, at one heat game (as the cauldron's creatures: mine, 2026-12-30)
        // (js/ui/smeltgames.js: how much harder each game is, 0 to 1)
        hard: { common: 0, basic: 0.2, uncommon: 0.4, rare: 0.6, superior: 0.8, event: 0.8 },
        pool: { junk: ['cobblestone', 'gravel'], uncommon: ['coal', 'copper_ore', 'iron_ore', 'tin_ore'],
            rare: ['gold_nugget', 'obsidian_shard'], epic: ['ruby', 'sapphire', 'emerald'] },
        odds: {
            common: { junk: 60, uncommon: 35, rare: 5 },
            basic: { junk: 45, uncommon: 45, rare: 10 },
            uncommon: { junk: 25, uncommon: 53, rare: 20, epic: 2 },
            rare: { junk: 10, uncommon: 45, rare: 38, epic: 7 },
            superior: { uncommon: 35, rare: 50, epic: 15 },
            event: { uncommon: 35, rare: 50, epic: 15 },
        },
    },
};
