// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.
// One file a feature, so that features built side by side do not change the same lines.

// The Swift Boots (js/game/boots.js): a relic among the things in T.items (kept for good, never used up), found in the
// mine's chests. `stack`: found again and again, each pair counted (x2, x3 in the chest), one pair worn at a time. Worn, the player walks `walkPct` % faster on every map (js/ui/world.js); they take them
// off and put them on again in the chest's Items, under Relics (kept on their device: js/ui/boots.js).
// `mine`: in how many of a hundred rocks of a kind (T.mining.hp) one lies, on every floor, besides that rock's loot
// (T.mining.loot), for the player whose hit breaks it, had or not (`stack`).
// (The owner asked for boots from the mine's chests that walk a bit faster, 2026-12-25. The name, the rarity, 25% and
// 10 chests of a hundred are mine. The 10: about a week's finds for a player who mines most days. A day's first floor
// hides 14-20 caves, 45% of them with a chest: 7.9 chests on average (2-14), half of them past halfway in; the second
// floor about 13. A player digging the first floor alone (simulated over 30 days, with the hardness) finds 1 to 2 in
// half an hour with the Wooden Pickaxe, 1.2 to 3.3 with the Copper one, 1.4 to 4.8 in an hour, by how much they go
// looking; the second floor, 0.5 to 2 in half an hour with the Iron one. About 2 a day, 5 days a week: 10 chests a
// week, so 1 in 10 (half the players have them within 7 chests, nine in ten within 22).)
// (Later the same day the owner asked for them "a bit harder to drop", more than one pair to be had, one worn: 7 chests
// of a hundred is mine, the first pair within 10 chests for half the players, 32 for nine in ten.)
export const boots = { name: 'Swift Boots', rarity: 'epic', relic: true, stack: true, walkPct: 25, mine: { chest: 7 } };
