// Opening packs. Pure: the same seed and pack number always give the same cards.
import { T, RARITY } from '../data/tuning.js';
import { CARDS, CARD_IDS } from '../data/cards.js';
import { hashSeed, makeRng } from './rng.js';
import { mint, serialGiver } from './cards.js';

const KINDS = ['creature', 'equipment', 'blessing'];

function packOf(packId) {
    const pack = T.packs[packId];
    if (!pack) throw new Error(`unknown pack: ${packId}`);
    return pack;
}

/** How many cards a pack holds. */
export const packSize = (packId) => KINDS.reduce((sum, kind) => sum + (packOf(packId).holds[kind] || 0), 0);

function rollDesign(rng, pool, rarePct = 100) {
    // rarity first (by weight, among the rarities this pool has cards for), then a design of that rarity
    const rarities = [...new Set(pool.map((id) => CARDS[id].rarity))].filter((r) => RARITY[r].weight > 0);
    const rarity = rarities[rng.weighted(rarities.map((r) => RARITY[r].weight * (RARITY[r].order > RARITY.common.order ? rarePct / 100 : 1)))];
    return rng.pick(pool.filter((id) => CARDS[id].rarity === rarity));
}

/** Creatures first, each of a different element while the elements last, then equipment, then blessings. */
function rollDesigns(pack, rng) {
    const of = (kind, element) => CARD_IDS.filter((id) => CARDS[id].kind === kind && (!element || CARDS[id].element === element));
    const elements = rng.shuffle(T.elements);
    const out = [];
    for (const kind of KINDS) {
        for (let i = 0; i < (pack.holds[kind] || 0); i++) {
            out.push(rollDesign(rng, of(kind, kind === 'creature' ? elements[i % elements.length] : null), pack.rarePct ?? 100));
        }
    }
    return out;
}

/**
 * @param {string} packId
 * @param {{ seed: number, packNo: number, serials: Record<string, number>, given?: number[], now: number }} ctx
 *   `given` are numbers from the shared count, one per card; without them the save's own counters are used
 * @returns {{ cards: object[], serials: Record<string, number> }} the new cards and the updated serial counters
 */
export function openPack(packId, { seed, packNo, serials, given = null, now }) {
    const rng = makeRng(hashSeed(seed, 'pack', packNo));
    const giver = serialGiver(serials, given);
    const cards = rollDesigns(packOf(packId), rng).map((id) => mint(id, rng, giver.next(id), now));
    return { cards, serials: giver.counters };
}

/** The designs that pack will hold, in order, so their numbers can be fetched before it is opened. */
export const packDesigns = (packId, { seed, packNo }) => openPack(packId, { seed, packNo, serials: {}, now: 0 }).cards.map((c) => c.id);
