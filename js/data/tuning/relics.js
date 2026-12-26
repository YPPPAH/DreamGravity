// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.
// One file a feature, so that features built side by side do not change the same lines.

// The deep floors' relics (js/game/relics.js): treasure cards found in the chests of the floors below the second, two
// a floor, kept and working while held, as the Swift Boots (js/game/boots.js): a relic counts once however many are
// held, the spare ones are for trading (the Market, swaps). Numbered for the whole game and keeping who found it, as
// the mine's treasures are, and told to everybody.
// `chest`: in how many of a hundred chests broken on a floor one of its two relics lies (each as likely), for the
// player whose hit breaks it, had or not, on dice of their own (by the save's seed, the day, the cell and the floor:
// the page tells of it at the break, the server gives the same). The Swift Boots' 7 a hundred come besides.
// `tipCut`: the Diamond Tip's pace on rock past the pickaxe's own reach: a swing counts a `tipCut`th.
// `list`: each relic's floor and what it gives while held (js/game/event.js treasureBonuses adds them to the
// treasures', so a % is summed with any other of its key):
//   fortunePct  in how many of a hundred rocks broken the cards come twice (one roll with the Heart of the Mountain's
//               Fortune and the Lucky Brew's: a rock's cards twice at most)
//   oreSee      ore within so many cells of the player shows through the rock (the page's: js/ui/mine.js)
//   swingPct    % more a swing counts on the rock (the server counts it so too)
//   tipHard     rock up to so many harder than the pickaxe can be dug, at a `tipCut`th of the pace (swings only:
//               dynamite, the Blasting Charge and the Drill break any rock already)
//   gateMap     today's way down marked on every floor (the page's)
//   orderPct    % more coins for each order of the board
//   chestSee    chests, and the player's own treasures, within so many cells show through the rock (the page's)
//   geodePct    in how many of a hundred rocks broken a Geode lies besides the finds
// (The owner's list, 2026-12-26: the relics, their floors, rarities and what each does, and the names "Prospector's
// Pan" and "Guild Seal". The chances, the cells, `tipCut` and the 2 of geodePct (1 rock in 50) are mine: about the
// boots' 7 a hundred, a little rarer for the Heroic ones further down.)
export const relics = {
    chest: { 3: 6, 4: 6, 5: 4, 6: 4 },
    tipCut: 4,
    list: {
        prospectors_pan: { floor: 3, bonus: { fortunePct: 5 } },
        miners_helmet: { floor: 3, bonus: { oreSee: 4 } },
        titan_gloves: { floor: 4, bonus: { swingPct: 25 } },
        diamond_tip: { floor: 4, bonus: { tipHard: 2 } },
        deep_map: { floor: 5, bonus: { gateMap: 1 } },
        guild_seal: { floor: 5, bonus: { orderPct: 25 } },
        void_lens: { floor: 6, bonus: { chestSee: 12 } },
        geode_charm: { floor: 6, bonus: { geodePct: 2 } },
    },
};
