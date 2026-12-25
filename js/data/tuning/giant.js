// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.

// The Giant (js/game/giant.js): one a week (Monday to Monday, UTC, as the Deep's), with one health bar that every
// player wears down. It stands in the Forest (js/ui/giant.js). A player gets `swings` a day: in each, their
// squad fights it for `rounds` rounds at most (played by the server, on Auto), and the health it took comes off the
// shared bar. When the bar is empty the Giant falls, and every player who dealt `minShare` of its health or more gets
// a letter with loot by their share. Still standing at the week's end, it escapes, and pays nobody.
//
// Its health is set when the week's first swing comes: `hpPerPlayer` for each player who swung at the week before's
// (`leastPlayers` at least), so a busy group gets a bigger Giant. A swing takes about 250 health with a squad of
// level-10 Commons, 1,400 with level-30 Superiors, 3,700 with level-45 Epics (with some gear; played 300 times each).
// So hpPerPlayer is some 11 swings of a level-30 squad: three of four friends, or two thirds of the swings, fell it (by
// Saturday); the first week (nobody the week before) is a small Giant, quickly felled. (15,000 from 20,000: the owner's
// pick, 2026-12-25, balance B16; a week's Giant keeps the health it got at its first swing.)
export const giant = {
    swings: 3,
    rounds: 6,
    hpPerPlayer: 15000,
    leastPlayers: 2,
    // the Giant in a fight: an Earth creature of `level`, `damage` (before its level) a hit, `turns` turns a round
    // (as an Elder), and Rockfall every 3rd turn: `rockPct` of its damage to every creature of the squad
    level: 45,
    damage: 34,
    turns: 3,
    rockPct: 70,
    // the loot of a fall, by share (0..1 of its health): coins and Stardust at `base` plus `per` times the share,
    // and the packs of the last band the share reaches (from: the share)
    minShare: 0.02,
    coins: { base: 300, per: 6000 },
    dust: { base: 20, per: 400 },
    bands: [
        { from: 0.02, packs: { advanced: 1 } },
        { from: 0.08, packs: { epic: 1 } },
        { from: 0.2, packs: { epic: 1, mutated_advanced: 1 } },
        { from: 0.35, packs: { epic: 1, mutated_epic: 1 } },
    ],
    // the server looks whether a Giant a player swung at fell (to pay them) at most this often (and at once when the
    // week is over, or the page saw it fall)
    checkMs: 10 * 60 * 1000,
    weeksKept: 5,          // the database keeps a week's hits this many weeks (a player away longer is not paid)
};
