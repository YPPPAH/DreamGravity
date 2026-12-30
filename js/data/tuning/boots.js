// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.
// One file a feature, so that features built side by side do not change the same lines.

// The Swift Boots (js/game/boots.js): a treasure card (js/data/cards.js swift_boots), found in the mine's chests. One
// pair is worn: held, the player walks `walkPct` % faster on every map (js/ui/world.js), however many pairs they hold
// (as any treasure, it counts once: js/game/event.js treasureBonuses); the spare pairs are for trading (the Market,
// swaps). They take them off and put them on again in the chest's Items, under Treasures (kept on their device:
// js/ui/boots.js).
// `mine`: in how many of a hundred rocks of a kind (T.mining.hp) a pair lies, on every floor, besides that rock's loot
// (T.mining.loot), for the player whose hit breaks it, had or not; numbered by the server as the mine's treasures are,
// and told to everybody.
// (The owner asked for boots from the mine's chests that walk a bit faster, 2026-12-25. The name, the rarity, 25% and
// 10 chests of a hundred are mine. The 10: about a week's finds for a player who mines most days. A day's first floor
// hides 14-20 caves, 45% of them with a chest: 7.9 chests on average (2-14), half of them past halfway in; the second
// floor about 13. A player digging the first floor alone (simulated over 30 days, with the hardness) finds 1 to 2 in
// half an hour with the Wooden Pickaxe, 1.2 to 3.3 with the Copper one, 1.4 to 4.8 in an hour, by how much they go
// looking; the second floor, 0.5 to 2 in half an hour with the Iron one. About 2 a day, 5 days a week: 10 chests a
// week, so 1 in 10 (half the players have them within 7 chests, nine in ten within 22).)
// (Later the same day the owner asked for them "a bit harder to drop": 7 chests of a hundred is mine, the first pair
// within 10 chests for half the players, 32 for nine in ten. Then: "swift boots do not stack dupes are just to trade":
// a card since, the pairs counted as cards; its worth, 5,000 coins (js/data/cards.js), is mine.)
export const boots = { walkPct: 25, mine: { chest: 7, bigchest: 14 } };      // (the boosted chest's twice a chest's: mine, 2026-12-30)
