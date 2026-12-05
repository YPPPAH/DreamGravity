// What changed in the last updates, the newest first. The game shows it when the version in the top
// bar is pressed (js/ui/screens/changelog.js). With every update: add an entry at the top, keep each
// line short, and drop the oldest entry once there are more than six. A test checks that the first
// entry is the version in js/data/version.js.
export const CHANGELOG = [
    {
        v: '0.21.0', date: '2026-12-05', title: 'A third pack',
        notes: [
            'New: the Advanced Pack, sold from level 10: Uncommon, Rare and Superior creatures.',
            'New tier: Superior, above Rare, with an orange border. 15 creatures have it.',
            '42 new creatures: 8 Basic, 8 Uncommon, 11 Rare and 15 Superior.',
            '24 new items from expeditions: 3 Basic and 3 Uncommon equipment and blessings an element.',
            'The Beginner Pack is sold from level 4.',
            'The Starter Pack no longer holds Rare creatures.',
            'New: the Mutated Advanced Pack, found in the advent calendar.',
            'The advent calendar shows the chance of each pack. It holds all six now.',
            'Packs have white ends, mutated packs yellow ones.',
        ],
    },
    {
        v: '0.20.0', date: '2026-12-05', title: 'Your own level',
        notes: [
            'You have a level of your own, in the top bar. Every fight won gives XP for it.',
            'A fight won by hand gives far more than a Farm win. New stages and the Daily Hunt give the most.',
            'Levels open things: catching up at level 5, the Forge at level 15.',
            'Your level starts from the stages you have beaten and the Farm fights you have had.',
            'From now on the game loads a new version by itself, once no battle or sheet is open.',
        ],
    },
    {
        v: '0.19.1', date: '2026-12-05', title: 'More XP at every stage',
        notes: [
            'Farm: every stage gives more XP a win than the one before. No two give the same.',
            'XP is counted in numbers five times larger. Every card is at the level it was.',
            'A menu stays where you scrolled to when you close a card.',
            'On a phone, a long menu scrolls inside itself instead of running off the screen.',
        ],
    },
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
];
