// The Market in the Plaza: one market of two kinds.
//
//   The Bazaar, for cards one as good as another (materials and fish: no number shown, nothing rolled): an order
//   book per card. Sell offers (cards held, a price each) and buy orders (coins held, a price each); buying at
//   once takes the cheapest offers, selling at once fills the best orders; an order meets the other side's
//   at once where their prices cross, and the rest waits, filled bit by bit as others come.
//   The Auction House, for numbered cards (creatures, gear, treasures): each card up on its own, for a price to
//   buy it now (a few days), or in an auction (a few hours): bids are held, an outbid player gets theirs back,
//   the highest bid when its time is up wins.
//
// What reaches a player who was not there (coins for what sold, cards for an order filled or an auction won,
// coins of a bid outdone, a card whose time was up) waits on the server and is given the next time they come,
// all at once, with one letter (the marketGot move). The page asks; the server says.
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { coinsOf, uidOf } from './cards.js';
import { awayUids } from './expeditions.js';
import { isStack, heldOf } from './cards.js';
import { hashSeed } from './rng.js';
import { tradeableAt } from './giantrelics.js';

const M = () => T.trade;

/** Whether a card (by its id) is traded at the Bazaar (one as good as another), not the Auction House. */
export const isBazaar = (id) => isStack(id);           // (the fish and materials held as counts)

/** A bid, or what a trade at once at the Bazaar goes to at most or at least: any whole number of coins from 1 to
 *  T.trade.top. */
export const priceOk = (price) => Number.isSafeInteger(price) && price >= 1 && price <= M().top;
/** A price a card may be put up for, or a piece at the Bazaar (a sell offer or a buy order): a whole number of coins
 *  from T.trade.least (2: the owner, 2026-12-25) to T.trade.top. (Its value, js/game/cards.js coinsOf, is only a
 *  guide: the player decides.) */
export const askOk = (price) => priceOk(price) && price >= (M().least ?? 1);
/** How many may be bought or sold in one go at the Bazaar. */
export const qtyOk = (n) => Number.isSafeInteger(n) && n >= 1 && n <= M().bazaar.most;
const feeK = () => Math.round(M().fee * 10000);          // (the fee in ten-thousandths: whole numbers, as the database's)
/** What the Market keeps of a sale of `price` (a card, or one piece at the Bazaar): the fee, rounded down, but at least
 *  1 coin (the user, 2026-12-25: a piece of 2 to 199 coins pays 1 at 1%); a price of 1 (put up before prices started
 *  at 2) pays none, so its seller is never left with nothing. Reckoned in whole numbers, as the database does
 *  (tools/supabase/schema.sql market_fee). */
export const feeOf = (price) => {
    const k = feeK();
    return k > 0 && price > 1 ? Math.max(1, Math.floor((price * k) / 10000)) : 0;
};
/** Whether the fee of a sale of `price` is the least one (1 coin), more than its share would be (a price under 100 at
 *  1%): the page then shows the coin, not the %. */
export const feeIsLeast = (price) => feeOf(price) > Math.floor((price * feeK()) / 10000);
/** What reaches the seller of a sale of `price`: the price less the fee. */
export const afterFee = (price) => price - feeOf(price);
/** The value a card is shown with on the Market: what the game reckons it worth, as a guide to its price. */
export const valueOf = (card) => coinsOf(card);
/** The least next bid in an auction: its starting bid, or the bid so far and a step more (whole numbers only,
 *  as the database reckons it: tools/supabase/schema.sql market_bid). */
export const nextBid = (start, bid) => (bid ? bid + Math.max(1, Math.ceil((bid * M().auction.stepPct) / 100)) : start);
/** How long "for good" is: a card at a price to buy it now with T.trade.days 0 (it ends only when sold or taken back). */
export const FOREVER_MS = 100 * 365 * 86400000;
/** Whether a listing's end is "for good" (nothing to count down). */
export const endless = (ends, now = Date.now()) => ends - now > FOREVER_MS / 2;
/** How long a card is up: an auction for one of T.trade.auction.hours, a price to buy it now T.trade.days (0: for good). */
export const hoursOk = (h) => M().auction.hours.includes(h);
export const upFor = (auction, hours) => (auction ? hours * 3600000 : M().days ? M().days * 86400000 : FOREVER_MS);

/** Why a Giant's relic that came by a trade cannot change hands again yet (js/game/giantrelics.js tradeableAt), at
 *  `now`: null when it can (or it is no such relic). */
export function stillResting(card, now) {
    const left = tradeableAt(card) - now;
    if (!(left > 0)) return null;
    const days = Math.ceil(left / 86400000), hours = Math.ceil(left / 3600000);
    return days > 1 ? `This relic can be traded again in ${days} days.` : hours > 1 ? `This relic can be traded again in ${hours} hours.` : 'This relic can be traded again in an hour.';
}

/** Why a player's card cannot leave for the Market or a friend (null: it can). `teams`: uids in a team. */
export function cantSell(save, uid, teams, now = Date.now()) {
    const card = save.cards[uid];
    if (!card || !CARDS[card.id]) return 'You do not have that card.';
    if (teams.has(uid)) return 'Cards in one of your teams cannot be sold. Take them out first.';
    if (awayUids(save).includes(uid)) return 'That card is out on an expedition.';
    if (card.lock) return 'That card is locked. Unlock it first.';
    return stillResting(card, now);
}
/** Why a card cannot be put up at the Auction House (null: it can). */
export function cantList(save, uid, teams, now = Date.now()) {
    const why = cantSell(save, uid, teams, now);
    if (why) return why;
    if (isBazaar(save.cards[uid].id)) return `${CARDS[save.cards[uid].id].name} is traded at the Bazaar.`;
    if (M().most && (save.trade?.open || []).length >= M().most) return `You can have ${M().most} cards up at once.`;
    return null;
}

/** A listing as the server keeps it, from a card put up: what the board shows of it. */
export function listingOf(card, price) {
    const def = CARDS[card.id];
    return { uid: uidOf(card), id: card.id, kind: def.kind, rarity: def.rarity, price, card };
}

// ---- the post box in the Plaza: gifts and swaps with a friend (T.swap: js/data/tuning/swap.js)
//
// A player lays down cards, fish and materials for a friend (they leave the save at once, held by the server like a
// listing), and may ask for some of the friend's. The friend gets a letter and accepts or declines it. An offer that
// asks nothing is a gift. One side of an offer, as a move sends it: { cards: [uid], stacks: { id: n } }.
//
// A save keeps the ids of the offers it sent and of those it took (`swap.sent`, `swap.took`): the server settles an
// offer by them (server/play.js, tools/supabase/schema.sql swap_settle). An offer counts as sent only once its sender's
// save without those things was written, and as taken only once the taker's save with them was: so nothing is ever
// given twice or lost, whatever request fails on the way.
const SW = () => T.swap;

/** What a save keeps of the post box ({ sent, took, hearts }), made if it has none yet (a save from before it). */
export function swapIn(save) {
    const w = save.swap && typeof save.swap === 'object' ? save.swap : {};
    save.swap = { sent: Array.isArray(w.sent) ? w.sent : [], took: Array.isArray(w.took) ? w.took : [], hearts: Number.isSafeInteger(w.hearts) ? w.hearts : 0 };
    return save.swap;
}
/** The hearts a save has (the first gift of a day between two players gives both one). */
export const heartsOf = (save) => (Number.isSafeInteger(save?.swap?.hearts) ? save.swap.hearts : 0);

/** One side of an offer as a move sends it, checked and copied: { cards: [uid], stacks: { id: n } } (nothing: an empty
 *  side). Throws a message when it is not one. */
export function swapSide(raw) {
    if (raw == null) return { cards: [], stacks: {} };
    if (typeof raw !== 'object' || Array.isArray(raw)) throw new Error('That is not an offer.');
    const cards = raw.cards ?? [];
    if (!Array.isArray(cards) || !cards.every((u) => typeof u === 'string' && u.length > 0 && u.length <= 80)) throw new Error('You do not have that card.');
    if (new Set(cards).size !== cards.length) throw new Error('A card is in the offer twice.');
    if (cards.length > SW().cards) throw new Error(`${SW().cards} cards at most on each side.`);
    const st = raw.stacks ?? {};
    if (!st || typeof st !== 'object' || Array.isArray(st)) throw new Error('That is not an offer.');
    const entries = Object.entries(st);
    if (entries.length > SW().stacks) throw new Error(`${SW().stacks} kinds of fish and materials at most on each side.`);
    for (const [id, n] of entries) {
        if (!Object.hasOwn(CARDS, id) || !isStack(id)) throw new Error('That is not a fish or material.');
        if (!Number.isSafeInteger(n) || n < 1 || n > SW().stackMost) throw new Error(`From 1 to ${SW().stackMost} of one kind.`);
    }
    return { cards: [...cards], stacks: Object.fromEntries(entries) };
}
/** Whether a side holds nothing. */
export const swapEmpty = (side) => !side?.cards?.length && !Object.keys(side?.stacks || {}).length;
/** How many things a side holds (each fish or material one). */
export const swapCount = (side) => (side?.cards?.length || 0) + Object.values(side?.stacks || {}).reduce((a, n) => a + n, 0);

/** Why a side cannot leave a save (null: it can): every card held and free (in no team, not away, not locked, no
 *  Giant's relic come by a trade lately: as for the Market), no fish or material among the cards, every fish and
 *  material held. `teams`: uids in a team. */
export function cantSwap(save, side, teams, now = Date.now()) {
    for (const uid of side.cards) {
        const why = cantSell(save, uid, teams, now);
        if (why) return why;
        if (isStack(save.cards[uid].id)) return 'You do not have that card.';
    }
    for (const [id, n] of Object.entries(side.stacks)) if (heldOf(save, id) < n) return `You have ${heldOf(save, id)} ${CARDS[id].name}.`;
    return null;
}

/** What of a save could go in an offer: its free numbered cards (as cantSwap), and its fish and materials. What a friend
 *  is shown to ask for. `teams`: uids in a team. */
export function swapShelf(save, teams, now = Date.now()) {
    const away = new Set(awayUids(save));
    const cards = Object.values(save.cards || {}).filter((c) => CARDS[c.id] && !isStack(c.id) && !c.lock && !teams.has(uidOf(c)) && !away.has(uidOf(c)) && !(tradeableAt(c) > now));
    const stacks = Object.fromEntries(Object.entries(save.stacks || {}).filter(([id, n]) => Object.hasOwn(CARDS, id) && isStack(id) && n > 0));
    return { cards, stacks };
}

/** A friend's handle, as the page knows them: made from their account's id, never the id itself. */
export const friendHandle = (user) => `${hashSeed('swap', user).toString(36)}${hashSeed(user, 'post').toString(36)}`;
