// Expeditions: creatures sent away for a while come back with equipment and blessings.
// Each creature brings back one item of its own element. Pure and seeded, like packs.
import { T, RARITY } from '../data/tuning.js';
import { CARDS, CARD_IDS } from '../data/cards.js';
import { hashSeed, makeRng } from './rng.js';
import { mint, serialGiver, countOf } from './cards.js';

export const tierOf = (id) => T.expedition.tiers.find((t) => t.id === id) || null;

/** When an expedition is back. */
export const returnsAt = (exp) => exp.start + tierOf(exp.tier).ms;

/** Uids of every card that is out on an expedition. */
export const awayUids = (save) => save.expeditions.flatMap((e) => e.cards);

/**
 * @param {{ seed: number, no: number, tier: string, elements: string[], serials: Record<string, number>, now: number }} ctx
 *   `elements` is the element of each creature that went, in order
 * @returns {{ cards: object[], serials: Record<string, number> }}
 */
export function expeditionLoot({ seed, no, tier, elements, serials, given = null, now }) {
    const t = tierOf(tier);
    if (!t) throw new Error(`unknown expedition: ${tier}`);
    const rng = makeRng(hashSeed(seed, 'expedition', no));
    const common = RARITY.common.order;
    const giver = serialGiver(serials, given);
    const cards = elements.map((element) => {
        const kind = rng.next() < 0.5 ? 'equipment' : 'blessing';
        const pool = CARD_IDS.filter((id) => CARDS[id].kind === kind && CARDS[id].element === element);
        // longer expeditions shift the odds towards everything rarer than Common
        const rarities = [...new Set(pool.map((id) => CARDS[id].rarity))].filter((r) => RARITY[r].weight > 0);
        const weights = rarities.map((r) => RARITY[r].weight * (RARITY[r].order > common ? t.rarePct / 100 : 1));
        const rarity = rarities[rng.weighted(weights)];
        const id = rng.pick(pool.filter((x) => CARDS[x].rarity === rarity));
        return mint(id, rng, giver.next(id), now);
    });
    return { cards, serials: giver.counters };
}

/** The designs that expedition will bring back, in order, so their numbers can be fetched first. */
export const lootCounts = (ctx) => expeditionLoot({ ...ctx, serials: {}, given: null, now: 0 }).cards.map((c) => countOf(c.id, c.m));
