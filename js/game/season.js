// The season, by the date: the same for everyone, because the day is counted in UTC (as the Daily Hunt's
// is). In winter (T.seasons.winter) the world is under snow and the winter event is on; out of it the
// season is 'normal'. Pure: the time is always passed in.
import { T } from '../data/tuning.js';

const DAY = 86400000;

/** [month, day] of a time, in UTC. */
const monthDay = (t) => { const d = new Date(t); return [d.getUTCMonth() + 1, d.getUTCDate()]; };
const after = ([m, d], [fm, fd]) => m > fm || (m === fm && d >= fd);       // on or after
const before = ([m, d], [tm, td]) => m < tm || (m === tm && d <= td);      // on or before

/** Whether a date ([month, day]) falls in a span that may run over the new year. */
function within(md, { from, to }) {
    const wraps = to[0] < from[0] || (to[0] === from[0] && to[1] < from[1]);
    return wraps ? after(md, from) || before(md, to) : after(md, from) && before(md, to);
}

/** 'winter' or 'normal' at `now` (ms). */
export const seasonAt = (now) => (Object.keys(T.seasons).find((id) => within(monthDay(now), T.seasons[id])) || 'normal');

/**
 * The season's span that `now` falls in: { id, season, start, end } (ms, end is the first moment after
 * it; id names it by the year it began, 'winter-2026'), or null when the season is 'normal'.
 */
export function seasonSpan(now) {
    const season = seasonAt(now);
    if (season === 'normal') return null;
    const { from, to } = T.seasons[season];
    const year = new Date(now).getUTCFullYear();
    const wraps = to[0] < from[0] || (to[0] === from[0] && to[1] < from[1]);
    // the year it began: this one, unless it began last year and runs over the new year into this one
    const began = wraps && !after(monthDay(now), from) ? year - 1 : year;
    const start = Date.UTC(began, from[0] - 1, from[1]);
    const end = Date.UTC(wraps ? began + 1 : began, to[0] - 1, to[1]) + DAY;
    return { id: `${season}-${began}`, season, start, end };
}
