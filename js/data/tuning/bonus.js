// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.
// One file a feature, so that features built side by side do not change the same lines.

// The gift a job well done pays besides its coins and XP: a townsperson's request or quest, an order of the Mountains'
// board (js/game/bonus.js). The owner, 2026-12-30: "give more varied rewards not so fixed things and on the mountains
// order board too, giving for example some copper needed to progress early on". The kinds open to a player, and how
// likely each is (`weights`, of their sum):
//   pick      one thing the player's next pickaxe takes (one they are short of first), 1 / `pickShare` of it, rounded up
//   ore       ores of the player's Mining level: one of the `recent` newest rows of `ores` open to it ([Mining level
//             from, card, least, most])
//   geode     the same, of `geodes`
//   dust      Stardust: dust[0] + dust[1] x the player level (from the Magic tower's level)
//   pack      a townsperson's: the pack of the day (as before); an order's: its pack (T.mining.orders.pack)
// (every number mine, 2026-12-30)
export const bonus = {
    weights: { pick: 4, ore: 3, geode: 1, dust: 2, pack: 2 },
    pickShare: 3,
    recent: 3,
    ores: [
        [1, 'coal', 6, 12], [1, 'copper_ore', 4, 8], [1, 'tin_ore', 4, 8], [6, 'iron_ore', 3, 6], [10, 'gold_nugget', 2, 4], [12, 'quartz', 2, 4],
        [20, 'obsidian_shard', 3, 6], [30, 'silver_ore', 2, 4], [34, 'cobalt_ore', 2, 4], [38, 'platinum_ore', 2, 3], [42, 'mithril_ore', 1, 2],
    ],
    geodes: [[1, 'small_geode', 1, 2], [15, 'geode', 1, 1]],
    dust: [10, 0.5],
};
