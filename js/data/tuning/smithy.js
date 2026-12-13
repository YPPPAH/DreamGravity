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
    // a roll again at the grindstone: coins by the equipment's rarity, and the ores
    reroll: { coins: { common: 400, basic: 600, uncommon: 1000, rare: 1800, superior: 2500, event: 2500 }, needs: { iron_ore: 1 } },
};
