// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.
// One file a feature, so that features built side by side do not change the same lines.

// The Market in the Plaza (js/game/trade.js): a card is put up for any whole price from `least` to `top` coins, and so
// is a piece at the Bazaar (a sell offer or a buy order) (its value is only shown as a guide), the Market keeps `fee` of
// a sale (1%, rounded down, but at least 1 coin: a piece of 2 to 199 coins pays 1, 200 to 299 pays 2, ...; of each piece
// at the Bazaar; tools/supabase/schema.sql market_fee takes the same. `least` 2 and the 1 coin: the owner's word
// 2026-12-25, B25), a player has at most `most` cards up (0: no limit, for now), each for `days` days (0: till sold or
// taken back). Only players signed in with a confirmed email can sell or buy; `browse` listings are shown at most.
// An auction is up for one of `auction.hours`; a bid is at least `auction.stepPct` % more than the last; one in its
// last `auction.late` gives everyone that long again. At the Bazaar at most `bazaar.most` in one go, and the
// book shows `bazaar.depth` prices each side.
export const trade = { top: 99999999, least: 2, fee: 0.01, most: 0, days: 0, browse: 300, keepGot: 300,
    auction: { hours: [1, 6, 12, 24, 48], stepPct: 10, late: 60000 }, bazaar: { most: 500, depth: 8 } };

// What a card is worth in coins, for the market (js/game/cards.js coinsOf): the same, of its stats AT ITS LEVEL, times
// `coinsPerValue` (a new Common is about a third of a Starter Pack), times `mutationTimes` for a
// golden or rainbow card, times `rarityTimes` for its rarity (so a card is worth about half of what
// getting one from a pack costs: a Superior is ten times as hard to get as an Uncommon, an Epic some 11 Epic Packs), in steps of
// `step`. A material is worth `material` of its tier (20 for any other).
export const market = { coinsPerValue: 0.5, mutationTimes: { gold: 2, rainbow: 4 }, rarityTimes: { uncommon: 2, rare: 3, superior: 8, epic: 35, event: 5 }, step: 5, material: { junk: 20, uncommon: 100, rare: 200, epic: 1000 } };
