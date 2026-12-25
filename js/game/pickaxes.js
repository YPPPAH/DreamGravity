// Pickaxes (the numbers: T.pickaxes; the move: js/game/ops.js pickMake; the window: the tool shed's second rack,
// js/ui/screens/mountains.js; in the mine: js/ui/mine.js):
// - everybody has the Wooden Pickaxe; each better one is made at the tool shed from the one before it (it goes into
//   the new one), at a Mining level, of cards and coins. The save keeps only the best one: `mining.pick`;
// - the one held is used by itself: each swing counts its `power` on the rock. The swings' pace does not change (the
//   server takes no more swings than T.mining.hitMs allows: js/game/mine.js hitsAllowed), only what one counts;
// - the rock counts in quarter hits (js/game/mine.js UNIT): a swing counts power x UNIT of them, always a whole number
//   (a Copper Pickaxe's 1.25 hits are 5). A support beside the rock counts it twice over, as before. Nothing is rounded
//   and no dice are thrown: the page and the server count the same swing alike (swingHits), so a rock the page shows
//   giving way is the one the server breaks.
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { UNIT, miningInfo } from './mine.js';
import { hitTimes } from './minework.js';
import { heldOf } from './cards.js';

const P = () => T.pickaxes.tiers;
/** Every pickaxe, the Wooden one first, each made from the one before it. */
export const PICK_IDS = Object.keys(T.pickaxes.tiers);
/** The pickaxe a save holds, the one it digs with: { id, name, rarity, power, level, coins, needs }. */
export function pickOf(save) {
    const id = typeof save?.mining?.pick === 'string' && Object.hasOwn(P(), save.mining.pick) ? save.mining.pick : PICK_IDS[0];
    return { id, ...P()[id] };
}
/** What a swing of a pickaxe counts on the rock, in quarter hits (a whole number: its power is in quarters). */
export const pickUnits = (id) => Math.round(P()[id].power * UNIT);
/** What one of a save's swings counts on a cell, in quarter hits: its pickaxe's, more beside a support (`things`: what is
 *  put down in the day's mine, js/game/minework.js; `g`: the floor's grid, the first floor's unless said: js/game/mine.js
 *  geoOf). The same on every floor: a floor's rock takes more (hpOf), not a swing less. */
export const swingHits = (save, things, cell, g) => pickUnits(pickOf(save).id) * hitTimes(things, cell, g);
/** The pickaxe a pickaxe is made from (null: the Wooden one, made from none). */
export const pickBefore = (id) => (PICK_IDS.indexOf(id) > 0 ? PICK_IDS[PICK_IDS.indexOf(id) - 1] : null);
/** What making a pickaxe takes besides the one before it: { coins, needs }, or null for none the tool shed makes. */
export function pickPrice(id) {
    if (typeof id !== 'string' || !Object.hasOwn(P(), id) || !pickBefore(id)) return null;
    return { coins: P()[id].coins || 0, needs: { ...(P()[id].needs || {}) } };
}
/** Whether a save has a pickaxe: the one it uses, or one that went into it. */
export const pickHeld = (save, id) => PICK_IDS.indexOf(id) >= 0 && PICK_IDS.indexOf(id) <= PICK_IDS.indexOf(pickOf(save).id);
/** Whether a save's Mining level is high enough to make a pickaxe. */
export const pickLevelOk = (save, id) => miningInfo(save?.mining?.xp).level >= (P()[id]?.level ?? Infinity);

/** Why a pickaxe cannot be made now, in words ('' : it can). */
export function pickWhy(save, id) {
    const price = pickPrice(id);
    if (!price) return 'The tool shed makes no such pickaxe.';
    const p = P()[id];
    if (pickHeld(save, id)) return `You have the ${p.name} or a better one.`;
    const before = pickBefore(id);
    if (pickOf(save).id !== before) return `It is made from the ${P()[before].name}.`;
    if (!pickLevelOk(save, id)) return `${p.name}: Mining level ${p.level} first.`;
    const short = Object.entries(price.needs).filter(([k, n]) => heldOf(save, k) < n);
    if (short.length) return `It takes ${short.map(([k, n]) => `${n - heldOf(save, k)} more ${CARDS[k].name}`).join(' and ')}.`;
    if ((save.coins || 0) < price.coins) return `You need ${price.coins - (save.coins || 0)} more coins.`;
    return '';
}
