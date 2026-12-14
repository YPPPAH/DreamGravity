// The Plaza's blacksmith (js/ui/smithy.js; its numbers: js/data/tuning/smithy.js): what its racks hold on a day, what a piece
// costs, and what rolling an equipment's stats again costs. (The moves: js/game/ops.js smithBuy, smithReroll; the anvil's
// upgrades are the Forge's, ops.js upgrade.)
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { hashSeed, makeRng } from './rng.js';
import { heldOf } from './cards.js';
import { dayKey } from './pets.js';

/** Every equipment of a rarity the racks sell, in id order. */
const sold = (rarity) => Object.values(CARDS).filter((c) => c.kind === 'equipment' && c.rarity === rarity).map((c) => c.id).sort();

/** The racks on the day of `now`: equipment ids, the commonest first (T.smithy.mix), the same for everyone all day. */
export function stockOf(now) {
    const rng = makeRng(hashSeed('smithy', dayKey(now)));
    return Object.entries(T.smithy.mix).flatMap(([rarity, n]) => rng.shuffle(sold(rarity)).slice(0, n));
}

/** What a piece costs: { coins, needs: { id: n } }, or null for one the racks never hold. */
export const smithPrice = (id) => (CARDS[id]?.kind === 'equipment' ? T.smithy.price[CARDS[id].rarity] || null : null);

/** What rolling a card's stats again costs: { coins, needs }, or null for a card that is not equipment. */
export function rerollPrice(card) {
    const def = CARDS[card?.id];
    if (def?.kind !== 'equipment') return null;
    const R = T.smithy.reroll;
    return { coins: R.coins[def.rarity] ?? R.coins.event, needs: R.needs[def.rarity] ?? R.needs.event };
}

/** What smelting an equipment of a rarity may give: [{ tier, pct, ids }], the commonest tier first. */
export function smeltOdds(rarity) {
    const S = T.smithy.smelt, odds = S.odds[rarity] ?? S.odds.event;
    return Object.entries(odds).map(([tier, pct]) => ({ tier, pct, ids: S.pool[tier] }));
}

/** The heat game for an equipment of a rarity: { zonePct, sweepMs, rounds }. */
export function heatOf(rarity) {
    const S = T.smithy.smelt;
    return { zonePct: S.zonePct[rarity] ?? S.zonePct.event, sweepMs: S.sweepMs[rarity] ?? S.sweepMs.event, rounds: S.rounds };
}

/** The materials one smelt gives (ids, one per material: T.smithy.smelt.base and one a hit), drawn with `rng`. */
export function rollSmelt(rng, rarity, hits) {
    const odds = smeltOdds(rarity);
    return Array.from({ length: T.smithy.smelt.base + hits }, () => rng.pick(odds[rng.weighted(odds.map((o) => o.pct))].ids));
}

/** Whether a save has what a price takes: { ok, coins: { need, have }, needs: [{ id, need, have }] }. */
export function payState(save, price) {
    const needs = Object.entries(price.needs).map(([id, need]) => ({ id, need, have: heldOf(save, id) }));
    return { ok: save.coins >= price.coins && needs.every((n) => n.have >= n.need), coins: { need: price.coins, have: save.coins }, needs };
}
