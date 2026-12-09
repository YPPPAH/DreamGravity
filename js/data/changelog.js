// What changed in the last updates, the newest first. The game shows it when the version in the top
// bar is pressed (js/ui/screens/changelog.js). With every new middle number (0.25.0): add an entry at
// the top, keep each line short, and drop the oldest entry once there are more than six. Small updates
// (0.24.1, 0.24.2) raise the last number only and have no entry. A test checks that the first entry is
// the version in js/data/version.js, its last number aside.
export const CHANGELOG = [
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
    {
        v: '0.28.0', date: '2026-12-08', title: 'A fair day',
        notes: [
            'The fishing leaderboard starts from 0 every day at midnight UTC: only that day\'s catches count.',
            'Prizes wait in the mailbox: press Claim (or Claim all) to get them.',
            'The Forest is seen wider on a phone. Nothing scrolls sideways in the chest or a profile.',
        ],
    },
    {
        v: '0.27.0', date: '2026-12-07', title: 'Profiles',
        notes: [
            'Right-click a player (press and hold on a phone): Profile shows their outfit, level, stage and where they are.',
            '15 badges to earn, the monster collection by element, their numbers, squad and treasures.',
            'Fish and treasures caught show over the catcher\'s head, like a pack opened.',
            'No more x4 catching up on the Farm. The Earth icon is a mountain.',
        ],
    },
    {
        v: '0.26.0', date: '2026-12-07', title: 'Treasure news',
        notes: [
            'Treasures give a bonus for good: Sunken Crown +10% coins, Drowned Idol +10% XP, Tide Pearl rarer fish.',
            'A treasure fished up is told to everyone: who, and its number.',
            'Chat: the button at the bottom left. Your line shows over your head too.',
            'A short tutorial for new players (skip it, or see it again in Settings).',
            'Boosts: tap one in Items to see it and use it. Treasure cards gleam.',
        ],
    },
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
];
