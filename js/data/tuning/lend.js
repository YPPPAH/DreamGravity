// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.

// Helpers lent to friends (js/game/lend.js; the moves: js/game/ops.js lendSet, lendTake, lendPaid and startBattle; the
// server's side: server/lend.js). A player lends one of their creatures as their helper. Their friends see it next to the
// slots of their squad, and one taken fights in place of their third slot in the Cave's fights (`modes`), as its owner's
// card: its level and the equipment and blessing it carries in its owner's squad. It stays its owner's (and their own slot
// 3 stays as it is, for the Farm and the rest). Each such fight won pays the owner
// `dust` Stardust, up to `weekMost` a week (Monday to Monday, UTC, the Deep's weeks), on one letter that keeps counting
// until it is claimed. The friend gets nothing more than the fight gives.
export const lend = {
    dust: 2,               // Stardust a helper's owner gets for each Cave fight a friend wins with it,
    weekMost: 50,          // up to this much a week (25 wins)
    // the fights a helper is taken into: the Trail's stages and the Daily Hunt. Not the Deep: its weekly race is
    // everyone's own creatures.
    modes: ['trail', 'daily'],
    // friends: players with a confirmed email seen in the game this many days back (as the post box's), `most` listed
    seenDays: 30,
    most: 40,
    // how often the server looks at what a lending player's helper won, to pay them (a letter); and how long after
    // they stopped lending it still looks (a fight begun with it may end later)
    checkMs: 10 * 60 * 1000,
    afterMs: 8 * 24 * 3600 * 1000,
};
