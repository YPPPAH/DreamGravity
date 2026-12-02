// Opening packs. Pure: the same seed and pack number always give the same cards.
import { T, RARITY } from '../data/tuning.js';
import { CARDS, CARD_IDS } from '../data/cards.js';
import { hashSeed, makeRng } from './rng.js';
import { mint } from './cards.js';

/** Card designs a pack can hold. */
export function poolOf(packId) {
    const pack = T.packs[packId];
    if (!pack) throw new Error(`unknown pack: ${packId}`);
    return CARD_IDS.filter((id) => !pack.element || CARDS[id].element === pack.element);
}

function rollDesign(rng, pool) {
    // rarity first (by weight, among the rarities this pool has cards for), then a design of that rarity
    const rarities = [...new Set(pool.map((id) => CARDS[id].rarity))].filter((r) => RARITY[r].weight > 0);
    const rarity = rarities[rng.weighted(rarities.map((r) => RARITY[r].weight))];
    return rng.pick(pool.filter((id) => CARDS[id].rarity === rarity));
}

/** The starter pack always makes a playable squad: three creatures of different elements, one equipment, one blessing. */
function starterDesigns(rng) {
    const elements = rng.shuffle(T.elements).slice(0, 3);
    const of = (kind, element) => CARD_IDS.filter((id) => CARDS[id].kind === kind && (!element || CARDS[id].element === element));
    return [...elements.map((el) => rng.pick(of('creature', el))), rng.pick(of('equipment')), rng.pick(of('blessing'))];
}

/**
 * @param {string} packId
 * @param {{ seed: number, packNo: number, serials: Record<string, number>, now: number }} ctx
 * @returns {{ cards: object[], serials: Record<string, number> }} the new cards and the updated serial counters
 */
export function openPack(packId, { seed, packNo, serials, now }) {
    const pack = T.packs[packId];
    if (!pack) throw new Error(`unknown pack: ${packId}`);
    const rng = makeRng(hashSeed(seed, 'pack', packNo));
    const pool = poolOf(packId);
    const designs = packId === 'starter' ? starterDesigns(rng) : Array.from({ length: pack.size }, () => rollDesign(rng, pool));
    const next = { ...serials };
    const cards = designs.map((id) => {
        next[id] = (next[id] || 0) + 1;
        return mint(id, rng, next[id], now);
    });
    return { cards, serials: next };
}
