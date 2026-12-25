// The Swift Boots (T.items.boots, their numbers: js/data/tuning/boots.js): a relic, kept for good, more than one pair
// to be had (`stack`), one worn.
// - Found in the mine (js/game/mine.js): a chest given way, on any floor, holds them besides its loot, in so many of a
//   hundred, for the player whose hit broke it (as its loot), had or not (rollRelic; a relic that does not stack: only
//   while not had). The roll is
//   the player's own, by their save's seed, the day, the cell and the floor, as the loot's is, so the page tells of the
//   find as the rock breaks and the server gives the same (js/game/ops.js mineHit, at the claim).
// - Worn, the player walks faster on every map (bootsPace; js/ui/world.js asks it each step). They take them off and put
//   them on again in the chest's Items, under Relics: that is their device's (js/ui/boots.js), not the save's.
// Fights and the arena do not change: only walking does.
import { T } from '../data/tuning.js';
import { hashSeed, makeRng } from './rng.js';

/** How much faster a save's player walks: 1 + walkPct / 100 with the boots held and worn (`on`), else 1 (one pair worn,
 *  however many are held). */
export function bootsPace(save, on = true) {
    const def = T.items.boots;
    return on && def?.walkPct > 0 && save?.items?.boots > 0 ? 1 + def.walkPct / 100 : 1;
}

/**
 * The relic a player finds in a rock of the mine given way, besides its loot (a relic's `mine`: { kind: in how many of
 * a hundred }, on every floor; the Swift Boots in a chest), or null. Rolled on dice of its own, by the save's seed, the
 * day, the cell and the floor, as the loot is (js/game/mine.js rollFinds: its rolls are not changed), the same on the
 * page and at the server; a relic that does not stack (`stack`) only while the player does not have it (`items`: their
 * save's).
 */
export function rollRelic(seed, day, cell, kind, floor = 1, items = {}) {
    let rng = null;
    for (const [id, def] of Object.entries(T.items)) {
        const pct = def.relic ? def.mine?.[kind] || 0 : 0;
        if (!(pct > 0)) continue;
        rng ||= makeRng(floor > 1 ? hashSeed(seed, 'mine-relic', day, cell, floor) : hashSeed(seed, 'mine-relic', day, cell));
        if (rng.next() * 100 < pct && (def.stack || !(items?.[id] > 0))) return id;
    }
    return null;
}

/** The relics a kind of rock may hold: [[id, in how many of a hundred]] (the drop tables and the Library's). */
export const relicsIn = (kind) => Object.entries(T.items).filter(([, d]) => d.relic && d.mine?.[kind] > 0).map(([id, d]) => [id, d.mine[kind]]);
