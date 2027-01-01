// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.
// One file a feature, so that features built side by side do not change the same lines.

// The Fortune Stone (js/game/fortune.js; the owner's R16-7, approved 2027-01-01 as "R16-7 build"): rule 16, the time
// played paying alike. Each mine floor down a rock takes twice the hits and is 1 harder, but gave the same finds, so the
// deeper floors paid less an hour (Mining 30 at the scrap cart, floors 1 to 4: 33k, 26k, 12k, 5k). The owner's idea: a
// low-chance piece from mining, made into an upgradable relic that multiplies the finds the harder the stone.
// - The Fortune Shard (a material card): breaking a rock of the mine but dirt, a chest or the way down, on any floor,
//   finds one in `shardIn`, for the player whose hit broke it, on dice of its own (as T.mining.rockPack): not made more
//   by the Stone nor by Fortune.
// - The Fortune Stone (an Epic relic, a treasure card as the deep floors' relics are: numbered, tradeable): made at the
//   tool shed from `steps[0]`, and raised there a step at a time, each `steps[k]` taking it to +k+1 (its card's `u`, as an
//   equipment's upgrades at the Forge). One made only by a player who holds none; the best one held is the one raised,
//   and the one that counts (one counts however many are held, as every relic).
// - While held, a rock's cards (its ore, stone, gems and rare finds: dirt's and the chests' as they are; its coins, packs
//   and Mining XP too) come `times` over on the floors it reaches: +1 floor 2, each step one floor deeper; the first
//   floor x1; a floor deeper than it reaches by its deepest step's. A `times` with a fraction: its whole copies of each
//   card, and one more in the fraction of a hundred (the Stone's own dice, the page and the server alike).
// - The Heart of the Mountain's Fortune (T.mining.treasureBonus.mountain_heart) counts on top: 50 of a hundred since
//   R16-7 (20 before).
// (The owner's numbers, R16-7: 1 rock in 250, the steps' shards, ingots and coins, x1.6 / x3.7 / x9.4 for floors 2 to 4
// (option A, measured). Floors 5 and 6 measured by option A's rule, 2027-01-01 (mine: the sighted miner, 2 hours on 3
// fresh days, at the scrap cart): a floor just opened pays 15% under the one above, as floors 2 and 3 did with option A
// (17% and 13%), until the pickaxe after it. Mining 40, Adamantite Pickaxe, floor 4 x9.4 61.7k an hour, floor 5 x11.7
// 52.5k; Mining 50, Orichalcum Pickaxe, floor 5 93.2k, floor 6 x28.6 79.4k.)
export const fortune = {
    shardIn: 250,
    steps: [
        { needs: { fortune_shard: 5, iron_ingot: 5 }, coins: 5000, times: 1.6 },          // make it: +1, floor 2
        { needs: { fortune_shard: 10, silver_ingot: 5 }, coins: 15000, times: 3.7 },      // +2, floor 3
        { needs: { fortune_shard: 15, cobalt_ingot: 5 }, coins: 40000, times: 9.4 },      // +3, floor 4
        { needs: { fortune_shard: 25, platinum_ingot: 5 }, coins: 80000, times: 11.7 },   // +4, floor 5
        { needs: { fortune_shard: 35, orichalcum_ingot: 5 }, coins: 150000, times: 28.6 }, // +5, floor 6
    ],
};
