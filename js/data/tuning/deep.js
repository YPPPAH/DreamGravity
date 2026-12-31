// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.

// The Deep: the Cave's weekly season (the rules: js/game/deep.js; the moves: js/game/ops.js startBattle with
// mode 'deep', deepPrize). A week starts on Monday at midnight UTC; the Deep starts over at stage 1 for everybody.
// Its monsters are all of one family, the week's (js/data/families.js), so they have their family's power.
export const deep = {
    from: 10,              // stage 1 of the Deep is as strong as this stage of the Trail,
    step: 2,               // and each stage more as many Trail stages more (4 till 2026-12-31: the owner's pick, twice as deep)
    bossEvery: 5,          // every 5th stage is the family's Elder, alone
    rarities: ['common', 'basic', 'uncommon'],     // the monsters it picks from (of the week's family)
    dust: 2,               // Stardust a stage gives the first time it is cleared that week,
    bossDust: 10,          // and a boss stage
    top: 10,               // rows shown on its leaderboard
    // the first three of a week (deepest stage, then who got there first) get a prize by letter when the next one
    // starts, and a badge for good (js/game/sheet.js)
    prizes: [{ dust: 500 }, { dust: 250 }, { dust: 120 }],     // (and a pack drawn for each place: js/data/tuning/prizes.js)
};
