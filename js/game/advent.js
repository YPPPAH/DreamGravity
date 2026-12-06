// The advent calendar under the Plaza's Christmas tree: one door a day, each with a pack behind it.
import { T } from '../data/tuning.js';
import { hashSeed, makeRng } from './rng.js';
import { seasonAt } from './season.js';

/** Which door belongs to a date ('2026-12-04' -> { year: 2026, day: 4 }), or null when the calendar is not open that day. */
export function adventDay(dateKey) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey || '');
    if (!m || seasonAt(Date.parse(`${dateKey}T12:00:00Z`)) !== 'winter' || Number(m[2]) !== T.advent.month) return null;
    const day = Number(m[3]);
    return day >= 1 && day <= T.advent.days ? { year: Number(m[1]), day } : null;
}

/** The calendar's chances: [[pack, in how many doors of a hundred]], packs the game has only. */
export const adventOdds = () => {
    const list = Object.entries(T.advent.packs).filter(([id, n]) => T.packs[id] && n > 0);
    const all = list.reduce((sum, [, n]) => sum + n, 0);
    return list.map(([id, n]) => [id, n * 100 / all]);
};

/** The pack behind a day's door: fixed by the save's seed and the date, by the calendar's chances. */
export function adventPack(seed, dateKey) {
    const odds = adventOdds();
    return odds[makeRng(hashSeed(seed, 'advent', dateKey)).weighted(odds.map(([, pct]) => pct))][0];
}

/**
 * The pack a door gave up to version 0.20 of the game, when the calendar held four packs, each as
 * likely as the others. Only for saves from then (js/game/save.js): it is what their opened doors held.
 */
export function adventPackBefore(seed, dateKey) {
    const packs = ['starter', 'beginner', 'mutated', 'mutated_beginner'];
    return packs[Math.floor(makeRng(hashSeed(seed, 'advent', dateKey)).next() * packs.length)];
}

/** The doors a save has opened this year. */
export const adventOpened = (save, year) => (save.advent && save.advent.year === year ? save.advent.days : []);

/** The pack an opened door gave (it is kept in the save, so a change to the chances never changes it), or null. */
export const adventGot = (save, year, day) => (save.advent && save.advent.year === year && save.advent.got && save.advent.got[day]) || null;

/** The date of a door of the calendar that is open on `dateKey`: day 4 -> '2026-12-04'. */
export const adventDate = (dateKey, day) => `${dateKey.slice(0, 8)}${String(day).padStart(2, '0')}`;

/** The doors that can be opened now: today's, and those of the days before that were missed. */
export function adventWaiting(save, dateKey) {
    const today = adventDay(dateKey);
    if (!today) return [];
    const opened = adventOpened(save, today.year);
    return Array.from({ length: today.day }, (_, i) => i + 1).filter((day) => !opened.includes(day));
}
