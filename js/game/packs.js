// Opening packs. Pure: the same seed and pack number always give the same cards.
import { T } from '../data/tuning.js';
import { CARDS, CARD_IDS } from '../data/cards.js';
import { hashSeed, makeRng } from './rng.js';
import { mint, serialGiver, countOf, statKeys } from './cards.js';

const KINDS = ['creature', 'equipment', 'blessing', 'material'];      // (in this order: a pack's rolls come out the same as before materials)

function packOf(packId) {
    const pack = T.packs[packId];
    if (!pack) throw new Error(`unknown pack: ${packId}`);
    return pack;
}

/** Every pack of cards (all but the Pack of Packs, `contains: 'pack'`). */
export const PACKS_IN_PACK = () => Object.keys(T.packs).filter((id) => !T.packs[id].contains);
/** What a Pack of Packs can hold: every pack of creatures, each as likely (no materials pack: the user's wish, 2026-12-10). */
export const PACK_OF_PACKS_POOL = () => PACKS_IN_PACK().filter((id) => T.packs[id].holds.creature);

/** How many cards a pack holds (its extra card, when there is one, comes on top). */
export const packSize = (packId) => KINDS.reduce((sum, kind) => sum + (packOf(packId).holds[kind] || 0), 0);

/**
 * A pack's odds as they are today, the most common rarity first: [[rarity, percent], ...], the percents
 * adding up to 100. A rarity the pack names that none of its cards has yet is left out.
 */
export function packOdds(packId) {
    const pack = packOf(packId);
    const held = CARD_IDS.filter((id) => pack.holds[CARDS[id].kind] > 0);
    const live = Object.keys(pack.odds).filter((r) => pack.odds[r] > 0 && held.some((id) => CARDS[id].rarity === r));
    const total = live.reduce((sum, r) => sum + pack.odds[r], 0);
    return live.map((r) => [r, pack.odds[r] * 100 / total]);
}

/** The rarity first (by the pack's odds, among the rarities this pool has cards for), then a design of that rarity. */
function rollDesign(rng, pool, odds) {
    const rarities = Object.keys(odds).filter((r) => odds[r] > 0 && pool.some((id) => CARDS[id].rarity === r));
    if (!rarities.length) throw new Error('That pack has nothing to give.');
    const rarity = rarities[rng.weighted(rarities.map((r) => odds[r]))];
    return rng.pick(pool.filter((id) => CARDS[id].rarity === rarity));
}

/**
 * Creatures first, each of a different element while the elements last, then equipment, then blessings,
 * then materials (each design of the rarity as likely as the others).
 * Last, in a few packs, the extra card: it comes on top of what the pack holds.
 */
function rollDesigns(pack, rng) {
    // (what is found in the world only, `wild`, is in a pack only when the pack says so: the Advanced Materials Pack)
    // (nor the fish run's creatures, `run`: only it gives them)
    const of = (kind, element) => CARD_IDS.filter((id) => CARDS[id].kind === kind && (pack.wild || !CARDS[id].wild) && !CARDS[id].run && !CARDS[id].made && (!element || CARDS[id].element === element));
    const elements = rng.shuffle(T.elements);
    const out = [];
    for (const kind of KINDS) {
        for (let i = 0; i < (pack.holds[kind] || 0); i++) {
            out.push(rollDesign(rng, of(kind, kind === 'creature' ? elements[i % elements.length] : null), pack.odds));
        }
    }
    if (pack.extra && rng.next() * 100 < pack.extra.pct) {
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
 *   whose cards these are
 */
export function openPack(packId, { seed, packNo, serials, given = null, now }) {
    const rng = makeRng(hashSeed(seed, 'pack', packNo));
    // the pack may turn into the one above it as it is opened (T.packUpPct): a roll of its own, so the rest is as it was
    const next = T.packs[packId]?.up;
    const up = next && T.packs[next] && makeRng(hashSeed(seed, 'pack-up', packNo)).next() * 100 < T.packUpPct ? next : null;
    const pack = packOf(up || packId);
    if (pack.contains === 'pack') return { cards: [], serials: { ...serials }, pack: rng.pick(PACK_OF_PACKS_POOL()) };
    const giver = serialGiver(serials, given);
    const cards = rollDesigns(pack, rng).map((id) => mint(id, rng, 0, now));
    if (pack.mutation) {                                 // every card of such a pack is a variation
        const kinds = Object.keys(pack.mutation);
        for (const card of cards) if (statKeys(card.id).length) card.m = kinds[rng.weighted(kinds.map((kind) => pack.mutation[kind]))];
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
export const packCounts = (packId, { seed, packNo }) => openPack(packId, { seed, packNo, serials: {}, now: 0 }).cards.map((c) => countOf(c.id, c.m));
