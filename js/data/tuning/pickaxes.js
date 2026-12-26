// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.

// Pickaxes (js/game/pickaxes.js): made at the Mountains' tool shed, one from the one before (an upgrade, not a pile: the
// pickaxe before goes into the new one). Everybody starts with the Wooden Pickaxe. The best one held is the one used, by
// itself: each swing counts `power` hits on the rock (the swings' pace is the same: T.mining.hitMs). The rock counts in
// eighths of a hit (js/game/mine.js UNIT), so a power is a whole number of eighths, and so is half of it: 1, 1.25,
// 1.5... A support beside the rock still counts every swing twice over (T.mining.kit.support.times): 2.5 with a Copper
// Pickaxe. `hardness`: the rock it breaks in full; one harder, a swing counts half; harder still, nothing
// (T.mining.hardness: the owner's rule, 2026-12-25; the numbers the lead's).
// `level`: the Mining level it is made from; `needs`: the cards it takes (made at the smelter, found in the mine, logs
// from the Forest's trees); `coins`: what it costs besides. `rarity`: its card's frame.
// (Every number is mine, a first go, sized on a player digging an hour a day: Copper on the first day, Bronze on the
// third, Iron by the fifth (with Mining 10: floor 2's rock, twice as hard, then digs at floor 1's wooden pace), Gold in
// the second week, Obsidian in the third. The owner will play it and say.)
export const pickaxes = {
    tiers: {
        wooden: { name: 'Wooden Pickaxe', rarity: 'common', power: 1, hardness: 0, level: 1 },
        copper: { name: 'Copper Pickaxe', rarity: 'basic', power: 1.25, hardness: 1, level: 3, coins: 100, needs: { copper_ingot: 3, wood_log: 2 } },
        bronze: { name: 'Bronze Pickaxe', rarity: 'uncommon', power: 1.5, hardness: 2, level: 6, coins: 500, needs: { bronze_ingot: 3, wood_log: 3 } },
        iron: { name: 'Iron Pickaxe', rarity: 'rare', power: 2, hardness: 3, level: 10, coins: 2000, needs: { iron_ingot: 8, wood_log: 4 } },
        gold: { name: 'Gold Pickaxe', rarity: 'superior', power: 2.5, hardness: 4, level: 20, coins: 10000, needs: { gold_ingot: 5, iron_ingot: 6 } },
        // (the top one takes the second floor's rarest ore too: Mithril Ore, found nowhere else, in its outer reaches; a
        // Gold Pickaxe breaks it, at half its pace there)
        obsidian: { name: 'Obsidian Pickaxe', rarity: 'epic', power: 3, hardness: 5, level: 30, coins: 25000, needs: { obsidian_shard: 40, gold_ingot: 5, quartz: 15, mithril_ore: 5 } },
        // (the floors further down's, 2026-12-26: the owner's names, rarities, powers, hardness and levels; the coins and
        // needs mine: the fourth floor's ingots and gems for the Adamantite one, the fifth's for the Orichalcum one, and the
        // silver and mithril ingots, of no other use so far. Each breaks the next floor's own finds: the Adamantite one the
        // fifth's (7) at half its pace, the Orichalcum one the sixth's (8) at half its pace)
        adamantite: { name: 'Adamantite Pickaxe', rarity: 'heroic', power: 3.5, hardness: 6, level: 40, coins: 60000, needs: { platinum_ingot: 8, adamantite: 5, mithril_ingot: 3, silver_ingot: 6 } },
        orichalcum: { name: 'Orichalcum Pickaxe', rarity: 'elite', power: 4, hardness: 7, level: 50, coins: 150000, needs: { orichalcum_ingot: 10, sunstone: 5, mithril_ingot: 5, platinum_ingot: 4 } },
    },
};
