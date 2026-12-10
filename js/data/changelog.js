// What changed in the last updates, the newest first. The game shows it when the version in the top
// bar is pressed (js/ui/screens/changelog.js). With every new middle number (0.25.0): add an entry at
// the top, keep each line short, and drop the oldest entry once there are more than six. Small updates
// (0.24.1, 0.24.2) raise the last number only and have no entry. A test checks that the first entry is
// the version in js/data/version.js, its last number aside.
export const CHANGELOG = [
    {
        v: '0.40.0', date: '2026-12-10', title: 'Night',
        notes: [
            'Night falls from 20:00 to 06:00 Paris time, for everybody at once.',
            'The maps outdoors go dark, and lamps and fires glow.',
            'From level 20 the night market opens in the Plaza at night: five things, new every night.',
        ],
    },
    {
        v: '0.39.0', date: '2026-12-10', title: 'The River',
        notes: [
            'The River on the world map, from fishing mastery 30: fish from anywhere on its bank.',
            '30 fish of its own, its own Fish log, materials and a treasure, the Golden Reel.',
            'Fishing spots move about: cast on one for more XP, rod parts, Golden Roe and fisher otters.',
            'Otters fish for you, even while you are away. Everyone sees them at work.',
            'Cook dishes at the campfire, dry wood at the shed, help the old fisher each day.',
            'Bottles drift by with notes and map pieces: four make a Treasure Map.',
            'Every tier of the Fish log now gives the new packs: Epic, Mutated Epic, Pack of Packs.',
        ],
    },
    {
        v: '0.38.0', date: '2026-12-10', title: 'Winter creatures',
        notes: [
            'Two more winter creatures at the Forge: the Yule Boar (fire) and the Holly Robin (air).',
            'Now every element has a winter creature, made of Candy Canes.',
            'The advent calendar: every pack of creatures is as likely behind a door.',
        ],
    },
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
];
