// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.

// The Plaza's blacksmith (js/ui/smithy.js; the rules: js/game/smithy.js). Its racks hold `stock` pieces of equipment a day (UTC),
// `mix` of each rarity, chosen by the day; one is made for the player at the anvil for its rarity's coins and ores. At the
// grindstone an equipment's stats are rolled again (its +, level and number kept) for coins and ores. At the anvil the
// Forge's upgrades are done too (T.upgrade: the same costs and chances).
export const smithy = {
    mix: { common: 3, basic: 2, uncommon: 2, rare: 1 },          // the racks' pieces a day, by rarity (8 racks)
    price: {
        common: { coins: 1500, needs: { copper_ore: 2 } },
        basic: { coins: 3000, needs: { iron_ore: 2 } },
        uncommon: { coins: 6000, needs: { iron_ore: 3, tin_ore: 2 } },
        rare: { coins: 15000, needs: { iron_ore: 4, gold_nugget: 2 } },
    },
    // a roll again at the grindstone: coins by the equipment's rarity, and a material of its own for each rarity
    reroll: {
        coins: { common: 400, basic: 600, uncommon: 1000, rare: 1800, superior: 2500, event: 2500 },
        needs: { common: { cobblestone: 1 }, basic: { tin_ore: 1 }, uncommon: { copper_ore: 1 }, rare: { obsidian_shard: 1 },
            superior: { gold_nugget: 1 }, event: { gold_nugget: 1 } },
    },
    // Smelting an equipment in the furnace: `base` materials, and one more for each point of a game at the fire (one of
    // five at random, each scored 0 to `rounds`; the needle's crosses its gauge in `sweepMs`, the white heat `zonePct` of
    // it wide, by the equipment's rarity). Each material is drawn from `pool`, its tier by `odds` (per cent, by the equipment's rarity).
    smelt: {
        base: 1, rounds: 3,
        zonePct: { common: 30, basic: 26, uncommon: 22, rare: 18, superior: 15, event: 15 },
        sweepMs: { common: 1200, basic: 1100, uncommon: 1000, rare: 900, superior: 800, event: 800 },
        // the other games (js/ui/smeltgames.js): how much harder each is, 0 to 1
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
