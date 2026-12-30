// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.
// One file a feature, so that features built side by side do not change the same lines.

// Town projects (the rules: js/game/town.js; the moves: js/game/ops.js townGive and townMarks; the shared counts:
// server/play.js, tools/supabase/schema.sql town_gives). One order a week, the same for everybody, at the Plaza's lot:
// everybody gives into the same counts, and the lot's picture grows as the marks are reached. Each piece given pays its
// giver a little at once; each mark reached pays everybody who gave at least `least` points that week (by letter).
export const town = {
    // what one piece given pays its giver at once: this share (%) of its Market worth (T.market.material: junk 20,
    // uncommon 100, rare 200, epic 1000), so 5, 25, 50, 250 coins
    payPct: 25,
    // a row of the order asks for this much Market worth of its material: 150 junk, 15 uncommon, 4 rare, 2 epic
    rowWorth: { junk: 3000, uncommon: 1500, rare: 800, epic: 2000 },
    // a piece is worth its Market worth / pointWorth points (junk 1, uncommon 5, rare 10, epic 50): the plaque counts
    // points, and a player shares the marks once they gave `least` points in the week (40: about a tenth of a week's
    // order of 415 points, still under half of an even share with four givers; it was 15, the owner's pick 2026-12-25, B19)
    pointWorth: 20,
    least: 40,
    // the marks, at this share (%) of the whole order filled (each row counted by its worth, up to what it asks), and what
    // each pays everybody who gave `least` points; the lot's picture has a stage for each (tools/art/townlot.py)
    marks: [
        { id: 'bronze', name: 'Bronze', at: 25, coins: 1000, packs: { beginner: 1 } },
        { id: 'silver', name: 'Silver', at: 60, coins: 2500, packs: { advanced: 1 } },
        { id: 'gold', name: 'Gold', at: 100, coins: 5000, packs: { epic: 1 }, dust: 25 },
    ],
    top: 5,                         // names on the plaque
    // projects on the board in the town hall at once, once it stands (the owner, 2026-12-30: "3"): those begun first, then
    // the owner's pick (the stats page), then the next in line (js/game/town.js townPosted)
    posted: 3,
    most: 500,                      // pieces of one row given in one go at most
    checkMs: 5 * 60 * 1000,         // a player who gave is looked for marks reached since by others at most this often (server/play.js)
    // The projects, one a week in turn from the week's Monday (js/game/town.js projectOf): what is built (its pictures:
    // tools/art/townlot.py), and its order's rows. A row is a list of materials of one rarity: one of them is asked for each
    // week (picked by the week). Only materials nothing else uses yet (2026-12-24), none the mine (branch mountain) uses, none its smelter makes.
    // Later, once the Mountains are merged (branch mountain): rows of what the smelter makes, such as ['brick'],
    // ['glass'] or ['iron_ingot', 'copper_ingot'] (their rarity sizes the row like any other).
    // A project or a material added later says from which week (a Monday) it is in: `{ id: 'brick', from: '2027-01-04' }`
    // in a row, `from: '2027-01-04'` on a project. Never without one: the week running would be picked anew, and what
    // was given to it would stop counting (the second hunt, 2026-12-25).
    projects: [
        { id: 'townhall', name: 'Town hall', rows: [['bark', 'sapling'], ['plant_fiber', 'grass_tuft'], ['resin', 'pine_cone', 'acorn'], ['silk', 'bird_egg']] },
        { id: 'clocktower', name: 'Clock tower', rows: [['river_mud', 'reed'], ['snail_shell', 'seaweed'], ['sea_glass', 'fish_bone'], ['ammonite', 'coral']] },
        { id: 'garden', name: 'Flower garden', rows: [['thistle', 'grass_tuft'], ['sapling', 'plant_fiber'], ['dye_flowers', 'vine', 'cotton'], ['rare_petals', 'nectar', 'moonleaf']] },
    ],
};
