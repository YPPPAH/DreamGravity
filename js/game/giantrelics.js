// The Giant's relics (their numbers and who chose them: js/data/tuning/giantrelics.js): eight treasure cards
// (js/data/cards.js, source 'giant') the Moss Giant (js/game/giant.js) drops as it falls, on top of its letter's
// loot. Held like the Swift Boots (js/game/boots.js): holding one is enough for it to work, however many are held (what
// it gives counts once: js/game/event.js treasureBonuses, treasurePct); the spare ones are for trading.
//
// - Dropped: when the Giant falls, the server makes the 'giantPrize' move for each player who hit it (server/play.js
//   giantSettle), saying whether that player dealt the most of its health (`top`: ties, all of them). A relic comes in one
//   fall of T.giantRelics.top for the top dealer, one of `others` for every other player paid with `from` of its health or
//   more (rollRelic), on dice of the save's own seed and the Giant (its day), so the same move always gives the same. Which: its
//   rarity first (T.giantRelics.pick), then one of that rarity's relics, each as likely (pickOdds). The server numbers
//   it for the whole game before it makes the move (js/game/ops.js mintPlan), the move keeps it, made, in the letter with
//   the rest of the loot (js/game/ops.js giantPrize), and the letter gives it when it is claimed (claimLetter). Found, it
//   is told to everybody as the mine's treasures are (public.treasure_finds, by the server).
// - Held: the fight ones as passives on every creature of the player's squad, in every fight it fights (relicPassives,
//   put on by js/game/event.js withTreasures); the Fist a swing more a day at the Giant (js/game/giant.js swingsOf);
//   the Crown twice the coins and Stardust of the Giant's letter (giantPay) and a small gold crown over the holder's head
//   on every map (js/game/profile.js profileOf `crown`).
// - Traded: one that came from another player (a live trade or the post box: js/game/ops.js swapAccept, marketGot; the
//   Market: tradeBuy, marketGot) keeps when (`traded`, arrived), and cannot change hands again for T.giantRelics.tradeDays
//   (tradeableAt: js/game/trade.js cantSell, swapShelf), so that its bonus is not passed round the same day.
import { T } from '../data/tuning.js';
import { CARDS, CARD_IDS } from '../data/cards.js';
import { hashSeed, makeRng } from './rng.js';

const R = () => T.giantRelics;

/** The relics, in the order of the cards (js/data/cards.js). */
export const GIANT_RELICS = CARD_IDS.filter((id) => CARDS[id].kind === 'treasure' && CARDS[id].source === 'giant');
/** The Giant's Crown: the one drawn over its holder's head. */
export const CROWN = 'giants_crown';
/** Whether a card (by its id) is one of the Giant's relics. */
export const isGiantRelic = (id) => GIANT_RELICS.includes(id);

/** How long a Giant's relic that changed hands is held before it can change hands again (ms). */
export const tradeRestMs = () => Math.max(0, R().tradeDays || 0) * 86400000;
/** When a card can change hands again (ms): a Giant's relic that came by a trade, its `traded` and tradeRestMs; 0 for
 *  any other card, and for a relic the player found itself (no `traded`). */
export function tradeableAt(card) {
    return isGiantRelic(card?.id) && Number.isSafeInteger(card.traded) && card.traded > 0 ? card.traded + tradeRestMs() : 0;
}
/** Whether a card cannot change hands at `now`: a Giant's relic that came by a trade less than tradeRestMs ago. */
export const resting = (card, now) => tradeableAt(card) > now;
/** A card as it comes from another player, at `now`: a Giant's relic keeps when (`traded`; a copy, the card given is
 *  left as it is), any other card as it is. */
export function arrived(card, now) {
    return card && isGiantRelic(card.id) && Number.isSafeInteger(now) && now > 0 ? { ...card, traded: now } : card;
}

// (whether a save's cards hold a relic, by id: asked at every fight and every step's look, so worked out once for each
// save's cards, which a move never changes in place: js/game/ops.js applyOp works on a copy)
const heldIds = new WeakMap();
/** Whether a save holds the card `id` (any number of them). */
export function holds(save, id) {
    const cards = save?.cards;
    if (!cards || typeof cards !== 'object') return false;
    let ids = heldIds.get(cards);
    if (!ids) {
        ids = new Set(Object.values(cards).map((c) => c?.id));
        heldIds.set(cards, ids);
    }
    return ids.has(id);
}

/**
 * The chance of each relic, when one drops: { id: share of a drop (0..1) }. Its rarity's share of T.giantRelics.pick,
 * split evenly among the relics of that rarity (a rarity with none gives its share to those there are).
 */
export function pickOdds() {
    const there = Object.entries(R().pick).filter(([r, w]) => w > 0 && GIANT_RELICS.some((id) => CARDS[id].rarity === r));
    const all = there.reduce((a, [, w]) => a + w, 0);
    const out = {};
    for (const [r, w] of there) {
        const of = GIANT_RELICS.filter((id) => CARDS[id].rarity === r);
        for (const id of of) out[id] = w / all / of.length;
    }
    return out;
}

/** How likely a relic is in a fall (0..1) for a player who took `share` of the Giant's health (0..1), `top`: the most of
 *  anybody (ties too). Only a player the Giant pays (T.giant.minShare) gets one. */
export function relicChance(share, top) {
    if (!(share >= T.giant.minShare) || !GIANT_RELICS.length) return 0;
    if (top) return R().top > 0 ? 1 / R().top : 0;
    return share >= R().from && R().others > 0 ? 1 / R().others : 0;
}

/**
 * The relic a fall of the Giant gives a player (its card's id), or null: in relicChance of the falls, then one of them
 * by pickOdds. On dice of the save's seed and the Giant (its day): the same for the same move, wherever it is made.
 */
export function rollRelic(seed, week, share, top) {
    const chance = relicChance(share, top);
    if (!(chance > 0)) return null;
    const rng = makeRng(hashSeed(seed, 'giant-relic', week));
    if (rng.next() >= chance) return null;
    const odds = Object.entries(pickOdds());
    let roll = rng.next();
    for (const [id, p] of odds) {
        if (roll < p) return id;
        roll -= p;
    }
    return odds.at(-1)?.[0] || null;
}

/** What the relics a save holds give of `key` (T.giantRelics.bonus): each relic held counted once, however many of it. */
export const relicSum = (save, key) => GIANT_RELICS.reduce((a, id) => a + (holds(save, id) ? R().bonus[id]?.[key] || 0 : 0), 0);

/** The coins and Stardust of the Giant's letter for a save: `giantPayPct` % more of each with the Crown held. */
export function giantPay(save, loot) {
    const pct = relicSum(save, 'giantPayPct');
    return pct > 0 ? { ...loot, coins: Math.round(loot.coins * (100 + pct) / 100), dust: Math.round(loot.dust * (100 + pct) / 100) } : loot;
}

/**
 * The fight relics a save holds, as passives for each creature of its squad (js/game/event.js withTreasures), each named
 * as its relic is, so that its name shows over the creature as it works: [] when it holds none. (Built from the engine's
 * blocks, js/game/effects.js: `told` shows a dealPct's name as it counts, `endure` keeps a creature up at 1 health once a
 * fight (`once`: the first of its holder's creatures only, `of`), `chain` lets a passive's knockout set the same passive off again, `once` makes a trigger work once a fight for
 * its side however many of the side's creatures carry it.)
 */
export function relicPassives(save) {
    const n = (key) => relicSum(save, key);
    const name = (id) => CARDS[id]?.name || id;
    const out = [];
    if (n('slayPct') > 0) out.push({ name: name('giant_tooth'), mods: [{ mod: 'dealPct', pct: n('slayPct'), when: 'targetMoreHealth', told: true }] });
    // (`of`: whose squad: once a fight for each holder's creatures, not once for a whole side, where a Forest boss party
    // puts every member's creatures: bug hunt 5, G3. A hash, not the save's seed: other players see a party's units)
    if (n('endure') > 0) out.push({ name: name('moss_heart'), mods: [{ mod: 'endure', once: true, of: hashSeed('moss', save.seed >>> 0, save.createdAt || 0) % 1e9 }] });
    if (n('shockPct') > 0) out.push({ name: name('earthshaker_club'), triggers: [{ on: 'kill', effects: [{ op: 'damage', to: 'allEnemies', pct: n('shockPct'), chain: true }] }] });
    if (n('thornPct') > 0) out.push({ name: name('bramble_beard'), triggers: [{ on: 'damaged', effects: [{ op: 'damage', to: 'attacker', pct: n('thornPct') }] }] });
    if (n('hornPct') > 0) out.push({ name: name('war_horn'), triggers: [{ on: 'battleStart', once: true, effects: [{ op: 'status', to: 'allAllies', id: 'boost', turns: R().hornTurns || 2, power: n('hornPct') }] }] });
    if (n('quake') > 0) out.push({ name: name('quake_drum'), triggers: [{ on: 'battleStart', once: true, effects: [{ op: 'status', to: 'randomEnemy', id: 'stun', turns: 1 }] }] });
    return out;
}
