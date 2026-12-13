// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.

// The Plaza's clothes shop (js/ui/clothes.js): what each hat, cape, top and hairstyle costs, in coins. Bought once, worn whenever
// one likes; only for the eye. (A player near level 20 makes some 5,000 coins a day: the first ones are for the
// first days, the crown is for showing off, and only for who holds the Sunken Crown: js/data/looks.js HAT_NEEDS.) What there is, and its name: js/data/looks.js.
export const clothes = {
    prices: {
        beanie: 800, cap: 1200, straw: 1500, flowers: 3000, cowboy: 4000, tophat: 8000, wizard: 15000, viking: 20000, crown: 50000,
        striped: 2500, leafy: 4000, trimmed: 6000, starry: 12000, flame: 20000, royal: 30000,
        breton: 2000, sailor: 3500, tux: 10000,
        pony: 2000, spiky: 2000, curly: 2000, buns: 2000, braids: 2000, pigtails: 2000, topknot: 2000, afro: 2000, mohawk: 2000,         // (every hairstyle the same)
    },
};
