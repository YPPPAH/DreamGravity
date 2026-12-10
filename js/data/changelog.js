// What changed in the last updates, the newest first. The game shows it when the version in the top
// bar is pressed (js/ui/screens/changelog.js). With every new middle number (0.25.0): add an entry at
// the top, keep each line short, and drop the oldest entry once there are more than six. Small updates
// (0.24.1, 0.24.2) raise the last number only and have no entry. A test checks that the first entry is
// the version in js/data/version.js, its last number aside.
export const CHANGELOG = [
    {
        v: '0.37.0', date: '2026-12-10', title: 'The Epic Pack',
        notes: [
            'The Epic Pack, from level 20: Uncommon, Rare, Superior and now and then Epic.',
            '20 Epic creatures, five of each element: dragons, a phoenix, a kraken, a griffin...',
            'Sometimes a Materials Pack comes on top of it, or an Advanced one.',
            'Every element now has five Uncommon, Rare and Superior creatures: 10 new ones.',
        ],
    },
    {
        v: '0.36.0', date: '2026-12-10', title: 'Controls',
        notes: [
            'Settings has a Controls panel: every key the game uses, in one place.',
            'Tap a key and press another to change it; two keys for each action.',
            'Kept on this device; Reset brings them all back.',
        ],
    },
    {
        v: '0.35.0', date: '2026-12-09', title: 'Who is online',
        notes: [
            'Signed in, the button at the bottom right lists everybody online and where they are.',
            'Tap a name to see their profile.',
            'Go takes you to the place they are in.',
        ],
    },
    {
        v: '0.34.0', date: '2026-12-09', title: 'Notices',
        notes: [
            'The bell at the top right keeps each notice while it lasts.',
            'A boss until it leaves, a merchant until it moves on, a treasure for 24 h.',
            'Each shows its time left, and Go takes you there.',
            'Writing in the chat while fishing keeps your line: a bite no longer takes the focus away.',
        ],
    },
    {
        v: '0.33.0', date: '2026-12-09', title: 'Travelling merchants',
        notes: [
            'Now and then a travelling merchant sets up in the Plaza, the Forest or the Lake for 20 minutes. A banner says where.',
            'Four of them: the Pack Peddler, the Fishmonger, the Collector and, rarely, the Curio Dealer.',
            'Trade coins, fish, materials and spare packs for packs, boosts, bait and more. Everyone gets their own offers.',
            'You pick which materials to hand over, and turn over the card you get back.',
            'New packs: the Advanced Materials Pack, and the very rare Pack of Packs, with another pack inside.',
        ],
    },
    {
        v: '0.32.0', date: '2026-12-09', title: 'Heavy fish',
        notes: [
            'Every fish is weighed. Each rarity has its range, and they overlap: a big one can outweigh a rarer one.',
            'Best catch on the leaderboard is now the day\'s heaviest fish.',
            'New bait at mastery 30: the Silver Minnow, for bigger fish.',
            'A treasure found is told in the chat too.',
            'Find a treasure and a gold fire burns round you for an hour. Turn it off in the settings.',
        ],
    },
];
