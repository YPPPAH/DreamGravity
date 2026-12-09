// What changed in the last updates, the newest first. The game shows it when the version in the top
// bar is pressed (js/ui/screens/changelog.js). With every new middle number (0.25.0): add an entry at
// the top, keep each line short, and drop the oldest entry once there are more than six. Small updates
// (0.24.1, 0.24.2) raise the last number only and have no entry. A test checks that the first entry is
// the version in js/data/version.js, its last number aside.
export const CHANGELOG = [
    {
        v: '0.34.0', date: '2026-12-09', title: 'Notices',
        notes: [
            'The bell at the top right keeps each notice while it lasts.',
            'A boss until it leaves, a merchant until it moves on, a treasure for 10 min.',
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
    {
        v: '0.31.0', date: '2026-12-09', title: 'Building sites',
        notes: [
            'Seven building sites have gone up round the Plaza. What they will be is a surprise.',
            'The Plaza\'s paving now reaches every house, and the houses down the sides stand further out.',
            'New firs to shake: a clump in the top right corner, and four in stone planters on the square.',
        ],
    },
    {
        v: '0.30.0', date: '2026-12-09', title: 'The Cave',
        notes: [
            'Walk into the Cave: your next stage\'s monsters wait in the arena, the Daily Hunt\'s in its circle. Tap them to fight.',
            'Right-click a monster (press and hold on a phone) to see its numbers, ability and passive.',
            'Fights are played right there, on the map: every creature with its health, damage, charge and statuses.',
            'Each move is named over the one making it, and the history beside the turn order shows what hit whom, for how much.',
            'After a win: Next stage. After a loss: Retry. The camp in the Cave picks your team.',
            'The same message twice now counts up (x2) instead of piling up.',
        ],
    },
    {
        v: '0.29.0', date: '2026-12-08', title: 'Foraging',
        notes: [
            'Trees, bushes and stones that glow gold can be shaken on every map. First come, first served.',
            'They glow again after 30 min, sooner the more players are online.',
            '67 new materials from stones, trees, bushes and the Lake: four tiers, ten types. The Library has a Materials book.',
            'A Geode: open it for a gem, or it breaks into a lesser stone.',
            'Six treasures of the land: more damage, more health, more coins, more for fish, rarer finds, a heal each turn.',
            'The Plaza\'s side walls are gone: walk round the houses. The Forest has bushes and stones by its paths.',
            'Press and drag on the ground to walk toward your finger. Others see a leaf over you as you shake.',
        ],
    },
];
