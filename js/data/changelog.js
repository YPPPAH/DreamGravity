// What changed in the last updates, the newest first. The game shows it when the version in the top
// bar is pressed (js/ui/screens/changelog.js). With every new middle number (0.25.0): add an entry at
// the top, keep each line short, and drop the oldest entry once there are more than six. Small updates
// (0.24.1, 0.24.2) raise the last number only and have no entry. A test checks that the first entry is
// the version in js/data/version.js, its last number aside.
export const CHANGELOG = [
    {
        v: '0.25.0', date: '2026-12-07', title: 'Deeper waters',
        notes: [
            '5 Epic fish: fish of fantasy, the rarest the Lake has. Catch all five for a prize.',
            'Treasures: one cast in a million fishes one up. Nothing makes it likelier.',
            'More packs bite: Materials from mastery 5, Beginner from 10, Advanced from 25.',
            'Leaderboard: Best catch counts how many of that tier; Mastery shows all your XP. Even? You share the place, and the prize.',
            'Filters on the Items tab. Space casts. Lotus flowers on the Lake. A reload keeps you where you were.',
        ],
    },
    {
        v: '0.24.0', date: '2026-12-07', title: 'The Lake',
        notes: [
            'New on the world map: the Lake, from level 10. Fish from the pier: cast, wait, tap the needle in the green 3 times.',
            '25 fish to find (the Fish log). Sell them, buy bait and better rods at the fishing shop. Auto: the rod fishes by itself.',
            'Fishing mastery up to 50: a reward at every level from 25, all on a timeline. Bait and rods open with it.',
            'Fishing leaderboard: best catch, most fish, mastery. Each #1 gets a Mutated Advanced Pack in the mail every day.',
            'Five spots on the pier: friends fish side by side, and see each other\'s rods.',
            'The mailbox opens: letters wait in it. Envelopes stick out of it when one came.',
            'Equipment and blessings are upgraded at the Forge, +1 to +10.',
            'Event Shop: the Gift Compass, an arrow to the nearest gift (on or off in Items).',
            'The Forest boss drops a chest, and everyone is told when it comes out.',
            'Filters and sorts when picking cards. Cards drawn sharp on every screen.',
        ],
    },
    {
        v: '0.23.0', date: '2026-12-06', title: 'Winter',
        notes: [
            'Winter: 23 Nov to 18 Jan, every year. Snow on the Outpost, the Plaza, the Forest and the map.',
            'Gifts lie about. Tap one: ❄ snowflakes. The first to reach it takes it.',
            'The Event Shop in the Plaza: packs (any level), Mutated packs, a Santa Hat, boosts. A deal every day.',
            'Boosts for 30 minutes: Fury (more damage), Lucky Charm (more coins), Study Lamp (more XP). Hot Cocoa: XP for a creature.',
            'The Forge makes the Frost Stag, the Ginger Golem, the Peppermint Blade and the Yule Blessing from Candy Canes.',
            'Event cards wear their edition: First Winter.',
            'The Frost Elder: the Forest boss in winter. +60 ❄ to each winner.',
            'Tap another player: a snowball. A chest in the Forest Camp and the Plaza. The old name of Materials is gone: they are Material.',
            'Forest loot: an even fight pays best. The more your creature is above the wild one, the rarer Materials and packs.',
            'The Forest boss comes every 40 minutes, and each win in the Forest brings it 15 s sooner.',
        ],
    },
    {
        v: '0.22.0', date: '2026-12-06', title: 'The Forest',
        notes: [
            'New place on the world map: the Forest, from level 5. It is ten Plazas large.',
            'The world map is larger: drag it with a finger or the mouse. The Forest is in the woods to the west.',
            'Bring one creature. It walks behind you. Change it at the Camp.',
            'Tap a wild creature to fight it where it stands. A win gives coins, sometimes a Material or a pack.',
            'Wild creatures are shared: one you fight is gone for everybody for 5 minutes.',
            'A lost fight: the creature escapes.',
            'Players passing by see your fight.',
            'Now and then a boss stands in the middle. Up to 3 players fight it together.',
        ],
    },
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
            'The advent calendar holds all six packs now.',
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
];
