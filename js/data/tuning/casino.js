// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.
// One file a feature, so that features built side by side do not change the same lines.

// The casino (js/game/casino.js), in the Plaza. Its games are played with chips: the cashier sells
// them at `chipCoins` coins each, as many as the player likes ("buy in"), and buys them back at the
// same price, at most `cashCap` chips a day (UTC) ("cash out"). Every game gives back a little less than is bet, over many rounds (the
// tests work out how much): the casino takes coins out of the game, it never makes them. The server
// decides every result with luck of its own, which the page cannot know beforehand.
//   flip     coin flip: `bet` [least, most]; a win pays `pays` times the bet (rounded down); after a
//            win the pot can be flipped again, `most` flips in all
//   slots    three reels alike: each symbol's `weight`; `three` pays when all three show it (an
//            element: `element`), `stars` by how many stars show, `pair` when the first two reels show
//            the same element. A pull pays its best line, times the bet.
//   shell    the gem is under one of three cups: the right one pays `pays` times the bet (rounded down)
//   wheel    a spin costs `cost` chips, and one a day is free for a player with a confirmed email.
//            `slices`: the wheel, in order round it, each as likely: chips, or a pack.
export const casino = {
    chipCoins: 10,
    cashCap: 1000,
    // the leaderboard upstairs (only players signed in with a confirmed email are on it): each day's
    // first three on each tab when the day changes (midnight UTC) get chips and a pack (the fishing
    // leaderboard's packs: T.fishing.board.prizes)
    board: {
        top: 20,
        prizes: [{ chips: 500, packs: { mutated_epic: 1 } }, { chips: 250, packs: { mutated_advanced: 1 } }, { chips: 100, packs: { epic: 1 } }],
    },
    // the bar upstairs: a drink for chips, just for fun: the player holds it (all see it) for `ms`,
    // bubbles rising from it and a hiccup now and then
    bar: {
        ms: 10 * 60 * 1000,
        drinks: {
            punch: { name: 'Ember Punch', chips: 5 },
            fizz: { name: 'Tide Fizz', chips: 10 },
            mojito: { name: 'Moss Mojito', chips: 15 },
            cream: { name: 'Cloud Cream', chips: 25 },
        },
    },
    flip: { bet: [2, 200], pays: 1.95, most: 5 },
    slots: {
        bet: [1, 100],
        weight: { star: 1, pack: 3, fish: 4, fire: 6, water: 6, earth: 6, air: 6 },
        three: { star: 250, pack: 50, fish: 25 }, element: 10,
        stars: [0, 2, 15, 250],
        pair: 3,
    },
    shell: { bet: [1, 200], pays: 2.85 },
    // upstairs: bigger bets, games that take a choice
    roulette: { bet: [5, 200], spots: 20 },                                 // one zero, as for real: every bet 97.3%; a spin's chips on at most 20 places
    twentyOne: { bet: [5, 200], win: 2, natural: 2.2, stands: 17 },          // the best play gets back 96.6%
    hilo: { bet: [5, 200], keep: 0.95, most: 5, cap: 20 },                   // each right guess pays its chance less 5%
    dice: { bet: [5, 200], beat: 2.15, doubles: 5.5 },                       // 95.4% and 91.7%
    duel: { bet: [5, 200], pays: 1.9 },                                      // an even chance: 95%
    wheel: {
        times: [1, 2, 5],              // a spin bet once, twice or five times over: its cost and its prize alike
        cost: 50,
        slices: [
            { chips: 10 }, { pack: 'materials' }, { chips: 25 }, { chips: 10 }, { pack: 'materials_advanced' }, { chips: 10 },
            { chips: 250 }, { chips: 10 }, { pack: 'materials' }, { chips: 25 }, { chips: 10 }, { chips: 100 },
            { chips: 10 }, { pack: 'materials' }, { chips: 25 }, { pack: 'mutated_advanced' }, { chips: 10 }, { pack: 'materials' },
            { chips: 25 }, { chips: 50 }, { chips: 10 }, { pack: 'materials_advanced' }, { chips: 25 }, { pack: 'materials' },
        ],
    },
};
