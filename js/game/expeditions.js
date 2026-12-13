// Expeditions: creatures sent away for a while come back with equipment and blessings.
// Each creature brings back one item of its own element. Pure and seeded, like packs.
import { T, RARITY } from '../data/tuning.js';
import { CARDS, CARD_IDS } from '../data/cards.js';
import { hashSeed, makeRng } from './rng.js';
import { mint, serialGiver, countOf, cardLevel } from './cards.js';

export const tierOf = (id) => T.expedition.tiers.find((t) => t.id === id) || null;

/** When an expedition is back. */
export const returnsAt = (exp) => exp.start + tierOf(exp.tier).ms;

/** Uids of every card that is out on an expedition. */
export const awayUids = (save) => save.expeditions.flatMap((e) => e.cards);

/** A creature's luck on an expedition: points for its rarity (T.expedition.luck) plus its level. */
export const luckOf = (card) => (T.expedition.luck.rarity[CARDS[card.id].rarity] ?? 0) + cardLevel(card);

/** How often a creature of that luck brings back each rarity, on that expedition: [[rarity, share 0..1], ...], the most common first. */
export function oddsOf(tier, luck = 0, element = 'fire') {
    const t = tierOf(tier);
    const common = RARITY.common.order;
    const pool = CARD_IDS.filter((id) => (CARDS[id].kind === 'equipment' || CARDS[id].kind === 'blessing') && CARDS[id].element === element);
    const rarities = [...new Set(pool.map((id) => CARDS[id].rarity))].filter((r) => RARITY[r].weight > 0).sort((a, b) => RARITY[a].order - RARITY[b].order);
    // (rarer than Common: longer expeditions, and luck for each step up)
    const boost = 1 + Math.max(0, luck) / T.expedition.luck.per;
    const weights = rarities.map((r) => {
        const steps = rarities.filter((x) => RARITY[x].order > common && RARITY[x].order <= RARITY[r].order).length;
        return RARITY[r].weight * (RARITY[r].order > common ? t.rarePct / 100 : 1) * boost ** steps;
    });
    const all = weights.reduce((a, b) => a + b, 0);
    return rarities.map((r, i) => [r, weights[i] / all]);
}

/**
 * @param {{ seed: number, no: number, tier: string, elements: string[], luck?: number[], serials: Record<string, number>, now: number }} ctx
 *   `elements` is the element of each creature that went, in order; `luck` each one's luck (luckOf), 0 when not given
 * @returns {{ cards: object[], serials: Record<string, number> }}
 */
export function expeditionLoot({ seed, no, tier, elements, luck = [], serials, given = null, now }) {
    const t = tierOf(tier);
    if (!t) throw new Error(`unknown expedition: ${tier}`);
    const rng = makeRng(hashSeed(seed, 'expedition', no));
    const giver = serialGiver(serials, given);
    const cards = elements.map((element, i) => {
        const kind = rng.next() < 0.5 ? 'equipment' : 'blessing';
        const pool = CARD_IDS.filter((id) => CARDS[id].kind === kind && CARDS[id].element === element);
        // longer expeditions, and a luckier creature, shift the odds towards everything rarer than Common
        const odds = oddsOf(tier, luck[i] || 0, element).filter(([r]) => pool.some((id) => CARDS[id].rarity === r));
        const rarity = odds[rng.weighted(odds.map(([, p]) => p))][0];
        const id = rng.pick(pool.filter((x) => CARDS[x].rarity === rarity));
        return mint(id, rng, giver.next(id), now);
    });
    return { cards, serials: giver.counters };
}

/** The designs that expedition will bring back, in order, so their numbers can be fetched first. */
export const lootCounts = (ctx) => expeditionLoot({ ...ctx, serials: {}, given: null, now: 0 }).cards.map((c) => countOf(c.id, c.m));
