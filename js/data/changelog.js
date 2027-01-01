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
        v: '0.49.0', date: '2027-01-01', title: 'The deeper floors, the townsfolk and more',
        shows: [
            { pic: 'floors', name: 'Four deeper floors', at: 'The mine', lines: ['Floors 3 to 6, at Mining 20, 30, 40 and 50', 'Harder rock, new ores, gems and orders'] },
            { pic: 'pickaxes', name: 'Two new pickaxes', at: 'Tool shed', lines: ['Adamantite at Mining 40, Orichalcum at 50', 'Each one digs all of its floor\u2019s rock'] },
            { pic: 'mineitems', name: 'Eight new mine items', at: 'Tool shed', lines: ['Flare, Rope Ladder, Drill, Warp Stone and more', 'A Blasting Charge for rock too hard for dynamite'] },
            { pic: 'deeprelics', name: 'Relics in deep chests', at: 'Floors 3 to 6', lines: ['Two to find on each floor, kept for good', 'Double finds, a map to the way down and more'] },
            { pic: 'stone', name: 'The Fortune Stone', at: 'Tool shed', open: 'mountains', lines: ['Made of Fortune Shards found in the rock', 'Held, deep rocks give their finds many times'] },
            { pic: 'folk', name: 'The townsfolk', at: 'All over town', lines: ['Ten people who walk about by the hour', 'A ! or ? over one: a job for you, paid well'] },
            { pic: 'townhall', name: 'The Town hall', at: 'Plaza', open: 'town', lines: ['Walk in: up to three projects on its board', 'Its bingo board moved inside'] },
            { pic: 'rods', name: 'Two rods, Heroic fish', at: 'River', lines: ['Stormcaller and Leviathan Rods, made at the mill', 'Five Heroic fish in the Lake, five in the River'] },
        ],
        notes: [
            'Also new: treasures twice as strong (fight ones half again), dynamite by rock hardness, the way down anywhere below.',
            'Fishing and Mining Packs, now and then from a catch or a rock, from the leaderboards and at the Pack Peddler.',
            'Fishing levels take 4 times the XP (nobody loses one) and each gives 4 times the player XP.',
            'The Forest pays more for each win, and the loading screen shows the place you go to.',
            'Settings, Moving: walk by tapping, by dragging, or with a joystick.',
            'Settings in one list, each with its choices on the right, and a search bar in the chest for cards and items.',
            'The old fisher asks for more fish, for the same pay, and the Golden Scales are now the Golden Balance.',
            "The clock tower and the flower garden moved to the Plaza's bottom corners; next Christmas the big present waits till 31 December.",
        ],
    },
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
];
