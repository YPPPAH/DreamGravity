// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.
// One file a feature, so that features built side by side do not change the same lines.

// Trading with another player, live (js/game/livetrade.js: a right click on them, one window for both, Ready, Trade;
// js/ui/livetrade.js, js/ui/screens/swap.js). The exchange itself is the post box's offer, made by one page and taken
// by the other (the rules: js/game/trade.js swap*, js/game/ops.js swapOffer/swapAccept; the server: server/play.js):
// the post box in the Plaza that made such offers by hand is gone, its offers still waiting are in the mailbox. An
// offer that asks nothing is a gift. Only players with a confirmed email, at the Market's level
// (T.player.unlocks.market), can trade.
//   perDay      trades a player may make the offer of in a day (UTC: the one who asked, or the one who gives when the
//               other gives nothing); taken back ones do not count. 10 since 0.48.37 (the owner, 2026-12-30: live trades
//               are between friends, 3 was tight); still a limit, so that spare accounts cannot feed one without end.
//   open        offers of a player waiting for an answer at once
//   days        an offer not answered in this many days comes back to its sender by itself
//   cards       numbered cards on one side of a trade at most (creatures, gear, treasures)
//   stacks      kinds of fish and materials on one side at most, and `stackMost` of one kind
//   keep        the offer ids a save remembers sending and taking (js/game/trade.js swapOf): far more than can wait at once
//   seenDays    who can be traded with: players with a confirmed email seen in the game this many days back, `friends`
//               at most (the latest seen: somebody online now always is)
//   live        the live trade: `askMs` how long an ask waits for its answer (the prompt goes `askEdgeMs` before, so
//               that a last-moment yes is not lost on the way), `swapMs` how long the exchange may take before it is
//               given up (the offer taken back), `setMs` the shortest time between two changes of an offer told to the
//               other (several taps in a row go as one message)
// The first gift of a day between two players gives both a heart (counted on the profile; nothing to buy with
// them yet: docs/later.md).
export const swap = { perDay: 10, open: 5, days: 7, cards: 12, stacks: 8, stackMost: 500, keep: 60, seenDays: 30, friends: 60,
    live: { askMs: 30000, askEdgeMs: 3000, swapMs: 45000, setMs: 250 } };
