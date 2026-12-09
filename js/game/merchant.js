// Travelling merchants (T.merchants, js/data/tuning.js): now and then one comes to a random spot of a
// random map, stays a while, and sells or trades a few things picked at random: packs for coins, or
// packs and better things for the fish and the found materials a player has piled up.
//
// When and who come only from the clock: time is cut into windows (T.merchants.everyMs), and the window's
// number decides its visit (which merchant, to which map, when), the same for every player and the server.
// A map has one spot a merchant stands at (js/data/merchant-spots.js). What the merchant offers is each
// player's own: picked by the visit and the player's save seed, so everybody gets other trades. Nothing is
// kept in a database; a player's save only keeps what they took of the visit they last traded with
// (save.merchant: { visit, bought: { offer: n } }).
import { T } from '../data/tuning.js';
import { CARDS, CARD_IDS } from '../data/cards.js';
import { MERCHANT_SPOTS } from '../data/merchant-spots.js';
import { hashSeed, makeRng } from './rng.js';

const M = () => T.merchants;

/** The merchants there are, in order. */
export const MERCHANT_KINDS = Object.keys(T.merchants.kinds);

/** The found materials (shaken out or fished up) of a tier: what `mat` gives and takes. */
export const MATS_OF = Object.fromEntries(['junk', 'uncommon', 'rare', 'epic'].map((tier) => [tier,
    CARD_IDS.filter((id) => CARDS[id].kind === 'material' && CARDS[id].source && CARDS[id].rarity === tier)]));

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
 * What a visit's merchant offers the player whose save seed is `seed`: `offers` of its pool, picked by the
 * visit and the seed (another player gets others). An offer keeps its place in the pool as `i`.
 */
export function offersOf(visit, seed) {
    const def = M().kinds[visit.kind];
    const rng = makeRng(hashSeed('merchant-offers', visit.id, seed >>> 0));
    const order = def.pool.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {                    // (shuffled: the first `offers` of it come)
        const j = rng.int(i + 1);
        [order[i], order[j]] = [order[j], order[i]];
    }
    return order.slice(0, def.offers).sort((a, b) => a - b).map((i) => ({ ...def.pool[i], i }));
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

/** How many more times a save may take an offer (by its place `i` in the pool) of this visit. */
export function tradesLeft(save, visit, offer) {
    const took = save.merchant?.visit === visit.id ? save.merchant.bought[offer.i] || 0 : 0;
    return Math.max(0, offer.limit - took);
}

/** What part of a save's cards can go for [tier, n] of a kind ('fish' or 'mat'). */
function payable(save, kind, tier) {
    return Object.entries(save.cards).filter(([, c]) => {
        const d = CARDS[c.id];
        return kind === 'fish' ? d.kind === 'fish' && d.rarity === tier : d.kind === 'material' && !!d.source && d.rarity === tier;
    });
}

/** How many cards of [tier] fish or found materials a save holds. */
export const heldOf = (save, kind, tier) => payable(save, kind, tier).length;

/**
 * The cards an offer would take (their uids), or null when the save has not enough. Plain ones before
 * golden or rainbow ones; of fish the cheapest first, of materials the designs held most first; and the
 * last one of a design only once there is nothing else.
 */
export function cardsToGive(save, offer) {
    const out = [];
    for (const kind of ['fish', 'mat']) {
        const want = offer.give[kind];
        if (!want) continue;
        const [tier, n] = want;
        const list = payable(save, kind, tier);
        if (list.length < n) return null;
        const left = {};
        for (const [, c] of list) left[c.id] = (left[c.id] || 0) + 1;
        const held = { ...left };
        const by = (x, y) => (x < y ? -1 : x > y ? 1 : 0);
        list.sort(([ua, a], [ub, b]) => (!!a.m - !!b.m) || (kind === 'fish' ? CARDS[a.id].price - CARDS[b.id].price : held[b.id] - held[a.id]) || by(a.id, b.id) || by(ua, ub));
        const mine = [];
        for (const lastToo of [false, true]) {
            for (const [uid, c] of list) {
                if (mine.length >= n) break;
                if (mine.includes(uid) || (!lastToo && left[c.id] <= 1)) continue;
                mine.push(uid);
                left[c.id]--;
            }
        }
        out.push(...mine);
    }
    return out;
}

/** The card id an offer gives (its `card`, or for `mat` one of that tier from the save's seed and how many it traded), or null. */
export function cardGot(save, offer) {
    if (offer.get.card) return CARDS[offer.get.card] ? offer.get.card : null;
    if (offer.get.mat) {
        const pool = MATS_OF[offer.get.mat];
        return pool.length ? pool[makeRng(hashSeed(save.seed, 'merchant-mat', save.counters.merchant || 0)).int(pool.length)] : null;
    }
    return null;
}
