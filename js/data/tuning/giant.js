// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.

// The Giant (js/game/giant.js): one at a time, with one health bar that every player wears down. It stands till it is
// felled, and the next comes `rest` after (no longer one a week: the owner's ask, 2026-12-28). It stands in Giant's Hollow
// (in the Forest while the Hollow is switched off: js/ui/giant.js). A player gets `swings` a day: in each, their squad fights it for `rounds` rounds at most (played by
// the server, on Auto), and the health it took comes off the shared bar. When the bar is empty the Giant falls, and every
// player who dealt `minShare` of its health or more gets a letter with loot by their share.
//
// Its health is set as it comes, from the one before it: enough to last `lasts` days at the pace that one was worn down
// (its health over the time it stood), so it follows how many swing at it and how hard; but no more than `grow` times the
// one before's health, nor less than `shrink` times it (the owner: moderate changes, no big jumps), nor under `least`.
// The first of all, and the first after the weekly Giants of before (0.48.21), start afresh: a week of every swing of
// `start` players (the owner's "around 2,5 players", 2026-12-28) at `swing` a swing: 157,500. (Not measured on the
// weekly Giant's swings: a few strong squads made it some 390,000, two weeks for one player; too big corrects slowly, too
// small within a few Giants.) A Giant keeps the health it came with.
// A swing takes about 250 health with a squad of level-10 Commons, 1,400 with level-30 Superiors, 3,700 with level-45
// Epics (with some gear; played 300 times each). (Before: 15,000 for each player who swung at the week before's,
// 2 at least, the owner's pick of 2026-12-25; a strong squad took a quarter of the smallest in one swing.)
export const giant = {
    swings: 3,
    rounds: 6,
    rest: 24 * 3600 * 1000,
    lasts: 7,
    grow: 1.25,
    shrink: 0.8,
    least: 30000,
    start: 2.5,
    swing: 3000,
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
    // page saw it fall, or the player swings at the next one)
    checkMs: 10 * 60 * 1000,
    weeksKept: 5,          // the database keeps a Giant's hits this many weeks after the one standing came (a player away longer is not paid)

    // ---- Giant's Hollow (the switch 'hollow', js/data/features.js): the Giant's own map, under the River (js/data/hollow.js).
    // Swings together: a swing within `ms` of another player's swing at the same Giant (the server keeps each player's last
    // swing) hits `pct`% harder: its squad's damage, as Fury's.
    together: { ms: 60 * 1000, pct: 25 },
    // The catapult the players build together at the Giant, a new one for each Giant (while one is down, none is built):
    // everybody gives into the same counts, each row up to what it asks (tools/supabase/schema.sql giant_parts). Built (every
    // row full), every swing at that Giant, anybody's, fires it once: a boulder takes `boulderPct` % of the Giant's whole health
    // more off it after the squad's fight (no more than it has left; 1 at least), counted as the swinger's. (300 health till
    // 0.49.0: the owner, 2027-01-01, "the catapult should do % damage 300 feels useless"; the 1% their pick: 1,575 of a
    // 157,500 Giant, a mid squad's swing. Over a week the boulders do about half the work, and the next Giants come bigger.) `stages`: the share (%) of its worth given at which its picture grows
    // (a build site, the frame, the arm; built: whole and loaded). `most`: pieces of one row given in one go at most.
    catapult: {
        rows: [{ id: 'wood_log', need: 50 }, { id: 'cobblestone', need: 30 }, { id: 'vine', need: 8 }, { id: 'hardwood', need: 2 }],
        boulderPct: 1,
        stages: [34, 67],
        most: 500,
    },
};
