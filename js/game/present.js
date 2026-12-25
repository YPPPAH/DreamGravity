// The big present in front of the Plaza's Christmas tree (the owner's ask, 2026-12-25): it opens on Christmas Day and
// the day after (T.present: the game's date, UTC, as the advent's doors), once a year (opened on the 25th, not again on
// the 26th), and holds T.present.each of every pack the game has. The save keeps the year of the last one opened
// (`present`).
import { T } from '../data/tuning.js';

/**
 * Where a date stands with the present: the year of the Christmas it belongs to (a January day: the December before), and
 * whether it is one of its days (it opens then) or past them. '2026-12-25' and '2026-12-26' -> { year: 2026, day: true,
 * after: false }.
 */
export function presentDay(dateKey) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey || '');
    if (!m) return null;
    const year = Number(m[1]), month = Number(m[2]), date = Number(m[3]);
    const { month: pm, day: pd, days = 1 } = T.present;
    if (month === pm && date >= pd && date < pd + days) return { year, day: true, after: false };
    if (month > pm || (month === pm && date >= pd + days)) return { year, day: false, after: true };
    // before the day: this year's to come; in the first half of the year it belongs to the one just gone (opened or missed)
    return month <= 6 ? { year: year - 1, day: false, after: true } : { year, day: false, after: false };
}

/** What the present holds: [[pack, how many]], every pack the game has. */
export const presentPacks = () => Object.keys(T.packs).map((id) => [id, T.present.each]);

/** Whether a save has opened the present of that Christmas. */
export const presentOpened = (save, year) => save.present === year;

/** Whether the present can be opened now: it is the day and this save has not opened this year's. */
export function presentReady(save, dateKey) {
    const d = presentDay(dateKey);
    return !!d && d.day && !presentOpened(save, d.year);
}

/** Whether the present shows open on the map: opened by this save, or its day gone by. */
export function presentShownOpen(save, dateKey) {
    const d = presentDay(dateKey);
    return !!d && (d.after || presentOpened(save, d.year));
}
