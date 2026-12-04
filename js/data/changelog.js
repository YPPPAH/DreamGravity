// What changed in the last updates, the newest first. The game shows it when the version in the top
// bar is pressed (js/ui/screens/changelog.js). With every update: add an entry at the top, keep each
// line short, and drop the oldest entry once there are more than six. A test checks that the first
// entry is the version in js/data/version.js.
export const CHANGELOG = [
    {
        v: '0.19.0', date: '2026-12-05', title: 'Inside the Library',
        notes: [
            'The Library in the Plaza can be walked into. The index stands there now.',
            'The index has a tab for golden and one for rainbow cards.',
            'The Forge crafts: one of each material makes an Elemental Totem.',
            'A wiki in the Library: odds, tiers, combos, the Farm and expeditions.',
            'A crystal ball there shows which creatures anybody has found.',
            'A mailbox stands in the outpost where the index was. It opens later.',
        ],
    },
    {
        v: '0.18.1', date: '2026-12-04', title: 'Twice the coins from the Farm',
        notes: [
            'The Farm pays twice the coins at every stage.',
            'A fight on the Farm\'s board is always shown to its end.',
            'The cave\'s stage is written in its mouth.',
            'The signpost shows the time until an expedition is back, then an exclamation mark.',
        ],
    },
    {
        v: '0.18.0', date: '2026-12-04', title: 'Teams',
        notes: [
            'Five teams: build one for each kind of enemy. The numbers on the Squad tab and in the cave change team.',
            'A card can be in several teams. The Best squad button is gone.',
            'The outpost is tidier: only the cave shows words, its next stage.',
            'The Farm shows swords while it runs and z\'s while it is stopped.',
        ],
    },
    {
        v: '0.17.0', date: '2026-12-04', title: 'Own numbers for golden and rainbow cards',
        notes: [
            'Golden and rainbow cards are numbered by themselves: a design has a plain #1, a golden #1 and a rainbow #1.',
            'The golden and rainbow cards you have got new numbers, counted from 1.',
            'The Plaza is a village now, with houses round the square.',
            'The advent calendar fills its whole menu, and its presents are pressed to open them.',
        ],
    },
    {
        v: '0.16.0', date: '2026-12-04', title: 'The Plaza, and an advent calendar',
        notes: [
            'The Plaza is open: the campfire\'s map takes you there, and its signpost brings you back.',
            'Under its Christmas tree is an advent calendar: a pack a day until the 24th. Missed days can be opened later.',
            'A fourth pack: the Mutated Beginner Pack. The calendar gives any of the four.',
            'Library, Leaderboards, Market and Sell shop stand in the Plaza. They open later.',
        ],
    },
    {
        v: '0.15.0', date: '2026-12-04', title: 'Golden and rainbow cards',
        notes: [
            'Golden and rainbow cards: the same creature with stats x1.25 and x1.5, and a look of its own.',
            'Daily Hunt: every second win gives a Mutated Pack instead: three golden or rainbow creatures.',
            'Chest: the new Items tab keeps your packs and materials. A pack you buy goes there.',
            'Basic cards are sand yellow, so they are easy to tell from Common.',
        ],
    },
];
