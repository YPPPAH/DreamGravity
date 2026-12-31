// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.

// The leaderboards' prize packs (js/game/prizes.js): drawn, not fixed, so a pack added to the game turns up among
// them by itself. Each pack has a rank, worked out from its odds (how rare its cards are on average; a Mutated
// one a rank more; a Pack of Packs the average of the others). A place draws one pack among those whose rank is
// in its band, the same for everybody that day (or week); in `upPct` of a hundred, one from just above its band
// instead. No pack ranked above `most` is drawn yet: the best packs wait until more people play.
// A quiet day (fewer than `quiet` on the tab): each place gets the band of the place under it, and half the chips
// or Stardust.
// A board with packs of its own (T.packs `board`: the fishing and mining packs, js/data/tuning/boardpacks.js): a place's
// pack is one of them, of its band, in `ownPct` of a hundred (mine, 2026-12-30). Every board (its own pack not drawn): one of
// the fishing and mining packs of its band, in `anyPct` of a hundred (the owner, 2026-12-31: "give some fish and mining
// packs in each leaderboard"; the 25 mine).
export const prizes = {
    quiet: 5,
    upPct: 10,
    ownPct: 50,
    anyPct: 25,
    most: 5.6,
    // the daily boards (fishing, the casino: each tab), #1 to #3: about a Beginner/Advanced Pack, a Starter/Beginner, a Materials/Starter
    daily: [{ from: 3.4, to: 4.6 }, { from: 2.4, to: 3.6 }, { from: 0, to: 2.6 }],
    // the weekly one (the Deep): about an Advanced/Epic Pack, a Beginner/Advanced, a Starter/Beginner
    weekly: [{ from: 4.4, to: 5.2 }, { from: 3.4, to: 4.6 }, { from: 2.4, to: 3.6 }],
};
