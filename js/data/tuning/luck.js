// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.

// The Luck level (js/game/luck.js; owner's picks 2026-12-24: +0.01 a level, no cap, 100 + 10 a level, the casino
// counts with at most 500 a day and +1 point at most there, a Lucky Pack every level and a Pack of Packs every 10th).
// Every gamble gives Luck XP; the level is worked out from it (never stored), like the player's own level.
//   xpBase, xpStep   XP from level L to L + 1: xpBase + xpStep x (L - 1): 100, 110, 120...
//   pts              each level reached past the first adds this many points (in a hundred) on the good side of every
//                    chance: a pack's rarest tier (taken from its commonest), an upgrade's success, a perfect regrind,
//                    a casino win (there `casinoMost` at most, so the house keeps its share)
//   xp               what each gamble gives (mine: a pack opened, an upgrade tried, a regrind, a merchant's mystery
//                    pack, a geode cracked)
//   casino           1 XP for every `chipsPerXp` chips bet, at most `dayMost` a day (UTC: counted from the day's bets)
//   prize            every level reached: `pack`; every `every`th level also `big`
export const luck = {
    xpBase: 100,
    xpStep: 10,
    pts: 0.01,
    xp: { pack: 1, upgrade: 3, reroll: 2, mystery: 2, geode: 1 },
    casino: { chipsPerXp: 10, dayMost: 500, most: 1 },
    prize: { pack: 'lucky', every: 10, big: 'pack_of_packs' },
};

// The Lucky Pack, given only by Luck levels: 3 cards of any kind (each a creature, an equipment or a blessing, by
// `any`'s weights), a bit better than an Advanced Pack (uncommon 60, rare 30, superior 10). Equipment and blessings
// have no Superior or Epic: theirs is Uncommon or Rare, by the same weights. `given: 'luck'`: no shop, merchant,
// Pack of Packs or leaderboard prize has it. Creatures 4 in 6 (the owner's pick 2026-12-25, B24; 2 in 4 before): worth
// about 690 coins and 15 Stardust a pack, the Advanced Pack 655 and 19.
export const luckyPack = {
    name: 'Lucky Pack', price: null, given: 'luck', holds: { any: 3 }, any: { creature: 4, equipment: 1, blessing: 1 },
    odds: { uncommon: 50, rare: 35, superior: 13, epic: 2 },
};
