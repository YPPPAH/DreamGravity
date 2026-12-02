// Away time and open time.
//
// A browser cannot tell "closed" from "in a background tab" or "phone locked", so the rule is simple:
// away means the page is not on screen. The page only reports time while it is visible; any stretch
// it did not report shows up later as a gap in the wall clock.
//   gap of 30 s or more  -> away time (pays coins, up to the cap)
//   smaller gap          -> open time (feeds the Farm), at most 5 s per tick
// `lastSeen` never moves backwards, so turning the device clock back earns nothing, and turning it
// forward and back again just borrows coins that real time has to repay.
import { T } from '../data/tuning.js';

export const coinsPerHour = (cleared) => T.afk.base + T.afk.mul * Math.pow(cleared, T.afk.pow);

export const awayCoins = (awayMs, cleared) => Math.floor(Math.min(awayMs, T.afk.capMs) * coinsPerHour(cleared) / 3600000);

/** @returns {{ clock: { lastSeen: number }, openMs: number, awayMs: number }} */
export function advanceClock(clock, wall, visible) {
    if (!visible) return { clock, openMs: 0, awayMs: 0 };
    const gap = wall - clock.lastSeen;
    if (!(gap > 0)) return { clock, openMs: 0, awayMs: 0 };
    const next = { ...clock, lastSeen: wall };
    if (gap >= T.afk.minGapMs) return { clock: next, openMs: 0, awayMs: gap };
    return { clock: next, openMs: Math.min(gap, T.afk.maxTickMs), awayMs: 0 };
}
