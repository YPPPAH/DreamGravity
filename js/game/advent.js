// The advent calendar under the Plaza's Christmas tree: one door a day, each with a pack behind it.
import { T } from '../data/tuning.js';
import { hashSeed, makeRng } from './rng.js';
import { seasonAt } from './season.js';

/** Which door belongs to a date ('2026-12-04' -> { year: 2026, day: 4 }), or null when the calendar is not open that day. */
export function adventDay(dateKey) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey || '');
    if (!m || seasonAt(Date.parse(`${dateKey}T12:00:00Z`)) !== 'winter') return null;
    const year = Number(m[1]), month = Number(m[2]), day = Number(m[3]);
    // after the last door, while the season lasts (into the new year: the calendar of the year before), every door is
    // open, missed ones too (`after`: there is no door of the day)
    if (month === T.advent.month) return day >= 1 && day <= T.advent.days ? { year, day } : day > T.advent.days ? { year, day: T.advent.days, after: true } : null;
    return month <= 6 ? { year: year - 1, day: T.advent.days, after: true } : null;     // (November: before the calendar)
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

/** The date of a door of the calendar of `year`: day 4 -> '2026-12-04' (its pack is drawn by it). */
export const adventDate = (year, day) => `${year}-${String(T.advent.month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

/** The doors that can be opened now: today's, and those of the days before that were missed. */
export function adventWaiting(save, dateKey) {
    const today = adventDay(dateKey);
    if (!today) return [];
    const opened = adventOpened(save, today.year);
    return Array.from({ length: today.day }, (_, i) => i + 1).filter((day) => !opened.includes(day));
}
