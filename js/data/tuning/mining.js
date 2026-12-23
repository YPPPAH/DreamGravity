// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.
// One file a feature, so that features built side by side do not change the same lines.

// The mine at the Mountains (js/game/mine.js): one mine a day (`dayMs`), the same for every player, dug through
// together. Its stone is shared: a hit by anyone counts on a cell, and when a cell gives way, everyone who hit it
// gets what was in it. `hp`: how many hits each kind of cell takes; `loot`: what it gives, each [id, in how many of a
// hundred, how many] (a material, `coins` [least, most], or a pack); `xp`: Mining XP for a cell given way (each hit
// also gives `xpHit`). The lamp: a hit burns one of its `lamp.max`, and it fills again one every `lamp.refillMs`.
// `hitMs`: a swing at least this long. (The numbers are mine, a first go: the user will play it and say.)
export const mining = {
    dayMs: 24 * 3600 * 1000,
    hitMs: 550,
    lamp: { max: 300, refillMs: 60 * 1000 },
    xpHit: 1,
    hp: {
        dirt: 3, stone: 6, hard: 10,
        coal: 7, copper: 8, tin: 8, iron: 10, gold: 12, quartz: 12, obsidian: 14, gem: 16,
        geode: 9, fossil: 9, chest: 6, crystal: 12,
    },
    xp: {
        dirt: 2, stone: 4, hard: 7,
        coal: 6, copper: 8, tin: 8, iron: 12, gold: 18, quartz: 18, obsidian: 22, gem: 40,
        geode: 20, fossil: 20, chest: 15, crystal: 30,
    },
    loot: {
        dirt: [['gravel', 25, 1], ['sand', 12, 1], ['clay', 10, 1]],
        stone: [['cobblestone', 55, 1], ['flint', 8, 1], ['coal', 5, 1]],
        hard: [['cobblestone', 50, 2], ['flint', 15, 1], ['salt_crystals', 8, 1], ['lichen', 6, 1]],
        coal: [['coal', 100, 2], ['coal', 40, 1]],
        copper: [['copper_ore', 100, 1], ['copper_ore', 45, 1]],
        tin: [['tin_ore', 100, 1], ['tin_ore', 45, 1]],
        iron: [['iron_ore', 100, 1], ['iron_ore', 35, 1]],
        gold: [['gold_nugget', 100, 1], ['gold_nugget', 20, 1]],
        quartz: [['quartz', 100, 1], ['geode', 8, 1]],
        obsidian: [['obsidian_shard', 100, 1], ['obsidian_shard', 25, 1]],
        gem: [['gem', 100, 1]],                           // (`gem`: one of T.forage.gems)
        geode: [['geode', 100, 1]],
        fossil: [['fossil', 100, 1]],
        chest: [['coins', 100, [150, 450]], ['pack:materials', 22, 1], ['pack:materials_advanced', 5, 1], ['rune_stone', 6, 1]],
        crystal: [['gem', 100, 1], ['quartz', 60, 1]],
    },
    // the layout (js/game/mine.js mineLayout; its size in cells is the picture's, js/data/mine.js grid): how many
    // caverns, ore veins and hidden finds
    caverns: [3, 5], veins: [16, 22], finds: { geode: 3, fossil: 3 },
    // the ores a vein may be of, by how deep it lies (0: by the way in, 1: the far end), each with its weight
    ores: [
        { to: 0.4, kinds: { coal: 5, copper: 4, tin: 4, iron: 1 } },
        { to: 0.75, kinds: { coal: 2, copper: 3, tin: 3, iron: 4, gold: 2, quartz: 2 } },
        { to: 1.01, kinds: { iron: 3, gold: 3, quartz: 3, obsidian: 3, gem: 2 } },
    ],
    // who gets a cell's finds: whoever broke it, and whoever gave it at least `share` of its hits (so up to 1 / share
    // players get them: helping pays). Finds of a cell broken after the day ended are still given for `keepDays` mines.
    share: 1 / 3,
    keepDays: 2,
    // Mining XP: level L to L + 1 takes xpBase + xpStep x (L - 1), up to maxLevel (as fishing)
    xpBase: 50, xpStep: 25, maxLevel: 50,
};
