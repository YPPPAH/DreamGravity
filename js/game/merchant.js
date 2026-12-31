// Travelling merchants (T.merchants, js/data/tuning.js): now and then one comes to a random spot of a
// random map, stays a while, and sells or trades a few things picked at random: packs for coins, or
// packs and better things for the fish and the found materials a player has piled up.
//
// When and who come only from the clock: time is cut into windows (T.merchants.everyMs), and the window's
// number decides its visit (which merchant, to which map, when), the same for every player and the server.
// A map has one spot a merchant stands at (js/data/merchant-spots.js). What the merchant offers is each
// player's own: picked by the visit and the player's save seed, so everybody gets other trades. Nothing is
// kept in a database; a player's save only keeps what they took of the visit they last traded with
// (save.merchant: { visit, bought: { offer id: n } }).
//
// A merchant's trades are made from what the game has (poolOf, by the rules in T.merchants): every pack,
// fish rarity, bait, boost and tier of found materials brings its own, so new ones come in by themselves.
// A trade has an id that says what it is ('buy:advanced', 'swap:starter', 'up:rare', ...).
import { T, RARITY } from '../data/tuning.js';
import { CARDS, CARD_IDS } from '../data/cards.js';
import { MERCHANT_SPOTS } from '../data/merchant-spots.js';
import { hashSeed, makeRng } from './rng.js';
import { treasurePct } from './event.js';

const M = () => T.merchants;

/** The merchants there are, in order. */
export const MERCHANT_KINDS = Object.keys(T.merchants.kinds);

/** The found materials (shaken out or fished up) of a tier: what `mat` gives and takes. */
export const MATS_OF = Object.fromEntries(['junk', 'uncommon', 'rare', 'epic'].map((tier) => [tier,
    CARD_IDS.filter((id) => CARDS[id].kind === 'material' && CARDS[id].source && !CARDS[id].made && CARDS[id].rarity === tier)]));

/** Coins rounded to tens. */
const tens = (n) => Math.max(10, Math.round(n / 10) * 10);
/** Coins rounded down to tens, at least ten. */
const tensDown = (n) => Math.max(10, Math.floor(n / 10) * 10);

/** What a pack costs at the Pack Peddler, or null when it sells none of it. */
export function packCoins(id) {
    const c = M().peddler;
    const p = T.packs[id];
    if (!p) return null;
    if (p.price != null) return tens(p.price * c.pct / 100);
    if (p.mutation && T.packs[p.of]?.price != null) return tens(T.packs[p.of].price * c.mutatedTimes);
    return c.coins[id] ?? null;
}

/** The trades a merchant can make, made from what the game has: [{ id, give, get, limit }]. */
const POOLS = {};
export function poolOf(kind) {
    if (POOLS[kind]) return POOLS[kind];
    const m = M();
    const out = [];
    const add = (id, give, get, limit, weight = 1) => out.push({ id, give, get, limit, weight });
    // (a rare trade gives its pack, or the card it names: the Golden Scales; a bigger one, `mid`, what it says, once a visit)
    const rare = (c) => { for (const [id, t] of Object.entries(c.rare || {})) if (t.card ? CARDS[t.card] : T.packs[id]) add(`rare:${id}`, { ...t.give }, t.card ? { card: t.card } : { pack: id }, t.limit, t.weight); };
    const mid = (c) => { for (const [id, t] of Object.entries(c.mid || {})) if (!t.get.pack || T.packs[t.get.pack]) add(`mid:${id}`, { ...t.give }, { ...t.get }, t.limit ?? 1); };
    if (kind === 'peddler') {
        const c = m.peddler;
        for (const [id, p] of Object.entries(T.packs)) {
            const coins = packCoins(id);
            if (coins != null) add(`buy:${id}`, { coins }, { pack: id }, p.mutation ? c.mutatedLimit : c.limit);
            if (p.up && T.packs[p.up]) add(`swap:${id}`, { packs: [id, c.swapOf?.[id] ?? c.swap] }, { pack: p.up }, c.swapLimit);
        }
        add('mystery', { coins: c.mystery.coins }, { mystery: true }, c.mystery.limit);
        mid(c);
    } else if (kind === 'fishmonger') {
        const c = m.fishmonger;
        const fish = CARD_IDS.filter((id) => CARDS[id].kind === 'fish');
        const rarities = Object.keys(RARITY).filter((r) => fish.some((id) => CARDS[id].rarity === r));
        for (const r of rarities) {
            const [n, pack] = c.packs[r] || [];
            if (pack && T.packs[pack]) add(`fish:${r}`, { fish: [r, n] }, { pack }, c.limit);
            const [k, item] = c.items[r] || [];
            if (item && T.items[item]) add(`fishitem:${r}`, { fish: [r, k] }, { item }, c.limit);
            if (c.coins[r]) {
                const cheapest = Math.min(...fish.filter((id) => CARDS[id].rarity === r).map((id) => CARDS[id].price));
                add(`fishcoins:${r}`, { fish: [r, c.coins[r]] }, { coins: tens(cheapest * c.coins[r] * c.coinTimes) }, c.limit);
            }
        }
        for (const [id, b] of Object.entries(T.fishing.bait)) if (b.mastery) add(`bait:${id}`, { fish: c.bait.fish }, { bait: [id, c.bait.n] }, c.limit);
        for (const [id, def] of Object.entries(T.items)) if ((def.farmWins || def.levels) && !def.cookOnly) add(`treat:${id}`, { fish: c.treat.fish }, { item: id }, c.limit);
        mid(c);
    } else if (kind === 'collector') {
        const c = m.collector;
        const tiers = Object.keys(MATS_OF).filter((t) => MATS_OF[t].length);
        tiers.forEach((t, i) => { if (c.up[t] && tiers[i + 1]) add(`up:${t}`, { mat: [t, c.up[t]] }, { mat: tiers[i + 1] }, c.upLimit); });
        for (const [pack, [t, n]] of Object.entries(c.packs)) if (T.packs[pack]) add(`matpack:${pack}`, { mat: [t, n] }, { pack }, c.packLimit);
        for (const [t, [n, coins]] of Object.entries(c.coins)) add(`matcoins:${t}`, { mat: [t, n] }, { coins }, 1);
        mid(c);
        rare(c);
    } else if (kind === 'curio') {
        const c = m.curio;
        for (const [id, def] of Object.entries(T.items)) if (def.ms && !def.relic) add(`boost:${id}`, { ...c.boost }, { item: id }, 1);
        if (CARDS.forge_charm) add('charm', { ...c.charm }, { card: 'forge_charm' }, 1);
        for (const [pack, give] of Object.entries(c.packs)) if (T.packs[pack]) add(`curio:${pack}`, { ...give }, { pack }, 1);
        mid(c);
        rare(c);
    }
    return (POOLS[kind] = out);
}

/**
 * An offer as a save pays for it: with the merchants' treasure held (T.merchants.treasureBonus, `merchantPct`: the
 * Golden Scales) each thing it asks cut by that %, rounded down (coins to tens, at least ten; the rest at least one: 2
 * asked, 1), and `cut` the %; the offer as it is without. (Rounded to the nearest till bug hunt 7: 2 asked stayed 2.)
 */
export function pricedFor(save, offer) {
    const pct = offer ? Math.min(90, treasurePct(save, 'merchantPct')) : 0;
    if (!pct) return offer;
    const g = offer.give, give = { ...g };
    const less = (n) => Math.max(1, Math.floor((n * (100 - pct)) / 100));
    if (g.coins) give.coins = tensDown((g.coins * (100 - pct)) / 100);
    for (const k of ['fish', 'mat', 'packs']) if (g[k]) give[k] = [g[k][0], less(g[k][1])];
    return { ...offer, give, cut: pct };
}

/** A trade of a merchant by its id, or null. */
export const tradeOf = (kind, id) => poolOf(kind).find((o) => o.id === id) || null;

/** The pack a mystery pack turns out to be, for this save's `no`-th trade: any pack, each as likely as 10,000 ÷ its coins. */
export function mysteryPack(seed, no) {
    const w = Object.fromEntries(Object.keys(T.packs).filter((id) => packCoins(id)).map((id) => [id, 10000 / packCoins(id)]));
    return weighted(makeRng(hashSeed(seed, 'merchant-mystery', no)), w);
}

function weighted(rng, weights) {
    const list = Object.entries(weights);
    let r = rng.next() * list.reduce((a, [, w]) => a + w, 0);
    for (const [id, w] of list) if ((r -= w) < 0) return id;
    return list[list.length - 1][0];
}

/**
 * The visit of window `no` (whole windows since 1970): { id, kind, name, scene, at: [x, y], start, end },
 * or null when no merchant comes in it. What it offers a player: offersOf.
 */
export function visitOf(no) {
    if (!Number.isInteger(no) || no < 0) return null;
    const m = M();
    const rng = makeRng(hashSeed('merchant', no));
    if (rng.next() >= m.chance) return null;
    const kind = weighted(rng, Object.fromEntries(MERCHANT_KINDS.map((k) => [k, m.kinds[k].weight])));
    const scene = weighted(rng, m.scenes);
    const spots = MERCHANT_SPOTS[scene] || [];
    if (!spots.length) return null;
    const start = no * m.everyMs + rng.int(m.arriveMs);
    return { id: no, kind, name: m.kinds[kind].name, scene, at: [...spots[0]], start, end: start + m.stayMs };
}

/**
 * What a visit's merchant offers the player whose save seed is `seed`: `offers` of its trades, picked by
 * the visit and the seed (another player gets others), each by its weight, in the order of its pool.
 */
export function offersOf(visit, seed) {
    const pool = poolOf(visit.kind);
    const rng = makeRng(hashSeed('merchant-offers', visit.id, seed >>> 0));
    const left = pool.map((_, i) => i);
    const picked = [];
    while (picked.length < M().kinds[visit.kind].offers && left.length) {
        const at = rng.weighted(left.map((i) => pool[i].weight));
        picked.push(left.splice(at, 1)[0]);
    }
    return picked.sort((a, b) => a - b).map((i) => pool[i]);
}

/** The visit going on at `now` (or ending less than `grace` ms ago), or null. */
export function merchantAt(now, grace = 0) {
    const no = Math.floor(now / M().everyMs);
    for (const n of [no, no - 1]) {            // (a visit of the last window may still be on)
        const v = visitOf(n);
        if (v && v.start <= now && now < v.end + grace) return v;
    }
    return null;
}

/** The next visit to come after `now` (looked for in the next `windows` windows), or null. */
export function nextMerchant(now, windows = 48) {
    const no = Math.floor(now / M().everyMs);
    for (let n = no; n <= no + windows; n++) {
        const v = visitOf(n);
        if (v && v.start > now) return v;
    }
    return null;
}

/** How many more times a save may take an offer of this visit. */
export function tradesLeft(save, visit, offer) {
    const took = save.merchant?.visit === visit.id ? save.merchant.bought[offer.id] || 0 : 0;
    return Math.max(0, offer.limit - took);
}

/** The fish or found material designs a save holds that can go for [tier, n] of a kind ('fish' or 'mat'). */
function payable(save, kind, tier) {
    return Object.keys(save.stacks || {}).filter((id) => {
        const d = CARDS[id];
        return kind === 'fish' ? d.kind === 'fish' && d.rarity === tier : d.kind === 'material' && !!d.source && !d.made && d.rarity === tier;
    });
}

/** How many [tier] fish or found materials a save holds. */
export const heldOf = (save, kind, tier) => payable(save, kind, tier).reduce((a, id) => a + save.stacks[id], 0);

/** The most designs one trade's pick can name: every fish design of a rarity and every found material design of a tier
 *  (the Curio Dealer's Golden Scales asks for both). A pick naming more is not one (merchantTrade); the pick sheet only
 *  shows the designs asked, so it never makes one. (It was 20 at first: a pick of all ten Epic fish and all twelve Epic
 *  finds was refused.) */
export const PICK_MOST = (() => {
    const most = (kind) => Math.max(0, ...Object.keys(RARITY).map((tier) => CARD_IDS.filter((id) => {
        const d = CARDS[id];
        return d.rarity === tier && (kind === 'fish' ? d.kind === 'fish' : d.kind === 'material' && !!d.source && !d.made);
    }).length));
    return most('fish') + most('mat');
})();

/**
 * What an offer would take ({ id: n }), or null when the save has not enough. Of fish the cheapest first, of
 * materials the designs held most first; and the last one of a design only once there is nothing else.
 * `chosen`: the fish or found materials the player picked ({ id: n }); false when they are not just as many
 * as asked, each of the tier asked and held. `times`: the trade made so many times at once.
 */
export function cardsToGive(save, offer, chosen = null, times = 1) {
    const out = {};
    for (const kind of ['fish', 'mat']) {
        const want = offer.give[kind];
        if (!want) continue;
        const [tier, per] = want;
        const n = per * times;
        const ids = payable(save, kind, tier);
        if (heldOf(save, kind, tier) < n) return null;
        if (chosen) {                                               // the player's own pick (fish or found materials): just as many, each held
            const mine = Object.entries(chosen).filter(([id]) => ids.includes(id) || (CARDS[id] && (kind === 'fish' ? CARDS[id].kind === 'fish' : CARDS[id].kind === 'material')));
            if (mine.some(([id, k]) => !ids.includes(id) || !(Number.isInteger(k) && k > 0) || k > save.stacks[id])) return false;
            if (mine.reduce((a, [, k]) => a + k, 0) !== n) return false;
            for (const [id, k] of mine) out[id] = k;
            continue;
        }
        const held = (id) => save.stacks[id];
        ids.sort((a, b) => (kind === 'fish' ? CARDS[a].price - CARDS[b].price : held(b) - held(a)) || (a < b ? -1 : 1));
        let left = n;
        for (const lastToo of [false, true]) {
            for (const id of ids) {
                if (!left) break;
                const room = held(id) - (out[id] || 0) - (lastToo ? 0 : 1);
                const k = Math.min(left, Math.max(0, room));
                if (k) { out[id] = (out[id] || 0) + k; left -= k; }
            }
        }
    }
    // (a pick naming anything the offer does not ask for)
    if (chosen && Object.keys(chosen).some((id) => !(id in out))) return false;
    return out;
}

/** What of one kind ('fish' or 'mat') a trade made `times` times would take when the player picks nothing ({ id: n }),
 *  or null when the save has too few: the server's own pick (cardsToGive), shown by the pick sheet's Auto pick. */
export function autoPick(save, offer, kind, times = 1) {
    return offer.give[kind] ? cardsToGive(save, { ...offer, give: { [kind]: offer.give[kind] } }, null, times) : null;
}

/** The card id an offer gives (its `card`, or for `mat` one of that tier from `seed` (the move's dice: diceSeed in ops.js) and how many it traded), or null. `k`: the k-th of several trades made at once (0 the first). */
export function cardGot(save, offer, k = 0, seed = save.seed) {
    if (offer.get.card) return CARDS[offer.get.card] ? offer.get.card : null;
    if (offer.get.mat) {
        const pool = MATS_OF[offer.get.mat];
        return pool.length ? pool[makeRng(hashSeed(seed, 'merchant-mat', (save.counters.merchant || 0) + k)).int(pool.length)] : null;
    }
    return null;
}
