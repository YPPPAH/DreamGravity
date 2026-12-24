// The Luck level (owner's picks 2026-12-24; the numbers: js/data/tuning/luck.js). Every gamble gives Luck XP: a pack
// opened, an upgrade tried, a regrind, a merchant's mystery pack, a geode, and chips bet at the casino (at most so many
// a day). Like the player's own level it is never stored: it is worked out from save.luck.xp each time. Each level
// reached gives a Lucky Pack (every 10th a Pack of Packs too), paid by js/game/ops.js applyOp after every move, the
// server's included, and a little luck: luckPts, points on the good side of every chance (at the casino, at most one).
// save.luck: { xp, paid } (none: nothing yet); `paid` the highest level whose prize was given (1: none).
import { T } from '../data/tuning.js';
import { liveOff } from '../data/features.js';

const L = () => T.luck;

/** Luck XP needed to go from level `lv` to lv + 1: 100, 110, 120... */
export const luckXpForNext = (lv) => L().xpBase + L().xpStep * (Math.max(1, lv) - 1);

/** Luck XP at which level `lv` is reached (1: none). */
export const luckXpFor = (lv) => {
    const n = Math.max(0, lv - 1);
    return n * L().xpBase + L().xpStep * n * (n - 1) / 2;
};

/** { level, into, need }: the level for a Luck XP total, the XP into it, and the XP it takes. No highest level. */
export function luckLevelInfo(xp) {
    const x = Math.max(0, Math.floor(xp) || 0);
    // (worked out straight: the level where luckXpFor passes x, then put right by a step for rounding)
    const a = L().xpStep / 2, b = L().xpBase - L().xpStep / 2;
    let n = a > 0 ? Math.floor((-b + Math.sqrt(b * b + 4 * a * x)) / (2 * a)) : Math.floor(x / L().xpBase);
    while (n > 0 && luckXpFor(n + 1) > x) n--;
    while (luckXpFor(n + 2) <= x) n++;
    const level = n + 1;
    return { level, into: x - luckXpFor(level), need: luckXpForNext(level) };
}

/** Whether Luck is switched off for a while by the owner (js/data/features.js): no XP, no prizes, no luck. */
export const luckOff = () => liveOff('luck');

export const luckXp = (save) => Math.max(0, Math.floor(save?.luck?.xp) || 0);
export const luckLevel = (save) => luckLevelInfo(luckXp(save)).level;

/** The bonus of a Luck level, in points (in a hundred): +0.01 for each level past the first. */
export const levelPts = (lv) => Math.round(Math.max(0, lv - 1) * L().pts * 1e6) / 1e6;

/**
 * The luck a save has `where` it is used, in points added on the good side of a chance: 'pack', 'upgrade', 'reroll'
 * grow with the level; 'casino' stops at T.luck.casino.most (so the house always keeps its share).
 */
export function luckPts(save, where = 'pack') {
    if (luckOff()) return 0;
    const pts = levelPts(luckLevel(save));
    return where === 'casino' ? Math.min(L().casino.most, pts) : pts;
}

/** What reaching level `lv` gives: { packs }. */
export function luckPrize(lv) {
    const P = L().prize;
    return { packs: { [P.pack]: 1, ...(lv % P.every === 0 ? { [P.big]: 1 } : {}) } };
}

/** The casino's Luck XP of a day for so many chips bet in it: one for each chipsPerXp, at most dayMost. */
export const casinoLuckXp = (bet) => Math.min(L().casino.dayMost, Math.floor(Math.max(0, bet || 0) / L().casino.chipsPerXp));
/** The chips a save bet on `dateKey` (the casino's day count: js/game/casino.js casinoStaked). */
const betOn = (save, dateKey) => (save?.casino?.today?.d === dateKey ? save.casino.today.bet || 0 : 0);

/** The Luck XP a move gave: `before` the save before it, `s` after, `result` what it returned. */
export function luckXpOf(before, s, op, result, dateKey) {
    const X = L().xp;
    let xp = 0;
    switch (op.type) {
        case 'openPack': xp = X.pack; break;
        case 'upgrade': xp = X.upgrade; break;
        case 'smithReroll': xp = X.reroll; break;
        case 'openGeode': xp = X.geode; break;
        case 'merchantTrade': if (result?.offer === 'mystery') xp = X.mystery * (result.times || 1); break;
        default: break;
    }
    // the casino: the day's chips bet, before and after (a move that bet nothing gives nothing)
    if (/^casino/.test(op.type) && dateKey) xp += Math.max(0, casinoLuckXp(betOn(s, dateKey)) - casinoLuckXp(betOn(before, dateKey)));
    return xp;
}

/** The casino Luck XP still to be had today (for the sheet). */
export const casinoLuckLeft = (save, dateKey) => L().casino.dayMost - casinoLuckXp(betOn(save, dateKey));

/** Levels reached whose prize was not given yet: [{ level, packs }]. */
export function luckDue(s) {
    const lv = luckLevel(s);
    const paid = Math.max(1, Math.floor(s.luck?.paid) || 1);
    const due = [];
    for (let l = paid + 1; l <= lv; l++) due.push({ level: l, ...luckPrize(l) });
    return due;
}

/**
 * After a move (js/game/ops.js applyOp): the Luck XP it gave, and the prizes of the levels reached, paid into the save.
 * @returns {{ xp?: number, level?: number, paid?: { level, packs }[] } | null} null: nothing came of it
 */
export function earnLuck(before, s, op, result, ctx = {}) {
    if (luckOff()) return null;
    const xp = luckXpOf(before, s, op, result, ctx.dateKey);
    if (xp > 0) s.luck = { paid: 1, ...s.luck, xp: luckXp(s) + xp };
    if (!s.luck) return null;
    const due = luckDue(s);
    for (const d of due) for (const [pack, n] of Object.entries(d.packs)) s.packs[pack] = (s.packs[pack] || 0) + n;
    if (due.length) s.luck.paid = due.at(-1).level;
    if (!xp && !due.length) return null;
    return { ...(xp ? { xp } : {}), level: luckLevel(s), ...(due.length ? { paid: due } : {}) };
}
