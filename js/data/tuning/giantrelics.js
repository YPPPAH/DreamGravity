// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.
// One file a feature, so that features built side by side do not change the same lines.

// The Giant's relics (js/game/giantrelics.js): eight treasure cards (js/data/cards.js, source 'giant') that the
// Moss Giant (js/game/giant.js) drops as it falls, on top of its letter's loot. Held like the Swift Boots: holding one
// is enough for it to work, however many are held (what it gives counts once: js/game/event.js treasureBonuses); the
// spare ones are for trading (the Market, swaps). Each found one is numbered for the whole game and told to everybody,
// as the mine's treasures are.
//
// Who gets one, when the Giant falls (on dice of the save's own seed and the Giant (its day): the same move always gives the same):
// - `top`: the player who dealt the most of that Giant's health (ties: all of them), one fall in `top`;
// - `others`: every other player the Giant pays who dealt `from` of its health or more (0..1), one fall in `others`;
//   less than that, none.
// Which relic: its rarity first, by `pick` (in a hundred), then one of that rarity's relics, each as likely (worked out
// from each relic's card rarity, so a relic moved to another rarity takes that rarity's odds by itself). As it stands:
// each of the four Epics 17.5%, each of the three Heroics 8.3%, the Crown 5%.
//
// `bonus`, what each gives while held (the keys are js/game/event.js treasurePct's: each counted once):
// - giant_tooth, Giantslayer: the holder's creatures deal `slayPct` % more to a foe with more health (max health) than
//   they have (the engine's dealPct when targetMoreHealth: js/game/effects.js);
// - moss_heart, Endure: once a fight, the first of the holder's creatures to be knocked out lives through that blow
//   (any damage, a burn too), left with 1 health (`endure`: the mod of that name, js/game/effects.js damage; once for
//   the squad, not each creature's once, since 0.48.31);
// - earthshaker_club, Aftershock: a foe knocked out by one of the holder's creatures brings rocks down on every other
//   foe, `shockPct` % of that creature's damage each; a foe the rocks knock out brings down more (the effect's `chain`);
// - bramble_beard, Thorns: whoever hits one of the holder's creatures takes `thornPct` % of that creature's damage back
//   (a passive's damage: it sets off no thorns in return, js/game/effects.js strike);
// - war_horn, Battle cry: as every fight starts, the holder's whole squad deals `hornPct` % more for `hornTurns` turns
//   (the status boost), once a fight however many of the squad carry it (the trigger's `once`);
// - quake_drum, Quake: as every fight starts, one foe at random skips its first turn (the status stun), once a fight
//   (`quake`: 1, on);
// - giant_fist: `swings` more swing at the Giant a day (js/game/giant.js swingsOf; the Giant's Toenail till 2026-12-26:
//   the owner asked for a new name and picture, and picked the Fist of four);
// - giants_crown: the Giant's letter pays `giantPayPct` % more coins and Stardust (when the letter is written, if the
//   Crown is held then: js/game/ops.js giantPrize), and a small gold crown floats over the holder's head on every map,
//   for everybody to see (js/game/profile.js profileOf `crown`; js/ui/lobby.js wornLook; js/ui/world.js setCrown).
// The fight ones work in every fight the player's squad fights (js/game/event.js withTreasures: the Farm, the Cave, the
// Deep, the Giant, a Forest buddy...): their names show over the creature as they work, the Moonbloom's way.
//
// (The owner asked for relics in the Giant's pool "with cool abilities", 2026-12-26, and approved the eight as they
// stand here, their names, rarities and what they do, numbers and all: "seems good, the odds are maybe a bit high but
// the skills seem ok". Theirs too, the same day: which relic drops goes by its rarity, "so a epic is more likely to
// drop". Mine: the odds, lowered after "a bit high" to one fall in 2 for the top dealer and one in 6 for the others
// from 8% of its health; the 70/25/5 by rarity; and each relic's worth (js/data/cards.js): the Swift Boots' 5,000
// coins for an Epic, as they are Epic too, and twice that each rarity up.)
//
// (The owner, 2026-12-30: "nerf relics a bit". Mine, the numbers of 0.48.31: the Tooth 25 -> 20 %, the Club 30 -> 20 %,
// the Beard 15 -> 10 %, the Horn 25 -> 20 %, the Crown's pay 100 -> 50 % more, and the Moss Heart once a fight for the
// whole squad instead of once for each creature; the Quake Drum, the Fist and the odds as they were.)
//
// `tradeDays`: a relic that changed hands (a live trade, the post box, the Market) cannot change hands again for so
// many days from when it came (js/game/giantrelics.js tradeableAt; the card keeps when: `traded`), so that one relic's
// bonus is not passed round friends the same day, one after the other (bug hunt 5's multi-7). One found by the player
// itself has none. (The owner's pick, 2026-12-31: Giant relics only, 7 days, with a warning before.)
export const giantRelics = {
    top: 2,
    others: 6,
    from: 0.08,
    pick: { epic: 70, heroic: 25, elite: 5 },
    hornTurns: 2,
    tradeDays: 7,
    bonus: {
        giant_tooth: { slayPct: 20 },
        moss_heart: { endure: 1 },
        earthshaker_club: { shockPct: 20 },
        bramble_beard: { thornPct: 10 },
        war_horn: { hornPct: 20 },
        quake_drum: { quake: 1 },
        giant_fist: { swings: 1 },
        giants_crown: { giantPayPct: 50 },
    },
};
