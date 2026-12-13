// What the clothes shop has on its stands, and at what price, at a time: the same for everyone (the day and the week are
// counted in UTC), so the page shows what the server sells. Pure: the time is always passed in.
//
// - What it sells and is in neither list of js/data/looks.js, it always has.
// - SEASONAL: a season's things in its three months (spring March to May, summer June to August, autumn September to November,
//   winter December to February); T.clothes.season of them at a time, a season with more taking turns week by week.
// - WEEKLY: T.clothes.weekly of each kind, changed each Monday; every one has its turn before any comes back.
// - Each day, T.clothes.sale.stands things on the stands that the player has not got are cheaper (a different few for each player).
import { T } from '../data/tuning.js';
import { HAT_NAMES, CAPES, TOPS, HAIRS, DYES, BOOTS, ACCESSORIES, SEASONAL, WEEKLY, forSale, kindOf } from '../data/looks.js';
import { hashSeed } from './rng.js';

const DAY = 86400000;
/** How long after the day or the week turns what was on the stands may still be bought, at what it cost. */
export const GRACE_MS = 10 * 60000;

/** Everything the shop ever sells. */
const SOLD = [...Object.keys(HAT_NAMES), ...Object.keys(CAPES), ...Object.keys(TOPS), ...Object.keys(HAIRS), ...Object.keys(DYES), ...BOOTS,
    ...Object.values(ACCESSORIES).flatMap((place) => Object.keys(place))].filter(forSale);
const NOW_AND_THEN = new Set([...Object.values(SEASONAL).flat(), ...WEEKLY]);
/** What is always on the stands. */
export const ALWAYS = SOLD.filter((id) => !NOW_AND_THEN.has(id));

/** The season of the shop at `now`: 'spring', 'summer', 'autumn' or 'winter'. */
export const seasonOf = (now) => ['winter', 'spring', 'summer', 'autumn'][Math.floor(((new Date(now).getUTCMonth() + 1) % 12) / 3)];
/** The week `now` falls in, counted from the first Monday of 1970. */
export const weekOf = (now) => Math.floor((Math.floor(now / DAY) + 3) / 7);
/** The day `now` falls in. */
const dayOf = (now) => Math.floor(now / DAY);
const shuffled = (ids, ...seed) => [...ids].sort((a, b) => hashSeed(...seed, a) - hashSeed(...seed, b) || (a < b ? -1 : 1));

/** The week's things of each kind: { hat: [...], cape: [...], top: [...] }, in the order they stand. */
export function weeklyAt(now) {
    const week = weekOf(now);
    return Object.fromEntries(Object.entries(T.clothes.weekly).map(([kind, n]) => {
        const pool = WEEKLY.filter((id) => kindOf(id) === kind);
        return [kind, pool.length <= n ? pool : turnOf(pool, n, week, 'weekly', kind)];
    }));
}

/** A list's things standing in `week` on `n` stands: all of them when they fit, else a turn of them (every one before any comes back). */
function turnOf(pool, n, week, ...seed) {
    if (pool.length <= n) return [...pool];
    const turns = Math.ceil(pool.length / n);                  // (weeks for all of them to have stood once)
    const order = shuffled(pool, ...seed, Math.floor(week / turns));
    const from = (week % turns) * n;
    return Array.from({ length: n }, (_, i) => order[(from + i) % order.length]);
}

/** The season's things on its stands at `now`, in the order they stand. */
export const seasonalAt = (now) => turnOf(SEASONAL[seasonOf(now)], T.clothes.season, weekOf(now), 'season', seasonOf(now));

/** Everything on the stands at `now`. */
export const stockAt = (now) => new Set([...ALWAYS, ...seasonalAt(now), ...Object.values(weeklyAt(now)).flat()]);

/** The things on sale for this player at `now` (what they have not got of what is on the stands; dyes and boots are not). */
export function saleAt(save, now) {
    const stock = [...stockAt(now)].filter((id) => !['hairc', 'boots'].includes(kindOf(id)));
    return shuffled(stock, 'sale', dayOf(now), save.seed).filter((id) => !save.closet.includes(id)).slice(0, T.clothes.sale.stands);
}

/** What a thing of the shop costs this player at `now`. */
export const priceAt = (save, id, now) => {
    const price = T.clothes.prices[kindOf(id)];
    return saleAt(save, now).includes(id) ? Math.round(price * (1 - T.clothes.sale.off) / 10) * 10 : price;
};

/**
 * What the server charges for a thing bought at `now`, or null when it is not on the stands: the lower of its price now and
 * GRACE_MS ago (bought just as the day or the week turned, it is sold as it was shown).
 */
export function chargeAt(save, id, now) {
    const at = [now, now - GRACE_MS].filter((t) => stockAt(t).has(id));
    return at.length ? Math.min(...at.map((t) => priceAt(save, id, t))) : null;
}
