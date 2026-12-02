// Time. The Farm keeps running whether the game is on screen or not, so all the clock has to do is
// say how much time went by.
//
// A browser cannot tell "closed" from "in a background tab" or "phone locked", so the page only
// reports time while it is visible; any stretch it did not report shows up later as a gap in the
// wall clock.
//   gap of 30 s or more  -> away time (the Farm counts it, up to its cap, and reports what it earned)
//   smaller gap          -> open time, at most 5 s per tick
// `lastSeen` never moves backwards, so turning the device clock back earns nothing.
import { T } from '../data/tuning.js';

/** Coins an hour of won Farm fights on `stage` pays. */
export const coinsPerHour = (stage) => T.farm.coinBase + T.farm.coinMul * Math.pow(stage, T.farm.coinPow);

/**
 * `exact` is for a clock that can be trusted (the server's): every millisecond since the last look
 * counts, however long or short the gap.
 * @returns {{ clock: { lastSeen: number }, openMs: number, awayMs: number }}
 */
export function advanceClock(clock, wall, visible, exact = false) {
    if (!visible) return { clock, openMs: 0, awayMs: 0 };
    const gap = wall - clock.lastSeen;
    if (!(gap > 0)) return { clock, openMs: 0, awayMs: 0 };
    const next = { ...clock, lastSeen: wall };
    if (exact) return { clock: next, openMs: 0, awayMs: gap };
    if (gap >= T.clock.minGapMs) return { clock: next, openMs: 0, awayMs: gap };
    return { clock: next, openMs: Math.min(gap, T.clock.maxTickMs), awayMs: 0 };
}
