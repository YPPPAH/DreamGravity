// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.
// One file a feature, so that features built side by side do not change the same lines.

// The Fortune Stone (js/game/fortune.js; the owner's R16-7, approved 2027-01-01 as "R16-7 build"): rule 16, the time
// played paying alike. Each mine floor down a rock takes twice the hits and is 1 harder, but gave the same finds, so the
// deeper floors paid less an hour (Mining 30 at the scrap cart, floors 1 to 4: 33k, 26k, 12k, 5k). The owner's idea: a
// low-chance piece from mining, made into an upgradable relic that multiplies the finds the harder the stone.
// - The Fortune Shard (a material card): breaking a rock of the mine but dirt, a chest or the way down finds one in
//   `shardIn[floor - 1]` (the last for a floor past them), for the player whose hit broke it, on dice of its own (as
//   T.mining.rockPack): not made more by the Stone nor by Fortune. Likelier each floor down, as a deeper rock takes longer
//   to break, so that every floor gives about as many an hour as the first (5 to 9 at Mining 20 to 50); the owner's
//   R16-10, 2027-01-01 ("R16-10 build"; my numbers, measured): till then 1 in 250 on every floor, so a deep floor gave
//   1 or 2 an hour and raising the Stone meant going back up to floor 1.
// - The Fortune Stone (an Epic relic, a treasure card as the deep floors' relics are: numbered, tradeable): made at the
//   tool shed from `steps[0]`, and raised there a step at a time, each `steps[k]` taking it to +k+1 (its card's `u`, as an
//   equipment's upgrades at the Forge). One made only by a player who holds none; the best one held is the one raised,
//   and the one that counts (one counts however many are held, as every relic).
// - While held, a rock's cards (its ore, stone, gems and rare finds: dirt's and the chests' as they are; its coins, packs
//   and Mining XP too) come `times` over on the floors it reaches: +1 floor 2, each step one floor deeper; the first
//   floor x1; a floor deeper than it reaches by its deepest step's. With a pickaxe of `byPick`, its own `times` a step
//   instead: the harder the rock is for the pickaxe, the more the Stone finds (the owner's R16-9, 2027-01-01, "R16-9
//   build", from their "the harder the stone"; my numbers, measured as below): the Adamantite and Orichalcum Pickaxes
//   break rock so much faster that with the steps' own the best hour went to 62k at Mining 40 and 93k at Mining 50 (1.9x
//   and 2.7x fishing); with theirs 45k (floors 2 to 4) and 51k (floor 6, the best at Mining 50, so that +5 pays).
//   A `times` with a fraction: its whole copies of each card, and one more in the fraction of a hundred (the Stone's own
//   dice, the page and the server alike).
// - The Heart of the Mountain's Fortune (T.mining.treasureBonus.mountain_heart) counts on top: 50 of a hundred since
//   R16-7 (20 before).
// - The top steps' shards (+4 50, +5 80: 25 and 35 till R16-10 made them come faster): the owner, 2027-01-01, "maybe
//   the highest tiers of the fortune stone need more shards to be fair" (the numbers mine): about 7 and 11 hours of
//   mining at R16-10's pace, as the Stormcaller's and Leviathan Rod's parts take of fishing (the top rods).
// (The owner's numbers, R16-7: 1 rock in 250, the steps' shards, ingots and coins, x1.6 / x3.7 / x9.4 for floors 2 to 4
// (option A, measured). Floors 5 and 6 measured by option A's rule, 2027-01-01 (mine: the sighted miner, 2 hours on 3
// fresh days, at the scrap cart): a floor just opened pays 15% under the one above, as floors 2 and 3 did with option A
// (17% and 13%), until the pickaxe after it. Mining 40, Adamantite Pickaxe, floor 4 x9.4 61.7k an hour, floor 5 x11.7
// 52.5k; Mining 50, Orichalcum Pickaxe, floor 5 93.2k, floor 6 x28.6 79.4k.)
export const fortune = {
    shardIn: [250, 150, 90, 50, 30, 12],                  // floors 1 to 6
    // (measured, the sighted miner at the scrap cart, 2027-01-01: Mining 40, Adamantite, floors 2 / 3 / 4 / 5 44.8k /
    // 44.4k / 44.8k / 38.1k; Mining 50, Orichalcum, floors 2 to 6 45.9k / 48.3k / 47.5k / 48.8k / 51.4k; an Adamantite
    // Pickaxe on floor 6 with the steps' x28.6: 28.6k)
    byPick: {
        adamantite: [1.6, 3.3, 6.8, 8.5, 28.6],
        orichalcum: [1.2, 3.0, 6.0, 6.1, 18.5],
    },
    steps: [
        { needs: { fortune_shard: 5, iron_ingot: 5 }, coins: 5000, times: 1.6 },          // make it: +1, floor 2
        { needs: { fortune_shard: 10, silver_ingot: 5 }, coins: 15000, times: 3.7 },      // +2, floor 3
        { needs: { fortune_shard: 15, cobalt_ingot: 5 }, coins: 40000, times: 9.4 },      // +3, floor 4
        { needs: { fortune_shard: 50, platinum_ingot: 5 }, coins: 80000, times: 11.7 },   // +4, floor 5
        { needs: { fortune_shard: 80, orichalcum_ingot: 5 }, coins: 150000, times: 28.6 }, // +5, floor 6
    ],
};
