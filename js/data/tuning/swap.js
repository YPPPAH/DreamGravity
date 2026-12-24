// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.
// One file a feature, so that features built side by side do not change the same lines.

// The post box in the Plaza (the rules: js/game/trade.js swap*, js/game/ops.js swapOffer/swapAccept; the server:
// server/play.js; the window: js/ui/screens/swap.js). A player lays down cards, fish and materials for a friend and
// may ask for some of the friend's; the friend accepts or declines it in their mailbox. An offer that asks nothing is
// a gift. Only players with a confirmed email, at the Market's level (T.player.unlocks.market), can send or take one.
//   perDay      offers a player may send in a day (UTC), gifts and swaps alike: taken back ones do not count. Kept
//               low so that spare accounts cannot be used to feed one.
//   open        offers of a player waiting for an answer at once
//   days        an offer not answered in this many days comes back to its sender by itself
//   cards       numbered cards on one side of an offer at most (creatures, gear, treasures)
//   stacks      kinds of fish and materials on one side at most, and `stackMost` of one kind
//   keep        the offer ids a save remembers sending and taking (js/game/trade.js swapOf): far more than can wait at once
//   seenDays    friends to pick from: players with a confirmed email seen in the game this many days back, `friends` at most
// The first gift of a day between two players gives both a heart (counted on the profile; nothing to buy with
// them yet: docs/later.md).
export const swap = { perDay: 3, open: 5, days: 7, cards: 12, stacks: 8, stackMost: 500, keep: 60, seenDays: 30, friends: 60 };
