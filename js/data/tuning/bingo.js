// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.
// One file a feature, so that features built side by side do not change the same lines.

// The town hall's bingo (js/game/bingo.js), once the town hall is built (js/game/townbuilt.js): a card of 4 x 4 squares a
// week, the same for everybody, each a task of `tasks` (16 of them, drawn by the week). A square is done by a player who
// does its task `goal` times in that week (what they did before the week does not count); the first of everybody to do
// it puts their face on it. Every line of four squares done (4 rows, 4 columns, 2 diagonals) pays `line` to each player
// who did at least one square of the week (a line full before they did theirs too), and the whole card `card` on top.
//   checkMs   how often the server looks again, while the week runs, for lines others filled (by letter then)
//   tasks     id: { name, goal, pic }: `pic` the picture of the square, 48 x 36: a card's (assets/art), or one drawn of
//             what the game already draws (assets/bingo: tools/art/bingotiles.py);
//             what it counts is the code's (js/game/bingo.js COUNTS). One added later is given `from: '<Monday>'`,
//             the first week it may be drawn, so that the cards of weeks before stay as they were.
export const bingo = {
    checkMs: 5 * 60 * 1000,
    line: { coins: 500, packs: { beginner: 1 } },
    card: { coins: 2500, packs: { epic: 1 }, dust: 25 },
    tasks: {
        fish: { name: 'Catch fish', goal: 15, pic: 'assets/art/perch.png' },
        forest: { name: 'Win Forest fights', goal: 8, pic: 'assets/art/wild_boar.png' },
        packs: { name: 'Open packs', goal: 5, pic: 'assets/bingo/packs.png' },
        shake: { name: 'Shake trees, bushes and stones', goal: 10, pic: 'assets/art/pine_cone.png' },
        cave: { name: 'Fight in the Cave', goal: 10, pic: 'assets/art/dusk_bat.png' },
        town: { name: 'Give points to the town project', goal: 15, pic: 'assets/bingo/town.png' },
        upgrade: { name: 'Upgrade cards', goal: 3, pic: 'assets/art/volcano_hammer.png' },
        craft: { name: 'Craft at the Forge', goal: 2, pic: 'assets/art/stone_helm.png' },
        dust: { name: 'Turn creatures into Stardust', goal: 5, pic: 'assets/art/fairy_dust.png' },
        trips: { name: 'Send expeditions', goal: 3, pic: 'assets/art/gear-compass.png' },
        found: { name: 'Find a card new to your Index', goal: 1, pic: 'assets/bingo/found.png' },
        geode: { name: 'Crack geodes', goal: 2, pic: 'assets/art/geode.png' },
        chips: { name: 'Bet chips at the casino', goal: 200, pic: 'assets/bingo/chips.png' },
        deep: { name: 'Clear stages of the Deep', goal: 5, pic: 'assets/art/abyss_kraken.png' },
        bottle: { name: 'Open bottles at the River', goal: 2, pic: 'assets/art/gear-map_piece.png' },
        dig: { name: 'Dig up a treasure map', goal: 1, pic: 'assets/art/gear-treasure_map.png' },
        dry: { name: 'Dry wood in the shed', goal: 3, pic: 'assets/art/wood_log.png' },
        dam: { name: 'Tap the beaver dam', goal: 2, pic: 'assets/art/beaver_tooth.png' },
        merchant: { name: 'Trade with a merchant', goal: 1, pic: 'assets/bingo/merchant.png' },
        museum: { name: 'Give to the Museum', goal: 1, pic: 'assets/art/ancient_coin.png' },
    },
};
