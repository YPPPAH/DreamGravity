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
import { isStack } from './cards.js';

const M = () => T.trade;

/** Whether a card (by its id) is traded at the Bazaar (one as good as another), not the Auction House. */
export const isBazaar = (id) => isStack(id);           // (the fish and materials held as counts)

/** A price a card may be put up for, or a bid, or a price each at the Bazaar: any whole number of coins from 1
 *  to T.trade.top. (Its value, js/game/cards.js coinsOf, is only a guide: the player decides.) */
export const priceOk = (price) => Number.isSafeInteger(price) && price >= 1 && price <= M().top;
/** How many may be bought or sold in one go at the Bazaar. */
export const qtyOk = (n) => Number.isSafeInteger(n) && n >= 1 && n <= M().bazaar.most;
/** What the Market keeps of a sale (rounded up when there is a fee; none for now). */
export const feeOf = (price) => (M().fee > 0 ? Math.max(1, Math.ceil(price * M().fee)) : 0);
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

/** Why a player's card cannot leave for the Market (null: it can). `teams`: uids in a team. */
export function cantSell(save, uid, teams) {
    const card = save.cards[uid];
    if (!card || !CARDS[card.id]) return 'You do not have that card.';
    if (teams.has(uid)) return 'Cards in one of your teams cannot be sold. Take them out first.';
    if (awayUids(save).includes(uid)) return 'That card is out on an expedition.';
    if (card.lock) return 'That card is locked. Unlock it first.';
    return null;
}
/** Why a card cannot be put up at the Auction House (null: it can). */
export function cantList(save, uid, teams) {
    const why = cantSell(save, uid, teams);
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
