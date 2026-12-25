// The Plaza's jeweler (js/ui/jeweler.js; its numbers: js/data/tuning/jeweler.js): what polishing a gem and making a jewel
// take. (The moves: js/game/ops.js jewelPolish, jewelMake.)
import { T } from '../data/tuning.js';
import { payState } from './smithy.js';

/** What polishing `n` of a gem takes: { coins, needs }, or null for no such gem. */
export function polishPrice(id, n = 1) {
    const p = T.jeweler.polish[id];
    return p ? { coins: p.coins * n, needs: { [p.from]: n } } : null;
}

/** What a jewel takes: { coins, needs }, or null for no such jewel. */
export const jewelPrice = (id) => (Object.hasOwn(T.jeweler.jewels, id) ? T.jeweler.jewels[id] : null);

/** How many of a gem a save can polish now (coins and rough gems), at most T.jeweler.polishMost. */
export function polishable(save, id) {
    const p = T.jeweler.polish[id];
    if (!p) return 0;
    let n = 0;
    while (n < T.jeweler.polishMost && payState(save, polishPrice(id, n + 1)).ok) n++;
    return n;
}
