// The set, per element: creatures (five Common, two Basic, two Uncommon, two Rare), three Common equipment and
// one Rare, three Common blessings, and one crafting material (Junk). Creatures come from packs; equipment and
// blessings come back from expeditions; a material is a rare extra in some packs, and the Forge makes one
// piece of equipment from the four of them.
// The theme is fantasy very close to real things: every creature is a real animal with a touch of its element
// (a lion with a mane like the sun, a falcon with fire on its wings), not a beast out of a myth.
//
// A creature has base stats (each copy adds 0% to 30% to each of them, by that stat's quality), one ability (ready every `cost` turns) and maybe a passive.
// Abilities and passives are plain data built from a few blocks (see js/game/effects.js):
//   ops        damage, heal, shield, status, charge, cleanse
//   targets    self, target, attacker, allEnemies, allAllies, randomEnemy, weakestEnemy, weakestAlly
//   triggers   battleStart, turnStart, attack, damaged, kill, death
//   mods       dealPct (with an optional `when`), takePct, evadeFirstHit, auraDealPct
// Every number is a percentage of the creature's own stats, so effects keep their weight at any level.
//
// To add a card: add an entry here and a 48x36 picture at assets/art/<id>.png. Nothing else changes.
import { T } from './tuning.js';

/**
 * A card's stat for a quality of 0 to 100: the base itself (quality 0) up to the base plus 30% (quality 100).
 * Every stat of a card rolls its own quality when the card is created; a card with all of them at 100 is perfect.
 */
export const rolledStat = (base, quality) => Math.floor(base * (100 + T.roll.minPct + quality * (T.roll.maxPct - T.roll.minPct) / 100) / 100);
// `base` is what the card is built from; `stats` is the range that gives, [worst, best], for showing
const ranged = (base) => ({ base, stats: Object.fromEntries(Object.entries(base).map(([key, b]) => [key, [rolledStat(b, 0), rolledStat(b, 100)]])) });

const creature = (id, name, element, damage, health, ability, passive = null, rarity = 'common') =>
    ({ id, kind: 'creature', name, element, rarity, ...ranged({ damage, health }), ability, passive });
const equipment = (id, name, element, base, rarity = 'common') =>
    ({ id, kind: 'equipment', name, element, rarity, ...ranged(base) });
// `short` is the two-word label printed on the small card; the full text is written by js/game/describe.js
const blessing = (id, name, element, power, valueW, short, grant) =>
    ({ id, kind: 'blessing', name, element, rarity: 'common', ...ranged({ power }), valueW, short, grant });
// a crafting material has no stats, no level and no place in the squad
const material = (id, name, element) => ({ id, kind: 'material', name, element, rarity: 'junk', ...ranged({}) });

const hit = (pct, extra = {}) => ({ op: 'damage', to: 'target', pct, ...extra });

const LIST = [
    // ---------------------------------------------------------------- fire: burst and burning
    creature('ember_fox', 'Ember Fox', 'fire', 22, 69,
        { name: 'Pounce', cost: 3, target: 'enemy', ai: 'always', effects: [hit(180)] },
        { name: 'First Strike', mods: [{ mod: 'dealPct', pct: 50, when: 'firstAttack' }] }),
    creature('fire_salamander', 'Fire Salamander', 'fire', 18, 97,
        { name: 'Scald', cost: 3, target: 'enemy', ai: 'always', effects: [{ op: 'status', to: 'target', id: 'burn', turns: 3, power: 60 }] },
        { name: 'Regrow', triggers: [{ on: 'turnStart', effects: [{ op: 'heal', to: 'self', pctMax: 6 }] }] }),
    creature('cinder_moth', 'Cinder Moth', 'fire', 23, 87,
        { name: 'Ash Cloud', cost: 3, target: 'none', ai: 'twoEnemies', effects: [{ op: 'status', to: 'allEnemies', id: 'weaken', turns: 2, power: 40 }] },
        { name: 'Drawn to Flame', mods: [{ mod: 'dealPct', pct: 40, when: 'targetBurning' }] }),
    creature('fire_ant', 'Fire Ant', 'fire', 23, 76,
        { name: 'Swarm', cost: 3, target: 'none', ai: 'always', effects: [{ op: 'damage', to: 'randomEnemy', pct: 75, hits: 3 }] }),
    creature('lava_toad', 'Lava Toad', 'fire', 17, 106,
        { name: 'Magma Spit', cost: 4, target: 'none', ai: 'twoEnemies', effects: [{ op: 'damage', to: 'allEnemies', pct: 90 }] },
        { name: 'Molten Skin', triggers: [{ on: 'damaged', effects: [{ op: 'status', to: 'attacker', id: 'burn', turns: 2, power: 30 }] }] }),
    creature('sun_lion', 'Sun Lion', 'fire', 26, 87,
        { name: 'Roar', cost: 4, target: 'none', ai: 'twoEnemies', effects: [{ op: 'damage', to: 'allEnemies', pct: 80 }, { op: 'status', to: 'allEnemies', id: 'burn', turns: 2, power: 30 }] },
        { name: 'Pride', mods: [{ mod: 'dealPct', pct: 20, when: 'targetBelowHalf' }] }, 'rare'),
    creature('coal_scorpion', 'Coal Scorpion', 'fire', 25, 84,
        { name: 'Sting', cost: 3, target: 'enemy', ai: 'always', effects: [hit(130), { op: 'status', to: 'target', id: 'burn', turns: 2, power: 50 }] },
        { name: 'Hot Venom', mods: [{ mod: 'dealPct', pct: 25, when: 'targetBurning' }] }, 'basic'),
    creature('lava_snail', 'Lava Snail', 'fire', 18, 118,
        { name: 'Slag Trail', cost: 4, target: 'none', ai: 'twoEnemies', effects: [{ op: 'damage', to: 'allEnemies', pct: 55 }, { op: 'status', to: 'allEnemies', id: 'burn', turns: 2, power: 30 }] },
        { name: 'Rock Shell', mods: [{ mod: 'takePct', pct: -10 }] }, 'basic'),
    creature('ash_viper', 'Ash Viper', 'fire', 27, 86,
        { name: 'Searing Bite', cost: 3, target: 'enemy', ai: 'always', effects: [hit(150), { op: 'status', to: 'target', id: 'burn', turns: 3, power: 50 }] },
        { name: 'Coiled', triggers: [{ on: 'kill', effects: [{ op: 'charge', to: 'self', n: 2 }] }] }, 'uncommon'),
    creature('cinder_bull', 'Cinder Bull', 'fire', 23, 106,
        { name: 'Stampede', cost: 4, target: 'none', ai: 'twoEnemies', effects: [{ op: 'damage', to: 'allEnemies', pct: 85 }] },
        { name: 'Hot Blood', triggers: [{ on: 'damaged', effects: [{ op: 'status', to: 'self', id: 'boost', turns: 2, power: 20 }] }] }, 'uncommon'),
    creature('flame_falcon', 'Flame Falcon', 'fire', 26, 88,
        { name: 'Flame Dive', cost: 3, target: 'enemy', ai: 'always', effects: [hit(170, { pierce: true })] },
        { name: 'Wildfire', triggers: [{ on: 'death', effects: [{ op: 'status', to: 'allEnemies', id: 'burn', turns: 3, power: 50 }] }] }, 'rare'),
    equipment('torch', 'Torch', 'fire', { damage: 4 }),
    blessing('hearth_blessing', 'Hearth Blessing', 'fire', 16, 1.2, 'Burn',
        { name: 'Hearth', triggers: [{ on: 'attack', effects: [{ op: 'status', to: 'target', id: 'burn', turns: 2, power: '$' }] }] }),
    equipment('coal_gauntlet', 'Coal Gauntlet', 'fire', { damage: 3, health: 6 }),
    equipment('ash_cloak', 'Ash Cloak', 'fire', { health: 16 }),
    equipment('phoenix_plume', 'Phoenix Plume', 'fire', { damage: 6, health: 10 }, 'rare'),
    blessing('fury_blessing', 'Fury Blessing', 'fire', 22, 0.9, 'Fury',
        { name: 'Fury', mods: [{ mod: 'dealPct', pct: '$', when: 'selfBelowHalf' }] }),
    blessing('cinder_blessing', 'Cinder Blessing', 'fire', 16, 1.2, 'Scorch',
        { name: 'Cinder', triggers: [{ on: 'damaged', effects: [{ op: 'status', to: 'attacker', id: 'burn', turns: 2, power: '$' }] }] }),
    material('charcoal', 'Charcoal', 'fire'),

    // ---------------------------------------------------------------- water: healing and control
    creature('river_otter', 'River Otter', 'water', 22, 83,
        { name: 'Splash', cost: 3, target: 'enemy', ai: 'always', effects: [hit(120), { op: 'heal', to: 'weakestAlly', pctMax: 20 }] }),
    creature('reef_crab', 'Reef Crab', 'water', 16, 116,
        { name: 'Shell Up', cost: 4, target: 'none', ai: 'noShield', effects: [{ op: 'shield', to: 'self', pctMax: 35 }, { op: 'status', to: 'self', id: 'taunt', turns: 2 }] },
        { name: 'Hard Shell', mods: [{ mod: 'takePct', pct: -10 }] }),
    creature('snapping_turtle', 'Snapping Turtle', 'water', 23, 94,
        { name: 'Snap', cost: 4, target: 'enemy', ai: 'always', effects: [hit(230)] }),
    creature('pond_frog', 'Pond Frog', 'water', 22, 88,
        { name: 'Tongue Lash', cost: 4, target: 'enemy', ai: 'always', effects: [hit(120), { op: 'status', to: 'target', id: 'stun', turns: 1 }] }),
    creature('pike', 'Pike', 'water', 25, 71,
        { name: 'Ambush', cost: 3, target: 'none', ai: 'always', effects: [{ op: 'damage', to: 'weakestEnemy', pct: 160 }] },
        { name: 'Predator', mods: [{ mod: 'dealPct', pct: 30, when: 'targetBelowHalf' }] }),
    creature('tide_orca', 'Tide Orca', 'water', 25, 102,
        { name: 'Breach', cost: 4, target: 'enemy', ai: 'always', effects: [hit(200), { op: 'status', to: 'target', id: 'stun', turns: 1 }] },
        { name: 'Hunter', triggers: [{ on: 'kill', effects: [{ op: 'heal', to: 'self', pctMax: 20 }] }] }, 'rare'),
    creature('moon_jelly', 'Moon Jelly', 'water', 21, 104,
        { name: 'Soothing Glow', cost: 3, target: 'none', ai: 'allyHurt', effects: [{ op: 'heal', to: 'allAllies', pctMax: 15 }] },
        { name: 'Drift', mods: [{ mod: 'evadeFirstHit', pct: 40 }] }, 'basic'),
    creature('seahorse', 'Seahorse', 'water', 23, 92,
        { name: 'Bubble', cost: 3, target: 'none', ai: 'allyHurt', effects: [{ op: 'shield', to: 'weakestAlly', pctMax: 30 }] },
        { name: 'Caretaker', triggers: [{ on: 'turnStart', effects: [{ op: 'heal', to: 'weakestAlly', pctMax: 4 }] }] }, 'basic'),
    creature('ink_octopus', 'Ink Octopus', 'water', 25, 104,
        { name: 'Ink Cloud', cost: 4, target: 'none', ai: 'twoEnemies', effects: [{ op: 'damage', to: 'allEnemies', pct: 55 }, { op: 'status', to: 'allEnemies', id: 'weaken', turns: 2, power: 35 }] },
        { name: 'Grip', mods: [{ mod: 'dealPct', pct: 25, when: 'targetBelowHalf' }] }, 'uncommon'),
    creature('manta_ray', 'Manta Ray', 'water', 25, 92,
        { name: 'Tidal Sweep', cost: 4, target: 'none', ai: 'twoEnemies', effects: [{ op: 'damage', to: 'allEnemies', pct: 70 }, { op: 'heal', to: 'allAllies', pctMax: 8 }] },
        { name: 'Glide', mods: [{ mod: 'evadeFirstHit', pct: 40 }] }, 'uncommon'),
    creature('abyss_shark', 'Abyss Shark', 'water', 29, 94,
        { name: 'Rend', cost: 3, target: 'enemy', ai: 'always', effects: [hit(105, { hits: 2, leech: 50 })] },
        { name: 'Blood Scent', mods: [{ mod: 'dealPct', pct: 35, when: 'targetBelowHalf' }] }, 'rare'),
    equipment('coral_shield', 'Coral Shield', 'water', { health: 15 }),
    blessing('tide_blessing', 'Tide Blessing', 'water', 6, 3.5, 'Heal',
        { name: 'Tide', triggers: [{ on: 'turnStart', effects: [{ op: 'heal', to: 'self', pctMax: '$' }] }] }),
    equipment('shell_blade', 'Shell Blade', 'water', { damage: 4 }),
    equipment('kelp_wrap', 'Kelp Wrap', 'water', { damage: 2, health: 9 }),
    equipment('tidal_trident', 'Tidal Trident', 'water', { damage: 7, health: 7 }, 'rare'),
    blessing('feast_blessing', 'Feast Blessing', 'water', 16, 1.2, 'Feast',
        { name: 'Feast', triggers: [{ on: 'kill', effects: [{ op: 'heal', to: 'self', pctMax: '$' }] }] }),
    blessing('mend_blessing', 'Mend Blessing', 'water', 3, 5.5, 'Mend',
        { name: 'Mend', triggers: [{ on: 'turnStart', effects: [{ op: 'heal', to: 'weakestAlly', pctMax: '$' }] }] }),
    material('driftwood', 'Driftwood', 'water'),

    // ---------------------------------------------------------------- earth: shields and staying power
    creature('wild_boar', 'Wild Boar', 'earth', 20, 92,
        { name: 'Charge', cost: 3, target: 'enemy', ai: 'always', effects: [hit(170)] },
        { name: 'Enrage', mods: [{ mod: 'dealPct', pct: 30, when: 'selfBelowHalf' }] }),
    creature('stag_beetle', 'Stag Beetle', 'earth', 19, 100,
        { name: 'Pincer', cost: 4, target: 'enemy', ai: 'always', effects: [hit(120), { op: 'status', to: 'target', id: 'weaken', turns: 2, power: 40 }] },
        { name: 'Carapace', triggers: [{ on: 'battleStart', effects: [{ op: 'shield', to: 'self', pctMax: 20 }] }] }),
    creature('burrow_mole', 'Burrow Mole', 'earth', 22, 88,
        { name: 'Burrow', cost: 3, target: 'none', ai: 'noShield', effects: [{ op: 'shield', to: 'self', pctMax: 30 }, { op: 'status', to: 'self', id: 'primed', turns: 3 }] }),
    creature('badger', 'Badger', 'earth', 23, 81,
        { name: 'Maul', cost: 3, target: 'enemy', ai: 'always', effects: [hit(95, { hits: 2 })] },
        { name: 'Fearless', mods: [{ mod: 'dealPct', pct: 25, when: 'targetMoreHealth' }] }),
    creature('hedgehog', 'Hedgehog', 'earth', 18, 95,
        { name: 'Quill Burst', cost: 4, target: 'none', ai: 'twoEnemies', effects: [{ op: 'damage', to: 'allEnemies', pct: 80 }] },
        { name: 'Spines', triggers: [{ on: 'damaged', effects: [{ op: 'damage', to: 'attacker', pct: 50 }] }] }),
    creature('moss_bear', 'Moss Bear', 'earth', 22, 120,
        { name: 'Hunker', cost: 4, target: 'none', ai: 'noShield', effects: [{ op: 'heal', to: 'self', pctMax: 25 }, { op: 'shield', to: 'self', pctMax: 25 }] },
        { name: 'Thick Hide', mods: [{ mod: 'takePct', pct: -15 }] }, 'rare'),
    creature('armadillo', 'Armadillo', 'earth', 18, 112,
        { name: 'Rollout', cost: 3, target: 'enemy', ai: 'always', effects: [hit(140), { op: 'shield', to: 'self', pctMax: 20 }] },
        { name: 'Plates', mods: [{ mod: 'takePct', pct: -10 }] }, 'basic'),
    creature('rock_goat', 'Rock Goat', 'earth', 23, 82,
        { name: 'Headbutt', cost: 4, target: 'enemy', ai: 'always', effects: [hit(140), { op: 'status', to: 'target', id: 'stun', turns: 1 }] },
        { name: 'Sure-footed', mods: [{ mod: 'evadeFirstHit', pct: 30 }] }, 'basic'),
    creature('timber_wolf', 'Timber Wolf', 'earth', 26, 90,
        { name: 'Savage Bite', cost: 3, target: 'enemy', ai: 'always', effects: [hit(160, { leech: 50 })] },
        { name: 'Pack Hunter', mods: [{ mod: 'auraDealPct', pct: 12 }] }, 'uncommon'),
    creature('bramble_stag', 'Bramble Stag', 'earth', 22, 110,
        { name: 'Thorn Guard', cost: 4, target: 'none', ai: 'twoAllies', effects: [{ op: 'shield', to: 'allAllies', pctMax: 18 }] },
        { name: 'Antlers', triggers: [{ on: 'damaged', effects: [{ op: 'damage', to: 'attacker', pct: 40 }] }] }, 'uncommon'),
    creature('mammoth', 'Mammoth', 'earth', 20, 114,
        { name: 'Trample', cost: 4, target: 'none', ai: 'twoEnemies', effects: [{ op: 'damage', to: 'allEnemies', pct: 75 }] },
        { name: 'Bulwark', mods: [{ mod: 'takePct', pct: -10 }], triggers: [{ on: 'battleStart', effects: [{ op: 'status', to: 'self', id: 'taunt', turns: 2 }] }] }, 'rare'),
    equipment('oak_club', 'Oak Club', 'earth', { damage: 3, health: 6 }),
    blessing('root_blessing', 'Root Blessing', 'earth', 19, 1, 'Shield',
        { name: 'Root', triggers: [{ on: 'battleStart', effects: [{ op: 'shield', to: 'self', pctMax: '$' }] }] }),
    equipment('stone_helm', 'Stone Helm', 'earth', { health: 16 }),
    equipment('thorn_whip', 'Thorn Whip', 'earth', { damage: 4 }),
    equipment('ironbark_shield', 'Ironbark Shield', 'earth', { damage: 3, health: 23 }, 'rare'),
    blessing('thorn_blessing', 'Thorn Blessing', 'earth', 26, 0.75, 'Thorns',
        { name: 'Thorn', triggers: [{ on: 'damaged', effects: [{ op: 'damage', to: 'attacker', pct: '$' }] }] }),
    blessing('stone_blessing', 'Stone Blessing', 'earth', 22, 0.9, 'Stone',
        { name: 'Stone', mods: [{ mod: 'evadeFirstHit', pct: '$' }] }),
    material('pebble', 'Pebble', 'earth'),

    // ---------------------------------------------------------------- air: speed and support
    creature('gale_hawk', 'Gale Hawk', 'air', 26, 69,
        { name: 'Dive', cost: 3, target: 'enemy', ai: 'always', effects: [hit(170, { pierce: true })] }),
    creature('storm_owl', 'Storm Owl', 'air', 21, 85,
        { name: 'Thunderclap', cost: 4, target: 'none', ai: 'twoEnemies', effects: [{ op: 'damage', to: 'allEnemies', pct: 70 }, { op: 'status', to: 'allEnemies', id: 'weaken', turns: 1, power: 20 }] },
        { name: 'Watchful', mods: [{ mod: 'auraDealPct', pct: 10 }] }),
    creature('dragonfly', 'Dragonfly', 'air', 19, 66,
        { name: 'Dart', cost: 2, target: 'none', ai: 'always', effects: [{ op: 'damage', to: 'randomEnemy', pct: 85, hits: 2 }] },
        { name: 'Evasive', mods: [{ mod: 'evadeFirstHit', pct: 50 }] }),
    creature('dusk_bat', 'Dusk Bat', 'air', 22, 76,
        { name: 'Drain', cost: 3, target: 'enemy', ai: 'always', effects: [hit(130, { leech: 100 })] }),
    creature('cloud_swift', 'Cloud Swift', 'air', 24, 83,
        { name: 'Tailwind', cost: 3, target: 'none', ai: 'twoAllies', effects: [{ op: 'status', to: 'allAllies', id: 'boost', turns: 2, power: 40 }] }),
    creature('thunder_eagle', 'Thunder Eagle', 'air', 29, 78,
        { name: 'Skystrike', cost: 3, target: 'enemy', ai: 'always', effects: [hit(190, { pierce: true })] },
        { name: 'Swift', mods: [{ mod: 'evadeFirstHit', pct: 40 }] }, 'rare'),
    creature('sky_squirrel', 'Sky Squirrel', 'air', 24, 84,
        { name: 'Acorn Toss', cost: 3, target: 'none', ai: 'always', effects: [{ op: 'damage', to: 'weakestEnemy', pct: 150 }] },
        { name: 'Stash', triggers: [{ on: 'turnStart', effects: [{ op: 'heal', to: 'self', pctMax: 5 }] }] }, 'basic'),
    creature('swallowtail', 'Swallowtail', 'air', 21, 88,
        { name: 'Pollen Cloud', cost: 3, target: 'none', ai: 'twoEnemies', effects: [{ op: 'status', to: 'allEnemies', id: 'weaken', turns: 2, power: 25 }, { op: 'heal', to: 'allAllies', pctMax: 6 }] },
        { name: 'Flutter', mods: [{ mod: 'evadeFirstHit', pct: 50 }] }, 'basic'),
    creature('mist_crane', 'Mist Crane', 'air', 24, 86,
        { name: 'Spear Beak', cost: 3, target: 'enemy', ai: 'always', effects: [hit(160, { pierce: true })] },
        { name: 'Mist Veil', triggers: [{ on: 'battleStart', effects: [{ op: 'shield', to: 'allAllies', pctMax: 10 }] }] }, 'uncommon'),
    creature('storm_raven', 'Storm Raven', 'air', 27, 80,
        { name: 'Hex', cost: 3, target: 'enemy', ai: 'always', effects: [hit(125), { op: 'status', to: 'target', id: 'weaken', turns: 2, power: 35 }] },
        { name: 'Scavenger', triggers: [{ on: 'kill', effects: [{ op: 'heal', to: 'self', pctMax: 25 }, { op: 'charge', to: 'self', n: 1 }] }] }, 'uncommon'),
    creature('tempest_condor', 'Tempest Condor', 'air', 28, 98,
        { name: 'Wingbeat', cost: 4, target: 'none', ai: 'twoEnemies', effects: [{ op: 'damage', to: 'allEnemies', pct: 80, pierce: true }] },
        { name: 'Majesty', mods: [{ mod: 'auraDealPct', pct: 15 }] }, 'rare'),
    equipment('feather_cloak', 'Feather Cloak', 'air', { damage: 1, health: 10 }),
    blessing('gale_blessing', 'Gale Blessing', 'air', 48, 0.4, 'First hit',
        { name: 'Gale', mods: [{ mod: 'dealPct', pct: '$', when: 'firstAttack' }] }),
    equipment('talon_blade', 'Talon Blade', 'air', { damage: 4 }),
    equipment('cloud_charm', 'Cloud Charm', 'air', { health: 15 }),
    equipment('storm_crown', 'Storm Crown', 'air', { damage: 5, health: 15 }, 'rare'),
    blessing('rally_blessing', 'Rally Blessing', 'air', 6, 3.5, 'Rally',
        { name: 'Rally', mods: [{ mod: 'auraDealPct', pct: '$' }] }),
    blessing('finish_blessing', 'Finish Blessing', 'air', 19, 1, 'Finish',
        { name: 'Finish', mods: [{ mod: 'dealPct', pct: '$', when: 'targetBelowHalf' }] }),
    material('feather', 'Feather', 'air'),

    // ---------------------------------------------------------------- made at the Forge (`recipes` in the tuning file)
    // Of every element, so it counts as a match on any creature. It comes from no pack and no expedition.
    equipment('elemental_totem', 'Elemental Totem', 'any', { damage: 5, health: 12 }, 'rare'),
];

export const CARDS = Object.fromEntries(LIST.map((c) => [c.id, c]));
export const CARD_IDS = LIST.map((c) => c.id);
