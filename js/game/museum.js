// The museum on the Plaza (its numbers: js/data/tuning/museum.js; its room: js/data/museum.js, tools/art/museum.py).
// One of each find (a fish of the Lake or the River, a stone, a gem) is given for good, and stays in the player's
// museum; each pays Stardust by its rarity, every tenth a bone of the dragon and a pack, a whole wing more
// Stardust. A visitor wants one find a day; visitors leave coins in the box by the door. The first player of
// all to give a find is named in the Hall of Firsts (the server: museum_firsts).
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { MUSEUM_FINDS } from '../data/museum.js';
import { hashSeed, makeRng } from './rng.js';

const HOUR = 60 * 60 * 1000;
/** The wings, in order, and every find that can be given. */
export const WINGS = Object.keys(MUSEUM_FINDS);
export const FINDS = WINGS.flatMap((w) => MUSEUM_FINDS[w]);
const WING_OF = Object.fromEntries(WINGS.flatMap((w) => MUSEUM_FINDS[w].map((id) => [id, w])));
export const wingOf = (id) => WING_OF[id] || null;
export const BONES = T.museum.bones.length;

/** A save's museum with nothing given. `box`: when the coin box was last emptied (0: not yet opened). */
export const newMuseum = () => ({ given: [], wish: '', box: 0 });
/** Whether this find is in the player's museum. */
export const given = (save, id) => save.museum.given.includes(id);
/** The Stardust a find given pays. */
export const findDust = (id) => T.museum.dust[CARDS[id]?.rarity] || 0;
/** The dragon's bones: one for every ten finds. */
export const bonesOf = (save) => Math.min(BONES, Math.floor(save.museum.given.length / T.museum.boneEvery));
/** Whether all of a wing is given. */
export const wingDone = (save, wing) => MUSEUM_FINDS[wing].every((id) => given(save, id));

/** What the visitor wants on a day ('YYYY-MM-DD'): the same find for everybody. */
export function wishOf(dateKey) {
    const pool = FINDS.filter((id) => T.museum.wish.rarities.includes(CARDS[id].rarity));
    return pool[Math.floor(makeRng(hashSeed('museum-wish', dateKey)).next() * pool.length)];
}

/** The coins in the box by the door now: perFind an hour for each find given, since it was last emptied (hours at most). */
export function boxCoins(save, now) {
    const m = save.museum;
    if (!m.box || !m.given.length) return 0;
    const hours = Math.min(T.museum.box.hours, Math.max(0, now - m.box) / HOUR);
    return Math.floor(hours * T.museum.box.perFind * m.given.length);
}
/** How full the box looks, 0..4 (the most it holds: four). */
export function boxLevel(save, now) {
    const most = T.museum.box.hours * T.museum.box.perFind * save.museum.given.length;
    return most ? Math.min(4, Math.ceil((boxCoins(save, now) / most) * 4)) : 0;
}
