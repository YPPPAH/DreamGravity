// The deep floors' relics (their numbers: js/data/tuning/relics.js; the cards: js/data/cards.js): treasure cards of the
// chests of the floors below the second, two a floor, held like the Swift Boots (js/game/boots.js): what one gives
// counts once however many are held (js/game/event.js treasureBonuses), the spare ones are for trading.
// - Found (rollRelic): a chest given way on its floor holds one of the floor's two in T.relics.chest[floor] of a hundred,
//   besides its loot and the boots, for the player whose hit broke it, on dice of their own (by the save's seed, the
//   day, the cell and the floor, as the loot's: the page tells of it at the break, the server gives the same: the move
//   takes it with the rock's treasures, js/game/minetreasure.js claimTreasures, numbered by the server).
// - Held: the Prospector's Pan adds to Fortune (js/game/mineitems.js fortuneAt), the Titan Gloves and the Diamond Tip
//   change a swing (js/game/pickaxes.js swingHits), the Guild Seal an order's coins (js/game/minework.js boardOrders),
//   the Geode Charm puts a Geode in a rock now and then (withCharm); the Miner's Helmet, the Deep Map and the Void Lens
//   show things in the mine (the page's: js/ui/mine.js).
import { T } from '../data/tuning.js';
import { hashSeed, makeRng } from './rng.js';
import { BOOTS } from './boots.js';
import { treasurePct } from './event.js';

/** The relics, by their card's id, the third floor's first. */
export const RELICS = Object.keys(T.relics.list);
/** Whether a card is one of the mine's relics: the Swift Boots, or one of the deep floors'. */
export const isRelic = (id) => id === BOOTS || Object.hasOwn(T.relics.list, id);
/** The relics a floor's chests hold. */
export const relicsOf = (floor) => RELICS.filter((id) => T.relics.list[id].floor === floor);
/** In how many of a hundred chests of a floor a relic lies (0: none there). */
export const relicIn = (floor) => T.relics.chest[floor] || 0;

/** The relic in a rock of the mine given way (its card's id), or null: a chest of a floor with relics, in relicIn(floor) of
 *  a hundred (the boosted chest beside the way down: twice that), one of the floor's as likely as the other. */
export function rollRelic(seed, day, cell, kind, floor = 1) {
    const pct = kind === 'chest' ? relicIn(floor) : kind === 'bigchest' ? relicIn(floor) * 2 : 0;     // (the boosted chest: twice. Mine)
    const ids = relicsOf(floor);
    if (!(pct > 0) || !ids.length) return null;
    const rng = makeRng(hashSeed(seed, 'mine-relic2', day, cell, floor));
    return rng.next() * 100 < pct ? rng.pick(ids) : null;
}

/** Whether the Geode Charm (held) puts a Geode in a rock this save broke: on dice of their own. (`pct`: the charm's as it
 *  was before the move, js/game/ops.js mineHit: a charm out of a chest of the same move counts from the next: bug hunt 5) */
export function charmOn(save, day, cell, floor, now, pct = treasurePct(save, 'geodePct', now)) {
    return pct > 0 && makeRng(hashSeed(save.seed, 'mine-geode', day, cell, floor)).next() * 100 < pct;
}
/** A rock's finds with the Geode Charm's: a Geode more when its dice say so (after Fortune: never twice). */
export const withCharm = (r, save, day, cell, floor, now, pct) => (charmOn(save, day, cell, floor, now, pct) ? { ...r, cards: [...r.cards, 'geode'] } : r);
