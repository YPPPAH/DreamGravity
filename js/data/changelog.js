// What changed in the last updates, the newest first. The game shows it when the version in the top
// bar is pressed (js/ui/screens/changelog.js). With every new middle number (0.25.0): add an entry at
// the top, keep each line short, and drop the oldest entry once there are more than six. Small updates
// (0.24.1, 0.24.2) raise the last number only and have no entry. A test checks that the first entry is
// the version in js/data/version.js, its last number aside.
export const CHANGELOG = [
    {
        v: '0.46.0', date: '2026-12-14', title: 'Write to us',
        notes: [
            'A new button under the bell: tell us about a bug, an idea, the balance or anything else.',
            'Pick what it is about and write. You need an email on your account to send.',
            'Answers come to your mailbox, with what you wrote above them. Delete one once read.',
            'On the world map the Beach has its own shore at the far left, and the Lumberyard sits above the Forest.',
            'Fish bite a little sooner at the Lake and the River.',
        ],
    },
    {
        v: '0.45.0', date: '2026-12-12', title: 'Questions in the mail',
        notes: [
            'The mailbox can now hold a question for you: press an answer to vote.',
            'After voting you see how the votes stand. Change yours while it is open.',
            'Nobody sees who picked what. You need an email on your account to vote.',
        ],
    },
    {
        v: '0.44.0', date: '2026-12-12', title: 'Easier fishing and warm lights',
        notes: [
            'The Lake and the River fish the same way: the rod in your hands, no menus. Space to fish, Esc to stop.',
            'On a phone, tap the water to fish and tap yourself to stop. Small hints say what to do; turn them off in Settings.',
            'A bite waits for you. Leave it a minute and your rod fishes by itself, counted from your cast.',
            'Fish up and down the River, with its own fishing leaderboard.',
            'Street lamps in the Plaza, reading lamps on the boards, a blinking casino sign and Christmas lights in winter.',
            'Badges in groups, with Every Lake fish and Every River fish. Your profile shows your treasures as cards.',
            'The bell tells you when expeditions are back and what happened at the Market. The mailbox has filters.',
        ],
    },
    {
        v: '0.43.0', date: '2026-12-11', title: 'Fish and materials in piles',
        notes: [
            'Fish and materials are now simple piles: you hold 12 pebbles, not 12 numbered pebble cards.',
            'Catching, shaking and opening material packs answer faster.',
            'The fish log shows your heaviest catch of every fish. The day\'s leaderboard still counts each catch\'s weight.',
            'At the Bazaar you sell an amount: pick how many, not which ones.',
            'Nothing to do: what you hold turns into piles by itself the next time you play.',
        ],
    },
    {
        v: '0.42.0', date: '2026-12-11', title: 'Faster saving',
        notes: [
            'Your game saves much faster, however many cards and fish you hold.',
            'Moves send back only what changed, so big collections no longer slow the game.',
            'Nothing to do: your game moves to the new way by itself the next time you play.',
        ],
    },
    {
        v: '0.41.0', date: '2026-12-10', title: 'Casino and Market',
        notes: [
            'The casino opens in the Plaza at level 20: two floors of games played with chips.',
            'Slots, roulette, Twenty-One, high or low, dice, a creature duel and more. Drinks at the bar.',
            'A daily casino leaderboard with prizes for the top three.',
            'The Market opens at level 10: buy and sell cards with other players.',
            'Creatures, gear and treasures: buy now or bid in an auction. Compare their stat qualities.',
            'Materials and fish: an order book. Buy or sell at once, or place an order that waits.',
            'What sells while you are away reaches you next time, with one letter.',
        ],
    },
];
