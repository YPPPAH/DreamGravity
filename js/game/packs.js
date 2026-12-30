// Opening packs. Pure: the same seed and pack number always give the same cards.
import { T, RARITY } from '../data/tuning.js';
import { CARDS, CARD_IDS } from '../data/cards.js';
import { hashSeed, makeRng } from './rng.js';
import { mint, serialGiver, countOf, statKeys } from './cards.js';

const KINDS = ['creature', 'equipment', 'blessing', 'material', 'fish'];      // (in this order: a pack's rolls come out the same as before materials, and fish)

/**
 * The designs of a kind a pack can hold (for a creature's slot, of `element` only): the ones it names (`cards`: the
 * fishing and mining packs' ores), or every one of the kind but what is found in the world only, `wild` (in a pack that
 * says so only: the Advanced Materials Pack; only that in one that says that, `wildOnly`: the Epic Materials Pack), the
 * fish run's creatures (`run`: only it gives them) and what is made (`made`).
 */
export function packPool(pack, kind, element = null) {
    const ok = (id) => CARDS[id]?.kind === kind && (!element || CARDS[id].element === element);
    if (pack.cards) return pack.cards.filter(ok);
    return CARD_IDS.filter((id) => ok(id) && (pack.wildOnly ? CARDS[id].wild : pack.wild || !CARDS[id].wild) && !CARDS[id].run && !CARDS[id].made);
}

function packOf(packId) {
    const pack = T.packs[packId];
    if (!pack) throw new Error(`unknown pack: ${packId}`);
    return pack;
}

/** Every pack of cards (all but the Pack of Packs, `contains: 'pack'`). */
export const PACKS_IN_PACK = () => Object.keys(T.packs).filter((id) => !T.packs[id].contains);
/** What a Pack of Packs can hold: every pack of creatures, each as likely (no materials pack: the user's wish, 2026-12-10;
 * no Lucky Pack either: its cards are of any kind, `holds.any`, and it comes from Luck levels only). */
export const PACK_OF_PACKS_POOL = () => PACKS_IN_PACK().filter((id) => T.packs[id].holds.creature);

/** How many cards a pack holds (its extra card, when there is one, comes on top). */
export const packSize = (packId) => Object.values(packOf(packId).holds).reduce((sum, n) => sum + (n || 0), 0);
/** The kinds of card a pack can hold (a Lucky Pack's `any`: each of its weights'). */
const kindsOf = (pack) => (pack.holds.any ? Object.keys(pack.any || {}) : KINDS.filter((k) => pack.holds[k] > 0));

/**
 * Weights with `pts` points (in a hundred of their total) moved from the first to the last: the luck of a Luck level
 * (js/game/luck.js). The first is the commonest (a pack's tiers, the commonest first; gold before rainbow), the last
 * the best. Never below none; nothing moves with one weight only, or no points.
 */
export function lean(weights, pts) {
    if (!(pts > 0) || weights.length < 2) return weights;
    const total = weights.reduce((a, b) => a + b, 0);
    const move = Math.min(weights[0], total * pts / 100);
    const out = weights.slice();
    out[0] -= move;
    out[out.length - 1] += move;
    return out;
}

/**
 * A pack's odds as they are today, the most common rarity first: [[rarity, percent], ...], the percents
 * adding up to 100. A rarity the pack names that none of its cards has yet is left out.
 */
export function packOdds(packId, luck = 0) {
    const pack = packOf(packId);
    const kinds = kindsOf(pack);
    const held = CARD_IDS.filter((id) => kinds.includes(CARDS[id].kind));
    const live = byRarity(Object.keys(pack.odds).filter((r) => pack.odds[r] > 0 && held.some((id) => CARDS[id].rarity === r)));
    const w = lean(live.map((r) => pack.odds[r]), luck);
    const total = w.reduce((sum, n) => sum + n, 0);
    return live.map((r, i) => [r, w[i] * 100 / total]);
}
/** Rarities, the commonest first. */
const byRarity = (list) => list.slice().sort((a, b) => (RARITY[a]?.order ?? 0) - (RARITY[b]?.order ?? 0));

/**
 * The rarity first (by the pack's odds, among the rarities this pool has cards for; `luck` points moved from the
 * commonest of them to the rarest), then a design of that rarity.
 */
function rollDesign(rng, pool, odds, luck = 0) {
    const rarities = byRarity(Object.keys(odds).filter((r) => odds[r] > 0 && pool.some((id) => CARDS[id].rarity === r)));
    if (!rarities.length) throw new Error('That pack has nothing to give.');
    const rarity = rarities[rng.weighted(lean(rarities.map((r) => odds[r]), luck))];
    return rng.pick(pool.filter((id) => CARDS[id].rarity === rarity));
}

/**
 * Creatures first, each of a different element while the elements last, then equipment, then blessings,
 * then materials (each design of the rarity as likely as the others).
 * Last, in a few packs, the extra card: it comes on top of what the pack holds.
 */
function rollDesigns(pack, rng, luck = 0) {
    const of = (kind, element) => packPool(pack, kind, element);
    const elements = rng.shuffle(T.elements);
    const out = [];
    // (a pack of any kind, the Lucky Pack: each card's kind by `any`'s weights, then in the same order as the others)
    const kinds = pack.holds.any ? Array.from({ length: pack.holds.any }, () => Object.keys(pack.any)[rng.weighted(Object.values(pack.any))]) : [];
    for (const kind of KINDS) {
        const n = pack.holds.any ? kinds.filter((k) => k === kind).length : pack.holds[kind] || 0;
        for (let i = 0; i < n; i++) {
            out.push(rollDesign(rng, of(kind, kind === 'creature' ? elements[i % elements.length] : null), pack.odds, luck));
        }
    }
    if (pack.extra && rng.next() * 100 < pack.extra.pct + luck) {
        const pool = CARD_IDS.filter((id) => CARDS[id].rarity === pack.extra.rarity && !CARDS[id].wild && !CARDS[id].run);
        if (pool.length) out.push(rng.pick(pool));
    }
    return out;
}

/**
 * @param {string} packId
 * @param {{ seed: number, packNo: number, serials: Record<string, number>, given?: number[], now: number }} ctx
 *   `given` are numbers from the shared count, one per card; without them the save's own counters are used
 * @returns {{ cards: object[], serials: Record<string, number>, pack?: string, bonus?: string }} the new cards and the updated serial
 *   counters (a counter per count: see countOf in js/game/cards.js); a Pack of Packs gives no cards but `pack`;
 *   `bonus`: a pack that came on top (a pack with a `bonus`, the Epic Pack); `up`: the pack it turned into (T.packUpPct),
 *   whose cards these are. `luck`: the opener's Luck points (js/game/luck.js luckPts), 0 for none
 */
export function openPack(packId, { seed, packNo, serials, given = null, now, luck = 0 }) {
    const rng = makeRng(hashSeed(seed, 'pack', packNo));
    // the pack may turn into the one above it as it is opened (T.packUpPct, `luck` points more): a roll of its own, so the rest is as it was
    const next = T.packs[packId]?.up;
    const up = next && T.packs[next] && makeRng(hashSeed(seed, 'pack-up', packNo)).next() * 100 < T.packUpPct + luck ? next : null;
    const pack = packOf(up || packId);
    if (pack.contains === 'pack') return { cards: [], serials: { ...serials }, pack: rng.pick(PACK_OF_PACKS_POOL()) };
    const giver = serialGiver(serials, given);
    const cards = rollDesigns(pack, rng, luck).map((id) => mint(id, rng, 0, now));
    if (pack.mutation) {                                 // every card of such a pack is a variation (luck: the last, rainbow, likelier)
        const kinds = Object.keys(pack.mutation);
        for (const card of cards) if (statKeys(card.id).length) card.m = kinds[rng.weighted(lean(kinds.map((kind) => pack.mutation[kind]), luck))];
    }
    // a pack whose cards come by the handful (`many`, by rarity: the mining packs' ores): how many of each, `x`
    if (pack.many) {
        for (const card of cards) {
            const [lo, hi] = pack.many[CARDS[card.id].rarity] || [1, 1];
            const x = lo + rng.int(hi - lo + 1);
            if (x > 1) card.x = x;
        }
    }
    // numbers last: a variation is numbered in a count of its own
    for (const card of cards) card.n = giver.next(countOf(card.id, card.m));
    return { cards, serials: giver.counters, ...bonusOf(pack, rng), ...(up ? { up } : {}) };
}

/** The pack that may come on top of a pack's cards (its `bonus`: pack id -> in so many of a hundred): { bonus } or nothing. */
function bonusOf(pack, rng) {
    if (!pack.bonus) return {};
    let roll = rng.next() * 100;
    for (const [id, pct] of Object.entries(pack.bonus)) {
        if (roll < pct) return { bonus: id };
        roll -= pct;
    }
    return {};
}

/** The counts that pack's cards will be numbered in, in order, so their numbers can be fetched before it is opened. */
export const packCounts = (packId, { seed, packNo, luck = 0 }) => openPack(packId, { seed, packNo, serials: {}, now: 0, luck }).cards.map((c) => countOf(c.id, c.m));
