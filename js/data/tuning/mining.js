// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.
// One file a feature, so that features built side by side do not change the same lines.

// The mine at the Mountains (js/game/mine.js): one mine a day (`dayMs`), the same for every player, dug through
// together. Its stone is shared: a hit by anyone counts on a cell, and when a cell gives way, everyone who hit it
// gets what was in it. `hp`: how many hits each kind of cell takes; `loot`: what it gives, each [id, in how many of a
// hundred, how many] (a material, `coins` [least, most], or a pack); `xp`: Mining XP for a cell given way (each hit
// also gives `xpHit`). No lamp nor energy: a player digs as long as they like (the user, 2026-12-23: no time gates).
// `hitMs`: a swing takes this long; the server takes no more hits than that pace allows (`slack` more, at most
// `burst` at once after a pause). (The numbers are mine, a first go: the user will play it and say.)
export const mining = {
    dayMs: 24 * 3600 * 1000,
    hitMs: 550,
    slack: 4, burst: 200,
    xpHit: 0,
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
    // (the user, 2026-12-23: mostly 1 of a basic material; a second now and then)
    loot: {
        dirt: [['gravel', 25, 1], ['sand', 12, 1], ['clay', 10, 1]],
        stone: [['cobblestone', 55, 1], ['flint', 8, 1], ['coal', 5, 1]],
        hard: [['cobblestone', 50, 1], ['flint', 15, 1], ['salt_crystals', 8, 1], ['lichen', 6, 1]],
        coal: [['coal', 100, 1], ['coal', 15, 1]],
        copper: [['copper_ore', 100, 1], ['copper_ore', 15, 1]],
        tin: [['tin_ore', 100, 1], ['tin_ore', 15, 1]],
        iron: [['iron_ore', 100, 1], ['iron_ore', 15, 1]],
        gold: [['gold_nugget', 100, 1], ['gold_nugget', 10, 1]],
        quartz: [['quartz', 100, 1], ['geode', 8, 1]],
        obsidian: [['obsidian_shard', 100, 1], ['obsidian_shard', 15, 1]],
        gem: [['gem', 100, 1]],                           // (`gem`: one of T.forage.gems)
        geode: [['geode', 100, 1]],
        fossil: [['fossil', 100, 1]],
        chest: [['coins', 100, [150, 450]], ['pack:materials', 22, 1], ['pack:materials_advanced', 5, 1], ['rune_stone', 6, 1]],
        crystal: [['gem', 100, 1], ['quartz', 60, 1]],
    },
    // the layout (js/game/mine.js mineLayout; its size in cells is the picture's, js/data/mine.js grid). `bands`: the rock
    // by how far in a cell is (0: the way in, 1: the far end), up to `to`. `caverns`: hidden caves. `pockets`: ore in
    // clusters of `size` cells, `count` tries at it, each kept in `keep` + (1 - keep) x depth of a hundred (so few near
    // the way in), none nearer than `from`; `ores`: which ore a pocket is of at its depth, by weight. `finds`: hidden
    // alone in the rock, no nearer than `findsFrom`.
    bands: [{ to: 0.12, dirt: 0.75 }, { to: 0.5, dirt: 0.12, hard: 0.15 }, { to: 1.01, dirt: 0, hard: 0.6 }],
    caverns: [14, 20],
    pockets: { count: 150, size: [3, 9], keep: 0.15, from: 0.07 },
    finds: { geode: 10, fossil: 10 }, findsFrom: 0.2,
    ores: [
        { to: 0.3, kinds: { coal: 6, copper: 4, tin: 4 } },
        { to: 0.6, kinds: { coal: 2, copper: 3, tin: 3, iron: 5, gold: 1, quartz: 2 } },
        { to: 1.01, kinds: { iron: 3, gold: 3, quartz: 3, obsidian: 3, gem: 2 } },
    ],
    // who gets a cell's finds: whoever broke it, and whoever gave it at least `share` of its hits (so up to 1 / share
    // players get them: helping pays). Finds of a cell broken after the day ended are still given for `keepDays` mines.
    share: 1 / 3,
    keepDays: 2,
    // Mining XP: level L to L + 1 takes xpBase + xpStep x (L - 1), up to maxLevel. With no lamp the pace is the
    // digging: about 5,000 XP an hour near the way in (more deeper), 221,000 to level 50: some 40-50 hours of it.
    xpBase: 200, xpStep: 180, maxLevel: 50,
};
