// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.
// One file a feature, so that features built side by side do not change the same lines.

// The mine at the Mountains (js/game/mine.js): one mine a day (`dayMs`), the same for every player, dug through
// together. Its stone is shared: a hit by anyone counts on a cell, and when a cell gives way, the player whose hit broke
// it gets what was in it and its Mining XP (the owner, 2026-12-25: "the last hitter gets the rewards", the XP too).
// `hp`: how many hits each kind of cell takes; `loot`: what it gives, each [id, in how many of a hundred, how many] (a
// material, `coins` [least, most], or a pack); `xp`: Mining XP for a cell given way (each hit also gives `xpHit`);
// `hardness`: how hard it is, against the pickaxe's (`deeper` and `hardness` below). The floors below the first take
// and give more of each (`deeper`, `floors`). No lamp nor energy: a player digs as long as they like (the user, 2026-12-23: no time gates).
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
        bigchest: 8,                                      // (the boosted chest beside the way down's ladder: mine, 2026-12-30)
        gate: 10,                                         // (the way down: nothing to break since 2026-12-30, a ladder in its room)
        silver: 12, anthracite: 9, fluorite: 13, mithril: 18,     // (the lower floor's own ores, times its `hp` there)
        // (each further floor's own ore and rare gem, 2026-12-26: as the deep ores, times their floor's `hp` there; the
        // fifth's and the sixth's a little fewer, as their floors take x16 and x32: a Starmetal Ore rock 2,048 hits, 128
        // swings of the Orichalcum Pickaxe at its half pace, about 70 seconds alone. Mine)
        cobalt: 12, moonstone: 14, platinum: 12, adamantite: 15, orichalcum: 10, sunstone: 13, starmetal: 8, void: 12,
    },
    xp: {
        dirt: 2, stone: 4, hard: 7,
        coal: 6, copper: 8, tin: 8, iron: 12, gold: 18, quartz: 18, obsidian: 22, gem: 40,
        geode: 20, fossil: 20, chest: 15, crystal: 30,
        bigchest: 40,
        gate: 40,
        silver: 20, anthracite: 10, fluorite: 24, mithril: 50,
        cobalt: 22, moonstone: 40, platinum: 24, adamantite: 44, orichalcum: 26, sunstone: 48, starmetal: 28, void: 52,
    },
    // Hardness (the owner, 2026-12-25: "a hardness multiplies the hits taken for bigger hardness"): every rock has one,
    // every pickaxe too (T.pickaxes.tiers). A rock as hard as the pickaxe or softer: a swing counts in full; one harder:
    // half (it takes twice the swings); two or more harder: a swing does nothing (the page does not swing; the server
    // counts none). These are the first floor's; a floor below adds `deeper.hard` a floor. (The owner's rule; the
    // numbers the lead's, the lower floor's own ores mine: 3 to Rare, Epic mithril 4, so a Gold Pickaxe still breaks it.)
    hardness: {
        dirt: 0, stone: 1, hard: 2,
        coal: 1, copper: 1, tin: 1, iron: 2, gold: 2, quartz: 2, obsidian: 3, gem: 3,
        chest: 0, geode: 1, fossil: 1, crystal: 2,
        bigchest: 0,
        gate: 2,                                          // (as the hard rock round it)
        anthracite: 3, silver: 3, fluorite: 3, mithril: 4,
        // (the further floors' own: 3 each, so that on its floor each is breakable: the third's and the fourth's with the
        // Obsidian Pickaxe (5 and 6), the fifth's with the Adamantite one (7, at half its pace), the sixth's with the
        // Orichalcum one (8, at half its pace: room for a better pickaxe later). Mine, 2026-12-26)
        cobalt: 3, moonstone: 3, platinum: 3, adamantite: 3, orichalcum: 3, sunstone: 3, starmetal: 3, void: 3,
    },
    // (the user, 2026-12-23: mostly 1 of a basic material; a second now and then)
    // `soil` in a loot list: one of these, by weight (js/game/mine.js rollLoot). Dirt rolled gravel, sand and clay each on
    // its own (25, 12 and 10 of a hundred), so 57 blocks of a hundred gave nothing; the owner asked why (2026-12-25).
    // Now every block of dirt gives one, in the same shares as before, and 1 in 10 a second. (The 10: mine.)
    soil: { gravel: 53, sand: 26, clay: 21 },
    loot: {
        dirt: [['soil', 100, 1], ['soil', 10, 1]],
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
        // the boosted chest beside the way down (the owner, 2026-12-30: "for the first", each day a floor; the numbers mine):
        // about three times a chest's coins, a Materials Pack always, the rest five times as likely (its Swift Boots and a
        // deep floor's relic twice: T.boots.mine, js/game/relics.js)
        bigchest: [['coins', 100, [500, 1300]], ['pack:materials', 100, 1], ['pack:materials_advanced', 25, 1], ['rune_stone', 30, 1]],
        crystal: [['gem', 100, 1], ['quartz', 60, 1]],
        gate: [['cobblestone', 50, 1], ['flint', 15, 1], ['salt_crystals', 8, 1], ['lichen', 6, 1]],     // (hard rock's)
        silver: [['silver_ore', 100, 1], ['silver_ore', 12, 1]],
        anthracite: [['anthracite', 100, 1], ['anthracite', 20, 1]],
        fluorite: [['fluorite', 100, 1], ['fluorite', 8, 1]],
        mithril: [['mithril_ore', 100, 1]],
        // (each further floor's own ore, its main find, and its rare gem)
        cobalt: [['cobalt_ore', 100, 1], ['cobalt_ore', 12, 1]],
        moonstone: [['moonstone', 100, 1]],
        platinum: [['platinum_ore', 100, 1], ['platinum_ore', 10, 1]],
        adamantite: [['adamantite', 100, 1]],
        orichalcum: [['orichalcum_ore', 100, 1], ['orichalcum_ore', 8, 1]],
        sunstone: [['sunstone', 100, 1]],
        starmetal: [['starmetal_ore', 100, 1], ['starmetal_ore', 6, 1]],
        void: [['void_crystal', 100, 1]],
    },
    // the layout (js/game/mine.js mineLayout; its size in cells is the picture's, js/data/mine.js grid). `bands`: the rock
    // by how far in a cell is (0: the way in, 1: the far end), up to `to`. `caverns`: hidden caves. `pockets`: ore in
    // clusters of `size` cells, `count` tries at it, each kept in `keep` + (1 - keep) x depth of a hundred (so few near
    // the way in), none nearer than `from`; `ores`: which ore a pocket is of at its depth, by weight. `finds`: hidden
    // alone in the rock, no nearer than `findsFrom`.
    bands: [{ to: 0.3, dirt: 0.75 }, { to: 0.5, dirt: 0.12, hard: 0.15 }, { to: 1.01, dirt: 0, hard: 0.6 }],   // (the dirt out to 0.3, not 0.12: the user, 2026-12-24, for sand, clay and gravel)
    caverns: [14, 20],
    pockets: { count: 150, size: [3, 9], keep: 0.15, from: 0.07 },
    finds: { geode: 10, fossil: 10 }, findsFrom: 0.2,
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
        { to: 1.01, kinds: { copper: 2.5, tin: 2.5, iron: 3, gold: 3, quartz: 3, obsidian: 1, gem: 0.7 } },
    ],
    // Crystal veins at night (js/game/mine.js veinsOf; night: T.night, with night life on): `count` plain rocks of the
    // day's mine glow (stone or hard rock, none beside another, none nearer the way in than `from`), the same for
    // everybody, others each night. Their glow shows through the dark. The hit that breaks one at night takes its `loot`
    // (as `loot` above) and `xp` more Mining XP, besides the rock's own finds; by day it is a plain rock. (The owner asked
    // for crystals to mine at night, 2026-12-24; the numbers mine.)
    veins: { count: 24, from: 0.1, loot: [['quartz', 100, 1], ['amethyst', 10, 1]], xp: 15 },
    // (veins glow on the first floor only)
    // The mine's treasures (js/game/minetreasure.js; cards source 'mine', kind 'treasure'): any rock broken, of any
    // kind, on any floor, holds one in `treasureIn` (as rare as the Lake's and those shaken out), for the player whose hit
    // breaks it, besides its finds, on dice of their own; each of them as likely. What holding one gives, for good (one
    // is enough, as T.fishing.treasureBonus): the Heart of the Mountain, Fortune: each rock the holder breaks gives its
    // cards once more in `fortunePct` of a hundred (one more of each card it drops; coins and packs as they are); the
    // Dragon Fossil `mineXpPct` % more Mining XP. (The owner's design and numbers, 2026-12-25.)
    treasureIn: 1000000,
    // A pack in the rock (js/game/mine.js rockPack): any rock broken, of any kind, on any floor (by a swing, dynamite or
    // anything else that breaks it), gives the player whose hit broke it a `pack` besides its finds, one rock in `oneIn`, on
    // dice of its own; from Mining level `advancedFrom` on, `advancedPct` of a hundred of those are the `advanced` pack
    // instead. (The 1 in 700 the owner's pick, 2026-12-31: "1 rock in 700"; the one in ten Advanced from Mining 30 mine.)
    rockPack: { oneIn: 700, pack: 'mining', advanced: 'mining_advanced', advancedFrom: 30, advancedPct: 10 },
    // (twice the owner's 10 since 2026-12-26: every treasure's buff, js/data/tuning/fishing.js treasureBonus; the Heart's
    // Fortune 50 since R16-7, the owner's, 2027-01-01: on top of the Fortune Stone, js/data/tuning/fortune.js)
    treasureBonus: {
        mountain_heart: { fortunePct: 50 },
        dragon_fossil: { mineXpPct: 20 },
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
            finds: { geode: 20, fossil: 18 }, findsFrom: 0.12,
            ores: [
                { to: 0.3, kinds: { coal: 6, copper: 5, tin: 6, iron: 5, anthracite: 4, silver: 1 } },
                { to: 0.6, kinds: { coal: 2, copper: 2.4, tin: 3.4, iron: 4.5, gold: 2, quartz: 3, anthracite: 2.5, silver: 2, fluorite: 2, obsidian: 1 } },
                { to: 1.01, kinds: { iron: 1.5, gold: 3, quartz: 2, obsidian: 2.4, gem: 2.4, silver: 2, fluorite: 1.6, mithril: 1.2 } },
            ],
            // (its way down to the third, since 2026-12-26: drawn from rolls of its own, the rest of its layout as it was.
            // `anywhere` (the owner, 2026-12-30: "fully random so it can spawn at 1 block at the rope or at the furthest
            // corner of the map"): any rock of the floor, each as likely; it looks like the rock it took the place of)
            gate: { anywhere: true },
        },
        3: {
            level: 20,
            bands: [{ to: 0.25, dirt: 0.18, hard: 0.15 }, { to: 0.55, dirt: 0.04, hard: 0.4 }, { to: 1.01, dirt: 0, hard: 0.66 }],
            caverns: [28, 37],
            pockets: { count: 380, size: [3, 9], keep: 0.4, from: 0.05 },
            finds: { geode: 23, fossil: 21 }, findsFrom: 0.12,
            ores: [
                { to: 0.3, kinds: { coal: 4, copper: 3, tin: 4, iron: 5, anthracite: 5, silver: 2, gold: 1, cobalt: 6 } },
                { to: 0.6, kinds: { copper: 1.5, tin: 2, iron: 3.5, gold: 2.5, quartz: 3, anthracite: 2.5, silver: 2.5, fluorite: 2.5, obsidian: 1.5, cobalt: 7 } },
                { to: 1.01, kinds: { iron: 1, gold: 3, quartz: 2, obsidian: 2.8, gem: 2.8, silver: 2.2, fluorite: 1.8, mithril: 1.6, cobalt: 6, moonstone: 1.6 } },
            ],
            gate: { anywhere: true },
        },
        4: {
            level: 30,
            bands: [{ to: 0.25, dirt: 0.14, hard: 0.18 }, { to: 0.55, dirt: 0.03, hard: 0.45 }, { to: 1.01, dirt: 0, hard: 0.7 }],
            caverns: [31, 42],
            pockets: { count: 433, size: [3, 9], keep: 0.4, from: 0.05 },
            finds: { geode: 26, fossil: 24 }, findsFrom: 0.12,
            ores: [
                { to: 0.3, kinds: { coal: 3, copper: 2, tin: 2, iron: 4, anthracite: 5, silver: 3, gold: 2, quartz: 1, cobalt: 2, platinum: 6 } },
                { to: 0.6, kinds: { iron: 3, gold: 3, quartz: 3, anthracite: 2, silver: 3, fluorite: 3, obsidian: 2, gem: 1, cobalt: 1, platinum: 7 } },
                { to: 1.01, kinds: { gold: 3, quartz: 2, obsidian: 3.6, gem: 3.6, silver: 2.6, fluorite: 2.2, platinum: 6, adamantite: 1.6 } },
            ],
            gate: { anywhere: true },
        },
        5: {
            level: 40,
            bands: [{ to: 0.25, dirt: 0.1, hard: 0.22 }, { to: 0.55, dirt: 0.02, hard: 0.5 }, { to: 1.01, dirt: 0, hard: 0.74 }],
            caverns: [36, 47],
            pockets: { count: 489, size: [3, 9], keep: 0.4, from: 0.05 },
            finds: { geode: 30, fossil: 27 }, findsFrom: 0.12,
            ores: [
                { to: 0.3, kinds: { coal: 2, iron: 3, anthracite: 5, silver: 3.5, gold: 2.5, quartz: 1.5, obsidian: 1, platinum: 2, orichalcum: 6 } },
                { to: 0.6, kinds: { iron: 2, gold: 3.5, quartz: 3, anthracite: 1.5, silver: 3, fluorite: 3, obsidian: 2.5, gem: 1.5, platinum: 1, orichalcum: 7 } },
                // (no mithril here: 4 + 4 is past the Adamantite Pickaxe this floor opens with. It had 2.4 by a slip till
                // 2026-12-27, about 82 rocks a day nobody could break: found by round 4's balance check)
                { to: 1.01, kinds: { gold: 3, quartz: 2, obsidian: 3.5, gem: 3.6, silver: 2.4, fluorite: 2.2, orichalcum: 6, sunstone: 1.6 } },
            ],
            gate: { anywhere: true },
        },
        6: {
            level: 50,
            bands: [{ to: 0.25, dirt: 0.06, hard: 0.26 }, { to: 0.55, dirt: 0.01, hard: 0.55 }, { to: 1.01, dirt: 0, hard: 0.78 }],
            caverns: [40, 53],
            pockets: { count: 549, size: [3, 9], keep: 0.4, from: 0.05 },
            finds: { geode: 33, fossil: 30 }, findsFrom: 0.12,
            ores: [
                { to: 0.3, kinds: { iron: 2, anthracite: 5, silver: 4, gold: 3, quartz: 2, obsidian: 1.5, starmetal: 6 } },
                { to: 0.6, kinds: { gold: 4, quartz: 3, silver: 3, fluorite: 3, obsidian: 3, gem: 2, anthracite: 1, starmetal: 7 } },
                { to: 1.01, kinds: { gold: 3.5, quartz: 2.5, obsidian: 3.6, gem: 4, silver: 2.6, fluorite: 2.6, starmetal: 6, void: 1.6 } },
            ],
        },
    },
    // Mining XP: level L to L + 1 takes xpBase + xpStep x (L - 1), up to maxLevel. With no lamp the pace is the
    // digging: about 5,000 XP an hour near the way in (more deeper), 221,000 to level 50: some 40-50 hours of it.
    xpBase: 200, xpStep: 180, maxLevel: 50,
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
        gold_ingot: { gold_nugget: 10, coal: 3 },              // (epic: the user's numbers, 2026-12-24)
        glass: { sand: 5, coal: 1 },
        brick: { clay: 5, coal: 1 },
        // (of the lower floor's finds: its ores burn with its own coal, anthracite; mithril takes fluorite to flow. Mine)
        silver_ingot: { silver_ore: 5, anthracite: 1 },
        mithril_ingot: { mithril_ore: 5, anthracite: 2, fluorite: 1 },
        // (of the further floors' ores, the same way: the deeper the ore, the more anthracite and fluorite. Mine, 2026-12-26)
        cobalt_ingot: { cobalt_ore: 5, anthracite: 1 },
        platinum_ingot: { platinum_ore: 5, anthracite: 2 },
        orichalcum_ingot: { orichalcum_ore: 5, anthracite: 2, fluorite: 1 },
        starmetal_ingot: { starmetal_ore: 5, anthracite: 3, fluorite: 2 },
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
        support: { rarity: 'uncommon', needs: { wood_log: 3, cobblestone: 8, iron_ingot: 1 }, makes: 1, r: 4, times: 2 },
        lantern: { rarity: 'uncommon', needs: { copper_ingot: 1, glass: 1, coal: 2 }, makes: 1, r: 7, see: 6 },
        rail: { rarity: 'common', needs: { iron_ingot: 1, gravel: 6 }, makes: 20, speed: 2 },
        dynamite: { rarity: 'rare', needs: { coal: 2, sand: 3, flint: 1 }, makes: 1, r: 2.25, hard: 4 },
        // the deep floors' items (js/game/mineitems.js; the owner's list, 2026-12-26): each of a find of a floor below and
        // one thing from outside the mine (the owner: "the recipe could use some outside items as a sink": resin, logs and
        // plant fiber, herbs, a snail shell, a mushroom, sea glass, a vine), used up. `ms`: how long it runs (`most`: the
        // longest it can be made to run by using more); the tonic's `times`, the brew's `pct` (Fortune: in how many of a
        // hundred rocks the cards come twice), the Drill's `length` (cells), the Blasting Charge's `r` (dynamite's 2.25:
        // 21 cells, this 41). (The items, what each does and the 10 minutes, 60 seconds, 12 cells, 1 rock in 4 and the r
        // about 3.2 the owner's; the recipes, rarities and `most` mine. The Blasting Charge takes the Starmetal Ore itself,
        // not an ingot of it: the owner's pick, 2026-12-31.)
        flare: { rarity: 'rare', needs: { moonstone: 1, coal: 2, resin: 2 }, makes: 1 },
        ladder: { rarity: 'rare', needs: { cobalt_ingot: 1, wood_log: 4 }, makes: 1 },
        drill: { rarity: 'epic', needs: { platinum_ingot: 1, coal: 4, wood_log: 3 }, makes: 1, length: 12 },
        tonic: { rarity: 'epic', needs: { sunstone: 1, glass: 1, herbs: 6 }, makes: 1, ms: 600000, most: 3600000, times: 2 },
        bell: { rarity: 'epic', needs: { platinum_ingot: 1, quartz: 2, snail_shell: 3 }, makes: 1, ms: 60000, most: 600000 },
        brew: { rarity: 'epic', needs: { moonstone: 1, glass: 1, mushroom: 3 }, makes: 1, ms: 600000, most: 3600000, pct: 25 },
        warp: { rarity: 'rare', needs: { cobalt_ingot: 1, sea_glass: 2 }, makes: 1 },
        charge: { rarity: 'epic', needs: { starmetal_ore: 1, coal: 3, vine: 4 }, makes: 1, r: 3.2, hard: 8 },
    },
    kitMost: 99, thingsMost: 3000,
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
        50: { packs: { epic: 1, mutated_advanced: 2 }, cards: { small_geode: 10, starmetal_ore: 3 } },
    },
    // The order board: `count` orders a day for each player (new at the mine's midnight), each from one of `orders`,
    // sized by their Mining level: every need is n x (1 + level x `grow`), rounded to `round`. An order pays `coinsPct` %
    // of what it takes is worth at the Market (T.market.material: the scrap cart pays a quarter), Mining XP `xpPct` % of
    // it, and a gift (T.bonus, js/game/bonus.js: since 0.48.53, the owner's ask for more varied pay); when the gift is a
    // pack: the first of `pack` below `packFrom` Mining level, then one of them by its weight. `from`: the Mining level an
    // order is given from. A reroll draws another: the first of a day is free, then `reroll` coins.
    orders: {
        count: 3, grow: 0.06, coinsPct: 60, xpPct: 20, reroll: 200,
        list: [
            { id: 'stonemason', name: 'Stonemason', from: 1, needs: { cobblestone: 40, gravel: 15 } },
            { id: 'potter', name: 'Potter', from: 1, needs: { clay: 8, sand: 10 } },
            { id: 'stoker', name: 'Stoker', from: 1, needs: { coal: 20 } },
            { id: 'knapper', name: 'Flint knapper', from: 1, needs: { flint: 6, cobblestone: 20 } },
            { id: 'roadman', name: 'Road mender', from: 1, needs: { gravel: 40, sand: 10 } },
            { id: 'tinker', name: 'Tinker', from: 3, needs: { copper_ore: 10, tin_ore: 10 } },
            { id: 'smith', name: 'Smith', from: 6, needs: { iron_ingot: 3, coal: 10 } },
            { id: 'coppersmith', name: 'Coppersmith', from: 4, needs: { copper_ingot: 3, tin_ingot: 1 } },
            { id: 'glazier', name: 'Glazier', from: 5, needs: { glass: 4, sand: 10 } },
            { id: 'builder', name: 'Builder', from: 5, needs: { brick: 4, cobblestone: 30 } },
            { id: 'bellmaker', name: 'Bell maker', from: 10, needs: { bronze_ingot: 1, iron_ingot: 3 } },
            { id: 'collector', name: 'Collector', from: 12, needs: { fossil: 1, geode: 1, flint: 10 } },
            { id: 'alchemist', name: 'Alchemist', from: 15, needs: { quartz: 3, salt_crystals: 6, lichen: 4 } },
            { id: 'jeweler', name: 'Jeweler', from: 20, needs: { gold_ingot: 2, quartz: 3 } },
            { id: 'armourer', name: 'Armourer', from: 25, needs: { obsidian_shard: 5, iron_ingot: 4, bronze_ingot: 1 } },
            // (the floors below the second, 2026-12-26: their finds and the silver and mithril ingots, from Mining 30, each a
            // few levels after its floor opens; the trades and the numbers mine. A 1 is asked 3 or 4 times at those levels;
            // the gems, rare finds, at 0.5: 1 or 2)
            { id: 'silversmith', name: 'Silversmith', from: 30, needs: { silver_ingot: 1, quartz: 2 } },
            { id: 'glassblower', name: 'Glassblower', from: 30, needs: { cobalt_ingot: 1, glass: 2 } },
            { id: 'lapidary', name: 'Lapidary', from: 33, needs: { moonstone: 0.5, quartz: 2 } },
            { id: 'instrument_maker', name: 'Instrument maker', from: 35, needs: { platinum_ingot: 1, silver_ingot: 1 } },
            { id: 'runesmith', name: 'Runesmith', from: 40, needs: { mithril_ingot: 1, adamantite: 0.5 } },
            { id: 'temple_smith', name: 'Temple smith', from: 43, needs: { orichalcum_ingot: 1, gold_ingot: 1 } },
            { id: 'astronomer', name: 'Astronomer', from: 45, needs: { sunstone: 0.5, glass: 3 } },
            { id: 'starsmith', name: 'Star smith', from: 50, needs: { starmetal_ingot: 1, void_crystal: 0.5 } },
        ],
        // (the mining packs since 2026-12-30: js/data/tuning/boardpacks.js; their weights mine)
        packFrom: 10, pack: { materials: 25, materials_advanced: 8, mining: 14, mining_advanced: 4 },
    },
    // The scrap cart: buys any material for `scrapPct` % of its Market worth (T.market.material), at most `scrapMost` at one go.
    scrapPct: 25, scrapMost: 9999,
};
