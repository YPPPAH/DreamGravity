// What changed in the last updates, the newest first. The game shows it when the version in the top
// bar is pressed (js/ui/screens/changelog.js). With every new middle number (0.25.0): add an entry at
// the top, keep each line short, and drop the oldest entry once there are more than six. `shows` (since 0.48.0, the
// owner's ask): the update's main things drawn, each a picture from the game (assets/news, 168 x 100, drawn at x2), its
// name, where it is (`at`), the level it opens at (`open`: its part of T.player.unlocks, so that it says the level of now;
// or `lv`) and a line or two; `notes` then holds what else came. Small updates
// (0.24.1, 0.24.2) raise the last number only and have no entry. A test checks that the first entry is
// the version in js/data/version.js, its last number aside.
export const CHANGELOG = [
    {
        v: '0.48.0', date: '2026-12-26', title: 'The Mountains, the Giant and more',
        shows: [
            { pic: 'mountains', name: 'The Mountains', at: 'World map', open: 'mountains', lines: ['A new mine every day, dug together', 'Pickaxes, a smelter and a Mining level'] },
            { pic: 'giant', name: 'The Giant', at: 'Giant\u2019s Hollow', open: 'hollow', lines: ['Back a day after it falls, for everybody', '3 swings a day · loot by your share'] },
            { pic: 'deep', name: 'The Deep', at: 'In the Cave', open: 'deep', lines: ['One family a week, each stage harder', 'The deepest three win a prize'] },
            { pic: 'museum', name: 'The Museum', at: 'Plaza', open: 'museum', lines: ['Give one of every find, for good', 'The dragon pays · visitors want one a day'] },
            { pic: 'magic', name: 'Magic shop', at: 'Plaza', open: 'magic', lines: ['Spare creatures make Stardust', 'A star lets a creature level higher'] },
            { pic: 'town', name: 'Town projects', at: 'Plaza', open: 'town', lines: ['One building at a time, built together', 'Every mark pays all who gave'] },
        ],
        notes: [
            'Also new: Luck levels, trades and helpers with friends, night life, and Spanish (Settings).',
        ],
    },
    {
        v: '0.47.0', date: '2026-12-14', title: 'The Plaza\'s shops',
        notes: [
            'Your character has hair, skin, a height and clothes of your choice.',
            'Four shops open in the Plaza: clothes at level 6, pets at 8, the blacksmith at 12, the jeweler at 14.',
            'Walk in and walk up to things. Try clothes on, then pay at the counter. Keep outfits at the mirror.',
            'A pet follows you. Feed it and pat it once a day for a gift: the better the food, the rarer.',
            'The blacksmith upgrades, rerolls and smelts your equipment. The Forge opens at level 7.',
            'The jeweler polishes gems and makes jewellery. Wear one piece for a small bonus.',
        ],
    },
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
];
