// The mine's treasures (their numbers: js/data/tuning/mining.js treasureIn, treasureBonus; the owner's design,
// 2026-12-25): any rock broken in the mine, of any kind, on any floor, holds one in T.mining.treasureIn, for the player
// whose hit breaks it, besides the rock's finds, on dice of their own (by the save's seed, the day, the cell and the
// floor, as rollFinds and rollBoots: the page tells it at the break and the server's move gives the same). Each is
// as likely. A treasure found is numbered for the whole game and keeps who found it (js/game/ops.js mineHit, the numbers
// from the server: server/play.js), and is told to everybody as those fished up and shaken out are. The Swift Boots of a
// chest (js/game/boots.js: a treasure card, not one of these) are taken, numbered and told with them (claimTreasures).
// What holding one gives, for good:
// - the Heart of the Mountain, Fortune: a rock the holder breaks gives its cards once more in `fortunePct` of a hundred
//   (one more of each card it drops; its coins and packs as they are), on dice of their own (withFortune);
// - the Dragon Fossil, `mineXpPct` % more Mining XP (fossilXp): a rock's, a glowing vein's and an order's.
import { T } from '../data/tuning.js';
import { CARDS, CARD_IDS } from '../data/cards.js';
import { makeRng, hashSeed } from './rng.js';
import { mineLayout, isRock, isFloor, gotKey } from './mine.js';
import { rollBoots } from './boots.js';
import { rollRelic } from './relics.js';

/** The mine's treasures (cards of source 'mine'), each as likely. */
export const MINE_TREASURES = CARD_IDS.filter((id) => CARDS[id].kind === 'treasure' && CARDS[id].source === 'mine');

/** The dice of a rock broken for `what`: by the save's seed, the day, the cell and the floor (the first floor's without
 *  it, as rollFinds' and rollBoots'). */
const diceOf = (what, seed, day, cell, floor = 1) => makeRng(floor > 1 ? hashSeed(seed, what, day, cell, floor) : hashSeed(seed, what, day, cell));

/** The treasure a rock broken holds for this save (its card's id), or null: one rock in T.mining.treasureIn. */
export function rollTreasure(seed, day, cell, floor = 1) {
    if (!MINE_TREASURES.length) return null;
    const rng = diceOf('mine-treasure', seed, day, cell, floor);
    return rng.next() * T.mining.treasureIn < 1 ? rng.pick(MINE_TREASURES) : null;
}

/** Whether Fortune gives this rock's cards once more (`pct`: in how many of a hundred, the Heart's when it is held; 0:
 *  never). */
export const fortuneOn = (seed, day, cell, floor, pct) => pct > 0 && diceOf('mine-fortune', seed, day, cell, floor).next() * 100 < pct;

/** A rock's finds (rollFinds) with Fortune's: its cards twice over when its dice say so, its coins and packs as they are. */
export function withFortune(r, seed, day, cell, floor, pct) {
    return r.cards.length && fortuneOn(seed, day, cell, floor, pct) ? { ...r, cards: [...r.cards, ...r.cards] } : r;
}

/** Mining XP with the Dragon Fossil's `pct` % more: what is short of a whole XP comes on the dice of `key` (so that, all
 *  told, it is `pct` % more, small rocks too), the page and the server alike. */
export function fossilXp(xp, pct, seed, ...key) {
    if (!(pct > 0) || !(xp > 0)) return xp;
    const more = (xp * pct) / 100, whole = Math.floor(more);
    return xp + whole + (makeRng(hashSeed(seed, 'mine-xp', ...key)).next() < more - whole ? 1 : 0);
}
/** A rock's Mining XP (xpOf) for a holder of the Dragon Fossil: its own dice, by the day, the cell and the floor. */
export const rockXp = (xp, pct, seed, day, cell, floor = 1) => fossilXp(xp, pct, seed, day, cell, ...(floor > 1 ? [floor] : []));

/**
 * The treasures a mineHit move's claims hold (`op.claims` from the server, as the move reads them: only the cells this
 * save has not taken yet, only those its hit broke), in order: [{ id, day, cell, floor }], a rock's treasure, then a
 * chest's Swift Boots (js/game/boots.js rollBoots), then a chest's relic of the deep floors (js/game/relics.js
 * rollRelic). The move numbers them in this order (js/game/ops.js mintPlan).
 */
export function claimTreasures(save, op) {
    const out = [], seen = new Set();
    for (const c of Array.isArray(op.claims) ? op.claims : []) {
        const [day, cell, n, broke, at = 1] = Array.isArray(c) ? c : [];
        if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isInteger(cell) || !Number.isInteger(n) || !isFloor(at)) continue;
        const kind = mineLayout(day, at).kinds[cell];
        if (!isRock(kind)) continue;
        const key = gotKey(day, at), at2 = `${key}#${cell}`;
        if (seen.has(at2) || save.mining?.got?.[key]?.includes(cell)) continue;
        seen.add(at2);
        if (!broke || kind === 'gate') continue;                  // (the way down: a ladder, nothing in it)
        const id = rollTreasure(save.seed, day, cell, at);
        if (id) out.push({ id, day, cell, floor: at });
        const boots = rollBoots(save.seed, day, cell, kind, at);
        if (boots) out.push({ id: boots, day, cell, floor: at });
        const relic = rollRelic(save.seed, day, cell, kind, at);
        if (relic) out.push({ id: relic, day, cell, floor: at });
    }
    return out;
}
