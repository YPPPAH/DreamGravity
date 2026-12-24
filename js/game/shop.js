// The Shop at the outpost (its numbers: js/data/tuning/shop.js): packs for coins, each up to so many a week to a
// player, from the level that opens it. One of the packs a player's level has opened is the day's deal, at
// T.shop.dealPct of its price: picked by the day, the same for every player of that level, as the Event Shop's
// (js/game/event.js dealOf). The week starts on Monday at midnight UTC, as the Event Shop's and the Deep's
// (js/game/event.js weekOf). The day and the week are the move's (ctx.now, ctx.dateKey), never the page's own.
// save.shop: { week, bought: { pack: how many } }, what was bought in that week (none: nothing bought yet).
import { T } from '../data/tuning.js';
import { hashSeed, makeRng } from './rng.js';
import { weekOf, weekEnd } from './event.js';
import { playerLevel } from './player.js';

export { weekOf, weekEnd };
const WEEK_RE = /^\d{4}-\d{2}-\d{2}$/;

/** The packs the Shop sells, in its order (each has a price and a weekly limit). */
export const SHOP_PACKS = T.shop.packs.filter((id) => T.packs[id]?.price != null && T.shop.week[id] > 0);

/** The player level the Shop sells a pack from (1: from the start). */
export const shopLevel = (id) => T.shop.from[id] || 1;
/** Whether a save's level has opened a pack of the Shop. */
export const shopOpen = (save, id) => SHOP_PACKS.includes(id) && playerLevel(save) >= shopLevel(id);
/** The packs a save may buy at its level, in the Shop's order. */
export const openPacks = (save) => SHOP_PACKS.filter((id) => shopOpen(save, id));

/** The day's deal for a save (dateKey 'YYYY-MM-DD'): one of the packs its level has opened, or null. */
export function shopDeal(save, dateKey) {
    const open = openPacks(save);
    return open.length ? open[makeRng(hashSeed('shop-deal', dateKey)).int(open.length)] : null;
}

/** What a pack costs a save on a day, the deal taken off. */
export const shopPrice = (save, id, dateKey) => {
    const price = T.packs[id].price;
    return shopDeal(save, dateKey) === id ? Math.ceil(price * T.shop.dealPct / 100) : price;
};

/** How many of a pack a save has bought in the week of `now`. */
export const shopBought = (save, id, now) => (save.shop?.week === weekOf(now) ? save.shop.bought[id] || 0 : 0);
/** How many more of a pack a save may buy in the week of `now` (0: none, or not sold). */
export const shopLeft = (save, id, now) => Math.max(0, (SHOP_PACKS.includes(id) ? T.shop.week[id] : 0) - shopBought(save, id, now));

/** The save's record after one more of a pack bought at `now` (a new week starts with nothing bought). */
export function shopAdd(save, id, now) {
    const week = weekOf(now);
    const bought = save.shop?.week === week ? save.shop.bought : {};
    return { week, bought: { ...bought, [id]: (bought[id] || 0) + 1 } };
}

/** A save's record as read (save.js validate): a week as a date, whole counts of packs the Shop sells. Else undefined. */
export function cleanShop(x) {
    if (!x || typeof x !== 'object' || typeof x.week !== 'string' || !WEEK_RE.test(x.week)) return undefined;
    const b = x.bought && typeof x.bought === 'object' && !Array.isArray(x.bought) ? x.bought : {};
    return { week: x.week, bought: Object.fromEntries(Object.entries(b).filter(([id, n]) => SHOP_PACKS.includes(id) && Number.isInteger(n) && n > 0 && n <= 1e6)) };
}
