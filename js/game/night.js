// Night and the night market (T.night, js/data/tuning.js). Night is the same for every player: from
// `from` o'clock to `to` o'clock in Paris (`zone`, summer time and all: the user's choice, 2026-12-10).
// A night is named by the day it began on there ('YYYY-MM-DD'): the hours after midnight belong to the
// night before.
//
// The night market in the Plaza opens only at night, with `offers` things of its pool for coins, new
// every night: which ones comes of the night's name alone, so every player and the server see the same.
// A save keeps what it bought in the night it is in (save.night: { key, bought: { offer id: n } }).
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { hashSeed, makeRng } from './rng.js';
import { featureOn } from '../data/features.js';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

// the clock on the wall in the zone: a time's date and hour there, written as if it were UTC (ms)
let fmt = null;
function wall(now) {
    if (!fmt || fmt.resolvedOptions().timeZone !== T.night.zone) {
        fmt = new Intl.DateTimeFormat('en-US', { timeZone: T.night.zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    }
    const p = Object.fromEntries(fmt.formatToParts(now).map((x) => [x.type, x.value]));
    return Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour) % 24, Number(p.minute), Number(p.second)) + (((now % 1000) + 1000) % 1000);
}
/** The hour of the day in the zone at a time, with its fraction. */
export const hourOf = (now) => ((wall(now) % DAY) + DAY) % DAY / HOUR;

/** Whether it is night at `now`. */
export function isNight(now) {
    const h = hourOf(now);
    const { from, to } = T.night;
    return from > to ? h >= from || h < to : h >= from && h < to;
}

/**
 * Whether night life is on at `now` (T.night.life): the night creatures in the Forest's grass, the night fish, the
 * fireflies over the Plaza. Night, and not switched off (js/data/features.js, 'nightlife').
 */
export const nightLife = (now) => Number.isFinite(now) && featureOn('nightlife') && isNight(now);

/** The night `now` is in: the day it began on, 'YYYY-MM-DD'; null by day. */
export function nightKey(now) {
    if (!isNight(now)) return null;
    const w = wall(now);
    return new Date(hourOf(now) >= T.night.from ? w : w - DAY).toISOString().slice(0, 10);
}

/** When the night or the day `now` is in ends (ms): the next `to` o'clock at night, the next `from` by day (in the zone). */
export function nightTurn(now) {
    const at = isNight(now) ? T.night.to : T.night.from;
    const w = wall(now);
    let target = w - (((w % DAY) + DAY) % DAY) + at * HOUR;        // that hour on the wall, today
    if (target <= w) target += DAY;
    let t = target - (w - now);                                    // back to real time, by the zone's offset now
    t = target - (wall(t) - t);                                    // (and again by its offset then: the clocks may have changed)
    return t;
}

/** The market's things on a night, in the order shown: `offers` of the pool, no two alike, by weight. */
export function marketOffers(key) {
    if (!key) return [];
    const { count, countWeights, pool } = T.night.market;
    const rng = makeRng(hashSeed('night-market', key));
    const n = count[rng.weighted(countWeights)];
    const left = pool.slice();
    const out = [];
    while (out.length < n && left.length) out.push(left.splice(rng.weighted(left.map((o) => o.weight)), 1)[0]);
    // a card of a kind: tonight's, the same for everybody (its own draw, so that the rest stays as it is)
    return out.map((o) => {
        if (!o.pick) return o;
        // (never one that is only made (jewellery, cut gems: the jeweler's) nor one of the fish run's own creatures)
        const ids = Object.keys(CARDS).filter((id) => CARDS[id].kind === o.pick.kind && (!o.pick.rarity || CARDS[id].rarity === o.pick.rarity) && !CARDS[id].made && !CARDS[id].run).sort();
        const card = ids[makeRng(hashSeed('night-market', key, o.id)).int(ids.length)];
        return { ...o, card, coins: o.prices?.[card] ?? o.coins };
    });
}

/** One of tonight's things by its id, or null (by day, or not tonight). */
export const marketOffer = (now, id) => marketOffers(nightKey(now)).find((o) => o.id === id) || null;

/** How many more of a thing a save may buy tonight. */
export function marketLeft(save, now, offer) {
    const key = nightKey(now);
    const bought = key && save.night?.key === key ? save.night.bought[offer.id] || 0 : 0;
    return Math.max(0, offer.limit - bought);
}
