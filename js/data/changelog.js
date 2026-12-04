// What changed in the last updates, the newest first. The game shows it when the version in the top
// bar is pressed (js/ui/screens/changelog.js). With every update: add an entry at the top, keep each
// line short, and drop the oldest entry once there are more than six. A test checks that the first
// entry is the version in js/data/version.js.
export const CHANGELOG = [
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
    {
        v: '0.14.2', date: '2026-12-04', title: 'Tidier Farm, chest and shop',
        notes: [
            'Farm: each creature shows its level and XP bar on its own tile.',
            'Chest: the cards are smaller, so more fit on the screen.',
            'Shop: the name plate says only "Shop", and a pack shows its odds as a list.',
        ],
    },
    {
        v: '0.14.1', date: '2026-12-04', title: 'Small fixes',
        notes: [
            'The percent sign in the menus can be read.',
            'The name over the campfire sits in the middle.',
            'World map: the grey rocks that looked like arrows are gone. Pebbles and shells lie on the beach.',
        ],
    },
    {
        v: '0.14.0', date: '2026-12-04', title: 'New creatures, a second pack, the world map',
        notes: [
            '20 new creatures: Basic, Uncommon and Rare ones for every element.',
            'Highest level: Common 20, Basic 25, Uncommon 30, Rare 35.',
            'Beginner Pack, 200 coins: Basic, Uncommon and Rare creatures. Now and then an extra card on top: a crafting material.',
            'Starter Pack: mostly Common, sometimes Basic or Uncommon, a Rare once in a long while.',
            'Catching up: a squad card below your highest level gains Farm XP four times as fast.',
            'The campfire opens the world map. Fishing Pond, Plaza and Neighborhood are coming soon.',
            'A player who is away, or has the game open in another tab, stays in the outpost and shows "AFK zzz".',
            'Shop: only the packs and their prices. Tap a pack to see what is in it.',
            'Farm: how many games you won in the stage.',
        ],
    },
];
