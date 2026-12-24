// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.
// One file a feature, so that features built side by side do not change the same lines.

// The Shop at the outpost (the rules: js/game/shop.js; the move: js/game/ops.js buyPack; the screen:
// js/ui/screens/shop.js). It sells these packs for coins at their price (T.packs: what a pack is worth, which the
// merchants trade by too), each up to `week` of them a week to a player, new every Monday at midnight UTC (as the
// Event Shop's and the Deep's weeks), from the player level `from` (none: from the start). The limits are small, five
// at most (the owner's word, 2026-12-24: "do it with a limit but 5 max or so not much"), so coins cannot be turned
// into packs, and their cards into Stardust, at will (js/data/tuning/magic.js). Everything bought in a full week
// costs 2,950 coins.
//   dealPct   the day's deal: one of the packs the player's level has opened, picked by the day (the same for every
//             player of that level), costs this % of its price that day
export const shop = {
    packs: ['starter', 'beginner', 'advanced', 'epic'],
    week: { starter: 5, beginner: 3, advanced: 2, epic: 1 },
    // (the levels of the Daily Hunt's packs: T.rewards.dailyByLevel)
    from: { beginner: 10, advanced: 20, epic: 30 },
    dealPct: 50,
};
