// The Swift Boots (their numbers: js/data/tuning/boots.js): a treasure card (js/data/cards.js swift_boots), numbered
// for the whole game and keeping who found it, as the mine's treasures; one pair worn, the spare pairs to trade.
// - Found in the mine (js/game/mine.js): a chest given way, on any floor, holds a pair besides its loot, in so many of a
//   hundred, for the player whose hit broke it (as its loot), had or not (rollBoots). The roll is the player's own, by
//   their save's seed, the day, the cell and the floor, as the loot's is, so the page tells of the find as the rock
//   breaks and the server gives the same: the move takes the pair with the rock's treasures (js/game/minetreasure.js
//   claimTreasures; numbered by the server, server/play.js, and told to everybody).
// - Held, one pair is worn: the player walks faster on every map (bootsPace; js/ui/world.js asks it each step), however
//   many pairs they hold, as a treasure counts once (js/game/event.js treasureBonuses). They take them off and put them
//   on again in the chest's Items, under Treasures: that is their device's (js/ui/boots.js), not the save's.
// Fights and the arena do not change: only walking does.
// (Until 2026-12-25 they were an item, T.items.boots, counted: js/game/save.js gives the pairs of such a save as cards.)
import { T } from '../data/tuning.js';
import { hashSeed, makeRng } from './rng.js';

/** The card's id. */
export const BOOTS = 'swift_boots';

// (whether a save's cards hold a pair: asked at every step of a walk, so worked out once for each save's cards, which
// a move never changes in place: js/game/ops.js applyOp works on a copy)
const held = new WeakMap();
/** Whether a save holds a pair of the Swift Boots (any number of them). */
export function holdsBoots(save) {
    const cards = save?.cards;
    if (!cards || typeof cards !== 'object') return false;
    let has = held.get(cards);
    if (has === undefined) {
        has = Object.values(cards).some((c) => c?.id === BOOTS);
        held.set(cards, has);
    }
    return has;
}

/** How much faster a save's player walks: 1 + walkPct / 100 with a pair held and worn (`on`), else 1 (one pair worn,
 *  however many are held). */
export function bootsPace(save, on = true) {
    return on && T.boots?.walkPct > 0 && holdsBoots(save) ? 1 + T.boots.walkPct / 100 : 1;
}

/** In how many of a hundred rocks of a kind given way a pair lies (T.boots.mine; a chest's), 0 for the others. */
export const bootsIn = (kind) => T.boots?.mine?.[kind] || 0;

/**
 * The Swift Boots in a rock of the mine given way, besides its loot (BOOTS), or null: in bootsIn(kind) of a hundred,
 * on every floor, had or not. Rolled on dice of their own, by the save's seed, the day, the cell and the floor, as the
 * loot is (js/game/mine.js rollFinds: its rolls are not changed), the same on the page and at the server. (The dice the
 * boots had as an item, rollRelic's: the same chests hold them.)
 */
export function rollBoots(seed, day, cell, kind, floor = 1) {
    const pct = bootsIn(kind);
    if (!(pct > 0)) return null;
    const rng = makeRng(floor > 1 ? hashSeed(seed, 'mine-relic', day, cell, floor) : hashSeed(seed, 'mine-relic', day, cell));
    return rng.next() * 100 < pct ? BOOTS : null;
}
