// The event of a season (T.event, js/data/tuning.js): its currency, the gifts that lie about the world for
// it, its shop, and the boosts and other things used up (T.items) that the shop sells.
//
// Gifts are shared by every player, like the Forest's wild creatures (js/game/forest.js): a scene has a
// few slots, and the gift in a slot comes from the slot and `gen`, how often it has been taken (the
// server keeps `gen` and when; this module knows nothing of the database). It lies on one of the scene's
// spots (js/data/gift-spots.js): every n-th spot is the slot's, and two gifts in a row never lie on the same.
import { T } from '../data/tuning.js';
import { GIFT_SPOTS } from '../data/gift-spots.js';
import { hashSeed, makeRng } from './rng.js';
import { seasonSpan } from './season.js';
import { petPct } from './pets.js';
import { jewelPct } from './profile.js';
import { underBuilt } from './townbuilt.js';
import { relicPassives } from './giantrelics.js';

/** The event that is on at `now`: { id, season, start, end, ...T.event[season] } or null. */
export function eventAt(now) {
    const span = seasonSpan(now);
    return span && T.event[span.season] ? { ...T.event[span.season], ...span } : null;
}

/** The scenes gifts lie in, in order. */
export const GIFT_SCENES = Object.keys(GIFT_SPOTS);

/** How many gifts a scene has out at once in that event (0: none). */
export const slotsOf = (event, scene) => (event && GIFT_SPOTS[scene] ? event.gifts.slots[scene] || 0 : 0);

/** The shared record's name of a slot: 'plaza.2'. */
export const giftKey = (scene, slot) => `${scene}.${slot}`;

/**
 * The gift in a slot at its `gen`: { scene, slot, gen, at: [x, y], flakes, look } (look: which of the
 * gift pictures, 0 to 3), the same for everybody; or null for a slot or gen there is not.
 */
export function giftAt(event, scene, slot, gen) {
    const n = slotsOf(event, scene);
    if (!Number.isInteger(slot) || slot < 0 || slot >= n || !Number.isInteger(gen) || gen < 0) return null;
    const mine = GIFT_SPOTS[scene].filter((_, i) => i % n === slot);
    // two halves of the slot's spots, taken by turns: the next gift is never where the last one was
    const half = mine.filter((_, i) => i % 2 === gen % 2);
    const near = half.length ? half : mine;
    const clear = near.filter((p) => !underBuilt(scene, p));          // (none under a town building: js/game/townbuilt.js)
    const from = clear.length ? clear : near;
    const rng = makeRng(hashSeed('gift', event.id, scene, slot, gen));
    const at = from[rng.int(from.length)];
    const [lo, hi] = event.gifts.flakes;
    return { scene, slot, gen, at: [...at], flakes: lo + rng.int(hi - lo + 1), look: rng.int(4) };
}

/**
 * The gift a slot holds now, from its shared record: `rec` is { gen, back } (back: when it lies there
 * again; 0 when never taken), or nothing for a slot never taken. Null while the slot is empty.
 */
export function giftStanding(event, scene, slot, rec, now) {
    if ((rec?.back ?? 0) > now) return null;
    return giftAt(event, scene, slot, rec?.gen ?? 0);
}

// ------------------------------------------------------------------ the shop

/** A thing of the event's shop by its id, or null. */
export const shopItem = (event, id) => (event && event.shop.find((x) => x.id === id)) || null;

/** The day's deal: the shop's thing that costs dealPct of its price today (dateKey 'YYYY-MM-DD'). The same for everyone. */
export function dealOf(event, dateKey) {
    if (!event) return null;
    return event.shop[makeRng(hashSeed('deal', event.id, dateKey)).int(event.shop.length)].id;
}

/** What a thing of the shop costs on a day, the deal taken off. */
export function priceOf(event, item, dateKey) {
    return dealOf(event, dateKey) === item.id ? Math.ceil(item.price * event.dealPct / 100) : item.price;
}

/** The week of a time: its Monday (UTC) as 'YYYY-MM-DD'. The shop's limits are new each week. */
export function weekOf(now) {
    const d = new Date(now);
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - (d.getUTCDay() + 6) % 7)).toISOString().slice(0, 10);
}
/** When the week of `now` ends, and the shop's limits are new again (ms). */
export const weekEnd = (now) => Date.parse(`${weekOf(now)}T00:00:00Z`) + 7 * 86400000;

/** How many more of a thing a save may buy this week of this event: Infinity when it has no limit. */
export function stockLeft(save, event, item, now) {
    if (item.limit == null) return Infinity;
    const rec = save.event;
    const bought = rec?.id === event.id && rec.week === weekOf(now) ? rec.bought[item.id] || 0 : 0;
    return Math.max(0, item.limit - bought);
}

// ------------------------------------------------------------------ boosts

/** The boosts there are: the items with a time. */
export const BOOSTS = Object.keys(T.items).filter((id) => T.items[id].ms);

/** Whether a boost is running at `now`. */
export const boostOn = (save, id, now) => Boolean(save.boosts?.[id] && save.boosts[id].until > now);

/** The share of [from, to] a boost ran in, 0 to 1 (for the Farm, which fights a span of time at once). */
export function boostShare(save, id, from, to) {
    const b = save.boosts?.[id];
    if (!b) return 0;
    if (to <= from) return b.from <= to && b.until > to ? 1 : 0;
    const overlap = Math.min(to, b.until) - Math.max(from, b.from);
    return Math.max(0, Math.min(1, overlap / (to - from)));
}

/**
 * A number made larger by the boost that adds `key` % (coinPct, xpPct), for the share it ran, and by
 * `extra` % more (the treasures held: treasurePct): rounded down.
 */
export function boosted(n, id, share = 1, extra = 0) {
    const pct = T.items[id][id === 'luck' ? 'coinPct' : 'xpPct'] || 0;
    return Math.floor(n * (100 + pct * share + extra) / 100);
}

// when the move being played was made (js/game/ops.js applyOp sets it): what the pet's bonus is worked out at
let moveNow = null;
export const setMoveNow = (t) => { moveNow = Number.isFinite(t) ? t : null; };

/** What each treasure gives while held ({ id: { key: % } }): the Lake's and those shaken out (T.fishing.treasureBonus),
 *  the mine's (T.mining.treasureBonus: js/game/minetreasure.js), the Swift Boots' walk (T.boots: js/game/boots.js, worn
 *  or not: bootsPace), the Giant's relics' (T.giantRelics.bonus: js/game/giantrelics.js), the deep floors' relics'
 *  (T.relics: js/game/relics.js) and the Golden Scales' (T.merchants.treasureBonus). */
export const treasureBonuses = () => ({ ...T.fishing.treasureBonus, ...(T.mining?.treasureBonus || {}), ...(T.boots?.walkPct > 0 ? { swift_boots: { walkPct: T.boots.walkPct } } : {}),
    ...(T.giantRelics?.bonus || {}), ...(T.merchants?.treasureBonus || {}), ...relicBonuses() });
// (the deep floors' relics, js/data/tuning/relics.js: what each gives while held)
const relicBonuses = () => Object.fromEntries(Object.entries(T.relics?.list || {}).map(([id, r]) => [id, r.bonus]));

/**
 * The % more of `key` (coinPct, xpPct, rarePct) the treasures a save holds give, for good (treasureBonuses), and the tag
 * of the pet following the player, while it is fed (js/game/pets.js petPct), and the jewel worn (js/game/profile.js jewelPct): at
 * `now`, the move's time by default.
 */
export function treasurePct(save, key, now = moveNow ?? Date.now()) {
    const held = new Set(Object.values(save.cards || {}).map((c) => c.id));
    return Object.entries(treasureBonuses()).reduce((a, [id, b]) => a + (held.has(id) ? b[key] || 0 : 0), 0) + petPct(save, key, now) + jewelPct(save, key);
}

/**
 * A player's battle unit with what the treasures they hold give it for good: the Meteorite Fragment's
 * damage (dmgPct), the Golden Apple's health (hpPct) and the Moonbloom's healing each turn (healPct of its
 * health); and the Giant's relics that work in a fight, each a passive of its own name (js/game/giantrelics.js
 * relicPassives). The unit is left as it is.
 */
export function withTreasures(unit, save) {
    if (!unit) return unit;
    const dmg = treasurePct(save, 'dmgPct');
    const heal = treasurePct(save, 'healPct');
    const hp = treasurePct(save, 'hpPct');
    const relics = relicPassives(save);
    if (!dmg && !heal && !hp && !relics.length) return unit;
    return {
        ...unit,
        dmg: Math.round(unit.dmg * (100 + dmg) / 100),
        maxHp: Math.round(unit.maxHp * (100 + hp) / 100),
        passives: [...unit.passives, ...(heal ? [{ name: 'Moonbloom', triggers: [{ on: 'turnStart', effects: [{ op: 'heal', to: 'self', pctMax: heal }] }] }] : []), ...relics],
    };
}

/** A battle unit with Fury's extra damage (the unit itself is left as it is). */
export const withFury = (unit) => unit && { ...unit, dmg: Math.round(unit.dmg * (100 + T.items.fury.dmgPct) / 100) };

/** The dishes of the River's campfire that change a fight (T.items: hpPct, dmgPct, healPct). */
export const FIGHT_DISHES = ['river_chowder', 'hunters_stew'];
/** A battle unit with what the dishes `ids` give it (River Chowder's health, Hunter's Stew's damage and healing each turn). */
export function withDishes(unit, ids) {
    if (!unit || !ids.length) return unit;
    const sum = (key) => ids.reduce((a, id) => a + (T.items[id][key] || 0), 0);
    const dmg = sum('dmgPct'), hp = sum('hpPct'), heal = sum('healPct');
    return {
        ...unit,
        dmg: Math.round(unit.dmg * (100 + dmg) / 100),
        maxHp: Math.round(unit.maxHp * (100 + hp) / 100),
        passives: heal ? [...unit.passives, { name: T.items.hunters_stew.name, triggers: [{ on: 'turnStart', effects: [{ op: 'heal', to: 'self', pctMax: heal }] }] }] : unit.passives,
    };
}

/** A battle unit as it fights at `now`: with Fury's extra damage while it runs, and the fighting dishes running. */
export const furious = (unit, save, now) => withDishes(boostOn(save, 'fury', now) ? withFury(unit) : unit, FIGHT_DISHES.filter((id) => boostOn(save, id, now)));
