// The advent calendar under the Plaza's Christmas tree: one door a day, each with a pack behind it.
import { T } from '../data/tuning.js';
import { hashSeed, makeRng } from './rng.js';

/** Which door belongs to a date ('2026-12-04' -> { year: 2026, day: 4 }), or null when the calendar is not open that day. */
export function adventDay(dateKey) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey || '');
    if (!m || T.season !== 'winter' || Number(m[2]) !== T.advent.month) return null;
    const day = Number(m[3]);
    return day >= 1 && day <= T.advent.days ? { year: Number(m[1]), day } : null;
}

/** The pack behind a day's door: fixed by the save's seed and the date, each pack as likely as the others. */
export function adventPack(seed, dateKey) {
    const packs = T.advent.packs.filter((id) => T.packs[id]);
    return packs[Math.floor(makeRng(hashSeed(seed, 'advent', dateKey)).next() * packs.length)];
}

/** The doors a save has opened this year. */
export const adventOpened = (save, year) => (save.advent && save.advent.year === year ? save.advent.days : []);

/** The date of a door of the calendar that is open on `dateKey`: day 4 -> '2026-12-04'. */
export const adventDate = (dateKey, day) => `${dateKey.slice(0, 8)}${String(day).padStart(2, '0')}`;

/** The doors that can be opened now: today's, and those of the days before that were missed. */
export function adventWaiting(save, dateKey) {
    const today = adventDay(dateKey);
    if (!today) return [];
    const opened = adventOpened(save, today.year);
    return Array.from({ length: today.day }, (_, i) => i + 1).filter((day) => !opened.includes(day));
}
