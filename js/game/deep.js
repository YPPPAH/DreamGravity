// The Deep: the Cave's weekly season (its numbers: js/data/tuning/deep.js). Every Monday at midnight UTC it starts
// over at stage 1 for everybody. A week's monsters are all of one family, so they fight with that family's power;
// each stage is harder than the last, with no end, and the deepest stage reached is what the week's leaderboard
// counts (server/play.js; the first three get a prize when the next week starts).
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { FAMILIES, FAMILY_OF } from '../data/families.js';
import { hashSeed, makeRng } from './rng.js';
import { wildUnit } from './cards.js';
import { stageMult } from './stages.js';

const D = () => T.deep;
const DAY = 24 * 3600 * 1000;

/** The week `now` is in: the date of its Monday (UTC), 'YYYY-MM-DD'. Weeks sort as text. */
export function weekKey(now) {
    const d = new Date(now);
    const back = (d.getUTCDay() + 6) % 7;                 // (days since Monday)
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - back * DAY).toISOString().slice(0, 10);
}
/** When the week of `now` ends (the next Monday, midnight UTC). */
export const weekEnds = (now) => Date.parse(`${weekKey(now)}T00:00:00Z`) + 7 * DAY;

/** The week's family (an id of js/data/families.js): the same for everybody, a different one from the week before. */
export function weekFamily(week) {
    const ids = Object.keys(FAMILIES);
    const n = Math.round(Date.parse(`${week}T00:00:00Z`) / (7 * DAY));
    return ids[((n % ids.length) + ids.length) % ids.length];
}

/** Stage n of the Deep: how strong, and whether it is a boss. */
export function deepInfo(n) {
    const as = D().from + D().step * (Math.max(1, n) - 1);
    return { n, boss: n % D().bossEvery === 0, mult: stageMult(as), as };
}

/** The monsters of stage n of the week's Deep, by slot: three of the family, or its Elder alone. */
export function deepEnemies(week, n) {
    const info = deepInfo(n);
    const fam = weekFamily(week);
    const rng = makeRng(hashSeed('deep', week, n));
    const pool = Object.keys(FAMILY_OF).filter((id) => FAMILY_OF[id] === fam && D().rarities.includes(CARDS[id].rarity));
    if (info.boss) return [null, wildUnit(rng.pick(pool), info.mult, { elder: true }), null];
    return [0, 1, 2].map(() => wildUnit(rng.pick(pool), info.mult));
}

/** The Stardust stage n gives the first time it is cleared in a week. */
export const deepDust = (n) => (deepInfo(n).boss ? D().bossDust : D().dust);

/** A save's Deep as it stands in `week`: { cleared, at } (an older week's counts as nothing). */
export const deepNow = (save, week) => (save.deep?.week === week ? { cleared: save.deep.cleared, at: save.deep.at } : { cleared: 0, at: 0 });

/**
 * What the leaderboard is told of a save: its stage this week and when it got there, and `ever`: its deepest of any
 * week and when; or null with none this week.
 */
export const deepRow = (save, now) => {
    const w = weekKey(now), d = deepNow(save, w);
    const ever = save.deep.best >= d.cleared ? { stage: save.deep.best, at: save.deep.bestAt } : { stage: d.cleared, at: d.at };
    return d.cleared ? { week: w, stage: d.cleared, at: d.at, ever } : null;
};

/** The rows of a week in leaderboard order ({ stage, at, ... }), each with its place `k` (rows even share one). */
export function deepRanks(rows) {
    const sorted = [...rows].sort((a, b) => b.stage - a.stage || a.at - b.at || String(a.user).localeCompare(String(b.user)));
    return sorted.map((r) => ({ ...r, k: 1 + sorted.findIndex((x) => x.stage === r.stage && x.at === r.at) }));
}
