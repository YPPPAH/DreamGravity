// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.

// The Plaza's clothes shop (js/ui/clothes.js): what a hat, cape, top, hairstyle or hair dye costs, in coins. Bought once,
// worn whenever one likes; only for the eye. (A player near level 20 makes some 5,000 coins a day.) The crown is not sold:
// it is worn by who holds the Sunken Crown treasure (js/data/looks.js HAT_NEEDS).
export const clothes = {
    // one price for each kind (js/data/looks.js kindOf): every hat the same, every cape, every top, every hairstyle, every dye
    prices: { hat: 4000, cape: 6000, top: 3000, hair: 2000, hairc: 1500 },
};
