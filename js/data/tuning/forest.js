// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.
// One file a feature, so that features built side by side do not change the same lines.

// The Forest (js/game/forest.js): a place of the world where wild creatures jump out of the tall grass
// (`grass` below). The player brings one creature and fights a wild one 1 against 1, on Auto, where it
// jumped out. Rings, from the edge in: wild creatures of a level from `levels` and a tier by `tiers` (weights).
// A ring with `follow` goes up with the creature brought (rule 16, 2026-12-31: the Forest pays more as you grow): its
// levels run from `under` levels below that creature's to `over` above it, never under `levels` (ringLevels).
// (Before the grass, creatures stood in `spots` spots of each ring, shared by every player, back `respawnMs`
// after being fought: those rules are still there, 'forestFight', but the page shows none and the server
// refuses them while the grass is on.)
// Loot for a win: coins = coinBase + coinPerLevel * level; the material of the creature's element at
// a chance in %, and a pack at a chance in %, both by how the two creatures' levels stand: `pct` when
// the player's creature is no higher than the wild one, `perLevel` less for each level it is above
// it, never below `min`. An even fight pays best; picking on smaller ones pays little. Which pack: the first of
// `packs` whose `below` the creature's level is under.
// Card XP for the creature brought: `xpWins` Farm wins of the stage as strong as the wild creature.
export const forest = {
    respawnMs: 5 * 60 * 1000,
    rings: [
        { spots: 14, levels: [1, 12], tiers: { common: 60, basic: 40 } },
        { spots: 10, levels: [12, 25], tiers: { uncommon: 60, rare: 40 } },
        { spots: 6, levels: [25, 40], follow: { under: 12, over: 2 }, tiers: { rare: 55, superior: 45 } },
    ],
    coinBase: 10,                                      // (rule 16, 2026-12-31: was 3 + 0.5 a level)
    coinPerLevel: 1.2,
    junk: { pct: 40, perLevel: 0.5, min: 25 },         // (was 40, 2, 4)
    pack: { pct: 8, perLevel: 0.1, min: 5 },           // (was 6, 0.3, 0.5)
    charm: { pct: 8, perLevel: 0.1, min: 5 },          // a Forge Charm card (T.upgrade.charm), by the same level gap (was 8, 0.4, 1)
    packs: [{ below: 12, pack: 'starter' }, { below: 25, pack: 'beginner' }, { below: Infinity, pack: 'advanced' }],
    xpWins: 3,
    // Tall grass: walking through it, every `stepPx` art pixels a wild creature may jump out, of the ring the grass
    // grows in and only the player's own (the others see the fight): `stepPct` times in a hundred at the first step,
    // `stepPct` more at each step after without one, so one surely comes within 100 / stepPct steps (25 steps,
    // 200 px; half the time within 5). One at most every `gapMs`: the server keeps when the last came. Paid as above.
    grass: { stepPx: 8, stepPct: 4, gapMs: 8 * 1000 },
    // The boss: one appears in the middle for `ms`; the next comes `gapMs` after it went, and every
    // Forest win of anybody takes `cutMs` off that wait, down to `minGapMs`. The server keeps the last
    // boss and the time cut since (js/game/forest.js, bossTurn). It is an Elder of a tier from `tiers`, of level `level`, with its health
    // and damage times healthPct / damagePct on top of an Elder's. Players join it, `party` at most;
    // the fight starts when the party is full, or `waitMs` after the second joined. One alone cannot
    // start it. A win gives every one of them `pack` (`rarerPct` in a hundred: `rarer` instead),
    // `coins`, `junk` materials of any element and the XP of a Daily Hunt of `level`'s stage.
    boss: {
        ms: 30 * 60 * 1000,
        gapMs: 40 * 60 * 1000,
        minGapMs: 10 * 60 * 1000,
        cutMs: 15 * 1000,
        level: 40,
        tiers: { rare: 40, superior: 60 },
        healthPct: 100,      // with 80: one grown Rare or Superior alone wins about 1 in 100, two 1 in 4, three 3 in 4
        damagePct: 80,
        party: 3,
        waitMs: 60 * 1000,
        // A party still gathering when the boss's time is up fights it then (the boss does not leave anyone
        // waiting). After its end the boss is still told about for `lingerMs`, so that last fight is played;
        // a won fight whose loot nobody took `payMs` after it started is paid by the server, with a letter.
        lingerMs: 2 * 60 * 1000,
        payMs: 3 * 60 * 1000,
        pack: 'advanced',
        rarer: 'mutated_advanced',
        rarerPct: 25,
        coins: 150,
        junk: 2,
    },
};
