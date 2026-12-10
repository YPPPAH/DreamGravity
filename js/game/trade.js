// The Market in the Plaza: players put cards up for coins, and buy each other's.
//
// A card put up leaves its player's save and waits on the server (a listing) until it is bought, taken
// back or its time is up. The server does what touches two players: it marks a listing bought, gives the
// card to the buyer (and the cards ledger's owner with it), and pays the seller when they next come (less
// the Market's fee), or gives a card back whose time was up. The page asks; the server says.
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { coinsOf, uidOf } from './cards.js';
import { awayUids } from './expeditions.js';

const M = () => T.trade;

/** The prices a card may be put up for: [least, most], whole coins, from its worth (js/game/cards.js coinsOf). */
export function priceBand(card) {
    const worth = coinsOf(card);
    return [Math.max(1, Math.ceil(worth * M().band[0])), Math.max(1, Math.floor(worth * M().band[1]))];
}
/** What the Market keeps of a sale (rounded up: at least 1 coin). */
export const feeOf = (price) => Math.max(1, Math.ceil(price * M().fee));

/** Why a player's card cannot be put up (null: it can). `teams`: uids in a team; `away`: on an expedition. */
export function cantList(save, uid, teams) {
    const card = save.cards[uid];
    if (!card || !CARDS[card.id]) return 'You do not have that card.';
    if (teams.has(uid)) return 'Cards in one of your teams cannot be sold. Take them out first.';
    if (awayUids(save).includes(uid)) return 'That card is out on an expedition.';
    if ((save.trade?.open || []).length >= M().most) return `You can have ${M().most} cards up at once.`;
    return null;
}

/** A listing as the server keeps it, from a card put up: what the board shows of it. */
export function listingOf(card, price) {
    const def = CARDS[card.id];
    return { uid: uidOf(card), id: card.id, kind: def.kind, rarity: def.rarity, price, card };
}
