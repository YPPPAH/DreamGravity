// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.

// The Plaza's clothes shop (js/ui/clothes.js): what a hat, cape, top, hairstyle, hair dye, pair of boots or accessory costs, in
// coins. Bought once, worn whenever one likes; only for the eye. (A player near level 20 makes some 5,000 coins a day.) The crown
// is not sold: it is worn by who holds the Sunken Crown treasure (js/data/looks.js HAT_NEEDS); REWARDS are earned.
export const clothes = {
    // one price for each kind (js/data/looks.js kindOf): every hat the same, every cape, every top, every hairstyle, every dye
    prices: { hat: 4000, cape: 6000, top: 3000, hair: 2000, hairc: 1500, boots: 500, face: 3000, neck: 3000, back: 5000 },
    // the stands whose things change each week (Monday, 00:00 UTC), of each kind (js/data/looks.js WEEKLY)
    weekly: { hat: 4, cape: 2, top: 2 },
    season: 12,                                   // the season's stands in the back room: a season with more things takes turns, week by week
    // each day (00:00 UTC) this many things on the stands that the player has not got are cheaper by `off`
    sale: { stands: 3, off: 0.2 },
    // looks kept to put on at once at the shop's mirror: `free` of them, more bought one at a time up to `most`, at `price` each
    outfits: { free: 1, most: 5, price: 5000 },
};
