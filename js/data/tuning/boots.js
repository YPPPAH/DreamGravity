// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.
// One file a feature, so that features built side by side do not change the same lines.

// The Swift Boots (js/game/boots.js): a relic among the things in T.items (kept for good, one at most, never used up),
// found in the mine's chests. Worn, the player walks `walkPct` % faster on every map (js/ui/world.js); they take them
// off and put them on again in the chest's Items, under Relics (kept on their device: js/ui/boots.js).
// `mine`: in how many of a hundred rocks of a kind (T.mining.hp) one lies, besides that rock's loot (T.mining.loot),
// only while the player does not have them: once they do, chests give their loot alone.
// (The owner asked for boots from the mine's chests that walk a bit faster, 2026-12-25. The name, the rarity, 25% and
// 10 chests of a hundred are mine. The 10: about a week's finds for a player who mines most days. A day's mine hides
// 14-20 caves, 45% of them with a chest: 7.8 chests on average (2-14), half of them past halfway in. A player digging
// the day's mine alone at the swings' pace (0.55 s) finds 1 to 2.6 of them in half an hour and 2 to 4.7 in an hour, by
// how much they go looking (simulated over 40 days with the Wooden Pickaxe); friends digging the same mine share them.
// About 2 a day, 5 days a week: 10 chests a week, so 1 in 10.)
export const boots = { name: 'Swift Boots', rarity: 'epic', relic: true, walkPct: 25, mine: { chest: 10 } };
