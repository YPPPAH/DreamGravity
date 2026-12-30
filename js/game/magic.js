// The Plaza's Magic shop (its numbers: js/data/tuning/magic.js; the moves: js/game/ops.js magicDust, magicStar):
// what a creature's next star costs, and what Stardust a spare creature gives.
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { maxLevelOf } from './cards.js';

/** A card's stars: 0 or more (a creature's only). */
export const starsOf = (card) => (Number.isInteger(card?.st) && card.st > 0 ? card.st : 0);

/**
 * What a creature's next star costs: { dust, coins, copy, cap } (`copy`: it also takes a copy of the same creature;
 * `cap`: the level cap it gives), or null for a card that is not a creature.
 */
export function starPrice(card) {
    if (CARDS[card?.id]?.kind !== 'creature') return null;
    const S = T.magic.star, cap = maxLevelOf(card), next = starsOf(card) + 1;
    const dust = Math.ceil((S.first[CARDS[card.id].rarity] ?? S.first.epic) * S.grow ** (next - 1) - 1e-9);
    return {
        dust,
        coins: S.coins + (S.coinsPerDust || 0) * dust,             // (dearer with its Stardust: T.magic.star.coinsPerDust)
        copy: next % S.copyEvery === 0,
        cap: cap + 1,
    };
}

/** The Stardust a spare creature turns into (0: one that is not a creature). */
export function dustOf(card) {
    const def = CARDS[card?.id];
    if (def?.kind !== 'creature') return 0;
    return (T.magic.dust[def.rarity] ?? T.magic.dust.event) * (T.magic.dustMutation[card.m] ?? 1);
}
