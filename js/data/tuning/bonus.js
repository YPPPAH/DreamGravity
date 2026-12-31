// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.
// One file a feature, so that features built side by side do not change the same lines.

// The gift a job well done pays besides its coins and XP: a townsperson's request or quest, an order of the Mountains'
// board (js/game/bonus.js). The owner, 2026-12-30: "give more varied rewards not so fixed things and on the mountains
// order board too, giving for example some copper needed to progress early on". The kinds open to a player, and how
// likely each is (`weights`, of their sum):
//   pick      one thing the player's next pickaxe takes (one they are short of first), 1 / `pickShare` of it, rounded up,
//             of those whose ore's row of `ores` is open at the player level (js/game/bonus.js partFrom: an ingot goes by
//             its ore, a Wood Log by the first row; the deep floors' Adamantite, Sunstone and Orichalcum never). The
//             owner, 2026-12-31 (bug hunt 7): till then by the pickaxe alone, Mithril Ore at player level 20
//   ore       ores by the player level: one of the `recent` newest rows of `ores` open to it ([player level from, card,
//             least, most]); the owner, 2026-12-30, after a townsperson paid Cobalt Ore: "calculated with the player
//             levels" (till 0.48.54 by the Mining level, from 1). The Mountains open at level 16
//   geode     the same, of `geodes`
//   dust      Stardust: dust[0] + dust[1] x the player level (from the Magic tower's level)
//   pack      a townsperson's: the pack of the day (as before); an order's: its pack (T.mining.orders.pack)
// (every number mine, 2026-12-30)
export const bonus = {
    weights: { pick: 4, ore: 3, geode: 1, dust: 2, pack: 2 },
    pickShare: 3,
    recent: 3,
    ores: [
        [16, 'coal', 6, 12], [16, 'copper_ore', 4, 8], [16, 'tin_ore', 4, 8], [20, 'iron_ore', 3, 6], [25, 'gold_nugget', 2, 4], [28, 'quartz', 2, 4],
        [34, 'obsidian_shard', 2, 4], [42, 'silver_ore', 1, 3], [50, 'cobalt_ore', 1, 2], [58, 'platinum_ore', 1, 2], [66, 'mithril_ore', 1, 1],
    ],
    geodes: [[16, 'small_geode', 1, 2], [30, 'geode', 1, 1]],
    dust: [10, 0.5],
};
